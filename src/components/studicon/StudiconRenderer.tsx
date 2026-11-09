/**
 * StudiconRenderer – Layered SVG avatar renderer for the Studicon system.
 *
 * Renders a cute flat-vector character sitting at a study desk, with
 * configurable traits (face, hair, outfit, desk, lamp, pet, etc.)
 * and pose-driven animation (studying / break / sleeping).
 */

import type {
  StudiconConfig,
  Pose,
  StudiconSize,
  Face,
  Hair,
  HairColor,
  Outfit,
  Desk,
  Lamp,
  Accessory,
  Prop,
  Pet,
} from "@/components/studicon/StudiconTypes";

// ─── Props ───────────────────────────────────────────────────────────

interface StudiconRendererProps {
  config: StudiconConfig;
  pose?: Pose;
  size?: StudiconSize;
  className?: string;
  showLamp?: boolean;
}

// ─── Color maps ──────────────────────────────────────────────────────

const DESK_COLORS: Record<Desk, { surface: string; edge: string }> = {
  natural_oak: { surface: "#C4A36D", edge: "#A68B55" },
  minimal_white: { surface: "#E8E4E0", edge: "#D4D0CC" },
  dark_walnut: { surface: "#5D3A1E", edge: "#452C16" },
  neon_cyber: { surface: "#2D1B69", edge: "#7C3AED" },
  pro_marble: { surface: "#D4CFC8", edge: "#B8B3AC" },
};

const OUTFIT_COLORS: Record<Outfit, { fill: string; accent?: string }> = {
  cozy_hoodie: { fill: "#6B7280" },
  school_blazer: { fill: "#1F2937", accent: "#DC2626" },
  lab_coat: { fill: "#F3F4F6", accent: "#D1D5DB" },
  striped_tee: { fill: "#EF4444", accent: "#FFFFFF" },
  pro_golden_robe: { fill: "#F59E0B", accent: "#FBBF24" },
};

const HAIR_COLORS: Record<HairColor, string> = {
  natural_dark: "#1C1917",
  chestnut: "#92400E",
  blonde: "#FDE68A",
  pastel_blue: "#93C5FD",
  cherry: "#F87171",
};

const SKIN_TONE = "#FBBF8A";
const SKIN_SHADOW = "#E8A96E";

// ─── Inline keyframe styles ─────────────────────────────────────────

const KEYFRAMES_STYLE = `
@keyframes studicon-zzz {
  0% { opacity: 1; transform: translate(0, 0) scale(0.7); }
  100% { opacity: 0; transform: translate(6px, -18px) scale(1.2); }
}
@keyframes studicon-steam {
  0%, 100% { transform: translateX(0); opacity: 0.6; }
  50% { transform: translateX(3px); opacity: 0.9; }
}
@keyframes studicon-flame {
  0%, 100% { opacity: 0.7; transform: scaleY(1); }
  50% { opacity: 1; transform: scaleY(1.2); }
}
`;

// ─── Size configs ────────────────────────────────────────────────────

interface SizeConfig {
  viewBox: string;
  width: number;
  height: number;
}

const SIZE_CONFIGS: Record<StudiconSize, SizeConfig> = {
  desk: { viewBox: "0 0 180 200", width: 180, height: 200 },
  avatar: { viewBox: "30 20 80 80", width: 80, height: 80 },
  mini: { viewBox: "46 28 48 48", width: 32, height: 32 },
};

// ─── Sub-renderers ───────────────────────────────────────────────────

function renderDesk(desk: Desk): React.ReactElement {
  const { surface, edge } = DESK_COLORS[desk];
  const isCyber = desk === "neon_cyber";
  return (
    <g data-layer="desk">
      {/* Desk top surface with slight perspective */}
      <path
        d="M20,155 L160,155 L155,165 L25,165 Z"
        fill={surface}
        stroke={edge}
        strokeWidth={isCyber ? 1.5 : 0.5}
      />
      {/* Desk front face */}
      <rect x={25} y={165} width={130} height={10} rx={1} fill={edge} />
      {/* Desk legs */}
      <rect x={32} y={175} width={5} height={16} rx={1} fill={edge} />
      <rect x={143} y={175} width={5} height={16} rx={1} fill={edge} />
      {isCyber && (
        <>
          {/* Neon glow lines on desk edges */}
          <line x1={22} y1={155} x2={158} y2={155} stroke="#A78BFA" strokeWidth={1} opacity={0.8} />
          <line x1={25} y1={175} x2={155} y2={175} stroke="#7C3AED" strokeWidth={0.7} opacity={0.5} />
        </>
      )}
    </g>
  );
}

