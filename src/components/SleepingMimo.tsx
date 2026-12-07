/**
 * Cute transparent SVG of Mimo Cat curled up sleeping on top of headings.
 */
export function SleepingMimo({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none select-none inline-flex items-end ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 68"
        className="w-16 h-9 sm:w-20 sm:h-11 drop-shadow-sm overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Floating Zzz */}
        <text
          x="88"
          y="16"
          className="fill-brand font-display text-[11px] font-black animate-pulse"
        >
          z
        </text>
        <text
          x="97"
          y="10"
          className="fill-brand/80 font-display text-[13px] font-black animate-pulse"
          style={{ animationDelay: "350ms" }}
        >
          Z
        </text>
        <text
          x="107"
          y="4"
          className="fill-brand/60 font-display text-[9px] font-black animate-pulse"
          style={{ animationDelay: "700ms" }}
        >
          z
        </text>

        {/* Curled Tail */}
        <path
          d="M22 52 C10 50, 7 37, 17 34 C24 32, 27 38, 25 43"
          stroke="#F97316"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M14 37 C16 35, 19 35, 21 36"
          stroke="#FFF7ED"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Cozy Curled Body */}
        <ellipse cx="54" cy="46" rx="33" ry="16" fill="#FB923C" />
        {/* Cream Belly Patch */}
        <ellipse cx="56" cy="51" rx="22" ry="9" fill="#FFF7ED" />

        {/* Tabby Stripes on Back */}
        <path
          d="M39 33 C41 37, 42 40, 40 43"
          stroke="#C2410C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M50 31 C52 35, 52 39, 50 42"
          stroke="#C2410C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M61 32 C62 36, 62 39, 60 42"
          stroke="#C2410C"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Left & Right Ears */}
        <path d="M68 28 L72 13 L83 24 Z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M71 25 L73 17 L79 23 Z" fill="#FDBA74" />
        <path d="M87 24 L98 13 L100 29 Z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M90 23 L96 17 L97 26 Z" fill="#FDBA74" />

        {/* Head */}
        <ellipse cx="85" cy="37" rx="18" ry="15" fill="#FB923C" />
        {/* Cream Muzzle / Cheeks */}
        <ellipse cx="86" cy="42" rx="13" ry="9" fill="#FFF7ED" />

        {/* Forehead Tabby Mark */}
        <path d="M82 24 L82 28 M86 23 L86 28 M90 24 L90 28" stroke="#C2410C" strokeWidth="2.2" strokeLinecap="round" />

        {/* Peaceful Closed Sleeping Eyes */}
        <path
          d="M75 37 C77 40, 81 40, 83 37"
          stroke="#431407"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M89 37 C91 40, 95 40, 97 37"
          stroke="#431407"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Rosy Cheeks */}
        <ellipse cx="74" cy="41" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.8" />
        <ellipse cx="98" cy="41" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.8" />

        {/* Cute Pink Nose & Tiny Smile */}
        <polygon points="84,41 88,41 86,43.5" fill="#F43F5E" />
        <path
          d="M83 45 C84.5 46.5, 86 45, 86 44 C86 45, 87.5 46.5, 89 45"
          stroke="#431407"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Tucked Paws Resting on Text */}
        <ellipse cx="74" cy="58" rx="6.5" ry="4" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="1.2" />
        <ellipse cx="92" cy="58" rx="6.5" ry="4" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
