/**
 * Spark AI & Study Spark Core Mark:
 * Hyper-precision cybernetic 8-point quantum spark with orbital energy rings,
 * dual satellite nodes, and glowing fusion singularity core.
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
        viewBox="0 0 48 48"
        className={`${className} ${glow ? "filter drop-shadow-[0_0_12px_rgba(252,146,86,0.7)]" : ""}`}
        aria-hidden="true"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Main radiant plasma flame gradient */}
          <linearGradient id="spark-plasma" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFA463" />
            <stop offset="35%" stopColor="#FC6C36" />
            <stop offset="75%" stopColor="#E02F56" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>

          {/* Electric cyan-indigo cyber orbital gradient */}
          <linearGradient id="spark-orbital" x1="4" y1="24" x2="44" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#818CF8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FC9256" stopOpacity="0.95" />
          </linearGradient>

          {/* Core nucleus radial glow */}
          <radialGradient id="spark-singularity" cx="24" cy="24" r="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="30%" stopColor="#FFE17D" />
            <stop offset="65%" stopColor="#FC6C36" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#E02F56" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient Fusion Halo */}
        <circle cx="24" cy="24" r="16" fill="url(#spark-singularity)" opacity="0.38" />

        {/* Outer Precision Tech Ring with 4 Cardinal Breathing Gaps */}
        <circle
          cx="24"
          cy="24"
          r="20.5"
          stroke="url(#spark-orbital)"
          strokeWidth="1.6"
          strokeDasharray="24 7 24 7"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Inner Tilted Quantum Orbit Ellipse */}
        <ellipse
          cx="24"
          cy="24"
          rx="17.5"
          ry="10"
          transform="rotate(-28 24 24)"
          stroke="url(#spark-plasma)"
          strokeWidth="1.2"
          strokeDasharray="3 4 17 5"
          opacity="0.65"
        />

        {/* Orbital Satellite Nodes (Cyber Energy Orbs) */}
        <circle cx="38.5" cy="16.2" r="2.2" fill="#38BDF8" />
        <circle cx="38.5" cy="16.2" r="3.6" stroke="#38BDF8" strokeWidth="0.8" opacity="0.5" />
        <circle cx="9.5" cy="31.8" r="1.8" fill="#FFA463" />

        {/* Secondary Diagonal Diamond Spur Wings (45° Spikes) */}
        <path
          d="M 24 20.5 L 31 17 L 27.5 24 L 31 31 L 24 27.5 L 17 31 L 20.5 24 L 17 17 Z"
          fill="url(#spark-orbital)"
          opacity="0.85"
        />

        {/* Primary 4-Point Curved Hyper-Spark (High Energy Plasma Blades) */}
        <path
          d="M 24 4 C 24.8 14 34 23.2 44 24 C 34 24.8 24.8 34 24 44 C 23.2 34 14 24.8 4 24 C 14 23.2 23.2 14 24 4 Z"
          fill="url(#spark-plasma)"
        />

        {/* White-Hot Core Singularity */}
        <circle cx="24" cy="24" r="3.2" fill="#FFFFFF" />
        <circle cx="24" cy="24" r="5" stroke="#FFE17D" strokeWidth="1" opacity="0.8" />
      </svg>
    );
  }

  // Monochrome / High-Contrast Crisp Mode
  return (
    <svg
      viewBox="0 0 48 48"
      className={`${className} ${glow ? "filter drop-shadow-[0_0_8px_currentColor]" : ""}`}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Precision Tech Outer Ring with Gaps */}
      <circle
        cx="24"
        cy="24"
        r="20.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="24 7 24 7"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />

      {/* Tilted Orbit Path */}
      <ellipse
        cx="24"
        cy="24"
        rx="17.5"
        ry="10"
        transform="rotate(-28 24 24)"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        strokeOpacity="0.25"
      />

      {/* Satellite Node */}
      <circle cx="38.5" cy="16.2" r="2.2" fill="currentColor" fillOpacity="0.9" />
      <circle cx="9.5" cy="31.8" r="1.6" fill="currentColor" fillOpacity="0.6" />

      {/* Secondary Diagonal Diamond Spur Wings */}
      <path
        d="M 24 20.5 L 31 17 L 27.5 24 L 31 31 L 24 27.5 L 17 31 L 20.5 24 L 17 17 Z"
        fill="currentColor"
        fillOpacity="0.45"
      />

      {/* Primary Swept Hyper-Spark */}
      <path
        d="M 24 4 C 24.8 14 34 23.2 44 24 C 34 24.8 24.8 34 24 44 C 23.2 34 14 24.8 4 24 C 14 23.2 23.2 14 24 4 Z"
        fill="currentColor"
      />

      {/* Core Nucleus */}
      <circle cx="24" cy="24" r="3" fill="currentColor" />
    </svg>
  );
}
