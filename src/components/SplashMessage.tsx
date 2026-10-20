import { EncryptedText } from "@/components/ui/encrypted-text";

export function firstNameOf(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined) {
  const raw = (user?.user_metadata?.["display_name"] as string | undefined) || user?.email?.split("@")[0] || "";
  return raw.trim().split(/\s+/)[0] ?? "";
}

/** Full-screen decoding message (welcome, goodbye, loading). */
export function SplashMessage({ text }: { text: string }) {
  return (
    <div role="status" className="fixed inset-0 z-[100] grid place-items-center bg-cream px-6 text-center text-ink">
      <EncryptedText text={text} className="font-display text-2xl font-extrabold uppercase sm:text-4xl" revealDelayMs={40}
        encryptedClassName="text-ink/30" revealedClassName="text-ink" />
    </div>
  );
}
