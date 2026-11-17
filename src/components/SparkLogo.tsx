/**
 * Spark AI & Study Spark Mark:
 * Four-point study star with outer orbital ring and satellite orb.
 */
export function SparkLogo({
  className = "size-6",
  variant = "monochrome",
}: {
  className?: string;
  variant?: "monochrome" | "gradient";
}) {
  if (variant === "gradient") {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
        <defs>
          <linearGradient id="spark-logo-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FC9256" />
            <stop offset="100%" stopColor="#E5613A" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="13" stroke="url(#spark-logo-grad)" strokeWidth="2.2" strokeOpacity="0.85" />
        <path
          d="M16 6c.8 5 3 7.2 8 8-5 .8-7.2 3-8 8-.8-5-3-7.2-8-8 5-.8 7.2-3 8-8Z"
          fill="url(#spark-logo-grad)"
        />
        <circle cx="6.5" cy="17" r="2" fill="#E5613A" />
        <circle cx="23.5" cy="9.5" r="1.3" fill="#FC9256" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" />
      <path
        d="M16 5c.9 5.6 3.4 8.1 9 9-5.6.9-8.1 3.4-9 9-.9-5.6-3.4-8.1-9-9 5.6-.9 8.1-3.4 9-9Z"
        fill="currentColor"
      />
      <circle cx="24" cy="8" r="1.8" fill="currentColor" />
    </svg>
  );
}
