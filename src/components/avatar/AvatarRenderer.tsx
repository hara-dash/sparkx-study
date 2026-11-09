/**
 * Spark Avatar – Next-Gen Vector Study Character Renderer.
 *
 * Meticulously designed vector illustration with perfect anime/chibi proportions,
 * layered depth (chair -> body -> head -> hair -> desk -> arms -> props -> lamp),
 * and dynamic study pose states (studying / break / sleeping).
 */
import React from "react";
import type {
  AvatarConfig,
  Pose,
  AvatarSize,
  Face,
  Hair,
  HairColor,
  Outfit,
  Desk,
  Lamp,
  Accessory,
  Prop,
  Pet,
} from "./AvatarTypes";

interface AvatarRendererProps {
  config: AvatarConfig;
  pose?: Pose;
  size?: AvatarSize;
  className?: string;
  showLamp?: boolean;
}

// ─── Color Palettes ──────────────────────────────────────────────────
const DESK_THEMES: Record<Desk, { top: string; front: string; edge: string; leg: string }> = {
  natural_oak: { top: "#D9B48F", front: "#C19A70", edge: "#A67C52", leg: "#8C6239" },
  minimal_white: { top: "#F8FAFC", front: "#E2E8F0", edge: "#CBD5E1", leg: "#94A3B8" },
  dark_walnut: { top: "#4A3525", front: "#3A2617", edge: "#29180C", leg: "#1F1209" },
  neon_cyber: { top: "#1E1238", front: "#140A28", edge: "#A855F7", leg: "#7C3AED" },
  pro_marble: { top: "#EDE8E1", front: "#DDD5CB", edge: "#C4B8A9", leg: "#78716C" },
};

const OUTFIT_THEMES: Record<Outfit, { primary: string; secondary: string; highlight: string }> = {
  cozy_hoodie: { primary: "#4F46E5", secondary: "#4338CA", highlight: "#818CF8" },
  school_blazer: { primary: "#1E293B", secondary: "#0F172A", highlight: "#EF4444" },
  lab_coat: { primary: "#F1F5F9", secondary: "#E2E8F0", highlight: "#0EA5E9" },
  striped_tee: { primary: "#F43F5E", secondary: "#E11D48", highlight: "#FFFFFF" },
  pro_golden_robe: { primary: "#D97706", secondary: "#B45309", highlight: "#FCD34D" },
};

const HAIR_COLORS: Record<HairColor, { base: string; shadow: string; shine: string }> = {
  natural_dark: { base: "#1E1B18", shadow: "#12100E", shine: "#3D3833" },
  chestnut: { base: "#78350F", shadow: "#552309", shine: "#A14D1A" },
  blonde: { base: "#FBBF24", shadow: "#D97706", shine: "#FDE68A" },
  pastel_blue: { base: "#38BDF8", shadow: "#0284C7", shine: "#BAE6FD" },
  cherry: { base: "#FB7185", shadow: "#E11D48", shine: "#FECDD3" },
};

const SKIN = {
  base: "#FCD5B5",
  shadow: "#EAB994",
  blush: "#FB7185",
};

// ─── Size Viewports ──────────────────────────────────────────────────
const VIEWBOXES: Record<AvatarSize, string> = {
  desk: "0 0 200 220",
  avatar: "55 35 90 90",
  mini: "72 48 56 56",
};

