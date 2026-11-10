import React from "react";
import {
  getStudyiconModel,
  type CardFxType,
  type StudyiconModelId,
  type StudyiconPose,
  type StudyiconTier,
} from "./StudyiconModels";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string | undefined;
  pose?: StudyiconPose | undefined;
  /** Total study seconds today — scales visual aura across <2h, 2h+ Overdrive, 5h+ Ascended */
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

function CardFxOverlay({
  fxType,
  pose,
  tier,
}: {
  fxType: CardFxType;
  pose: StudyiconPose;
  tier: StudyiconTier;
}) {
  if (pose === "sleeping") {
    return (
      <div className="pointer-events-none absolute inset-0 bg-slate-950/45 flex items-start justify-end p-2">
        <span className="rounded-full bg-slate-900/85 border border-slate-700/80 px-2 py-0.5 text-[10px] font-black text-blue-300 shadow">
          💤 Idle
        </span>
      </div>
    );
  }

  if (pose === "break") {
    return (
      <div className="pointer-events-none absolute inset-0 bg-amber-950/15 flex items-start justify-end p-2">
        <span className="rounded-full bg-amber-950/85 border border-amber-500/40 px-2 py-0.5 text-[10px] font-black text-amber-300 shadow">
          ☕ Break
        </span>
      </div>
    );
  }

  const showFoil =
    tier === 3 ||
    fxType === "holy_prism" ||
    fxType === "soul_wisps" ||
    fxType === "cyber_matrix" ||
    fxType === "phoenix_blaze" ||
    fxType === "celestial_halo" ||
    fxType === "shadow_moon" ||
    fxType === "arcane_runes";

  const showEmbers =
    tier >= 2 ||
    fxType === "crimson_flames" ||
    fxType === "phoenix_blaze" ||
    fxType === "soul_wisps";

  const emberColor =
    fxType === "soul_wisps"
      ? "bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
      : fxType === "shadow_moon"
      ? "bg-purple-400 shadow-[0_0_8px_#c084fc]"
      : fxType === "celestial_halo"
      ? "bg-amber-200 shadow-[0_0_8px_#fde047]"
      : "bg-orange-400 shadow-[0_0_8px_#fb923c]";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle bottom vignette so crest stands cleanly */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

      {/* Holographic Diagonal Foil Sweep */}
      {showFoil && (
        <div
          className="spark-foil absolute -inset-y-8 -left-1/2 w-1/2 pointer-events-none"
          style={{
            background:
              fxType === "celestial_halo"
                ? "linear-gradient(115deg, transparent 15%, rgba(232,121,249,0.28) 42%, rgba(250,204,21,0.34) 52%, rgba(56,189,248,0.25) 62%, transparent 80%)"
                : "linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.26) 48%, rgba(255,255,255,0.06) 58%, transparent 78%)",
          }}
        />
      )}

      {/* Cyber Scanline Beam */}
      {fxType === "cyber_matrix" && (
        <div className="spark-scanline absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent" />
      )}

      {/* Drifting Sakura Petals */}
      {fxType === "sakura_steel" && (
        <>
          <span className="spark-petal-1 absolute top-2 left-4 size-2 rounded-tl-full rounded-br-full bg-pink-300/90 shadow-xs" />
          <span className="spark-petal-2 absolute top-1 left-1/2 size-2.5 rounded-tl-full rounded-br-full bg-rose-300/85 shadow-xs" />
        </>
      )}

      {/* Twinkling Arcane / Star / Dust Motes */}
      {(fxType === "amber_dust" ||
        fxType === "arcane_runes" ||
        fxType === "celestial_halo" ||
        fxType === "holy_prism" ||
        tier === 3) && (
        <>
          <span className="spark-twinkle-1 absolute top-4 left-4 text-xs text-yellow-200 drop-shadow">
            ✦
          </span>
          <span className="spark-twinkle-2 absolute top-8 right-5 text-[10px] text-cyan-200 drop-shadow">
            ✦
          </span>
        </>
      )}

      {/* Rising Fire Embers / Soul Wisps (For flame/reaper cards OR any 2h+/5h+ milestone!) */}
      {showEmbers && (
        <>
          <span className={`spark-ember-1 absolute bottom-2 left-[18%] size-1.5 rounded-full ${emberColor}`} />
          <span className={`spark-ember-2 absolute bottom-1 left-[48%] size-2 rounded-full ${emberColor}`} />
          <span className={`spark-ember-3 absolute bottom-3 left-[76%] size-1.5 rounded-full ${emberColor}`} />
          {tier >= 2 && (
            <span className={`spark-ember-4 absolute bottom-2 left-[34%] size-2 rounded-full ${emberColor}`} />
          )}
        </>
      )}

      {/* Top-Right Study Hour Escalation Crest */}
      {tier === 3 ? (
        <span className="absolute top-1.5 right-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md flex items-center gap-0.5">
          👑 5h+
        </span>
      ) : tier === 2 ? (
        <span className="absolute top-1.5 right-1.5 rounded-full bg-gradient-to-r from-orange-600 to-amber-500 text-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md">
          🔥 2h+
        </span>
      ) : null}
    </div>
  );
}

