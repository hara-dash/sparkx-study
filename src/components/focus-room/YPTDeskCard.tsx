import { Crown, Coffee, Moon } from "lucide-react";
import { StudiconRenderer } from "@/components/studicon/StudiconRenderer";
import {
  decodeStudicon,
  DEFAULT_STUDICON,
  type Pose,
} from "@/components/studicon/StudiconTypes";

// ─── Types ───────────────────────────────────────────────────────────
export interface DeskMember {
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  subject: string;
  started_at: string | number;
  studicon_code?: string;
  status?: "studying" | "break" | "sleeping";
  isPro?: boolean;
}

export interface YPTDeskCardProps {
  member: DeskMember;
  now: number;
  onCheer?: (userId: string, emoji: string) => void;
  isOwnDesk?: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────
const CHEER_EMOJIS = ["🔥", "☕", "⏰", "💪"] as const;

function formatElapsed(startedAt: string | number, now: number): string {
  const startMs =
    typeof startedAt === "number" ? startedAt : Date.parse(startedAt);
  const totalSeconds = Math.max(0, Math.floor((now - startMs) / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function statusPose(status: DeskMember["status"]): Pose {
  switch (status) {
    case "break":
      return "break";
    case "sleeping":
      return "sleeping";
    default:
      return "studying";
  }
}

// ─── Component ───────────────────────────────────────────────────────
export function YPTDeskCard({
  member,
  now,
  onCheer,
  isOwnDesk = false,
}: YPTDeskCardProps) {
  const studiconConfig = member.studicon_code
    ? decodeStudicon(member.studicon_code)
    : DEFAULT_STUDICON;

  const pose = statusPose(member.status);
  const status = member.status ?? "studying";

  return (
    <div
      className={`relative flex flex-col items-center gap-2 rounded-3xl bg-card border shadow-sm p-4 transition-all ${
        isOwnDesk
          ? "border-2 border-amber-400/50 shadow-amber-200/20"
          : "border-border/60"
      }`}
    >
      {/* Own-desk badge */}
      {isOwnDesk && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-amber-400/90 px-2.5 py-0.5 text-[10px] font-extrabold text-foreground shadow-sm">
          Your Desk
        </span>
      )}

      {/* Studicon avatar */}
      <div className="w-full flex justify-center pt-1">
        <StudiconRenderer config={studiconConfig} pose={pose} size="desk" />
      </div>

      {/* Name row */}
      <div className="flex items-center gap-1 min-w-0 max-w-full">
        <p className="truncate text-sm font-bold text-foreground max-w-[130px]">
          {member.display_name || "Student"}
        </p>
        {member.isPro && (
          <Crown className="size-3.5 shrink-0 text-amber-500" />
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        {status === "studying" && (
          <>
            {/* Pulsing green dot */}
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-brand font-bold truncate max-w-[80px]">
              {member.subject}
            </span>
            <span className="tabular-nums text-muted-foreground font-bold">
              {formatElapsed(member.started_at, now)}
            </span>
          </>
        )}

        {status === "break" && (
          <>
            <Coffee className="size-3.5 text-amber-500" />
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
              Break
            </span>
            <span className="tabular-nums text-muted-foreground font-bold">
              {formatElapsed(member.started_at, now)}
            </span>
          </>
        )}

        {status === "sleeping" && (
          <>
            <Moon className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Away</span>
          </>
        )}
      </div>

      {/* Cheer buttons */}
      <div className="flex items-center gap-1.5 mt-1">
        {CHEER_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onCheer?.(member.user_id, emoji)}
            className="flex size-8 items-center justify-center rounded-xl bg-muted text-sm transition-transform hover:scale-110 active:scale-95"
            aria-label={`Cheer ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
