import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

export interface LiveStudyPeer {
  user_id: string;
  display_name?: string | undefined;
  avatar_url?: string | null | undefined;
  studyicon_model?: string | undefined;
  subject?: string | undefined;
  started_at: number;
}

export interface LocalRunningStudy {
  running: boolean;
  subject: string;
  started_at: number;
  sessionId: string | null;
}

const STUDY_SYNC_EVENT = "spark-study-sync";
const STUDYICON_CACHE_PREFIX = "spark_studyicon_";

export function readCachedStudyiconModel(userId: string | undefined): string | undefined {
  if (!userId || typeof window === "undefined") return undefined;
  try {
    return localStorage.getItem(`${STUDYICON_CACHE_PREFIX}${userId}`) || undefined;
  } catch {
    return undefined;
  }
}

export function writeCachedStudyiconModel(userId: string | undefined, modelId: string): void {
  if (!userId || typeof window === "undefined") return;
  try {
    localStorage.setItem(`${STUDYICON_CACHE_PREFIX}${userId}`, modelId);
  } catch {}
}

export function notifyStudyStateChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(STUDY_SYNC_EVENT));
}

export function onStudyStateChanged(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(STUDY_SYNC_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(STUDY_SYNC_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Reads whether the current browser has an actively running study timer. */
export function readLocalRunningStudy(): LocalRunningStudy | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      localStorage.getItem("spark-timer-state") ||
      localStorage.getItem("sprout-timer") ||
      localStorage.getItem("sprout-timer-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      running?: boolean;
      timerType?: string;
      mode?: string;
      runStart?: number | null;
      acc?: number;
      sessionId?: string | null;
    };
    const inFocusPhase = parsed.timerType === "normal" || parsed.mode !== "break";
    if (!parsed.running || !inFocusPhase) return null;

    const subject = localStorage.getItem("spark-subject") || "Study";
    const startedAt = parsed.runStart
      ? parsed.runStart - (parsed.acc ?? 0) * 1000
      : Date.now();
    return {
      running: true,
      subject,
      started_at: startedAt,
      sessionId: parsed.sessionId ?? null,
    };
  } catch {
    return null;
  }
}

function patchLocalSessionId(newSessionId: string): void {
  if (typeof window === "undefined") return;
  const keys = ["spark-timer-state", "sprout-timer", "sprout-timer-v1"];
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed["running"]) continue;
      parsed["sessionId"] = newSessionId;
      localStorage.setItem(k, JSON.stringify(parsed));
    } catch {}
  }
  notifyStudyStateChanged();
}

/** Shared module store for live studying peers received via Supabase Realtime Presence */
let livePeersState: Record<string, LiveStudyPeer> = {};
const listeners = new Set<() => void>();

function setLivePeers(next: Record<string, LiveStudyPeer>) {
  livePeersState = next;
  for (const listener of listeners) listener();
}

export function useLiveStudyPeers(): Record<string, LiveStudyPeer> {
  const [peers, setPeers] = useState<Record<string, LiveStudyPeer>>(() => livePeersState);

  useEffect(() => {
    const update = () => setPeers({ ...livePeersState });
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);

  return peers;
}

/**
 * Shared helper to equip a Spark Avatar model on `profiles.focus_layout` and sync caches + presence.
 */
export async function equipStudyiconModel(
  userId: string,
  modelId: string,
  qc?: ReturnType<typeof useQueryClient>
): Promise<void> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("focus_layout")
    .eq("id", userId)
    .single();

  const currentLayout = (profile?.focus_layout ?? {}) as Record<string, unknown>;
  const updatedLayout = { ...currentLayout, studyicon_model: modelId };

  const { error } = await supabase
    .from("profiles")
    .update({ focus_layout: updatedLayout } as any)
    .eq("id", userId);

  if (error) throw error;

  writeCachedStudyiconModel(userId, modelId);
  notifyStudyStateChanged();

  if (qc) {
    void qc.invalidateQueries({ queryKey: ["profile"] });
    void qc.invalidateQueries({ queryKey: ["my-live-profile"] });
    void qc.invalidateQueries({ queryKey: ["profile-equipped-model"] });
    void qc.invalidateQueries({ queryKey: ["circle-studyicon-models"] });
    void qc.invalidateQueries({ queryKey: ["circle-live-study"] });
  }
}

/**
 * Mounted once inside AppShell so active focus sessions & equipped Spark Avatars
 * stay live across Focus, Circles, You, and every authenticated page.
 */
