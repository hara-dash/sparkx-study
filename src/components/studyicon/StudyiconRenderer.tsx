import React from "react";
import {
  type StudyiconModelId,
  type StudyiconPose,
  type StudyiconTier,
} from "./StudyiconModels";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string | undefined;
  pose?: StudyiconPose | undefined;
  /** Total study seconds today — automatically evolves studying animation across <2h, 2h+, 5h+ tiers */
  todaySeconds?: number | undefined;
  /** Optional explicit tier override for previews & owner testing */
  forceTier?: StudyiconTier | undefined;
  size?: "desk" | "avatar" | "mini" | undefined;
  className?: string | undefined;
}

const SVG_ANIMATIONS = `
  @keyframes si-breathe {
    0%, 100% { transform: translate(0px, 23px) rotate(4deg) scaleY(1); }
    50% { transform: translate(0px, 26px) rotate(6deg) scaleY(0.96); }
  }
  @keyframes si-sway {
    0%, 100% { transform: rotate(-3deg) translateY(0px); }
    50% { transform: rotate(3deg) translateY(-2px); }
  }
  @keyframes si-bob-t1 {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-2.5px); }
  }
  @keyframes si-bob-t2 {
    0%, 100% { transform: translateY(0px) rotate(-1deg); }
    50% { transform: translateY(-3.5px) rotate(1deg); }
  }
  @keyframes si-bob-t3 {
    0%, 100% { transform: translateY(0px) scale(1); }
    50% { transform: translateY(-4.5px) scale(1.02); }
  }
  @keyframes si-hand-l {
    0%, 100% { transform: translate(0px, 0px); }
    50% { transform: translate(2px, -5px); }
  }
  @keyframes si-hand-r {
    0%, 100% { transform: translate(0px, -5px); }
    50% { transform: translate(-2px, 0px); }
  }
  @keyframes si-zzz-float {
    0% { transform: translate(0px, 6px) scale(0.75); opacity: 0; }
    30% { opacity: 0.95; }
    80% { opacity: 0.85; }
    100% { transform: translate(8px, -22px) scale(1.15); opacity: 0; }
  }
  @keyframes si-steam-rise {
    0% { transform: translateY(4px) scaleY(0.8); opacity: 0; }
    35% { opacity: 0.75; }
    100% { transform: translateY(-14px) scaleY(1.15); opacity: 0; }
  }
  @keyframes si-note-bob {
    0%, 100% { transform: translateY(0px) rotate(-8deg); opacity: 0.85; }
    50% { transform: translateY(-8px) rotate(8deg); opacity: 1; }
  }
  @keyframes si-flame-dance {
    0%, 100% { transform: scaleY(1) scaleX(1) translateY(0px); opacity: 0.9; }
    33% { transform: scaleY(1.14) scaleX(0.92) translateY(-2px); opacity: 1; }
    66% { transform: scaleY(0.93) scaleX(1.06) translateY(1px); opacity: 0.85; }
  }
  @keyframes si-aura-pulse {
    0%, 100% { transform: scale(0.95); opacity: 0.45; }
    50% { transform: scale(1.08); opacity: 0.85; }
  }
  @keyframes si-crown-bob {
    0%, 100% { transform: translateY(0px) rotate(-3deg); }
    50% { transform: translateY(-5px) rotate(3deg); }
  }
  @keyframes si-spark-twinkle {
    0%, 100% { transform: scale(0.7) rotate(0deg); opacity: 0.4; }
    50% { transform: scale(1.25) rotate(25deg); opacity: 1; }
  }
  @keyframes si-ghost-hover {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-6px); }
  }

  .si-anim-sleep { transform-origin: 100px 120px; animation: si-breathe 3.2s ease-in-out infinite; }
  .si-anim-break { transform-origin: 100px 140px; animation: si-sway 2.6s ease-in-out infinite; }
  .si-anim-t1 { transform-origin: 100px 135px; animation: si-bob-t1 2s ease-in-out infinite; }
  .si-anim-t2 { transform-origin: 100px 135px; animation: si-bob-t2 1.05s ease-in-out infinite; }
  .si-anim-t3 { transform-origin: 100px 135px; animation: si-bob-t3 0.68s ease-in-out infinite; }

  .si-hand-l-1 { animation: si-hand-l 0.9s ease-in-out infinite; }
  .si-hand-r-1 { animation: si-hand-r 0.9s ease-in-out infinite; }
  .si-hand-l-2 { animation: si-hand-l 0.5s ease-in-out infinite; }
  .si-hand-r-2 { animation: si-hand-r 0.5s ease-in-out infinite; }
  .si-hand-l-3 { animation: si-hand-l 0.32s ease-in-out infinite; }
  .si-hand-r-3 { animation: si-hand-r 0.32s ease-in-out infinite; }

  .si-zzz-1 { animation: si-zzz-float 2.4s ease-out infinite; }
  .si-zzz-2 { animation: si-zzz-float 2.4s ease-out 0.8s infinite; }
  .si-zzz-3 { animation: si-zzz-float 2.4s ease-out 1.6s infinite; }

  .si-steam { animation: si-steam-rise 2s ease-out infinite; }
  .si-steam-delay { animation: si-steam-rise 2s ease-out 0.9s infinite; }
  .si-note-1 { animation: si-note-bob 2.2s ease-in-out infinite; }
  .si-note-2 { animation: si-note-bob 2.2s ease-in-out 1.1s infinite; }

  .si-flame { transform-origin: center bottom; animation: si-flame-dance 0.75s ease-in-out infinite; }
  .si-aura { transform-origin: 100px 100px; animation: si-aura-pulse 2s ease-in-out infinite; }
  .si-crown { transform-origin: 100px 26px; animation: si-crown-bob 1.8s ease-in-out infinite; }
  .si-spark-1 { transform-origin: center; animation: si-spark-twinkle 1.3s ease-in-out infinite; }
  .si-spark-2 { transform-origin: center; animation: si-spark-twinkle 1.3s ease-in-out 0.65s infinite; }
  .si-ghost-idle { animation: si-ghost-hover 2.4s ease-in-out infinite; }
`;