export function StudyiconRenderer({
  modelId = "lumen_scholar",
  pose = "studying",
  todaySeconds = 0,
  forceTier,
  size = "desk",
  className = "",
}: StudyiconRendererProps) {
  const model = getStudyiconModel(modelId);
  const tier = computeEffectiveTier(pose, todaySeconds, forceTier);

  const isStudying = pose === "studying";
  const hasSpinningHalo =
    isStudying &&
    (tier === 3 || model.fxType === "phoenix_blaze" || model.fxType === "celestial_halo");

  if (size === "mini") {
    return (
      <div
        className={`relative size-full rounded-full overflow-hidden p-[2px] ${className}`}
        style={{
          background: isStudying ? model.themeColor : "#475569",
          boxShadow: isStudying ? `0 0 10px ${model.glowColor}` : "none",
        }}
      >
        <img
          src={model.imageUrl}
          alt={model.name}
          loading="lazy"
          className={`w-full h-full rounded-full object-cover object-top ${
            pose === "sleeping" ? "brightness-[0.6] saturate-50" : ""
          }`}
        />
      </div>
    );
  }

  if (size === "avatar") {
    return (
      <div
        className={`relative w-full h-full rounded-2xl overflow-hidden p-[2px] bg-gradient-to-br ${
          isStudying ? model.auraGradient : "from-slate-600 to-slate-800"
        } ${className}`}
        style={{
          boxShadow: isStudying ? `0 4px 16px -2px ${model.glowColor}` : "none",
        }}
      >
        {hasSpinningHalo && (
          <div
            className="spark-aura-ring absolute -inset-4 opacity-90"
            style={{
              background:
                "conic-gradient(from 0deg, #facc15, #f97316, #a855f7, #22d3ee, #facc15)",
            }}
          />
        )}
        <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-slate-950">
          <img
            src={model.imageUrl}
            alt={model.name}
            loading="lazy"
            className={`w-full h-full object-cover object-top transition duration-300 ${
              pose === "sleeping"
                ? "brightness-[0.55] saturate-50"
                : pose === "break"
                ? "brightness-90 saturate-90"
                : "brightness-105 contrast-[1.03]"
            }`}
          />
          <CardFxOverlay fxType={model.fxType} pose={pose} tier={tier} />
        </div>
      </div>
    );
  }

  // Full Collector Card View ("desk")
  return (
    <div
      className={`relative w-full h-full rounded-2xl overflow-hidden p-[2.5px] transition-all duration-300 bg-gradient-to-br ${
        pose === "sleeping"
          ? "from-slate-700 via-slate-800 to-slate-900"
          : pose === "break"
          ? "from-amber-500/50 via-stone-700 to-amber-700/50"
          : model.auraGradient
      } ${className}`}
      style={{
        boxShadow: isStudying
          ? tier >= 2
            ? `0 0 22px -2px ${model.glowColor}`
            : `0 6px 18px -4px ${model.glowColor}`
          : "none",
      }}
    >
      {/* Spinning Halo Rim for Legendary / VIP / 5h+ Ascended */}
      {hasSpinningHalo && (
        <div
          className="spark-aura-ring absolute -inset-6 opacity-90"
          style={{
            background:
              model.fxType === "celestial_halo"
                ? "conic-gradient(from 0deg, #e879f9, #facc15, #38bdf8, #a855f7, #e879f9)"
                : "conic-gradient(from 0deg, #facc15, #f97316, #ef4444, #facc15, #fbbf24)",
          }}
        />
      )}

      {/* Inner Art Canvas */}
      <div className="relative w-full h-full rounded-[13.5px] overflow-hidden bg-slate-950">
        <img
          src={model.imageUrl}
          alt={model.name}
          loading="lazy"
          className={`w-full h-full object-cover object-top transition-all duration-500 ${
            pose === "sleeping"
              ? "brightness-[0.58] saturate-[0.45]"
              : pose === "break"
              ? "brightness-90 saturate-[0.88]"
              : "brightness-105 contrast-[1.04]"
          }`}
        />

        {/* Animated Foil / Fire / Matrix / Rune Overlay */}
        <CardFxOverlay fxType={model.fxType} pose={pose} tier={tier} />

        {/* Subtle Bottom Collector Nameplate */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-black tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            {model.emoji} {model.name}
          </span>
          <span
            className="shrink-0 rounded-md px-1.5 py-0.2 text-[8px] font-black uppercase tracking-wider text-white/95 bg-black/55 border border-white/15 backdrop-blur-xs"
            style={{ borderColor: `${model.rarityColor}66` }}
          >
            {model.rarity}
          </span>
        </div>
      </div>
    </div>
  );
}
