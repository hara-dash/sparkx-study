import mark from "@/assets/aster-mark.svg";
import { useBranding } from "@/lib/branding";

export function Brand({ compact = false }: { compact?: boolean }) {
  const b = useBranding();
  return (
    <span className="brand-pop group flex items-center gap-2.5">
      <img src={b.logoUrl ?? mark} alt="" width={40} height={40} className="brand-mark size-10 rounded-xl object-contain" />
      <span>
        <strong className="brand-name block font-display text-[17px] leading-none">
          {b.name.split("").map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 45}ms` }}>{c === " " ? "\u00a0" : c}</span>
          ))}
        </strong>
        {!compact && b.tagline && (
          <small className="mt-1 block text-[11px] font-semibold text-ink/50">{b.tagline}</small>
        )}
      </span>
    </span>
  );
}