function computeEffectiveTier(pose: StudyiconPose, todaySeconds: number, forceTier?: StudyiconTier): StudyiconTier {
  if (pose !== "studying") return 0;
  if (forceTier && forceTier > 0) return forceTier;
  if (todaySeconds >= 5 * 3600) return 3;
  if (todaySeconds >= 2 * 3600) return 2;
  return 1;
}

function getPoseBodyClass(pose: StudyiconPose, tier: StudyiconTier): string {
  if (pose === "sleeping") return "si-anim-sleep";
  if (pose === "break") return "si-anim-break";
  if (tier === 3) return "si-anim-t3";
  if (tier === 2) return "si-anim-t2";
  return "si-anim-t1";
}

function getHandClasses(tier: StudyiconTier): { left: string; right: string } {
  if (tier === 3) return { left: "si-hand-l-3", right: "si-hand-r-3" };
  if (tier === 2) return { left: "si-hand-l-2", right: "si-hand-r-2" };
  return { left: "si-hand-l-1", right: "si-hand-r-1" };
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
      <style>{SVG_ANIMATIONS}</style>
      <defs>
        <radialGradient id="siLampGlow" cx="70%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#fef08a" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="siBreakGlow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#fed7aa" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#fbcfe8" stopOpacity="0.06" />
        </radialGradient>

        <radialGradient id="siFlowAura" cx="50%" cy="52%" r="55%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="siLegendAura" cx="50%" cy="50%" r="58%">
          <stop offset="0%" stopColor="#eab308" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#a855f7" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="siRoomBg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e1e2f" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#1e1e2f" stopOpacity="0.04" />
        </linearGradient>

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
      </defs>

      {/* ─── ROOM & SITUATION ATMOSPHERE ─── */}
      <SituationAtmosphere pose={pose} tier={tier} size={size} />

      {/* ─── MASCOT RENDERING ─── */}
      {renderModelContent(modelId, pose, tier, size)}

      {/* ─── DESK PROPS & HOURS EVOLUTION ─── */}
      {size === "desk" && <TierDeskProps pose={pose} tier={tier} />}

      {/* ─── FLOATING CROWN / FLAME / MUSIC NOTES / ZZZ (Visible across sizes!) ─── */}
      <FloatingSituationBadges pose={pose} tier={tier} modelId={modelId} size={size} />
    </svg>
  );
}

