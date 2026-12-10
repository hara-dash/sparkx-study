import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfiles } from "@/lib/public-profiles";

const DM_SEEN_PREFIX = "sparkx_dm_seen_at_";
const DM_THREADS_PREFIX = "sparkx_dm_threads_v1_";
const DM_BACKUP_META_PREFIX = "sparkx_dm_backup_meta_";
const DM_CONTACT_META_PREFIX = "sparkx_dm_contact_meta_v1_";
const DM_THEME_PREFS_PREFIX = "sparkx_dm_theme_v1_";
const DM_EVENT = "sparkx-dm-updated";
const DM_MSG_PREFIX = "__SPARKX_DM__:";
const DM_SIG_PREFIX = "__SPARKX_DM_SIG__:";

export type DmKind = "text" | "image" | "view_once_image" | "audio" | "gif" | "sticker" | "study_card";
export type DmStatus = "sent" | "delivered" | "read";

export interface DmReplyRef {
  id: string;
  senderName: string;
  preview: string;
  kind: DmKind;
}

export interface LocalDmMessage {
  id: string;
  senderId: string;
  recipientId: string;
  kind?: DmKind;
  body: string;
  mediaUrl?: string;
  audioDurationSec?: number;
  replyTo?: DmReplyRef;
  reactions?: Record<string, string>;
  status?: DmStatus;
  viewedOnce?: boolean;
  deletedForEveryone?: boolean;
  createdAt: string;
}

export interface LocalDmThread {
  peerId: string;
  peerName: string;
  messages: LocalDmMessage[];
  lastUpdated: number;
}

export interface DmBackupMeta {
  lastBackupAt?: string;
}

export interface DmContactMeta {
  nickname?: string;
  tag?: string;
  muted?: boolean;
}

export interface DmThemePrefs {
  accentHex: string;
  wallpaper: "doodles" | "solid";
}

type DmUnreadSubscription = {
  channel: ReturnType<typeof supabase.channel>;
  refs: number;
};

const dmUnreadSubscriptions = new Map<string, DmUnreadSubscription>();

export const DM_ACCENT_OPTIONS = [
  { id: "violet", label: "Violet", hex: "#7C3AED" },
  { id: "indigo", label: "Indigo", hex: "#4F46E5" },
  { id: "emerald", label: "Emerald", hex: "#059669" },
  { id: "rose", label: "Rose", hex: "#E11D48" },
  { id: "coral", label: "Coral", hex: "#E85A3C" },
  { id: "slate", label: "Graphite", hex: "#334155" },
] as const;

export function getDmThemePrefs(userId: string | undefined): DmThemePrefs {
  const fallback: DmThemePrefs = { accentHex: "#7C3AED", wallpaper: "doodles" };
  if (!userId || typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${DM_THEME_PREFS_PREFIX}${userId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DmThemePrefs>;
    return {
      accentHex: typeof parsed.accentHex === "string" && parsed.accentHex ? parsed.accentHex : "#7C3AED",
      wallpaper: parsed.wallpaper === "solid" ? "solid" : "doodles",
    };
  } catch {
    return fallback;
  }
}

export function saveDmThemePrefs(userId: string, patch: Partial<DmThemePrefs>) {
  if (typeof window === "undefined") return;
  const next = { ...getDmThemePrefs(userId), ...patch };
  try {
    window.localStorage.setItem(`${DM_THEME_PREFS_PREFIX}${userId}`, JSON.stringify(next));
  } catch {}
  emitDmUpdated();
}

export function getDmContactMetaMap(userId: string | undefined): Record<string, DmContactMeta> {
  if (!userId || typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${DM_CONTACT_META_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, DmContactMeta>) : {};
  } catch {
    return {};
  }
}

export function updateDmContactMeta(
  userId: string,
  peerId: string,
  patch: Partial<DmContactMeta>,
) {
  if (typeof window === "undefined") return;
  const map = getDmContactMetaMap(userId);
  const current = map[peerId] ?? {};
  const next: DmContactMeta = {
    ...current,
    ...patch,
  };
  if (!next.nickname?.trim()) delete next.nickname;
  if (!next.tag?.trim()) delete next.tag;
  map[peerId] = next;
  try {
    window.localStorage.setItem(`${DM_CONTACT_META_PREFIX}${userId}`, JSON.stringify(map));
  } catch {}
  emitDmUpdated();
}

type DmWireMessage = {
  id: string;
  kind: DmKind;
  body: string;
  mediaUrl?: string;
  audioDurationSec?: number;
  replyTo?: DmReplyRef;
};

type DmSignal =
  | { type: "dm_receipt"; msgIds: string[]; status: "delivered" | "read" }
  | { type: "dm_react"; msgId: string; emoji: string | null }
  | { type: "dm_unsend"; msgId: string; silent?: boolean }
  | { type: "dm_view_once"; msgId: string };

function emitDmUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DM_EVENT));
  }
}

