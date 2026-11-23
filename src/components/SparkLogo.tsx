/**
 * Spark AI & Study Spark Core Mark:
 * The signature sexy squircle ("corner kate hue, circular kind of") emblem
 * with razor-sharp aerodynamic 4-point study spark, diamond core aperture,
 * and dual symmetrical satellite energy orbs.
 */
export function SparkLogo({
  className = "size-6",
  variant = "white",
  glow = false,
}: {
  className?: string;
  variant?: "white" | "monochrome" | "gradient";
  glow?: boolean;
}) {
  if (variant === "white") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${className} ${glow ? "filter drop-shadow-[0_0_8px_rgba(255,255,255,0.75)]" : ""}`}
        aria-hidden="true"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer squircle frame ("corner kate hue, circular kind of") */}
        <rect
          x="3.5"
          y="3.5"
          width="25"
          height="25"
          rx="7.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeOpacity="0.95"
          fill="#FFFFFF"
          fillOpacity="0.14"
        />
        {/* Aerodynamic 4-point spark with central diamond aperture */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 16 5.5 C 16.8 12 21 15.2 26.5 16 C 21 16.8 16.8 20 16 26.5 C 15.2 20 11 16.8 5.5 16 C 11 15.2 15.2 12 16 5.5 Z M 16 13.5 L 18.5 16 L 16 18.5 L 13.5 16 Z"
          fill="#FFFFFF"
        />
        {/* Symmetrical twin satellite orbs */}
        <circle cx="24.5" cy="7.5" r="1.6" fill="#FFFFFF" />
        <circle cx="7.5" cy="24.5" r="1.4" fill="#FFFFFF" fillOpacity="0.9" />
      </svg>
    );
  }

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
        {/* Outer squircle frame ("corner kate hue, circular kind of") */}
        <rect
          x="3.5"
          y="3.5"
          width="25"
          height="25"
          rx="7.5"
          stroke="url(#spark-logo-grad)"
          strokeWidth="2.2"
          fill="url(#spark-logo-grad)"
          fillOpacity="0.1"
        />
        {/* Aerodynamic 4-point spark with central diamond aperture */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 16 5.5 C 16.8 12 21 15.2 26.5 16 C 21 16.8 16.8 20 16 26.5 C 15.2 20 11 16.8 5.5 16 C 11 15.2 15.2 12 16 5.5 Z M 16 13.5 L 18.5 16 L 16 18.5 L 13.5 16 Z"
          fill="url(#spark-logo-grad)"
        />
        {/* Symmetrical twin satellite orbs */}
        <circle cx="24.5" cy="7.5" r="1.6" fill="#FFA463" />
        <circle cx="7.5" cy="24.5" r="1.4" fill="#E5613A" />
      </svg>
    );
  }

  // Monochrome / Inherited CurrentColor Mode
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
        strokeWidth="2.2"
        strokeOpacity="0.85"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 16 5.5 C 16.8 12 21 15.2 26.5 16 C 21 16.8 16.8 20 16 26.5 C 15.2 20 11 16.8 5.5 16 C 11 15.2 15.2 12 16 5.5 Z M 16 13.5 L 18.5 16 L 16 18.5 L 13.5 16 Z"
        fill="currentColor"
      />
      <circle cx="24.5" cy="7.5" r="1.6" fill="currentColor" />
      <circle cx="7.5" cy="24.5" r="1.4" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}
