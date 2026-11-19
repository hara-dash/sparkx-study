import { useEffect } from "react";
import { EncryptedText } from "@/components/ui/encrypted-text";

/**
 * Resolves a genuine first name for a user.
 * Prioritizes:
 * 1. user_metadata.given_name / first_name (Google OAuth, Apple, etc.)
 * 2. user_metadata.name / full_name / display_name
 * 3. profile display_name
 * 4. Clean alphabetic name extracted from email prefix (e.g. "rohit.sharma99" -> "Rohit")
 * NEVER returns raw email usernames or alphanumeric gibberish.
 */
export function firstNameOf(
  user: { email?: string | null; user_metadata?: Record<string, unknown> | null } | null | undefined,
  profileDisplayName?: string | null
): string {
  const meta = user?.user_metadata || {};

  const cleanToken = (val: unknown): string => {
    if (!val || typeof val !== "string") return "";
    const trimmed = val.trim();
    if (!trimmed || trimmed.includes("@")) return "";
    // Ignore generic/placeholder names
    if (/^(anonymous|incognito|student|user|admin|test|demo)/i.test(trimmed)) return "";
    const firstWord = trimmed.split(/\s+/)[0] || "";
    const alphaOnly = firstWord.replace(/[^a-zA-Z]/g, "");
    if (alphaOnly.length >= 2) {
      return alphaOnly.charAt(0).toUpperCase() + alphaOnly.slice(1).toLowerCase();
    }
    return "";
  };

  // 1. Given name / first name from OAuth (Google, Apple, etc.)
  const explicitFirst = cleanToken(meta["given_name"]) || cleanToken(meta["first_name"]);
  if (explicitFirst) return explicitFirst;

  // 2. Full name or display name from metadata
  const metaName = cleanToken(meta["name"]) || cleanToken(meta["full_name"]) || cleanToken(meta["display_name"]);
  if (metaName) return metaName;

  // 3. Profile display name
  const profName = cleanToken(profileDisplayName);
  if (profName) return profName;

  // 4. Clean alphabetic name extracted from email prefix (e.g. "aryan.verma24" -> "Aryan")
  if (user?.email) {
    const prefix = user.email.split("@")[0] || "";
    const parts = prefix.split(/[._\-\d]+/);
    for (const part of parts) {
      const candidate = cleanToken(part);
      if (candidate) return candidate;
    }
  }

  return "";
}

/** Full-screen decoding message (welcome, goodbye, loading). */
export function SplashMessage({
  text,
  onDismiss,
}: {
  text: string;
  onDismiss?: () => void;
}) {
  useEffect(() => {
    if (!onDismiss) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onDismiss]);

  return (
    <div
      role="status"
      onClick={() => onDismiss?.()}
      className={`fixed inset-0 z-[100] grid place-items-center bg-cream px-6 text-center text-ink select-none ${
        onDismiss ? "cursor-pointer" : ""
      }`}
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-3 rounded-[32px] bg-gradient-to-tr from-brand/30 via-accent/20 to-brand/10 blur-xl animate-pulse" />
          <div className="relative size-20 sm:size-24 rounded-[26%] overflow-hidden shadow-2xl ring-2 ring-brand/30 bg-card p-1">
            <img
              src="/brand/study-spark-icon.png?v=20261119"
              alt="Study Spark"
              className="size-full object-contain pointer-events-none select-none animate-in zoom-in-75 duration-300"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/favicon.png?v=20261119";
              }}
            />
          </div>
        </div>
        <EncryptedText
          text={text}
          className="font-display text-2xl font-extrabold uppercase sm:text-4xl"
          revealDelayMs={40}
          encryptedClassName="text-ink/30"
          revealedClassName="text-ink"
        />
        {onDismiss && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink/40 transition-opacity hover:text-ink/70">
            Tap anywhere to continue
          </p>
        )}
      </div>
    </div>
  );
}
