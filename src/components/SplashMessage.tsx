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
      <div className="flex flex-col items-center">
        <EncryptedText
          text={text}
          className="font-display text-2xl font-extrabold uppercase sm:text-4xl"
          revealDelayMs={40}
          encryptedClassName="text-ink/30"
          revealedClassName="text-ink"
        />
        {onDismiss && (
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink/40 transition-opacity hover:text-ink/70">
            Tap anywhere to continue
          </p>
        )}
      </div>
    </div>
  );
}