function renderChair(): React.ReactElement {
  return (
    <g data-layer="chair">
      {/* Chair back */}
      <rect x={60} y={100} width={50} height={55} rx={8} fill="#4B5563" opacity={0.35} />
      {/* Chair seat (hidden behind character mostly) */}
      <ellipse cx={85} cy={155} rx={28} ry={5} fill="#374151" opacity={0.25} />
    </g>
  );
}

function renderPet(pet: Pet): React.ReactElement | null {
  if (pet === "none") return null;

  switch (pet) {
    case "calico_cat":
      return (
        <g data-layer="pet" transform="translate(145,142)">
          {/* Body */}
          <ellipse cx={0} cy={6} rx={8} ry={6} fill="#F97316" />
          {/* Head */}
          <circle cx={0} cy={-2} r={5} fill="#FB923C" />
          {/* Ears */}
          <polygon points="-4,-6 -2,-11 0,-6" fill="#FB923C" />
          <polygon points="4,-6 2,-11 0,-6" fill="#FB923C" />
          {/* Inner ears */}
          <polygon points="-3,-6 -2,-9 -1,-6" fill="#FBBF8A" />
          <polygon points="3,-6 2,-9 1,-6" fill="#FBBF8A" />
          {/* Eyes */}
          <circle cx={-2} cy={-2} r={1} fill="#1C1917" />
          <circle cx={2} cy={-2} r={1} fill="#1C1917" />
          {/* Tail */}
          <path d="M7,6 Q14,0 12,-6" fill="none" stroke="#F97316" strokeWidth={2} strokeLinecap="round" />
          {/* Calico patches */}
          <circle cx={-3} cy={4} r={3} fill="#FEFCE8" opacity={0.6} />
          <circle cx={4} cy={8} r={2} fill="#1C1917" opacity={0.3} />
        </g>
      );
    case "shiba_dog":
      return (
        <g data-layer="pet" transform="translate(145,140)">
          {/* Body */}
          <ellipse cx={0} cy={8} rx={9} ry={7} fill="#D4A574" />
          {/* Head */}
          <circle cx={0} cy={-1} r={6} fill="#D4A574" />
          {/* Face mask */}
          <ellipse cx={0} cy={1} rx={4} ry={3.5} fill="#FEF3C7" />
          {/* Ears */}
          <polygon points="-5,-5 -7,-12 -2,-7" fill="#D4A574" />
          <polygon points="5,-5 7,-12 2,-7" fill="#D4A574" />
          {/* Eyes */}
          <circle cx={-2} cy={-1} r={1} fill="#1C1917" />
          <circle cx={2} cy={-1} r={1} fill="#1C1917" />
          {/* Nose */}
          <circle cx={0} cy={1} r={0.8} fill="#1C1917" />
          {/* Tail */}
          <path d="M8,6 Q13,2 11,-3" fill="none" stroke="#D4A574" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
    case "baby_owl":
      return (
        <g data-layer="pet" transform="translate(148,138)">
          {/* Body */}
          <ellipse cx={0} cy={8} rx={7} ry={8} fill="#92400E" />
          {/* Belly */}
          <ellipse cx={0} cy={10} rx={4.5} ry={5} fill="#D4A574" />
          {/* Head */}
          <circle cx={0} cy={-1} r={7} fill="#A0522D" />
          {/* Face disk */}
          <circle cx={0} cy={0} r={5} fill="#D4CFC8" />
          {/* Big eyes */}
          <circle cx={-2.5} cy={-1} r={2.5} fill="#FEFCE8" />
          <circle cx={2.5} cy={-1} r={2.5} fill="#FEFCE8" />
          <circle cx={-2.5} cy={-1} r={1.3} fill="#1C1917" />
          <circle cx={2.5} cy={-1} r={1.3} fill="#1C1917" />
          {/* Eye shine */}
          <circle cx={-2} cy={-1.5} r={0.5} fill="#FFFFFF" />
          <circle cx={3} cy={-1.5} r={0.5} fill="#FFFFFF" />
          {/* Beak */}
          <polygon points="0,1.5 -1,3 1,3" fill="#F59E0B" />
          {/* Ear tufts */}
          <polygon points="-5,-5 -6,-10 -3,-6" fill="#A0522D" />
          <polygon points="5,-5 6,-10 3,-6" fill="#A0522D" />
          {/* Feet */}
          <ellipse cx={-3} cy={16} rx={2} ry={1} fill="#F59E0B" />
          <ellipse cx={3} cy={16} rx={2} ry={1} fill="#F59E0B" />
        </g>
      );
    default:
      return null;
  }
}

function renderBody(outfit: Outfit, pose: Pose): React.ReactElement {
  const { fill, accent } = OUTFIT_COLORS[outfit];

  // Slight lean based on pose
  const bodyTransform =
    pose === "studying"
      ? "translate(0,-2) rotate(-3,85,140)"
      : pose === "sleeping"
        ? "translate(0,8) rotate(15,85,140)"
        : "translate(0,0) rotate(3,85,140)";

  return (
    <g data-layer="body" transform={bodyTransform}>
      {/* Torso */}
      <path
        d="M65,110 Q62,120 63,145 L107,145 Q108,120 105,110 Q95,100 75,100 Q65,100 65,110 Z"
        fill={fill}
      />
      {/* Shoulder curves */}
      <ellipse cx={65} cy={110} rx={8} ry={5} fill={fill} />
      <ellipse cx={105} cy={110} rx={8} ry={5} fill={fill} />

      {/* Striped tee: horizontal stripes */}
      {outfit === "striped_tee" && accent && (
        <>
          <line x1={66} y1={118} x2={104} y2={118} stroke={accent} strokeWidth={2.5} opacity={0.8} />
          <line x1={65} y1={125} x2={105} y2={125} stroke={accent} strokeWidth={2.5} opacity={0.8} />
          <line x1={64} y1={132} x2={106} y2={132} stroke={accent} strokeWidth={2.5} opacity={0.8} />
          <line x1={64} y1={139} x2={106} y2={139} stroke={accent} strokeWidth={2.5} opacity={0.8} />
        </>
      )}

      {/* Blazer lapel detail */}
      {outfit === "school_blazer" && accent && (
        <>
          <line x1={85} y1={102} x2={78} y2={120} stroke={accent} strokeWidth={1.5} />
          <line x1={85} y1={102} x2={92} y2={120} stroke={accent} strokeWidth={1.5} />
        </>
      )}

      {/* Lab coat collar */}
      {outfit === "lab_coat" && accent && (
        <>
          <path d="M78,100 L72,115 L85,108 Z" fill="#FFFFFF" stroke={accent} strokeWidth={0.5} />
          <path d="M92,100 L98,115 L85,108 Z" fill="#FFFFFF" stroke={accent} strokeWidth={0.5} />
        </>
      )}

      {/* Golden robe shimmer lines */}
      {outfit === "pro_golden_robe" && accent && (
        <>
          <line x1={70} y1={115} x2={70} y2={145} stroke={accent} strokeWidth={1} opacity={0.5} />
          <line x1={80} y1={108} x2={80} y2={145} stroke={accent} strokeWidth={1} opacity={0.5} />
          <line x1={90} y1={108} x2={90} y2={145} stroke={accent} strokeWidth={1} opacity={0.5} />
          <line x1={100} y1={115} x2={100} y2={145} stroke={accent} strokeWidth={1} opacity={0.5} />
        </>
      )}

      {/* Arms */}
      {pose === "studying" && (
        <>
          {/* Left arm on desk, writing */}
          <path d="M60,115 Q50,130 55,150 L62,148" fill={fill} stroke={fill} strokeWidth={1} />
          {/* Right arm extended to desk (writing hand) */}
          <path d="M110,115 Q118,130 115,150 L108,148" fill={fill} stroke={fill} strokeWidth={1} />
          {/* Writing hand */}
          <circle cx={115} cy={150} r={3.5} fill={SKIN_TONE} />
        </>
      )}
      {pose === "break" && (
        <>
          {/* Left arm resting */}
          <path d="M58,115 Q48,130 52,148" fill={fill} stroke={fill} strokeWidth={1} />
          {/* Right arm holding mug up */}
          <path d="M112,115 Q120,120 118,135" fill={fill} stroke={fill} strokeWidth={1} />
          <circle cx={118} cy={135} r={3.5} fill={SKIN_TONE} />
        </>
      )}
      {pose === "sleeping" && (
        <>
          {/* Arms folded on desk under head */}
          <path d="M60,115 Q50,135 60,150 L110,150 Q120,135 110,115" fill={fill} opacity={0.8} />
        </>
      )}
    </g>
  );
}

function renderHead(pose: Pose): React.ReactElement {
  const headTransform =
    pose === "sleeping"
      ? "translate(10,28) rotate(25,85,75)"
      : pose === "studying"
        ? "translate(0,-2)"
        : "";

  return (
    <g data-layer="head" transform={headTransform}>
      {/* Neck */}
      <rect x={80} y={90} width={10} height={12} rx={4} fill={SKIN_TONE} />
      {/* Head shape */}
      <ellipse cx={85} cy={72} rx={22} ry={24} fill={SKIN_TONE} />
      {/* Ear left */}
      <ellipse cx={63} cy={74} rx={4} ry={5} fill={SKIN_SHADOW} />
      {/* Ear right */}
      <ellipse cx={107} cy={74} rx={4} ry={5} fill={SKIN_SHADOW} />
    </g>
  );
}

function renderFace(face: Face, pose: Pose): React.ReactElement {
  const headTransform =
    pose === "sleeping"
      ? "translate(10,28) rotate(25,85,75)"
      : pose === "studying"
        ? "translate(0,-2)"
        : "";

  // If sleeping, override face to show closed eyes regardless of config
  if (pose === "sleeping") {
    return (
      <g data-layer="face" transform={headTransform}>
        {/* Closed eyes - horizontal lines */}
        <line x1={75} y1={72} x2={81} y2={72} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
        <line x1={89} y1={72} x2={95} y2={72} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
        {/* Peaceful mouth */}
        <path d="M82,80 Q85,82 88,80" fill="none" stroke="#1C1917" strokeWidth={1} strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g data-layer="face" transform={headTransform}>
      {/* Eyes based on face type */}
      {face === "classic" && (
        <>
          <circle cx={78} cy={70} r={2} fill="#1C1917" />
          <circle cx={92} cy={70} r={2} fill="#1C1917" />
          {/* Eye shine */}
          <circle cx={79} cy={69} r={0.7} fill="#FFFFFF" />
          <circle cx={93} cy={69} r={0.7} fill="#FFFFFF" />
          {/* Neutral mouth */}
          <path d="M82,80 Q85,82 88,80" fill="none" stroke="#1C1917" strokeWidth={1} strokeLinecap="round" />
        </>
      )}

      {face === "glasses" && (
        <>
          {/* Dot eyes */}
          <circle cx={78} cy={70} r={2} fill="#1C1917" />
          <circle cx={92} cy={70} r={2} fill="#1C1917" />
          <circle cx={79} cy={69} r={0.7} fill="#FFFFFF" />
          <circle cx={93} cy={69} r={0.7} fill="#FFFFFF" />
          {/* Glasses rects */}
          <rect x={73} y={66} width={12} height={9} rx={2} fill="none" stroke="#374151" strokeWidth={1.2} />
          <rect x={87} y={66} width={12} height={9} rx={2} fill="none" stroke="#374151" strokeWidth={1.2} />
          {/* Bridge */}
          <line x1={85} y1={70} x2={87} y2={70} stroke="#374151" strokeWidth={1} />
          {/* Mouth */}
          <path d="M82,80 Q85,82 88,80" fill="none" stroke="#1C1917" strokeWidth={1} strokeLinecap="round" />
        </>
      )}

      {face === "determined" && (
        <>
          {/* Angled brows */}
          <line x1={74} y1={65} x2={82} y2={66} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
          <line x1={96} y1={65} x2={88} y2={66} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
          {/* Intense eyes */}
          <circle cx={78} cy={70} r={2.2} fill="#1C1917" />
          <circle cx={92} cy={70} r={2.2} fill="#1C1917" />
          <circle cx={79} cy={69} r={0.8} fill="#FFFFFF" />
          <circle cx={93} cy={69} r={0.8} fill="#FFFFFF" />
          {/* Set mouth */}
          <line x1={81} y1={80} x2={89} y2={80} stroke="#1C1917" strokeWidth={1.2} strokeLinecap="round" />
        </>
      )}

      {face === "sleepy" && (
        <>
          {/* Horizontal line eyes (half closed) */}
          <line x1={75} y1={71} x2={81} y2={71} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
          <line x1={89} y1={71} x2={95} y2={71} stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" />
          {/* Small open mouth (yawn-ish) */}
          <ellipse cx={85} cy={80} rx={3} ry={2} fill="#1C1917" opacity={0.5} />
        </>
      )}

      {face === "happy" && (
        <>
          {/* Sparkle eyes (^ ^) */}
          <path d="M75,72 L78,68 L81,72" fill="none" stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M89,72 L92,68 L95,72" fill="none" stroke="#1C1917" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          {/* Big curved smile */}
          <path d="M79,78 Q85,85 91,78" fill="none" stroke="#1C1917" strokeWidth={1.2} strokeLinecap="round" />
          {/* Blush cheeks */}
          <circle cx={73} cy={76} r={3} fill="#F87171" opacity={0.25} />
          <circle cx={97} cy={76} r={3} fill="#F87171" opacity={0.25} />
        </>
      )}
    </g>
  );
}

function renderHair(hair: Hair, hairColor: HairColor, pose: Pose): React.ReactElement {
  const color = HAIR_COLORS[hairColor];
  const headTransform =
    pose === "sleeping"
      ? "translate(10,28) rotate(25,85,75)"
      : pose === "studying"
        ? "translate(0,-2)"
        : "";

  return (
    <g data-layer="hair" transform={headTransform}>
      {hair === "messy_short" && (
        <>
          {/* Main hair mass */}
          <path
            d="M63,65 Q63,46 85,44 Q107,46 107,65 Q105,55 85,52 Q65,55 63,65 Z"
            fill={color}
          />
          {/* Messy spikes */}
          <path d="M70,50 L67,42 L75,48" fill={color} />
          <path d="M85,48 L83,38 L88,46" fill={color} />
          <path d="M98,50 L101,42 L95,48" fill={color} />
        </>
      )}

      {hair === "bob" && (
        <>
          {/* Full bob shape */}
          <path
            d="M60,68 Q58,45 85,42 Q112,45 110,68 Q110,82 105,85 L103,72 Q100,55 85,52 Q70,55 67,72 L65,85 Q60,82 60,68 Z"
            fill={color}
          />
          {/* Bangs */}
          <path d="M65,60 Q75,50 85,52 Q95,50 105,60 Q100,52 85,49 Q70,52 65,60 Z" fill={color} />
        </>
      )}

      {hair === "ponytail" && (
        <>
          {/* Top hair */}
          <path
            d="M63,65 Q63,46 85,44 Q107,46 107,65 Q105,55 85,52 Q65,55 63,65 Z"
            fill={color}
          />
          {/* Ponytail going back */}
          <path
            d="M105,58 Q115,60 118,70 Q120,82 116,92 Q114,95 112,92 Q115,80 112,68 Q110,62 105,58 Z"
            fill={color}
          />
          {/* Hair tie */}
          <circle cx={108} cy={59} r={2.5} fill="#EF4444" />
        </>
      )}

      {hair === "curly" && (
        <>
          {/* Voluminous curly hair */}
          <path
            d="M58,70 Q55,42 85,38 Q115,42 112,70 Q110,55 85,50 Q60,55 58,70 Z"
            fill={color}
          />
          {/* Curl bumps */}
          <circle cx={62} cy={62} r={5} fill={color} />
          <circle cx={58} cy={70} r={4} fill={color} />
          <circle cx={108} cy={62} r={5} fill={color} />
          <circle cx={112} cy={70} r={4} fill={color} />
          <circle cx={75} cy={44} r={4} fill={color} />
          <circle cx={95} cy={44} r={4} fill={color} />
        </>
      )}

      {hair === "beanie" && (
        <>
          {/* Beanie cap */}
          <path
            d="M62,68 Q62,42 85,38 Q108,42 108,68"
            fill="#6366F1"
          />
          {/* Beanie band */}
          <rect x={62} y={62} width={46} height={6} rx={2} fill="#4F46E5" />
          {/* Pom pom */}
          <circle cx={85} cy={38} r={4} fill="#6366F1" />
          {/* Hair peeking out */}
          <path d="M62,68 Q60,75 63,78" fill={color} />
          <path d="M108,68 Q110,75 107,78" fill={color} />
        </>
      )}

      {hair === "hoodie" && (
        <>
          {/* Hood covering top of head */}
          <path
            d="M58,80 Q55,42 85,36 Q115,42 112,80 Q108,68 85,64 Q62,68 58,80 Z"
            fill="#4B5563"
          />
          {/* Hood edge */}
          <path
            d="M58,80 Q62,72 85,68 Q108,72 112,80"
            fill="none"
            stroke="#374151"
            strokeWidth={1.5}
          />
          {/* Hair peeking from under hood */}
          <path d="M66,74 Q72,70 80,72" fill={color} />
          <path d="M90,72 Q98,70 104,74" fill={color} />
        </>
      )}
    </g>
  );
}

function renderAccessory(accessory: Accessory, pose: Pose): React.ReactElement | null {
  if (accessory === "none") return null;

  const headTransform =
    pose === "sleeping"
      ? "translate(10,28) rotate(25,85,75)"
      : pose === "studying"
        ? "translate(0,-2)"
        : "";

  return (
    <g data-layer="accessory" transform={headTransform}>
      {accessory === "headphones" && (
        <>
          {/* Headband arc */}
          <path
            d="M60,62 Q60,40 85,38 Q110,40 110,62"
            fill="none"
            stroke="#374151"
            strokeWidth={3}
            strokeLinecap="round"
          />
          {/* Left ear cup */}
          <rect x={55} y={64} width={10} height={14} rx={4} fill="#374151" />
          <rect x={57} y={66} width={6} height={10} rx={3} fill="#4B5563" />
          {/* Right ear cup */}
          <rect x={105} y={64} width={10} height={14} rx={4} fill="#374151" />
          <rect x={107} y={66} width={6} height={10} rx={3} fill="#4B5563" />
        </>
      )}

      {accessory === "cat_ears" && (
        <>
          {/* Left cat ear */}
          <polygon points="66,55 60,35 76,50" fill="#F472B6" />
          <polygon points="67,53 63,40 73,50" fill="#FBCFE8" />
          {/* Right cat ear */}
          <polygon points="104,55 110,35 94,50" fill="#F472B6" />
          <polygon points="103,53 107,40 97,50" fill="#FBCFE8" />
        </>
      )}

      {accessory === "reading_glasses" && (
        <>
          {/* Thin wire circles */}
          <circle cx={78} cy={70} r={7} fill="none" stroke="#D4A574" strokeWidth={0.8} />
          <circle cx={92} cy={70} r={7} fill="none" stroke="#D4A574" strokeWidth={0.8} />
          {/* Bridge */}
          <path d="M85,70 Q85,68 87,70" fill="none" stroke="#D4A574" strokeWidth={0.8} />
          {/* Temple arms */}
          <line x1={71} y1={69} x2={63} y2={72} stroke="#D4A574" strokeWidth={0.8} />
          <line x1={99} y1={69} x2={107} y2={72} stroke="#D4A574" strokeWidth={0.8} />
        </>
      )}

      {accessory === "samurai_band" && (
        <>
          {/* Red headband */}
          <path
            d="M62,58 Q62,56 85,54 Q108,56 108,58 Q108,62 85,60 Q62,62 62,58 Z"
            fill="#DC2626"
          />
          {/* Knot trailing tails */}
          <path d="M108,58 Q115,55 120,60" fill="none" stroke="#DC2626" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M108,59 Q116,60 122,65" fill="none" stroke="#DC2626" strokeWidth={2} strokeLinecap="round" />
          {/* Center circle emblem */}
          <circle cx={85} cy={57} r={2.5} fill="#FBBF24" />
        </>
      )}
    </g>
  );
}

function renderProp(prop: Prop, pose: Pose): React.ReactElement {
  // Prop position on the desk
  const propX = pose === "sleeping" ? 45 : 70;

  return (
    <g data-layer="prop">
      {prop === "laptop" && (
        <g transform={`translate(${propX},135)`}>
          {/* Base */}
          <rect x={0} y={12} width={32} height={18} rx={1} fill="#374151" />
          {/* Screen */}
          <rect x={2} y={-8} width={28} height={20} rx={2} fill="#1F2937" />
          <rect x={4} y={-6} width={24} height={16} rx={1} fill="#60A5FA" opacity={0.3} />
          {/* Screen glow */}
          <rect x={4} y={-6} width={24} height={16} rx={1} fill="#93C5FD" opacity={0.15} />
          {/* Screen content lines */}
          <line x1={7} y1={-2} x2={22} y2={-2} stroke="#93C5FD" strokeWidth={0.8} opacity={0.5} />
          <line x1={7} y1={1} x2={18} y2={1} stroke="#93C5FD" strokeWidth={0.8} opacity={0.5} />
          <line x1={7} y1={4} x2={25} y2={4} stroke="#93C5FD" strokeWidth={0.8} opacity={0.5} />
        </g>
      )}

      {prop === "open_book" && (
        <g transform={`translate(${propX},145)`}>
          {/* Left page */}
          <path d="M0,0 L16,0 L16,14 L0,12 Z" fill="#FEFCE8" stroke="#D4CFC8" strokeWidth={0.5} />
          {/* Right page */}
          <path d="M16,0 L32,0 L32,12 L16,14 Z" fill="#FFFBEB" stroke="#D4CFC8" strokeWidth={0.5} />
          {/* Spine */}
          <line x1={16} y1={0} x2={16} y2={14} stroke="#92400E" strokeWidth={1} />
          {/* Text lines */}
          <line x1={3} y1={3} x2={13} y2={3} stroke="#D4CFC8" strokeWidth={0.5} />
          <line x1={3} y1={5.5} x2={12} y2={5.5} stroke="#D4CFC8" strokeWidth={0.5} />
          <line x1={3} y1={8} x2={14} y2={8} stroke="#D4CFC8" strokeWidth={0.5} />
          <line x1={19} y1={3} x2={29} y2={3} stroke="#D4CFC8" strokeWidth={0.5} />
          <line x1={19} y1={5.5} x2={28} y2={5.5} stroke="#D4CFC8" strokeWidth={0.5} />
          <line x1={19} y1={8} x2={30} y2={8} stroke="#D4CFC8" strokeWidth={0.5} />
        </g>
      )}

      {prop === "steaming_mug" && (
        <g transform={`translate(${propX + 6},138)`}>
          {/* Mug body */}
          <rect x={0} y={4} width={12} height={14} rx={2} fill="#7C3AED" />
          {/* Mug handle */}
          <path d="M12,7 Q18,7 18,11 Q18,15 12,15" fill="none" stroke="#7C3AED" strokeWidth={2} />
          {/* Mug rim */}
          <rect x={-1} y={3} width={14} height={2} rx={1} fill="#8B5CF6" />
          {/* Coffee surface */}
          <ellipse cx={6} cy={6} rx={5} ry={1.5} fill="#92400E" opacity={0.5} />
          {/* Steam wisps */}
          <path
            d="M3,2 Q2,-4 4,-6"
            fill="none"
            stroke="#D4CFC8"
            strokeWidth={0.8}
            opacity={0.6}
            style={{ animation: "studicon-steam 2s ease-in-out infinite" }}
          />
          <path
            d="M6,1 Q7,-5 5,-8"
            fill="none"
            stroke="#D4CFC8"
            strokeWidth={0.8}
            opacity={0.5}
            style={{ animation: "studicon-steam 2.5s ease-in-out 0.3s infinite" }}
          />
          <path
            d="M9,2 Q10,-3 8,-6"
            fill="none"
            stroke="#D4CFC8"
            strokeWidth={0.8}
            opacity={0.6}
            style={{ animation: "studicon-steam 2s ease-in-out 0.7s infinite" }}
          />
        </g>
      )}

      {prop === "notebook_pen" && (
        <g transform={`translate(${propX},144)`}>
          {/* Notebook */}
          <rect x={0} y={0} width={26} height={16} rx={1} fill="#FEFCE8" stroke="#D4CFC8" strokeWidth={0.5} />
          {/* Notebook lines */}
          <line x1={3} y1={4} x2={23} y2={4} stroke="#93C5FD" strokeWidth={0.3} opacity={0.5} />
          <line x1={3} y1={7} x2={23} y2={7} stroke="#93C5FD" strokeWidth={0.3} opacity={0.5} />
          <line x1={3} y1={10} x2={23} y2={10} stroke="#93C5FD" strokeWidth={0.3} opacity={0.5} />
          <line x1={3} y1={13} x2={23} y2={13} stroke="#93C5FD" strokeWidth={0.3} opacity={0.5} />
          {/* Margin line */}
          <line x1={7} y1={0} x2={7} y2={16} stroke="#F87171" strokeWidth={0.3} opacity={0.4} />
          {/* Written text scribbles */}
          <path d="M9,4 Q12,3 16,4" fill="none" stroke="#6B7280" strokeWidth={0.4} />
          <path d="M9,7 Q14,6 20,7" fill="none" stroke="#6B7280" strokeWidth={0.4} />
          {/* Pen */}
          <line x1={28} y1={-2} x2={18} y2={12} stroke="#1F2937" strokeWidth={1.5} strokeLinecap="round" />
          <line x1={18} y1={12} x2={17} y2={14} stroke="#F59E0B" strokeWidth={1} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function renderLamp(lamp: Lamp, pose: Pose, showLamp: boolean): React.ReactElement | null {
  if (!showLamp || lamp === "off") return null;

  const isOn = pose === "studying";
  const isDimmed = pose === "break";
  const lightOpacity = isOn ? 0.18 : isDimmed ? 0.06 : 0;

  return (
    <g data-layer="lamp">
      {lamp === "classic_pixar" && (
        <>
          {/* Lamp base */}
          <ellipse cx={30} cy={154} rx={10} ry={3} fill="#6B7280" />
          {/* Lamp arm */}
          <line x1={30} y1={154} x2={25} y2={120} stroke="#6B7280" strokeWidth={2} strokeLinecap="round" />
          <line x1={25} y1={120} x2={42} y2={108} stroke="#6B7280" strokeWidth={2} strokeLinecap="round" />
          {/* Joint circle */}
          <circle cx={25} cy={120} r={2} fill="#9CA3AF" />
          {/* Lamp head (cone) */}
          <path d="M38,104 L46,112 L36,114 Z" fill="#6B7280" />
          {/* Light cone */}
          {lightOpacity > 0 && (
            <path d="M42,110 L55,150 L28,150 Z" fill="#FCD34D" opacity={lightOpacity} />
          )}
          {/* Bulb glow */}
          {isOn && <circle cx={42} cy={112} r={2} fill="#FCD34D" opacity={0.8} />}
        </>
      )}

      {lamp === "neon_bar" && (
        <>
          {/* Wall-mounted neon bar */}
          <rect x={15} y={90} width={3} height={45} rx={1.5} fill="#7C3AED" />
          {/* Neon glow */}
          {lightOpacity > 0 && (
            <rect x={13} y={88} width={7} height={49} rx={3} fill="#A78BFA" opacity={lightOpacity * 2} />
          )}
        </>
      )}

      {lamp === "bankers_green" && (
        <>
          {/* Lamp base */}
          <ellipse cx={30} cy={154} rx={8} ry={2.5} fill="#B8860B" />
          {/* Lamp stem */}
          <rect x={28.5} y={125} width={3} height={29} fill="#B8860B" />
          {/* Green glass shade */}
          <path d="M20,120 Q25,118 30,118 Q35,118 40,120 L38,126 L22,126 Z" fill="#16A34A" opacity={0.85} />
          {/* Shade rim */}
          <line x1={20} y1={126} x2={40} y2={126} stroke="#B8860B" strokeWidth={1} />
          {/* Light cone */}
          {lightOpacity > 0 && (
            <path d="M22,126 L45,155 L15,155 Z" fill="#86EFAC" opacity={lightOpacity} />
          )}
        </>
      )}
    </g>
  );
}

function renderPoseEffects(pose: Pose): React.ReactElement | null {
  if (pose === "studying") {
    // Tiny flame/focus aura above head
    return (
      <g data-layer="effects">
        <path
          d="M83,40 Q85,32 87,40 Q86,36 85,33 Q84,36 83,40 Z"
          fill="#F59E0B"
          opacity={0.7}
          style={{ animation: "studicon-flame 1.5s ease-in-out infinite", transformOrigin: "85px 40px" }}
        />
        <path
          d="M84,38 Q85,34 86,38"
          fill="#FCD34D"
          opacity={0.5}
          style={{ animation: "studicon-flame 1.5s ease-in-out 0.3s infinite", transformOrigin: "85px 38px" }}
        />
      </g>
    );
  }

  if (pose === "break") {
    // Coffee steam wisps near character (from held mug)
    return (
      <g data-layer="effects">
        <path
          d="M116,128 Q114,120 117,114"
          fill="none"
          stroke="#D4CFC8"
          strokeWidth={0.8}
          opacity={0.5}
          style={{ animation: "studicon-steam 2.5s ease-in-out infinite" }}
        />
        <path
          d="M119,126 Q120,118 118,112"
          fill="none"
          stroke="#D4CFC8"
          strokeWidth={0.8}
          opacity={0.4}
          style={{ animation: "studicon-steam 3s ease-in-out 0.5s infinite" }}
        />
      </g>
    );
  }

  if (pose === "sleeping") {
    // Zzz bubbles floating up
    return (
      <g data-layer="effects">
        <text
          x={108}
          y={60}
          fontSize={8}
          fill="#6B7280"
          opacity={0.7}
          style={{ animation: "studicon-zzz 3s ease-out infinite" }}
        >
          z
        </text>
        <text
          x={115}
          y={50}
          fontSize={10}
          fill="#6B7280"
          opacity={0.6}
          style={{ animation: "studicon-zzz 3s ease-out 0.8s infinite" }}
        >
          Z
        </text>
        <text
          x={122}
          y={38}
          fontSize={13}
          fill="#6B7280"
          opacity={0.5}
          style={{ animation: "studicon-zzz 3s ease-out 1.6s infinite" }}
        >
          Z
        </text>
      </g>
    );
  }

  return null;
}

// ─── Main Component ──────────────────────────────────────────────────

export function StudiconRenderer({
  config,
  pose = "studying",
  size = "desk",
  className,
  showLamp = true,
}: StudiconRendererProps): React.ReactElement {
  const sizeConfig = SIZE_CONFIGS[size];
  const showFullScene = size === "desk";
  const showBust = size === "avatar";
  const showMini = size === "mini";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={sizeConfig.viewBox}
      width={sizeConfig.width}
      height={sizeConfig.height}
      className={className}
      role="img"
      aria-label="Studicon avatar"
    >
      {/* Inject keyframe animations */}
      <defs>
        <style>{KEYFRAMES_STYLE}</style>
      </defs>

      {/* Layer 1: Desk surface — desk & avatar only */}
      {showFullScene && renderDesk(config.desk)}

      {/* Layer 2: Chair — desk only */}
      {showFullScene && renderChair()}

      {/* Layer 3: Pet — desk only */}
      {showFullScene && renderPet(config.pet)}

      {/* Layer 4: Character body — desk & avatar */}
      {!showMini && renderBody(config.outfit, pose)}

      {/* Layer 5: Character head */}
      {renderHead(pose)}

      {/* Layer 6: Face */}
      {renderFace(config.face, pose)}

      {/* Layer 7: Hair */}
      {renderHair(config.hair, config.hairColor, pose)}

      {/* Layer 8: Accessory overlay */}
      {renderAccessory(config.accessory, pose)}

      {/* Layer 9: Prop on desk — desk only */}
      {showFullScene && renderProp(config.prop, pose)}

      {/* Layer 10: Lamp — desk only */}
      {showFullScene && renderLamp(config.lamp, pose, showLamp)}

      {/* Layer 11: Pose effects */}
      {(showFullScene || showBust) && renderPoseEffects(pose)}
    </svg>
  );
}
