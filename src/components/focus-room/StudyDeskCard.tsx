/**
 * StudyDeskCard – Individual Study Pod Card for the Digital Study Hall.
 *
 * Displays the student's live animated Avatar, ticking stopwatch,
 * subject badge, and real-time study cheer reactions.
 */
import { Crown, Coffee, Moon, Flame } from "lucide-react";
import { AvatarRenderer } from "@/components/avatar/AvatarRenderer";
import {
  decodeAvatar,
  DEFAULT_AVATAR,
  type Pose,
} from "@/components/avatar/AvatarTypes";

export interface StudyDeskMember {
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  subject: string;
  started_at: string | number;
  avatar_code?: string;
  status?: "studying" | "break" | "sleeping";
  isPro?: boolean;
}

export interface StudyDeskCardProps {
  member: StudyDeskMember;
  now: number;
  onCheer?: (userId: string, emoji: string) => void;
  isOwnDesk?: boolean;
}

const CHEER_EMOJIS = ["🔥", "☕", "⏰", "💪"] as const;

function formatElapsed(startedAt: string | number, now: number): string {
  const startMs = typeof startedAt === "number" ? startedAt : Date.parse(startedAt);
  const totalSeconds = Math.max(0, Math.floor((now - startMs) / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function resolvePose(status: StudyDeskMember["status"]): Pose {
  if (status === "break") return "break";
  if (status === "sleeping") return "sleeping";
  return "studying";
}

export function StudyDeskCard({
  member,
  now,
  onCheer,
  isOwnDesk = false,
}: StudyDeskCardProps) {
  const avatarConfig = member.avatar_code
    ? decodeAvatar(member.avatar_code)
    : DEFAULT_AVATAR;

  const status = member.status ?? "studying";
  const pose = resolvePose(status);

  return (
    <div
      className={`relative flex flex-col items-center rounded-3xl bg-card border p-4 shadow-sm transition-all duration-200 hover:shadow-md ${
        isOwnDesk
          ? "border-amber-400/60 ring-2 ring-amber-400/30 bg-gradient-to-b from-amber-500/5 via-card to-card"
          : "border-border/70 hover:border-brand/40"
      }`}
    >
      {/* "Your Desk" Badge */}
      {isOwnDesk && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
          Your Desk
        </span>
      )}

      {/* Live Animated Avatar Scene */}
      <div className="w-full aspect-[4/3] max-w-[190px] flex items-center justify-center py-1">
        <AvatarRenderer
          config={avatarConfig}
          pose={pose}
          size="desk"
          className="w-full h-full"
        />
      </div>

      {/* Student Identity */}
      <div className="flex items-center gap-1.5 mt-1 max-w-full px-1">
        <span className="truncate font-display text-sm font-black text-foreground">
          {member.display_name || "Student"}
        </span>
        {member.isPro && (
          <Crown className="size-3.5 text-amber-400 fill-amber-400 shrink-0" />
        )}
      </div>

      {/* Live Status Pill & Timer */}
      <div className="flex items-center gap-1.5 text-xs mt-1">
        {status === "studying" && (
          <>
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="font-bold text-brand truncate max-w-[85px]">
              {member.subject || "Study"}
            </span>
            <span className="text-muted-foreground font-semibold">·</span>
            <span className="tabular-nums font-mono font-bold text-foreground">
              {formatElapsed(member.started_at, now)}
            </span>
          </>
        )}

        {status === "break" && (
          <>
            <Coffee className="size-3.5 text-amber-500" />
            <span className="font-bold text-amber-500">Break</span>
            <span className="text-muted-foreground font-semibold">·</span>
            <span className="tabular-nums font-mono font-bold text-muted-foreground">
              {formatElapsed(member.started_at, now)}
            </span>
          </>
        )}

        {status === "sleeping" && (
          <>
            <Moon className="size-3.5 text-muted-foreground" />
            <span className="font-semibold text-muted-foreground">Away</span>
          </>
        )}
      </div>

      {/* Quick Cheer Reaction Bar */}
      <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-border/50 w-full justify-center">
        {CHEER_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onCheer?.(member.user_id, emoji)}
            className="flex size-7 items-center justify-center rounded-xl bg-muted/60 text-xs transition-transform hover:scale-125 hover:bg-muted active:scale-90"
            aria-label={`Cheer ${emoji}`}
            title={`Cheer ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
