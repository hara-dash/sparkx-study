import { useEffect, useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { useExamProfile } from "@/lib/exam-data";
import { useExamList, BUILTIN_EXAMS, type ExamListItem } from "@/lib/exam-catalog";
import {
  CalendarDays,
  Sparkles,
  Plus,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Target,
  Edit2,
  Check,
  X,
  Flag,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export interface ExtraCountdown {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  category?: string;
  tentative?: boolean;
}

const DEFAULT_EXAM_DATES: Record<string, { name: string; date: string; tentative?: boolean }[]> = {
  jee: [
    { name: "JEE Main 2027 · Session 1", date: "2027-01-20" },
    { name: "JEE Main 2027 · Session 2", date: "2027-04-01", tentative: true },
    { name: "JEE Advanced 2027", date: "2027-05-01", tentative: true },
  ],
  neet: [{ name: "NEET UG 2027", date: "2027-05-02" }],
  upsc: [{ name: "UPSC CSE Prelims 2027", date: "2027-05-23" }],
  gate: [{ name: "GATE 2027", date: "2027-02-06" }],
  cat: [{ name: "CAT 2026", date: "2026-11-29" }],
  cuet: [{ name: "CUET UG 2027", date: "2027-05-15" }],
  clat: [{ name: "CLAT UG 2027", date: "2026-12-06" }],
  bitsat: [{ name: "BITSAT 2027", date: "2027-05-20" }],
  nda: [{ name: "NDA & NA 2027", date: "2027-04-18" }],
  ca: [{ name: "CA Foundation 2027", date: "2027-01-12" }],
  ssc: [{ name: "SSC CGL 2027", date: "2027-06-15", tentative: true }],
};

function CountdownCard({
  name,
  date,
  badge,
  tentative = false,
  now,
  onDelete,
  onEditDate,
}: {
  name: string;
  date: string;
  badge?: string;
  tentative?: boolean;
  now: number;
  onDelete?: () => void;
  onEditDate?: () => void;
}) {
  const targetMs = new Date(`${date}T00:00:00+05:30`).getTime();
  const diffDays = Math.ceil((targetMs - now) / 86400000);
  const isPast = diffDays < 0;
  const isToday = diffDays === 0;
  const days = Math.max(0, diffDays);

  const formattedDate = new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div className="group relative flex items-center justify-between gap-4 rounded-2xl bg-background/80 p-4 ring-1 ring-border/70 backdrop-blur-sm transition-all hover:bg-background hover:ring-border hover:shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-extrabold text-foreground sm:text-base">{name}</p>
          {badge && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              {badge}
            </span>
          )}
          {tentative && (
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
              Tentative
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center gap-2 text-[12px] font-semibold text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3.5 text-primary" />
            {formattedDate}
          </span>
          {onEditDate && (
            <button
              onClick={onEditDate}
              title="Change target date"
              className="inline-flex items-center gap-0.5 text-xs text-muted-foreground/70 transition hover:text-foreground"
            >
              <Edit2 className="size-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="text-right" aria-label={`${days} days to go`}>
          <span className="block font-display text-4xl font-black leading-none tabular-nums text-primary md:text-5xl">
            {isPast ? "0" : days}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {isPast ? "Finished" : isToday ? "Today!" : "days to go"}
          </span>
        </div>

        {onDelete && (
          <button
            onClick={onDelete}
            aria-label={`Remove countdown for ${name}`}
            className="rounded-xl p-1.5 text-muted-foreground/50 opacity-80 transition hover:bg-destructive/10 hover:text-destructive active:scale-95 group-hover:opacity-100"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function ExamCountdown() {
  const { user } = useUser();
  const qc = useQueryClient();
  const [now, setNow] = useState(Date.now());
  const [showMoreJee, setShowMoreJee] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Edit custom date modal / inline state for primary exam
  const [editingPrimaryDate, setEditingPrimaryDate] = useState(false);
  const [primaryDateInput, setPrimaryDateInput] = useState("");

  // Add countdown form state
  const [addType, setAddType] = useState<"preset" | "custom">("preset");
  const [selectedPresetId, setSelectedPresetId] = useState("");
  const [customCountdownTitle, setCustomCountdownTitle] = useState("");
  const [customCountdownDate, setCustomCountdownDate] = useState("");

  const profile = useExamProfile(user?.id);
  const exams = useExamList();

  const selectedExamId = (profile.data?.exam_choice ?? "unselected") as string;

  // Extra countdowns stored in localStorage (max 2)
  const storageKey = `spark_extra_countdowns_${user?.id ?? "local"}`;
  const [extraCountdowns, setExtraCountdowns] = useState<ExtraCountdown[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 2);
      }
    } catch {}
    return [];
  });

  const saveExtraCountdowns = (items: ExtraCountdown[]) => {
    const capped = items.slice(0, 2);
    setExtraCountdowns(capped);
    try {
      localStorage.setItem(storageKey, JSON.stringify(capped));
    } catch {}
  };

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  // Find info about primary exam
  const catalogExam = useMemo(() => {
    return (exams.data ?? BUILTIN_EXAMS).find((e) => e.id === selectedExamId);
  }, [exams.data, selectedExamId]);

  // Primary countdown dates
  const primaryDates = useMemo(() => {
    // If user has a custom date saved for primary exam, prioritize it
    if (profile.data?.custom_exam_date) {
      return [
        {
          name: profile.data.custom_exam_name || catalogExam?.name || "Target Exam",
          date: profile.data.custom_exam_date,
          tentative: false,
        },
      ];
    }

    if (DEFAULT_EXAM_DATES[selectedExamId]) {
      return DEFAULT_EXAM_DATES[selectedExamId];
    }

    if (catalogExam?.default_date) {
      return [
        {
          name: catalogExam.name,
          date: catalogExam.default_date,
          tentative: false,
        },
      ];
    }

    return [];
  }, [selectedExamId, profile.data?.custom_exam_date, profile.data?.custom_exam_name, catalogExam]);

  // Save changes to profile primary exam
  async function savePrimaryExam(patch: {
    exam_choice?: string;
    custom_exam_name?: string | null;
    custom_exam_date?: string | null;
  }) {
    if (!user) return;
    const key = ["exam-profile", user.id];
    const prev = qc.getQueryData(key);
    qc.setQueryData(key, (old: Record<string, unknown> | null | undefined) => ({
      exam_choice: "unselected",
      custom_exam_name: null,
      custom_exam_date: null,
      ...(old ?? {}),
      ...patch,
    }));
    await supabase.rpc("ensure_profile");
    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    if (error) {
      qc.setQueryData(key, prev);
      toast.error(error.message);
    } else {
      await qc.invalidateQueries({ queryKey: key });
      await qc.invalidateQueries({ queryKey: ["exam-subjects"] });
      toast.success("Exam goal updated!");
    }
  }

  // Handle adding an extra countdown
  const handleAddExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (extraCountdowns.length >= 2) {
      toast.error("You can add at most 2 additional countdowns.");
      return;
    }

    let title = "";
    let date = "";

    if (addType === "preset") {
      const preset = (exams.data ?? BUILTIN_EXAMS).find((x) => x.id === selectedPresetId);
      if (!preset) {
        toast.error("Please choose an exam from the list");
        return;
      }
      title = preset.name;
      date = preset.default_date || customCountdownDate;
      if (!date) {
        toast.error("Please enter the exam date");
        return;
      }
    } else {
      title = customCountdownTitle.trim();
      date = customCountdownDate;
      if (!title || !date) {
        toast.error("Please enter a title and date");
        return;
      }
    }

    const newItem: ExtraCountdown = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: title,
      date: date,
      category: addType === "preset" ? "Exam" : "Personal",
    };

    saveExtraCountdowns([...extraCountdowns, newItem]);
    setAddModalOpen(false);
    setCustomCountdownTitle("");
    setCustomCountdownDate("");
    setSelectedPresetId("");
    toast.success(`Countdown for "${title}" added!`);
  };

  const removeExtra = (id: string, name: string) => {
    const updated = extraCountdowns.filter((item) => item.id !== id);
    saveExtraCountdowns(updated);
    toast.success(`Removed countdown for "${name}"`);
  };

  const totalCountdownsCount =
    (selectedExamId !== "unselected" && primaryDates.length > 0 ? 1 : 0) + extraCountdowns.length;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60 sm:p-5">
      {/* Header bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-extrabold sm:text-lg">Exam Countdown</h2>
              {selectedExamId !== "unselected" && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground">
                  {catalogExam?.name || selectedExamId.toUpperCase()}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold text-muted-foreground sm:text-xs">
              {selectedExamId !== "unselected"
                ? "Synced with your target goal · Stay focused"
                : "Select your target exam to track the finish line"}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Change / Select Exam button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPickerOpen(true)}
            className="h-8 gap-1.5 rounded-full px-3 text-xs font-bold"
          >
            <Target className="size-3.5 text-primary" />
            {selectedExamId === "unselected" ? "Select Exam" : "Change Exam"}
          </Button>

          {/* Add 2 extra countdowns button */}
          <Button
            size="sm"
            onClick={() => {
              if (extraCountdowns.length >= 2) {
                toast.info("You have reached the maximum of 2 additional countdowns.");
                return;
              }
              setAddModalOpen(true);
            }}
            disabled={extraCountdowns.length >= 2}
            className="h-8 gap-1.5 rounded-full px-3 text-xs font-bold shadow-sm"
          >
            <Plus className="size-3.5" />
            <span>Add Countdown</span>
            <span className="ml-0.5 rounded-full bg-primary-foreground/20 px-1.5 py-0.2 text-[10px] font-semibold">
              {extraCountdowns.length}/2
            </span>
          </Button>
        </div>
      </div>

      {/* Main Countdown Cards */}
      <div className="relative mt-4 space-y-2.5">
        {/* Unselected primary state */}
        {selectedExamId === "unselected" && extraCountdowns.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/50 p-6 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <Calendar className="size-6" />
            </div>
            <h3 className="mt-3 font-display text-sm font-bold sm:text-base">No Target Exam Selected</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Choose the exam you are preparing for (or add a personal milestone) to watch the countdown ticks inspire your study sessions.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                size="sm"
                onClick={() => setPickerOpen(true)}
                className="rounded-full px-4 text-xs font-bold"
              >
                Choose Exam Goal
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="rounded-full px-4 text-xs font-bold"
              >
                + Personal Countdown
              </Button>
            </div>
          </div>
        )}

        {/* Primary Exam Countdowns */}
        {selectedExamId !== "unselected" && (
          <>
            {primaryDates.length > 0 ? (
              <>
                {/* Always show primary session */}
                <CountdownCard
                  name={primaryDates[0].name}
                  date={primaryDates[0].date}
                  badge="Primary Goal"
                  tentative={primaryDates[0].tentative}
                  now={now}
                  onEditDate={() => {
                    setPrimaryDateInput(primaryDates[0].date);
                    setEditingPrimaryDate(true);
                  }}
                />

                {/* Additional sessions for multi-session exams (like JEE Main Session 2 & Adv) */}
                {primaryDates.length > 1 && (
                  <div className="space-y-2 pt-1">
                    {showMoreJee &&
                      primaryDates.slice(1).map((item) => (
                        <CountdownCard
                          key={item.name}
                          name={item.name}
                          date={item.date}
                          badge="Attempt"
                          tentative={item.tentative}
                          now={now}
                        />
                      ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-full rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground"
                      onClick={() => setShowMoreJee(!showMoreJee)}
                    >
                      {showMoreJee ? (
                        <>
                          <ChevronUp className="mr-1 size-3.5" /> Show fewer attempts
                        </>
                      ) : (
                        <>
                          <ChevronDown className="mr-1 size-3.5" /> View all sessions & attempts (
                          {primaryDates.length - 1} more)
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl bg-background/70 p-4 text-center ring-1 ring-border/60">
                <p className="text-sm font-bold text-foreground">
                  {catalogExam?.name || selectedExamId} · Date Announcement Pending
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Official date has not been released yet. You can set a target date manually:
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPrimaryDateInput(new Date().toISOString().slice(0, 10));
                    setEditingPrimaryDate(true);
                  }}
                  className="mt-3 rounded-full text-xs font-bold"
                >
                  Set Target Date
                </Button>
              </div>
            )}
          </>
        )}

        {/* User's Additional Countdowns (Up to 2) */}
        {extraCountdowns.map((item) => (
          <CountdownCard
            key={item.id}
            name={item.name}
            date={item.date}
            badge={item.category || "Personal"}
            tentative={item.tentative}
            now={now}
            onDelete={() => removeExtra(item.id, item.name)}
          />
        ))}

        {/* Helper hint if slots remain and at least one countdown is displayed */}
        {totalCountdownsCount > 0 && extraCountdowns.length < 2 && (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-border/80 px-3 py-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium">
              <Flag className="size-3.5 text-primary" />
              Need another target? You can add {2 - extraCountdowns.length} more countdown (e.g. BITSAT, Boards, or personal sprint).
            </span>
            <button
              onClick={() => setAddModalOpen(true)}
              className="font-bold text-primary transition hover:underline"
            >
              + Add
            </button>
          </div>
        )}
      </div>

      {/* Primary Exam Date Edit Dialog */}
      <Dialog open={editingPrimaryDate} onOpenChange={setEditingPrimaryDate}>
        <DialogContent className="max-w-sm rounded-3xl p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-extrabold">
              Set Target Date
            </DialogTitle>
            <DialogDescription className="text-xs">
              Customize the countdown date for your {catalogExam?.name || "exam"}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!primaryDateInput) return;
              await savePrimaryExam({ custom_exam_date: primaryDateInput });
              setEditingPrimaryDate(false);
            }}
            className="mt-3 space-y-4"
          >
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Target Date
              </label>
              <input
                type="date"
                required
                value={primaryDateInput}
                onChange={(e) => setPrimaryDateInput(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingPrimaryDate(false)}
                className="rounded-full text-xs font-bold"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="rounded-full px-4 text-xs font-bold">
                Save Target Date
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Select / Change Primary Exam Dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md rounded-3xl p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold">
              Select Your Target Exam 🎯
            </DialogTitle>
            <DialogDescription className="text-xs">
              This sets your primary syllabus, subjects, and countdown target.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
            {(exams.data ?? BUILTIN_EXAMS).map((exam) => {
              const isSelected = selectedExamId === exam.id;
              return (
                <button
                  key={exam.id}
                  onClick={async () => {
                    await savePrimaryExam({
                      exam_choice: exam.id,
                      custom_exam_name: exam.name,
                      custom_exam_date: exam.default_date,
                    });
                    setPickerOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl p-3 text-left transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/50 hover:bg-muted text-foreground"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-display text-sm font-extrabold">{exam.name}</p>
                      <span
                        className={`rounded-full px-2 py-0.2 text-[10px] font-bold ${
                          isSelected
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-background text-muted-foreground"
                        }`}
                      >
                        {exam.category}
                      </span>
                    </div>
                    {exam.default_date && (
                      <p
                        className={`mt-0.5 text-xs font-medium ${
                          isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                        }`}
                      >
                        Expected:{" "}
                        {new Date(`${exam.default_date}T00:00:00+05:30`).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    )}
                  </div>
                  {isSelected && <Check className="size-5 shrink-0" />}
                </button>
              );
            })}

            {/* Custom Option */}
            <button
              onClick={async () => {
                await savePrimaryExam({ exam_choice: "other" });
                setPickerOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-2xl p-3 text-left transition-all ${
                selectedExamId === "other"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/50 hover:bg-muted text-foreground"
              }`}
            >
              <div>
                <p className="font-display text-sm font-extrabold">Custom / Other Goal</p>
                <p
                  className={`text-xs ${
                    selectedExamId === "other"
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground"
                  }`}
                >
                  Set any personalized title & target exam date
                </p>
              </div>
              {selectedExamId === "other" && <Check className="size-5 shrink-0" />}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Additional Countdown Modal (Up to 2) */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold">
              Add Additional Countdown ⏱️
            </DialogTitle>
            <DialogDescription className="text-xs">
              Track another exam or personal goal (e.g. JEE Advanced, BITSAT, Board Exams, or Sprint). Slot {extraCountdowns.length + 1} of 2.
            </DialogDescription>
          </DialogHeader>

          {/* Type switcher */}
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setAddType("preset")}
              className={`rounded-xl py-2 text-xs font-extrabold transition-all ${
                addType === "preset"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              From Exam List
            </button>
            <button
              type="button"
              onClick={() => setAddType("custom")}
              className={`rounded-xl py-2 text-xs font-extrabold transition-all ${
                addType === "custom"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Custom / Personal
            </button>
          </div>

          <form onSubmit={handleAddExtra} className="mt-4 space-y-4">
            {addType === "preset" ? (
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Select Exam
                  </label>
                  <select
                    value={selectedPresetId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedPresetId(id);
                      const p = (exams.data ?? BUILTIN_EXAMS).find((x) => x.id === id);
                      if (p?.default_date) {
                        setCustomCountdownDate(p.default_date);
                      }
                    }}
                    required
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="">-- Choose an Exam --</option>
                    {(exams.data ?? BUILTIN_EXAMS).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={customCountdownDate}
                    onChange={(e) => setCustomCountdownDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Milestone / Exam Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CBSE 12th Board, Mock Exam #1, Semester End"
                    value={customCountdownTitle}
                    onChange={(e) => setCustomCountdownTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={customCountdownDate}
                    onChange={(e) => setCustomCountdownDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAddModalOpen(false)}
                className="rounded-full text-xs font-bold"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="rounded-full px-5 text-xs font-bold">
                Add to Countdown
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
