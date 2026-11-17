import React from "react";

/**
 * High-fidelity, self-contained SVG artwork designed to match the Matiks aesthetic
 * adapted with Study Spark's brand colors and playful gamification.
 */

export function SeroCakeArtwork({ className = "size-20" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-md">
        {/* Sparkle particles */}
        <path d="M22 34L24 28L26 34L32 36L26 38L24 44L22 38L16 36L22 34Z" fill="#F59E0B" />
        <path d="M96 26L98 21L100 26L105 28L100 30L98 35L96 30L91 28L96 26Z" fill="#F59E0B" />
        
        {/* Isometric Cake Stand / Plate */}
        <polygon points="60,98 102,78 60,62 18,78" fill="#F1F5F9" />
        <polygon points="18,78 60,98 60,103 18,83" fill="#CBD5E1" />
        <polygon points="60,98 102,78 102,83 60,103" fill="#94A3B8" />

        {/* Cake Bottom Tier Frosting Ruffles */}
        <path
          d="M26 73 C30 76, 36 76, 40 73 C44 76, 50 76, 54 73 C58 76, 64 76, 68 73 C72 76, 78 76, 82 73 C86 76, 92 76, 96 73"
          stroke="#C084FC"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Cake Body (Isometric purple block) */}
        {/* Top Face */}
        <polygon points="60,40 88,52 60,64 32,52" fill="#A855F7" />
        {/* Left Face */}
        <polygon points="32,52 60,64 60,82 32,70" fill="#9333EA" />
        {/* Right Face */}
        <polygon points="60,64 88,52 88,70 60,82" fill="#7E22CE" />

        {/* Cute Mascot Ears on top of cake */}
        <polygon points="40,43 32,32 46,38" fill="#9333EA" />
        <polygon points="80,43 88,32 74,38" fill="#7E22CE" />

        {/* Cute Smiling Face on front-left face */}
        {/* Left eye: happy chevron */}
        <path d="M42 61 L45 58 L48 61" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Right eye: happy chevron */}
        <path d="M52 65 L55 62 L58 65" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Big open smile with white teeth */}
        <path d="M44 68 Q50 75 56 71" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M46 69 Q50 73 54 70" fill="#F43F5E" />

        {/* Frosting drips */}
        <circle cx="38" cy="56" r="2" fill="#E9D5FF" />
        <circle cx="58" cy="62" r="2" fill="#E9D5FF" />
      </svg>
    </div>
  );
}

