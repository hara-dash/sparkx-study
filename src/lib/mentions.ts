import { supabase } from "@/integrations/supabase/client";

export interface MentionData {
  type: "mention";
  senderId: string;
  senderName: string;
  context: string; // e.g. "Circle Chat", "Community Feed", "Comment"
  text: string;
  url: string;
  createdAt: string;
}

/**
 * Extracts mention tags from message text, e.g. "@rahul", "@aryan_99", "@Priya"
 */
export function extractMentions(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/@([a-zA-Z0-9_\u00C0-\u017F]+)/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

/**
 * Plays a pleasant, subtle two-tone audio chime using the Web Audio API
 * when an in-app mention or notification arrives.
 */
export function playMentionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    // First tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.18);

    // Second tone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880, now + 0.1); // A5
    gain2.gain.setValueAtTime(0.22, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.38);
  } catch {
    // AudioContext blocked or not supported - silent fallback
  }
}

/**
 * Sends in-app mention notifications to tagged users.
 * Inserts an inbox_messages record and broadcasts via Supabase Realtime for instant popup toasts.
 */
export async function dispatchMentions({
  text,
  senderId,
  senderName,
  context,
  url,
}: {
  text: string;
  senderId: string;
  senderName: string;
  context: string;
  url: string;
}) {
  const tags = extractMentions(text);
  if (tags.length === 0) return;

  try {
    // 1. Fetch public profiles to resolve tagged usernames / display names
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name")
      .limit(200);

    if (!profiles || profiles.length === 0) return;

    // Match tags to user IDs (case-insensitive substring or exact match)
    const targetUsers: Array<{ id: string; display_name: string }> = [];
    for (const tag of tags) {
      const match = profiles.find((p) => {
        if (!p.display_name || p.id === senderId) return false;
        const normalized = p.display_name.toLowerCase().replace(/\s+/g, "");
        const firstName = p.display_name.toLowerCase().split(/\s+/)[0] ?? "";
        return normalized === tag || firstName === tag || normalized.includes(tag);
      });
      if (match && !targetUsers.some((u) => u.id === match.id)) {
        targetUsers.push(match);
      }
    }

    if (targetUsers.length === 0) return;

    const snippet = text.length > 90 ? text.slice(0, 90) + "..." : text;
    const now = new Date().toISOString();

    for (const target of targetUsers) {
      const payload: MentionData = {
        type: "mention",
        senderId,
        senderName,
        context,
        text: snippet,
        url,
        createdAt: now,
      };

      // A. Insert into inbox_messages so it appears in personal notifications
      try {
        await supabase.from("inbox_messages").insert({
          user_id: target.id,
          body: JSON.stringify(payload),
        });
      } catch (err) {
        console.warn("inbox_messages insert error:", err);
      }

      // B. Broadcast over Supabase Realtime channel for instant in-app popups & chimes
      try {
        const channel = supabase.channel(`user-mentions-${target.id}`);
        await channel.subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.send({
              type: "broadcast",
              event: "new-mention",
              payload,
            });
            void supabase.removeChannel(channel);
          }
        });
      } catch (bcErr) {
        console.warn("Broadcast error:", bcErr);
      }
    }
  } catch (error) {
    console.warn("dispatchMentions failed gracefully:", error);
  }
}
