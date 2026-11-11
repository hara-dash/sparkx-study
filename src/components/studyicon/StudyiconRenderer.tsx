import React from "react";
import {
  frameForTier,
  getStudyiconModel,
  resolveStudyiconState,
  type StudyiconModelId,
  type StudyiconPose,
  type StudyiconTier,
} from "./StudyiconModels";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string | undefined;
  pose?: StudyiconPose | undefined;
  /** Total study seconds today — scales the inner motivation aura & companion evolution stage */
  todaySeconds?: number | undefined;
  /** Optional explicit tier override (0-10) for previews & owner testing */
  forceTier?: StudyiconTier | undefined;
  size?: "desk" | "avatar" | "mini" | undefined;
  className?: string | undefined;
}

const KEYFRAME_STYLE_ID = "studyicon-pose-keyframes";

const POSE_KEYFRAMES_CSS = `
@keyframes si-sleep-breathe {
  0%, 100% { transform: translateY(5%) scale(0.95, 0.93); }
  50% { transform: translateY(3.5%) scale(0.97, 0.97); }
}
@keyframes si-zzz-rise {
  0% { opacity: 0; transform: translate(0px, 6px) scale(0.75); }
  25% { opacity: 0.95; }
  80% { opacity: 0.8; }
  100% { opacity: 0; transform: translate(6px, -16px) scale(1.15); }
}
@keyframes si-twinkle {
  0%, 100% { opacity: 0.35; transform: scale(0.9); }
  50% { opacity: 0.95; transform: scale(1.1); }
}
@media (prefers-reduced-motion: reduce) {
  .si-anim-break-sleep, .si-anim-zzz, .si-anim-twinkle {
    animation: none !important;
  }
}
`;

function ensureStudyiconKeyframes() {
  if (typeof document === "undefined") return;
  if (document.getElementById(KEYFRAME_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = KEYFRAME_STYLE_ID;
  style.textContent = POSE_KEYFRAMES_CSS;
  document.head.appendChild(style);
}

/**
 * Default YPT-style minimal empty desk + table lamp outline shown when idle / not yet studying.
 */
function EmptyDeskLampIcon({ size }: { size: "desk" | "avatar" | "mini" }) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={
        size === "mini"
          ? "h-6 w-6 text-muted-foreground/75"
          : size === "avatar"
          ? "h-12 w-12 text-muted-foreground/75"
          : "h-4/5 w-4/5 text-muted-foreground/70"
      }
      aria-hidden="true"
    >
      {/* Table lamp shade & stem on right side */}
      <path
        d="M78 24H92L96 38H74L78 24Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="85"
        y1="38"
        x2="85"
        y2="54"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Desk tabletop & crossbar */}
      <rect
        x="16"
        y="54"
        width="88"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Left & right desk legs */}
      <line
        x1="23"
        y1="62"
        x2="23"
        y2="84"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <line
        x1="97"
        y1="62"
        x2="97"
        y2="84"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function computeEffectiveTier(
  pose: StudyiconPose,
  todaySeconds: number,
  forceTier?: StudyiconTier
): StudyiconTier {
  if (pose !== "studying") return 0;
  if (forceTier !== undefined) return forceTier;
  return resolveStudyiconState(true, todaySeconds).tier;
}

function getAuraBackdropStyle(
  pose: StudyiconPose,
  tier: StudyiconTier,
  darkBackdrop?: boolean
): React.CSSProperties {
  // Active Break state: cozy sleeping / resting nap scene
  if (pose === "break") {
    return {
      background:
        "radial-gradient(circle at 50% 60%, rgba(226, 232, 240, 0.36) 0%, rgba(79, 70, 229, 0.28) 48%, rgba(15, 23, 42, 0.88) 92%)",
    };
  }

  if (darkBackdrop) {
    if (tier >= 9) {
      return {
        background:
          "radial-gradient(circle at 50% 52%, rgba(249, 115, 22, 0.42) 0%, rgba(139, 92, 246, 0.45) 45%, rgba(15, 23, 42, 0.94) 85%)",
      };
    }
    if (tier >= 6) {
      return {
        background:
          "radial-gradient(circle at 50% 52%, rgba(245, 158, 11, 0.34) 0%, rgba(49, 46, 129, 0.85) 55%, rgba(15, 23, 42, 0.95) 95%)",
      };
    }
    return {
      background:
        "radial-gradient(circle at 50% 52%, rgba(99, 102, 241, 0.36) 0%, rgba(30, 27, 75, 0.9) 62%, rgba(15, 23, 42, 0.95) 100%)",
    };
  }

  // Studying stages (still sprite + growing inner motivation aura)
  if (tier >= 9) {
    return {
      background:
        "radial-gradient(circle at 50% 56%, rgba(255, 247, 237, 0.72) 0%, rgba(251, 146, 60, 0.34) 45%, rgba(239, 68, 68, 0.22) 76%, transparent 98%)",
    };
  }
  if (tier >= 7) {
    return {
      background:
        "radial-gradient(circle at 50% 56%, rgba(255, 251, 235, 0.68) 0%, rgba(245, 158, 11, 0.3) 48%, rgba(249, 115, 22, 0.16) 76%, transparent 96%)",
    };
  }
  if (tier >= 4) {
    return {
      background:
        "radial-gradient(circle at 50% 56%, rgba(255, 250, 240, 0.62) 0%, rgba(251, 191, 36, 0.22) 52%, rgba(249, 115, 22, 0.1) 78%, transparent 96%)",
    };
  }
  return {
    background:
      "radial-gradient(circle at 50% 54%, rgba(255, 250, 242, 0.56) 0%, rgba(253, 230, 138, 0.14) 55%, transparent 88%)",
  };
}

