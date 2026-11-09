import React from "react";
import { Flame, Clock, Coffee, Sparkles } from "lucide-react";
import { Bubble } from "@/components/AppShell";
import { initials, formatDuration } from "@/lib/auth";
import { StudyiconRenderer } from "./StudyiconRenderer";
import { type StudyiconPose } from "./StudyiconModels";

export interface CircleDeskMember {
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  color?: string | null;
  studyicon_model?: string;
  isStudying: boolean;
  subject?: string;
  sessionMinutes?: number;
  todaySeconds?: number;
}

export function CircleDeskCard({ member }: { member: CircleDeskMember }) {
  const pose: StudyiconPose = member.isStudying ? "studying" : "break";
  const modelId = member.studyicon_model || "mochi_cat";

  const sessionClock = member.sessionMinutes
    ? member.sessionMinutes >= 60
      ? `${Math.floor(member.sessionMinutes / 60)}h ${member.sessionMinutes % 60}m`
      : `${member.sessionMinutes}m`
    : null;

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border transition-all duration-300 p-3.5 flex flex-col justify-between ${
        member.isStudying
          ? "bg-gradient-to-b from-card via-card to-brand/5 border-brand/50 shadow-md ring-1 ring-brand/30"
          : "bg-card/80 border-border/70 hover:border-border"
      }`}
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
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card animate-pulse" />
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
            ) : (
              <span className="inline-block text-[10px] font-semibold text-muted-foreground">
                ☕ On break
              </span>
            )}
          </div>
        </div>

        {/* Live Timer or Total Today */}
        <div className="text-right shrink-0">
          {member.isStudying ? (
            <div className="flex items-center gap-1 font-mono text-xs font-black text-brand bg-brand/10 px-2 py-0.5 rounded-full">
              <Flame className="size-3 fill-brand text-brand" />
              <span>{sessionClock}</span>
            </div>
          ) : (
            <span className="text-[10px] font-bold text-muted-foreground">
              {member.todaySeconds ? formatDuration(member.todaySeconds) : "0m"}
            </span>
          )}
        </div>
      </div>

      {/* Center: The Visual Studyicon Desk Model */}
      <div className="relative my-1 w-full aspect-square max-h-[140px] flex items-center justify-center">
        <StudyiconRenderer
          modelId={modelId}
          pose={pose}
          size="desk"
          className="w-full h-full object-contain filter drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
        />

        {/* Floating study sparkles if actively studying */}
        {member.isStudying && (
          <span className="absolute top-1 right-2 size-2 rounded-full bg-amber-400 animate-ping opacity-75" />
        )}
      </div>

      {/* Bottom Status Plaque */}
      <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] z-10">
        <span className="text-muted-foreground font-semibold">
          {member.isStudying ? "Focusing right now" : "Today's Study"}
        </span>
        <span className="font-mono font-bold text-foreground">
          {formatDuration(member.todaySeconds || 0)}
        </span>
      </div>
    </div>
  );
}
