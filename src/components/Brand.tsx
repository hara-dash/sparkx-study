import mark from "@/assets/aster-mark.svg";
import { useBranding } from "@/lib/branding";

export function Brand({ compact = false }: { compact?: boolean }) {
  const b = useBranding();
  return (
    <span className="brand-pop group flex min-w-0 items-center gap-2.5">
      <img src={b.logoUrl ?? mark} alt="" width={40} height={40} className="brand-mark size-10 shrink-0 rounded-xl object-contain" />
      <span className="min-w-0">
        <strong className="brand-name block whitespace-nowrap font-display text-[17px] leading-none">
          {b.name.split("").map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 45}ms` }}>{c === " " ? "\u00a0" : c}</span>
          ))}
        </strong>
        {!compact && b.tagline && (
          <small className="mt-1 block whitespace-nowrap text-[11px] font-semibold text-ink/50">{b.tagline}</small>
        )}
      </span>
    </span>
  );
}
