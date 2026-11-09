import React from "react";
import { type StudyiconModelId, type StudyiconPose } from "./StudyiconModels";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string;
  pose?: StudyiconPose;
  size?: "desk" | "avatar" | "mini";
  className?: string;
}

export function StudyiconRenderer({
  modelId = "mochi_cat",
  pose = "studying",
  size = "desk",
  className = "",
}: StudyiconRendererProps) {
  // Determine viewBox based on display size
  const viewBox =
    size === "mini"
      ? "60 45 80 80"
      : size === "avatar"
      ? "45 35 110 110"
      : "0 0 200 200";

  return (
    <svg
      viewBox={viewBox}
      className={`select-none transition-transform duration-300 ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Lamp Cone Glow */}
        <radialGradient id="lampGlow" cx="70%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#fef08a" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </radialGradient>

        {/* Ambient Room Gradient */}
        <linearGradient id="roomBg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e1e2f" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#1e1e2f" stopOpacity="0.04" />
        </linearGradient>

        {/* Wood Texture */}
        <linearGradient id="woodDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="40%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        {/* Lavender Desk */}
        <linearGradient id="lavenderDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d8b4fe" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>

        {/* Cyber Desk */}
        <linearGradient id="cyberDesk" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#083344" />
          <stop offset="50%" stopColor="#0e7490" />
          <stop offset="100%" stopColor="#083344" />
        </linearGradient>

        {/* Obsidian Desk */}
        <linearGradient id="magicDesk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>
      </defs>

      {/* ─── BASE ROOM BACKGROUND (Desk size only) ─── */}
      {size === "desk" && (
        <>
          <rect width="200" height="200" rx="20" fill="url(#roomBg)" />
          {/* Ambient Wall Light */}
          <circle cx="160" cy="50" r="70" fill="url(#lampGlow)" />
        </>
      )}

      {/* ─── MODEL DISPATCHER ─── */}
      {renderModelContent(modelId, pose, size)}
    </svg>
  );
}

function renderModelContent(
  modelId: string,
  pose: StudyiconPose,
  size: "desk" | "avatar" | "mini"
) {
  switch (modelId) {
    case "lofi_bunny":
      return <LofiBunnyModel pose={pose} size={size} />;
    case "shiba_scholar":
      return <ShibaScholarModel pose={pose} size={size} />;
    case "cozy_fox":
      return <CozyFoxModel pose={pose} size={size} />;
    case "zen_panda":
      return <ZenPandaModel pose={pose} size={size} />;
    case "anime_boy":
      return <AnimeBoyModel pose={pose} size={size} />;
    case "anime_girl":
      return <AnimeGirlModel pose={pose} size={size} />;
    case "cyber_bot":
      return <CyberBotModel pose={pose} size={size} />;
    case "midnight_owl":
      return <MidnightOwlModel pose={pose} size={size} />;
    case "ghost_buddy":
      return <GhostBuddyModel pose={pose} size={size} />;
    case "mochi_cat":
    default:
      return <MochiCatModel pose={pose} size={size} />;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. MOCHI CAT MODEL 🐱
// ─────────────────────────────────────────────────────────────────────────────
function MochiCatModel({ pose }: { pose: StudyiconPose; size: string }) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="mochi-cat-model">
      {/* Wooden Chair back */}
      <rect x="70" y="70" width="60" height="75" rx="14" fill="#92400e" opacity="0.7" />

      {/* Chubby Cat Body */}
      <ellipse cx="100" cy={isSleep ? "130" : "125"} rx="38" ry="32" fill="#fed7aa" />
      {/* Orange calico shoulder patch */}
      <path d="M 75 110 Q 90 120 78 135 Q 65 130 75 110 Z" fill="#ea580c" opacity="0.85" />

      {/* Character Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Cat Ears */}
        <polygon points="72,62 82,32 96,58" fill="#ea580c" />
        <polygon points="76,60 84,38 93,57" fill="#fbcfe8" />
        <polygon points="128,62 118,32 104,58" fill="#fed7aa" />
        <polygon points="124,60 116,38 107,57" fill="#fbcfe8" />

        {/* Round Head */}
        <ellipse cx="100" cy="74" rx="34" ry="28" fill="#ffedd5" />
        {/* Brown patch over left ear/eye */}
        <path d="M 68 65 Q 85 55 92 70 Q 75 88 68 65 Z" fill="#ea580c" opacity="0.9" />

        {/* Facial Details */}
        {isSleep ? (
          // Sleeping face: (u_u)
          <>
            <path d="M 86 78 Q 91 83 96 78" stroke="#78350f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 78 Q 109 83 114 78" stroke="#78350f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <polygon points="98,84 102,84 100,87" fill="#f43f5e" />
          </>
        ) : isBreak ? (
          // Relaxed happy face: (^.^)
          <>
            <path d="M 85 75 Q 90 70 95 75" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 70 115 75" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <polygon points="98,82 102,82 100,85" fill="#f43f5e" />
            <path d="M 97 86 Q 100 89 103 86" stroke="#78350f" strokeWidth="2" fill="none" />
          </>
        ) : (
          // Focused anime eyes: (*-*)
          <>
            <ellipse cx="89" cy="74" rx="4.5" ry="5.5" fill="#78350f" />
            <circle cx="87.5" cy="72" r="1.8" fill="#ffffff" />
            <ellipse cx="111" cy="74" rx="4.5" ry="5.5" fill="#78350f" />
            <circle cx="109.5" cy="72" r="1.8" fill="#ffffff" />
            <polygon points="98,81 102,81 100,84" fill="#f43f5e" />
            <path d="M 97 85 Q 100 87 103 85" stroke="#78350f" strokeWidth="1.8" fill="none" />
          </>
        )}

        {/* Blush & Whiskers */}
        <circle cx="78" cy="80" r="4.5" fill="#fda4af" opacity="0.6" />
        <circle cx="122" cy="80" r="4.5" fill="#fda4af" opacity="0.6" />
        <line x1="72" y1="78" x2="60" y2="76" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="72" y1="82" x2="61" y2="84" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="128" y1="78" x2="140" y2="76" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="128" y1="82" x2="139" y2="84" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />

        {/* Cute Wire Glasses */}
        {!isSleep && (
          <g stroke="#374151" strokeWidth="1.8" fill="none">
            <circle cx="89" cy="74" r="9" />
            <circle cx="111" cy="74" r="9" />
            <line x1="98" y1="74" x2="102" y2="74" />
          </g>
        )}
      </g>

      {/* ─── DESK IN FRONT OF BODY (Proper depth) ─── */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#woodDesk)" stroke="#78350f" strokeWidth="2" />
      <rect x="20" y="140" width="160" height="8" rx="4" fill="#fde68a" opacity="0.4" />

      {/* Desk Props & Paws */}
      {isSleep ? (
        // Sleeping: Head down, paws wrapped around
        <>
          <ellipse cx="84" cy="146" rx="8" ry="6" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.5" />
          <ellipse cx="116" cy="146" rx="8" ry="6" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.5" />
          {/* Animated Zzz */}
          <text x="135" y="115" fontSize="14" fontWeight="bold" fill="#3b82f6" opacity="0.85">Z</text>
          <text x="145" y="100" fontSize="11" fontWeight="bold" fill="#60a5fa" opacity="0.75">z</text>
          <text x="153" y="88" fontSize="8" fontWeight="bold" fill="#93c5fd" opacity="0.6">z</text>
        </>
      ) : (
        // Laptop & Typing Paws
        <>
          {/* Laptop Base & Screen */}
          <path d="M 82 142 L 118 142 L 122 154 L 78 154 Z" fill="#94a3b8" />
          <rect x="83" y="118" width="34" height="24" rx="2" fill="#334155" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="85" y="120" width="30" height="20" rx="1" fill="#38bdf8" opacity="0.9" />
          {/* Spark Logo on laptop screen */}
          <polygon points="100,125 102,129 106,129 103,132 104,136 100,133 96,136 97,132 94,129 98,129" fill="#ffffff" />

          {/* Typing Cat Paws */}
          <ellipse cx="85" cy="146" rx="6" ry="4.5" fill="#ffedd5" stroke="#d97706" strokeWidth="1.5" />
          <ellipse cx="115" cy="146" rx="6" ry="4.5" fill="#ffedd5" stroke="#d97706" strokeWidth="1.5" />
        </>
      )}

      {/* Desk Accessories */}
      {/* Fish Mug with steam */}
      <rect x="144" y="132" width="14" height="15" rx="3" fill="#38bdf8" />
      <path d="M 158 135 Q 163 139 158 143" stroke="#38bdf8" strokeWidth="2" fill="none" />
      <path d="M 148 126 Q 151 120 148 116" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />

      {/* Desk Lamp (Pixar Style) */}
      <path d="M 40 142 L 40 105 L 55 90" stroke="#475569" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 50 85 L 68 98 L 56 106 Z" fill="#eab308" />
      <ellipse cx="62" cy="102" rx="6" ry="3" fill="#fef08a" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. LO-FI BUNNY MODEL 🐰
// ─────────────────────────────────────────────────────────────────────────────
function LofiBunnyModel({ pose }: { pose: StudyiconPose; size: string }) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="lofi-bunny-model">
      {/* Soft Purple Cushion Chair */}
      <rect x="68" y="70" width="64" height="75" rx="16" fill="#c084fc" opacity="0.5" />

      {/* Chubby White Bunny Body */}
      <ellipse cx="100" cy={isSleep ? "130" : "124"} rx="36" ry="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
      <path d="M 85 115 Q 100 120 115 115" stroke="#f1f5f9" strokeWidth="2" fill="none" />

      {/* Bunny Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Tall Bunny Ears */}
        <ellipse cx="84" cy="40" rx="9" ry="28" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="84" cy="40" rx="5" ry="20" fill="#fbcfe8" />
        <ellipse cx="116" cy="40" rx="9" ry="28" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
        <ellipse cx="116" cy="40" rx="5" ry="20" fill="#fbcfe8" />

        {/* Head */}
        <circle cx="100" cy="74" r="30" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />

        {/* Purple DJ Studio Headphones */}
        <path d="M 68 74 Q 68 46 100 46 Q 132 46 132 74" stroke="#7e22ce" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <rect x="64" y="65" width="9" height="18" rx="4" fill="#a855f7" stroke="#6b21a8" strokeWidth="1.5" />
        <rect x="127" y="65" width="9" height="18" rx="4" fill="#a855f7" stroke="#6b21a8" strokeWidth="1.5" />

        {/* Facial Expression */}
        {isSleep ? (
          <>
            <path d="M 88 77 Q 92 81 96 77" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 77 Q 108 81 112 77" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <polygon points="98,82 102,82 100,85" fill="#f472b6" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 88 74 Q 92 69 96 74" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 74 Q 108 69 112 74" stroke="#475569" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <polygon points="98,80 102,80 100,83" fill="#f472b6" />
            <path d="M 97 84 Q 100 87 103 84" stroke="#475569" strokeWidth="1.8" fill="none" />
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

        {/* Blushing cheeks */}
        <circle cx="82" cy="80" r="4.5" fill="#fda4af" opacity="0.7" />
        <circle cx="118" cy="80" r="4.5" fill="#fda4af" opacity="0.7" />
      </g>

      {/* ─── DESK (Pastel Lavender) ─── */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#lavenderDesk)" stroke="#9333ea" strokeWidth="2" />
      <rect x="20" y="140" width="160" height="8" rx="4" fill="#faf5ff" opacity="0.5" />

      {/* Desk Props */}
      {/* Aesthetic Open Planner */}
      <rect x="75" y="144" width="40" height="24" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      <line x1="95" y1="144" x2="95" y2="168" stroke="#cbd5e1" strokeWidth="1" />
      <line x1="80" y1="148" x2="91" y2="148" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
      <line x1="80" y1="154" x2="91" y2="154" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" />
      <line x1="99" y1="148" x2="110" y2="148" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />

      {/* Strawberry Milk carton */}
      <rect x="142" y="130" width="14" height="20" rx="2" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1" />
      <polygon points="142,130 149,124 156,130" fill="#f472b6" />
      <line x1="148" y1="124" x2="145" y2="118" stroke="#ec4899" strokeWidth="1.8" strokeLinecap="round" />

      {/* Paws */}
      <circle cx="76" cy="147" r="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="116" cy="147" r="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Floating Lo-Fi Music Notes */}
      {!isSleep && (
        <>
          <text x="60" y="45" fontSize="12" fill="#a855f7" opacity="0.8">♪</text>
          <text x="135" y="42" fontSize="14" fill="#c084fc" opacity="0.8">♫</text>
        </>
      )}

      {/* Sleep Zzz */}
      {isSleep && (
        <>
          <text x="135" y="115" fontSize="14" fontWeight="bold" fill="#a855f7" opacity="0.85">Z</text>
          <text x="145" y="100" fontSize="11" fontWeight="bold" fill="#c084fc" opacity="0.75">z</text>
        </>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. SHIBA SCHOLAR MODEL 🐕
// ─────────────────────────────────────────────────────────────────────────────
function ShibaScholarModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="shiba-scholar-model">
      {/* Navy Uniform Body */}
      <ellipse cx="100" cy={isSleep ? "130" : "125"} rx="38" ry="32" fill="#d97706" />
      <polygon points="90,118 100,132 110,118" fill="#1e3a8a" />
      <polygon points="98,124 102,124 100,138" fill="#ef4444" />

      {/* Shiba Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Pointy Alert Ears */}
        <polygon points="70,55 80,30 96,52" fill="#b45309" />
        <polygon points="75,52 82,36 92,50" fill="#fde68a" />
        <polygon points="130,55 120,30 104,52" fill="#b45309" />
        <polygon points="125,52 118,36 108,50" fill="#fde68a" />

        {/* Round Head */}
        <circle cx="100" cy="74" r="32" fill="#d97706" />
        {/* Cream Muzzle & Brow Dots */}
        <ellipse cx="100" cy="82" rx="20" ry="14" fill="#fef3c7" />
        <circle cx="88" cy="62" r="3.5" fill="#fef3c7" />
        <circle cx="112" cy="62" r="3.5" fill="#fef3c7" />

        {/* Red Perseverance Headband (必勝) */}
        <rect x="68" y="52" width="64" height="8" rx="2" fill="#dc2626" />
        <circle cx="100" cy="56" r="3" fill="#ffffff" />

        {/* Expression */}
        {isSleep ? (
          <>
            <path d="M 86 78 Q 91 82 96 78" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 104 78 Q 109 82 114 78" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <ellipse cx="100" cy="82" rx="4" ry="3" fill="#1c1917" />
          </>
        ) : isBreak ? (
          <>
            <path d="M 85 75 Q 90 70 95 75" stroke="#451a03" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 70 115 75" stroke="#451a03" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="100" cy="80" rx="4" ry="3" fill="#1c1917" />
            {/* Happy tongue */}
            <path d="M 97 84 Q 100 86 103 84 Q 103 92 100 92 Q 97 92 97 84 Z" fill="#f43f5e" />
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

      {/* ─── DESK ─── */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#woodDesk)" stroke="#78350f" strokeWidth="2" />
      <rect x="20" y="140" width="160" height="8" rx="4" fill="#fef3c7" opacity="0.4" />

      {/* Mock Exam Paper & Bone Pen */}
      <rect x="75" y="145" width="45" height="24" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      <line x1="80" y1="150" x2="110" y2="150" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="80" y1="155" x2="105" y2="155" stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="80" y1="160" x2="112" y2="160" stroke="#dc2626" strokeWidth="1.5" />

      {/* Paws */}
      <circle cx="74" cy="147" r="6" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
      <circle cx="118" cy="147" r="6" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. COZY FOX MODEL 🦊
// ─────────────────────────────────────────────────────────────────────────────
function CozyFoxModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="cozy-fox-model">
      {/* Woodland Body */}
      <ellipse cx="100" cy={isSleep ? "130" : "125"} rx="36" ry="30" fill="#c2410c" />
      {/* Emerald Green Knit Scarf */}
      <rect x="72" y="102" width="56" height="14" rx="6" fill="#059669" />
      <rect x="80" y="112" width="12" height="20" rx="3" fill="#047857" />

      {/* Fox Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Pointed Fox Ears with black tips */}
        <polygon points="68,54 78,24 94,50" fill="#ea580c" />
        <polygon points="75,34 78,24 82,34" fill="#1c1917" />
        <polygon points="74,50 80,36 88,48" fill="#fef3c7" />

        <polygon points="132,54 122,24 106,50" fill="#ea580c" />
        <polygon points="125,34 122,24 118,34" fill="#1c1917" />
        <polygon points="126,50 120,36 112,48" fill="#fef3c7" />

        {/* Head */}
        <polygon points="70,62 100,96 130,62 100,52" fill="#ea580c" />
        {/* White Cheeks */}
        <polygon points="70,62 100,96 85,74" fill="#ffffff" />
        <polygon points="130,62 100,96 115,74" fill="#ffffff" />

        {/* Nose */}
        <polygon points="98,94 102,94 100,97" fill="#1c1917" />

        {/* Eyes */}
        {isSleep ? (
          <>
            <path d="M 85 75 Q 90 79 95 75" stroke="#1c1917" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 105 75 Q 110 79 115 75" stroke="#1c1917" strokeWidth="2.5" fill="none" strokeLinecap="round" />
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

      {/* Mahogany Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="#451a03" stroke="#78350f" strokeWidth="2" />
      <rect x="20" y="140" width="160" height="8" rx="4" fill="#9a3412" opacity="0.4" />

      {/* Open Leather Journal & Fountain Pen */}
      <rect x="76" y="146" width="46" height="22" rx="3" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
      <line x1="99" y1="146" x2="99" y2="168" stroke="#b45309" strokeWidth="1" />
      <line x1="120" y1="142" x2="132" y2="158" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
      <polygon points="132,158 134,161 130,160" fill="#1c1917" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. ZEN PANDA MODEL 🐼
// ─────────────────────────────────────────────────────────────────────────────
function ZenPandaModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="zen-panda-model">
      {/* Panda Body in Green Robes */}
      <ellipse cx="100" cy={isSleep ? "130" : "125"} rx="42" ry="32" fill="#047857" />
      <path d="M 94 116 L 100 134 L 106 116" stroke="#fef3c7" strokeWidth="2.5" fill="none" />

      {/* Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Round Black Ears */}
        <circle cx="74" cy="50" r="12" fill="#1e293b" />
        <circle cx="126" cy="50" r="12" fill="#1e293b" />

        {/* Head */}
        <circle cx="100" cy="74" r="32" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />

        {/* Black Eye Patches */}
        <ellipse cx="86" cy="72" rx="8" ry="11" fill="#1e293b" transform="rotate(-15 86 72)" />
        <ellipse cx="114" cy="72" rx="8" ry="11" fill="#1e293b" transform="rotate(15 114 72)" />

        {/* Eyes & Nose */}
        {isSleep ? (
          <>
            <path d="M 83 74 Q 86 78 89 74" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 111 74 Q 114 78 117 74" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="86" cy="72" r="3" fill="#ffffff" />
            <circle cx="114" cy="72" r="3" fill="#ffffff" />
          </>
        )}
        <ellipse cx="100" cy="82" rx="4.5" ry="3.5" fill="#1e293b" />
      </g>

      {/* Bamboo Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="#15803d" stroke="#166534" strokeWidth="2" />
      <rect x="20" y="140" width="160" height="8" rx="4" fill="#86efac" opacity="0.4" />

      {/* Green Tea & Calligraphy Brush */}
      <circle cx="145" cy="148" r="7" fill="#047857" stroke="#15803d" strokeWidth="1.5" />
      <circle cx="145" cy="148" r="5" fill="#86efac" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. RANK 1 BOY MODEL (Anime Scholar) 🧑‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeBoyModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="anime-boy-model">
      {/* Body: Navy Academy Blazer */}
      <rect x="74" y="105" width="52" height="45" rx="10" fill="#1e3a8a" />
      <polygon points="94,105 100,122 106,105" fill="#ffffff" />
      <polygon points="98,114 102,114 100,132" fill="#b91c1c" />

      {/* Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Neck & Face */}
        <rect x="94" y="88" width="12" height="16" fill="#fed7aa" />
        <polygon points="82,62 100,94 118,62" fill="#ffedd5" />
        <circle cx="100" cy="65" r="22" fill="#ffedd5" />

        {/* Messy Blue/Black Hair */}
        <path d="M 76 65 Q 85 36 100 36 Q 115 36 124 65 Q 115 52 100 54 Q 85 52 76 65 Z" fill="#1e293b" />
        <polygon points="86,48 94,66 98,52" fill="#0f172a" />
        <polygon points="96,52 102,68 108,50" fill="#0f172a" />

        {/* Wireframe Glasses */}
        <rect x="84" y="62" width="13" height="10" rx="2" fill="none" stroke="#64748b" strokeWidth="1.6" />
        <rect x="103" y="62" width="13" height="10" rx="2" fill="none" stroke="#64748b" strokeWidth="1.6" />
        <line x1="97" y1="67" x2="103" y2="67" stroke="#64748b" strokeWidth="1.6" />

        {/* Eyes */}
        {isSleep ? (
          <>
            <line x1="86" y1="67" x2="94" y2="67" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <line x1="105" y1="67" x2="113" y2="67" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="90" cy="67" r="3" fill="#1e3a8a" />
            <circle cx="89" cy="66" r="1" fill="#ffffff" />
            <circle cx="109" cy="67" r="3" fill="#1e3a8a" />
            <circle cx="108" cy="66" r="1" fill="#ffffff" />
          </>
        )}
      </g>

      {/* Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#woodDesk)" stroke="#78350f" strokeWidth="2" />
      {/* Heavy Hardcover Books */}
      <rect x="42" y="132" width="22" height="14" rx="2" fill="#1e3a8a" />
      <rect x="40" y="126" width="24" height="7" rx="2" fill="#b91c1c" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. CHIC ACADEMY GIRL MODEL 👩‍🎓
// ─────────────────────────────────────────────────────────────────────────────
function AnimeGirlModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="anime-girl-model">
      {/* Cream Knit Cardigan */}
      <rect x="74" y="105" width="52" height="45" rx="10" fill="#fef08a" opacity="0.9" />
      <polygon points="95,105 100,120 105,105" fill="#fbcfe8" />

      {/* Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* High Ponytail */}
        <path d="M 115 50 Q 140 45 138 75 Q 128 72 120 60 Z" fill="#78350f" />
        <circle cx="120" cy="52" r="4" fill="#ec4899" />

        {/* Face */}
        <circle cx="100" cy="68" r="22" fill="#ffedd5" />
        {/* Layered Bangs */}
        <path d="M 80 62 Q 100 40 120 62 Q 110 52 100 54 Q 90 52 80 62 Z" fill="#78350f" />
        <path d="M 84 55 Q 92 68 96 58" fill="#78350f" />
        <path d="M 104 58 Q 108 68 116 55" fill="#78350f" />

        {/* Sparkling Anime Eyes */}
        {isSleep ? (
          <>
            <path d="M 88 70 Q 92 74 96 70" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M 104 70 Q 108 74 112 70" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="92" cy="68" rx="4" ry="5.5" fill="#be185d" />
            <circle cx="91" cy="66" r="1.6" fill="#ffffff" />
            <ellipse cx="108" cy="68" rx="4" ry="5.5" fill="#be185d" />
            <circle cx="107" cy="66" r="1.6" fill="#ffffff" />
          </>
        )}

        {/* Blush */}
        <circle cx="85" cy="74" r="4.5" fill="#f472b6" opacity="0.65" />
        <circle cx="115" cy="74" r="4.5" fill="#f472b6" opacity="0.65" />
      </g>

      {/* Pastel Blush Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="#fbcfe8" stroke="#f472b6" strokeWidth="2" />
      {/* Matcha Tumbler */}
      <rect x="144" y="130" width="12" height="18" rx="3" fill="#86efac" />
      <line x1="150" y1="130" x2="152" y2="120" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CYBER MECHA BOT MODEL 🤖
// ─────────────────────────────────────────────────────────────────────────────
function CyberBotModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";
  const isBreak = pose === "break";

  return (
    <g id="cyber-bot-model">
      {/* Chassis Body */}
      <rect x="76" y="105" width="48" height="42" rx="8" fill="#334155" stroke="#06b6d4" strokeWidth="2" />
      <circle cx="100" cy="125" r="8" fill="#0891b2" />
      <polygon points="100,120 104,128 96,128" fill="#22d3ee" />

      {/* Robot Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Antenna */}
        <line x1="100" y1="42" x2="100" y2="52" stroke="#06b6d4" strokeWidth="3" />
        <circle cx="100" cy="40" r="4.5" fill={isSleep ? "#64748b" : "#22d3ee"} />

        {/* Rectangular CRT Head */}
        <rect x="74" y="52" width="52" height="38" rx="8" fill="#1e293b" stroke="#06b6d4" strokeWidth="2" />
        {/* Glowing Visor Screen */}
        <rect x="79" y="58" width="42" height="24" rx="4" fill="#0f172a" />

        {/* Screen Display */}
        {isSleep ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#64748b">
            (-_-)z
          </text>
        ) : isBreak ? (
          <text x="84" y="74" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#22d3ee">
            (^_^)+
          </text>
        ) : (
          <>
            <rect x="84" y="65" width="12" height="4" fill="#22d3ee" />
            <rect x="104" y="65" width="12" height="4" fill="#22d3ee" />
            <line x1="88" y1="76" x2="112" y2="76" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3,2" />
          </>
        )}
      </g>

      {/* Cyber Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#cyberDesk)" stroke="#06b6d4" strokeWidth="2" />
      {/* RGB Mechanical Keyboard */}
      <rect x="78" y="146" width="44" height="14" rx="2" fill="#0f172a" stroke="#22d3ee" strokeWidth="1" />
      <line x1="82" y1="151" x2="118" y2="151" stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4,2" />
      <line x1="82" y1="156" x2="118" y2="156" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4,2" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. MIDNIGHT OWL MODEL 🦉
// ─────────────────────────────────────────────────────────────────────────────
function MidnightOwlModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="midnight-owl-model">
      {/* Body: Purple Scholar Robes */}
      <ellipse cx="100" cy={isSleep ? "130" : "125"} rx="38" ry="32" fill="#581c87" />
      <polygon points="100,118 95,135 105,135" fill="#facc15" />

      {/* Owl Head */}
      <g transform={isSleep ? "translate(0, 18)" : "translate(0, 0)"}>
        {/* Horn Feathers */}
        <polygon points="72,50 82,32 94,54" fill="#3b0764" />
        <polygon points="128,50 118,32 106,54" fill="#3b0764" />

        {/* Head */}
        <circle cx="100" cy="72" r="30" fill="#6b21a8" />

        {/* Big Owl Eyes */}
        <circle cx="86" cy="72" r="11" fill="#fef08a" />
        <circle cx="86" cy="72" r="6" fill="#1e1b4b" />
        <circle cx="84" cy="70" r="2" fill="#ffffff" />

        <circle cx="114" cy="72" r="11" fill="#fef08a" />
        <circle cx="114" cy="72" r="6" fill="#1e1b4b" />
        <circle cx="112" cy="70" r="2" fill="#ffffff" />

        {/* Golden Monocle */}
        <circle cx="86" cy="72" r="13" stroke="#facc15" strokeWidth="2" fill="none" />
        <line x1="86" y1="85" x2="80" y2="110" stroke="#facc15" strokeWidth="1.5" />

        {/* Beak */}
        <polygon points="97,78 103,78 100,86" fill="#f59e0b" />
      </g>

      {/* Obsidian Magic Desk */}
      <rect x="25" y="142" width="150" height="38" rx="8" fill="url(#magicDesk)" stroke="#a855f7" strokeWidth="2" />
      {/* Crystal Orb */}
      <circle cx="145" cy="142" r="8" fill="#c084fc" opacity="0.9" />
      <circle cx="143" cy="139" r="2.5" fill="#ffffff" />
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. GHOST BUDDY MODEL (VIP PRO) 👻
// ─────────────────────────────────────────────────────────────────────────────
function GhostBuddyModel({ pose }: { pose: StudyiconPose }) {
  const isSleep = pose === "sleeping";

  return (
    <g id="ghost-buddy-model">
      {/* Translucent Floating Ghost Body */}
      <path
        d="M 75 75 Q 75 42 100 42 Q 125 42 125 75 L 125 125 Q 118 118 112 125 Q 106 130 100 125 Q 94 118 88 125 Q 81 130 75 125 Z"
        fill="#ffffff"
        opacity="0.92"
        stroke="#cbd5e1"
        strokeWidth="1.5"
      />

      {/* Ghost Face */}
      <g transform={isSleep ? "translate(0, 15)" : "translate(0, 0)"}>
        {/* Round Glasses */}
        <circle cx="88" cy="72" r="7" stroke="#334155" strokeWidth="1.8" fill="none" />
        <circle cx="112" cy="72" r="7" stroke="#334155" strokeWidth="1.8" fill="none" />
        <line x1="95" y1="72" x2="105" y2="72" stroke="#334155" strokeWidth="1.8" />

        {/* Eyes */}
        <ellipse cx="88" cy="72" rx="3" ry="3.5" fill="#0f172a" />
        <ellipse cx="112" cy="72" rx="3" ry="3.5" fill="#0f172a" />

        {/* Blushing cheeks */}
        <circle cx="79" cy="78" r="4" fill="#f43f5e" opacity="0.5" />
        <circle cx="121" cy="78" r="4" fill="#f43f5e" opacity="0.5" />
      </g>

      {/* Floating Cloud Desk */}
      <path
        d="M 30 152 Q 50 140 80 148 Q 110 138 140 146 Q 165 142 170 154 Q 170 170 140 174 Q 90 178 30 170 Z"
        fill="#f1f5f9"
        stroke="#cbd5e1"
        strokeWidth="2"
      />

      {/* Floating Spectral Flame */}
      <path d="M 148 135 Q 153 125 148 120 Q 143 125 148 135 Z" fill="#ec4899" opacity="0.85" />
    </g>
  );
}
