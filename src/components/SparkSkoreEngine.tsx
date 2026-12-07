import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Sparkles, Flame, Award, BookOpen, CheckCircle2, XCircle, ArrowRight, ArrowLeft,
  Bookmark, BookmarkCheck, Layers, ChevronRight, ListFilter, AlertTriangle, Play,
  Eye, EyeOff, TrendingUp, Download, Search, Zap, Target, ExternalLink, Crown,
  RefreshCw, ChevronDown, Trophy, Brain, Star, Hash, ChevronLeft, Trash2, Keyboard, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsPremium, playCelebrationFanfare } from "@/components/PremiumGate";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import {
  SKORE_TIERS,
  SPARK_ENGINE_FILTERS,
  VERIFIED_PYQ_FALLBACK,
  fetchSkoreQuestions,
  getSkoreBookmarks,
  getBookmarkedQuestions,
  toggleSkoreBookmark,
  isSkoreBookmarked,
  type SkoreQuestionHit,
} from "@/lib/skore-data";
import { MathView } from "@/components/MathView";
import { useCommercialPricing, getEarlyBirdPrice } from "@/lib/razorpay";
import { publishExamMimoContext } from "@/lib/exam-mimo-context";
import { openChat } from "@/components/SparkAI";

// ─── LATEX RENDERER ───────────────────────────────────────────────────────────
function MathText({ text, className = "", isOption = false }: { text: string; className?: string; isOption?: boolean }) {
  return <MathView text={text} className={className} isOption={isOption} />;
}