// ─── SITUATION ATMOSPHERE ────────────────────────────────────────────────────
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
    // Even in avatar/mini sizes, give Tier 2/3 a subtle glowing ring behind head!
    if (pose === "studying" && tier === 3) {
      return <circle cx="100" cy="86" r="56" fill="url(#siLegendAura)" className="si-aura" />;
    }
    if (pose === "studying" && tier === 2) {
      return <circle cx="100" cy="86" r="52" fill="url(#siFlowAura)" className="si-aura" />;
    }
    return null;
  }

  if (pose === "sleeping") {
    return (
      <g>
        <rect width="200" height="200" rx="20" fill="#0f172a" opacity="0.28" />
        {/* Crescent Sleepy Moon & Twinkling Stars */}
        <path
          d="M 164 26 A 11 11 0 1 0 176 38 A 9 9 0 1 1 164 26 Z"
          fill="#fde047"
          opacity="0.85"
        />
        <circle cx="34" cy="30" r="1.5" fill="#93c5fd" opacity="0.7" />
        <circle cx="144" cy="24" r="1.8" fill="#bfdbfe" opacity="0.8" />
        <circle cx="48" cy="48" r="1.2" fill="#93c5fd" opacity="0.6" />
      </g>
    );
  }

  if (pose === "break") {
    return (
      <g>
        <rect width="200" height="200" rx="20" fill="url(#siBreakGlow)" />
      </g>
    );
  }

  // Studying Tiers 1, 2, 3
  return (
    <g>
      <rect width="200" height="200" rx="20" fill="url(#siRoomBg)" />
      <circle cx="155" cy="48" r="75" fill="url(#siLampGlow)" />

      {tier === 2 && (
        <g className="si-aura">
          <circle cx="100" cy="95" r="74" fill="url(#siFlowAura)" />
          <circle
            cx="100"
            cy="95"
            r="64"
            fill="none"
            stroke="#f97316"
            strokeWidth="2"
            strokeDasharray="8 6"
            opacity="0.55"
          />
        </g>
      )}

      {tier === 3 && (
        <g className="si-aura">
          <circle cx="100" cy="94" r="82" fill="url(#siLegendAura)" />
          <circle
            cx="100"
            cy="94"
            r="72"
            fill="none"
            stroke="#eab308"
            strokeWidth="2.5"
            strokeDasharray="10 5"
            opacity="0.75"
          />
          <circle
            cx="100"
            cy="94"
            r="60"
            fill="none"
            stroke="#c084fc"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            opacity="0.65"
          />
        </g>
      )}
    </g>
  );
}

