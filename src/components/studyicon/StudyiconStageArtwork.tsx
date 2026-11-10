import React from "react";
import { type StageVectorScene } from "./StudyiconModels";

export function StudyiconStageArtwork({
  scene,
  isOverlay = false,
}: {
  scene: StageVectorScene;
  isOverlay?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={`w-full h-full select-none ${
        isOverlay ? "pointer-events-none absolute inset-0" : ""
      }`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="saGoldGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="saPurpleGlow" cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#c084fc" stopOpacity="0.8" />
          <stop offset="55%" stopColor="#7e22ce" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="saCyanGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#0284c7" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="saCrimsonGlow" cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#dc2626" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="saSteelBlade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id="saGoldBlade" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {renderScene(scene)}
    </svg>
  );
}

function renderScene(scene: StageVectorScene) {
  switch (scene) {
    // ─── LUMEN SAGE ──────────────────────────────────────────────────
    case "lumen_sealed":
      return (
        <g>
          <rect width="200" height="200" fill="#0b1020" />
          {/* Night library shelves silhouette */}
          <rect x="12" y="15" width="38" height="170" fill="#131b31" />
          <rect x="150" y="15" width="38" height="170" fill="#131b31" />
          <circle cx="100" cy="88" r="58" fill="#1e293b" opacity="0.4" />
          {/* Wooden table */}
          <rect x="20" y="146" width="160" height="54" fill="#2b1810" />
          <rect x="18" y="144" width="164" height="6" fill="#4a2c1d" />
          {/* Closed ancient tome */}
          <rect x="52" y="124" width="66" height="22" rx="3" fill="#451a03" stroke="#92400e" strokeWidth="1.5" />
          <rect x="56" y="128" width="58" height="14" fill="#d6d3d1" opacity="0.2" />
          <line x1="60" y1="124" x2="60" y2="146" stroke="#d97706" strokeWidth="2.5" />
          {/* Unlit brass lantern */}
          <path d="M 128 144 L 154 144 L 150 112 L 132 112 Z" fill="#334155" stroke="#b45309" strokeWidth="2" />
          <path d="M 134 112 Q 141 98 148 112" stroke="#b45309" strokeWidth="2.5" fill="none" />
          <rect x="135" y="118" width="12" height="20" rx="2" fill="#475569" opacity="0.6" />
          <circle cx="141" cy="130" r="3" fill="#f59e0b" opacity="0.35" />
        </g>
      );

    case "lumen_blaze":
      return (
        <g>
          {/* Swirling golden runic aura behind/around scholar */}
          <circle cx="100" cy="95" r="76" fill="none" stroke="#facc15" strokeWidth="1.8" strokeDasharray="8 6" opacity="0.7" />
          <circle cx="100" cy="95" r="64" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.85" />
          <polygon points="100,12 104,22 114,22 106,28 109,38 100,32 91,38 94,28 86,22 96,22" fill="#fde047" opacity="0.9" />
          <circle cx="32" cy="54" r="3" fill="#fef08a" opacity="0.9" />
          <circle cx="168" cy="60" r="3.5" fill="#fde047" opacity="0.9" />
          <circle cx="44" cy="148" r="2.5" fill="#f59e0b" opacity="0.9" />
        </g>
      );

    // ─── PHOENIX MONARCH ─────────────────────────────────────────────
    case "phoenix_fledgling":
      return (
        <g>
          <rect width="200" height="200" fill="#180904" />
          <circle cx="100" cy="98" r="88" fill="url(#saCrimsonGlow)" />
          {/* Roaring fire wings behind fledgling */}
          <path
            d="M 100 112 C 68 78 24 52 14 26 C 36 44 58 46 72 62 C 50 42 28 24 22 12 C 52 28 84 64 100 94 Z"
            fill="#f97316"
            opacity="0.9"
          />
          <path
            d="M 100 112 C 132 78 176 52 186 26 C 164 44 142 46 128 62 C 150 42 172 24 178 12 C 148 28 116 64 100 94 Z"
            fill="#f97316"
            opacity="0.9"
          />
          <path d="M 100 110 C 78 88 46 72 34 52 C 58 64 82 82 100 100 C 118 82 142 64 166 52 C 154 72 122 88 100 110 Z" fill="#fde047" opacity="0.85" />
          {/* Shattered golden egg bottom */}
          <path d="M 62 138 L 76 124 L 88 140 L 102 122 L 116 140 L 130 126 L 140 142 C 136 172 66 172 62 138 Z" fill="#292524" stroke="#f59e0b" strokeWidth="2.5" />
          {/* Fierce Baby Phoenix body & crest */}
          <ellipse cx="100" cy="108" rx="22" ry="26" fill="#dc2626" />
          <ellipse cx="100" cy="112" rx="14" ry="18" fill="#fb923c" />
          {/* Head & Golden Flame Crown Feather */}
          <circle cx="100" cy="78" r="18" fill="#ea580c" />
          <path d="M 100 62 Q 92 40 104 28 Q 108 46 116 38 Q 112 58 104 65 Z" fill="#fde047" />
          {/* Fierce glowing phoenix eyes */}
          <polygon points="88,75 96,79 89,82" fill="#fef08a" />
          <polygon points="112,75 104,79 111,82" fill="#fef08a" />
          <polygon points="97,83 103,83 100,91" fill="#facc15" />
        </g>
      );

    // ─── EXCALIBUR: OATHBLADE ───────────────────────────────────────
    case "excalibur_sealed":
      return (
        <g>
          <rect width="200" height="200" fill="#090d1a" />
          {/* Ruins pillars */}
          <rect x="18" y="18" width="22" height="150" fill="#131b2e" />
          <rect x="160" y="18" width="22" height="150" fill="#131b2e" />
          <circle cx="100" cy="95" r="70" fill="url(#saCyanGlow)" opacity="0.22" />
          {/* Sword buried deeply in pedestal */}
          <polygon points="94,48 106,48 104,132 96,132" fill="url(#saSteelBlade)" />
          <line x1="100" y1="48" x2="100" y2="128" stroke="#64748b" strokeWidth="1.5" />
          {/* Ornate Gold Guard & Hilt */}
          <path d="M 74 62 L 100 70 L 126 62 L 122 54 L 100 60 L 78 54 Z" fill="url(#saGoldBlade)" stroke="#78350f" strokeWidth="1.2" />
          <rect x="96" y="34" width="8" height="24" rx="2" fill="#1e3a8a" stroke="#eab308" strokeWidth="1" />
          <circle cx="100" cy="30" r="6" fill="#eab308" />
          <circle cx="100" cy="30" r="2.5" fill="#38bdf8" opacity="0.7" />
          {/* Heavy Stone Pedestal Altar */}
          <polygon points="56,126 144,126 158,176 42,176" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <polygon points="68,116 132,116 144,126 56,126" fill="#334155" />
          {/* Moss patches & dormant rune lines */}
          <path d="M 74 140 L 82 152 L 76 164" stroke="#38bdf8" strokeWidth="1.2" opacity="0.35" fill="none" />
          <path d="M 124 138 L 116 155" stroke="#38bdf8" strokeWidth="1.2" opacity="0.35" fill="none" />
        </g>
      );

    case "excalibur_cracking":
      return (
        <g>
          <rect width="200" height="200" fill="#0d1124" />
          <circle cx="100" cy="112" r="85" fill="url(#saGoldGlow)" opacity="0.55" />
          {/* Explosive light beam rising behind sword */}
          <polygon points="88,0 112,0 124,132 76,132" fill="#fef08a" opacity="0.22" />
          {/* Sword pulling upward gleaming gold & cyan */}
          <polygon points="92,42 108,42 106,132 94,132" fill="url(#saGoldBlade)" stroke="#fef08a" strokeWidth="1.2" />
          <line x1="100" y1="42" x2="100" y2="128" stroke="#ffffff" strokeWidth="2" opacity="0.85" />
          <path d="M 70 58 L 100 68 L 130 58 L 125 48 L 100 56 L 75 48 Z" fill="#facc15" stroke="#ffffff" strokeWidth="1" />
          <rect x="96" y="28" width="8" height="26" fill="#1e3a8a" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="100" cy="24" r="6.5" fill="#facc15" />
          {/* Armored Gauntlet Hands tightly gripping hilt! */}
          <rect x="85" y="34" width="13" height="10" rx="3" fill="#94a3b8" stroke="#facc15" strokeWidth="1.2" />
          <rect x="102" y="42" width="13" height="10" rx="3" fill="#cbd5e1" stroke="#facc15" strokeWidth="1.2" />
          {/* Shattering Stone Pedestal with glowing cyan & gold cracks */}
          <polygon points="54,126 146,126 160,178 40,178" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <path d="M 100 126 L 86 146 L 68 158 M 100 126 L 118 148 L 136 164 M 100 126 L 98 168" stroke="#fde047" strokeWidth="2.8" fill="none" />
          <path d="M 88 134 L 60 138 M 114 138 L 142 142" stroke="#38bdf8" strokeWidth="2.2" fill="none" />
          <polygon points="48,108 55,116 44,118" fill="#64748b" />
          <polygon points="152,104 160,112 148,115" fill="#64748b" />
        </g>
      );

    case "excalibur_sun_king":
      return (
        <g>
          {/* Radiant sun flare & golden lightning overlay for 5h+ Excalibur */}
          <polygon points="24,180 65,0 82,0 44,180" fill="#fde047" opacity="0.18" />
          <polygon points="156,180 118,0 135,0 176,180" fill="#fde047" opacity="0.18" />
          <circle cx="100" cy="96" r="82" fill="none" stroke="#facc15" strokeWidth="2.5" strokeDasharray="12 6" opacity="0.85" />
          <polygon points="28,36 18,54 27,54 22,72 37,50 28,50" fill="#fde047" opacity="0.95" />
          <polygon points="172,36 162,54 171,54 166,72 181,50 172,50" fill="#fde047" opacity="0.95" />
        </g>
      );

    // ─── SHADOW SHINOBI ──────────────────────────────────────────────
    case "ninja_meditate":
      return (
        <g>
          <rect width="200" height="200" fill="#0b0816" />
          {/* Dim thin crescent moon */}
          <path d="M 148 26 A 18 18 0 1 0 168 48 A 14 14 0 1 1 148 26 Z" fill="#c084fc" opacity="0.55" />
          {/* Bamboo silhouettes */}
          <line x1="24" y1="0" x2="24" y2="200" stroke="#1e1b4b" strokeWidth="8" />
          <line x1="176" y1="0" x2="176" y2="200" stroke="#1e1b4b" strokeWidth="7" />
          {/* Sitting Meditating Ninja Silhouette */}
          <path d="M 54 156 Q 100 144 146 156 L 154 172 L 46 172 Z" fill="#1e1b4b" stroke="#4c1d95" strokeWidth="1.5" />
          <path d="M 76 92 L 124 92 L 136 154 L 64 154 Z" fill="#0f172a" stroke="#4c1d95" strokeWidth="1.5" />
          {/* Hooded head & headband */}
          <circle cx="100" cy="70" r="22" fill="#0f172a" stroke="#6b21a8" strokeWidth="1.5" />
          <rect x="78" y="60" width="44" height="7" rx="2" fill="#334155" />
          {/* Closed meditative eyes */}
          <path d="M 88 70 Q 92 73 96 70" stroke="#94a3b8" strokeWidth="2" fill="none" />
          <path d="M 104 70 Q 108 73 112 70" stroke="#94a3b8" strokeWidth="2" fill="none" />
          {/* Sheathed Katana resting horizontally on knees */}
          <rect x="44" y="138" width="112" height="6" rx="2" fill="#312e81" stroke="#a855f7" strokeWidth="1" />
        </g>
      );

    case "ninja_kunai_unseal":
      return (
        <g>
          <rect width="200" height="200" fill="#120724" />
          <circle cx="100" cy="84" r="78" fill="url(#saPurpleGlow)" />
          {/* Swirling violet chakra mist */}
          <path d="M 18 140 Q 60 110 100 132 T 182 118" stroke="#a855f7" strokeWidth="4" fill="none" opacity="0.5" />
          {/* Sharp Shadow Shinobi Bust & Flowing Scarf */}
          <path d="M 118 82 Q 168 62 184 96 Q 150 98 118 96 Z" fill="#581c87" />
          <polygon points="62,175 80,104 120,104 142,175" fill="#0f172a" stroke="#9333ea" strokeWidth="2" />
          <circle cx="100" cy="74" r="24" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
          <rect x="76" y="62" width="48" height="8" fill="#475569" />
          {/* Glowing fierce purple eyes! */}
          <polygon points="85,72 96,75 87,78" fill="#e879f9" />
          <polygon points="115,72 104,75 113,78" fill="#e879f9" />
          {/* Dual glowing energy kunai blades */}
          <polygon points="36,120 62,102 68,112 42,134" fill="#e879f9" stroke="#ffffff" strokeWidth="1" />
          <polygon points="164,120 138,102 132,112 158,134" fill="#e879f9" stroke="#ffffff" strokeWidth="1" />
        </g>
      );

    case "ninja_susanoo":
      return (
        <g>
          <circle cx="100" cy="95" r="82" fill="none" stroke="#c084fc" strokeWidth="2.5" strokeDasharray="10 6" opacity="0.8" />
          <polygon points="34,46 24,66 34,66 28,84 44,62 35,62" fill="#d946ef" opacity="0.95" />
          <polygon points="166,46 156,66 166,66 160,84 176,62 167,62" fill="#c084fc" opacity="0.95" />
        </g>
      );

    // ─── CRIMSON VALKYRIE WARRIOR ────────────────────────────────────
    case "valkyrie_forged":
      return (
        <g>
          <rect width="200" height="200" fill="#1c0a09" />
          <circle cx="100" cy="100" r="80" fill="url(#saCrimsonGlow)" opacity="0.7" />
          {/* Heavy Gunmetal Shoulder Armor Silhouette */}
          <path d="M 48 165 L 66 96 L 134 96 L 152 165 Z" fill="#27272a" stroke="#ef4444" strokeWidth="2" />
          <polygon points="62,98 84,82 100,98 116,82 138,98" fill="#b91c1c" />
          {/* Knight Visor Helmet */}
          <ellipse cx="100" cy="68" rx="22" ry="26" fill="#3f3f46" stroke="#f87171" strokeWidth="2" />
          <polygon points="84,66 116,66 110,76 90,76" fill="#09090b" />
          <circle cx="93" cy="70" r="2.5" fill="#fb923c" />
          <circle cx="107" cy="70" r="2.5" fill="#fb923c" />
          {/* Blazing Crimson Halberd Blade diagonally across */}
          <line x1="42" y1="176" x2="148" y2="38" stroke="#991b1b" strokeWidth="5" />
          <polygon points="140,48 166,14 156,56 142,64" fill="#fb923c" stroke="#fef08a" strokeWidth="1.5" />
        </g>
      );

    case "valkyrie_inferno":
      return (
        <g>
          <rect width="200" height="200" fill="#210806" />
          <circle cx="100" cy="96" r="86" fill="url(#saCrimsonGlow)" />
          {/* Erupting Molten Battle Halberd + Flame Rings */}
          <circle cx="100" cy="98" r="68" fill="none" stroke="#f97316" strokeWidth="4" strokeDasharray="18 8" opacity="0.8" />
          <path d="M 40 162 Q 68 88 100 100 Q 132 88 160 162 Z" fill="#18181b" stroke="#f97316" strokeWidth="2.5" />
          <circle cx="100" cy="68" r="24" fill="#27272a" stroke="#facc15" strokeWidth="2" />
          <polygon points="84,65 96,68 86,72" fill="#fde047" />
          <polygon points="116,65 104,68 114,72" fill="#fde047" />
          <line x1="36" y1="180" x2="154" y2="26" stroke="#dc2626" strokeWidth="5" />
          <polygon points="140,42 178,6 164,58 144,68" fill="#fef08a" stroke="#ef4444" strokeWidth="2" />
        </g>
      );

    // ─── ARCANE WANDWEAVER ───────────────────────────────────────────
    case "arcane_sealed":
      return (
        <g>
          <rect width="200" height="200" fill="#070d1f" />
          <circle cx="100" cy="100" r="65" fill="url(#saCyanGlow)" opacity="0.25" />
          {/* Midnight Cushion */}
          <ellipse cx="100" cy="138" rx="64" ry="20" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="1.5" opacity="0.8" />
          {/* Closed Spellbook with Gold Locks */}
          <rect x="64" y="96" width="72" height="46" rx="4" fill="#172554" stroke="#eab308" strokeWidth="2" />
          <circle cx="100" cy="119" r="12" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.7" />
          <polygon points="100,111 108,119 100,127 92,119" fill="#eab308" />
          {/* Sleeping Unlit Crystal Wand leaning across */}
          <line x1="48" y1="146" x2="142" y2="58" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="142,58 156,42 152,62" fill="#38bdf8" opacity="0.6" />
        </g>
      );

    case "arcane_vortex":
      return (
        <g>
          <circle cx="100" cy="96" r="76" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="12 5" opacity="0.8" />
          <circle cx="100" cy="96" r="62" fill="none" stroke="#facc15" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.85" />
          <polygon points="100,18 168,136 32,136" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" />
        </g>
      );

    // ─── UNDERWORLD REAPER ───────────────────────────────────────────
    case "reaper_dormant":
      return (
        <g>
          <rect width="200" height="200" fill="#060812" />
          <circle cx="136" cy="48" r="24" fill="#1e293b" opacity="0.65" />
          <ellipse cx="100" cy="168" rx="74" ry="18" fill="#0f172a" />
          {/* Quiet Dark Iron Scythe planted into stone */}
          <line x1="92" y1="168" x2="112" y2="42" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          <path d="M 112 42 Q 46 38 30 96 Q 62 66 110 60 Z" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Ghostly blue mist wisps */}
          <circle cx="62" cy="142" r="3" fill="#38bdf8" opacity="0.45" />
          <circle cx="138" cy="128" r="2.5" fill="#818cf8" opacity="0.45" />
        </g>
      );

    case "reaper_awakened":
      return (
        <g>
          <rect width="200" height="200" fill="#090c1e" />
          <circle cx="100" cy="90" r="82" fill="url(#saPurpleGlow)" opacity="0.7" />
          {/* Dark Cloak Hood */}
          <path d="M 52 178 Q 66 96 100 84 Q 134 96 148 178 Z" fill="#090d1a" stroke="#6366f1" strokeWidth="2" />
          <path d="M 74 86 Q 100 32 126 86 Q 112 96 100 96 Q 88 96 74 86 Z" fill="#020617" stroke="#38bdf8" strokeWidth="1.8" />
          {/* Piercing Icy Blue Reaper Eyes */}
          <polygon points="84,72 96,76 86,80" fill="#38bdf8" />
          <polygon points="116,72 104,76 114,80" fill="#38bdf8" />
          {/* Igniting Spectral Scythe */}
          <line x1="138" y1="176" x2="144" y2="34" stroke="#6366f1" strokeWidth="5" />
          <path d="M 144 34 Q 68 22 46 78 Q 88 48 142 54 Z" fill="#38bdf8" stroke="#c084fc" strokeWidth="2" />
        </g>
      );

    case "reaper_hellfire":
      return (
        <g>
          <circle cx="100" cy="96" r="80" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="10 6" opacity="0.85" />
          <polygon points="36,36 24,58 34,58 28,78 46,54 36,54" fill="#38bdf8" opacity="0.95" />
          <polygon points="164,36 152,58 162,58 156,78 174,54 164,54" fill="#a855f7" opacity="0.95" />
        </g>
      );

    // ─── CYBERNETIC RONIN ────────────────────────────────────────────
    case "cyber_standby":
      return (
        <g>
          <rect width="200" height="200" fill="#050a14" />
          {/* Neon skyline silhouette dimmed */}
          <rect x="20" y="34" width="28" height="140" fill="#0f172a" />
          <rect x="152" y="24" width="32" height="150" fill="#0f172a" />
          {/* Resting Powered-down Cyber Samurai Helmet */}
          <path d="M 64 134 Q 64 76 100 76 Q 136 76 136 134 Z" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <polygon points="100,76 80,52 94,76" fill="#475569" />
          <polygon points="100,76 120,52 106,76" fill="#475569" />
          <rect x="78" y="102" width="44" height="10" rx="2" fill="#020617" />
          <line x1="84" y1="107" x2="116" y2="107" stroke="#0e7490" strokeWidth="2" opacity="0.4" />
          {/* Sheathed unlit blade */}
          <rect x="44" y="152" width="112" height="7" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
        </g>
      );

    case "cyber_bootup":
      return (
        <g>
          <rect width="200" height="200" fill="#071226" />
          <circle cx="100" cy="96" r="82" fill="url(#saCyanGlow)" opacity="0.6" />
          <path d="M 56 176 L 72 104 L 128 104 L 144 176 Z" fill="#0f172a" stroke="#22d3ee" strokeWidth="2" />
          <path d="M 66 96 Q 66 54 100 54 Q 134 54 134 96 Z" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
          <polygon points="100,56 76,30 94,56" fill="#22d3ee" />
          <polygon points="100,56 124,30 106,56" fill="#22d3ee" />
          {/* Glowing Neon Visor Online! */}
          <polygon points="76,78 124,78 118,90 82,90" fill="#22d3ee" />
          <line x1="84" y1="84" x2="116" y2="84" stroke="#ec4899" strokeWidth="2" />
          {/* Unsheathed glowing cyan katana */}
          <line x1="40" y1="158" x2="162" y2="96" stroke="#22d3ee" strokeWidth="4" />
        </g>
      );

    case "cyber_shogun":
      return (
        <g>
          <circle cx="100" cy="95" r="82" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="14 6" opacity="0.85" />
          <circle cx="100" cy="95" r="70" fill="none" stroke="#e879f9" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.8" />
          <polygon points="34,40 24,58 32,58 28,74 44,54 35,54" fill="#22d3ee" opacity="0.95" />
          <polygon points="166,40 156,58 164,58 160,74 176,54 167,54" fill="#e879f9" opacity="0.95" />
        </g>
      );
  }
}
