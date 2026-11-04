import { useText } from "@/lib/app-config";
import { CustomCards } from "@/components/CustomCards";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Plus, Star, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { chapterStatus, examProfileKey, useChapterStudy, useExamProfile } from "@/lib/exam-data";
import { RevisionCards } from "@/components/RevisionCards";
import { useConfirmAction } from "@/lib/confirm-action";
import { Button } from "@/components/ui/button";
import { SYLLABUS, NTA_URL, pct, type ExamKey, type ClassLevel, type Chapter } from "@/lib/syllabus";

function useSyllabusData(userId: string | undefined, exam: ExamKey) {
  return useQuery({
    queryKey: ["syllabus", userId, exam],
    enabled: !!userId,
    queryFn: async () => {
      const [p, c, h] = await Promise.all([
        supabase.from("syllabus_progress").select("chapter_key, stars").eq("exam_key", exam),
        supabase.from("syllabus_custom").select("*").eq("exam_key", exam).order("sort_order").order("created_at"),
        supabase.from("syllabus_hidden").select("chapter_key").eq("exam_key", exam),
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
  const title = useText("hub.title", "Exam Hub");
  const subtitle = useText("hub.sub", "Rate every chapter, spot weak ones, shape your own syllabus.");
  const confirmAction = useConfirmAction();
  const { user } = useUser();
  const qc = useQueryClient();
  const profile = useExamProfile(user?.id);
  const exam: ExamKey = profile.data?.exam_choice === "neet" ? "neet" : "jee";
  const study = useChapterStudy(user?.id, exam);
  async function pickExam(next: ExamKey) {
    if (!user) return;
    const {error} = await supabase.from("profiles").update({exam_choice:next}).eq("id",user.id);
    if (error) { toast.error("Could not save exam"); return; }
    await qc.invalidateQueries({queryKey:examProfileKey(user.id)});
    setSubjectKey(null);
  }
  const [subjectKey, setSubjectKey] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [adding, setAdding] = useState<ClassLevel | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const data = useSyllabusData(user?.id, exam);
  const key = ["syllabus", user?.id, exam];
  const subjects = SYLLABUS[exam].subjects;
  const subject = subjects.find((s) => s.key === subjectKey) ?? subjects[0]!;

  const chaptersFor = (sKey: string, lvl: ClassLevel): Chapter[] => {
    const base = subjects.find((s) => s.key === sKey)?.classes[lvl] ?? [];
    const custom = (data.data?.custom ?? [])
      .filter((c) => c.subject_key === sKey && c.class_level === lvl)
      .map((c) => ({ key: `custom.${c.id}`, title: c.title, custom: true, id: c.id }));
    return [...base, ...custom];
  };
  const visible = (ch: Chapter) => !data.data?.hidden.has(ch.key);

  const summary = useMemo(() => {
    const all = subjects.flatMap((s) => [...chaptersFor(s.key, 11), ...chaptersFor(s.key, 12)]).filter(visible);
    const stars = all.reduce((n, ch) => n + (data.data?.stars.get(ch.key) ?? 0), 0);
    const weak = all.filter((ch) => data.data?.stars.get(ch.key) === 1);
    const notStarted = all.filter(ch => !(data.data?.stars.get(ch.key) ?? 0)).length;
    const strong = all.filter(ch => data.data?.stars.get(ch.key) === 3).length;
    return { total: all.length, pct: pct(stars, all.length), weak, notStarted, strong };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.data, exam]);

  const rate = useMutation({
    mutationFn: async ({ chapter, stars }: { chapter: string; stars: number }) => {
      const { error } = await supabase
        .from("syllabus_progress")
        .upsert({ user_id: user!.id, exam_key: exam, chapter_key: chapter, stars, updated_at: new Date().toISOString() }, { onConflict: "user_id,exam_key,chapter_key" });
      if (error) throw error;
    },
    onMutate: ({ chapter, stars }) => {
      qc.setQueryData(key, (old: typeof data.data) => old && { ...old, stars: new Map(old.stars).set(chapter, stars) });
    },
    onError: () => { toast.error("Could not save rating"); qc.invalidateQueries({ queryKey: key }); },
    onSuccess: () => { void qc.invalidateQueries({queryKey:["chapter-study",user?.id,exam]}); },
  });

  const toggleHide = useMutation({
    mutationFn: async ({ chapter, hide }: { chapter: string; hide: boolean }) => {
      const { error } = hide
        ? await supabase.from("syllabus_hidden").insert({ user_id: user!.id, exam_key: exam, chapter_key: chapter })
        : await supabase.from("syllabus_hidden").delete().eq("exam_key", exam).eq("chapter_key", chapter);
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: (_d, v) => { toast.success(v.hide ? "Chapter removed from your syllabus" : "Chapter restored"); qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("Could not update chapter"),
  });

  const addChapter = useMutation({
    mutationFn: async (lvl: ClassLevel) => {
      const title = newTitle.trim().slice(0, 80);
      if (!title) throw new Error("Enter a chapter name");
      const { error } = await supabase.from("syllabus_custom").insert({ user_id: user!.id, exam_key: exam, subject_key: subject.key, class_level: lvl, title, sort_order: Date.now() % 1_000_000 });
      if (error) throw error;
    },
    onSuccess: () => { setNewTitle(""); setAdding(null); toast.success("Chapter added"); qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add chapter"),
  });

  const deleteCustom = useMutation({
    mutationFn: async (ch: Chapter) => {
      await supabase.from("syllabus_progress").delete().eq("exam_key", exam).eq("chapter_key", ch.key);
      const { error } = await supabase.from("syllabus_custom").delete().eq("id", ch.id!);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Chapter deleted"); qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("Could not delete chapter"),
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex rounded-full bg-card p-1">
          {(["jee", "neet"] as const).map((e) => (
            <Button variant="ghost" key={e} onClick={() => void pickExam(e)} aria-pressed={exam === e}
              className={`rounded-full px-4 py-1.5 text-sm font-extrabold transition ${exam === e ? "bg-brand text-brand-foreground" : "text-ink/60"}`}>
              {SYLLABUS[e].name}
            </Button>
          ))}
        </div>
      </div>

      <CustomCards place="hub" />
      <div className="flex flex-wrap gap-3 text-xs font-bold"><span className="text-muted-foreground">Not started · {summary.notStarted}</span><span className="text-destructive">Weak · {summary.weak.length}</span><span className="text-brand">Strong · {summary.strong}</span></div>
      <RevisionCards userId={user?.id} exam={exam} />

      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
        <div className="rounded-2xl bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-ink/50">Overall</p>
          <p className="font-display text-3xl font-bold tabular-nums">{summary.pct}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
            <div className="h-full bg-gradient-to-r from-brand to-accent transition-all" style={{ width: `${summary.pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink/50">{summary.total} chapters in your syllabus · <a className="underline" href={NTA_URL[exam]} target="_blank" rel="noreferrer">official syllabus</a></p>
        </div>
        <div className="rounded-2xl bg-card p-4">
          <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-ink/50"><AlertTriangle className="size-3" /> Weak chapters ({summary.weak.length})</p>
          {summary.weak.length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">No weak chapters — great work!</p>
          ) : (
            <div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
              {summary.weak.slice(0, 30).map((ch) => (
                <span key={ch.key} className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold">{ch.title}</span>
              ))}
              {summary.weak.length > 30 && <span className="text-[11px] text-ink/50">+{summary.weak.length - 30} more</span>}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((s) => {
          const list = [...chaptersFor(s.key, 11), ...chaptersFor(s.key, 12)].filter(visible);
          const st = list.reduce((n, ch) => n + (data.data?.stars.get(ch.key) ?? 0), 0);
          return (
            <button key={s.key} onClick={() => setSubjectKey(s.key)} aria-pressed={subject.key === s.key}
              className={`rounded-2xl px-3 py-2 text-sm font-extrabold transition ${subject.key === s.key ? "bg-ink text-cream" : "bg-card text-ink/70"}`}>
              {s.name} <span className="opacity-60 tabular-nums">{pct(st, list.length)}%</span>
            </button>
          );
        })}
        <button onClick={() => setShowHidden((v) => !v)} className="ml-auto flex items-center gap-1 text-xs font-bold text-ink/60">
          {showHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />} {showHidden ? "Hide removed" : `Show removed (${data.data?.hidden.size ?? 0})`}
        </button>
      </div>

      {data.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading syllabus…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {([11, 12] as const).map((lvl) => {
            const list = chaptersFor(subject.key, lvl);
            const shown = list.filter((ch) => showHidden || visible(ch));
            return (
              <div key={lvl} className="rounded-2xl bg-card p-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <h3 className="font-display font-bold">Class {lvl}</h3>
                  <Button size="sm" variant="ghost" onClick={() => { setAdding(adding === lvl ? null : lvl); setNewTitle(""); }}>
                    <Plus className="size-4" /> Add chapter
                  </Button>
                </div>
                {adding === lvl && (
                  <form className="mb-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); addChapter.mutate(lvl); }}>
                    <input autoFocus value={newTitle} maxLength={80} onChange={(e) => setNewTitle(e.target.value)} placeholder={`New ${subject.name} chapter`}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-background p-2 text-sm" />
                    <Button size="sm" type="submit" disabled={!newTitle.trim() || addChapter.isPending}>Add</Button>
                  </form>
                )}
                <ul className="divide-y divide-border">
                  {shown.map((ch) => {
                    const hidden = !visible(ch);
                    const stars = data.data?.stars.get(ch.key) ?? 0;
                    return (
                      <li key={ch.key} className={`flex items-center gap-2 py-2 ${hidden ? "opacity-50" : ""}`}>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-bold ${hidden ? "line-through" : ""}`}>{ch.title}{ch.custom && <span className="ml-1 rounded bg-mint px-1 text-[10px]">yours</span>}</p>
                          {ch.note && <p className="truncate text-[10px] text-ink/45">{ch.note}</p>}
                          <p className={`text-[10px] ${stars === 1 ? "text-destructive" : "text-muted-foreground"}`}>{chapterStatus(stars)} · {((study.data?.find(c => c.key === ch.key)?.seconds ?? 0)/3600).toFixed(1)}h spent</p>
                        </div>
                        {!hidden && (
                          <div className="flex" role="radiogroup" aria-label={`Rate ${ch.title}`}>
                            {[1, 2, 3].map((n) => (
                              <button key={n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => rate.mutate({ chapter: ch.key, stars: stars === n ? n - 1 : n })} className="p-0.5">
                                <Star className={`size-5 transition ${n <= stars ? "fill-accent text-accent" : "text-ink/25"}`} />
                              </button>
                            ))}
                          </div>
                        )}
                        {ch.custom ? (
                          <Button variant="ghost" size="icon" aria-label="Delete chapter" onClick={async () => { if(await confirmAction(`Delete "${ch.title}"?`)) deleteCustom.mutate(ch); }} className="p-1.5 text-ink/40 hover:text-destructive"><Trash2 className="size-4" /></Button>
                        ) : (
                          <button aria-label={hidden ? "Restore chapter" : "Remove chapter"} onClick={() => toggleHide.mutate({ chapter: ch.key, hide: !hidden })} className="p-1.5 text-ink/40 hover:text-ink">
                            {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                          </button>
                        )}
                      </li>
                    );
                  })}
                  {shown.length === 0 && <li className="py-3 text-sm text-ink/50">No chapters here.</li>}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
