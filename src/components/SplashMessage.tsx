import { useEffect } from "react";
import { EncryptedText } from "@/components/ui/encrypted-text";

export function firstNameOf(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined) {
  const raw = (user?.user_metadata?.["display_name"] as string | undefined) || user?.email?.split("@")[0] || "";
  return raw.trim().split(/\s+/)[0] ?? "";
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
