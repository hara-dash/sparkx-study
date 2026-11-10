import React from "react";
import { Flame } from "lucide-react";
import { Bubble } from "@/components/AppShell";
import { initials, formatDuration } from "@/lib/auth";
import { StudyiconRenderer } from "./StudyiconRenderer";
import { resolveStudyiconState } from "./StudyiconModels";

export interface CircleDeskMember {
  user_id: string;
  display_name: string;
  avatar_url?: string | null | undefined;
  color?: string | null | undefined;
  studyicon_model?: string | undefined;
  isStudying: boolean;
  subject?: string | undefined;
  sessionMinutes?: number | undefined;
  todaySeconds?: number | undefined;
}

export function CircleDeskCard({ member }: { member: CircleDeskMember }) {
  const effectiveTodaySeconds =
    (member.todaySeconds || 0) + (member.isStudying ? (member.sessionMinutes || 0) * 60 : 0);

  const { pose, tier, label, emoji } = resolveStudyiconState(
    member.isStudying,
    effectiveTodaySeconds
  );
  const modelId = member.studyicon_model || "mochi_cat";

  const sessionClock = member.sessionMinutes
    ? member.sessionMinutes >= 60
      ? `${Math.floor(member.sessionMinutes / 60)}h ${member.sessionMinutes % 60}m`
      : `${member.sessionMinutes}m`
    : null;

  const cardThemeClass = !member.isStudying
    ? pose === "sleeping"
      ? "bg-muted/30 border-border/50 opacity-85 hover:opacity-100"
      : "bg-card/90 border-amber-500/25 hover:border-amber-500/50"
    : tier === 3
    ? "bg-gradient-to-b from-amber-500/10 via-card to-purple-500/10 border-amber-500/70 shadow-md ring-1 ring-amber-400/50"
    : tier === 2
    ? "bg-gradient-to-b from-orange-500/10 via-card to-amber-500/5 border-orange-500/60 shadow-md ring-1 ring-orange-400/40"
    : "bg-gradient-to-b from-card via-card to-brand/5 border-brand/50 shadow-md ring-1 ring-brand/30";

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border transition-all duration-300 p-3.5 flex flex-col justify-between ${cardThemeClass}`}
    >
      {/* Top Header: Student Profile & Status */}
      <div className="flex items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <Bubble
              label={initials(member.display_name)}
              color={member.color ?? "brand"}
              src={member.avatar_url}
              size="sm"
            />
            {member.isStudying && (
              <span
                className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card animate-pulse ${
                  tier === 3
                    ? "bg-amber-400"
                    : tier === 2
                    ? "bg-orange-500"
                    : "bg-emerald-500"
                }`}
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-display text-xs font-black text-foreground truncate">
              {member.display_name}
            </p>
            {member.isStudying ? (
              <span className="inline-block text-[10px] font-bold text-brand truncate max-w-[110px]">
                📚 {member.subject || "Studying"}
              </span>
            ) : pose === "break" ? (
              <span className="inline-block text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                ☕ On break
              </span>
            ) : (
              <span className="inline-block text-[10px] font-semibold text-muted-foreground">
                💤 Sleeping
              </span>
            )}
          </div>
        </div>

        {/* Live Timer or Total Today */}
        <div className="text-right shrink-0">
          {member.isStudying ? (
            <div
              className={`flex items-center gap-1 font-mono text-xs font-black px-2 py-0.5 rounded-full ${
                tier === 3
                  ? "text-amber-600 dark:text-amber-400 bg-amber-500/15"
                  : tier === 2
                  ? "text-orange-600 dark:text-orange-400 bg-orange-500/15"
                  : "text-brand bg-brand/10"
              }`}
            >
              <Flame className="size-3 fill-current" />
              <span>{sessionClock ?? "0m"}</span>
            </div>
          ) : (
            <span className="text-[10px] font-bold text-muted-foreground">
              {member.todaySeconds ? formatDuration(member.todaySeconds) : "0m"}
            </span>
          )}
        </div>
      </div>

      {/* Center: The Visual Studyicon Desk Model */}
      <div className="relative my-1 w-full aspect-square max-h-[145px] flex items-center justify-center">
        <StudyiconRenderer
          modelId={modelId}
          pose={pose}
          todaySeconds={effectiveTodaySeconds}
          size="desk"
          className="w-full h-full object-contain filter drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* Bottom Status Plaque */}
      <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] z-10">
        <span
          className={`font-bold ${
            tier === 3
              ? "text-amber-600 dark:text-amber-400"
              : tier === 2
              ? "text-orange-600 dark:text-orange-400"
              : member.isStudying
              ? "text-brand"
              : pose === "break"
              ? "text-amber-600/80 dark:text-amber-400/80"
              : "text-muted-foreground"
          }`}
        >
          {emoji} {label}
        </span>
        <span className="font-mono font-bold text-foreground">
          {formatDuration(effectiveTodaySeconds)}
        </span>
      </div>
    </div>
  );
}
