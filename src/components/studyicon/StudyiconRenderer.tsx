import React from "react";
import {
  getStudyiconModel,
  type StudyiconModelId,
  type StudyiconPose,
  type StudyiconStage,
  type StudyiconStageSpec,
} from "./StudyiconModels";
import { StudyiconStageArtwork } from "./StudyiconStageArtwork";

export interface StudyiconRendererProps {
  modelId?: StudyiconModelId | string | undefined;
  pose?: StudyiconPose | undefined;
  /** Total study seconds today — automatically evolves through Stage 1 -> 2 -> 3 -> 4 */
  todaySeconds?: number | undefined;
  /** Explicit stage override (1..4) for Store, Picker & Owner testing */
  forceStage?: StudyiconStage | undefined;
  size?: "desk" | "avatar" | "mini" | undefined;
  className?: string | undefined;
}

function computeEffectiveStage(
  pose: StudyiconPose,
  todaySeconds: number,
  forceStage?: StudyiconStage
): StudyiconStage {
  if (forceStage) return forceStage;
  if (todaySeconds >= 5 * 3600) return 4;
  if (todaySeconds >= 2 * 3600) return 3;
  if (pose === "studying" || todaySeconds > 0) return 2;
  return 1;
}

function StageVisualCanvas({
  stageSpec,
  pose,
  modelName,
}: {
  stageSpec: StudyiconStageSpec;
  pose: StudyiconPose;
  modelName: string;
}) {
  const dimClass =
    pose === "sleeping"
      ? "brightness-[0.82] saturate-[0.85]"
      : pose === "break"
      ? "brightness-[0.92] saturate-95"
      : "brightness-105 contrast-[1.04]";

  return (
    <div className={`relative w-full h-full ${dimClass} transition-all duration-500`}>
      {stageSpec.imageUrl ? (
        <img
          src={stageSpec.imageUrl}
          alt={`${modelName} - ${stageSpec.title}`}
          loading="lazy"
          className="w-full h-full object-cover object-top"
        />
      ) : stageSpec.vectorScene ? (
        <StudyiconStageArtwork scene={stageSpec.vectorScene} />
      ) : null}

      {stageSpec.overlayEffect && (
        <StudyiconStageArtwork scene={stageSpec.overlayEffect} isOverlay />
      )}
    </div>
  );
}

