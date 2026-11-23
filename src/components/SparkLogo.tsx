/**
 * Spark AI & Study Spark Mark:
 * The signature sexy squircle ("corner kate hue, circular kind of") emblem
 * with razor-sharp aerodynamic 4-point study spark and dual satellite orbs.
 */
export function SparkLogo({
  className = "size-6",
  variant = "monochrome",
  glow = false,
}: {
  className?: string;
  variant?: "monochrome" | "gradient";
  glow?: boolean;
}) {
  if (variant === "gradient") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${className} ${glow ? "filter drop-shadow-[0_0_8px_rgba(252,108,54,0.6)]" : ""}`}
        aria-hidden="true"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="spark-logo-grad" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFA463" />
            <stop offset="45%" stopColor="#FC6C36" />
            <stop offset="100%" stopColor="#E5613A" />
          </linearGradient>
        </defs>
        {/* The signature sexy squircle ring ("corner kate hue, circular kind of") */}
        <rect
          x="3.5"
          y="3.5"
          width="25"
          height="25"
          rx="7.5"
          fill="url(#spark-logo-grad)"
          fillOpacity="0.08"
          stroke="url(#spark-logo-grad)"
          strokeWidth="2.2"
        />
        {/* Aerodynamic 4-point study spark */}
        <path
          d="M16 6.5 C16.8 11.2 19.5 13.8 24.5 14.8 C19.5 15.8 16.8 18.4 16 23.1 C15.2 18.4 12.5 15.8 7.5 14.8 C12.5 13.8 15.2 11.2 16 6.5 Z"
          fill="url(#spark-logo-grad)"
        />
        {/* Satellite celestial orbs */}
        <circle cx="7" cy="18.5" r="1.8" fill="#E5613A" />
        <circle cx="23.5" cy="9" r="1.4" fill="#FFA463" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} ${glow ? "filter drop-shadow-[0_0_6px_currentColor]" : ""}`}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="3.5"
        y="3.5"
        width="25"
        height="25"
        rx="7.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.4"
      />
      <path
        d="M16 6.5 C16.8 11.2 19.5 13.8 24.5 14.8 C19.5 15.8 16.8 18.4 16 23.1 C15.2 18.4 12.5 15.8 7.5 14.8 C12.5 13.8 15.2 11.2 16 6.5 Z"
        fill="currentColor"
      />
      <circle cx="23.5" cy="9" r="1.5" fill="currentColor" />
    </svg>
  );
}
