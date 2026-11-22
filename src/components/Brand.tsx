import { useBranding } from "@/lib/branding";

export interface BrandProps {
  compact?: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  className?: string;
  iconOnly?: boolean;
  textOnly?: boolean;
}

/**
 * Futuristic Stylized "X" for Study SparkX
 * Features dual aerodynamic cyber-angled blades in electric flame gradient,
 * layered 3D depth, and a radiant 4-point starburst diamond spark at its core.
 */
export function CoolX({
  size = "md",
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const dim =
    size === "xs"
      ? 13
      : size === "sm"
      ? 17
      : size === "lg"
      ? 27
      : size === "xl"
      ? 35
      : 21;

  return (
    <span className={`inline-flex items-center shrink-0 select-none align-middle -mt-0.5 ml-0.5 ${className}`}>
      <svg
        viewBox="0 0 32 32"
        width={dim}
        height={dim}
        className="overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`coolXGrad1-${dim}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3815" />
            <stop offset="50%" stopColor="#FF7A00" />
            <stop offset="100%" stopColor="#FFBA08" />
          </linearGradient>
          <linearGradient id={`coolXGrad2-${dim}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFAE00" />
            <stop offset="50%" stopColor="#FF5520" />
            <stop offset="100%" stopColor="#E02400" />
          </linearGradient>
          <filter id={`coolXGlow-${dim}`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" floodColor="#FF5A36" floodOpacity="0.55" />
          </filter>
        </defs>
        {/* Main Blade 1 (\) with futuristic tapered edge */}
        <polygon points="6,5 13,5 26,27 19,27" fill={`url(#coolXGrad1-${dim})`} filter={`url(#coolXGlow-${dim})`} />
        {/* Top Right Arm of Blade 2 */}
        <polygon points="26,5 19,5 17.5,12 21.8,12" fill={`url(#coolXGrad2-${dim})`} filter={`url(#coolXGlow-${dim})`} />
        {/* Bottom Left Arm of Blade 2 */}
        <polygon points="10.2,20 14.5,20 13,27 6,27" fill={`url(#coolXGrad2-${dim})`} filter={`url(#coolXGlow-${dim})`} />
        {/* Radiant Star Spark Center */}
        <path d="M 16,9.5 Q 16,16 9.5,16 Q 16,16 16,22.5 Q 16,16 22.5,16 Q 16,16 16,9.5 Z" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="2" fill="#FFE680" />
      </svg>
    </span>
  );
}

/**
 * Official Study SparkX Squircle Icon
 * Warm coral-to-crimson gradient with glowing cyber-spark X badge
 */
export function StudySparkIcon({
  size = 36,
  className = "",
  rounded = true,
}: {
  size?: number | string;
  className?: string;
  rounded?: boolean;
}) {
  const pixelSize = typeof size === "number" ? `${size}px` : size;
  const numSize = typeof size === "number" ? size : 36;
  const innerIconSize = Math.max(16, Math.round(numSize * 0.65));

  return (
    <div
      style={{ width: pixelSize, height: pixelSize }}
      className={`relative shrink-0 overflow-hidden ${rounded ? "rounded-[24%]" : ""} shadow-md group-hover:scale-105 transition-all bg-gradient-to-br from-[#FF5520] via-[#FF2600] to-[#7A0C00] flex items-center justify-center border border-white/25 shadow-[#FF5A36]/30 ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/20 pointer-events-none" />
      <svg viewBox="0 0 32 32" width={innerIconSize} height={innerIconSize} className="relative z-10">
        <defs>
          <linearGradient id={`icW1-${numSize}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFD4C2" />
          </linearGradient>
          <linearGradient id={`icW2-${numSize}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF5EE" />
            <stop offset="100%" stopColor="#FFBCA0" />
          </linearGradient>
          <filter id={`icGlow-${numSize}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#000000" floodOpacity="0.35" />
          </filter>
        </defs>
        <polygon points="6,5 13,5 26,27 19,27" fill={`url(#icW1-${numSize})`} filter={`url(#icGlow-${numSize})`} />
        <polygon points="26,5 19,5 17.5,12 21.8,12" fill={`url(#icW2-${numSize})`} filter={`url(#icGlow-${numSize})`} />
        <polygon points="10.2,20 14.5,20 13,27 6,27" fill={`url(#icW2-${numSize})`} filter={`url(#icGlow-${numSize})`} />
        <path d="M 16,9.5 Q 16,16 9.5,16 Q 16,16 16,22.5 Q 16,16 22.5,16 Q 16,16 16,9.5 Z" fill="#FFE066" />
        <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

/**
 * Official Study Spark Combined Wordmark & Icon Logo
 * Features official coral squircle spark badge + "Study Spark" duotone typography.
 */
export function StudySparkOfficialLogo({
  height = 36,
  className = "",
}: {
  height?: number | string;
  className?: string;
}) {
  const pixelHeight = typeof height === "number" ? `${height}px` : height;

  return (
    <div
      style={{ height: pixelHeight }}
      className={`relative inline-flex items-center shrink-0 group-hover:scale-105 transition-transform ${className}`}
    >
      <img
        src="/brand/study-spark-logo.png?v=20261119"
        alt="Study Spark"
        style={{ height: pixelHeight, width: "auto" }}
        className="h-full w-auto object-contain pointer-events-none select-none max-h-full"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = "/brand/study-spark-icon.png?v=20261119";
        }}
      />
    </div>
  );
}

/**
 * Official Study Spark Duotone Typography
 * "Study" in deep midnight navy (#0B1E46 / white in dark mode)
 * "Spark" in warm bold coral-orange (#E5613A)
 */
export function BrandText({
  name = "Study SparkX",
  size = "md",
  className = "",
}: {
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const textSize =
    size === "xs"
      ? "text-xs"
      : size === "sm"
      ? "text-sm sm:text-base"
      : size === "lg"
      ? "text-xl sm:text-2xl"
      : size === "xl"
      ? "text-2xl sm:text-3xl"
      : "text-base sm:text-lg";

  const isDefaultBrand =
    !name ||
    name.trim().toLowerCase() === "study spark" ||
    name.trim().toLowerCase() === "studyspark" ||
    name.trim().toLowerCase() === "study sparkx" ||
    name.trim().toLowerCase() === "studysparkx" ||
    name.trim().toLowerCase() === "sparkx";

  if (isDefaultBrand) {
    return (
      <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-center ${textSize} ${className}`}>
        <span className="text-[#0B1E46] dark:text-white transition-colors">Study</span>
        <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors">Spark</span>
        <CoolX size={size} />
      </span>
    );
  }

  // If a custom brand name ends with "X", render the stylized CoolX
  if (/x$/i.test(name.trim())) {
    const base = name.trim().slice(0, -1);
    const parts = base.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (
        <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-center ${textSize} ${className}`}>
          <span className="text-[#0B1E46] dark:text-white transition-colors">{parts[0]}</span>
          <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors">{parts.slice(1).join(" ")}</span>
          <CoolX size={size} />
        </span>
      );
    }
    return (
      <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-center ${textSize} ${className}`}>
        <span className="text-[#E5613A] dark:text-[#FF7247] transition-colors">{base}</span>
        <CoolX size={size} />
      </span>
    );
  }

  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (
      <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-baseline ${textSize} ${className}`}>
        <span className="text-[#0B1E46] dark:text-white transition-colors">{parts[0]}</span>
        <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors">{parts.slice(1).join(" ")}</span>
      </span>
    );
  }

  return (
    <span className={`font-display font-black tracking-tight leading-none select-none text-[#0B1E46] dark:text-white ${textSize} ${className}`}>
      {name}
    </span>
  );
}

export function Brand({
  compact = false,
  size = "md",
  showTagline = true,
  className = "",
  iconOnly = false,
  textOnly = false,
}: BrandProps) {
  const b = useBranding();
  const mode = b.inAppLogoMode;
  const logoSrc = mode === "official"
    ? (b.pwaLogo || "/brand/study-spark-icon.png")
    : (b.logoUrl || b.logo || "/brand/study-spark-icon.png");

  const iconDims =
    size === "xs"
      ? "size-6"
      : size === "sm"
      ? "size-7 sm:size-8"
      : size === "lg"
      ? "size-10 sm:size-12"
      : size === "xl"
      ? "size-14 sm:size-16"
      : "size-9";

  const numSize =
    size === "xs" ? 24 : size === "sm" ? 30 : size === "lg" ? 44 : size === "xl" ? 58 : 36;

  if (textOnly) {
    return <BrandText name={b.name} size={size} className={className} />;
  }

  return (
    <span className={`brand-pop group inline-flex items-center gap-2.5 ${className}`}>
      {mode === "official" ? (
        <StudySparkIcon size={numSize} />
      ) : mode === "custom" && logoSrc ? (
        <div className={`flex ${iconDims} items-center justify-center rounded-2xl border border-border/60 bg-card p-0.5 shadow-sm shrink-0 overflow-hidden group-hover:scale-105 transition-transform`}>
          <img
            src={logoSrc}
            alt={b.name}
            width={numSize}
            height={numSize}
            className="brand-mark size-full rounded-xl object-contain shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/brand/study-spark-icon.png";
            }}
          />
        </div>
      ) : mode === "reticle" ? (
        <div className={`flex ${iconDims} items-center justify-center rounded-2xl border border-brand/40 bg-brand/10 text-brand shadow-inner shrink-0 group-hover:scale-105 transition-transform`}>
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 9A8 8 0 0 1 9 4.5" />
            <path d="M15 4.5A8 8 0 0 1 19.5 9" />
            <path d="M19.5 15A8 8 0 0 1 15 19.5" />
            <path d="M9 19.5A8 8 0 0 1 4.5 15" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
          </svg>
        </div>
      ) : mode === "orbital" ? (
        <div className={`flex ${iconDims} items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 text-primary shadow-inner shrink-0 group-hover:scale-105 transition-transform`}>
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
            <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
          </svg>
        </div>
      ) : mode === "flame" ? (
        <div className={`flex ${iconDims} items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-500 shadow-inner shrink-0 group-hover:scale-105 transition-transform`}>
          <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.5c1.5 2.5 4 4.5 4 8.5a6 6 0 0 1-12 0c0-2.5 1.5-5 3.5-6.5-.5 2 0 3.5 1.5 4.5.5-2 1.5-4 3-6.5z" />
          </svg>
        </div>
      ) : mode === "text" ? null : (
        <StudySparkIcon size={numSize} />
      )}

      {!iconOnly && (
        <span className="flex flex-col justify-center">
          <BrandText name={b.name} size={size} />
          {!compact && showTagline && b.tagline && (
            <small className="mt-1 block text-[11px] font-semibold text-ink/50 dark:text-muted-foreground">
              {b.tagline}
            </small>
          )}
        </span>
      )}
    </span>
  );
}