function StageEffectsOverlay({
  stage,
  pose,
  stageSpec,
}: {
  stage: StudyiconStage;
  pose: StudyiconPose;
  stageSpec: StudyiconStageSpec;
}) {
  if (pose === "sleeping" && stage === 1) {
    return (
      <div className="pointer-events-none absolute inset-0 bg-slate-950/25 flex items-start justify-end p-2">
        <span className="rounded-full bg-slate-900/90 border border-slate-700/80 px-2 py-0.5 text-[9px] font-black text-blue-300 shadow">
          💤 Stg 1 · 0m
        </span>
      </div>
    );
  }

  if (pose === "break") {
    return (
      <div className="pointer-events-none absolute inset-0 bg-amber-950/10 flex items-start justify-end p-2">
        <span className="rounded-full bg-amber-950/90 border border-amber-500/40 px-2 py-0.5 text-[9px] font-black text-amber-300 shadow">
          ☕ Stg {stage} · Break
        </span>
      </div>
    );
  }

  const showFoil = stage >= 2;
  const showEmbers = stage >= 3;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle bottom vignette */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

      {/* Holographic Sweep */}
      {showFoil && (
        <div
          className="spark-foil absolute -inset-y-8 -left-1/2 w-1/2 pointer-events-none"
          style={{
            background:
              stage === 4
                ? "linear-gradient(115deg, transparent 15%, rgba(250,204,21,0.34) 45%, rgba(255,255,255,0.28) 54%, rgba(249,115,22,0.25) 64%, transparent 82%)"
                : "linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.22) 48%, rgba(255,255,255,0.05) 58%, transparent 78%)",
          }}
        />
      )}

      {/* Stage 3+ & Stage 4 Rising YPT Fire Embers */}
      {showEmbers && (
        <>
          <span className="spark-ember-1 absolute bottom-2 left-[16%] size-1.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
          <span className="spark-ember-2 absolute bottom-1 left-[48%] size-2 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]" />
          <span className="spark-ember-3 absolute bottom-3 left-[78%] size-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" />
          {stage === 4 && (
            <span className="spark-ember-4 absolute bottom-2 left-[32%] size-2 rounded-full bg-red-400 shadow-[0_0_10px_#f87171]" />
          )}
        </>
      )}

      {/* Stage Rank Pill */}
      <div className="absolute top-1.5 right-1.5">
        {stage === 4 ? (
          <span className="rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md flex items-center gap-0.5">
            👑 Stg 4 · 5h+
          </span>
        ) : stage === 3 ? (
          <span className="rounded-full bg-gradient-to-r from-orange-600 to-amber-500 text-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md">
            🔥 Stg 3 · 2h+
          </span>
        ) : stage === 2 ? (
          <span className="rounded-full bg-slate-900/85 border border-white/20 text-sky-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow">
            ⚡ Stg 2 · {stageSpec.hoursLabel.split("·")[0]}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function StudyiconRenderer({
  modelId = "lumen_scholar",
  pose = "studying",
  todaySeconds = 0,
  forceStage,
  size = "desk",
  className = "",
}: StudyiconRendererProps) {
  const model = getStudyiconModel(modelId);
  const effectiveStage = computeEffectiveStage(pose, todaySeconds, forceStage);
  const stageSpec = model.stages[effectiveStage - 1] ?? model.stages[0];

  const isStudying = pose === "studying";
  const hasSpinningHalo = isStudying && effectiveStage === 4;

  if (size === "mini") {
    return (
      <div
        className={`relative size-full rounded-full overflow-hidden p-[2px] ${className}`}
        style={{
          background: isStudying ? model.themeColor : "#475569",
          boxShadow: isStudying ? `0 0 10px ${model.glowColor}` : "none",
        }}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-slate-950">
          <StageVisualCanvas stageSpec={stageSpec} pose={pose} modelName={model.name} />
        </div>
      </div>
    );
  }

  if (size === "avatar") {
    return (
      <div
        className={`relative w-full h-full rounded-2xl overflow-hidden p-[2px] bg-gradient-to-br ${
          isStudying || effectiveStage > 1
            ? model.auraGradient
            : "from-slate-600 to-slate-800"
        } ${className}`}
        style={{
          boxShadow: isStudying ? `0 4px 16px -2px ${model.glowColor}` : "none",
        }}
      >
        {hasSpinningHalo && (
          <div
            className="spark-aura-ring absolute -inset-4 opacity-95"
            style={{
              background:
                "conic-gradient(from 0deg, #facc15, #f97316, #a855f7, #22d3ee, #facc15)",
            }}
          />
        )}
        <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-slate-950">
          <StageVisualCanvas stageSpec={stageSpec} pose={pose} modelName={model.name} />
          <StageEffectsOverlay stage={effectiveStage} pose={pose} stageSpec={stageSpec} />
        </div>
      </div>
    );
  }

  // Full Collector Card View ("desk")
  return (
    <div
      className={`relative w-full h-full rounded-2xl overflow-hidden p-[2.5px] transition-all duration-300 bg-gradient-to-br ${
        pose === "sleeping" && effectiveStage === 1
          ? "from-slate-700 via-slate-800 to-slate-900"
          : pose === "break"
          ? "from-amber-500/60 via-stone-700 to-amber-700/60"
          : model.auraGradient
      } ${className}`}
      style={{
        boxShadow: isStudying
          ? effectiveStage >= 3
            ? `0 0 24px -2px ${model.glowColor}`
            : `0 6px 18px -4px ${model.glowColor}`
          : "none",
      }}
    >
      {/* Spinning Halo Rim for Stage 4 Inferno Ascension */}
      {hasSpinningHalo && (
        <div
          className="spark-aura-ring absolute -inset-6 opacity-95"
          style={{
            background:
              "conic-gradient(from 0deg, #facc15, #f97316, #ef4444, #a855f7, #facc15)",
          }}
        />
      )}

      <div className="relative w-full h-full rounded-[13.5px] overflow-hidden bg-slate-950">
        <StageVisualCanvas stageSpec={stageSpec} pose={pose} modelName={model.name} />
        <StageEffectsOverlay stage={effectiveStage} pose={pose} stageSpec={stageSpec} />

        {/* Subtle Bottom Stage Nameplate */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-black tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            {model.emoji} {stageSpec.title}
          </span>
          <span
            className="shrink-0 rounded-md px-1.5 py-0.2 text-[8px] font-black uppercase tracking-wider text-white/95 bg-black/60 border border-white/15 backdrop-blur-xs"
            style={{ borderColor: `${model.rarityColor}66` }}
          >
            {model.rarity}
          </span>
        </div>
      </div>
    </div>
  );
}