export function GlobalLiveStudyTracker() {
  const { user } = useUser();

  const myProfile = useQuery({
    queryKey: ["my-live-profile", user?.id],
    enabled: Boolean(user?.id),
    staleTime: 60_000,
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url, focus_layout, hide_from_focus_room")
        .eq("id", user.id)
        .maybeSingle();
      const layout = (data?.focus_layout as Record<string, unknown> | null) ?? null;
      const modelId =
        (layout?.["studyicon_model"] as string | undefined) ||
        ((layout?.["avatar_config"] as Record<string, unknown> | undefined)?.["model"] as string | undefined);
      if (modelId) writeCachedStudyiconModel(user.id, modelId);
      return data;
    },
  });

  const profileRef = useRef(myProfile.data);
  const pushPresenceRef = useRef<(() => Promise<void>) | null>(null);
  const healingSessionRef = useRef(false);

  useEffect(() => {
    profileRef.current = myProfile.data;
    void pushPresenceRef.current?.();
  }, [myProfile.data]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    const topicName = "realtime:live-study-room-presence";

    for (const existing of supabase.getChannels().filter((c) => c.topic === topicName)) {
      try {
        void supabase.removeChannel(existing);
      } catch {}
    }

    const channel = supabase.channel("live-study-room-presence", {
      config: { presence: { key: user.id } },
    });

    const pushPresence = async () => {
      if (!active || channel.state !== "joined") return;
      const localStudy = readLocalRunningStudy();
      const prof = profileRef.current;
      if (prof?.hide_from_focus_room || !localStudy) {
        try {
          await channel.untrack();
        } catch {}
        if (user?.id && livePeersState[user.id]) {
          const next = { ...livePeersState };
          delete next[user.id];
          setLivePeers(next);
        }
        return;
      }

      const layout = (prof?.focus_layout as Record<string, unknown> | null) ?? null;
      const modelId =
        (layout?.["studyicon_model"] as string | undefined) ||
        ((layout?.["avatar_config"] as Record<string, unknown> | undefined)?.["model"] as string | undefined) ||
        readCachedStudyiconModel(user.id) ||
        "mochi_cat";

      try {
        await channel.track({
          user_id: user.id,
          display_name: prof?.display_name || user.user_metadata?.["display_name"] || "Student",
          avatar_url: prof?.avatar_url ?? user.user_metadata?.["avatar_url"] ?? null,
          studyicon_model: modelId,
          subject: localStudy.subject,
          started_at: localStudy.started_at,
        });
      } catch {}
    };

    pushPresenceRef.current = pushPresence;

    const healAndBeatServerSession = async () => {
      if (!active) return;
      const localStudy = readLocalRunningStudy();
      if (!localStudy) return;

      if (localStudy.sessionId) {
        try {
          await Promise.allSettled([
            supabase.rpc("heartbeat_study_session", { _timer_id: localStudy.sessionId }),
            supabase.rpc("record_study_activity", { _timer_id: localStudy.sessionId }),
            supabase
              .from("study_sessions")
              .update({ updated_at: new Date().toISOString() } as any)
              .eq("id", localStudy.sessionId),
          ]);
          return;
        } catch {
          return;
        }
      }

      // If running locally without an active server session (or server expired it), re-register cleanly
      if (healingSessionRef.current || (typeof navigator !== "undefined" && !navigator.onLine)) return;
      healingSessionRef.current = true;
      try {
        let existingId: string | null = null;
        try {
          const { data: activeRows } = await supabase.rpc("active_study_session");
          existingId = activeRows?.[0]?.id ?? null;
        } catch {}

        if (existingId) {
          patchLocalSessionId(existingId);
          await Promise.allSettled([
            supabase.rpc("heartbeat_study_session", { _timer_id: existingId }),
            supabase.rpc("record_study_activity", { _timer_id: existingId }),
            supabase
              .from("study_sessions")
              .update({ updated_at: new Date().toISOString() } as any)
              .eq("id", existingId),
          ]);
        } else {
          try {
            const { data: newId } = await supabase.rpc("start_study_timer");
            if (newId) {
              patchLocalSessionId(newId);
              await Promise.allSettled([
                supabase.rpc("record_study_activity", { _timer_id: newId }),
                supabase
                  .from("study_sessions")
                  .update({ updated_at: new Date().toISOString() } as any)
                  .eq("id", newId),
              ]);
            }
          } catch {}
        }
      } catch {} finally {
        healingSessionRef.current = false;
      }
    };

    // Resilient peer cache with 90s grace window so momentary Realtime reconnects never empty the room
    const peerLastSeen = new Map<string, number>();

    channel
      .on("presence", { event: "sync" }, () => {
        if (!active) return;
        const now = Date.now();
        const state = channel.presenceState();
        const incoming: Record<string, LiveStudyPeer> = {};
        for (const key of Object.keys(state)) {
          const entries = state[key];
          const first = Array.isArray(entries) ? (entries[0] as Record<string, unknown> | undefined) : undefined;
          if (!first || typeof first["user_id"] !== "string" || !first["started_at"]) continue;
          const uid = first["user_id"];
          const rawStart = first["started_at"];
          const startedAt = typeof rawStart === "number" ? rawStart : Date.parse(String(rawStart));
          if (Number.isNaN(startedAt)) continue;
          peerLastSeen.set(uid, now);
          incoming[uid] = {
            user_id: uid,
            display_name: typeof first["display_name"] === "string" ? first["display_name"] : undefined,
            avatar_url: typeof first["avatar_url"] === "string" ? first["avatar_url"] : null,
            studyicon_model: typeof first["studyicon_model"] === "string" ? first["studyicon_model"] : undefined,
            subject: typeof first["subject"] === "string" ? first["subject"] : "Study",
            started_at: startedAt,
          };
        }

        // Merge with previously seen peers (tight 15-second grace period) to prevent dropouts on momentary websocket reconnect
        const next: Record<string, LiveStudyPeer> = { ...incoming };
        for (const [prevUid, prevPeer] of Object.entries(livePeersState)) {
          // If it's the current user and we're not running, NEVER resurrect!
          if (user?.id && prevUid === user.id) {
            const currentLocal = readLocalRunningStudy();
            if (!currentLocal?.running) {
              continue;
            }
          }
          if (!next[prevUid]) {
            const lastSeen = peerLastSeen.get(prevUid) ?? 0;
            if (now - lastSeen < 15_000) {
              next[prevUid] = prevPeer;
            }
          }
        }

        // Always ensure local running user is present in live peers, or pruned if ended
        const currentLocal = readLocalRunningStudy();
        if (user?.id && currentLocal?.running) {
          const prof = profileRef.current;
          next[user.id] = {
            user_id: user.id,
            display_name: prof?.display_name || user.user_metadata?.["display_name"] || "You",
            avatar_url: prof?.avatar_url ?? user.user_metadata?.["avatar_url"] ?? null,
            studyicon_model: readCachedStudyiconModel(user.id) || "mochi_cat",
            subject: currentLocal.subject,
            started_at: currentLocal.started_at,
          };
        } else if (user?.id) {
          delete next[user.id];
        }

        setLivePeers(next);
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        if (!active) return;
        const leavingIds = new Set<string>();
        if (key) leavingIds.add(key);
        if (Array.isArray(leftPresences)) {
          for (const lp of leftPresences) {
            const uid = (lp as Record<string, unknown>)?.["user_id"] as string | undefined;
            if (uid) leavingIds.add(uid);
          }
        }
        for (const id of leavingIds) {
          peerLastSeen.delete(id);
        }
        const updated = { ...livePeersState };
        let changed = false;
        for (const id of leavingIds) {
          if (updated[id]) {
            delete updated[id];
            changed = true;
          }
        }
        if (changed) {
          setLivePeers(updated);
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && active) {
          void pushPresence();
          void healAndBeatServerSession();
        }
      });

    // Keep presence & DB heartbeat+activity synced even when reading passively or away from /focus
    const syncAndBeat = () => {
      void pushPresence();
      void healAndBeatServerSession();
    };

    const timerPollId = window.setInterval(() => void pushPresence(), 5_000);
    const beatId = window.setInterval(syncAndBeat, 25_000);
    const onSyncEvent = () => void pushPresence();
    const onWake = () => {
      if (document.visibilityState === "visible") {
        syncAndBeat();
      }
    };

    window.addEventListener(STUDY_SYNC_EVENT, onSyncEvent);
    window.addEventListener("storage", onSyncEvent);
    window.addEventListener("focus", syncAndBeat);
    window.addEventListener("online", syncAndBeat);
    document.addEventListener("visibilitychange", onWake);

    return () => {
      active = false;
      pushPresenceRef.current = null;
      window.clearInterval(timerPollId);
      window.clearInterval(beatId);
      window.removeEventListener(STUDY_SYNC_EVENT, onSyncEvent);
      window.removeEventListener("storage", onSyncEvent);
      window.removeEventListener("focus", syncAndBeat);
      window.removeEventListener("online", syncAndBeat);
      document.removeEventListener("visibilitychange", onWake);
      setLivePeers({});
      try {
        void supabase.removeChannel(channel);
      } catch {}
    };
  }, [user?.id]);

  return null;
}
