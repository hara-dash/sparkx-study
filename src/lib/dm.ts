import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const DM_SEEN_PREFIX = "sparkx_dm_seen_at_";
const DM_EVENT = "sparkx-dm-updated";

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
  window.dispatchEvent(new CustomEvent(DM_EVENT));
}

/**
 * Sends a private message (DM) and notifies the recipient via inbox_messages + Realtime.
 */
export async function sendDirectMessage({
  senderId,
  senderName,
  recipientId,
  body,
}: {
  senderId: string;
  senderName: string;
  recipientId: string;
  body: string;
}) {
  const cleanBody = body.trim().slice(0, 2000);
  if (!cleanBody) throw new Error("Write a message first");

  const { error } = await supabase.from("private_messages").insert({
    sender_id: senderId,
    recipient_id: recipientId,
    body: cleanBody,
  });
  if (error) throw error;

  const snippet = cleanBody.length > 90 ? cleanBody.slice(0, 90) + "..." : cleanBody;
  const payload = {
    type: "mention",
    kind: "dm",
    senderId,
    senderName,
    context: "Direct Message (DM)",
    text: snippet,
    url: "/feed?tab=dm",
    createdAt: new Date().toISOString(),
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

  useEffect(() => {
    setSeenAt(getDmSeenAt(userId));
    const onUpdate = () => setSeenAt(getDmSeenAt(userId));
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

  if (!userId || !q.data) return 0;
  return q.data.filter((m) => (Date.parse(m.created_at) || 0) > seenAt).length;
}
