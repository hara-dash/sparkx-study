import { useBranding } from "@/lib/branding";

export function Brand({ compact = false }: { compact?: boolean }) {
  const b = useBranding();
  const mode = b.inAppLogoMode;
  const logoSrc = mode === "official"
    ? (b.pwaLogo || "/app-launcher-icon.png")
    : (b.logoUrl || b.logo || "/app-launcher-icon.png");

  return (
    <span className="brand-pop group flex items-center gap-2.5">
      {mode === "official" || (mode === "custom" && logoSrc) ? (
        <div className="flex size-9 items-center justify-center rounded-2xl border border-border/60 bg-card p-0.5 shadow-sm shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
          <img
            src={logoSrc}
            alt={b.name}
            width={36}
            height={36}
            className="brand-mark size-full rounded-xl object-contain shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/app-launcher-icon.png";
            }}
          />
        </div>
      ) : mode === "reticle" ? (
        <div className="flex size-9 items-center justify-center rounded-2xl border border-brand/40 bg-brand/10 text-brand shadow-inner shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 9A8 8 0 0 1 9 4.5" />
            <path d="M15 4.5A8 8 0 0 1 19.5 9" />
            <path d="M19.5 15A8 8 0 0 1 15 19.5" />
            <path d="M9 19.5A8 8 0 0 1 4.5 15" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
          </svg>
        </div>
      ) : mode === "orbital" ? (
        <div className="flex size-9 items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 text-primary shadow-inner shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
            <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
          </svg>
        </div>
      ) : mode === "flame" ? (
        <div className="flex size-9 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-500 shadow-inner shrink-0 group-hover:scale-105 transition-transform">
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.5c1.5 2.5 4 4.5 4 8.5a6 6 0 0 1-12 0c0-2.5 1.5-5 3.5-6.5-.5 2 0 3.5 1.5 4.5.5-2 1.5-4 3-6.5z" />
          </svg>
        </div>
      ) : mode === "text" ? null : (
        <div className="flex size-9 items-center justify-center rounded-2xl bg-brand/15 text-brand shadow-inner shrink-0 group-hover:scale-105 transition-transform">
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