export function getDmPreviewText(msg: Pick<LocalDmMessage, "kind" | "body" | "deletedForEveryone" | "viewedOnce">): string {
  if (msg.deletedForEveryone) return "This message was deleted";
  switch (msg.kind) {
    case "image":
      return msg.body ? `📷 ${msg.body}` : "📷 Photo";
    case "view_once_image":
      return msg.viewedOnce ? "📷 Opened photo" : "📷 View once photo";
    case "audio":
      return "🎤 Voice message";
    case "gif":
      return "GIF";
    case "sticker":
      return "Sticker";
    case "study_card":
      return msg.body || "📊 Study Card";
    default:
      return msg.body || "";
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

function getDeletedDmIds(userId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(`sparkx_dm_deleted_${userId}`);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function addDeletedDmId(userId: string, msgId: string) {
  if (typeof window === "undefined" || !msgId) return;
  try {
    const set = getDeletedDmIds(userId);
    set.add(msgId);
    const arr = Array.from(set).slice(-500);
    localStorage.setItem(`sparkx_dm_deleted_${userId}`, JSON.stringify(arr));
  } catch {}
}

export function saveLocalDmMessage(
  userId: string,
  peerId: string,
  peerName: string,
  msg: LocalDmMessage,
) {
  if (getDeletedDmIds(userId).has(msg.id)) return;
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

export function deleteMessageForMe(userId: string, peerId: string, msgId: string) {
  addDeletedDmId(userId, msgId);
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;
  thread.messages = thread.messages.filter((m) => m.id !== msgId);
  map[peerId] = thread;
  writeLocalDmThreadsMap(userId, map);
}

function applySignalToLocal(userId: string, peerId: string, sig: DmSignal) {
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;

  let changed = false;
  thread.messages = thread.messages.map((m) => {
    if (sig.type === "dm_receipt" && sig.msgIds.includes(m.id)) {
      const rank = { sent: 1, delivered: 2, read: 3 };
      const curRank = rank[m.status || "sent"];
      const nextRank = rank[sig.status];
      if (nextRank > curRank) {
        changed = true;
        return { ...m, status: sig.status };
      }
    } else if (sig.type === "dm_react" && m.id === sig.msgId) {
      const nextReactions = { ...(m.reactions || {}) };
      if (sig.emoji) nextReactions[peerId] = sig.emoji;
      else delete nextReactions[peerId];
      changed = true;
      return { ...m, reactions: nextReactions };
    } else if (sig.type === "dm_unsend" && m.id === sig.msgId) {
      changed = true;
      if (sig.silent) {
        addDeletedDmId(userId, sig.msgId);
        return null;
      }
      return {
        ...m,
        deletedForEveryone: true,
        body: "",
        mediaUrl: undefined,
        reactions: undefined,
      };
    } else if (sig.type === "dm_view_once" && m.id === sig.msgId) {
      changed = true;
      return { ...m, viewedOnce: true, mediaUrl: undefined };
    }
    return m;
  }).filter((m): m is LocalDmMessage => m !== null);

  if (changed) {
    map[peerId] = thread;
    writeLocalDmThreadsMap(userId, map);
  }
}

async function relaySignal(senderId: string, recipientId: string, sig: DmSignal) {
  try {
    await supabase.from("private_messages").insert({
      sender_id: senderId,
      recipient_id: recipientId,
      body: `${DM_SIG_PREFIX}${JSON.stringify(sig)}`,
    });
  } catch {}
}

export async function toggleDmReaction(
  userId: string,
  peerId: string,
  msgId: string,
  emoji: string,
) {
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;

  let nextEmoji: string | null = emoji;
  thread.messages = thread.messages.map((m) => {
    if (m.id !== msgId) return m;
    const nextReactions = { ...(m.reactions || {}) };
    if (nextReactions[userId] === emoji) {
      delete nextReactions[userId];
      nextEmoji = null;
    } else {
      nextReactions[userId] = emoji;
    }
    return { ...m, reactions: nextReactions };
  });

  map[peerId] = thread;
  writeLocalDmThreadsMap(userId, map);
  await relaySignal(userId, peerId, { type: "dm_react", msgId, emoji: nextEmoji });
}

export async function deleteMessageForEveryone(
  userId: string,
  peerId: string,
  msgId: string,
  silent = false,
) {
  if (silent) addDeletedDmId(userId, msgId);
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;

  thread.messages = silent
    ? thread.messages.filter((m) => m.id !== msgId)
    : thread.messages.map((m) =>
        m.id === msgId
          ? { ...m, deletedForEveryone: true, body: "", mediaUrl: undefined, reactions: undefined }
          : m,
      );
  map[peerId] = thread;
  writeLocalDmThreadsMap(userId, map);
  await relaySignal(userId, peerId, { type: "dm_unsend", msgId, silent });
}

export async function markViewOnceOpened(
  userId: string,
  peerId: string,
  msgId: string,
) {
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;

  thread.messages = thread.messages.map((m) =>
    m.id === msgId ? { ...m, viewedOnce: true, mediaUrl: undefined } : m,
  );
  map[peerId] = thread;
  writeLocalDmThreadsMap(userId, map);
  await relaySignal(userId, peerId, { type: "dm_view_once", msgId });
}

export async function markThreadRead(userId: string, peerId: string) {
  const map = getLocalDmThreadsMap(userId);
  const thread = map[peerId];
  if (!thread) return;

  const unreadIncomingIds: string[] = [];
  thread.messages = thread.messages.map((m) => {
    if (m.senderId === peerId && m.status !== "read") {
      unreadIncomingIds.push(m.id);
      return { ...m, status: "read" };
    }
    return m;
  });

  if (unreadIncomingIds.length > 0) {
    map[peerId] = thread;
    writeLocalDmThreadsMap(userId, map);
    await relaySignal(userId, peerId, {
      type: "dm_receipt",
      msgIds: unreadIncomingIds,
      status: "read",
    });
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
    throw new Error("Invalid backup file");
  }
  let importedCount = 0;
  for (const thread of Object.values(parsed.threads)) {
    if (!thread?.peerId || !Array.isArray(thread.messages)) continue;
    for (const msg of thread.messages) {
      if (msg?.id && msg?.senderId && msg?.recipientId) {
        saveLocalDmMessage(userId, thread.peerId, thread.peerName || "Student", msg);
        importedCount++;
      }
    }
  }
  return importedCount;
}

function decodeWireBody(rawBody: string, rowId: string): DmWireMessage {
  if (rawBody.startsWith(DM_MSG_PREFIX)) {
    try {
      const parsed = JSON.parse(rawBody.slice(DM_MSG_PREFIX.length)) as Partial<DmWireMessage>;
      return {
        id: parsed.id || rowId,
        kind: parsed.kind || "text",
        body: parsed.body || "",
        mediaUrl: parsed.mediaUrl,
        audioDurationSec: parsed.audioDurationSec,
        replyTo: parsed.replyTo,
      };
    } catch {}
  }
  return { id: rowId, kind: "text", body: rawBody };
}

/**
 * Syncs relayed messages and control signals (ticks, reactions, unsends, view-once)
 * into the user's device storage and clears delivered relay rows.
 */
export async function syncRelayedDmsToLocal(userId: string): Promise<LocalDmThread[]> {
  try {
    const { data, error } = await supabase
      .from("private_messages")
      .select("*")
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: true })
      .limit(120);

    if (!error && Array.isArray(data) && data.length > 0) {
      const peerIds = Array.from(
        new Set(data.map((m) => (m.sender_id === userId ? m.recipient_id : m.sender_id))),
      );
      const names = await fetchPublicProfiles(peerIds);
      const deliveredIncomingIds: string[] = [];
      const deliveredByPeer: Record<string, string[]> = {};

      for (const m of data) {
        const isSelfChat = m.sender_id === userId && m.recipient_id === userId;
        const peerId = isSelfChat ? userId : m.sender_id === userId ? m.recipient_id : m.sender_id;

        if (m.body.startsWith(DM_SIG_PREFIX)) {
          if (m.recipient_id === userId && !isSelfChat) {
            try {
              const sig = JSON.parse(m.body.slice(DM_SIG_PREFIX.length)) as DmSignal;
              applySignalToLocal(userId, peerId, sig);
            } catch {}
            deliveredIncomingIds.push(m.id);
          }
          continue;
        }

        const wire = decodeWireBody(m.body, m.id);
        const peerName = isSelfChat ? "Saved Messages" : names.get(peerId)?.display_name ?? "Student";
        saveLocalDmMessage(userId, peerId, peerName, {
          id: wire.id,
          senderId: m.sender_id,
          recipientId: m.recipient_id,
          kind: wire.kind,
          body: wire.body,
          mediaUrl: wire.mediaUrl,
          audioDurationSec: wire.audioDurationSec,
          replyTo: wire.replyTo,
          status: m.sender_id === userId ? (isSelfChat ? "read" : "sent") : "delivered",
          createdAt: m.created_at,
        });

        if (m.recipient_id === userId && !isSelfChat) {
          deliveredIncomingIds.push(m.id);
          if (!deliveredByPeer[peerId]) deliveredByPeer[peerId] = [];
          deliveredByPeer[peerId].push(wire.id);
        }
      }

      for (const [peerId, msgIds] of Object.entries(deliveredByPeer)) {
        if (msgIds.length > 0) {
          void relaySignal(userId, peerId, {
            type: "dm_receipt",
            msgIds,
            status: "delivered",
          });
        }
      }

      if (deliveredIncomingIds.length > 0) {
        void supabase.from("private_messages").delete().in("id", deliveredIncomingIds);
      }
    }
  } catch {
    // Offline fallback
  }
  return getLocalDmThreads(userId);
}

/**
 * Sends a rich DM (text, image, 1-time view photo, audio, gif, or sticker).
 */
export async function sendDirectMessage({
  senderId,
  senderName,
  recipientId,
  recipientName,
  kind = "text",
  body = "",
  mediaUrl,
  audioDurationSec,
  replyTo,
}: {
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName?: string;
  kind?: DmKind;
  body?: string;
  mediaUrl?: string;
  audioDurationSec?: number;
  replyTo?: DmReplyRef;
}) {
  const cleanBody = body.trim().slice(0, 2000);
  if (kind === "text" && !cleanBody) throw new Error("Write a message first");
  if (kind !== "text" && kind !== "study_card" && !mediaUrl) throw new Error("Attachment is missing");

  const clientMsgId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const wire: DmWireMessage = {
    id: clientMsgId,
    kind,
    body: cleanBody,
    ...(mediaUrl ? { mediaUrl } : {}),
    ...(audioDurationSec ? { audioDurationSec } : {}),
    ...(replyTo ? { replyTo } : {}),
  };

  const isSelfChat = recipientId === senderId;
  const serialized = `${DM_MSG_PREFIX}${JSON.stringify(wire)}`;
  let insertedCreatedAt: string | undefined;
  try {
    const { data: inserted, error } = await supabase
      .from("private_messages")
      .insert({
        sender_id: senderId,
        recipient_id: recipientId,
        body: serialized,
      })
      .select("id, created_at")
      .maybeSingle();
    if (error && !isSelfChat) throw error;
    insertedCreatedAt = inserted?.created_at;
  } catch (err) {
    if (!isSelfChat) throw err;
  }

  const localMsg: LocalDmMessage = {
    id: clientMsgId,
    senderId,
    recipientId,
    kind,
    body: cleanBody,
    mediaUrl,
    audioDurationSec,
    replyTo,
    status: isSelfChat ? "read" : "sent",
    createdAt: insertedCreatedAt || nowIso,
  };
  saveLocalDmMessage(
    senderId,
    recipientId,
    isSelfChat ? "Saved Messages" : recipientName || "Student",
    localMsg,
  );

  if (isSelfChat) return;

  const snippet = getDmPreviewText(localMsg).slice(0, 90);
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

  // Trigger background Web Push notification to recipient's subscribed devices
  try {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    if (token) {
      void fetch("/api/web-push", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "send_dm_push",
          targetUserId: recipientId,
          title: senderName,
          body: snippet,
          url: "/feed?tab=dm",
        }),
      }).catch(() => {});
    }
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
    const active = dmUnreadSubscriptions.get(userId);
    if (active) {
      active.refs += 1;
    } else {
      const channel = supabase
        .channel(`dm-unread-${userId}-${crypto.randomUUID()}`)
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
      dmUnreadSubscriptions.set(userId, { channel, refs: 1 });
    }

    return () => {
      const current = dmUnreadSubscriptions.get(userId);
      if (!current) return;
      current.refs -= 1;
      if (current.refs === 0) {
        dmUnreadSubscriptions.delete(userId);
        void supabase.removeChannel(current.channel);
      }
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
        .select("id, created_at, recipient_id, sender_id, body")
        .eq("recipient_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) return [];
      return data ?? [];
    },
  });

  if (!userId) return 0;
  void localVersion;

  const contactMeta = getDmContactMetaMap(userId);
  const remoteUnread = (q.data ?? []).filter((m) => {
    if (m.body.startsWith(DM_SIG_PREFIX)) return false;
    if ((Date.parse(m.created_at) || 0) <= seenAt) return false;
    return !contactMeta[(m as { sender_id?: string }).sender_id || ""]?.muted;
  }).length;

  const localUnread = getLocalDmThreads(userId).reduce((acc, t) => {
    if (contactMeta[t.peerId]?.muted) return acc;
    const count = t.messages.filter(
      (m) =>
        m.recipientId === userId &&
        !m.deletedForEveryone &&
        (Date.parse(m.createdAt) || 0) > seenAt,
    ).length;
    return acc + count;
  }, 0);

  return Math.max(remoteUnread, localUnread);
}