export function WidgetsArtwork({ className = "size-20" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-md">
        {/* Back Card (Purple/Navy widget) */}
        <g transform="rotate(-10 50 50)">
          <rect x="22" y="16" width="48" height="64" rx="10" fill="#4338CA" />
          <rect x="25" y="19" width="42" height="58" rx="8" fill="#4F46E5" />
          {/* Mini streak count badge */}
          <rect x="44" y="24" width="18" height="10" rx="5" fill="#312E81" />
          <text x="53" y="32" fill="#E0E7FF" fontSize="7" fontWeight="900" textAnchor="middle">13</text>
          {/* Spark avatar silhouette */}
          <circle cx="46" cy="48" r="10" fill="#6366F1" />
          <path d="M41 47 L46 42 L51 47" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
          <rect x="32" y="63" width="28" height="4" rx="2" fill="#818CF8" />
        </g>

        {/* Front Card (Orange widget with cool sunglasses mascot) */}
        <g transform="rotate(8 75 65)">
          <rect x="50" y="28" width="52" height="68" rx="12" fill="#EA580C" />
          <rect x="53" y="31" width="46" height="62" rx="10" fill="#F97316" />
          {/* Mini pill badge */}
          <rect x="74" y="37" width="20" height="11" rx="5.5" fill="#C2410C" />
          <text x="84" y="46" fill="#FFF" fontSize="8" fontWeight="900" textAnchor="middle">32</text>
          
          {/* Cute purple cat face with sunglasses */}
          <rect x="62" y="52" width="28" height="24" rx="6" fill="#8B5CF6" />
          {/* Ears */}
          <polygon points="62,54 58,46 68,52" fill="#8B5CF6" />
          <polygon points="90,54 94,46 84,52" fill="#8B5CF6" />
          {/* Sunglasses */}
          <rect x="65" y="58" width="10" height="6" rx="2" fill="#18181B" />
          <rect x="77" y="58" width="10" height="6" rx="2" fill="#18181B" />
          <rect x="74" y="60" width="4" height="2" fill="#18181B" />
          {/* Smirk */}
          <path d="M73 68 Q76 71 80 69" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

export function ShieldArtwork({ className = "size-20" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-lg">
        {/* Background contest cards fan */}
        <rect x="22" y="34" width="38" height="52" rx="6" fill="#1E293B" transform="rotate(-15 41 60)" stroke="#334155" strokeWidth="1.5" />
        <rect x="58" y="24" width="38" height="52" rx="6" fill="#1E293B" transform="rotate(15 77 50)" stroke="#334155" strokeWidth="1.5" />
        
        {/* Glow backdrop */}
        <circle cx="60" cy="62" r="32" fill="#8B5CF6" opacity="0.35" filter="blur(10px)" />

        {/* Heraldic Shield Layer */}
        {/* Outer Rim */}
        <path
          d="M60 26 C82 26 92 38 92 62 C92 84 60 102 60 102 C60 102 28 84 28 62 C28 38 38 26 60 26 Z"
          fill="url(#shieldGradOuter)"
        />
        {/* Inner Shield */}
        <path
          d="M60 32 C78 32 86 42 86 62 C86 80 60 95 60 95 C60 95 34 80 34 62 C34 42 42 32 60 32 Z"
          fill="url(#shieldGradInner)"
        />
        {/* Lightning / Flame Crest in Shield Center */}
        <path
          d="M62 42 L52 58 L60 58 L56 76 L70 56 L61 56 Z"
          fill="#FFFFFF"
          className="drop-shadow"
        />

        <defs>
          <linearGradient id="shieldGradOuter" x1="28" y1="26" x2="92" y2="102" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A855F7" />
            <stop offset="0.5" stopColor="#7C3AED" />
            <stop offset="1" stopColor="#4C1D95" />
          </linearGradient>
          <linearGradient id="shieldGradInner" x1="34" y1="32" x2="86" y2="95" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C084FC" />
            <stop offset="0.5" stopColor="#9333EA" />
            <stop offset="1" stopColor="#6B21A8" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function OrbsBundleArtwork({ className = "size-20" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-md">
        {/* Green Treasure Pouch Sack */}
        {/* Sack Top Ruffles */}
        <path
          d="M48 34 C44 26, 56 22, 60 28 C64 22, 76 26, 72 34 Z"
          fill="#16A34A"
        />
        {/* Sack Main Body */}
        <path
          d="M46 42 C32 46 26 62 26 78 C26 96 42 104 60 104 C78 104 94 96 94 78 C94 62 88 46 74 42 Z"
          fill="url(#greenSackGrad)"
        />
        {/* Pouch Highlight Curve */}
        <path
          d="M34 76 C34 66 38 54 48 48"
          stroke="#86EFAC"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* Stamped Pi / Spark symbol on sack */}
        <text
          x="60"
          y="82"
          textAnchor="middle"
          fill="#14532D"
          fontSize="24"
          fontWeight="900"
          fontFamily="serif"
          opacity="0.8"
        >
          π
        </text>

        {/* Big Peach/Coral Ribbon Bow */}
        {/* Ribbon knot */}
        <circle cx="60" cy="40" r="6" fill="#F87171" />
        {/* Left bow wing */}
        <path d="M60 40 C52 32 40 34 42 44 C44 48 54 44 60 40 Z" fill="#FB7185" />
        {/* Right bow wing */}
        <path d="M60 40 C68 32 80 34 78 44 C76 48 66 44 60 40 Z" fill="#FDA4AF" />
        {/* Ribbon tails */}
        <path d="M57 44 C54 52 48 58 46 62" stroke="#F87171" strokeWidth="5" strokeLinecap="round" />
        <path d="M63 44 C68 54 74 60 76 64" stroke="#FB7185" strokeWidth="5" strokeLinecap="round" />

        <defs>
          <linearGradient id="greenSackGrad" x1="26" y1="42" x2="94" y2="104" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4ADE80" />
            <stop offset="0.6" stopColor="#22C55E" />
            <stop offset="1" stopColor="#15803D" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function MerchTShirtArtwork({ className = "size-20" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* White rounded showcase card like in screenshot */}
      <div className="size-full bg-white dark:bg-zinc-100 rounded-2xl flex items-center justify-center p-2.5 shadow-md border border-zinc-200">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          {/* Black T-shirt Body */}
          <path
            d="M34 22 C40 26 60 26 66 22 L86 36 L76 50 L68 45 L68 84 L32 84 L32 45 L24 50 L14 36 Z"
            fill="#18181B"
          />
          {/* Collar cut */}
          <path d="M42 22 C45 28 55 28 58 22" fill="#FFFFFF" />
          
          {/* Minimalist Graphic Print on chest */}
          <rect x="42" y="40" width="16" height="22" rx="2" stroke="#A1A1AA" strokeWidth="1" strokeDasharray="2 2" fill="#27272A" />
          <text x="50" y="50" fill="#FFFFFF" fontSize="5" fontWeight="900" textAnchor="middle">SPARKX</text>
          <text x="50" y="57" fill="#F97316" fontSize="4" fontWeight="800" textAnchor="middle">50 DAYS</text>
        </svg>
      </div>
    </div>
  );
}

export function BigHeroFlame({ streak }: { streak: number }) {
  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Glowing background halo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-gradient-to-tr from-amber-500/25 via-orange-500/35 to-rose-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Layered Animated Flame SVG */}
      <div className="relative w-40 h-44 sm:w-44 sm:h-48 flex items-center justify-center">
        <svg
          viewBox="0 0 160 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full transform transition-transform duration-700 hover:scale-105"
        >
          {/* Subtle floating spark embers */}
          <circle cx="48" cy="46" r="2.5" fill="#F59E0B" className="animate-pulse" />
          <circle cx="112" cy="52" r="3" fill="#FB923C" className="animate-pulse" style={{ animationDelay: "300ms" }} />
          <circle cx="80" cy="18" r="2" fill="#FEF08A" className="animate-ping" style={{ animationDuration: "3s" }} />

          {/* Outer Layer: Deep Crimson/Red Fire */}
          <path
            d="M80 14 C105 48 142 80 142 120 C142 152 114 172 80 172 C46 172 18 152 18 120 C18 80 55 48 80 14 Z"
            fill="url(#fireOuterGrad)"
          />

          {/* Mid Layer: Bright Orange Flame with Twin Horns */}
          <path
            d="M80 34 C98 62 130 92 130 126 C130 152 108 168 80 168 C52 168 30 152 30 126 C30 92 62 62 80 34 Z"
            fill="url(#fireMidGrad)"
          />

          {/* Inner Layer: Golden Sun Core */}
          <path
            d="M80 72 C94 92 116 112 116 136 C116 156 100 166 80 166 C60 166 44 156 44 136 C44 112 66 92 80 72 Z"
            fill="url(#fireCoreGrad)"
          />

          {/* Heart of Fire: Pure Bright White-Yellow */}
          <path
            d="M80 102 C88 116 100 128 100 142 C100 156 91 162 80 162 C69 162 60 156 60 142 C60 128 72 116 80 102 Z"
            fill="#FEF9C3"
          />

          <defs>
            <linearGradient id="fireOuterGrad" x1="80" y1="14" x2="80" y2="172" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F97316" />
              <stop offset="0.5" stopColor="#EA580C" />
              <stop offset="1" stopColor="#C2410C" />
            </linearGradient>
            <linearGradient id="fireMidGrad" x1="80" y1="34" x2="80" y2="168" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FBBF24" />
              <stop offset="0.6" stopColor="#F97316" />
              <stop offset="1" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="fireCoreGrad" x1="80" y1="72" x2="80" y2="166" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.6" stopColor="#FDE047" />
              <stop offset="1" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
        </svg>

        {/* Huge White Overlapping Streak Number (Identical to Matiks) */}
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-display text-6xl sm:text-7xl font-black text-white tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] leading-none">
            {streak}
          </span>
        </div>
      </div>

      {/* Subtitle Underneath */}
      <div className="mt-2 text-center">
        <p className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-400">
          DAYS CONSISTENT
        </p>
      </div>
    </div>
  );
}
