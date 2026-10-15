import mark from "@/assets/aster-mark.svg";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src={mark} alt="" width={40} height={40} className="size-10 rounded-md" />
      <span>
        <strong className="block font-display text-[17px] leading-none">Study Champ</strong>
        {!compact && (
          <small className="mt-1 block text-[11px] font-semibold text-ink/50">
            Make every hour count.
          </small>
        )}
      </span>
    </span>
  );
}
