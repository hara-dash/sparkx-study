import React from "react";
import {
  type StudyiconModelId,
  type StudyiconPose,
  type StudyiconTier,
} from "./StudyiconModels";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string | undefined;
  pose?: StudyiconPose | undefined;
  /** Total study seconds today — scales the YPT-style inner motivation fire behind the mascot */
  todaySeconds?: number | undefined;
  /** Optional explicit tier override for previews & owner testing */
  forceTier?: StudyiconTier | undefined;
  size?: "desk" | "avatar" | "mini" | undefined;
  className?: string | undefined;
}

function computeEffectiveTier(
  pose: StudyiconPose,
  todaySeconds: number,
  forceTier?: StudyiconTier
): StudyiconTier {
  if (pose !== "studying") return 0;
  if (forceTier && forceTier > 0) return forceTier;
  if (todaySeconds >= 5 * 3600) return 3;
  if (todaySeconds >= 2 * 3600) return 2;
  return 1;
}

/** Static posture wrapper: cleanly slumped down on desk when sleeping, upright & steady otherwise */
function getPoseTransform(pose: StudyiconPose): string | undefined {
  return pose === "sleeping" ? "translate(0, 22)" : undefined;
}

export function StudyiconRenderer({
  modelId = "mochi_cat",
  pose = "studying",
  todaySeconds = 0,
  forceTier,
  size = "desk",
  className = "",
}: StudyiconRendererProps) {
  const tier = computeEffectiveTier(pose, todaySeconds, forceTier);

  const viewBox =
    size === "mini"
      ? "48 26 104 104"
      : size === "avatar"
      ? "34 14 132 132"
      : "0 0 200 200";

  return (
    <svg
      viewBox={viewBox}
      className={`select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Clean Room Backdrops */}
        <linearGradient id="siSleepBg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#1e293b" stopOpacity="0.14" />
        </linearGradient>

        <radialGradient id="siBreakBg" cx="50%" cy="48%" r="65%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.32" />
          <stop offset="65%" stopColor="#fed7aa" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#fbcfe8" stopOpacity="0.04" />
        </radialGradient>

        <linearGradient id="siStudyBg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#1e293b" stopOpacity="0.06" />
        </linearGradient>

        <radialGradient id="siLampGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>

        {/* Growing Inner Motivation Flame Gradients (YPT-Inspired) */}
        <linearGradient id="siFlameOuter" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#dc2626" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>

        <linearGradient id="siFlameCore" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="50%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#fef9c3" />
        </linearGradient>

        <radialGradient id="siFlameBackGlow" cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#eab308" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
        </radialGradient>

        {/* Desk Materials */}
        <linearGradient id="siWoodDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="40%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        <linearGradient id="siLavenderDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d8b4fe" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>

        <linearGradient id="siCyberDesk" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#083344" />
          <stop offset="50%" stopColor="#0e7490" />
          <stop offset="100%" stopColor="#083344" />
        </linearGradient>

        <linearGradient id="siMagicDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>

        <linearGradient id="siStoneDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {/* ─── ROOM & YPT GROWING INNER FIRE BACKGROUND ─── */}
      <SituationAtmosphere pose={pose} tier={tier} size={size} />

      {/* ─── MASCOT RENDERING (STILL & CRISP) ─── */}
      {renderModelContent(modelId, pose, tier, size)}

      {/* ─── DESK PROPS & BOOK STACKS ─── */}
      {size === "desk" && <TierDeskProps pose={pose} tier={tier} />}

      {/* ─── CLEAN STILL SITUATION MARKERS (Zzz / Break Mug / Crown) ─── */}
      <StillSituationOverlays pose={pose} tier={tier} modelId={modelId} size={size} />
    </svg>
  );
}

// ─── BACKGROUND + GROWING INNER MOTIVATION FIRE ──────────────────────────────
function SituationAtmosphere({
  pose,
  tier,
  size,
}: {
  pose: StudyiconPose;
  tier: StudyiconTier;
  size: "desk" | "avatar" | "mini";
}) {
  if (size !== "desk") {
    // Subtle clean inner glow behind head in avatar/mini previews at Tier 2 & Tier 3
    if (pose === "studying" && tier >= 2) {
      return (
        <circle
          cx="100"
          cy="86"
          r={tier === 3 ? "58" : "50"}
          fill="url(#siFlameBackGlow)"
        />
      );
    }
    return null;
  }

  if (pose === "sleeping") {
    return (
      <g>
        <rect width="200" height="200" rx="20" fill="url(#siSleepBg)" />
        {/* Calm night moon & quiet stars */}
        <path
          d="M 164 26 A 10 10 0 1 0 175 37 A 8 8 0 1 1 164 26 Z"
          fill="#fde047"
          opacity="0.75"
        />
        <circle cx="36" cy="30" r="1.4" fill="#93c5fd" opacity="0.55" />
        <circle cx="144" cy="24" r="1.6" fill="#bfdbfe" opacity="0.65" />
        <circle cx="48" cy="48" r="1.2" fill="#93c5fd" opacity="0.45" />
      </g>
    );
  }

  if (pose === "break") {
    return (
      <g>
        <rect width="200" height="200" rx="20" fill="url(#siBreakBg)" />
      </g>
    );
  }

  // Actively Studying: Subtle room + GROWING YPT-STYLE INNER FIRE behind character
  return (
    <g>
      <rect width="200" height="200" rx="20" fill="url(#siStudyBg)" />
      <circle cx="100" cy="100" r="82" fill="url(#siLampGlow)" opacity={tier === 1 ? 0.65 : 0.85} />

      {/* TIER 1 (<2h): Subtle Starter Flame Bud glowing gently behind torso */}
      {tier === 1 && (
        <g opacity="0.38">
          <circle cx="100" cy="118" r="48" fill="url(#siFlameBackGlow)" />
          <path
            d="M 62 146 C 58 122 72 102 84 94 C 84 104 92 108 100 84 C 110 106 116 104 118 96 C 130 104 142 122 138 146 Z"
            fill="url(#siFlameOuter)"
          />
          <path
            d="M 76 146 C 74 130 84 116 94 110 C 96 118 100 104 104 118 C 112 114 124 130 122 146 Z"
            fill="url(#siFlameCore)"
          />
        </g>
      )}

      {/* TIER 2 (2h–5h Deep Flow): Growing Multi-Tongued Fire Flame behind shoulders & head */}
      {tier === 2 && (
        <g>
          <circle cx="100" cy="106" r="76" fill="url(#siFlameBackGlow)" opacity="0.85" />
          <path
            d="M 46 148 C 38 114 54 78 72 64 C 70 80 78 88 86 68 C 92 44 100 32 108 52 C 114 68 122 80 128 62 C 146 76 162 112 154 148 Z"
            fill="url(#siFlameOuter)"
            opacity="0.62"
          />
          <path
            d="M 62 148 C 56 122 68 94 82 82 C 84 94 94 96 100 72 C 106 96 116 94 118 82 C 132 94 144 122 138 148 Z"
            fill="url(#siFlameCore)"
            opacity="0.68"
          />
        </g>
      )}

      {/* TIER 3 (5h+ Legend): Towering Blazing Inner Motivation Fire rising high behind character */}
      {tier === 3 && (
        <g>
          <circle cx="100" cy="96" r="88" fill="url(#siFlameBackGlow)" opacity="1" />
          {/* Outer roaring crimson-orange flame silhouette */}
          <path
            d="M 32 150 C 20 108 38 64 60 44 C 56 64 68 72 74 44 C 82 18 98 8 104 28 C 112 12 126 24 128 50 C 136 70 144 58 144 42 C 166 64 180 108 168 150 Z"
            fill="url(#siFlameOuter)"
            opacity="0.78"
          />
          {/* Inner blazing golden fire core */}
          <path
            d="M 48 150 C 40 118 54 84 74 68 C 72 82 82 88 90 58 C 96 38 104 38 110 58 C 118 88 128 82 126 68 C 146 84 160 118 152 150 Z"
            fill="url(#siFlameCore)"
            opacity="0.82"
          />
        </g>
      )}
    </g>
  );
}

// ─── HOURS-STUDIED DESK PROPS (Book stacks + Trophy) ─────────────────────────
function TierDeskProps({ pose, tier }: { pose: StudyiconPose; tier: StudyiconTier }) {
  if (pose !== "studying") {
    if (pose === "sleeping") {
      return (
        <g>
          <rect x="30" y="138" width="24" height="6" rx="1.5" fill="#64748b" stroke="#334155" strokeWidth="1" />
          <rect x="32" y="139" width="20" height="2" fill="#e2e8f0" />
        </g>
      );
    }
    return (
      <g>
        <rect x="30" y="138" width="26" height="8" rx="2" fill="#ec4899" stroke="#be185d" strokeWidth="1" />
        <rect x="32" y="140" width="22" height="2" fill="#fdf2f8" />
        <polygon points="48,146 52,146 52,155 50,152 48,155" fill="#facc15" />
      </g>
    );
  }

  return (
    <g>
      {tier >= 1 && (
        <g>
          <rect x="28" y="136" width="26" height="8" rx="2" fill="#2563eb" stroke="#1e40af" strokeWidth="1" />
          <rect x="30" y="138" width="22" height="2" fill="#dbeafe" />
        </g>
      )}

      {tier >= 2 && (
        <g>
          <rect x="29" y="128" width="24" height="8" rx="2" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
          <rect x="31" y="130" width="20" height="2" fill="#fee2e2" />
          <rect x="27" y="120" width="26" height="8" rx="2" fill="#059669" stroke="#065f46" strokeWidth="1" />
          <rect x="29" y="122" width="22" height="2" fill="#d1fae5" />
          <rect x="30" y="112" width="22" height="8" rx="2" fill="#d97706" stroke="#92400e" strokeWidth="1" />
          <rect x="32" y="114" width="18" height="2" fill="#fef3c7" />
        </g>
      )}

      {tier >= 3 && (
        <g>
          <rect x="148" y="136" width="24" height="8" rx="2" fill="#7c3aed" stroke="#4c1d95" strokeWidth="1" />
          <rect x="149" y="128" width="22" height="8" rx="2" fill="#0891b2" stroke="#164e63" strokeWidth="1" />
          <g transform="translate(152, 106)">
            <rect x="3" y="19" width="10" height="3" rx="1" fill="#b45309" />
            <rect x="6" y="15" width="4" height="4" fill="#f59e0b" />
            <path d="M 2 4 L 14 4 L 12 13 Q 8 16 4 13 Z" fill="#facc15" stroke="#d97706" strokeWidth="1" />
            <path d="M 2 6 Q -2 6 0 10 Q 2 11 3 10" fill="none" stroke="#facc15" strokeWidth="1.5" />
            <path d="M 14 6 Q 18 6 16 10 Q 14 11 13 10" fill="none" stroke="#facc15" strokeWidth="1.5" />
          </g>
        </g>
      )}
    </g>
  );
}

// ─── CLEAN STILL SITUATION OVERLAYS ──────────────────────────────────────────
function StillSituationOverlays({
  pose,
  tier,
  modelId,
  size,
}: {
  pose: StudyiconPose;
  tier: StudyiconTier;
  modelId: string;
  size: "desk" | "avatar" | "mini";
}) {
  if (pose === "sleeping") {
    return (
      <g>
        <text x="130" y="96" fontSize="14" fontWeight="900" fill="#60a5fa" opacity="0.9">Z</text>
        <text x="142" y="83" fontSize="11" fontWeight="900" fill="#93c5fd" opacity="0.8">z</text>
        <text x="152" y="72" fontSize="8.5" fontWeight="900" fill="#bfdbfe" opacity="0.7">z</text>
      </g>
    );
  }

  if (pose === "break") {
    return (
      <g>
        <text x="48" y="54" fontSize="14" fontWeight="bold" fill="#ec4899" opacity="0.85">♪</text>
        <text x="142" y="48" fontSize="15" fontWeight="bold" fill="#f59e0b" opacity="0.85">♫</text>
        {size === "desk" && (
          <g transform="translate(88, 122)">
            <path d="M 8 -4 Q 6 -9 9 -13" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.65" />
            <path d="M 16 -3 Q 18 -8 15 -12" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.65" />
            <rect x="2" y="0" width="20" height="19" rx="4" fill="#f97316" stroke="#c2410c" strokeWidth="1.5" />
            <path d="M 22 4 Q 28 9 22 14" stroke="#f97316" strokeWidth="2.5" fill="none" />
            <ellipse cx="12" cy="1" rx="9" ry="2.5" fill="#78350f" />
            <circle cx="12" cy="10" r="3" fill="#ffedd5" />
          </g>
        )}
      </g>
    );
  }

  if (tier === 3) {
    const crownY = modelId === "lofi_bunny" || modelId === "arcane_wizard" ? 12 : 20;
    return (
      <g transform={`translate(84, ${crownY})`}>
        <polygon
          points="2,16 0,4 9,10 16,0 23,10 32,4 30,16"
          fill="#facc15"
          stroke="#b45309"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="11" r="2" fill="#ef4444" />
        <circle cx="8" cy="12" r="1.5" fill="#3b82f6" />
        <circle cx="24" cy="12" r="1.5" fill="#3b82f6" />
      </g>
    );
  }

  return null;
}

// ─── DISPATCHER ──────────────────────────────────────────────────────────────
function renderModelContent(
  modelId: string,
  pose: StudyiconPose,
  tier: StudyiconTier,
  size: "desk" | "avatar" | "mini"
) {
  switch (modelId) {
    case "lofi_bunny":
      return <LofiBunnyModel pose={pose} tier={tier} size={size} />;
    case "shiba_scholar":
      return <ShibaScholarModel pose={pose} tier={tier} size={size} />;
    case "cozy_fox":
      return <CozyFoxModel pose={pose} tier={tier} size={size} />;
    case "zen_panda":
      return <ZenPandaModel pose={pose} tier={tier} size={size} />;
    case "flame_phoenix":
      return <FlamePhoenixModel pose={pose} tier={tier} size={size} />;
    case "shadow_ninja":
      return <ShadowNinjaModel pose={pose} tier={tier} size={size} />;
    case "arcane_wizard":
      return <ArcaneWizardModel pose={pose} tier={tier} size={size} />;
    case "anime_boy":
      return <AnimeBoyModel pose={pose} tier={tier} size={size} />;
    case "anime_girl":
      return <AnimeGirlModel pose={pose} tier={tier} size={size} />;
    case "excalibur_knight":
      return <ExcaliburKnightModel pose={pose} tier={tier} size={size} />;
    case "crimson_warrior":
      return <CrimsonWarriorModel pose={pose} tier={tier} size={size} />;
    case "cyber_bot":
      return <CyberBotModel pose={pose} tier={tier} size={size} />;
    case "midnight_owl":
      return <MidnightOwlModel pose={pose} tier={tier} size={size} />;
    case "obsidian_reaper":
      return <ObsidianReaperModel pose={pose} tier={tier} size={size} />;
    case "ghost_buddy":
      return <GhostBuddyModel pose={pose} tier={tier} size={size} />;
    case "mochi_cat":
    default:
      return <MochiCatModel pose={pose} tier={tier} size={size} />;
  }
}

interface ModelProps {
  pose: StudyiconPose;
  tier: StudyiconTier;
  size: "desk" | "avatar" | "mini";
}

function DeskLamp({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";
  return (
    <g>
      <path d="M 38 142 L 38 104 L 54 88" stroke="#475569" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 48 84 L 66 96 L 54 104 Z" fill={isSleep ? "#64748b" : "#eab308"} />
      <ellipse cx="60" cy="100" rx="6" ry="3" fill={isSleep ? "#94a3b8" : "#fef08a"} />
    </g>
  );
}

function StillPaws({
  pose,
  fill,
  stroke,
  y = 146,
}: {
  pose: StudyiconPose;
  fill: string;
  stroke: string;
  y?: number;
}) {
  if (pose === "sleeping") {
    return (
      <g>
        <ellipse cx="86" cy={y} rx="8" ry="6" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <ellipse cx="114" cy={y} rx="8" ry="6" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
    );
  }
  if (pose === "break") {
    return (
      <g>
        <circle cx="88" cy="133" r="5.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <circle cx="112" cy="133" r="5.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="80" cy={y} rx="6" ry="4.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
      <ellipse cx="120" cy={y} rx="6" ry="4.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
    </g>
  );
}

/** Shared study-hour expression accents: Tier 2 intense brows + sweat drop, Tier 3 blazing eyes & stars */
function TierStudyFaceAccents({
  tier,
  eyeY = 74,
  leftX = 89,
  rightX = 111,
  browColor = "#1e293b",
}: {
  tier: StudyiconTier;
  eyeY?: number;
  leftX?: number;
  rightX?: number;
  browColor?: string;
}) {
  if (tier === 2) {
    return (
      <g>
        {/* Determined angled-inward focus brows */}
        <line x1={leftX - 6} y1={eyeY - 10} x2={leftX + 4} y2={eyeY - 7} stroke={browColor} strokeWidth="2.3" strokeLinecap="round" />
        <line x1={rightX + 6} y1={eyeY - 10} x2={rightX - 4} y2={eyeY - 7} stroke={browColor} strokeWidth="2.3" strokeLinecap="round" />
        {/* Hustle sweat drop on temple */}
        <path
          d={`M ${rightX + 14} ${eyeY - 12} C ${rightX + 18} ${eyeY - 5} ${rightX + 17} ${eyeY - 1} ${rightX + 14} ${eyeY - 1} C ${rightX + 11} ${eyeY - 1} ${rightX + 10} ${eyeY - 5} ${rightX + 14} ${eyeY - 12} Z`}
          fill="#38bdf8"
          stroke="#ffffff"
          strokeWidth="0.8"
        />
      </g>
    );
  }
  if (tier === 3) {
    return (
      <g>
        {/* Fierce blazing brows */}
        <path d={`M ${leftX - 7} ${eyeY - 11} L ${leftX + 5} ${eyeY - 6}`} stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
        <path d={`M ${rightX + 7} ${eyeY - 11} L ${rightX - 5} ${eyeY - 6}`} stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
        {/* Radiant golden eye sparkles */}
        <polygon
          points={`${leftX},${eyeY - 3} ${leftX + 1.2},${eyeY - 0.8} ${leftX + 3.4},${eyeY} ${leftX + 1.2},${eyeY + 0.8} ${leftX},${eyeY + 3} ${leftX - 1.2},${eyeY + 0.8} ${leftX - 3.4},${eyeY} ${leftX - 1.2},${eyeY - 0.8}`}
          fill="#fef08a"
        />
        <polygon
          points={`${rightX},${eyeY - 3} ${rightX + 1.2},${eyeY - 0.8} ${rightX + 3.4},${eyeY} ${rightX + 1.2},${eyeY + 0.8} ${rightX},${eyeY + 3} ${rightX - 1.2},${eyeY + 0.8} ${rightX - 3.4},${eyeY} ${rightX - 1.2},${eyeY - 0.8}`}
          fill="#fef08a"
        />
        {/* Floating Limit-Break Aura Sparks */}
        <polygon points={`${leftX - 18},${eyeY - 12} ${leftX - 16},${eyeY - 9} ${leftX - 13},${eyeY - 8} ${leftX - 16},${eyeY - 7} ${leftX - 18},${eyeY - 4} ${leftX - 20},${eyeY - 7} ${leftX - 23},${eyeY - 8} ${leftX - 20},${eyeY - 9}`} fill="#fde047" />
        <polygon points={`${rightX + 18},${eyeY - 14} ${rightX + 20},${eyeY - 11} ${rightX + 23},${eyeY - 10} ${rightX + 20},${eyeY - 9} ${rightX + 18},${eyeY - 6} ${rightX + 16},${eyeY - 9} ${rightX + 13},${eyeY - 10} ${rightX + 16},${eyeY - 11}`} fill="#fde047" />
      </g>
    );
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. MOCHI CAT MODEL 🐱
// ─────────────────────────────────────────────────────────────────────────────
function MochiCatModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="mochi-cat-model">
      <rect x="70" y="70" width="60" height="75" rx="14" fill="#92400e" opacity="0.65" />
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="124" rx="38" ry="32" fill="#fed7aa" />
        <path d="M 75 110 Q 90 120 78 135 Q 65 130 75 110 Z" fill="#ea580c" opacity="0.85" />
        <polygon points="72,62 82,32 96,58" fill="#ea580c" />
        <polygon points="76,60 84,38 93,57" fill="#fbcfe8" />
        <polygon points="128,62 118,32 104,58" fill="#fed7aa" />
        <polygon points="124,60 116,38 107,57" fill="#fbcfe8" />
        <ellipse cx="100" cy="74" rx="34" ry="28" fill="#ffedd5" />
        <path d="M 68 65 Q 85 55 92 70 Q 75 88 68 65 Z" fill="#ea580c" opacity="0.9" />

        {isSleep ? (
          <>
            <path d="M 85 77 Q 90 82 95 77" stroke="#78350f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 105 77 Q 110 82 115 77" stroke="#78350f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <polygon points="98,83 102,83 100,86" fill="#f43f5e" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 85 75 Q 90 69 95 75" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 69 115 75" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <polygon points="98,81 102,81 100,84" fill="#f43f5e" />
            <path d="M 96 86 Q 100 90 104 86" stroke="#78350f" strokeWidth="2" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="89" cy="74" rx="4.5" ry={tier === 2 ? 3.8 : 5.5} fill={tier === 3 ? "#d97706" : "#78350f"} />
            {tier < 3 && <circle cx="87.5" cy="72.5" r="1.7" fill="#ffffff" />}
            <ellipse cx="111" cy="74" rx="4.5" ry={tier === 2 ? 3.8 : 5.5} fill={tier === 3 ? "#d97706" : "#78350f"} />
            {tier < 3 && <circle cx="109.5" cy="72.5" r="1.7" fill="#ffffff" />}
            <polygon points="98,81 102,81 100,84" fill="#f43f5e" />
            {tier === 3 ? (
              <path d="M 95 85 Q 100 90 105 85" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="96" y1="86" x2="104" y2="85" stroke="#78350f" strokeWidth="1.9" strokeLinecap="round" />
            ) : (
              <path d="M 97 85 Q 100 87 103 85" stroke="#78350f" strokeWidth="1.8" fill="none" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={74} leftX={89} rightX={111} browColor="#78350f" />
          </>
        )}

        <circle cx="78" cy="80" r="4.5" fill="#fda4af" opacity="0.65" />
        <circle cx="122" cy="80" r="4.5" fill="#fda4af" opacity="0.65" />
        <line x1="72" y1="78" x2="60" y2="76" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="72" y1="82" x2="61" y2="84" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="128" y1="78" x2="140" y2="76" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="128" y1="82" x2="139" y2="84" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        {!isSleep && (
          <g stroke={tier === 3 ? "#eab308" : "#374151"} strokeWidth="1.8" fill="none">
            <circle cx="89" cy="74" r="9" />
            <circle cx="111" cy="74" r="9" />
            <line x1="98" y1="74" x2="102" y2="74" />
          </g>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siWoodDesk)" stroke={tier === 3 ? "#eab308" : "#78350f"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#fde68a" opacity="0.45" />
          {pose === "studying" && (
            <>
              <path d="M 82 142 L 118 142 L 122 154 L 78 154 Z" fill="#94a3b8" />
              <rect x="83" y="118" width="34" height="24" rx="2" fill="#334155" stroke="#cbd5e1" strokeWidth="1" />
              <rect x="85" y="120" width="30" height="20" rx="1" fill={tier === 3 ? "#facc15" : tier === 2 ? "#fb923c" : "#38bdf8"} opacity="0.92" />
              <polygon points="100,125 102,129 106,129 103,132 104,136 100,133 96,136 97,132 94,129 98,129" fill="#ffffff" />
              <rect x="132" y="132" width="12" height="14" rx="3" fill="#38bdf8" />
            </>
          )}
          {tier < 2 && <DeskLamp pose={pose} />}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#ea580c" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. LO-FI BUNNY MODEL 🐰
// ─────────────────────────────────────────────────────────────────────────────
function LofiBunnyModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="lofi-bunny-model">
      <rect x="68" y="70" width="64" height="75" rx="16" fill="#c084fc" opacity="0.45" />
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="124" rx="36" ry="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="82" cy="40" rx="9" ry="26" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="82" cy="40" rx="5" ry="18" fill="#fbcfe8" />
        <ellipse cx="118" cy="40" rx="9" ry="26" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="118" cy="40" rx="5" ry="18" fill="#fbcfe8" />
        <circle cx="100" cy="74" r="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <path d="M 68 74 Q 68 46 100 46 Q 132 46 132 74" stroke="#7e22ce" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <rect x="64" y="65" width="9" height="18" rx="4" fill="#a855f7" stroke="#6b21a8" strokeWidth="1.5" />
        <rect x="127" y="65" width="9" height="18" rx="4" fill="#a855f7" stroke="#6b21a8" strokeWidth="1.5" />

        {isSleep ? (
          <>
            <path d="M 88 77 Q 92 81 96 77" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 77 Q 108 81 112 77" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <polygon points="98,82 102,82 100,85" fill="#f472b6" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 88 74 Q 92 68 96 74" stroke="#475569" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M 104 74 Q 108 68 112 74" stroke="#475569" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <polygon points="98,80 102,80 100,83" fill="#f472b6" />
            <path d="M 96 85 Q 100 89 104 85" stroke="#475569" strokeWidth="2" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="91" cy="74" rx="4" ry={tier === 2 ? 3.5 : 5} fill={tier === 3 ? "#7e22ce" : "#1e293b"} />
            {tier < 3 && <circle cx="90" cy="72" r="1.5" fill="#ffffff" />}
            <ellipse cx="109" cy="74" rx="4" ry={tier === 2 ? 3.5 : 5} fill={tier === 3 ? "#7e22ce" : "#1e293b"} />
            {tier < 3 && <circle cx="108" cy="72" r="1.5" fill="#ffffff" />}
            <polygon points="98,80 102,80 100,83" fill="#f472b6" />
            {tier === 3 ? (
              <path d="M 96 84 Q 100 89 104 84" stroke="#475569" strokeWidth="1.9" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="97" y1="85" x2="103" y2="84" stroke="#475569" strokeWidth="1.7" strokeLinecap="round" />
            ) : (
              <path d="M 97 84 Q 100 86 103 84" stroke="#475569" strokeWidth="1.6" fill="none" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={74} leftX={91} rightX={109} browColor="#6b21a8" />
          </>
        )}
        <circle cx="82" cy="80" r="4.5" fill="#fda4af" opacity="0.7" />
        <circle cx="118" cy="80" r="4.5" fill="#fda4af" opacity="0.7" />
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siLavenderDesk)" stroke={tier === 3 ? "#eab308" : "#9333ea"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#faf5ff" opacity="0.5" />
          {pose === "studying" && (
            <>
              <rect x="75" y="144" width="46" height="24" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="98" y1="144" x2="98" y2="168" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="80" y1="148" x2="93" y2="148" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
              <line x1="80" y1="154" x2="93" y2="154" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" />
              <line x1="102" y1="148" x2="115" y2="148" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              <rect x="132" y="128" width="12" height="18" rx="2" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1" />
              <polygon points="132,128 138,123 144,128" fill="#f472b6" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffffff" stroke="#cbd5e1" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. SHIBA SCHOLAR MODEL 🐕
// ─────────────────────────────────────────────────────────────────────────────
function ShibaScholarModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="shiba-scholar-model">
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="125" rx="38" ry="32" fill="#d97706" />
        <polygon points="90,118 100,132 110,118" fill="#1e3a8a" />
        <polygon points="98,124 102,124 100,138" fill="#ef4444" />
        <polygon points="70,55 80,30 96,52" fill="#b45309" />
        <polygon points="75,52 82,36 92,50" fill="#fde68a" />
        <polygon points="130,55 120,30 104,52" fill="#b45309" />
        <polygon points="125,52 118,36 108,50" fill="#fde68a" />
        <circle cx="100" cy="74" r="32" fill="#d97706" />
        <ellipse cx="100" cy="82" rx="20" ry="14" fill="#fef3c7" />
        <circle cx="88" cy="62" r="3.5" fill="#fef3c7" />
        <circle cx="112" cy="62" r="3.5" fill="#fef3c7" />
        <rect x="68" y="52" width="64" height="8" rx="2" fill="#dc2626" />
        <circle cx="100" cy="56" r="3" fill="#ffffff" />

        {isSleep ? (
          <>
            <path d="M 86 78 Q 91 82 96 78" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 78 Q 109 82 114 78" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <ellipse cx="100" cy="82" rx="4" ry="3" fill="#1c1917" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 85 75 Q 90 69 95 75" stroke="#451a03" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 69 115 75" stroke="#451a03" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="100" cy="80" rx="4" ry="3" fill="#1c1917" />
            <path d="M 96 84 Q 100 86 104 84 Q 104 93 100 93 Q 96 93 96 84 Z" fill="#f43f5e" />
          </>
        ) : (
          <>
            <ellipse cx="89" cy="74" rx="4.5" ry={tier === 2 ? 3.5 : 4.5} fill={tier === 3 ? "#f59e0b" : "#1c1917"} />
            {tier < 3 && <circle cx="87.5" cy="72.5" r="1.5" fill="#ffffff" />}
            <ellipse cx="111" cy="74" rx="4.5" ry={tier === 2 ? 3.5 : 4.5} fill={tier === 3 ? "#f59e0b" : "#1c1917"} />
            {tier < 3 && <circle cx="109.5" cy="72.5" r="1.5" fill="#ffffff" />}
            <ellipse cx="100" cy="80" rx="4" ry="3" fill="#1c1917" />
            {tier === 3 ? (
              <path d="M 95 84 Q 100 89 105 84 Q 104 91 100 91 Q 96 91 95 84 Z" fill="#f43f5e" />
            ) : tier === 2 ? (
              <line x1="96" y1="86" x2="104" y2="85" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M 97 84 Q 100 86 103 84" stroke="#451a03" strokeWidth="1.8" fill="none" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={74} leftX={89} rightX={111} browColor="#451a03" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siWoodDesk)" stroke={tier === 3 ? "#eab308" : "#78350f"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#fef3c7" opacity="0.4" />
          {pose === "studying" && (
            <>
              <rect x="75" y="145" width="46" height="24" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="80" y1="150" x2="112" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
              <line x1="80" y1="155" x2="108" y2="155" stroke="#94a3b8" strokeWidth="1.5" />
              <line x1="80" y1="160" x2="114" y2="160" stroke="#dc2626" strokeWidth="1.5" />
            </>
          )}
          {tier < 2 && <DeskLamp pose={pose} />}
          <StillPaws pose={pose} fill="#fef3c7" stroke="#b45309" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. COZY FOX MODEL 🦊
// ─────────────────────────────────────────────────────────────────────────────
function CozyFoxModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="cozy-fox-model">
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="125" rx="36" ry="30" fill="#c2410c" />
        <rect x="72" y="102" width="56" height="14" rx="6" fill="#059669" />
        <rect x="80" y="112" width="12" height="20" rx="3" fill="#047857" />
        <polygon points="68,54 78,24 94,50" fill="#ea580c" />
        <polygon points="75,34 78,24 82,34" fill="#1c1917" />
        <polygon points="74,50 80,36 88,48" fill="#fef3c7" />
        <polygon points="132,54 122,24 106,50" fill="#ea580c" />
        <polygon points="125,34 122,24 118,34" fill="#1c1917" />
        <polygon points="126,50 120,36 112,48" fill="#fef3c7" />
        <polygon points="70,62 100,96 130,62 100,52" fill="#ea580c" />
        <polygon points="70,62 100,96 85,74" fill="#ffffff" />
        <polygon points="130,62 100,96 115,74" fill="#ffffff" />
        <polygon points="98,94 102,94 100,97" fill="#1c1917" />

        {isSleep ? (
          <>
            <path d="M 85 75 Q 90 79 95 75" stroke="#1c1917" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 79 115 75" stroke="#1c1917" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 85 73 Q 90 67 95 73" stroke="#1c1917" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M 105 73 Q 110 67 115 73" stroke="#1c1917" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="88" cy="72" rx="4" ry={tier === 2 ? 3.2 : 4.5} fill={tier === 3 ? "#f59e0b" : "#1c1917"} />
            {tier < 3 && <circle cx="87" cy="71" r="1.5" fill="#ffffff" />}
            <ellipse cx="112" cy="72" rx="4" ry={tier === 2 ? 3.2 : 4.5} fill={tier === 3 ? "#f59e0b" : "#1c1917"} />
            {tier < 3 && <circle cx="111" cy="71" r="1.5" fill="#ffffff" />}
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={88} rightX={112} browColor="#7c2d12" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#451a03" stroke={tier === 3 ? "#eab308" : "#78350f"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#9a3412" opacity="0.4" />
          {pose === "studying" && (
            <>
              <rect x="76" y="146" width="46" height="22" rx="3" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
              <line x1="99" y1="146" x2="99" y2="168" stroke="#b45309" strokeWidth="1" />
              <line x1="120" y1="142" x2="132" y2="158" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
              <polygon points="132,158 134,161 130,160" fill="#1c1917" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffffff" stroke="#c2410c" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. ZEN PANDA MODEL 🐼
// ─────────────────────────────────────────────────────────────────────────────
function ZenPandaModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="zen-panda-model">
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="125" rx="42" ry="32" fill="#047857" />
        <path d="M 94 116 L 100 134 L 106 116" stroke="#fef3c7" strokeWidth="2.5" fill="none" />
        <circle cx="74" cy="50" r="12" fill="#1e293b" />
        <circle cx="126" cy="50" r="12" fill="#1e293b" />
        <circle cx="100" cy="74" r="32" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="86" cy="72" rx="8" ry="11" fill="#1e293b" transform="rotate(-15 86 72)" />
        <ellipse cx="114" cy="72" rx="8" ry="11" fill="#1e293b" transform="rotate(15 114 72)" />

        {isSleep ? (
          <>
            <path d="M 83 74 Q 86 78 89 74" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 111 74 Q 114 78 117 74" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 83 73 Q 86 68 89 73" stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 111 73 Q 114 68 117 73" stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="86" cy="72" r={tier === 2 ? 2.6 : 3.2} fill={tier === 3 ? "#facc15" : "#ffffff"} />
            <circle cx="114" cy="72" r={tier === 2 ? 2.6 : 3.2} fill={tier === 3 ? "#facc15" : "#ffffff"} />
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={86} rightX={114} browColor="#334155" />
          </>
        )}
        <ellipse cx="100" cy="82" rx="4.5" ry="3.5" fill="#1e293b" />
        {!isSleep && !isBreak && tier === 3 && (
          <path d="M 95 88 Q 100 92 105 88" stroke="#1e293b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#15803d" stroke={tier === 3 ? "#eab308" : "#166534"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#86efac" opacity="0.4" />
          {pose === "studying" && (
            <>
              <rect x="75" y="146" width="44" height="22" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
              <line x1="82" y1="152" x2="112" y2="152" stroke="#1e293b" strokeWidth="1.5" />
              <line x1="82" y1="158" x2="105" y2="158" stroke="#1e293b" strokeWidth="1.5" />
              <circle cx="136" cy="148" r="6" fill="#047857" stroke="#15803d" strokeWidth="1.5" />
              <circle cx="136" cy="148" r="4" fill="#86efac" />
            </>
          )}
          <StillPaws pose={pose} fill="#1e293b" stroke="#0f172a" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. FLAME PHOENIX MODEL 🔥 (Egg at 0m -> Hatches into Fiery Bird!)
// ─────────────────────────────────────────────────────────────────────────────
function FlamePhoenixModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="flame-phoenix-model">
      {isSleep ? (
        // Sleeping Stage: Dormant obsidian-magma Phoenix Egg resting on nest!
        <g transform="translate(0, 14)">
          <ellipse cx="100" cy="126" rx="30" ry="36" fill="#1c1917" stroke="#f97316" strokeWidth="2" />
          <path d="M 86 106 L 98 118 L 90 130 L 106 142" stroke="#f97316" strokeWidth="2.5" fill="none" />
          <path d="M 114 102 L 104 114 L 116 124" stroke="#fbbf24" strokeWidth="2" fill="none" />
        </g>
      ) : (
        <g>
          {/* Spread Phoenix Fire Wings (grow larger at Tier 2 & Tier 3!) */}
          <path
            d={
              tier >= 2
                ? "M 100 116 C 68 88 46 68 44 48 C 58 60 72 62 84 74 C 68 56 58 42 58 32 C 76 46 92 78 100 100 Z"
                : "M 100 118 C 76 100 62 86 60 72 C 72 80 86 92 100 104 Z"
            }
            fill="#f97316"
          />
          <path
            d={
              tier >= 2
                ? "M 100 116 C 132 88 154 68 156 48 C 142 60 128 62 116 74 C 132 56 142 42 142 32 C 124 46 108 78 100 100 Z"
                : "M 100 118 C 124 100 138 86 140 72 C 128 80 114 92 100 104 Z"
            }
            fill="#f97316"
          />

          {/* Phoenix Body */}
          <ellipse cx="100" cy="120" rx="28" ry="26" fill="#dc2626" />
          <ellipse cx="100" cy="122" rx="18" ry="18" fill="#fb923c" />

          {/* Head + Golden Flame Crown Feather */}
          <path d="M 100 50 Q 90 32 104 24 Q 108 38 116 32 Q 112 48 102 56 Z" fill="#fde047" />
          <circle cx="100" cy="74" r="24" fill="#ea580c" stroke="#facc15" strokeWidth="1.5" />

          {isBreak ? (
            <>
              <path d="M 86 73 Q 90 67 94 73" stroke="#fef08a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path d="M 106 73 Q 110 67 114 73" stroke="#fef08a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              {tier === 3 ? (
                <>
                  <polygon points="82,69 96,74 84,80" fill="#ffffff" stroke="#fde047" strokeWidth="1" />
                  <polygon points="118,69 104,74 116,80" fill="#ffffff" stroke="#fde047" strokeWidth="1" />
                </>
              ) : tier === 2 ? (
                <>
                  <polygon points="83,68 96,74 85,78" fill="#fef08a" />
                  <polygon points="117,68 104,74 115,78" fill="#fef08a" />
                </>
              ) : (
                <>
                  <circle cx="89" cy="73" r="3.8" fill="#fef08a" />
                  <circle cx="111" cy="73" r="3.8" fill="#fef08a" />
                </>
              )}
              <TierStudyFaceAccents tier={tier} eyeY={73} leftX={89} rightX={111} browColor="#fef08a" />
            </>
          )}
          <polygon points="96,79 104,79 100,88" fill="#facc15" />
        </g>
      )}

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#7c2d12" stroke={tier === 3 ? "#facc15" : "#f97316"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#fdba74" opacity="0.45" />
          {pose === "studying" && (
            <>
              <rect x="76" y="146" width="44" height="22" rx="3" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
              <line x1="98" y1="146" x2="98" y2="168" stroke="#f97316" strokeWidth="1" />
            </>
          )}
          <StillPaws pose={pose} fill="#fb923c" stroke="#facc15" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SHADOW NINJA MODEL 🥷 (YPT-Inspired Chibi Shinobi — Zero Robot Look!)
// ─────────────────────────────────────────────────────────────────────────────
function ShadowNinjaModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="shadow-ninja-model">
      {/* Katana strapped diagonally behind back */}
      {!isSleep && (
        <g>
          <line x1="138" y1="38" x2="72" y2="128" stroke="#312e81" strokeWidth="6" strokeLinecap="round" />
          <rect x="133" y="34" width="11" height="5" rx="1.5" fill="#facc15" transform="rotate(-50 138 38)" />
        </g>
      )}

      <g transform={getPoseTransform(pose)}>
        {/* Midnight Shinobi Tunic + Flowing Crimson Scarf Tails */}
        <path d="M 118 96 Q 148 86 154 104 Q 140 108 122 104 Z" fill="#dc2626" />
        <path d="M 116 102 Q 142 104 146 118 Q 130 116 116 108 Z" fill="#b91c1c" />
        <ellipse cx="100" cy="126" rx="34" ry="30" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.5" />
        <polygon points="88,108 100,122 112,108" fill="#dc2626" />

        {/* Shinobi Cloth Headband Knot & Fluttering Ties */}
        <path d="M 124 52 Q 142 42 146 54 Q 135 58 124 56 Z" fill="#dc2626" />
        <path d="M 124 56 Q 140 58 142 68 Q 132 66 122 59 Z" fill="#991b1b" />

        {/* Sculpted Shinobi Hood & Spiky Hair Tuft + Warm Face Inside */}
        <path d="M 73 74 Q 73 42 100 42 Q 127 42 127 74 L 127 92 Q 100 100 73 92 Z" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.5" />
        {/* Warm skin upper-face window curved naturally (not boxy) */}
        <path d="M 79 68 Q 100 62 121 68 L 120 82 Q 100 86 80 82 Z" fill="#ffedd5" />
        {/* Crimson/Indigo Lower Cloth Mask Wrap */}
        <path d="M 75 78 Q 100 84 125 78 Q 124 98 100 98 Q 76 98 75 78 Z" fill="#312e81" stroke="#4f46e5" strokeWidth="1.2" />
        {/* Spiky black shinobi hair bangs + cloth crimson headband + glowing gold star crest */}
        <polygon points="84,56 90,67 95,56" fill="#0f172a" />
        <polygon points="105,56 110,67 116,56" fill="#0f172a" />
        <path d="M 73 56 Q 100 50 127 56 L 126 63 Q 100 57 74 63 Z" fill="#dc2626" />
        <polygon points="100,52 102,55 105,56 102,57 100,60 98,57 95,56 98,55" fill="#fde047" />

        {isSleep ? (
          <>
            <path d="M 85 73 Q 90 77 95 73" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 105 73 Q 110 77 115 73" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 85 72 Q 90 66 95 72" stroke="#1e293b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M 105 72 Q 110 66 115 72" stroke="#1e293b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse
              cx="89.5"
              cy="72"
              rx="4.2"
              ry={tier === 2 ? 3.2 : 4.5}
              fill={tier === 3 ? "#ef4444" : "#312e81"}
            />
            {tier < 3 && <circle cx="88.5" cy="70.8" r="1.4" fill="#ffffff" />}
            <ellipse
              cx="110.5"
              cy="72"
              rx="4.2"
              ry={tier === 2 ? 3.2 : 4.5}
              fill={tier === 3 ? "#ef4444" : "#312e81"}
            />
            {tier < 3 && <circle cx="109.5" cy="70.8" r="1.4" fill="#ffffff" />}
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={89.5} rightX={110.5} browColor="#0f172a" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#1e1b4b" stroke={tier === 3 ? "#eab308" : "#9333ea"} strokeWidth="2" />
          <rect x="20" y="140" width="160" height="8" rx="4" fill="#c084fc" opacity="0.35" />
          {pose === "studying" && (
            <>
              <rect x="76" y="145" width="44" height="22" rx="2" fill="#fef3c7" stroke="#9333ea" strokeWidth="1" />
              <line x1="82" y1="151" x2="114" y2="151" stroke="#6b21a8" strokeWidth="1.5" />
              <line x1="82" y1="157" x2="108" y2="157" stroke="#6b21a8" strokeWidth="1.5" />
              <polygon points="130,152 142,140 138,154" fill="#c084fc" stroke="#ffffff" strokeWidth="0.8" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#6366f1" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. ARCANE WIZARD MODEL 🪄 (Wand & Magic Tome)
// ─────────────────────────────────────────────────────────────────────────────
function ArcaneWizardModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="arcane-wizard-model">
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="126" rx="36" ry="30" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
        <polygon points="92,108 100,130 108,108" fill="#facc15" />
        <circle cx="100" cy="74" r="24" fill="#ffedd5" />
        <polygon points="68,58 100,14 132,58" fill="#1e3a8a" stroke="#facc15" strokeWidth="1.5" />
        <ellipse cx="100" cy="58" rx="34" ry="7" fill="#1e40af" stroke="#facc15" strokeWidth="1.5" />
        <polygon points="100,34 102,40 108,40 103,44 105,50 100,46 95,50 97,44 92,40 98,40" fill="#fde047" />

        {isSleep ? (
          <>
            <path d="M 87 76 Q 91 80 95 76" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 105 76 Q 109 80 113 76" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 87 74 Q 91 69 95 74" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 105 74 Q 109 69 113 74" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 96 84 Q 100 88 104 84" stroke="#b45309" strokeWidth="1.6" fill="none" />
          </>
        ) : (
          <>
            <circle cx="90" cy="74" r={tier === 2 ? 3 : 3.6} fill={tier === 3 ? "#facc15" : "#06b6d4"} />
            {tier < 3 && <circle cx="89" cy="73" r="1.2" fill="#ffffff" />}
            <circle cx="110" cy="74" r={tier === 2 ? 3 : 3.6} fill={tier === 3 ? "#facc15" : "#06b6d4"} />
            {tier < 3 && <circle cx="109" cy="73" r="1.2" fill="#ffffff" />}
            {tier === 3 ? (
              <path d="M 95 84 Q 100 89 105 84" stroke="#b45309" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            ) : (
              <line x1="97" y1="84" x2="103" y2="84" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={74} leftX={90} rightX={110} browColor="#1e3a8a" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siMagicDesk)" stroke={tier === 3 ? "#facc15" : "#38bdf8"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="76" y="145" width="46" height="23" rx="3" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1" />
              <line x1="99" y1="145" x2="99" y2="168" stroke="#0284c7" strokeWidth="1" />
              <line x1="120" y1="158" x2="144" y2="124" stroke="#b45309" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="144,124 148,116 154,122 146,128" fill="#22d3ee" stroke="#ffffff" strokeWidth="0.8" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#38bdf8" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. RANK 1 BOY MODEL (Anime Scholar) 🧑‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeBoyModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="anime-boy-model">
      <g transform={getPoseTransform(pose)}>
        <rect x="74" y="105" width="52" height="45" rx="10" fill="#1e3a8a" />
        <polygon points="94,105 100,122 106,105" fill="#ffffff" />
        <polygon points="98,114 102,114 100,132" fill="#b91c1c" />
        <rect x="94" y="88" width="12" height="16" fill="#fed7aa" />
        <polygon points="82,62 100,94 118,62" fill="#ffedd5" />
        <circle cx="100" cy="65" r="22" fill="#ffedd5" />
        <path d="M 76 65 Q 85 36 100 36 Q 115 36 124 65 Q 115 52 100 54 Q 85 52 76 65 Z" fill="#1e293b" />
        <polygon points="86,48 94,66 98,52" fill="#0f172a" />
        <polygon points="96,52 102,68 108,50" fill="#0f172a" />

        {!isSleep && (
          <g stroke={tier === 3 ? "#eab308" : "#64748b"} strokeWidth="1.6" fill="none">
            <rect x="84" y="62" width="13" height="10" rx="2" />
            <rect x="103" y="62" width="13" height="10" rx="2" />
            <line x1="97" y1="67" x2="103" y2="67" />
          </g>
        )}

        {isSleep ? (
          <>
            <line x1="86" y1="67" x2="94" y2="67" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <line x1="105" y1="67" x2="113" y2="67" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 86 67 Q 90 62 94 67" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 105 67 Q 109 62 113 67" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 96 78 Q 100 81 104 78" stroke="#b45309" strokeWidth="1.6" fill="none" />
          </>
        ) : (
          <>
            <circle cx="90.5" cy="67" r={tier === 2 ? 2.5 : 3.1} fill={tier === 3 ? "#eab308" : "#1e3a8a"} />
            {tier < 3 && <circle cx="89.5" cy="66" r="1" fill="#ffffff" />}
            <circle cx="109.5" cy="67" r={tier === 2 ? 2.5 : 3.1} fill={tier === 3 ? "#eab308" : "#1e3a8a"} />
            {tier < 3 && <circle cx="108.5" cy="66" r="1" fill="#ffffff" />}
            {tier === 3 ? (
              <path d="M 95 77 Q 100 82 105 77" stroke="#b45309" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="96" y1="78" x2="104" y2="77" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
            ) : null}
            <TierStudyFaceAccents tier={tier} eyeY={67} leftX={90.5} rightX={109.5} browColor="#0f172a" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siWoodDesk)" stroke={tier === 3 ? "#eab308" : "#78350f"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="75" y="145" width="46" height="24" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="80" y1="150" x2="112" y2="150" stroke="#3b82f6" strokeWidth="1.5" />
              <line x1="80" y1="156" x2="108" y2="156" stroke="#1e293b" strokeWidth="1.5" />
            </>
          )}
          {tier < 2 && <DeskLamp pose={pose} />}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#d97706" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. CHIC ACADEMY GIRL MODEL 👩‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeGirlModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="anime-girl-model">
      <g transform={getPoseTransform(pose)}>
        <rect x="74" y="105" width="52" height="45" rx="10" fill="#fef08a" opacity="0.92" />
        <polygon points="95,105 100,120 105,105" fill="#fbcfe8" />
        <path d="M 115 50 Q 140 45 138 75 Q 128 72 120 60 Z" fill="#78350f" />
        <circle cx="120" cy="52" r="4" fill="#ec4899" />
        <circle cx="100" cy="68" r="22" fill="#ffedd5" />
        <path d="M 80 62 Q 100 40 120 62 Q 110 52 100 54 Q 90 52 80 62 Z" fill="#78350f" />
        <path d="M 84 55 Q 92 68 96 58" fill="#78350f" />
        <path d="M 104 58 Q 108 68 116 55" fill="#78350f" />

        {isSleep ? (
          <>
            <path d="M 88 70 Q 92 74 96 70" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 104 70 Q 108 74 112 70" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 88 68 Q 92 63 96 68" stroke="#be185d" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 104 68 Q 108 63 112 68" stroke="#be185d" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 97 77 Q 100 80 103 77" stroke="#be185d" strokeWidth="1.6" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="92" cy="68" rx="4" ry={tier === 2 ? 3.8 : 5.2} fill={tier === 3 ? "#f59e0b" : "#be185d"} />
            {tier < 3 && <circle cx="91" cy="66" r="1.6" fill="#ffffff" />}
            <ellipse cx="108" cy="68" rx="4" ry={tier === 2 ? 3.8 : 5.2} fill={tier === 3 ? "#f59e0b" : "#be185d"} />
            {tier < 3 && <circle cx="107" cy="66" r="1.6" fill="#ffffff" />}
            {tier === 3 ? (
              <path d="M 96 78 Q 100 82 104 78" stroke="#be185d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="97" y1="79" x2="103" y2="78.5" stroke="#be185d" strokeWidth="1.6" strokeLinecap="round" />
            ) : null}
            <TierStudyFaceAccents tier={tier} eyeY={68} leftX={92} rightX={108} browColor="#78350f" />
          </>
        )}
        <circle cx="85" cy="74" r="4.5" fill="#f472b6" opacity="0.65" />
        <circle cx="115" cy="74" r="4.5" fill="#f472b6" opacity="0.65" />
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#fbcfe8" stroke={tier === 3 ? "#eab308" : "#f472b6"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="75" y="145" width="46" height="23" rx="3" fill="#ffffff" stroke="#f9a8d4" strokeWidth="1" />
              <line x1="80" y1="150" x2="112" y2="150" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" />
              <line x1="80" y1="156" x2="108" y2="156" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" />
              <rect x="132" y="128" width="11" height="17" rx="3" fill="#86efac" />
              <line x1="138" y1="128" x2="140" y2="119" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#ec4899" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. EXCALIBUR KNIGHT MODEL ⚔️ (Chibi Winged Paladin — Zero Robot Look!)
// ─────────────────────────────────────────────────────────────────────────────
function ExcaliburKnightModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  // Sword lifts progressively from buried (sleep/0m) -> gleaming upright (Tier 2/3)
  const swordOffsetY = isSleep ? 18 : tier >= 2 ? -12 : 4;

  return (
    <g id="excalibur-knight-model">
      <g transform={getPoseTransform(pose)}>
        {/* Royal Blue Paladin Mantle & Silver-Gold Breastplate */}
        <path d="M 60 116 L 100 98 L 140 116 L 144 146 L 56 146 Z" fill="#1e40af" />
        <ellipse cx="100" cy="124" rx="30" ry="22" fill="#e2e8f0" stroke="#eab308" strokeWidth="1.8" />
        <polygon points="100,108 104,118 100,128 96,118" fill="#eab308" />
        <circle cx="72" cy="112" r="9.5" fill="#cbd5e1" stroke="#eab308" strokeWidth="1.5" />
        <circle cx="128" cy="112" r="9.5" fill="#cbd5e1" stroke="#eab308" strokeWidth="1.5" />

        {/* Silver Winged Paladin Helm framing a real Chibi Hero Face */}
        {/* Golden Side Helm Wings */}
        <polygon points="74,60 58,44 66,64" fill="#fde047" stroke="#b45309" strokeWidth="1" />
        <polygon points="126,60 142,44 134,64" fill="#fde047" stroke="#b45309" strokeWidth="1" />
        {/* Red Helm Plume Crest */}
        <path d="M 94 40 Q 100 20 118 32 Q 108 42 100 44 Z" fill="#ef4444" />
        {/* Round Chibi Face + Golden Bangs */}
        <circle cx="100" cy="70" r="24" fill="#ffedd5" />
        {/* Helm Dome & Cheek Guards (curved open face, NOT a dark box visor!) */}
        <path d="M 72 68 Q 74 38 100 38 Q 126 38 128 68 Q 116 54 100 54 Q 84 54 72 68 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <path d="M 74 66 L 78 88 Q 84 88 84 74 Z" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
        <path d="M 126 66 L 122 88 Q 116 88 116 74 Z" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
        {/* Blonde hero bangs peeking under helm brim */}
        <polygon points="84,54 92,66 98,55" fill="#facc15" />
        <polygon points="102,55 108,66 116,54" fill="#facc15" />
        {/* Golden nose-guard jewel */}
        <polygon points="100,48 103,56 100,62 97,56" fill="#eab308" />

        {isSleep ? (
          <>
            <path d="M 86 72 Q 90 76 94 72" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 106 72 Q 110 76 114 72" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 86 71 Q 90 66 94 71" stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 106 71 Q 110 66 114 71" stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 96 81 Q 100 85 104 81" stroke="#b45309" strokeWidth="1.6" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="90" cy="72" rx="3.8" ry={tier === 2 ? 3.2 : 4.2} fill={tier === 3 ? "#f59e0b" : "#2563eb"} />
            {tier < 3 && <circle cx="89" cy="70.8" r="1.3" fill="#ffffff" />}
            <ellipse cx="110" cy="72" rx="3.8" ry={tier === 2 ? 3.2 : 4.2} fill={tier === 3 ? "#f59e0b" : "#2563eb"} />
            {tier < 3 && <circle cx="109" cy="70.8" r="1.3" fill="#ffffff" />}
            {tier === 3 ? (
              <path d="M 95 81 Q 100 86 105 81" stroke="#92400e" strokeWidth="1.9" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="96" y1="82" x2="104" y2="81" stroke="#92400e" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <path d="M 97 82 Q 100 83.5 103 82" stroke="#92400e" strokeWidth="1.5" fill="none" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={90} rightX={110} browColor="#1e3a8a" />
          </>
        )}
        <circle cx="84" cy="78" r="3" fill="#fda4af" opacity="0.55" />
        <circle cx="116" cy="78" r="3" fill="#fda4af" opacity="0.55" />
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siStoneDesk)" stroke={tier === 3 ? "#facc15" : "#94a3b8"} strokeWidth="2" />
          {/* The Sacred Sword Excalibur on Right Altar Side */}
          <g transform={`translate(0, ${swordOffsetY})`}>
            <polygon
              points="132,140 138,140 137,104 135,96 133,104"
              fill={tier >= 2 ? "#fef08a" : "#e2e8f0"}
              stroke={tier >= 2 ? "#eab308" : "#64748b"}
              strokeWidth="1"
            />
            <rect x="127" y="108" width="16" height="4" rx="1.5" fill="#eab308" />
            <rect x="133" y="100" width="4" height="8" fill="#1e3a8a" />
          </g>
          {pose === "studying" && (
            <rect x="74" y="145" width="44" height="22" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          )}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#eab308" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. CRIMSON WARRIOR MODEL 🛡️ (Fierce Chibi Warlord — Zero Robot Look!)
// ─────────────────────────────────────────────────────────────────────────────
function CrimsonWarriorModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="crimson-warrior-model">
      <g transform={getPoseTransform(pose)}>
        {/* Flowing Crimson Cape & Battle Cuirass */}
        <path d="M 60 114 L 100 100 L 140 114 L 146 146 L 54 146 Z" fill="#991b1b" />
        <ellipse cx="100" cy="124" rx="30" ry="22" fill="#450a0a" stroke="#ef4444" strokeWidth="1.8" />
        <polygon points="94,108 100,122 106,108" fill="#facc15" />

        {/* Golden Twin Samurai/Spartan Horns & Crimson Plume */}
        <path d="M 78 52 Q 64 32 72 22 Q 78 36 86 48 Z" fill="#facc15" stroke="#b45309" strokeWidth="1" />
        <path d="M 122 52 Q 136 32 128 22 Q 122 36 114 48 Z" fill="#facc15" stroke="#b45309" strokeWidth="1" />
        <path d="M 90 42 Q 100 22 110 42 Z" fill="#ef4444" />

        {/* Warm Warrior Face inside Crimson-Bronze Open Battle Helm */}
        <circle cx="100" cy="71" r="24" fill="#ffedd5" />
        <path d="M 73 68 Q 75 40 100 40 Q 125 40 127 68 Q 116 55 100 55 Q 84 55 73 68 Z" fill="#7f1d1d" stroke="#facc15" strokeWidth="1.5" />
        <path d="M 75 68 L 79 88 Q 84 86 84 74 Z" fill="#52525b" />
        <path d="M 125 68 L 121 88 Q 116 86 116 74 Z" fill="#52525b" />
        {/* Cool little warrior cheek scar */}
        <line x1="112" y1="77" x2="117" y2="81" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />

        {isSleep ? (
          <>
            <path d="M 86 72 Q 90 76 94 72" stroke="#18181b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 106 72 Q 110 76 114 72" stroke="#18181b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 86 71 Q 90 65 94 71" stroke="#991b1b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M 106 71 Q 110 65 114 71" stroke="#991b1b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M 96 81 Q 100 85 104 81" stroke="#991b1b" strokeWidth="1.7" fill="none" />
          </>
        ) : (
          <>
            <ellipse cx="90" cy="71" rx="3.8" ry={tier === 2 ? 3 : 4.2} fill={tier === 3 ? "#f59e0b" : "#dc2626"} />
            {tier < 3 && <circle cx="89" cy="69.8" r="1.3" fill="#ffffff" />}
            <ellipse cx="110" cy="71" rx="3.8" ry={tier === 2 ? 3 : 4.2} fill={tier === 3 ? "#f59e0b" : "#dc2626"} />
            {tier < 3 && <circle cx="109" cy="69.8" r="1.3" fill="#ffffff" />}
            {tier === 3 ? (
              <path d="M 95 81 Q 100 87 105 81" stroke="#7f1d1d" strokeWidth="2" fill="none" strokeLinecap="round" />
            ) : tier === 2 ? (
              <line x1="95" y1="82" x2="105" y2="80" stroke="#7f1d1d" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <line x1="97" y1="82" x2="103" y2="82" stroke="#7f1d1d" strokeWidth="1.6" strokeLinecap="round" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={71} leftX={90} rightX={110} browColor="#450a0a" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="#450a0a" stroke={tier === 3 ? "#facc15" : "#ef4444"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="75" y="145" width="46" height="22" rx="2" fill="#fef3c7" stroke="#b91c1c" strokeWidth="1" />
              <line x1="138" y1="158" x2="148" y2="112" stroke="#78350f" strokeWidth="3.5" />
              <polygon points="148,112 152,96 154,114" fill="#fde047" stroke="#ef4444" strokeWidth="1" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffedd5" stroke="#facc15" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. CYBER MECHA BOT MODEL 🤖
// ─────────────────────────────────────────────────────────────────────────────
function CyberBotModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="cyber-bot-model">
      <g transform={getPoseTransform(pose)}>
        <rect x="76" y="105" width="48" height="42" rx="8" fill="#334155" stroke="#06b6d4" strokeWidth="2" />
        <circle cx="100" cy="125" r="8" fill={tier === 3 ? "#eab308" : "#0891b2"} />
        <polygon points="100,120 104,128 96,128" fill="#22d3ee" />
        <line x1="100" y1="42" x2="100" y2="52" stroke="#06b6d4" strokeWidth="3" />
        <circle cx="100" cy="40" r="4.5" fill={isSleep ? "#64748b" : tier === 3 ? "#facc15" : "#22d3ee"} />
        <rect x="74" y="52" width="52" height="38" rx="8" fill="#1e293b" stroke="#06b6d4" strokeWidth="2" />
        <rect x="79" y="58" width="42" height="24" rx="4" fill="#0f172a" />

        {isSleep ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#64748b">(-_-)z</text>
        ) : isBreak ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#22d3ee">(^_^)☕</text>
        ) : tier === 3 ? (
          <>
            <polygon points="90,64 94,68 90,72 86,68" fill="#facc15" />
            <polygon points="110,64 114,68 110,72 106,68" fill="#facc15" />
            <path d="M 92 75 Q 100 81 108 75" stroke="#facc15" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : tier === 2 ? (
          <>
            <text x="84" y="73" fontSize="10.5" fontFamily="monospace" fontWeight="bold" fill="#fb923c">&gt;_&lt;</text>
          </>
        ) : (
          <>
            <rect x="85" y="65" width="10" height="5" rx="1" fill="#22d3ee" />
            <rect x="105" y="65" width="10" height="5" rx="1" fill="#22d3ee" />
            <line x1="90" y1="76" x2="110" y2="76" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3,2" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siCyberDesk)" stroke={tier === 3 ? "#eab308" : "#06b6d4"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="78" y="146" width="44" height="14" rx="2" fill="#0f172a" stroke="#22d3ee" strokeWidth="1" />
              <line x1="82" y1="151" x2="118" y2="151" stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4,2" />
              <line x1="82" y1="156" x2="118" y2="156" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4,2" />
            </>
          )}
          <StillPaws pose={pose} fill="#334155" stroke="#22d3ee" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. MIDNIGHT OWL MODEL 🦉
// ─────────────────────────────────────────────────────────────────────────────
function MidnightOwlModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="midnight-owl-model">
      <g transform={getPoseTransform(pose)}>
        <ellipse cx="100" cy="125" rx="38" ry="32" fill="#581c87" />
        <polygon points="100,118 95,135 105,135" fill="#facc15" />
        <polygon points="72,50 82,32 94,54" fill="#3b0764" />
        <polygon points="128,50 118,32 106,54" fill="#3b0764" />
        <circle cx="100" cy="72" r="30" fill="#6b21a8" />
        <circle cx="86" cy="72" r="11" fill="#fef08a" />
        <circle cx="114" cy="72" r="11" fill="#fef08a" />

        {isSleep ? (
          <>
            <path d="M 80 73 Q 86 78 92 73" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 108 73 Q 114 78 120 73" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 80 71 Q 86 65 92 71" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 108 71 Q 114 65 120 71" stroke="#1e1b4b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="86" cy="72" r={tier === 2 ? 4.5 : 6} fill={tier === 3 ? "#f59e0b" : "#1e1b4b"} />
            {tier < 3 && <circle cx="84" cy="70" r="2" fill="#ffffff" />}
            <circle cx="114" cy="72" r={tier === 2 ? 4.5 : 6} fill={tier === 3 ? "#f59e0b" : "#1e1b4b"} />
            {tier < 3 && <circle cx="112" cy="70" r="2" fill="#ffffff" />}
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={86} rightX={114} browColor="#fef08a" />
          </>
        )}

        {!isSleep && (
          <>
            <circle cx="86" cy="72" r="13" stroke="#facc15" strokeWidth="2" fill="none" />
            <line x1="86" y1="85" x2="80" y2="110" stroke="#facc15" strokeWidth="1.5" />
          </>
        )}
        <polygon points="97,78 103,78 100,86" fill="#f59e0b" />
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siMagicDesk)" stroke={tier === 3 ? "#eab308" : "#a855f7"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="75" y="145" width="46" height="22" rx="3" fill="#faf5ff" stroke="#9333ea" strokeWidth="1" />
              <line x1="98" y1="145" x2="98" y2="167" stroke="#a855f7" strokeWidth="1" />
              <circle cx="136" cy="140" r="7" fill="#c084fc" opacity="0.9" />
              <circle cx="134" cy="138" r="2" fill="#ffffff" />
            </>
          )}
          <StillPaws pose={pose} fill="#6b21a8" stroke="#facc15" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. OBSIDIAN REAPER MODEL 💀 (Hooded Reaper & Soul Scythe)
// ─────────────────────────────────────────────────────────────────────────────
function ObsidianReaperModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="obsidian-reaper-model">
      <g transform={getPoseTransform(pose)}>
        <path d="M 62 146 L 74 96 L 126 96 L 138 146 Z" fill="#0f172a" stroke="#6366f1" strokeWidth="1.5" />
        <path d="M 68 86 Q 100 32 132 86 Q 116 98 100 98 Q 84 98 68 86 Z" fill="#020617" stroke="#6366f1" strokeWidth="2" />

        {isSleep ? (
          <>
            <line x1="84" y1="74" x2="92" y2="74" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            <line x1="108" y1="74" x2="116" y2="74" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 84 73 Q 88 67 92 73" stroke="#38bdf8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M 108 73 Q 112 67 116 73" stroke="#38bdf8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            {tier === 3 ? (
              <>
                <polygon points="81,69 96,74 83,79" fill="#facc15" />
                <polygon points="119,69 104,74 117,79" fill="#facc15" />
              </>
            ) : tier === 2 ? (
              <>
                <polygon points="82,70 94,74 84,78" fill="#22d3ee" />
                <polygon points="118,70 106,74 116,78" fill="#22d3ee" />
              </>
            ) : (
              <>
                <circle cx="88" cy="74" r="3.8" fill="#38bdf8" />
                <circle cx="112" cy="74" r="3.8" fill="#38bdf8" />
              </>
            )}
            <TierStudyFaceAccents tier={tier} eyeY={74} leftX={88} rightX={112} browColor="#38bdf8" />
          </>
        )}
      </g>

      {size === "desk" && (
        <>
          <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#siStoneDesk)" stroke={tier === 3 ? "#facc15" : "#6366f1"} strokeWidth="2" />
          {pose === "studying" && (
            <>
              <rect x="74" y="145" width="44" height="22" rx="2" fill="#e0e7ff" stroke="#6366f1" strokeWidth="1" />
              <line x1="138" y1="158" x2="146" y2="108" stroke="#6366f1" strokeWidth="3.5" />
              <path d="M 146 108 Q 124 102 118 120 Q 130 112 146 116 Z" fill="#38bdf8" stroke="#a855f7" strokeWidth="1" />
            </>
          )}
          <StillPaws pose={pose} fill="#1e293b" stroke="#38bdf8" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. GHOST BUDDY MODEL (VIP PRO) 👻
// ─────────────────────────────────────────────────────────────────────────────
function GhostBuddyModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="ghost-buddy-model">
      <g transform={getPoseTransform(pose)}>
        <path
          d="M 75 75 Q 75 42 100 42 Q 125 42 125 75 L 125 125 Q 118 118 112 125 Q 106 130 100 125 Q 94 118 88 125 Q 81 130 75 125 Z"
          fill="#ffffff"
          opacity="0.94"
          stroke={tier === 3 ? "#eab308" : "#cbd5e1"}
          strokeWidth="1.5"
        />

        {!isSleep && (
          <g stroke="#334155" strokeWidth="1.8" fill="none">
            <circle cx="88" cy="72" r="7" />
            <circle cx="112" cy="72" r="7" />
            <line x1="95" y1="72" x2="105" y2="72" />
          </g>
        )}

        {isSleep ? (
          <>
            <path d="M 84 73 Q 88 77 92 73" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 108 73 Q 112 77 116 73" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 84 71 Q 88 66 92 71" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 108 71 Q 112 66 116 71" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="88" cy="72" rx="3" ry={tier === 2 ? 2.5 : 3.5} fill={tier === 3 ? "#eab308" : "#0f172a"} />
            <ellipse cx="112" cy="72" rx="3" ry={tier === 2 ? 2.5 : 3.5} fill={tier === 3 ? "#eab308" : "#0f172a"} />
            {tier === 3 && (
              <path d="M 96 81 Q 100 85 104 81" stroke="#f43f5e" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            )}
            <TierStudyFaceAccents tier={tier} eyeY={72} leftX={88} rightX={112} browColor="#334155" />
          </>
        )}
        <circle cx="79" cy="78" r="4" fill="#f43f5e" opacity="0.5" />
        <circle cx="121" cy="78" r="4" fill="#f43f5e" opacity="0.5" />
      </g>

      {size === "desk" && (
        <>
          <path
            d="M 30 152 Q 50 140 80 148 Q 110 138 140 146 Q 165 142 170 154 Q 170 170 140 174 Q 90 178 30 170 Z"
            fill="#f1f5f9"
            stroke={tier === 3 ? "#eab308" : "#cbd5e1"}
            strokeWidth="2"
          />
          {pose === "studying" && (
            <>
              <rect x="76" y="146" width="44" height="20" rx="3" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
              <path d="M 134 134 Q 139 124 134 119 Q 129 124 134 134 Z" fill="#ec4899" />
            </>
          )}
          <StillPaws pose={pose} fill="#ffffff" stroke="#94a3b8" />
        </>
      )}
    </g>
  );
}
