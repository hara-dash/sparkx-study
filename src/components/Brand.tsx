import mark from "@/assets/aster-mark.svg";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-pop group flex items-center gap-2.5">
      <img src={mark} alt="" width={40} height={40} className="brand-mark size-10 rounded-xl" />
      <span>
        <strong className="brand-name block font-display text-[17px] leading-none">
          {"Study Spark".split("").map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 45}ms` }}>{c === " " ? "\u00a0" : c}</span>
          ))}
        </strong>
        {!compact && (
          <small className="mt-1 block text-[11px] font-semibold text-ink/50">
            Make every hour count.
          </small>
        )}
      </span>
    </span>
  );
}
