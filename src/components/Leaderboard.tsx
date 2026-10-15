import { ArrowDown, ArrowRight, ArrowUp, CalendarDays } from "lucide-react";
import { Bubble } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { formatDuration, initials } from "@/lib/auth";
import type { LeaderRow, Period } from "@/lib/stats";

export function PeriodTabs({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const opts: { v: Period; l: string }[] = [
    { v: "today", l: "Today" },
    { v: "week", l: "This week" },
    { v: "month", l: "This month" },
  ];
  return (
    <div
      className="flex gap-1 rounded-2xl bg-card p-1"
      role="group"
      aria-label="Leaderboard period"
    >
      {opts.map((o) => (
        <Button
          key={o.v}
          size="sm"
          variant={value === o.v ? "default" : "ghost"}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className="h-9 flex-1 rounded-xl px-2 text-xs font-extrabold"
        >
          {o.l}
        </Button>
      ))}
    </div>
  );
}

const medals = ["1", "2", "3"];

function Movement({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null) return <span className="text-[10px] font-bold text-ink/35">new</span>;
  if (previous > current)
    return (
      <span
        aria-label={`Up ${previous - current}`}
        className="flex items-center text-[10px] font-extrabold text-brand"
      >
        <ArrowUp className="size-3" />
        {previous - current}
      </span>
    );
  if (previous < current)
    return (
      <span
        aria-label={`Down ${current - previous}`}
        className="flex items-center text-[10px] font-extrabold text-ink/40"
      >
        <ArrowDown className="size-3" />
        {current - previous}
      </span>
    );
  return (
    <span aria-label="No rank change" className="text-ink/35">
      <ArrowRight className="size-3" />
    </span>
  );
}

export function LeaderList({ rows, meId }: { rows: LeaderRow[]; meId?: string | undefined }) {
  if (rows.length === 0)
    return (
      <p className="rounded-3xl bg-card p-4 text-[13px] font-semibold text-ink/50">
        Nobody has studied yet. Start a session and take first place.
      </p>
    );
  const top = rows.slice(0, 3);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.2fr)] lg:items-start">
      <div className="grid grid-cols-3 items-end gap-2 rounded-3xl bg-card p-3 md:p-4">
        {[top[1], top[0], top[2]].map((r, i) =>
          r ? (
            <div
              key={r.userId}
              className={`flex flex-col items-center rounded-2xl bg-cream p-3 text-center ${
                i === 1 ? "pb-5 ring-2 ring-brand" : ""
              }`}
            >
              <span
                className={`mb-2 grid size-6 place-items-center rounded-full text-xs font-extrabold ${i === 1 ? "bg-accent text-ink" : "bg-card text-ink/55"}`}
              >
                {medals[i === 1 ? 0 : i === 0 ? 1 : 2]}
              </span>
              <div className={i === 1 ? "rounded-full ring-4 ring-brand/30" : ""}>
                <Bubble label={initials(r.name)} color={r.color} src={r.avatar} />
              </div>
              <p className="mt-1 w-full truncate text-[12px] font-extrabold">{r.name}</p>
              <p className="text-[11px] font-bold text-brand">✦ {r.sparks}</p>
              <p className="text-[10px] font-bold tabular-nums text-ink/45">
                {formatDuration(r.seconds)}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[9px] font-bold text-ink/40">
                <CalendarDays className="size-3" />
                {r.studyDays} days
              </p>
            </div>
          ) : (
            <div key={i} />
          ),
        )}
      </div>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div
            key={r.userId}
            className={`flex items-center gap-2.5 rounded-3xl bg-card p-3 ${
              r.userId === meId ? "ring-2 ring-brand" : ""
            }`}
          >
            <span className="w-5 font-display text-[13px] font-bold text-ink/40">{i + 1}</span>
            <Movement current={i + 1} previous={r.previousRank} />
            <Bubble label={initials(r.name)} color={r.color} size="sm" src={r.avatar} />
            <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold">
              {r.name}
              {r.userId === meId && <span className="text-ink/40"> (you)</span>}
            </span>
            <span className="hidden text-[10px] font-bold text-ink/40 sm:inline">
              {r.studyDays} days
            </span>
            {r.flame > 0 && <span className="text-[11px] font-bold">🔥{r.flame}</span>}
            <span className="w-14 text-right text-[11px] font-bold tabular-nums text-ink/50">
              {formatDuration(r.seconds)}
            </span>
            <span className="w-12 text-right text-[12px] font-extrabold text-brand">
              ✦{r.sparks}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
