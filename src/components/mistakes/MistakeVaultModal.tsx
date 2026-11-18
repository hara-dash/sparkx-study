import { useState, useEffect } from "react";
import { 
  BookMarked, Brain, CheckCircle2, AlertTriangle, Zap, Clock, 
  Trash2, X, RefreshCw, Play, Filter, Sparkles, ChevronRight, Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  getMistakeVault, 
  getMistakeVaultStats, 
  removeMistake, 
  recordMistakeAttempt, 
  MistakeEntry, 
  ErrorClassification 
} from "@/lib/mistake-notebook";
import { timeAgo } from "@/lib/auth";

interface MistakeVaultModalProps {
  open: boolean;
  onClose: () => void;
  exam?: string;
  onLaunchCbtDrill?: (mistakeQuestions: any[]) => void;
}

export function MistakeVaultModal({ open, onClose, exam = "jee", onLaunchCbtDrill }: MistakeVaultModalProps) {
  const [vault, setVault] = useState<MistakeEntry[]>([]);
  const [activeSubject, setActiveSubject] = useState("All");
  const [activeErrorType, setActiveErrorType] = useState<string>("All");
  const [selectedMistake, setSelectedMistake] = useState<MistakeEntry | null>(null);

  useEffect(() => {
    if (!open) return;
    refreshVault();

    const handleUpdate = () => refreshVault();
    window.addEventListener("study-spark-mistake-vault-updated", handleUpdate);
    return () => window.removeEventListener("study-spark-mistake-vault-updated", handleUpdate);
  }, [open, exam]);

  function refreshVault() {
    const list = getMistakeVault().filter((m) => !exam || m.exam === exam.toLowerCase());
    setVault(list);
    if (list.length > 0 && !selectedMistake) {
      setSelectedMistake(list[0]);
    }
  }

  const stats = getMistakeVaultStats(exam);

  const filteredVault = vault.filter((m) => {
    if (activeSubject !== "All" && m.subject.toLowerCase() !== activeSubject.toLowerCase()) return false;
    if (activeErrorType !== "All" && m.errorType !== activeErrorType) return false;
    return true;
  });

  const now = new Date().getTime();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-3xl border border-white/15 bg-card text-card-foreground shadow-2xl backdrop-blur-2xl ring-1 ring-border/50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Strip */}
        <div className="flex items-center justify-between border-b border-border/60 p-4 sm:p-5 bg-card/80">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-rose-500/15 text-rose-600 border border-rose-500/30">
              <BookMarked className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-black text-ink dark:text-cream flex items-center gap-2">
                Spaced Repetition Mistake Notebook
                <span className="rounded-full bg-brand/10 border border-brand/20 px-2.5 py-0.5 text-[10px] font-black text-brand uppercase">
                  {exam.toUpperCase()} Deck
                </span>
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Questions you missed in CBT & practice are systematically scheduled (1d, 3d, 7d, 21d) until mastered.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-muted-foreground hover:bg-muted transition"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Stats Bento Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 bg-muted/20 border-b border-border/60">
          <div className="rounded-2xl bg-card/80 p-3 border border-border/70">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Active Mistakes</p>
            <p className="text-xl font-black text-ink dark:text-cream mt-0.5">{stats.total}</p>
          </div>
          <div className="rounded-2xl bg-rose-500/10 p-3 border border-rose-500/25">
            <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase flex items-center gap-1">
              <Clock className="size-3" /> Due For Review
            </p>
            <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5">{stats.due}</p>
          </div>
          <div className="rounded-2xl bg-emerald-500/10 p-3 border border-emerald-500/25">
            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1">
              <Award className="size-3" /> Mastered (Box 4)
            </p>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{stats.mastered}</p>
          </div>
          <div className="rounded-2xl bg-amber-500/10 p-3 border border-amber-500/25">
            <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-1">
              <Zap className="size-3" /> Silly Mistakes
            </p>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">{stats.rushedCount}</p>
          </div>
        </div>

        {/* Action & Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-border/60 bg-card/50">
          {/* Subject Pills */}
          <div className="flex flex-wrap gap-1.5">
            {["All", "Physics", "Chemistry", "Mathematics", "Biology"].map((subj) => (
              <button
                key={subj}
                onClick={() => setActiveSubject(subj)}
                className={`rounded-xl px-2.5 py-1 text-xs font-bold border transition ${
                  activeSubject === subj
                    ? "bg-brand text-cream border-brand"
                    : "bg-background border-border text-foreground hover:bg-muted"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          {/* 1-Click Drill My Weak Spots Button */}
          {onLaunchCbtDrill && vault.length > 0 && (
            <Button
              size="sm"
              onClick={() => onLaunchCbtDrill(filteredVault)}
              className="gap-2 bg-rose-500 hover:bg-rose-600 text-white font-black shadow-sm"
            >
              <Play className="size-3.5 fill-current" />
              <span>Drill My Weak Spots (CBT)</span>
            </Button>
          )}
        </div>

        {/* Content Body: Left List, Right Detail */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left: Mistake List */}
          <div className="md:col-span-5 border-r border-border/60 overflow-y-auto p-3 space-y-2 max-h-[50vh] md:max-h-none scrollbar-thin">
            {filteredVault.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground p-4">
                <CheckCircle2 className="size-8 text-emerald-500/60 mx-auto mb-2" />
                <p className="font-bold">No mistakes found in this filter!</p>
                <p className="mt-1 text-[11px]">
                  When you attempt Mock Papers or Chapter Drills, any missed questions will appear here automatically.
                </p>
              </div>
            ) : (
              filteredVault.map((m) => {
                const isSelected = selectedMistake?.id === m.id;
                const isDue = new Date(m.nextReviewAt).getTime() <= now;

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMistake(m)}
                    className={`w-full text-left rounded-2xl p-3 border transition-all ${
                      isSelected
                        ? "bg-brand/15 border-brand ring-1 ring-brand shadow-sm"
                        : "bg-card/70 border-border/70 hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-black uppercase text-muted-foreground">
                          {m.subject}
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground truncate max-w-[120px]">
                          {m.chapter}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                          isDue
                            ? "bg-rose-500 text-white animate-pulse"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {isDue ? "Due Now" : `Box ${m.leitnerBox}`}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-ink dark:text-cream line-clamp-2">
                      {m.questionText}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="capitalize text-rose-500 dark:text-rose-400 font-bold">
                        {m.errorType.replace("_", " ")}
                      </span>
                      <span>Attempted {timeAgo(m.lastAttemptedAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Selected Mistake Detail & Self-Testing */}
          <div className="md:col-span-7 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[50vh] md:max-h-none scrollbar-thin">
            {selectedMistake ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-brand/15 text-brand px-2 py-0.5 text-xs font-black">
                      {selectedMistake.subject}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      {selectedMistake.chapter}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-muted-foreground">
                      Leitner Box {selectedMistake.leitnerBox} of 4
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        removeMistake(selectedMistake.id);
                        refreshVault();
                      }}
                      className="text-destructive p-1.5 h-auto hover:bg-destructive/10"
                      title="Remove from notebook"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Question */}
                <div className="rounded-2xl bg-muted/30 p-4 border border-border/60">
                  <p className="text-sm font-semibold text-ink dark:text-cream leading-relaxed">
                    {selectedMistake.questionText}
                  </p>
                </div>

                {/* Options Comparison */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-muted-foreground">Options Breakdown</label>
                  <div className="grid gap-2">
                    {selectedMistake.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === selectedMistake.correctOption;
                      const wasSelected = optIdx === selectedMistake.selectedOption;

                      return (
                        <div
                          key={optIdx}
                          className={`rounded-xl p-3 text-xs flex items-center justify-between border ${
                            isCorrect
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300 font-bold"
                              : wasSelected
                              ? "bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-300 line-through font-medium"
                              : "bg-card/60 border-border/60 text-muted-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="size-5 rounded-full grid place-items-center bg-background border text-[10px] font-black">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                          </div>
                          {isCorrect && (
                            <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                              Correct Answer
                            </span>
                          )}
                          {wasSelected && !isCorrect && (
                            <span className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-400">
                              Your Missed Pick
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explanation */}
                {selectedMistake.explanation && (
                  <div className="rounded-2xl bg-brand/5 border border-brand/20 p-4 space-y-1">
                    <p className="text-xs font-black text-brand flex items-center gap-1">
                      <Sparkles className="size-3.5" /> Solution & Concept Key
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {selectedMistake.explanation}
                    </p>
                  </div>
                )}

                {/* Leitner Box Spaced Repetition Practice Actions */}
                <div className="rounded-2xl bg-muted/20 p-4 border border-border/60 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-ink dark:text-cream">
                      Self-Test: Did you understand this concept?
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Marking solved promotes to next Leitner Box ({selectedMistake.leitnerBox < 4 ? `Box ${selectedMistake.leitnerBox + 1}` : "Mastered!"}).
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        recordMistakeAttempt(selectedMistake.id, false);
                        refreshVault();
                      }}
                      className="text-xs font-bold text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
                    >
                      Still Tricky (Reset)
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        recordMistakeAttempt(selectedMistake.id, true);
                        refreshVault();
                      }}
                      className="text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="size-3.5 mr-1" /> Mastered It!
                    </Button>
                  </div>
                </div>

              </div>
            ) : (
              <div className="py-20 text-center text-xs text-muted-foreground">
                <Brain className="size-8 text-muted-foreground/40 mx-auto mb-2" />
                <p>Select a question on the left to inspect error classification and solutions.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
