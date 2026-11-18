import { PremiumGate, useIsPremium } from "@/components/PremiumGate";
import { SparkPrepEngine } from "@/components/SparkPrepEngine";
import { SparkSkoreEngine } from "@/components/SparkSkoreEngine";
import { Block, BlockGroup, T } from "@/lib/studio";
import { CustomCards } from "@/components/CustomCards";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Plus, Star, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { chapterStatus, useChapterStudy, useExamProfile } from "@/lib/exam-data";
import { RevisionCards } from "@/components/RevisionCards";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";
import { getOfficialExamUrl, pct, type ClassLevel, type Chapter } from "@/lib/syllabus";
import { activeExamId, resolveSparkEngineExam } from "@/lib/active-exam";
import { slug, useExamList, useExamSubjects } from "@/lib/exam-catalog";
import { ExamPicker } from "@/components/ExamPicker";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

function useSyllabusData(userId: string | undefined, exam: string | null) {
  return useQuery({
    queryKey: ["syllabus", userId, exam],
    enabled: !!userId && !!exam,
    queryFn: async () => {
      const e = exam!;
      const [p, c, h] = await Promise.all([
        supabase.from("syllabus_progress").select("chapter_key, stars").eq("exam_key", e),
        supabase
          .from("syllabus_custom")
          .select("*")
          .eq("exam_key", e)
          .order("sort_order")
          .order("created_at"),
        supabase.from("syllabus_hidden").select("chapter_key").eq("exam_key", e),
      ]);
      if (p.error) throw p.error;
      if (c.error) throw c.error;
      if (h.error) throw h.error;
      return {
        stars: new Map(p.data.map((r) => [r.chapter_key, r.stars])),
        custom: c.data,
        hidden: new Set(h.data.map((r) => r.chapter_key)),
      };
    },
  });
}

