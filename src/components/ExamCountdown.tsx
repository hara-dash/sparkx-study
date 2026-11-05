import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { useExamProfile } from "@/lib/exam-data";
import { useExamList } from "@/lib/exam-catalog";
import { CalendarDays, ChevronDown, ChevronUp, Sparkles } from "lucide-react";

type Exam = string;
const dates = {
  jee: [
    { name: "JEE Main 2027 · Session 1", date: "2027-01-20" },
    { name: "JEE Main 2027 · Session 2", date: "2027-04-01", tentative: true },
    { name: "JEE Advanced 2027", date: "2027-05-01", tentative: true },
  ],
  neet: [{ name: "NEET 2027", date: "2027-05-02" }],
};
function Countdown({
  name,
  date,
  tentative = false,
  now,
}: {
  name: string;
  date: string;
  tentative?: boolean;
  now: number;
}) {
  const days = Math.max(
    0,
    Math.ceil((new Date(`${date}T00:00:00+05:30`).getTime() - now) / 86400000),
  );
  const d = new Date(`${date}T00:00:00+05:30`);
  return (
    <div className="flex items-end justify-between gap-4 rounded-2xl bg-background/75 p-4 ring-1 ring-border/70">
      <div className="min-w-0">
        <p className="text-sm font-extrabold leading-tight">{name}</p>
        <p className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
          <CalendarDays className="size-3.5" />
          {d.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          })}
          {tentative ? " · tentative" : ""}
        </p>
      </div>
      <p className="shrink-0 text-right" aria-label={`${days} days to go`}>
        <span className="block font-display text-4xl font-semibold leading-none tabular-nums text-primary md:text-5xl">
          {days}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          days to go
        </span>
      </p>
    </div>
  );
}
export function ExamCountdown() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [now, setNow] = useState(Date.now());
  const [more, setMore] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDate, setCustomDate] = useState("");
  const profile = useExamProfile(user?.id);
  const selected = (profile.data?.exam_choice ?? "unselected") as Exam;
  const exams = useExamList();
  const catalogExam = ["unselected", "jee", "neet", "other"].includes(selected) ? null : exams.data?.find((e) => e.id === selected);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  async function save(patch: {
    exam_choice?: Exam;
    custom_exam_name?: string | null;
    custom_exam_date?: string | null;
  }) {
    if (!user) return;
    if (patch.exam_choice === "unselected") { setCustomName(""); setCustomDate(""); setMore(false); }
    const key = ["exam-profile", user.id];
    const prev = qc.getQueryData(key);
    qc.setQueryData(key, (old: Record<string, unknown> | null | undefined) => ({
      exam_choice: "unselected",
      custom_exam_name: null,
      custom_exam_date: null,
      ...(old ?? {}),
      ...patch,
    }));
    // Profiles are created by ensure_profile; students may only update their own row.
    await supabase.rpc("ensure_profile");
    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    if (error) {
      qc.setQueryData(key, prev);
      toast.error(error.message);
    } else await qc.invalidateQueries({ queryKey: key });
  }
  return (
    <section className="relative overflow-hidden rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60">
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-primary" />
          <div>
            <h2 className="font-display text-base">Your exam countdown</h2>
            <p className="text-[11px] font-semibold text-muted-foreground">
              A clear finish line for your focus
            </p>
          </div>
        </div>
      </div>
      <div
        role="tablist"
        aria-label="Exam"
        className="relative mt-3 grid grid-cols-3 gap-1 rounded-full bg-muted p-1"
      >
        {(["jee", "neet", "other"] as const).map((exam) => (
          <button
            key={exam}
            role="tab"
            aria-selected={selected === exam}
            onClick={() =>
              selected === exam
                ? save({ exam_choice: "unselected", custom_exam_name: null, custom_exam_date: null })
                : save({ exam_choice: exam })
            }
            title={selected === exam ? "Tap again to clear" : undefined}
            className={`rounded-full py-2 text-sm font-extrabold transition active:scale-95 ${selected === exam ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            {exam === "other" ? "Custom" : exam.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="relative mt-3 space-y-2">
        {selected === "jee" &&
          dates.jee.map((item) => <Countdown key={item.name} {...item} now={now} />)}
        {selected === "neet" && (
          <>
            {dates.neet.map((item) => (
              <Countdown key={item.name} {...item} now={now} />
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setMore(!more)}
            >
              {more ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              {more ? "Show less" : "View more"}
            </Button>
            {more && <Countdown name="JEE Main 2027 · Session 1" date="2027-01-20" now={now} />}
          </>
        )}
        {selected === "other" && (
          <>
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (customName.trim() && customDate)
                  save({ custom_exam_name: customName.trim(), custom_exam_date: customDate });
              }}
            >
              <input
                aria-label="Exam name"
                required
                placeholder="Your exam"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background p-2.5 text-sm"
              />
              <input
                aria-label="Exam date"
                required
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="rounded-xl border border-border bg-background p-2.5 text-sm"
              />
              <Button type="submit" className="rounded-full">
                Save date
              </Button>
            </form>
            {profile.data?.custom_exam_date && (
              <Countdown
                name={profile.data.custom_exam_name || "Your exam"}
                date={profile.data.custom_exam_date}
                now={now}
              />
            )}
          </>
        )}
        {catalogExam && (profile.data?.custom_exam_date || catalogExam.default_date ? (
          <Countdown name={catalogExam.name} date={(profile.data?.custom_exam_date || catalogExam.default_date)!} now={now} />
        ) : (
          <p className="rounded-2xl bg-background/75 p-3 text-sm text-muted-foreground">{catalogExam.name} · date not announced yet.</p>
        ))}
        {selected === "unselected" && (
          <p className="rounded-2xl bg-background/75 p-3 text-sm text-muted-foreground">
            Choose an exam to see the days ahead.
          </p>
        )}
      </div>
    </section>
  );
}
