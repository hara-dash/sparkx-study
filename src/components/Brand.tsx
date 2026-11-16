import mark from "@/assets/aster-mark.svg";
import { useBranding } from "@/lib/branding";

export function Brand({ compact = false }: { compact?: boolean }) {
  const b = useBranding();
  const logoSrc = b.logoUrl || b.logo;
  const mode = b.inAppLogoMode;

  return (
    <span className="brand-pop group flex items-center gap-2.5">
      {mode === "custom" && logoSrc ? (
        <img
          src={logoSrc}
          alt={b.name}
          width={40}
          height={40}
          className="brand-mark size-9 rounded-full object-contain shrink-0"
        />
      ) : mode === "text" ? null : (
        <div className="flex size-9 items-center justify-center rounded-full bg-brand/15 text-brand shadow-inner shrink-0">
          <span className="text-base font-black">⚡</span>
        </div>
      )}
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