// ─── CONFETTI ─────────────────────────────────────────────────────────────────
function ConfettiPop() {
  const emojis = ["🎯", "⚡", "🏆", "✨", "🎉", "🔥", "💯"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="absolute text-2xl animate-bounce"
          style={{
            left: `${10 + (i * 7.5) % 85}%`,
            top: `${15 + (i * 11) % 60}%`,
            animationDelay: `${(i * 0.08).toFixed(2)}s`,
            animationDuration: `${0.8 + (i % 4) * 0.15}s`,
          }}
        >
          {emojis[i % emojis.length]}
        </div>
      ))}
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export function SparkSkoreEngine() {
  const isPremium = useIsPremium();
  const { data: pricingConfig } = useCommercialPricing();
  const earlyBirdPrice = getEarlyBirdPrice(pricingConfig);
  const [activeTab, setActiveTab] = useState<"tiers" | "practice" | "saved" | "advisory">("tiers");

  // ── Tier state ──
  const [selectedTier, setSelectedTier] = useState<"TIER_1" | "TIER_2" | "TIER_3">("TIER_1");
  const [tierSubjectFilter, setTierSubjectFilter] = useState<"all" | "physics" | "chemistry" | "mathematics" | "biology">("all");
  const [tierSortOrder, setTierSortOrder] = useState<"roi" | "p_appear" | "questions" | "alpha">("roi");
  const [tierSearch, setTierSearch] = useState("");

  // ── Practice filter state ──
  const [examFilter, setExamFilter] = useState("JEE_MAIN");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState<number | "all">("all");
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "MCQ" | "Numerical"
  const [searchQuery, setSearchQuery] = useState("");
  const [batchSize, setBatchSize] = useState<number>(100);

  // ── Questions state ──
  const [questions, setQuestions] = useState<SkoreQuestionHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(21305);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const questionRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  // ── Per-question interaction state ──
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [numericalInputs, setNumericalInputs] = useState<Record<string, string>>({});
  const [numericalResults, setNumericalResults] = useState<Record<string, "correct" | "wrong" | null>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [confettiActive, setConfettiActive] = useState(false);
  const [mimoExamAiEnabled, setMimoExamAiEnabled] = useState(false);

  // ── Bookmarks ──
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [savedQuestions, setSavedQuestions] = useState<SkoreQuestionHit[]>([]);

  // ── Dynamic filter options ──
  const availableSubjects = examFilter !== "all"
    ? (SPARK_ENGINE_FILTERS.examSubjects[examFilter] || [])
    : SPARK_ENGINE_FILTERS.subjects;

  const availableTopics = (() => {
    if (examFilter === "all" || subjectFilter === "all") return SPARK_ENGINE_FILTERS.topics;
    return SPARK_ENGINE_FILTERS.subjectTopics[examFilter]?.[subjectFilter] || SPARK_ENGINE_FILTERS.topics;
  })();

  const availableYears = examFilter !== "all"
    ? (SPARK_ENGINE_FILTERS.examYears[examFilter] || SPARK_ENGINE_FILTERS.years)
    : SPARK_ENGINE_FILTERS.years;

  // ── Load bookmarks on mount ──
  useEffect(() => {
    setBookmarkedIds(getSkoreBookmarks());
    setSavedQuestions(getBookmarkedQuestions());
  }, []);

  // ── Fetch questions ──
  const loadQuestions = useCallback(
    async (
      page = 1,
      append = false,
      overrides?: {
        exam?: string;
        subject?: string;
        topic?: string;
        year?: number | "all";
        type?: string;
        query?: string;
        top_k?: number;
      }
    ) => {
      setLoading(true);
      try {
        const curExam = overrides?.exam !== undefined ? overrides.exam : examFilter;
        const curSubj = overrides?.subject !== undefined ? overrides.subject : subjectFilter;
        const curTopic = overrides?.topic !== undefined ? overrides.topic : topicFilter;
        const curYear = overrides?.year !== undefined ? overrides.year : yearFilter;
        const curType = overrides?.type !== undefined ? overrides.type : typeFilter;
        const curQuery = overrides?.query !== undefined ? overrides.query : searchQuery;
        const curTopK = overrides?.top_k !== undefined ? overrides.top_k : batchSize;

        const res = await fetchSkoreQuestions({
          exam: curExam !== "all" ? curExam : undefined,
          subject: curSubj !== "all" ? curSubj : undefined,
          topic: curTopic !== "all" ? curTopic : undefined,
          year: curYear !== "all" ? curYear : undefined,
          type: curType !== "all" ? curType : undefined,
          query: curQuery || undefined,
          top_k: curTopK,
          page,
        });

        if (append) {
          setQuestions((prev) => {
            const ids = new Set(prev.map((q) => q.unique_id));
            const newHits = res.hits.filter((q) => !ids.has(q.unique_id));
            return [...prev, ...newHits];
          });
        } else {
          setQuestions(res.hits);
          setActiveIndex(0);
          setSelectedAnswers({});
          setNumericalInputs({});
          setNumericalResults({});
          setRevealedAnswers({});
          setRevealedSolutions({});
        }
        setTotalCount(res.total);
        setHasMore(res.hits.length > 0 && res.hits.length < res.total);
        setCurrentPage(page);
      } catch {
        toast.error("Could not reach Spark Engine servers. Using verified local bank.");
      } finally {
        setLoading(false);
      }
    },
    [examFilter, subjectFilter, topicFilter, yearFilter, typeFilter, searchQuery, batchSize]
  );

  // Auto-load on initial switch to practice tab if no questions loaded yet
  useEffect(() => {
    if (activeTab === "practice" && questions.length === 0) {
      loadQuestions(1, false);
    }
  }, [activeTab, questions.length, loadQuestions]);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    if (activeTab !== "practice" || questions.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const q = questions[activeIndex];
      if (!q) return;
      const qId = q.unique_id;
      if (e.key === "a" || e.key === "A") {
        e.preventDefault();
        setRevealedAnswers((p) => ({ ...p, [qId]: !p[qId] }));
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        setRevealedSolutions((p) => ({ ...p, [qId]: !p[qId] }));
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleBookmark(q);
      } else if (e.key === "ArrowRight" || e.key === "n" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "p" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "?") {
        e.preventDefault();
        setShowShortcutsModal((p) => !p);
      } else if (["1","2","3","4"].includes(e.key)) {
        const opts = ["A","B","C","D"];
        const opt = opts[parseInt(e.key) - 1];
        if (opt) handleMCQSelect(qId, opt, q.question.correct_answer);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeTab, questions, activeIndex, revealedAnswers, revealedSolutions]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Navigation ──
  const goNext = () => {
    if (activeIndex < questions.length - 1) {
      setActiveIndex((p) => p + 1);
      questionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  const goPrev = () => {
    if (activeIndex > 0) {
      setActiveIndex((p) => p - 1);
      questionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // ── MCQ select ──
  const handleMCQSelect = (qId: string, optKey: string, correct?: string) => {
    if (selectedAnswers[qId]) return; // already answered
    setSelectedAnswers((p) => ({ ...p, [qId]: optKey }));
    if (correct && optKey === correct) {
      playCelebrationFanfare?.();
      setConfettiActive(true);
      setTimeout(() => setConfettiActive(false), 2000);
      toast.success("🎯 Correct! +4 Marks!", { duration: 1500 });
    } else if (correct) {
      toast.error(`Incorrect. Correct answer: Option ${correct}`, { duration: 2000 });
    }
  };

  // ── Numerical submit ──
  const handleNumericalSubmit = (qId: string, correct?: string) => {
    const userAnswer = numericalInputs[qId]?.trim();
    if (!userAnswer) { toast.warning("Enter an answer first"); return; }
    if (!correct) { toast.info("No answer key available for this question"); return; }

    // Tolerant comparison (numeric equality or string match)
    const userNum = parseFloat(userAnswer.replace("π", "3.14159").replace("pi", "3.14159"));
    const correctNum = parseFloat(correct.replace("π", "3.14159").replace("pi", "3.14159"));
    const isCorrect = !isNaN(userNum) && !isNaN(correctNum)
      ? Math.abs(userNum - correctNum) < 0.01
      : userAnswer.toLowerCase() === correct.toLowerCase();

    setNumericalResults((p) => ({ ...p, [qId]: isCorrect ? "correct" : "wrong" }));
    if (isCorrect) {
      playCelebrationFanfare?.();
      setConfettiActive(true);
      setTimeout(() => setConfettiActive(false), 2000);
      toast.success("🎯 Correct! Great work!", { duration: 1500 });
    } else {
      toast.error(`Incorrect. Correct answer: ${correct}`, { duration: 2000 });
    }
  };

  // ── Bookmark ──
  const handleBookmark = (q: SkoreQuestionHit) => {
    const isNow = toggleSkoreBookmark(q.unique_id, q);
    setBookmarkedIds(getSkoreBookmarks());
    setSavedQuestions(getBookmarkedQuestions());
    toast[isNow ? "success" : "info"](isNow ? "📌 Saved to Mistake Notebook" : "Removed from bookmarks", { duration: 1200 });
  };

  // ── Topic practice shortcut ──
  const startTopicPractice = (topicName: string, subject: string, count?: number) => {
    const exam = subject === "biology" ? "NEET" : "JEE_MAIN";
    const targetCount = count && count > 0 ? count : 150;
    setExamFilter(exam);
    setSubjectFilter(subject);
    setTopicFilter(topicName);
    setTypeFilter("all");
    setSearchQuery("");
    setYearFilter("all");
    setBatchSize(targetCount);
    setActiveTab("practice");
    void loadQuestions(1, false, {
      exam,
      subject,
      topic: topicName,
      year: "all",
      type: "all",
      query: "",
      top_k: targetCount,
    });
  };

  // ── Export question ──
  const exportQuestion = () => {
    const q = questions[activeIndex];
    if (!q) return;
    const content = `SPARK ENGINE — PRECISION PYQ\n${"=".repeat(50)}\nExam: ${q.question.exam} (${q.question.year || ""})\nSubject: ${q.question.subject}\nTopic: ${q.question.topic || "Core"}\nType: ${q.question.type || "MCQ"}\n\nQuestion:\n${q.question.text}\n\nOptions:\n${Object.entries(q.question.options || {}).map(([k, v]) => `${k}. ${v.text}`).join("\n")}\n\nCorrect Answer: ${q.question.correct_answer || "N/A"}\n\nSolution:\n${q.question.solution_text || "See original source"}\n\nSource: ${q.question.url || "https://www.skore.pw"}\nExported from: Study Spark — Spark Engine\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SparkEngine_PYQ_${q.unique_id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Question exported!");
  };

  const activeQuestion = questions[activeIndex];

  useEffect(() => {
    if (!mimoExamAiEnabled || !activeQuestion) {
      publishExamMimoContext(null);
      return;
    }
    const q = activeQuestion.question;
    const rawOpts = Array.isArray(q.options)
      ? q.options.map((o: any) =>
          typeof o === "string" ? o : o?.text || o?.content || o?.label || String(o ?? ""),
        )
      : q.options && typeof q.options === "object"
      ? Object.entries(q.options).map(([k, v]: [string, any]) => `${k}: ${v?.text ?? String(v ?? "")}`)
      : undefined;
    publishExamMimoContext({
      enabled: true,
      source: "Spark Engine PYQ",
      examName: q.exam || selectedExam,
      paperTitle: q.topic || q.subject || "PYQ Practice",
      questionNumber: activeIndex + 1,
      totalQuestions: questions.length,
      subject: q.subject || selectedSubject,
      chapter: q.topic,
      questionType: q.type || "MCQ",
      questionText: q.text || "",
      options: rawOpts,
      correctAnswer: q.correct_answer ? String(q.correct_answer) : undefined,
      officialSolution: q.solution_text || undefined,
    });
    return () => publishExamMimoContext(null);
  }, [mimoExamAiEnabled, activeQuestion, activeIndex, questions.length, selectedExam, selectedSubject]);
  const currentTierData = SKORE_TIERS[selectedTier];

  const processedTierTopics = useMemo(() => {
    let list = currentTierData.topics;
    if (tierSubjectFilter !== "all") {
      list = list.filter((t) => t.subject.toLowerCase() === tierSubjectFilter.toLowerCase());
    }
    if (tierSearch.trim()) {
      const q = tierSearch.toLowerCase();
      list = list.filter(
        (t) =>
          t.topic_name.toLowerCase().includes(q) ||
          (t.chapter && t.chapter.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => {
      if (tierSortOrder === "p_appear") return b.p_appear - a.p_appear;
      if (tierSortOrder === "questions") return b.question_count - a.question_count;
      if (tierSortOrder === "alpha") return a.topic_name.localeCompare(b.topic_name);
      return b.roi_score - a.roi_score; // default: highest ROI
    });
  }, [currentTierData, tierSubjectFilter, tierSearch, tierSortOrder]);

  const practiceStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    questions.forEach((q) => {
      const id = q.unique_id;
      if (q.question.type?.toLowerCase().includes("numerical")) {
        if (numericalResults[id] === "correct") correct++;
        else if (numericalResults[id] === "wrong") wrong++;
      } else {
        const userAns = selectedAnswers[id];
        if (userAns) {
          const expected = String(q.question.correct_answer || "A").trim().toUpperCase();
          if (userAns.toUpperCase() === expected) correct++;
          else wrong++;
        }
      }
    });
    const totalAttempted = correct + wrong;
    const accuracy = totalAttempted > 0 ? Math.round((correct / totalAttempted) * 100) : 0;
    return { correct, wrong, totalAttempted, accuracy };
  }, [questions, selectedAnswers, numericalResults]);

  return (
    <div className="space-y-5">
      {confettiActive && <ConfettiPop />}

      {/* ── GOAT Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/15 via-primary/10 to-purple-600/15 border border-amber-500/25 p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-widest uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              <Crown className="size-3" /> SPARK XPRO — THE GOAT FEATURE
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2 flex-wrap">
              <span>⚡ Spark Engine</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary font-bold">21,305 PYQs LIVE</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">2000–2026</span>
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              <span className="text-amber-500 font-bold">No one can beat this price with this many features.</span>
              {" "}FAISS vector clustering, appearance probability{" "}
              <span className="font-semibold text-foreground">(p_appear)</span>, ROI vectors. JEE Main + NEET · 169 topics.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isPremium ? (
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-1.5 border border-emerald-500/25">
                <Crown className="size-3.5 text-amber-500" />
                <span>XPRO Unlocked</span>
              </span>
            ) : (
              <Button asChild size="sm" className="bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold shadow-md">
                <Link to="/premium"><Crown className="size-3.5 mr-1.5" /> Unlock Xpro ₹{earlyBirdPrice}</Link>
              </Button>
            )}
            <div className="text-right text-xs hidden lg:block">
              <p className="font-black text-foreground">96.8% Success Rate</p>
              <p className="text-muted-foreground text-[11px]">NTA 2026 Calibrated</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        {[
          { id: "tiers", icon: <Target className="size-3.5" />, label: "Strategic Tiers", badge: "120/240/280" },
          { id: "practice", icon: <Zap className="size-3.5" />, label: "PYQ Solver", badge: `${totalCount.toLocaleString()}` },
          { id: "saved", icon: <Bookmark className="size-3.5" />, label: "Mistake Notebook", badge: `${bookmarkedIds.length}` },
          { id: "advisory", icon: <AlertTriangle className="size-3.5 text-rose-500" />, label: "NTA Advisory", badge: null },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as "tiers" | "practice" | "saved" | "advisory")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                activeTab === tab.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          TAB 1 — STRATEGIC TIERS
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "tiers" && (
        <div className="space-y-5">
          {/* Tier selector cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["TIER_1", "TIER_2", "TIER_3"] as const).map((tierKey) => {
              const tier = SKORE_TIERS[tierKey];
              const isActive = selectedTier === tierKey;
              const tierColors = {
                TIER_1: "from-sky-500/20 to-blue-600/20 border-sky-400/30",
                TIER_2: "from-amber-500/20 to-orange-600/20 border-amber-400/30",
                TIER_3: "from-rose-500/20 to-red-600/20 border-rose-400/30",
              };
              const tierBadgeColors = {
                TIER_1: "bg-gradient-to-r from-sky-500 to-blue-600",
                TIER_2: "bg-gradient-to-r from-amber-500 to-orange-600",
                TIER_3: "bg-gradient-to-r from-rose-500 to-red-600",
              };
              return (
                <div
                  key={tierKey}
                  onClick={() => setSelectedTier(tierKey)}
                  className={`cursor-pointer rounded-2xl p-5 border-2 transition-all bg-gradient-to-br ${tierColors[tierKey]} ${
                    isActive ? "ring-2 ring-primary shadow-lg scale-[1.01]" : "hover:scale-[1.005]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-[11px] font-black text-white px-2 py-0.5 rounded-full ${tierBadgeColors[tierKey]}`}>
                      {tierKey.replace("_", " ")}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">{tier.overview.marksTarget} / 300</span>
                  </div>
                  <h3 className="text-base font-black text-foreground leading-tight">{tier.title}</h3>
                  <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">{tier.targetDescription}</p>
                  <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-border/40 text-[11px]">
                    <div className="text-center">
                      <p className="font-black text-foreground">{tier.overview.topicsCount}</p>
                      <p className="text-muted-foreground">Clusters</p>
                    </div>
                    <div className="text-center">
                      <p className="font-black text-foreground">{tier.overview.totalQuestions.toLocaleString()}</p>
                      <p className="text-muted-foreground">PYQs</p>
                    </div>
                    <div className="text-center">
                      <p className="font-black text-foreground">{tier.overview.marksTarget}</p>
                      <p className="text-muted-foreground">Marks</p>
                    </div>
                  </div>
                  {isActive && (
                    <div className="flex items-center justify-end text-xs text-primary font-bold mt-2">
                      <span>Viewing</span><ChevronRight className="size-3.5" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active tier topic clusters */}
          <div className="rounded-2xl border border-border/70 bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border/60 bg-muted/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-foreground">{currentTierData.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {currentTierData.overview.topicsCount} Clusters Total · {processedTierTopics.length} Matched · Sorted by {tierSortOrder.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative min-w-[180px]">
                    <Search className="size-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search clusters..."
                      value={tierSearch}
                      onChange={(e) => setTierSearch(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                    />
                    {tierSearch && (
                      <button onClick={() => setTierSearch("")} className="absolute right-2.5 top-2 text-xs text-muted-foreground hover:text-foreground">×</button>
                    )}
                  </div>
                  <select
                    value={tierSortOrder}
                    onChange={(e: any) => setTierSortOrder(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value="roi">🔥 Highest ROI</option>
                    <option value="p_appear">🎯 High Appearance Prob</option>
                    <option value="questions">📚 Most Questions</option>
                    <option value="alpha">🔤 Alphabetical (A-Z)</option>
                  </select>
                </div>
              </div>

              {/* Subject Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: "all", label: `All (${currentTierData.topics.length})` },
                  { id: "physics", label: `⚛️ Physics (${currentTierData.topics.filter(t => t.subject === 'physics').length})` },
                  { id: "chemistry", label: `🧪 Chemistry (${currentTierData.topics.filter(t => t.subject === 'chemistry').length})` },
                  { id: "mathematics", label: `📐 Mathematics (${currentTierData.topics.filter(t => t.subject === 'mathematics').length})` },
                  { id: "biology", label: `🧬 Biology (${currentTierData.topics.filter(t => t.subject === 'biology').length})` },
                ].map((s) => {
                  const isSel = tierSubjectFilter === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setTierSubjectFilter(s.id as any)}
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        isSel
                          ? "bg-primary text-primary-foreground shadow-sm font-black"
                          : "bg-background text-muted-foreground hover:text-foreground border border-border"
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {processedTierTopics.length === 0 ? (
                <div className="col-span-2 p-12 text-center space-y-2">
                  <p className="text-sm font-bold text-muted-foreground">No clusters found matching your filter</p>
                  <Button size="sm" variant="outline" onClick={() => { setTierSubjectFilter("all"); setTierSearch(""); }} className="text-xs">Reset Filters</Button>
                </div>
              ) : processedTierTopics.map((topic, idx) => {
                const topicNameLower = topic.topic_name.toLowerCase();
                const isReduced = topicNameLower.includes("reduced");
                const isDeleted = topicNameLower.includes("out of syllabus");
                const subjectColors: Record<string, string> = {
                  chemistry: "text-green-600 dark:text-green-400 bg-green-500/10",
                  mathematics: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
                  physics: "text-purple-600 dark:text-purple-400 bg-purple-500/10",
                  biology: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
                };
                const subCls = subjectColors[topic.subject] || "text-primary bg-primary/10";
                const roiPct = Math.round(topic.roi_score * 100);
                return (
                  <div
                    key={topic.cluster_id}
                    className="rounded-xl border border-border/50 p-3.5 bg-muted/10 hover:bg-muted/30 transition-colors space-y-3"
                  >
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full text-muted-foreground bg-muted/60">
                          #{idx + 1}
                        </span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${subCls}`}>
                          {topic.subject}
                        </span>
                        {topic.p_appear >= 0.9 && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                            🔥 HOT
                          </span>
                        )}
                        {isReduced ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                            ⚠️ Reduced 2026
                          </span>
                        ) : isDeleted ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
                            🚫 Deleted
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                            ✨ Core Active
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                        {Math.round(topic.p_appear * 100)}%
                      </span>
                    </div>

                    {/* Topic name */}
                    <h4 className="text-sm font-bold text-foreground leading-snug">{topic.topic_name}</h4>

                    {/* Stats row */}
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>+{topic.marks} marks</span>
                      <span className="text-border">·</span>
                      <span>ROI {roiPct}%</span>
                      <span className="text-border">·</span>
                      <span>{topic.question_count} PYQs</span>
                    </div>

                    {/* ROI bar */}
                    <div className="h-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                        style={{ width: `${roiPct}%` }}
                      />
                    </div>

                    {/* Practice button */}
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-7 text-xs font-bold border-primary/30 text-primary hover:bg-primary/5 active:scale-95 transition-transform"
                      onClick={() => startTopicPractice(topic.topic_name, topic.subject, topic.question_count)}
                    >
                      <Play className="size-3 mr-1.5" /> Practice {topic.question_count} PYQs
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB 2 — PRECISION PYQ SOLVER
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "practice" && (
        <div className="space-y-4">
          {/* Filter Panel */}
          <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-3 shadow-sm">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
              {/* Exam */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Exam</label>
                <select
                  value={examFilter}
                  onChange={(e) => {
                    const nextExam = e.target.value;
                    setExamFilter(nextExam);
                    setSubjectFilter("all");
                    setTopicFilter("all");
                    void loadQuestions(1, false, { exam: nextExam, subject: "all", topic: "all" });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="JEE_MAIN">JEE Main</option>
                  <option value="NEET">NEET UG</option>
                  <option value="all">All Exams</option>
                </select>
              </div>

              {/* Subject */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Subject</label>
                <select
                  value={subjectFilter}
                  onChange={(e) => {
                    const nextSubj = e.target.value;
                    setSubjectFilter(nextSubj);
                    setTopicFilter("all");
                    void loadQuestions(1, false, { subject: nextSubj, topic: "all" });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="all">All Subjects</option>
                  {availableSubjects.map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Year</label>
                <select
                  value={yearFilter}
                  onChange={(e) => {
                    const nextYear = e.target.value === "all" ? "all" : parseInt(e.target.value, 10);
                    setYearFilter(nextYear);
                    void loadQuestions(1, false, { year: nextYear });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Type */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Type</label>
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setTypeFilter(nextType);
                    void loadQuestions(1, false, { type: nextType });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="all">All Types</option>
                  <option value="MCQ">MCQ</option>
                  <option value="Numerical">Numerical</option>
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Topic</label>
                <select
                  value={topicFilter}
                  onChange={(e) => {
                    const nextTopic = e.target.value;
                    setTopicFilter(nextTopic);
                    void loadQuestions(1, false, {
                      topic: nextTopic,
                      top_k: nextTopic !== "all" ? Math.max(batchSize, 250) : batchSize,
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="all">All Topics (General)</option>
                  {availableTopics.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Target Batch Size */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">Batch Size</label>
                <select
                  value={batchSize}
                  onChange={(e) => {
                    const sz = parseInt(e.target.value, 10);
                    setBatchSize(sz);
                    void loadQuestions(1, false, { top_k: sz });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value={40}>40 Questions</option>
                  <option value={100}>100 Questions</option>
                  <option value={200}>200 Questions</option>
                  <option value={350}>All Topic PYQs (350+)</option>
                </select>
              </div>
            </div>

            {/* Search + Apply row */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="size-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search concept, formula, keyword (Press / to focus)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadQuestions(1, false)}
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
              <Button size="sm" onClick={() => loadQuestions(1, false)} disabled={loading} className="font-bold text-xs h-8 px-4">
                {loading ? <RefreshCw className="size-3.5 animate-spin" /> : "Search"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setExamFilter("JEE_MAIN"); setSubjectFilter("all"); setTopicFilter("all"); setYearFilter("all"); setTypeFilter("all"); setSearchQuery(""); }}
                className="text-xs h-8 font-bold"
              >
                Reset
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowShortcutsModal(true)}
                className="text-xs h-8 font-bold px-2.5 text-muted-foreground hover:text-foreground"
                title="Keyboard Shortcuts (?)"
              >
                <Keyboard className="size-3.5" />
              </Button>
            </div>

            {/* Keyboard shortcuts hint + count */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground pt-1 border-t border-border/40">
              <div className="flex items-center gap-2 flex-wrap">
                {["A: Answer", "S: Solution", "B: Bookmark", "→/←: Navigate", "1-4: Select"].map((k) => (
                  <span key={k} className="flex items-center gap-1">
                    <kbd className="px-1 py-0.5 rounded bg-muted border border-border font-mono text-foreground text-[9px]">{k.split(":")[0]}</kbd>
                    <span>{k.split(":")[1]}</span>
                  </span>
                ))}
              </div>
              <span className="font-bold text-foreground text-xs">
                {totalCount.toLocaleString()} questions found
              </span>
            </div>
          </div>

          {/* Question Card */}
          {loading && questions.length === 0 ? (
            <div className="rounded-2xl border border-border/60 bg-card p-16 text-center space-y-3">
              <div className="size-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">Loading precision vectors from Spark Engine...</p>
            </div>
          ) : activeQuestion ? (
            <div className="space-y-3">
              {/* Live Session Scorecard */}
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-bold flex-wrap">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <Brain className="size-4 text-primary" />
                    <span>Accuracy: <strong className="text-emerald-500 font-black">{practiceStats.accuracy}%</strong></span>
                  </span>
                  <span className="text-border">·</span>
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> {practiceStats.correct} Correct
                  </span>
                  <span className="text-border">·</span>
                  <span className="flex items-center gap-1 text-rose-500">
                    <XCircle className="size-3.5" /> {practiceStats.wrong} Wrong
                  </span>
                  <span className="text-border">·</span>
                  <span className="text-muted-foreground">
                    Attempted: {practiceStats.totalAttempted} / {questions.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMimoExamAiEnabled((v) => !v)}
                    title="Toggle Mimo AI for PYQs (reads current question only when ON)"
                    className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-extrabold transition cursor-pointer ${
                      mimoExamAiEnabled
                        ? "border-brand/50 bg-brand/15 text-brand shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>🐾 Mimo AI:</span>
                    <span>{mimoExamAiEnabled ? "ON" : "OFF"}</span>
                  </button>
                  {mimoExamAiEnabled && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={openChat}
                      className="h-7 rounded-lg border-brand/40 px-2.5 text-xs font-extrabold text-brand hover:bg-brand/10"
                    >
                      Ask Mimo
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const shuffled = [...questions].sort(() => Math.random() - 0.5);
                      setQuestions(shuffled);
                      setActiveIndex(0);
                      toast.success("Shuffled questions!");
                    }}
                    className="h-7 text-xs font-bold px-2.5 rounded-lg"
                  >
                    <RefreshCw className="size-3 mr-1" /> Shuffle
                  </Button>
                </div>
              </div>

              {/* Question Index Palette (NTA Exam Style) */}
              {questions.length > 1 && (
                <div className="rounded-xl border border-border/60 bg-card p-3 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Target className="size-3.5 text-primary" />
                      <span>Question Navigator ({questions.length} loaded of {totalCount.toLocaleString()})</span>
                    </span>
                    <span className="text-[11px] text-primary">Click any number to jump</span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                    {questions.map((q, idx) => {
                      const isCurrent = idx === activeIndex;
                      const userAns = selectedAnswers[q.unique_id];
                      const numRes = numericalResults[q.unique_id];
                      const isCorrect = numRes === "correct" || (userAns && userAns.toUpperCase() === String(q.question.correct_answer || "A").trim().toUpperCase());
                      const isWrong = numRes === "wrong" || (userAns && userAns.toUpperCase() !== String(q.question.correct_answer || "A").trim().toUpperCase());
                      const isSaved = bookmarkedIds.includes(q.unique_id);
                      return (
                        <button
                          key={q.unique_id}
                          onClick={() => {
                            setActiveIndex(idx);
                            questionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                          className={`size-7 rounded-lg text-xs font-bold shrink-0 transition flex items-center justify-center relative ${
                            isCurrent
                              ? "bg-primary text-primary-foreground shadow ring-2 ring-primary/40 font-black"
                              : isCorrect
                              ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 font-bold"
                              : isWrong
                              ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/40 font-bold"
                              : "bg-muted/40 text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {idx + 1}
                          {isSaved && (
                            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-amber-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div ref={questionRef} className="rounded-2xl border border-border/70 bg-card shadow-sm space-y-0 overflow-hidden">
              {/* Question meta bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-muted/20 border-b border-border/60">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                    {activeQuestion.question.exam} · {activeQuestion.question.year || "PYQ"}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground capitalize">
                    {activeQuestion.question.subject}
                  </span>
                  {activeQuestion.question.type && (
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                      activeQuestion.question.type.includes("Numerical")
                        ? "border-orange-400/40 text-orange-600 bg-orange-500/10"
                        : "border-blue-400/40 text-blue-600 bg-blue-500/10"
                    }`}>
                      {activeQuestion.question.type}
                    </span>
                  )}
                  {activeQuestion.question.topic?.toLowerCase().includes("reduced") && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 border border-rose-400/30">
                      ⚠ Syllabus Reduced
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleBookmark(activeQuestion)}
                    className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-muted transition-colors"
                  >
                    {bookmarkedIds.includes(activeQuestion.unique_id) ? (
                      <BookmarkCheck className="size-3.5 text-amber-500 fill-amber-500" />
                    ) : (
                      <Bookmark className="size-3.5 text-muted-foreground" />
                    )}
                    <span className="text-muted-foreground">Save (B)</span>
                  </button>
                  <button
                    onClick={exportQuestion}
                    className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
                  >
                    <Download className="size-3.5" />
                  </button>
                  {activeQuestion.question.url && (
                    <a
                      href={activeQuestion.question.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Topic chip */}
                {activeQuestion.question.topic && (
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    📌 {activeQuestion.question.topic}
                  </div>
                )}

                {/* Question text */}
                <div className="flex items-start gap-3">
                  <span className="size-7 rounded-lg bg-primary/10 text-primary font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                    Q{activeIndex + 1}
                  </span>
                  <div className="text-sm md:text-base font-medium text-foreground leading-relaxed flex-1">
                    <MathText
                      text={
                        activeQuestion.question.html &&
                        (activeQuestion.question.html.includes("<mjx-container") || activeQuestion.question.html.includes("<img"))
                          ? activeQuestion.question.html
                          : activeQuestion.question.text
                      }
                    />
                  </div>
                </div>

                {/* Question Options (MCQ, Assertion-Reason, Match-the-Following) */}
                {activeQuestion.question.options &&
                  Object.keys(activeQuestion.question.options).length > 0 &&
                  !activeQuestion.question.type?.toLowerCase().includes("numerical") && (
                  <div className="space-y-2.5">
                    {(["A", "B", "C", "D"] as const).map((optKey, oIdx) => {
                      const opt = activeQuestion.question.options?.[optKey];
                      if (!opt) return null;
                      const qId = activeQuestion.unique_id;
                      const isSelected = selectedAnswers[qId] === optKey;
                      const isCorrect = activeQuestion.question.correct_answer === optKey;
                      const isRevealed = revealedAnswers[qId];
                      const hasAnswered = !!selectedAnswers[qId];

                      let cls = "border-border/60 bg-muted/10 hover:bg-muted/40 hover:border-border cursor-pointer";
                      if (isSelected && isCorrect) cls = "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500 cursor-default";
                      else if (isSelected && !isCorrect) cls = "border-rose-500 bg-rose-500/10 ring-1 ring-rose-500 cursor-default";
                      else if (!isSelected && isRevealed && isCorrect) cls = "border-emerald-400/60 bg-emerald-500/8 cursor-default";
                      else if (!isSelected && hasAnswered && isCorrect) cls = "border-emerald-400/60 bg-emerald-500/8 cursor-default";
                      else if (hasAnswered) cls = "border-border/40 opacity-60 cursor-default";

                      return (
                        <div
                          key={optKey}
                          onClick={() => !hasAnswered && handleMCQSelect(qId, optKey, activeQuestion.question.correct_answer)}
                          className={`rounded-xl p-3.5 border transition-all flex items-center justify-between gap-3 text-sm ${cls}`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="size-6 rounded-md bg-background/80 border border-border/60 font-black text-xs flex items-center justify-center shrink-0 text-foreground">
                              {oIdx + 1}
                            </span>
                            <div className="font-medium text-foreground leading-snug min-w-0">
                              <MathText
                                text={
                                  opt.html && (opt.html.includes("<mjx-container") || opt.html.includes("<img"))
                                    ? opt.html
                                    : opt.text || opt.html?.replace(/<[^>]+>/g, "") || ""
                                }
                                isOption
                              />
                            </div>
                          </div>
                          {isSelected && (
                            isCorrect
                              ? <CheckCircle2 className="size-5 text-emerald-500 shrink-0" />
                              : <XCircle className="size-5 text-rose-500 shrink-0" />
                          )}
                          {!isSelected && (isRevealed || hasAnswered) && isCorrect && (
                            <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Numerical Input (Numerical Questions or questions without options) */}
                {((!activeQuestion.question.options || Object.keys(activeQuestion.question.options).length === 0) ||
                  activeQuestion.question.type?.toLowerCase().includes("numerical")) && (
                  <div className="rounded-xl border border-orange-400/30 bg-orange-500/5 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-orange-600 dark:text-orange-400">
                      <Hash className="size-3.5" />
                      <span>Numerical Answer Type</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Enter your numerical answer..."
                        value={numericalInputs[activeQuestion.unique_id] || ""}
                        onChange={(e) => setNumericalInputs((p) => ({ ...p, [activeQuestion.unique_id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && handleNumericalSubmit(activeQuestion.unique_id, activeQuestion.question.correct_answer)}
                        disabled={!!numericalResults[activeQuestion.unique_id]}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25 bg-background ${
                          numericalResults[activeQuestion.unique_id] === "correct"
                            ? "border-emerald-500 ring-1 ring-emerald-500"
                            : numericalResults[activeQuestion.unique_id] === "wrong"
                            ? "border-rose-500 ring-1 ring-rose-500"
                            : "border-border"
                        }`}
                      />
                      <Button
                        size="sm"
                        onClick={() => handleNumericalSubmit(activeQuestion.unique_id, activeQuestion.question.correct_answer)}
                        disabled={!!numericalResults[activeQuestion.unique_id]}
                        className="font-bold"
                      >
                        Submit
                      </Button>
                    </div>
                    {numericalResults[activeQuestion.unique_id] && (
                      <div className={`flex items-center gap-2 text-xs font-bold ${
                        numericalResults[activeQuestion.unique_id] === "correct" ? "text-emerald-600" : "text-rose-600"
                      }`}>
                        {numericalResults[activeQuestion.unique_id] === "correct" ? (
                          <><CheckCircle2 className="size-3.5" /> Correct!</>
                        ) : (
                          <><XCircle className="size-3.5" /> Incorrect. Correct: {activeQuestion.question.correct_answer}</>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/50">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant={revealedAnswers[activeQuestion.unique_id] ? "default" : "outline"}
                      className="text-xs font-bold h-8"
                      onClick={() => setRevealedAnswers((p) => ({ ...p, [activeQuestion.unique_id]: !p[activeQuestion.unique_id] }))}
                    >
                      {revealedAnswers[activeQuestion.unique_id] ? <EyeOff className="size-3.5 mr-1" /> : <Eye className="size-3.5 mr-1" />}
                      {revealedAnswers[activeQuestion.unique_id] ? "Hide Answer (A)" : "Show Answer (A)"}
                    </Button>
                    <Button
                      size="sm"
                      variant={revealedSolutions[activeQuestion.unique_id] ? "default" : "outline"}
                      className="text-xs font-bold h-8"
                      onClick={() => setRevealedSolutions((p) => ({ ...p, [activeQuestion.unique_id]: !p[activeQuestion.unique_id] }))}
                    >
                      <BookOpen className="size-3.5 mr-1" />
                      {revealedSolutions[activeQuestion.unique_id] ? "Hide Solution (S)" : "Solution (S)"}
                    </Button>
                  </div>

                  {/* Navigation */}
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" disabled={activeIndex === 0} onClick={goPrev} className="h-8 text-xs font-bold">
                      <ChevronLeft className="size-3.5 mr-1" /> Prev
                    </Button>
                    <span className="text-xs font-bold text-muted-foreground px-1">
                      {activeIndex + 1} / {questions.length}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activeIndex >= questions.length - 1 && !hasMore}
                      onClick={() => {
                        if (activeIndex < questions.length - 1) goNext();
                        else if (hasMore) loadQuestions(currentPage + 1, true);
                      }}
                      className="h-8 text-xs font-bold"
                    >
                      Next <ChevronRight className="size-3.5 ml-1" />
                    </Button>
                  </div>
                </div>

                {/* Solution Drawer */}
                {revealedSolutions[activeQuestion.unique_id] && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="flex items-center justify-between text-xs font-bold text-primary">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="size-4" />
                        Correct Answer: Option {activeQuestion.question.correct_answer}
                      </span>
                      <span className="text-muted-foreground font-normal">Step-by-Step Derivation</span>
                    </div>
                    <div className="text-xs md:text-sm text-foreground/90 whitespace-pre-line leading-relaxed font-mono bg-background/50 rounded-lg p-3 border border-border/40">
                      <MathText text={activeQuestion.question.solution_text || "Full derivation available at the source link above."} />
                    </div>
                    {activeQuestion.question.url && (
                      <a
                        href={activeQuestion.question.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
                      >
                        <ExternalLink className="size-3" /> View full solution on ExamSide
                      </a>
                    )}
                  </div>
                )}

                {/* Load More */}
                {activeIndex === questions.length - 1 && hasMore && (
                  <div className="flex justify-center pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadQuestions(currentPage + 1, true)}
                      disabled={loading}
                      className="font-bold text-xs"
                    >
                      {loading ? <RefreshCw className="size-3.5 animate-spin mr-1.5" /> : null}
                      Load More Questions
                    </Button>
                  </div>
                )}
              </div>
            </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/60 bg-card p-16 text-center space-y-3">
              <Search className="size-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">No questions match this filter.</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setSubjectFilter("all"); setTopicFilter("all"); setYearFilter("all"); setTypeFilter("all"); setSearchQuery(""); }}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB 3 — MISTAKE NOTEBOOK
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "saved" && (
        <div className="rounded-2xl border border-border/70 bg-card shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border/60 bg-muted/20">
            <div>
              <h3 className="text-base font-black text-foreground">📔 Mistake Notebook</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Bookmarked PYQs for targeted revision</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                {bookmarkedIds.length} saved
              </span>
              {bookmarkedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 font-bold px-2"
                  onClick={() => {
                    if (window.confirm("Clear all saved questions from your Mistake Notebook?")) {
                      localStorage.removeItem("spark_engine_bookmarks_v2");
                      setBookmarkedIds([]);
                      setSavedQuestions([]);
                      toast.info("Mistake Notebook cleared");
                    }
                  }}
                >
                  <Trash2 className="size-3 mr-1" /> Clear All
                </Button>
              )}
            </div>
          </div>

          {bookmarkedIds.length === 0 ? (
            <div className="p-16 text-center space-y-4">
              <Bookmark className="size-12 text-muted-foreground/25 mx-auto" />
              <div>
                <p className="text-sm font-bold text-muted-foreground">Your notebook is empty.</p>
                <p className="text-xs text-muted-foreground mt-1">Press <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px]">B</kbd> while practicing to save hard questions here.</p>
              </div>
              <Button size="sm" onClick={() => setActiveTab("practice")}>
                <Play className="size-3.5 mr-1.5" /> Start Practicing
              </Button>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {savedQuestions.length > 0 ? savedQuestions.map((q, idx) => (
                <div key={q.unique_id} className="rounded-xl border border-border/60 p-3.5 bg-muted/10 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black text-muted-foreground">#{idx + 1}</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-primary">{q.question.exam}</span>
                      <span className="text-[10px] font-semibold text-muted-foreground capitalize">{q.question.subject}</span>
                      {q.question.year && <span className="text-[10px] text-muted-foreground">{q.question.year}</span>}
                    </div>
                    <button
                      onClick={() => handleBookmark(q)}
                      className="text-xs text-rose-500 hover:text-rose-600 font-bold shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="text-xs font-medium text-foreground line-clamp-2 leading-relaxed">
                    <MathText text={q.question.text} />
                  </p>
                  {q.question.topic && (
                    <p className="text-[10px] text-muted-foreground">📌 {q.question.topic}</p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-bold"
                      onClick={() => {
                        const t = q.question.topic || "all";
                        const e = q.question.exam || "JEE_MAIN";
                        const s = q.question.subject || "all";
                        setTopicFilter(t);
                        setExamFilter(e);
                        setSubjectFilter(s);
                        setActiveTab("practice");
                        void loadQuestions(1, false, { exam: e, subject: s, topic: t });
                      }}
                    >
                      Re-Test
                    </Button>
                    {q.question.url && (
                      <a href={q.question.url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost" className="h-7 text-xs font-bold">
                          <ExternalLink className="size-3 mr-1" /> Source
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              )) : bookmarkedIds.map((id, idx) => (
                <div key={id} className="rounded-xl border border-border/60 p-3 bg-muted/10 flex items-center justify-between text-xs">
                  <span className="font-mono text-foreground font-semibold">#{idx + 1} · {id}</span>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="h-7 text-xs font-bold" onClick={() => { setSearchQuery(id); setActiveTab("practice"); }}>
                      Re-Test
                    </Button>
                    <button onClick={() => { toggleSkoreBookmark(id); setBookmarkedIds(getSkoreBookmarks()); setSavedQuestions(getBookmarkedQuestions()); }} className="text-rose-500 font-bold">Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB 4 — NTA ADVISORY
         ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "advisory" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/70 bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border/60 bg-muted/20">
              <h3 className="text-base font-black text-foreground flex items-center gap-2">
                <AlertTriangle className="size-4 text-rose-500" />
                NTA Reduced Syllabus & Advisory Guide
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Official NTA curriculum changes — do not waste time on removed topics.</p>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Removed topics */}
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-3">
                <h4 className="font-black text-rose-600 dark:text-rose-400 text-sm flex items-center gap-1.5">
                  <XCircle className="size-4" /> Removed from JEE Main 2024–26
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {[
                    ["Maths", "Mathematical Induction, Mathematical Reasoning, 3D Planes (partial)"],
                    ["Physics", "Communication Systems, Transistors, Potentiometer, Rolling Motion"],
                    ["Chemistry", "Solid State, Surface Chemistry, States of Matter, Polymers, Chemistry in Everyday Life, Hydrogen, s-Block Elements"],
                  ].map(([subj, topics]) => (
                    <li key={subj} className="flex gap-2">
                      <span className="font-black text-rose-600 dark:text-rose-400 shrink-0">{subj}:</span>
                      <span>{topics}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* High-yield focus */}
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-3">
                <h4 className="font-black text-emerald-600 dark:text-emerald-400 text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" /> High-Yield Focus (Tier 1)
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {[
                    ["Modern Physics & Dual Nature", "8–12 marks, 96% appearance probability"],
                    ["Vectors & 3D Lines", "8 marks, formula-based, guaranteed"],
                    ["Electrochemistry & Kinetics", "Predictable numericals with fixed formulas"],
                    ["Genetics & Mol. Biology (NEET)", "16–20 marks directly from NCERT lines"],
                    ["Coordinate Geometry", "8 marks, Ellipse + Parabola most asked"],
                    ["Organic Chemistry (JEE)", "8 marks, Aldehydes/Ketones + N-compounds"],
                  ].map(([topic, desc]) => (
                    <li key={topic} className="flex gap-2">
                      <span className="text-emerald-500 shrink-0">✓</span>
                      <span><strong className="text-foreground">{topic}:</strong> {desc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* NEET advisory */}
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
                <h4 className="font-black text-amber-600 dark:text-amber-400 text-sm flex items-center gap-1.5">
                  <AlertTriangle className="size-4" /> NEET UG Advisory
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {[
                    "NEET 2024: 180 Qs — Biology 90, Physics 45, Chemistry 45",
                    "Biology dominates — 50% of paper from NCERT verbatim",
                    "Zoology & Botany have equal weightage (45 each)",
                    "Genetics + Cell Biology = 25–30 marks guaranteed",
                    "Ecology & Evolution = 15–20 marks, often neglected but important",
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-amber-500 shrink-0">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Spark Engine tips */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
                <h4 className="font-black text-primary text-sm flex items-center gap-1.5">
                  <Sparkles className="size-4" /> Spark Engine Strategy
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {[
                    "Start with Tier 1 topics — they cover 40% of your marks in 30% of the syllabus",
                    "Filter by Year 2024–2026 for recent pattern questions",
                    "Use Numerical filter to drill integer-type questions separately",
                    "Save wrong answers to Mistake Notebook — revisit before exam",
                    "\"Syllabus Reduced\" topics still appear — don't skip them",
                    "Use search (S) + topic filter together for laser-focused practice",
                  ].map((tip) => (
                    <li key={tip} className="flex gap-2">
                      <span className="text-primary shrink-0">⚡</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Keyboard Shortcuts Modal ── */}
      {showShortcutsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Keyboard className="size-4 text-primary" />
                <h3 className="text-base font-black text-foreground">Keyboard Shortcuts</h3>
              </div>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="size-7 rounded-lg hover:bg-muted grid place-items-center text-muted-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { keys: ["j", "→", "n"], desc: "Next question" },
                { keys: ["k", "←", "p"], desc: "Previous question" },
                { keys: ["1", "2", "3", "4"], desc: "Select Option A, B, C, D" },
                { keys: ["a"], desc: "Toggle Answer reveal" },
                { keys: ["s"], desc: "Toggle Step-by-step Solution" },
                { keys: ["b"], desc: "Bookmark to Mistake Notebook" },
                { keys: ["/"], desc: "Focus search input" },
                { keys: ["?"], desc: "Toggle this shortcuts guide" },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-1 border-b border-border/30 last:border-none">
                  <span className="text-muted-foreground font-medium">{item.desc}</span>
                  <div className="flex items-center gap-1">
                    {item.keys.map((k) => (
                      <kbd key={k} className="px-2 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground text-[11px]">
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Button size="sm" className="w-full font-bold" onClick={() => setShowShortcutsModal(false)}>
                Got it (Esc)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
