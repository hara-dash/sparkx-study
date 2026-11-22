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
 * Stylized Creative "X" for Study SparkX
 * Matching the exact geometric vector reference:
 * A bold, aerodynamic right chevron (<) nested with dual sharp cyber-wings on the left,
 * in Study Spark's signature electric flame gradient (#FF3815 -> #FF7247 -> #FFBA08).
 */
export function CoolX({
  size = "md",
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const width =
    size === "xs"
      ? 10
      : size === "sm"
      ? 13
      : size === "lg"
      ? 20
      : size === "xl"
      ? 26
      : 16;
  const height =
    size === "xs"
      ? 12
      : size === "sm"
      ? 15
      : size === "lg"
      ? 23
      : size === "xl"
      ? 30
      : 18;

  return (
    <span className={`inline-flex items-center shrink-0 select-none align-middle -mt-0.5 -ml-[1px] ${className}`}>
      <svg
        viewBox="4.5 3 23 26"
        width={width}
        height={height}
        className="overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`coolXRef1-${width}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3815" />
            <stop offset="50%" stopColor="#FF7247" />
            <stop offset="100%" stopColor="#FFBA08" />
          </linearGradient>
          <linearGradient id={`coolXRef2-${width}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF5520" />
            <stop offset="100%" stopColor="#FFAE00" />
          </linearGradient>
          <filter id={`coolXGlow-${width}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#FF5A36" floodOpacity="0.4" />
          </filter>
        </defs>
        {/* Right continuous chevron (<) */}
        <polygon
          points="21.5,3 27.5,3 16.5,16 27.5,29 21.5,29 10.5,16"
          fill={`url(#coolXRef1-${width})`}
          filter={`url(#coolXGlow-${width})`}
        />
        {/* Top-Left Wing */}
        <polygon
          points="4.5,7.5 10.5,7.5 13.2,10.69 10.2,14.23"
          fill={`url(#coolXRef2-${width})`}
          filter={`url(#coolXGlow-${width})`}
        />
        {/* Bottom-Left Wing */}
        <polygon
          points="4.5,24.5 10.5,24.5 13.2,21.31 10.2,17.77"
          fill={`url(#coolXRef2-${width})`}
          filter={`url(#coolXGlow-${width})`}
        />
      </svg>
    </span>
  );
}

/**
 * Official Study Spark Squircle Icon
 * Restores the user's original crafted app icon with clean edge-cut squircle corners
 * and transparent background (no white edges/background peeking through).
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

  return (
    <div
      style={{ width: pixelSize, height: pixelSize }}
      className={`relative shrink-0 overflow-hidden ${rounded ? "rounded-[24%]" : ""} group-hover:scale-105 transition-transform bg-transparent flex items-center justify-center ${className}`}
    >
      <img
        src="/brand/study-spark-icon.png?v=20261123a"
        alt="Study SparkX"
        width={typeof size === "number" ? size : 36}
        height={typeof size === "number" ? size : 36}
        className={`size-full object-contain pointer-events-none select-none ${rounded ? "rounded-[24%]" : ""}`}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = "/favicon.png";
        }}
      />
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
        <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors inline-flex items-center">
          Spark<CoolX size={size} />
        </span>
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
          <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors inline-flex items-center">
            {parts.slice(1).join(" ")}<CoolX size={size} />
          </span>
        </span>
      );
    }
    return (
      <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-center ${textSize} ${className}`}>
        <span className="text-[#E5613A] dark:text-[#FF7247] transition-colors inline-flex items-center">
          {base}<CoolX size={size} />
        </span>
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
        <div className={`flex ${iconDims} items-center justify-center rounded-[24%] bg-transparent shrink-0 overflow-hidden group-hover:scale-105 transition-transform`}>
          <img
            src={logoSrc}
            alt={b.name}
            width={numSize}
            height={numSize}
            className="brand-mark size-full rounded-[24%] object-contain shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/brand/study-spark-icon.png?v=20261119";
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