export function ExamHub() {
  const [viewMode, setViewMode] = useState<"syllabus" | "practice" | "skore">("syllabus");
  const isPremium = Boolean(useIsPremium().data);
  const confirmAction = useConfirmAction();
  const { user } = useUser();
  const qc = useQueryClient();
  const profile = useExamProfile(user?.id);
  const exam = activeExamId(profile.data);
  const sparkExam = resolveSparkEngineExam(exam);
  const isCompetitive = sparkExam !== null;

  useEffect(() => {
    if (!isCompetitive && viewMode !== "syllabus") {
      setViewMode("syllabus");
    }
  }, [isCompetitive, viewMode]);

  const study = useChapterStudy(user?.id, exam);
  const examList = useExamList();
  const { data: subjects = [] } = useExamSubjects(exam, user?.id);
  const [changing, setChanging] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [firstChapter, setFirstChapter] = useState("");
  const examName =
    exam === "custom"
      ? profile.data?.custom_exam_name || "My exam"
      : (examList.data?.find((e) => e.id === exam)?.name ?? exam?.toUpperCase() ?? "");
  const officialUrl = exam
    ? (getOfficialExamUrl(exam) ?? examList.data?.find((e) => e.id === exam)?.official_url ?? null)
    : null;
  async function addSubject() {
    const name = newSubject.trim(),
      title = firstChapter.trim();
    if (!user || !exam || !name || !title) return;
    const { error } = await supabase.from("syllabus_custom").insert({
      user_id: user.id,
      exam_key: exam,
      subject_key: slug(name),
      subject_name: name.slice(0, 40),
      class_level: 0,
      title: title.slice(0, 80),
    });
    if (error) {
      toast.error("Could not add subject");
      return;
    }
    setNewSubject("");
    setFirstChapter("");
    void qc.invalidateQueries({ queryKey: ["exam-subjects"] });
    void qc.invalidateQueries({ queryKey: ["syllabus"] });
  }
  const [subjectKey, setSubjectKey] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [adding, setAdding] = useState<ClassLevel | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const data = useSyllabusData(user?.id, exam);
  const key = ["syllabus", user?.id, exam];
  const subject = subjects.find((s) => s.key === subjectKey) ?? subjects[0];

  const chaptersFor = (sKey: string, lvl: ClassLevel): Chapter[] => {
    const base = subjects.find((s) => s.key === sKey)?.classes[lvl] ?? [];
    const custom = (data.data?.custom ?? [])
      .filter((c) => c.subject_key === sKey && c.class_level === lvl)
      .map((c) => ({ key: `custom.${c.id}`, title: c.title, custom: true, id: c.id }));
    return [...base, ...custom];
  };
  const visible = (ch: Chapter) => !data.data?.hidden.has(ch.key);

  const summary = useMemo(() => {
    const all = subjects
      .flatMap((s) => [
        ...chaptersFor(s.key, 0),
        ...chaptersFor(s.key, 11),
        ...chaptersFor(s.key, 12),
      ])
      .filter(visible);
    const stars = all.reduce((n, ch) => n + (data.data?.stars.get(ch.key) ?? 0), 0);
    const weak = all.filter((ch) => data.data?.stars.get(ch.key) === 1);
    const notStarted = all.filter((ch) => !(data.data?.stars.get(ch.key) ?? 0)).length;
    const strong = all.filter((ch) => data.data?.stars.get(ch.key) === 3).length;
    return { total: all.length, pct: pct(stars, all.length), weak, notStarted, strong };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.data, exam, subjects]);

  const rate = useMutation({
    mutationFn: async ({ chapter, stars }: { chapter: string; stars: number }) => {
      const { error } = await supabase
        .from("syllabus_progress")
        .upsert(
          {
            user_id: user!.id,
            exam_key: exam!,
            chapter_key: chapter,
            stars,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,exam_key,chapter_key" },
        );
      if (error) throw error;
    },
    onMutate: ({ chapter, stars }) => {
      qc.setQueryData(
        key,
        (old: typeof data.data) => old && { ...old, stars: new Map(old.stars).set(chapter, stars) },
      );
    },
    onError: () => {
      toast.error("Could not save rating");
      qc.invalidateQueries({ queryKey: key });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["chapter-study", user?.id, exam] });
    },
  });

  const toggleHide = useMutation({
    mutationFn: async ({ chapter, hide }: { chapter: string; hide: boolean }) => {
      const { error } = hide
        ? await supabase
            .from("syllabus_hidden")
            .insert({ user_id: user!.id, exam_key: exam!, chapter_key: chapter })
        : await supabase
            .from("syllabus_hidden")
            .delete()
            .eq("exam_key", exam!)
            .eq("chapter_key", chapter);
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(v.hide ? "Chapter removed from your syllabus" : "Chapter restored");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error("Could not update chapter"),
  });

  const addChapter = useMutation({
    mutationFn: async (lvl: ClassLevel) => {
      const title = newTitle.trim().slice(0, 80);
      if (!title) throw new Error("Enter a chapter name");
      if (!exam || !subject) throw new Error("Pick a subject first");
      const { error } = await supabase
        .from("syllabus_custom")
        .insert({
          user_id: user!.id,
          exam_key: exam,
          subject_key: subject.key,
          subject_name: subject.name,
          class_level: lvl,
          title,
          sort_order: Date.now() % 1_000_000,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewTitle("");
      setAdding(null);
      toast.success("Chapter added");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add chapter"),
  });

  const deleteCustom = useMutation({
    mutationFn: async (ch: Chapter) => {
      await supabase
        .from("syllabus_progress")
        .delete()
        .eq("exam_key", exam!)
        .eq("chapter_key", ch.key);
      const { error } = await supabase.from("syllabus_custom").delete().eq("id", ch.id!);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Chapter deleted");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error("Could not delete chapter"),
  });

  if (!exam) return <ExamPicker />;

  const pickerDialog = (
    <Dialog open={changing} onOpenChange={setChanging}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
        <DialogTitle className="sr-only">Change exam</DialogTitle>
        <ExamPicker
          onDone={() => {
            setChanging(false);
            setSubjectKey(null);
          }}
        />
      </DialogContent>
    </Dialog>
  );

  const addSubjectForm = (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void addSubject();
      }}
    >
      <input
        value={newSubject}
        maxLength={40}
        onChange={(e) => setNewSubject(e.target.value)}
        placeholder="Subject (e.g. Polity)"
        aria-label="Subject"
        className="min-w-0 flex-1 rounded-lg border border-border bg-background p-2 text-sm"
      />
      <input
        value={firstChapter}
        maxLength={80}
        onChange={(e) => setFirstChapter(e.target.value)}
        placeholder="First chapter"
        aria-label="First chapter"
        className="min-w-0 flex-1 rounded-lg border border-border bg-background p-2 text-sm"
      />
      <Button type="submit" disabled={!newSubject.trim() || !firstChapter.trim()}>
        Add subject
      </Button>
    </form>
  );

  return (
    <section className="space-y-4">
      {pickerDialog}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">
            <T k="hub.title">Exam Hub</T>
          </h2>
          <p className="text-sm text-muted-foreground">
            <T k="hub.sub">Rate every chapter, spot weak ones, shape your own syllabus.</T>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-brand px-4 py-1.5 text-sm font-extrabold text-brand-foreground">
            {examName}
          </span>
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full"
            onClick={() => setChanging(true)}
          >
            Change exam
          </Button>
        </div>
      </div>

      {/* Only show Mocks & PYQ toggle if user selected JEE or NEET */}
      {isCompetitive && (
        <div className="flex flex-wrap rounded-2xl bg-card p-1 w-fit shadow-sm border border-border/60 gap-1">
          <button
            onClick={() => setViewMode("syllabus")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              viewMode === "syllabus"
                ? "bg-brand text-brand-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            📖 Syllabus Checklist
          </button>
          <button
            onClick={() => setViewMode("practice")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition flex items-center gap-1.5 ${
              viewMode === "practice"
                ? "bg-brand text-brand-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>⚡ SparkPrep CBT Mocks</span>
            <span className="rounded-full bg-accent px-1.5 py-0.2 text-[9px] font-black text-accent-foreground">
              PRO
            </span>
          </button>
          <button
            onClick={() => setViewMode("skore")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition flex items-center gap-1.5 ${
              viewMode === "skore"
                ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>⚡ Spark Engine ({sparkExam === "neet" ? "NEET UG" : "JEE Main"} PYQs)</span>
            <span className="rounded-full bg-amber-400 text-slate-950 px-1.5 py-0.2 text-[9px] font-black">
              XPRO
            </span>
          </button>
        </div>
      )}

      {isCompetitive && viewMode === "skore" ? (
        <PremiumGate
          featureName="SparkPrep Precision PYQ Engine (21,300+ PYQs & 160 Topic Clusters)"
          onBack={() => setViewMode("syllabus")}
          backLabel="Back to Syllabus"
        >
          <SparkSkoreEngine exam={sparkExam!} />
        </PremiumGate>
      ) : isCompetitive && viewMode === "practice" ? (
        <PremiumGate
          featureName="SparkPrep Mock Tests & PYQ Simulator"
          onBack={() => setViewMode("syllabus")}
          backLabel="Back to Syllabus"
        >
          <SparkPrepEngine exam={sparkExam!} onSyllabusView={() => setViewMode("syllabus")} />
        </PremiumGate>
      ) : (
        <>
          {isCompetitive && (
            <div className="rounded-3xl bg-gradient-to-r from-[#171320] via-[#22182c] to-brand/80 p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-lg border border-brand/30">
              <div className="space-y-1.5 max-w-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 border border-amber-400/30">
                    ⚡ SparkPrep Suite · 🔒 VIP PRO
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-400 border border-emerald-500/30">
                    {sparkExam === "neet"
                      ? "NEET UG (PCB) Calibrated"
                      : "JEE Main (PCM) Calibrated"}
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                  {sparkExam === "neet"
                    ? "NTA NEET UG CBT Simulators & PCB Precision Topic Clusters"
                    : "NTA JEE Main CBT Simulators & PCM Precision Topic Clusters"}
                </h3>
                <p className="text-xs text-white/80 leading-relaxed">
                  {sparkExam === "neet"
                    ? "Real NTA NEET UG exam hall timer & 720-mark scoring, high-yield Physics, Chemistry & Biology clusters, Tier 1/2/3 target vectors, and verified step-by-step solutions."
                    : "Real NTA JEE Main exam hall timer & 300-mark scoring, high-yield Physics, Chemistry & Mathematics clusters, Tier 1/2/3 target vectors, and step-by-step LaTeX derivations."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isPremium ? (
                  <>
                    <Button
                      onClick={() => setViewMode("skore")}
                      className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black text-xs px-4 py-2.5 shadow-md hover:brightness-110 active:scale-95 transition"
                    >
                      ⚡ Open Spark Engine
                    </Button>
                    <Button
                      onClick={() => setViewMode("practice")}
                      variant="secondary"
                      className="rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs px-4 py-2.5 border border-white/20"
                    >
                      CBT Mocks →
                    </Button>
                  </>
                ) : (
                  <Button
                    asChild
                    className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black text-xs px-5 py-3 shadow-lg hover:brightness-110 active:scale-95 transition"
                  >
                    <Link to="/premium">Unlock SparkPrep Suite →</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
          <CustomCards place="hub" />
          <BlockGroup>
            <Block id="hub.summary" page="hub">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-3 text-xs font-bold">
                  <span className="text-muted-foreground">Not started · {summary.notStarted}</span>
                  <span className="text-destructive">Weak · {summary.weak.length}</span>
                  <span className="text-brand">Strong · {summary.strong}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
                  <div className="rounded-2xl bg-card p-4 border border-border/60">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      Overall
                    </p>
                    <p className="font-display text-3xl font-bold tabular-nums text-foreground">
                      {summary.pct}%
                    </p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-gradient-to-r from-brand to-accent transition-all"
                        style={{ width: `${summary.pct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {summary.total} chapters in your syllabus
                      {officialUrl && (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            className="underline text-foreground/80"
                            href={officialUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            official syllabus
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-card p-4 border border-border/60">
                    <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      <AlertTriangle className="size-3" /> Weak chapters ({summary.weak.length})
                    </p>
                    {summary.weak.length === 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        No weak chapters — great work!
                      </p>
                    ) : (
                      <div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                        {summary.weak.slice(0, 30).map((ch) => (
                          <span
                            key={ch.key}
                            className="rounded-full bg-muted text-foreground px-2 py-0.5 text-[11px] font-bold"
                          >
                            {ch.title}
                          </span>
                        ))}
                        {summary.weak.length > 30 && (
                          <span className="text-[11px] text-muted-foreground">
                            +{summary.weak.length - 30} more
                          </span>
                        )}
                        {isCompetitive && summary.weak.length > 0 && (
                          <button
                            onClick={() => setViewMode("practice")}
                            className="w-full text-left mt-1 text-[11px] font-extrabold text-brand hover:underline"
                          >
                            🎯 Practice 5-Q Weakness Drill &rarr;
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Block>
            <Block id="hub.revision" page="hub">
              <RevisionCards userId={user?.id} exam={exam} />
            </Block>
            <Block id="hub.subjects" page="hub">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {subjects.map((s) => {
                    const list = [
                      ...chaptersFor(s.key, 0),
                      ...chaptersFor(s.key, 11),
                      ...chaptersFor(s.key, 12),
                    ].filter(visible);
                    const st = list.reduce((n, ch) => n + (data.data?.stars.get(ch.key) ?? 0), 0);
                    return (
                      <button
                        key={s.key}
                        onClick={() => setSubjectKey(s.key)}
                        aria-pressed={subject?.key === s.key}
                        className={`rounded-2xl px-3 py-2 text-sm font-extrabold transition ${subject?.key === s.key ? "bg-brand text-brand-foreground shadow-sm" : "bg-card text-muted-foreground hover:text-foreground border border-border/50"}`}
                      >
                        {s.name}{" "}
                        <span className="opacity-70 tabular-nums">{pct(st, list.length)}%</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setShowHidden((v) => !v)}
                    className="ml-auto flex items-center gap-1 text-xs font-bold text-ink/60"
                  >
                    {showHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}{" "}
                    {showHidden ? "Hide removed" : `Show removed (${data.data?.hidden.size ?? 0})`}
                  </button>
                </div>

                {subjects.length === 0 ? (
                  <div className="space-y-3 rounded-2xl bg-card p-4">
                    <p className="font-display font-bold">
                      No syllabus yet — add your first subject
                    </p>
                    {addSubjectForm}
                  </div>
                ) : data.isLoading || !subject ? (
                  <p className="text-sm text-muted-foreground">Loading syllabus…</p>
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {(() => {
                      const lv = ([0, 11, 12] as const).filter(
                        (l) => chaptersFor(subject.key, l).length > 0,
                      );
                      return lv.length ? lv : ([0] as const);
                    })().map((lvl) => {
                      const list = chaptersFor(subject.key, lvl);
                      const shown = list.filter((ch) => showHidden || visible(ch));
                      return (
                        <div key={lvl} className="rounded-2xl bg-card p-3">
                          <div className="mb-2 flex items-center justify-between px-1">
                            <h3 className="font-display font-bold">
                              {lvl === 0 ? "Chapters" : `Class ${lvl}`}
                            </h3>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setAdding(adding === lvl ? null : lvl);
                                setNewTitle("");
                              }}
                            >
                              <Plus className="size-4" /> Add chapter
                            </Button>
                          </div>
                          {adding === lvl && (
                            <form
                              className="mb-2 flex gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                addChapter.mutate(lvl);
                              }}
                            >
                              <input
                                autoFocus
                                value={newTitle}
                                maxLength={80}
                                onChange={(e) => setNewTitle(e.target.value)}
                                placeholder={`New ${subject.name} chapter`}
                                className="min-w-0 flex-1 rounded-lg border border-border bg-background p-2 text-sm"
                              />
                              <Button
                                size="sm"
                                type="submit"
                                disabled={!newTitle.trim() || addChapter.isPending}
                              >
                                Add
                              </Button>
                            </form>
                          )}
                          <ul className="divide-y divide-border">
                            {shown.map((ch) => {
                              const hidden = !visible(ch);
                              const stars = data.data?.stars.get(ch.key) ?? 0;
                              return (
                                <li
                                  key={ch.key}
                                  className={`flex items-center gap-2 py-2 ${hidden ? "opacity-50" : ""}`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className={`truncate text-sm font-bold ${hidden ? "line-through" : ""}`}
                                    >
                                      {ch.title}
                                      {ch.custom && (
                                        <span className="ml-1 rounded bg-mint px-1 text-[10px]">
                                          yours
                                        </span>
                                      )}
                                    </p>
                                    {ch.note && (
                                      <p className="truncate text-[10px] text-ink/45">{ch.note}</p>
                                    )}
                                    <p
                                      className={`text-[10px] ${stars === 1 ? "text-destructive" : "text-muted-foreground"}`}
                                    >
                                      {chapterStatus(stars)} ·{" "}
                                      {(
                                        (study.data?.find((c) => c.key === ch.key)?.seconds ?? 0) /
                                        3600
                                      ).toFixed(1)}
                                      h spent
                                    </p>
                                  </div>
                                  {!hidden && (
                                    <div
                                      className="flex"
                                      role="radiogroup"
                                      aria-label={`Rate ${ch.title}`}
                                    >
                                      {[1, 2, 3].map((n) => (
                                        <button
                                          key={n}
                                          aria-label={`${n} star${n > 1 ? "s" : ""}`}
                                          onClick={() =>
                                            rate.mutate({
                                              chapter: ch.key,
                                              stars: stars === n ? n - 1 : n,
                                            })
                                          }
                                          className="p-0.5"
                                        >
                                          <Star
                                            className={`size-5 transition ${n <= stars ? "fill-accent text-accent" : "text-ink/25"}`}
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  {ch.custom ? (
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      aria-label="Delete chapter"
                                      onClick={async () => {
                                        if (await confirmAction(`Delete "${ch.title}"?`))
                                          deleteCustom.mutate(ch);
                                      }}
                                      className="p-1.5 text-ink/40 hover:text-destructive"
                                    >
                                      <Trash2 className="size-4" />
                                    </Button>
                                  ) : (
                                    <button
                                      aria-label={hidden ? "Restore chapter" : "Remove chapter"}
                                      onClick={() =>
                                        toggleHide.mutate({ chapter: ch.key, hide: !hidden })
                                      }
                                      className="p-1.5 text-ink/40 hover:text-ink"
                                    >
                                      {hidden ? (
                                        <Eye className="size-4" />
                                      ) : (
                                        <EyeOff className="size-4" />
                                      )}
                                    </button>
                                  )}
                                </li>
                              );
                            })}
                            {shown.length === 0 && (
                              <li className="py-3 text-sm text-ink/50">No chapters here.</li>
                            )}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Block>
          </BlockGroup>
        </>
      )}
    </section>
  );
}
