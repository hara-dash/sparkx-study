import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { acceptChatRules, hasAcceptedChatRules, useChatRulesAccepted } from "./ChatRulesDialog";

export { acceptChatRules, hasAcceptedChatRules, useChatRulesAccepted };

/* ─────────────────────────────────────────────────────────────────────────
   COMMUNITY RULES MODAL
   Shown once per user before they can access circle chat or post.
   Acceptance stored in localStorage + profiles table focus_layout.
───────────────────────────────────────────────────────────────────────── */

const RULES = [
  "Be respectful — treat everyone as you'd want to be treated",
  "Stay on topic — keep discussions study-related",
  "No spam — don't flood the chat with repeated messages",
  "No hate speech, abuse, NSFW, or inappropriate content",
  "No sharing personal information of others without consent",
  "Violations result in warnings and temporary or permanent restrictions",
];

interface ChatRulesModalProps {
  onAccept: () => void;
  onDecline: () => void;
}

export function ChatRulesModal({ onAccept, onDecline }: ChatRulesModalProps) {
  const { user } = useUser();
  const [accepting, setAccepting] = useState(false);

  function handleAccept() {
    setAccepting(true);
    // Save to local storage and sync to profile JSON
    acceptChatRules(user?.id);
    setAccepting(false);
    onAccept();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-cream p-6 shadow-2xl">
        <div className="text-center mb-5">
          <div className="text-3xl mb-2">📜</div>
          <h2 className="font-display text-xl font-black text-ink">
            Community Guidelines
          </h2>
          <p className="mt-1 text-sm text-ink/55">
            Please read and agree before joining the conversation.
          </p>
        </div>

        <ul className="space-y-2.5 mb-6">
          {RULES.map((rule, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
              <span className="text-brand font-bold shrink-0">✓</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2">
          <button
            onClick={handleAccept}
            disabled={accepting}
            className="w-full rounded-2xl bg-brand px-6 py-3.5 font-display font-black text-white shadow-md transition-transform active:scale-95 disabled:opacity-60"
          >
            {accepting ? "Saving…" : "✅ I Agree, Let's Study!"}
          </button>
          <button
            onClick={onDecline}
            className="w-full rounded-2xl bg-ink/8 px-6 py-3 text-sm font-bold text-ink/60 hover:bg-ink/15 transition-colors"
          >
            ❌ Leave Circle
          </button>
        </div>

        <p className="mt-4 text-center text-[10px] text-ink/35">
          By agreeing, you confirm you have read and will follow these guidelines.
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   WARNING OVERLAY (shown after a bad-word violation)
───────────────────────────────────────────────────────────────────────── */

interface WarningOverlayProps {
  strikeCount: number;
  restrictedUntil?: string | null;
  onDismiss: () => void;
}

export function WarningOverlay({
  strikeCount,
  restrictedUntil,
  onDismiss,
}: WarningOverlayProps) {
  const isRestricted = !!restrictedUntil && new Date(restrictedUntil) > new Date();
  const timeLeft = restrictedUntil
    ? Math.max(0, Math.ceil((new Date(restrictedUntil).getTime() - Date.now()) / 3600000))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center ${
          isRestricted ? "bg-brand/10 border-2 border-brand/30" : "bg-accent/20 border-2 border-accent/40"
        }`}
      >
        <div className="text-4xl mb-3">
          {isRestricted ? "🚫" : "⚠️"}
        </div>
        <h2 className="font-display text-xl font-black text-ink">
          {isRestricted ? "Chat Restricted" : "Message Blocked"}
        </h2>

        {isRestricted ? (
          <p className="mt-2 text-sm text-ink/70">
            Your chat access has been restricted for <strong>{timeLeft}h</strong> due to
            repeated violations of community guidelines.
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink/70">
            Your message was blocked — it contains language that violates our community
            guidelines. This is{" "}
            <strong>
              Strike {strikeCount} of 3
            </strong>
            . Future violations may restrict your chat access.
          </p>
        )}

        <div className="mt-4 flex justify-center gap-1">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-2 w-8 rounded-full ${
                i <= strikeCount ? "bg-brand" : "bg-ink/15"
              }`}
            />
          ))}
        </div>

        {!isRestricted && (
          <button
            onClick={onDismiss}
            className="mt-5 w-full rounded-2xl bg-ink px-6 py-3 font-display font-black text-cream transition-transform active:scale-95"
          >
            I understand, I'll be respectful
          </button>
        )}

        {isRestricted && (
          <p className="mt-5 text-xs text-ink/40">
            Your restriction will lift automatically in {timeLeft} hour{timeLeft !== 1 ? "s" : ""}.
            Contact support if you believe this is an error.
          </p>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   useChatModeration hook
   Call this in the circle chat component before sending a message.
───────────────────────────────────────────────────────────────────────── */

// Basic bad word list — owner can extend via app_config
const DEFAULT_BAD_WORDS = [
  "fuck", "shit", "bitch", "asshole", "bastard", "cunt", "dick", "pussy",
  "nigger", "nigga", "faggot", "retard", "whore", "slut",
];

function containsBadWord(text: string, wordList: string[]): boolean {
  const lower = text.toLowerCase();
  return wordList.some((word) => {
    const regex = new RegExp(`\\b${word}\\b`, "i");
    return regex.test(lower);
  });
}

export function useChatModeration(circleId: string) {
  const { user } = useUser();
  const qc = useQueryClient();
  const [warning, setWarning] = useState<{ strikeCount: number; restrictedUntil?: string | null } | null>(null);

  // Check user profile for ban or mute from actual profiles table columns
  const profileQuery = useQuery({
    queryKey: ["user-profile-moderation", user?.id],
    enabled: !!user,
    queryFn: async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("banned, muted_until")
          .eq("id", user!.id)
          .maybeSingle();
        return data;
      } catch {
        return null;
      }
    },
  });

  const isBanned = profileQuery.data?.banned === true;
  const isMuted = !!profileQuery.data?.muted_until && new Date(profileQuery.data.muted_until) > new Date();
  const isRestricted = isBanned || isMuted;

  async function checkAndSend(
    message: string,
    sendFn: () => Promise<void>,
  ): Promise<boolean> {
    if (!user) return false;
    if (isRestricted) {
      setWarning({
        strikeCount: 3,
        restrictedUntil: profileQuery.data?.muted_until ?? null,
      });
      return false;
    }

    if (containsBadWord(message, DEFAULT_BAD_WORDS)) {
      setWarning({
        strikeCount: 1,
        restrictedUntil: null,
      });
      return false; // block abusive message cleanly
    }

    // All good — execute send
    await sendFn();
    return true;
  }

  return {
    checkAndSend,
    isRestricted: !!isRestricted,
    warning,
    clearWarning: () => setWarning(null),
    restrictedUntil: profileQuery.data?.muted_until ?? null,
  };
}