export function AvatarRenderer({
  config,
  pose = "studying",
  size = "desk",
  className = "",
  showLamp = true,
}: AvatarRendererProps) {
  const deskTheme = DESK_THEMES[config.desk] ?? DESK_THEMES.natural_oak;
  const outfitTheme = OUTFIT_THEMES[config.outfit] ?? OUTFIT_THEMES.cozy_hoodie;
  const hairTheme = HAIR_COLORS[config.hairColor] ?? HAIR_COLORS.natural_dark;
  const isStudying = pose === "studying";
  const isSleeping = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <svg
      viewBox={VIEWBOXES[size]}
      className={`select-none overflow-visible ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Lamp radiant lighting cone */}
        <radialGradient id="lamp-radiance" cx="0.2" cy="0.1" r="0.9">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity={isStudying ? "0.35" : isBreak ? "0.12" : "0"} />
          <stop offset="60%" stopColor="#FDE047" stopOpacity={isStudying ? "0.15" : isBreak ? "0.04" : "0"} />
          <stop offset="100%" stopColor="#EAB308" stopOpacity="0" />
        </radialGradient>

        {/* Ambient room drop shadow */}
        <filter id="desk-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodOpacity="0.25" />
        </filter>
        <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* ─── LAYER 1: Ambient Back Glow (Full desk mode only) ─── */}
      {size === "desk" && (
        <ellipse cx="100" cy="120" rx="85" ry="75" fill="#FEF3C7" opacity={isStudying ? "0.08" : "0.02"} />
      )}

      {/* ─── LAYER 2: Ergonomic Study Chair Back ─── */}
      {size === "desk" && (
        <g id="chair-back" filter="url(#soft-shadow)">
          <rect x="68" y="70" width="64" height="75" rx="20" fill="#334155" />
          <rect x="74" y="76" width="52" height="63" rx="14" fill="#1E293B" />
          <line x1="100" y1="80" x2="100" y2="135" stroke="#475569" strokeWidth="2" strokeDasharray="3 3" />
        </g>
      )}

      {/* ─── LAYER 3: Companion Pet (Behind desk on chair side) ─── */}
      {size === "desk" && config.pet !== "none" && (
        <g id="companion-pet" transform="translate(145, 120)">
          {config.pet === "calico_cat" && (
            <g>
              <ellipse cx="14" cy="18" rx="14" ry="11" fill="#EA580C" />
              <ellipse cx="10" cy="16" rx="8" ry="6" fill="#FFFFFF" />
              <circle cx="2" cy="10" r="7" fill="#F97316" />
              <polygon points="-2,6 -4,0 2,4" fill="#EA580C" />
              <polygon points="6,4 10,0 8,6" fill="#EA580C" />
              <path d="M-1,10 Q2,12 5,10" stroke="#1E293B" strokeWidth="1" fill="none" />
              <path d="M26,20 Q32,14 30,8" stroke="#EA580C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          )}
          {config.pet === "shiba_dog" && (
            <g>
              <ellipse cx="14" cy="18" rx="15" ry="12" fill="#D97706" />
              <circle cx="2" cy="10" r="8" fill="#D97706" />
              <circle cx="2" cy="12" r="5" fill="#FEF3C7" />
              <circle cx="-1" cy="9" r="1.2" fill="#1E293B" />
              <circle cx="5" cy="9" r="1.2" fill="#1E293B" />
              <ellipse cx="2" cy="11.5" rx="1.5" ry="1" fill="#1E293B" />
              <polygon points="-3,5 -6,-1 1,3" fill="#B45309" />
              <polygon points="5,3 10,-1 7,5" fill="#B45309" />
            </g>
          )}
          {config.pet === "baby_owl" && (
            <g>
              <ellipse cx="10" cy="16" rx="11" ry="14" fill="#78350F" />
              <circle cx="10" cy="8" r="9" fill="#92400E" />
              <circle cx="6" cy="8" r="3.5" fill="#FEF08A" />
              <circle cx="14" cy="8" r="3.5" fill="#FEF08A" />
              <circle cx="6" cy="8" r="1.5" fill="#1E293B" />
              <circle cx="14" cy="8" r="1.5" fill="#1E293B" />
              <polygon points="9,11 11,11 10,14" fill="#F59E0B" />
            </g>
          )}
        </g>
      )}

      {/* ─── LAYER 4: Torso & Clothing ─── */}
      <g id="torso" transform={isSleeping ? "translate(0, 10) rotate(8, 100, 120)" : "translate(0, 0)"}>
        {/* Shoulders & Chest */}
        <path
          d="M66,128 C64,106 80,98 100,98 C120,98 136,106 134,128 L134,162 L66,162 Z"
          fill={outfitTheme.primary}
        />
        {/* Hoodie Collar / Neckline */}
        <path
          d="M86,100 Q100,116 114,100 Q100,108 86,100 Z"
          fill={outfitTheme.secondary}
        />
        {/* Hoodie Strings */}
        {config.outfit === "cozy_hoodie" && (
          <g stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round">
            <line x1="94" y1="108" x2="93" y2="124" />
            <line x1="106" y1="108" x2="107" y2="124" />
          </g>
        )}
        {/* Blazer Lapel & Tie */}
        {config.outfit === "school_blazer" && (
          <g>
            <polygon points="97,104 100,122 103,104" fill={outfitTheme.highlight} />
            <polygon points="88,102 96,126 100,104" fill={outfitTheme.secondary} />
            <polygon points="112,102 104,126 100,104" fill={outfitTheme.secondary} />
          </g>
        )}
        {/* Golden Robe Embroidery */}
        {config.outfit === "pro_golden_robe" && (
          <path d="M100,104 L100,158 M92,112 L108,112 M90,128 L110,128" stroke="#FDE68A" strokeWidth="1.5" />
        )}
      </g>

      {/* ─── LAYER 5: Character Head, Ears & Neck ─── */}
      <g id="head-group" transform={isSleeping ? "translate(4, 18) rotate(16, 100, 78)" : "translate(0, 0)"}>
        {/* Neck */}
        <rect x="93" y="90" width="14" height="14" rx="4" fill={SKIN.shadow} />

        {/* Head Base */}
        <ellipse cx="100" cy="74" rx="27" ry="29" fill={SKIN.base} />

        {/* Ears */}
        <ellipse cx="73" cy="76" rx="4.5" ry="6.5" fill={SKIN.base} />
        <ellipse cx="73" cy="76" rx="2.5" ry="4" fill={SKIN.shadow} />
        <ellipse cx="127" cy="76" rx="4.5" ry="6.5" fill={SKIN.base} />
        <ellipse cx="127" cy="76" rx="2.5" ry="4" fill={SKIN.shadow} />

        {/* Cheeks Blush */}
        <ellipse cx="83" cy="82" rx="4.5" ry="2.5" fill={SKIN.blush} opacity="0.45" />
        <ellipse cx="117" cy="82" rx="4.5" ry="2.5" fill={SKIN.blush} opacity="0.45" />

        {/* ─── LAYER 6: Facial Features ─── */}
        <g id="face-features">
          {isSleeping ? (
            /* Sleeping: Peaceful closed eyes */
            <g stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none">
              <path d="M85,76 Q90,80 94,76" />
              <path d="M106,76 Q110,80 115,76" />
              <ellipse cx="100" cy="86" rx="2" ry="1.5" fill="#1E293B" opacity="0.4" />
            </g>
          ) : (
            /* Expressive Eyes */
            <>
              {config.face === "happy" && (
                <g stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" fill="none">
                  <path d="M85,77 Q90,72 95,77" />
                  <path d="M105,77 Q110,72 115,77" />
                  <path d="M96,87 Q100,92 104,87" />
                </g>
              )}

              {config.face === "determined" && (
                <g>
                  {/* Eyebrows */}
                  <line x1="84" y1="67" x2="95" y2="71" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="116" y1="67" x2="105" y2="71" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
                  {/* Eyes */}
                  <circle cx="90" cy="76" r="4.5" fill="#0F172A" />
                  <circle cx="110" cy="76" r="4.5" fill="#0F172A" />
                  <circle cx="88.5" cy="74.5" r="1.5" fill="#FFFFFF" />
                  <circle cx="108.5" cy="74.5" r="1.5" fill="#FFFFFF" />
                  {/* Confident smirk */}
                  <path d="M96,88 Q101,90 105,86" stroke="#1E293B" strokeWidth="2" fill="none" strokeLinecap="round" />
                </g>
              )}

              {(config.face === "classic" || config.face === "glasses" || config.face === "sleepy") && (
                <g>
                  {/* Eyebrows */}
                  <path d="M85,69 Q90,67 95,69" stroke="#334155" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                  <path d="M105,69 Q110,67 115,69" stroke="#334155" strokeWidth="1.5" fill="none" strokeLinecap="round" />

                  {/* Big Anime Eyes */}
                  <ellipse cx="90" cy="76" rx="4.5" ry="5.5" fill="#0F172A" />
                  <ellipse cx="110" cy="76" rx="4.5" ry="5.5" fill="#0F172A" />
                  {/* Pupil Sparkle Highlights */}
                  <circle cx="88" cy="74" r="1.8" fill="#FFFFFF" />
                  <circle cx="108" cy="74" r="1.8" fill="#FFFFFF" />
                  <circle cx="91.5" cy="78" r="0.8" fill="#FFFFFF" />
                  <circle cx="111.5" cy="78" r="0.8" fill="#FFFFFF" />

                  {/* Mouth */}
                  <path d="M97,87 Q100,90 103,87" stroke="#1E293B" strokeWidth="1.8" fill="none" strokeLinecap="round" />

                  {/* Glasses overlay if equipped */}
                  {config.face === "glasses" && (
                    <g stroke="#334155" strokeWidth="1.8" fill="rgba(255,255,255,0.25)">
                      <rect x="82" y="70" width="16" height="13" rx="3.5" />
                      <rect x="102" y="70" width="16" height="13" rx="3.5" />
                      <line x1="98" y1="76" x2="102" y2="76" stroke="#334155" strokeWidth="2" />
                    </g>
                  )}
                </g>
              )}
            </>
          )}
        </g>

        {/* ─── LAYER 7: Hairstyle ─── */}
        <g id="hair-group">
          {config.hair === "messy_short" && (
            <g fill={hairTheme.base}>
              {/* Back & Top Hair */}
              <path d="M72,70 C70,44 88,40 100,40 C112,40 130,44 128,70 C125,56 112,50 100,50 C88,50 75,56 72,70 Z" />
              {/* Bangs */}
              <polygon points="76,62 82,72 86,60" />
              <polygon points="84,58 92,72 96,56" />
              <polygon points="94,56 102,74 107,58" />
              <polygon points="105,58 114,70 118,60" />
              <polygon points="115,60 124,68 126,58" />
              {/* Hair Shine Highlight */}
              <path d="M84,48 Q100,44 116,48" stroke={hairTheme.shine} strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}

          {config.hair === "bob" && (
            <g fill={hairTheme.base}>
              <path d="M70,72 C68,42 85,38 100,38 C115,38 132,42 130,72 C132,92 125,98 121,98 C124,80 122,54 100,52 C78,54 76,80 79,98 C75,98 68,92 70,72 Z" />
              <path d="M80,62 Q100,56 120,62 Q100,52 80,62 Z" fill={hairTheme.shine} />
            </g>
          )}

          {config.hair === "ponytail" && (
            <g fill={hairTheme.base}>
              {/* Top Hair */}
              <path d="M72,70 C70,44 88,40 100,40 C112,40 130,44 128,70 C125,56 112,50 100,50 C88,50 75,56 72,70 Z" />
              <polygon points="86,58 96,70 102,56" />
              {/* High Ponytail Tail */}
              <path d="M124,54 C138,50 148,68 144,92 C141,96 137,92 139,80 C141,68 134,60 124,58 Z" />
              {/* Ribbon */}
              <circle cx="125" cy="55" r="4" fill="#F43F5E" />
            </g>
          )}

          {config.hair === "curly" && (
            <g fill={hairTheme.base}>
              <circle cx="75" cy="55" r="9" />
              <circle cx="88" cy="46" r="9" />
              <circle cx="100" cy="43" r="10" />
              <circle cx="112" cy="46" r="9" />
              <circle cx="125" cy="55" r="9" />
              <circle cx="71" cy="68" r="8" />
              <circle cx="129" cy="68" r="8" />
              {/* Bangs */}
              <path d="M78,60 Q100,52 122,60 Q100,48 78,60 Z" />
            </g>
          )}

          {config.hair === "beanie" && (
            <g>
              {/* Beanie Cap */}
              <path d="M71,68 C68,40 85,32 100,32 C115,32 132,40 129,68 Z" fill="#6366F1" />
              <rect x="69" y="62" width="62" height="10" rx="3" fill="#4F46E5" />
              {/* Peak Hair Bangs */}
              <polygon points="84,72 88,78 94,72" fill={hairTheme.base} />
              <polygon points="106,72 112,78 116,72" fill={hairTheme.base} />
            </g>
          )}

          {config.hair === "hoodie" && (
            <g>
              <path d="M68,76 C65,40 82,34 100,34 C118,34 135,40 132,76 C134,105 125,115 122,118 C124,96 122,62 100,60 C78,62 76,96 78,118 C75,115 66,105 68,76 Z" fill={outfitTheme.secondary} />
              {/* Hair Bangs Inside Hood */}
              <polygon points="86,62 94,72 100,60" fill={hairTheme.base} />
              <polygon points="100,60 106,72 114,62" fill={hairTheme.base} />
            </g>
          )}
        </g>

        {/* ─── LAYER 8: Head Accessories ─── */}
        {config.accessory === "headphones" && (
          <g id="accessory-headphones">
            {/* Padded Headband */}
            <path d="M68,74 C66,38 134,38 132,74" stroke="#1E293B" strokeWidth="5" fill="none" strokeLinecap="round" />
            {/* Left Ear Cushion */}
            <rect x="64" y="65" width="8" height="22" rx="4" fill="#3B82F6" />
            {/* Right Ear Cushion */}
            <rect x="128" y="65" width="8" height="22" rx="4" fill="#3B82F6" />
          </g>
        )}

        {config.accessory === "cat_ears" && (
          <g id="accessory-cat-ears">
            <polygon points="76,50 68,26 88,42" fill="#F43F5E" />
            <polygon points="78,48 72,32 86,43" fill="#FECDD3" />
            <polygon points="124,50 132,26 112,42" fill="#F43F5E" />
            <polygon points="122,48 128,32 114,43" fill="#FECDD3" />
          </g>
        )}

        {config.accessory === "samurai_band" && (
          <g id="accessory-samurai">
            <rect x="71" y="58" width="58" height="7" rx="2" fill="#DC2626" />
            <circle cx="100" cy="61.5" r="3.5" fill="#FBBF24" />
            {/* Trailing Ribbons */}
            <path d="M129,61 Q138,58 144,65" stroke="#DC2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M129,63 Q139,68 145,74" stroke="#DC2626" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* ─── LAYER 9: STUDY DESK (Placed cleanly in front of torso!) ─── */}
      {size === "desk" && (
        <g id="study-desk" filter="url(#desk-shadow)">
          {/* Desk Legs */}
          <rect x="22" y="165" width="8" height="42" rx="2" fill={deskTheme.leg} />
          <rect x="170" y="165" width="8" height="42" rx="2" fill={deskTheme.leg} />
          <line x1="26" y1="185" x2="174" y2="185" stroke={deskTheme.leg} strokeWidth="3" opacity="0.6" />

          {/* Desk Front Panel / Bevel */}
          <rect x="16" y="156" width="168" height="12" rx="2" fill={deskTheme.front} />

          {/* Desk Main Surface */}
          <polygon
            points="14,156 186,156 174,142 26,142"
            fill={deskTheme.top}
            stroke={deskTheme.edge}
            strokeWidth="1"
          />

          {/* Neon Cyber Glow Lines */}
          {config.desk === "neon_cyber" && (
            <line x1="16" y1="156" x2="184" y2="156" stroke="#C084FC" strokeWidth="2" />
          )}
        </g>
      )}

      {/* ─── LAYER 10: Character Arms & Hands ON DESK ─── */}
      {size === "desk" && (
        <g id="arms-on-desk">
          {isStudying && (
            <g>
              {/* Left Arm Resting */}
              <path d="M68,132 Q78,146 95,148" stroke={outfitTheme.primary} strokeWidth="11" fill="none" strokeLinecap="round" />
              <ellipse cx="98" cy="148" rx="5" ry="4" fill={SKIN.base} />

              {/* Right Arm Writing with Pen */}
              <path d="M132,132 Q126,146 112,148" stroke={outfitTheme.primary} strokeWidth="11" fill="none" strokeLinecap="round" />
              <ellipse cx="110" cy="148" rx="5" ry="4" fill={SKIN.base} />
              {/* Pen in Hand */}
              <line x1="114" y1="140" x2="106" y2="154" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="106" cy="154" r="1.2" fill="#F59E0B" />
            </g>
          )}

          {isBreak && (
            <g>
              {/* Both arms holding a steaming cup */}
              <path d="M72,132 Q86,144 94,142" stroke={outfitTheme.primary} strokeWidth="10" fill="none" strokeLinecap="round" />
              <path d="M128,132 Q114,144 106,142" stroke={outfitTheme.primary} strokeWidth="10" fill="none" strokeLinecap="round" />
              <ellipse cx="94" cy="142" rx="4.5" ry="3.5" fill={SKIN.base} />
              <ellipse cx="106" cy="142" rx="4.5" ry="3.5" fill={SKIN.base} />
            </g>
          )}

          {isSleeping && (
            <g>
              {/* Arms folded flat across the desk */}
              <path d="M72,142 L128,142" stroke={outfitTheme.primary} strokeWidth="13" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* ─── LAYER 11: Desk Props & Study Tools ─── */}
      {size === "desk" && (
        <g id="desk-props">
          {config.prop === "notebook_pen" && (
            <g id="prop-notebook" transform="translate(86, 144)">
              {/* Spiral Notebook */}
              <rect x="0" y="0" width="34" height="20" rx="2" fill="#FEF3C7" stroke="#CBD5E1" strokeWidth="0.8" />
              <line x1="8" y1="3" x2="30" y2="3" stroke="#93C5FD" strokeWidth="0.6" />
              <line x1="8" y1="7" x2="30" y2="7" stroke="#93C5FD" strokeWidth="0.6" />
              <line x1="8" y1="11" x2="30" y2="11" stroke="#93C5FD" strokeWidth="0.6" />
              <line x1="8" y1="15" x2="26" y2="15" stroke="#93C5FD" strokeWidth="0.6" />
              <line x1="6" y1="0" x2="6" y2="20" stroke="#F87171" strokeWidth="0.8" />
            </g>
          )}

          {config.prop === "laptop" && (
            <g id="prop-laptop" transform="translate(76, 134)">
              {/* Screen Shell */}
              <rect x="4" y="0" width="40" height="24" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              {/* Screen Glow Content */}
              <rect x="6" y="2" width="36" height="20" rx="1" fill="#0284C7" opacity="0.3" />
              <circle cx="24" cy="12" r="3" fill="#38BDF8" opacity="0.8" />
              {/* Keyboard Base */}
              <polygon points="0,25 48,25 44,21 4,21" fill="#334155" />
            </g>
          )}

          {config.prop === "open_book" && (
            <g id="prop-book" transform="translate(82, 142)">
              <polygon points="0,18 18,15 36,18 34,4 18,2 2,4" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
              <line x1="18" y1="2" x2="18" y2="15" stroke="#94A3B8" strokeWidth="1" />
              <line x1="4" y1="7" x2="15" y2="6" stroke="#CBD5E1" strokeWidth="0.8" />
              <line x1="4" y1="11" x2="15" y2="10" stroke="#CBD5E1" strokeWidth="0.8" />
              <line x1="21" y1="6" x2="32" y2="7" stroke="#CBD5E1" strokeWidth="0.8" />
              <line x1="21" y1="10" x2="32" y2="11" stroke="#CBD5E1" strokeWidth="0.8" />
            </g>
          )}

          {/* Steaming Mug (always on desk or in hand) */}
          {(config.prop === "steaming_mug" || isBreak) && (
            <g id="prop-mug" transform="translate(138, 142)">
              <rect x="0" y="0" width="12" height="15" rx="2.5" fill="#059669" />
              <path d="M12,4 Q16,7 12,11" stroke="#059669" strokeWidth="1.8" fill="none" />
              {/* Rising steam animation */}
              <path d="M4,-2 Q2,-7 5,-11" stroke="#94A3B8" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.7">
                <animate attributeName="d" values="M4,-2 Q2,-7 5,-11; M4,-2 Q6,-7 3,-11; M4,-2 Q2,-7 5,-11" dur="2s" repeatCount="indefinite" />
              </path>
              <path d="M8,-2 Q10,-7 7,-11" stroke="#94A3B8" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.5">
                <animate attributeName="d" values="M8,-2 Q10,-7 7,-11; M8,-2 Q6,-7 9,-11; M8,-2 Q10,-7 7,-11" dur="2.4s" repeatCount="indefinite" />
              </path>
            </g>
          )}
        </g>
      )}

      {/* ─── LAYER 12: Desk Lamp with Dynamic Light Cone ─── */}
      {size === "desk" && showLamp && config.lamp !== "off" && (
        <g id="desk-lamp">
          {config.lamp === "classic_pixar" && (
            <g>
              {/* Base */}
              <ellipse cx="38" cy="150" rx="9" ry="3.5" fill="#475569" />
              {/* Articulated Arm */}
              <polyline points="38,150 32,110 52,98" stroke="#334155" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="32" cy="110" r="3" fill="#64748B" />
              {/* Lamp Shade Head */}
              <polygon points="46,92 58,104 46,108" fill="#F59E0B" />
              {/* Radiant Light Cone illuminating desk */}
              <polygon points="56,103 145,170 35,165" fill="url(#lamp-radiance)" />
              {isStudying && <circle cx="53" cy="102" r="3" fill="#FEF08A" />}
            </g>
          )}

          {config.lamp === "neon_bar" && (
            <g>
              <rect x="24" y="90" width="4" height="55" rx="2" fill="#7C3AED" />
              <rect x="22" y="95" width="8" height="45" rx="4" fill="#A855F7" opacity={isStudying ? "0.6" : "0.2"} />
            </g>
          )}

          {config.lamp === "bankers_green" && (
            <g>
              <ellipse cx="38" cy="150" rx="8" ry="3" fill="#D97706" />
              <path d="M38,150 C38,125 48,115 48,105" stroke="#D97706" strokeWidth="3" fill="none" />
              <rect x="36" y="98" width="24" height="10" rx="3" fill="#047857" />
              <polygon points="42,108 120,165 30,162" fill="url(#lamp-radiance)" />
            </g>
          )}
        </g>
      )}

      {/* ─── LAYER 13: Dynamic Floating Pose Particles ─── */}
      {isStudying && (
        <g id="study-flame" transform="translate(100, 24)">
          {/* Flame of Focus / Super Saiyan Study Aura */}
          <path d="M0,0 Q-4,-8 0,-14 Q4,-8 0,0 Z" fill="#F59E0B" opacity="0.85">
            <animateTransform attributeName="transform" type="scale" values="1 1; 1.15 1.25; 1 1" dur="1.4s" repeatCount="indefinite" />
          </path>
          <path d="M0,-2 Q-2,-7 0,-11 Q2,-7 0,-2 Z" fill="#FDE047" opacity="0.9" />
        </g>
      )}

      {isSleeping && (
        <g id="sleep-zzz" transform="translate(125, 45)" fill="#64748B" fontWeight="bold">
          <text x="0" y="0" fontSize="12" opacity="0.9">
            Z
            <animate attributeName="y" values="0; -12; -24" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1; 0.6; 0" dur="2s" repeatCount="indefinite" />
          </text>
          <text x="8" y="-10" fontSize="9" opacity="0.7">
            z
            <animate attributeName="y" values="-10; -22; -34" dur="2s" begin="0.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8; 0.4; 0" dur="2s" begin="0.6s" repeatCount="indefinite" />
          </text>
        </g>
      )}
    </svg>
  );
}
