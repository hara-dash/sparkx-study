import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";

const DM_SEEN_PREFIX = "sparkx_dm_seen_at_";
const DM_THREADS_PREFIX = "sparkx_dm_threads_v1_";
const DM_BACKUP_META_PREFIX = "sparkx_dm_backup_meta_";
const DM_EVENT = "sparkx-dm-updated";

export interface LocalDmMessage {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
}

export interface LocalDmThread {
  peerId: string;
  peerName: string;
  messages: LocalDmMessage[];
  lastUpdated: number;
}

export interface DmBackupMeta {
  autoPrompted?: boolean;
  lastBackupAt?: string;
}

function emitDmUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DM_EVENT));
  }
}

export function getDmSeenAt(userId: string | undefined): number {
  if (!userId || typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(`${DM_SEEN_PREFIX}${userId}`);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function markDmsSeen(userId: string | undefined) {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${DM_SEEN_PREFIX}${userId}`, String(Date.now()));
  } catch {}
  emitDmUpdated();
}

export function getLocalDmThreadsMap(userId: string | undefined): Record<string, LocalDmThread> {
  if (!userId || typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${DM_THREADS_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, LocalDmThread>) : {};
  } catch {
    return {};
  }
}

function writeLocalDmThreadsMap(userId: string, map: Record<string, LocalDmThread>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${DM_THREADS_PREFIX}${userId}`, JSON.stringify(map));
  } catch {}
  emitDmUpdated();
}

export function getLocalDmThreads(userId: string | undefined): LocalDmThread[] {
  const map = getLocalDmThreadsMap(userId);
  return Object.values(map).sort((a, b) => b.lastUpdated - a.lastUpdated);
}

export function saveLocalDmMessage(
  userId: string,
  peerId: string,
  peerName: string,
  msg: LocalDmMessage,
) {
  const map = getLocalDmThreadsMap(userId);
  const existing = map[peerId] ?? {
    peerId,
    peerName: peerName || "Student",
    messages: [],
    lastUpdated: 0,
  };

  if (existing.messages.some((m) => m.id === msg.id)) {
    if (peerName && peerName !== "Student" && existing.peerName !== peerName) {
      existing.peerName = peerName;
      map[peerId] = existing;
      writeLocalDmThreadsMap(userId, map);
    }
    return;
  }

  const nextMessages = [...existing.messages, msg].sort(
    (a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0),
  );
  const msgMs = Date.parse(msg.createdAt) || Date.now();
  map[peerId] = {
    peerId,
    peerName: peerName && peerName !== "Student" ? peerName : existing.peerName,
    messages: nextMessages,
    lastUpdated: Math.max(existing.lastUpdated, msgMs),
  };
  writeLocalDmThreadsMap(userId, map);
}

export function deleteLocalDmThread(userId: string, peerId: string) {
  const map = getLocalDmThreadsMap(userId);
  if (map[peerId]) {
    delete map[peerId];
    writeLocalDmThreadsMap(userId, map);
  }
}

export function getDmBackupMeta(userId: string | undefined): DmBackupMeta {
  if (!userId || typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${DM_BACKUP_META_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as DmBackupMeta) : {};
  } catch {
    return {};
  }
}

export function exportDmBackupJson(userId: string): string {
  const threads = getLocalDmThreadsMap(userId);
  const meta: DmBackupMeta = {
    ...getDmBackupMeta(userId),
    lastBackupAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(`${DM_BACKUP_META_PREFIX}${userId}`, JSON.stringify(meta));
  } catch {}
  emitDmUpdated();
  return JSON.stringify(
    {
      app: "Study SparkX",
      version: 1,
      exportedAt: meta.lastBackupAt,
      userId,
      threads,
    },
    null,
    2,
  );
}

export function importDmBackupJson(userId: string, rawJson: string): number {
  const parsed = JSON.parse(rawJson) as { threads?: Record<string, LocalDmThread> };
  if (!parsed?.threads || typeof parsed.threads !== "object") {
    throw new Error("Invalid DM backup file");
  }
  let importedCount = 0;
  for (const thread of Object.values(parsed.threads)) {
    if (!thread?.peerId || !Array.isArray(thread.messages)) continue;
    for (const msg of thread.messages) {
      if (msg?.id && msg?.body && msg?.senderId && msg?.recipientId) {
        saveLocalDmMessage(userId, thread.peerId, thread.peerName || "Student", msg);
        importedCount++;
      }
    }
  }
  return importedCount;
}

/**
 * Pulls relayed DMs from Supabase into localStorage and deletes delivered incoming relay rows
 * so the database stays lightweight.
 */
