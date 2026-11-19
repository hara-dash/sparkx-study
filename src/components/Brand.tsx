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
 * Official Study Spark Squircle Icon
 * Warm coral gradient with orbital circle, satellite node, and radiant 4-point diamond star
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
      className={`relative shrink-0 overflow-hidden ${rounded ? "rounded-[24%]" : ""} shadow-sm group-hover:scale-105 transition-transform ${className}`}
    >
      <img
        src="/brand/study-spark-icon.png?v=20261119"
        alt="Study Spark"
        width={typeof size === "number" ? size : 36}
        height={typeof size === "number" ? size : 36}
        className="size-full object-contain pointer-events-none select-none"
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
  name = "Study Spark",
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
    name.trim().toLowerCase() === "sparkx";

  if (isDefaultBrand) {
    return (
      <span className={`font-display font-black tracking-tight leading-none select-none inline-flex items-baseline ${textSize} ${className}`}>
        <span className="text-[#0B1E46] dark:text-white transition-colors">Study</span>
        <span className="text-[#E5613A] dark:text-[#FF7247] ml-1.5 transition-colors">Spark</span>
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