export function StudyiconRenderer({
  modelId = "mochi_cat",
  pose = "studying",
  todaySeconds = 0,
  forceTier,
  size = "desk",
  className = "",
}: StudyiconRendererProps) {
  const model = getStudyiconModel(modelId);
  const tier = computeEffectiveTier(pose, todaySeconds, forceTier);
  const frame = pose === "studying" ? frameForTier(tier) : "normal1";
  const src = `${model.spritePath}/${frame}.webp`;

  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    ensureStudyiconKeyframes();
  }, []);

  React.useEffect(() => {
    setImgError(false);
  }, [src]);

  // Empty / Not-yet-studying / Long-stopped state: render ONLY the clean YPT empty desk & lamp outline
  if (pose === "sleeping") {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden select-none rounded-xl ${className}`}
        aria-label="Empty desk (not currently studying)"
      >
        <EmptyDeskLampIcon size={size} />
      </div>
    );
  }

  const auraStyle = getAuraBackdropStyle(pose, tier, model.darkBackdrop);
  const showBreakRestAccents = pose === "break" && size !== "mini";

  const spriteAnimStyle: React.CSSProperties | undefined =
    pose === "break"
      ? { animation: "si-sleep-breathe 3.4s ease-in-out infinite" }
      : undefined;

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden select-none rounded-xl ${className}`}
      style={auraStyle}
      aria-label={`${model.name} (${pose})`}
    >
      {/* Subtle still inner motivation fire halo behind high-tier studying companions */}
      {pose === "studying" && tier >= 4 && size !== "mini" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full"
          style={{
            background:
              tier >= 9
                ? "radial-gradient(circle, rgba(249,115,22,0.28) 0%, rgba(234,179,8,0.14) 50%, transparent 74%)"
                : tier >= 7
                ? "radial-gradient(circle, rgba(245,158,11,0.24) 0%, rgba(249,115,22,0.1) 50%, transparent 72%)"
                : "radial-gradient(circle, rgba(251,191,36,0.18) 0%, transparent 68%)",
          }}
        />
      )}

      {/* Break mode: cozy power-nap resting animation with moonlit corner & floating Zzz */}
      {showBreakRestAccents && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <span
            className="si-anim-twinkle absolute top-1.5 left-2 text-[11px] leading-none"
            style={{ animation: "si-twinkle 2.8s ease-in-out infinite" }}
          >
            🌙
          </span>
          <span
            className="si-anim-twinkle absolute bottom-2 left-2.5 text-[9px] text-indigo-200 leading-none"
            style={{ animation: "si-twinkle 3.2s ease-in-out 0.9s infinite" }}
          >
            ✦
          </span>
          <span
            className="si-anim-zzz absolute top-3 right-2.5 text-[11px] font-black text-indigo-200 drop-shadow"
            style={{ animation: "si-zzz-rise 2.4s ease-out infinite" }}
          >
            Z
          </span>
          <span
            className="si-anim-zzz absolute top-5 right-4 text-[9px] font-black text-sky-200 drop-shadow"
            style={{ animation: "si-zzz-rise 2.4s ease-out 0.85s infinite" }}
          >
            z
          </span>
        </div>
      )}

      {imgError ? (
        <span
          className={
            size === "mini"
              ? "text-base leading-none"
              : size === "avatar"
              ? "text-3xl leading-none"
              : "text-5xl leading-none"
          }
          style={spriteAnimStyle}
          role="img"
          aria-label={model.name}
        >
          {model.emoji}
        </span>
      ) : (
        <img
          src={src}
          alt={model.name}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setImgError(true)}
          style={spriteAnimStyle}
          className={`relative z-10 h-full w-full object-contain transition-opacity duration-200 ${
            size === "mini" ? "p-0.5" : "p-1"
          } ${pose === "break" ? "opacity-90 brightness-95 saturate-75 si-anim-break-sleep" : "opacity-100"}`}
        />
      )}
    </div>
  );
}