export async function syncRelayedDmsToLocal(userId: string): Promise<LocalDmThread[]> {
  try {
    const { data, error } = await supabase
      .from("private_messages")
      .select("*")
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: true })
      .limit(100);

    if (!error && Array.isArray(data) && data.length > 0) {
      const peerIds = Array.from(
        new Set(data.map((m) => (m.sender_id === userId ? m.recipient_id : m.sender_id))),
      );
      const names = await fetchPublicProfiles(peerIds);
      const deliveredIncomingIds: string[] = [];

      for (const m of data) {
        const peerId = m.sender_id === userId ? m.recipient_id : m.sender_id;
        const peerName = names.get(peerId)?.display_name ?? "Student";
        saveLocalDmMessage(userId, peerId, peerName, {
          id: m.id,
          senderId: m.sender_id,
          recipientId: m.recipient_id,
          body: m.body,
          createdAt: m.created_at,
        });
        if (m.recipient_id === userId) {
          deliveredIncomingIds.push(m.id);
        }
      }

      // Clean up delivered incoming relay rows from DB once safely stored on device
      if (deliveredIncomingIds.length > 0) {
        void supabase.from("private_messages").delete().in("id", deliveredIncomingIds);
      }
    }
  } catch {
    // Offline or relay error — local threads still remain intact
  }
  return getLocalDmThreads(userId);
}

/**
 * Sends a private message (DM): stores locally, relays to recipient, and triggers Bell + Feed red dot.
 */
export async function sendDirectMessage({
  senderId,
  senderName,
  recipientId,
  recipientName,
  body,
}: {
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName?: string;
  body: string;
}) {
  const cleanBody = body.trim().slice(0, 2000);
  if (!cleanBody) throw new Error("Write a message first");

  const nowIso = new Date().toISOString();
  const { data: inserted, error } = await supabase
    .from("private_messages")
    .insert({
      sender_id: senderId,
      recipient_id: recipientId,
      body: cleanBody,
    })
    .select("id, created_at")
    .maybeSingle();
  if (error) throw error;

  // Immediately persist in sender's local device store
  saveLocalDmMessage(senderId, recipientId, recipientName || "Student", {
    id: inserted?.id || `local-${Date.now()}`,
    senderId,
    recipientId,
    body: cleanBody,
    createdAt: inserted?.created_at || nowIso,
  });

  const snippet = cleanBody.length > 90 ? cleanBody.slice(0, 90) + "..." : cleanBody;
  const payload = {
    type: "mention",
    kind: "dm",
    senderId,
    senderName,
    context: "Direct Message (DM)",
    text: snippet,
    url: "/feed?tab=dm",
    createdAt: nowIso,
  };

  try {
    await supabase.from("inbox_messages").insert({
      user_id: recipientId,
      body: JSON.stringify(payload),
    });
  } catch {}

  try {
    const ch = supabase.channel(`user-mentions-${recipientId}`);
    await ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await ch.send({ type: "broadcast", event: "new-mention", payload });
        void supabase.removeChannel(ch);
      }
    });
  } catch {}
}

/**
 * Tracks unread incoming DMs for the Feed red-dot indicator and DM tab badge.
 */
export function useUnreadDmCount(userId: string | undefined): number {
  const qc = useQueryClient();
  const [seenAt, setSeenAt] = useState<number>(() => getDmSeenAt(userId));
  const [localVersion, setLocalVersion] = useState(0);

  useEffect(() => {
    setSeenAt(getDmSeenAt(userId));
    const onUpdate = () => {
      setSeenAt(getDmSeenAt(userId));
      setLocalVersion((v) => v + 1);
    };
    window.addEventListener(DM_EVENT, onUpdate);
    return () => window.removeEventListener(DM_EVENT, onUpdate);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`dm-unread-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "private_messages",
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["private-messages", userId] });
          void qc.invalidateQueries({ queryKey: ["dm-unread-list", userId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, qc]);

  const q = useQuery({
    queryKey: ["dm-unread-list", userId],
    enabled: Boolean(userId),
    refetchInterval: 45_000,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("private_messages")
        .select("id, created_at, recipient_id")
        .eq("recipient_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) return [];
      return data ?? [];
    },
  });

  if (!userId) return 0;
  void localVersion;

  const remoteUnread = (q.data ?? []).filter((m) => (Date.parse(m.created_at) || 0) > seenAt).length;
  const localUnread = getLocalDmThreads(userId).reduce((acc, t) => {
    const count = t.messages.filter(
      (m) => m.recipientId === userId && (Date.parse(m.createdAt) || 0) > seenAt,
    ).length;
    return acc + count;
  }, 0);

  return Math.max(remoteUnread, localUnread);
}