// ─── HOURS-STUDIED DESK PROPS (Books stack, Trophy, Flame) ───────────────────
function TierDeskProps({ pose, tier }: { pose: StudyiconPose; tier: StudyiconTier }) {
  if (pose !== "studying") {
    if (pose === "sleeping") {
      // Closed small book on far left when asleep
      return (
        <g>
          <rect x="30" y="138" width="24" height="6" rx="1.5" fill="#64748b" stroke="#334155" strokeWidth="1" />
          <rect x="32" y="139" width="20" height="2" fill="#e2e8f0" />
        </g>
      );
    }
    // Break: closed notebook with cute ribbon bookmark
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
      {/* Tier 1+: Single thick open/ready book on left */}
      {tier >= 1 && (
        <g>
          <rect x="28" y="136" width="26" height="8" rx="2" fill="#2563eb" stroke="#1e40af" strokeWidth="1" />
          <rect x="30" y="138" width="22" height="2" fill="#dbeafe" />
        </g>
      )}

      {/* Tier 2+ (2h+): Tall stack of 4 completed books on left */}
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

      {/* Tier 3 (5h+): Right-side tower + Golden Trophy 🏆 */}
      {tier >= 3 && (
        <g>
          <rect x="148" y="136" width="24" height="8" rx="2" fill="#7c3aed" stroke="#4c1d95" strokeWidth="1" />
          <rect x="149" y="128" width="22" height="8" rx="2" fill="#0891b2" stroke="#164e63" strokeWidth="1" />

          {/* Golden Trophy on right stack */}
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

// ─── FLOATING SITUATION EFFECTS (Zzz, Break Cup Notes, Flow Flame, Crown) ────
function FloatingSituationBadges({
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
        <text x="128" y="96" fontSize="15" fontWeight="900" fill="#60a5fa" className="si-zzz-1">
          Z
        </text>
        <text x="140" y="82" fontSize="12" fontWeight="900" fill="#93c5fd" className="si-zzz-2">
          z
        </text>
        <text x="150" y="68" fontSize="9" fontWeight="900" fill="#bfdbfe" className="si-zzz-3">
          z
        </text>
      </g>
    );
  }

  if (pose === "break") {
    return (
      <g>
        {/* Music Notes floating happily */}
        <text x="48" y="54" fontSize="15" fontWeight="bold" fill="#ec4899" className="si-note-1">
          ♪
        </text>
        <text x="142" y="48" fontSize="16" fontWeight="bold" fill="#f59e0b" className="si-note-2">
          ♫
        </text>

        {/* Held Cozy Steaming Break Drink in center-front (desk view) */}
        {size === "desk" && (
          <g transform="translate(88, 122)">
            {/* Steaming swirls rising */}
            <path
              d="M 8 -4 Q 5 -11 9 -16"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              className="si-steam"
            />
            <path
              d="M 16 -3 Q 19 -10 15 -15"
              stroke="#fef08a"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              className="si-steam-delay"
            />
            {/* Big Warm Cozy Mug held by character */}
            <rect x="2" y="0" width="20" height="19" rx="4" fill="#f97316" stroke="#c2410c" strokeWidth="1.5" />
            <path d="M 22 4 Q 28 9 22 14" stroke="#f97316" strokeWidth="2.5" fill="none" />
            <ellipse cx="12" cy="1" rx="9" ry="2.5" fill="#78350f" />
            {/* Cute heart on mug */}
            <circle cx="12" cy="10" r="3" fill="#ffedd5" />
          </g>
        )}
      </g>
    );
  }

  // Studying Tier 2 (2h+ Deep Flow 🔥)
  if (tier === 2) {
    return (
      <g>
        {/* Dancing Orange Focus Flame Badge */}
        <g transform="translate(132, 34)" className="si-flame">
          <path
            d="M 10 20 C 3 20 0 13 4 7 C 6 4 9 1 10 0 C 13 4 19 8 17 15 C 16 18 13 20 10 20 Z"
            fill="#f97316"
          />
          <path
            d="M 10 19 C 6 19 5 14 7 10 C 8 8 10 6 10 6 C 12 9 14 12 13 16 C 12 18 11 19 10 19 Z"
            fill="#fde047"
          />
        </g>
        {/* Rising sparks */}
        <polygon points="50,48 52,53 57,53 53,56 54,61 50,58 46,61 47,56 43,53 48,53" fill="#fb923c" className="si-spark-1" />
        <circle cx="152" cy="70" r="2.5" fill="#facc15" className="si-spark-2" />
      </g>
    );
  }

  // Studying Tier 3 (5h+ Legend 👑⚡)
  if (tier === 3) {
    // Slightly raise crown on tall bunny ears if needed, otherwise hover right at head top
    const crownY = modelId === "lofi_bunny" ? 16 : 22;
    return (
      <g>
        {/* Floating Golden Royal Crown */}
        <g transform={`translate(84, ${crownY})`} className="si-crown">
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

        {/* Golden Lightning Bolts */}
        <polygon
          points="46,42 39,54 45,54 42,65 53,51 47,51"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="1"
          className="si-spark-1"
        />
        <polygon
          points="154,42 147,54 153,54 150,65 161,51 155,51"
          fill="#c084fc"
          stroke="#7e22ce"
          strokeWidth="1"
          className="si-spark-2"
        />

        {/* Radiant Flame on top-right */}
        <g transform="translate(136, 72) scale(0.85)" className="si-flame">
          <path
            d="M 10 20 C 3 20 0 13 4 7 C 6 4 9 1 10 0 C 13 4 19 8 17 15 C 16 18 13 20 10 20 Z"
            fill="#ef4444"
          />
          <path
            d="M 10 19 C 6 19 5 14 7 10 C 8 8 10 6 10 6 C 12 9 14 12 13 16 C 12 18 11 19 10 19 Z"
            fill="#fef08a"
          />
        </g>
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
    case "anime_boy":
      return <AnimeBoyModel pose={pose} tier={tier} size={size} />;
    case "anime_girl":
      return <AnimeGirlModel pose={pose} tier={tier} size={size} />;
    case "cyber_bot":
      return <CyberBotModel pose={pose} tier={tier} size={size} />;
    case "midnight_owl":
      return <MidnightOwlModel pose={pose} tier={tier} size={size} />;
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

// ─── SHARED DESK LAMP ────────────────────────────────────────────────────────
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

// ─── SHARED ANIMATED PAWS / HANDS ────────────────────────────────────────────
function AnimatedPaws({
  pose,
  tier,
  fill,
  stroke,
  y = 146,
}: {
  pose: StudyiconPose;
  tier: StudyiconTier;
  fill: string;
  stroke: string;
  y?: number;
}) {
  if (pose === "sleeping") {
    // Folded pillow paws near center under chin
    return (
      <g>
        <ellipse cx="86" cy={y} rx="8" ry="6" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <ellipse cx="114" cy={y} rx="8" ry="6" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
    );
  }
  if (pose === "break") {
    // Hands raised hugging warm break mug
    return (
      <g className="si-anim-break">
        <circle cx="88" cy="133" r="5.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <circle cx="112" cy="133" r="5.5" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
    );
  }
  const hands = getHandClasses(tier);
  return (
    <g>
      <g className={hands.left}>
        <ellipse cx="80" cy={y} rx="6" ry="4.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
      <g className={hands.right}>
        <ellipse cx="120" cy={y} rx="6" ry="4.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. MOCHI CAT MODEL 🐱
// ─────────────────────────────────────────────────────────────────────────────
function MochiCatModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="mochi-cat-model">
      <rect x="70" y="70" width="60" height="75" rx="14" fill="#92400e" opacity="0.65" />

      <g className={bodyClass}>
        <ellipse cx="100" cy="124" rx="38" ry="32" fill="#fed7aa" />
        <path d="M 75 110 Q 90 120 78 135 Q 65 130 75 110 Z" fill="#ea580c" opacity="0.85" />

        {/* Ears */}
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
            <ellipse cx="89" cy="74" rx="4.5" ry="5.5" fill={tier === 3 ? "#b45309" : "#78350f"} />
            <circle cx="87.5" cy="72" r="1.8" fill="#ffffff" />
            <ellipse cx="111" cy="74" rx="4.5" ry="5.5" fill={tier === 3 ? "#b45309" : "#78350f"} />
            <circle cx="109.5" cy="72" r="1.8" fill="#ffffff" />
            <polygon points="98,81 102,81 100,84" fill="#f43f5e" />
            <path d="M 97 85 Q 100 87 103 85" stroke="#78350f" strokeWidth="1.8" fill="none" />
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
              {/* Fish Mug */}
              <rect x="132" y="132" width="12" height="14" rx="3" fill="#38bdf8" />
              <path d="M 136 127 Q 139 121 136 117" stroke="#94a3b8" strokeWidth="1.5" fill="none" className="si-steam" />
            </>
          )}

          {tier < 2 && <DeskLamp pose={pose} />}
          <AnimatedPaws pose={pose} tier={tier} fill="#ffedd5" stroke="#ea580c" />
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
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="lofi-bunny-model">
      <rect x="68" y="70" width="64" height="75" rx="16" fill="#c084fc" opacity="0.45" />

      <g className={bodyClass}>
        <ellipse cx="100" cy="124" rx="36" ry="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <path d="M 85 115 Q 100 120 115 115" stroke="#f1f5f9" strokeWidth="2" fill="none" />

        {/* Ears */}
        <ellipse cx="82" cy="40" rx="9" ry="26" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="82" cy="40" rx="5" ry="18" fill="#fbcfe8" />
        <ellipse cx="118" cy="40" rx="9" ry="26" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="118" cy="40" rx="5" ry="18" fill="#fbcfe8" />

        <circle cx="100" cy="74" r="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />

        {/* Headphones */}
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
            <ellipse cx="91" cy="74" rx="4" ry="5" fill="#1e293b" />
            <circle cx="90" cy="72" r="1.5" fill="#ffffff" />
            <ellipse cx="109" cy="74" rx="4" ry="5" fill="#1e293b" />
            <circle cx="108" cy="72" r="1.5" fill="#ffffff" />
            <polygon points="98,80 102,80 100,83" fill="#f472b6" />
            <path d="M 97 84 Q 100 86 103 84" stroke="#475569" strokeWidth="1.6" fill="none" />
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
              {/* Strawberry Milk */}
              <rect x="132" y="128" width="12" height="18" rx="2" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1" />
              <polygon points="132,128 138,123 144,128" fill="#f472b6" />
            </>
          )}

          <AnimatedPaws pose={pose} tier={tier} fill="#ffffff" stroke="#cbd5e1" />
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
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="shiba-scholar-model">
      <g className={bodyClass}>
        <ellipse cx="100" cy="125" rx="38" ry="32" fill="#d97706" />
        <polygon points="90,118 100,132 110,118" fill="#1e3a8a" />
        <polygon points="98,124 102,124 100,138" fill="#ef4444" />

        {/* Ears */}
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
            <circle cx="89" cy="74" r="4.5" fill="#1c1917" />
            <circle cx="87.5" cy="72.5" r="1.5" fill="#ffffff" />
            <circle cx="111" cy="74" r="4.5" fill="#1c1917" />
            <circle cx="109.5" cy="72.5" r="1.5" fill="#ffffff" />
            <ellipse cx="100" cy="80" rx="4" ry="3" fill="#1c1917" />
            <path d="M 97 84 Q 100 86 103 84" stroke="#451a03" strokeWidth="1.8" fill="none" />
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
          <AnimatedPaws pose={pose} tier={tier} fill="#fef3c7" stroke="#b45309" />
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
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="cozy-fox-model">
      <g className={bodyClass}>
        <ellipse cx="100" cy="125" rx="36" ry="30" fill="#c2410c" />
        <rect x="72" y="102" width="56" height="14" rx="6" fill="#059669" />
        <rect x="80" y="112" width="12" height="20" rx="3" fill="#047857" />

        {/* Ears */}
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
            <ellipse cx="88" cy="72" rx="4" ry="4.5" fill="#1c1917" />
            <circle cx="87" cy="71" r="1.5" fill="#ffffff" />
            <ellipse cx="112" cy="72" rx="4" ry="4.5" fill="#1c1917" />
            <circle cx="111" cy="71" r="1.5" fill="#ffffff" />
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

          <AnimatedPaws pose={pose} tier={tier} fill="#ffffff" stroke="#c2410c" />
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
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="zen-panda-model">
      <g className={bodyClass}>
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
            <circle cx="86" cy="72" r="3" fill="#ffffff" />
            <circle cx="114" cy="72" r="3" fill="#ffffff" />
          </>
        )}
        <ellipse cx="100" cy="82" rx="4.5" ry="3.5" fill="#1e293b" />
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

          <AnimatedPaws pose={pose} tier={tier} fill="#1e293b" stroke="#0f172a" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. RANK 1 BOY MODEL (Anime Scholar) 🧑‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeBoyModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="anime-boy-model">
      <g className={bodyClass}>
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
            <circle cx="90" cy="67" r="3" fill={tier === 3 ? "#eab308" : "#1e3a8a"} />
            <circle cx="89" cy="66" r="1" fill="#ffffff" />
            <circle cx="109" cy="67" r="3" fill={tier === 3 ? "#eab308" : "#1e3a8a"} />
            <circle cx="108" cy="66" r="1" fill="#ffffff" />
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
          <AnimatedPaws pose={pose} tier={tier} fill="#ffedd5" stroke="#d97706" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. CHIC ACADEMY GIRL MODEL 👩‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeGirlModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="anime-girl-model">
      <g className={bodyClass}>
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
            <ellipse cx="92" cy="68" rx="4" ry="5.5" fill="#be185d" />
            <circle cx="91" cy="66" r="1.6" fill="#ffffff" />
            <ellipse cx="108" cy="68" rx="4" ry="5.5" fill="#be185d" />
            <circle cx="107" cy="66" r="1.6" fill="#ffffff" />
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
              {/* Matcha Tumbler */}
              <rect x="132" y="128" width="11" height="17" rx="3" fill="#86efac" />
              <line x1="138" y1="128" x2="140" y2="119" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
          <AnimatedPaws pose={pose} tier={tier} fill="#ffedd5" stroke="#ec4899" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CYBER MECHA BOT MODEL 🤖
// ─────────────────────────────────────────────────────────────────────────────
function CyberBotModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="cyber-bot-model">
      <g className={bodyClass}>
        <rect x="76" y="105" width="48" height="42" rx="8" fill="#334155" stroke="#06b6d4" strokeWidth="2" />
        <circle cx="100" cy="125" r="8" fill={tier === 3 ? "#eab308" : "#0891b2"} />
        <polygon points="100,120 104,128 96,128" fill="#22d3ee" />

        <line x1="100" y1="42" x2="100" y2="52" stroke="#06b6d4" strokeWidth="3" />
        <circle cx="100" cy="40" r="4.5" fill={isSleep ? "#64748b" : tier === 3 ? "#facc15" : "#22d3ee"} />

        <rect x="74" y="52" width="52" height="38" rx="8" fill="#1e293b" stroke="#06b6d4" strokeWidth="2" />
        <rect x="79" y="58" width="42" height="24" rx="4" fill="#0f172a" />

        {isSleep ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#64748b">
            (-_-)z
          </text>
        ) : isBreak ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#22d3ee">
            (^_^)☕
          </text>
        ) : tier === 3 ? (
          <>
            <polygon points="90,64 94,68 90,72 86,68" fill="#facc15" />
            <polygon points="110,64 114,68 110,72 106,68" fill="#facc15" />
            <line x1="88" y1="77" x2="112" y2="77" stroke="#facc15" strokeWidth="2" />
          </>
        ) : (
          <>
            <rect x="84" y="65" width="12" height="4" fill={tier === 2 ? "#fb923c" : "#22d3ee"} />
            <rect x="104" y="65" width="12" height="4" fill={tier === 2 ? "#fb923c" : "#22d3ee"} />
            <line x1="88" y1="76" x2="112" y2="76" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3,2" />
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
          <AnimatedPaws pose={pose} tier={tier} fill="#334155" stroke="#22d3ee" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. MIDNIGHT OWL MODEL 🦉
// ─────────────────────────────────────────────────────────────────────────────
function MidnightOwlModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = getPoseBodyClass(pose, tier);

  return (
    <g id="midnight-owl-model">
      <g className={bodyClass}>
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
            <circle cx="86" cy="72" r="6" fill="#1e1b4b" />
            <circle cx="84" cy="70" r="2" fill="#ffffff" />
            <circle cx="114" cy="72" r="6" fill="#1e1b4b" />
            <circle cx="112" cy="70" r="2" fill="#ffffff" />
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
          <AnimatedPaws pose={pose} tier={tier} fill="#6b21a8" stroke="#facc15" />
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. GHOST BUDDY MODEL (VIP PRO) 👻
// ─────────────────────────────────────────────────────────────────────────────
function GhostBuddyModel({ pose, tier, size }: ModelProps) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";
  const bodyClass = pose === "studying" && tier === 1 ? "si-ghost-idle" : getPoseBodyClass(pose, tier);

  return (
    <g id="ghost-buddy-model">
      <g className={bodyClass}>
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
            <ellipse cx="88" cy="72" rx="3" ry="3.5" fill="#0f172a" />
            <ellipse cx="112" cy="72" rx="3" ry="3.5" fill="#0f172a" />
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
              <path d="M 134 134 Q 139 124 134 119 Q 129 124 134 134 Z" fill="#ec4899" className="si-flame" />
            </>
          )}
          <AnimatedPaws pose={pose} tier={tier} fill="#ffffff" stroke="#94a3b8" />
        </>
      )}
    </g>
  );
}
