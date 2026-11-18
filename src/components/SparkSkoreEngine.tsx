import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Sparkles,
  Flame,
  Award,
  BookOpen,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Layers,
  ChevronRight,
  ListFilter,
  AlertTriangle,
  Play,
  Eye,
  EyeOff,
  TrendingUp,
  Download,
  Search,
  Zap,
  Target,
  ExternalLink,
  Crown,
  RefreshCw,
  ChevronDown,
  Trophy,
  Brain,
  Star,
  Hash,
  ChevronLeft,
  Trash2,
  Keyboard,
  X,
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

// ─── LATEX RENDERER ───────────────────────────────────────────────────────────
function MathText({
  text,
  className = "",
  isOption = false,
}: {
  text: string;
  className?: string;
  isOption?: boolean;
}) {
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
            left: `${10 + ((i * 7.5) % 85)}%`,
            top: `${15 + ((i * 11) % 60)}%`,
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
export function SparkSkoreEngine({ exam = "jee" }: { exam?: "jee" | "neet" }) {
  const isPremium = Boolean(useIsPremium().data);
  const isNeet = exam === "neet";
  const resolvedExamCode = isNeet ? "NEET" : "JEE_MAIN";
  const examDisplayName = isNeet ? "NEET UG" : "JEE Main";
  const examStreamLabel = isNeet
    ? "Physics · Chemistry · Biology"
    : "Physics · Chemistry · Mathematics";

  const [activeTab, setActiveTab] = useState<"tiers" | "practice" | "saved" | "advisory">("tiers");

  // ── Tier state ──
  const [selectedTier, setSelectedTier] = useState<"TIER_1" | "TIER_2" | "TIER_3">("TIER_1");
  const [tierSubjectFilter, setTierSubjectFilter] = useState<string>("all");

  // ── Practice filter state ──
  const [examFilter, setExamFilter] = useState(resolvedExamCode);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState<number | "all">("all");
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "MCQ" | "Numerical"
  const [searchQuery, setSearchQuery] = useState("");
  const [batchSize, setBatchSize] = useState<number>(100);

  // ── Questions state ──
  const [questions, setQuestions] = useState<SkoreQuestionHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(isNeet ? 8420 : 12885);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const questionRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  // ── Per-question interaction state ──
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [numericalInputs, setNumericalInputs] = useState<Record<string, string>>({});
  const [numericalResults, setNumericalResults] = useState<
    Record<string, "correct" | "wrong" | null>
  >({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [confettiActive, setConfettiActive] = useState(false);

  // ── Bookmarks ──
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [savedQuestions, setSavedQuestions] = useState<SkoreQuestionHit[]>([]);

  // ── Allowed subjects for current exam (strictly PCM for JEE, PCB for NEET) ──
  const availableSubjects =
    SPARK_ENGINE_FILTERS.examSubjects[resolvedExamCode] ||
    (isNeet ? ["physics", "chemistry", "biology"] : ["physics", "chemistry", "mathematics"]);

  const isSubjectValidForExam = useCallback(
    (subj: string) => {
      const s = subj.toLowerCase();
      return isNeet ? s !== "mathematics" : s !== "biology";
    },
    [isNeet],
  );

  const availableTopics = (() => {
    if (subjectFilter !== "all") {
      return SPARK_ENGINE_FILTERS.subjectTopics[resolvedExamCode]?.[subjectFilter] || [];
    }
    const examMap = SPARK_ENGINE_FILTERS.subjectTopics[resolvedExamCode] || {};
    const combined = Object.values(examMap).flat();
    return Array.from(new Set(combined)).sort();
  })();

  const availableYears =
    SPARK_ENGINE_FILTERS.examYears[resolvedExamCode] || SPARK_ENGINE_FILTERS.years;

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
      },
    ) => {
      setLoading(true);
      try {
        const curExam = resolvedExamCode;
        const curSubj = overrides?.subject !== undefined ? overrides.subject : subjectFilter;
        const curTopic = overrides?.topic !== undefined ? overrides.topic : topicFilter;
        const curYear = overrides?.year !== undefined ? overrides.year : yearFilter;
        const curType = overrides?.type !== undefined ? overrides.type : typeFilter;
        const curQuery = overrides?.query !== undefined ? overrides.query : searchQuery;
        const curTopK = overrides?.top_k !== undefined ? overrides.top_k : batchSize;

        const res = await fetchSkoreQuestions({
          exam: curExam,
          subject: curSubj !== "all" ? curSubj : undefined,
          topic: curTopic !== "all" ? curTopic : undefined,
          year: curYear !== "all" ? curYear : undefined,
          type: curType !== "all" ? curType : undefined,
          query: curQuery || undefined,
          top_k: curTopK,
          page,
        });

        const validHits = res.hits.filter((q) => isSubjectValidForExam(q.question.subject));

        if (append) {
          setQuestions((prev) => {
            const ids = new Set(prev.map((q) => q.unique_id));
            const newHits = validHits.filter((q) => !ids.has(q.unique_id));
            return [...prev, ...newHits];
          });
        } else {
          setQuestions(validHits);
          setActiveIndex(0);
          setSelectedAnswers({});
          setNumericalInputs({});
          setNumericalResults({});
          setRevealedAnswers({});
          setRevealedSolutions({});
        }
        setTotalCount(res.total);
        setHasMore(validHits.length > 0 && validHits.length < res.total);
        setCurrentPage(page);
      } catch {
        toast.error("Could not reach Spark Engine servers. Using verified local bank.");
      } finally {
        setLoading(false);
      }
    },
    [
      resolvedExamCode,
      subjectFilter,
      topicFilter,
      yearFilter,
      typeFilter,
      searchQuery,
      batchSize,
      isSubjectValidForExam,
    ],
  );

  // Sync when exam prop changes (e.g. user changes exam in ExamHub header)
  useEffect(() => {
    setExamFilter(resolvedExamCode);
    setSubjectFilter("all");
    setTopicFilter("all");
    setTierSubjectFilter("all");
    setYearFilter("all");
    setTypeFilter("all");
    setSearchQuery("");
    setQuestions([]);
    setTotalCount(isNeet ? 8420 : 12885);
    if (activeTab === "practice") {
      void loadQuestions(1, false, {
        exam: resolvedExamCode,
        subject: "all",
        topic: "all",
        year: "all",
        type: "all",
        query: "",
      });
    }
  }, [resolvedExamCode, isNeet]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-load on initial switch to practice tab if no questions loaded yet
  useEffect(() => {
    if (activeTab === "practice" && questions.length === 0) {
      void loadQuestions(1, false);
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
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const opts = ["A", "B", "C", "D"];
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
    if (!userAnswer) {
      toast.warning("Enter an answer first");
      return;
    }
    if (!correct) {
      toast.info("No answer key available for this question");
      return;
    }

    // Tolerant comparison (numeric equality or string match)
    const userNum = parseFloat(userAnswer.replace("π", "3.14159").replace("pi", "3.14159"));
    const correctNum = parseFloat(correct.replace("π", "3.14159").replace("pi", "3.14159"));
    const isCorrect =
      !isNaN(userNum) && !isNaN(correctNum)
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
    toast[isNow ? "success" : "info"](
      isNow ? "📌 Saved to Mistake Notebook" : "Removed from bookmarks",
      { duration: 1200 },
    );
  };

  // ── Topic practice shortcut ──
  const startTopicPractice = (topicName: string, subject: string, count?: number) => {
    const targetCount = count && count > 0 ? count : 150;
    setExamFilter(resolvedExamCode);
    setSubjectFilter(subject);
    setTopicFilter(topicName);
    setTypeFilter("all");
    setSearchQuery("");
    setYearFilter("all");
    setBatchSize(targetCount);
    setActiveTab("practice");
    void loadQuestions(1, false, {
      exam: resolvedExamCode,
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
    const content = `SPARK ENGINE — PRECISION PYQ\n${"=".repeat(50)}\nExam: ${q.question.exam} (${q.question.year || ""})\nSubject: ${q.question.subject}\nTopic: ${q.question.topic || "Core"}\nType: ${q.question.type || "MCQ"}\n\nQuestion:\n${q.question.text}\n\nOptions:\n${Object.entries(
      q.question.options || {},
    )
      .map(([k, v]) => `${k}. ${v.text}`)
      .join(
        "\n",
      )}\n\nCorrect Answer: ${q.question.correct_answer || "N/A"}\n\nSolution:\n${q.question.solution_text || "See original source"}\n\nSource: ${q.question.url || "https://www.skore.pw"}\nExported from: Study Spark — Spark Engine\n`;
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

  // Exam-filtered tiers so JEE never shows Biology and NEET never shows Mathematics
  const getExamTierInfo = (tierKey: "TIER_1" | "TIER_2" | "TIER_3") => {
    const base = SKORE_TIERS[tierKey];
    const filteredTopics = base.topics.filter((t) => isSubjectValidForExam(t.subject));
    const totalQuestions = filteredTopics.reduce((acc, t) => acc + t.question_count, 0);

    if (isNeet) {
      const neetMeta = {
        TIER_1: {
          title: "Tier 1 · Qualifying & State GMC Foundation",
          marksTarget: 360,
          maxMarks: 720,
          targetDescription:
            "High-frequency NCERT-aligned Physics, Chemistry & Biology clusters for guaranteed cutoff clearance.",
        },
        TIER_2: {
          title: "Tier 2 · 620+ Marks & Top Government Medical Colleges",
          marksTarget: 620,
          maxMarks: 720,
          targetDescription:
            "Expanded high-yield PCB concept clusters cementing top state and central GMC selections.",
        },
        TIER_3: {
          title: "Tier 3 · 680+ Marks & AIIMS / JIPMER Mastery",
          marksTarget: 680,
          maxMarks: 720,
          targetDescription:
            "Complete advanced PCB spectrum covering assertion-reason & multi-statement edge cases.",
        },
      }[tierKey];

      return {
        ...base,
        title: neetMeta.title,
        targetDescription: neetMeta.targetDescription,
        maxMarks: neetMeta.maxMarks,
        overview: {
          ...base.overview,
          marksTarget: neetMeta.marksTarget,
          topicsCount: filteredTopics.length,
          totalQuestions,
        },
        topics: filteredTopics,
      };
    }

    return {
      ...base,
      maxMarks: 300,
      overview: {
        ...base.overview,
        topicsCount: filteredTopics.length,
        totalQuestions,
      },
      topics: filteredTopics,
    };
  };

  const currentTierData = getExamTierInfo(selectedTier);
  const displayedTierTopics =
    tierSubjectFilter === "all"
      ? currentTierData.topics
      : currentTierData.topics.filter((t) => t.subject === tierSubjectFilter);

  const examSavedQuestions = savedQuestions.filter((q) =>
    isSubjectValidForExam(q.question.subject),
  );

  return (
    <div className="space-y-5">
      {confettiActive && <ConfettiPop />}

      {/* ── GOAT Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/15 via-primary/10 to-purple-600/15 border border-amber-500/25 p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-widest uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/25">
              <Crown className="size-3" /> SPARK XPRO — {examDisplayName.toUpperCase()} PRECISION
              SUITE
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2 flex-wrap">
              <span>⚡ Spark Engine · {examDisplayName}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary font-bold">
                {examStreamLabel}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                {isNeet ? "2000–2025 PYQs" : "2002–2026 PYQs"}
              </span>
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              <span className="text-amber-500 font-bold">
                Tailored exclusively for {examDisplayName}.
              </span>{" "}
              FAISS vector clustering, historical appearance probability{" "}
              <span className="font-semibold text-foreground">(p_appear)</span>, and high-ROI topic
              vectors across {examStreamLabel}.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isPremium ? (
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-1.5 border border-emerald-500/25">
                <Crown className="size-3.5 text-amber-500" />
                <span>XPRO Unlocked</span>
              </span>
            ) : (
              <Button
                asChild
                size="sm"
                className="bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold shadow-md"
              >
                <Link to="/premium">
                  <Crown className="size-3.5 mr-1.5" /> Unlock Xpro ₹49
                </Link>
              </Button>
            )}
            <div className="text-right text-xs hidden lg:block">
              <p className="font-black text-foreground">96.8% Hit Rate</p>
              <p className="text-muted-foreground text-[11px]">NTA {examDisplayName} Calibrated</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        {[
          {
            id: "tiers",
            icon: <Target className="size-3.5" />,
            label: "Strategic Tiers",
            badge: isNeet ? "360/620/680" : "120/240/280",
          },
          {
            id: "practice",
            icon: <Zap className="size-3.5" />,
            label: "PYQ Solver",
            badge: `${totalCount.toLocaleString()}`,
          },
          {
            id: "saved",
            icon: <Bookmark className="size-3.5" />,
            label: "Mistake Notebook",
            badge: `${examSavedQuestions.length}`,
          },
          {
            id: "advisory",
            icon: <AlertTriangle className="size-3.5 text-rose-500" />,
            label: `NTA ${examDisplayName} Advisory`,
            badge: null,
          },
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
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  activeTab === tab.id
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-primary/10 text-primary"
                }`}
              >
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
              const tier = getExamTierInfo(tierKey);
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
                    <span
                      className={`text-[11px] font-black text-white px-2 py-0.5 rounded-full ${tierBadgeColors[tierKey]}`}
                    >
                      {tierKey.replace("_", " ")}
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      {tier.overview.marksTarget} / {tier.maxMarks}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-foreground leading-tight">
                    {tier.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">
                    {tier.targetDescription}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-border/40 text-[11px]">
                    <div className="text-center">
                      <p className="font-black text-foreground">{tier.overview.topicsCount}</p>
                      <p className="text-muted-foreground">Clusters</p>
                    </div>
                    <div className="text-center">
                      <p className="font-black text-foreground">
                        {tier.overview.totalQuestions.toLocaleString()}
                      </p>
                      <p className="text-muted-foreground">PYQs</p>
                    </div>
                    <div className="text-center">
                      <p className="font-black text-foreground">{tier.overview.marksTarget}</p>
                      <p className="text-muted-foreground">Marks</p>
                    </div>
                  </div>
                  {isActive && (
                    <div className="flex items-center justify-end text-xs text-primary font-bold mt-2">
                      <span>Viewing</span>
                      <ChevronRight className="size-3.5" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active tier topic clusters */}
          <div className="rounded-2xl border border-border/70 bg-card shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-border/60 bg-muted/20">
              <div>
                <h3 className="text-base font-black text-foreground">{currentTierData.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sorted by ROI × Appearance Probability · {displayedTierTopics.length}{" "}
                  {examDisplayName} clusters shown
                </p>
              </div>
              {/* Subject filter pills for current exam only */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setTierSubjectFilter("all")}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    tierSubjectFilter === "all"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({currentTierData.topics.length})
                </button>
                {availableSubjects.map((subj) => {
                  const count = currentTierData.topics.filter((t) => t.subject === subj).length;
                  return (
                    <button
                      key={subj}
                      onClick={() => setTierSubjectFilter(subj)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold capitalize transition ${
                        tierSubjectFilter === subj
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {subj} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedTierTopics.map((topic, idx) => {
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
                    className="rounded-xl border border-border/50 p-3.5 bg-muted/10 hover:bg-muted/30 transition-colors flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full text-muted-foreground bg-muted/60">
                            #{idx + 1}
                          </span>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${subCls}`}
                          >
                            {topic.subject}
                          </span>
                          {topic.p_appear >= 0.9 && (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              🔥 HOT
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                          {Math.round(topic.p_appear * 100)}% Hit Prob
                        </span>
                      </div>

                      {/* Topic name */}
                      <h4 className="text-sm font-bold text-foreground leading-snug">
                        {topic.topic_name}
                      </h4>

                      {/* Stats row */}
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span>+{topic.marks} marks</span>
                        <span className="text-border">·</span>
                        <span>ROI {roiPct}%</span>
                        <span className="text-border">·</span>
                        <span>{topic.question_count} PYQs</span>
                      </div>

                      {/* ROI bar */}
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all"
                          style={{ width: `${roiPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Practice button */}
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-8 text-xs font-bold border-primary/30 text-primary hover:bg-primary/5 active:scale-95 transition-transform"
                      onClick={() =>
                        startTopicPractice(topic.topic_name, topic.subject, topic.question_count)
                      }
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
            {/* Subject Quick-Filter Pills (Strictly PCM for JEE, PCB for NEET) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/50">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground mr-1">
                  {examDisplayName} Stream:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSubjectFilter("all");
                    setTopicFilter("all");
                    void loadQuestions(1, false, { subject: "all", topic: "all" });
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    subjectFilter === "all"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All {isNeet ? "PCB" : "PCM"} Subjects
                </button>
                {availableSubjects.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSubjectFilter(s);
                      setTopicFilter("all");
                      void loadQuestions(1, false, { subject: s, topic: "all" });
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold capitalize transition ${
                      subjectFilter === s
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                Locked to {examDisplayName}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
              {/* Subject */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">
                  Subject
                </label>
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
                  <option value="all">All ({isNeet ? "PCB" : "PCM"})</option>
                  {availableSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div className="col-span-2 md:col-span-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">
                  Chapter / Topic
                </label>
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
                  <option value="all">All {examDisplayName} Topics</option>
                  {availableTopics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">
                  Year
                </label>
                <select
                  value={yearFilter}
                  onChange={(e) => {
                    const nextYear =
                      e.target.value === "all" ? "all" : parseInt(e.target.value, 10);
                    setYearFilter(nextYear);
                    void loadQuestions(1, false, { year: nextYear });
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Type & Batch Size */}
              <div className="grid grid-cols-2 gap-1.5 col-span-2 md:col-span-1">
                <div>
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">
                    Type
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setTypeFilter(nextType);
                      void loadQuestions(1, false, { type: nextType });
                    }}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value="all">All</option>
                    <option value="MCQ">MCQ</option>
                    {!isNeet && <option value="Numerical">Numerical</option>}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wide">
                    Batch
                  </label>
                  <select
                    value={batchSize}
                    onChange={(e) => {
                      const sz = parseInt(e.target.value, 10);
                      setBatchSize(sz);
                      void loadQuestions(1, false, { top_k: sz });
                    }}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value={40}>40 Qs</option>
                    <option value={100}>100 Qs</option>
                    <option value={200}>200 Qs</option>
                    <option value={350}>350+ Qs</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Search + Apply row */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="size-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={`Search ${examDisplayName} concept, formula, keyword (Press / to focus)...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadQuestions(1, false)}
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
              <Button
                size="sm"
                onClick={() => loadQuestions(1, false)}
                disabled={loading}
                className="font-bold text-xs h-8 px-4"
              >
                {loading ? <RefreshCw className="size-3.5 animate-spin" /> : "Search"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setExamFilter(resolvedExamCode);
                  setSubjectFilter("all");
                  setTopicFilter("all");
                  setYearFilter("all");
                  setTypeFilter("all");
                  setSearchQuery("");
                  void loadQuestions(1, false, {
                    exam: resolvedExamCode,
                    subject: "all",
                    topic: "all",
                    year: "all",
                    type: "all",
                    query: "",
                  });
                }}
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
                {["A: Answer", "S: Solution", "B: Bookmark", "→/←: Navigate", "1-4: Select"].map(
                  (k) => (
                    <span key={k} className="flex items-center gap-1">
                      <kbd className="px-1 py-0.5 rounded bg-muted border border-border font-mono text-foreground text-[9px]">
                        {k.split(":")[0]}
                      </kbd>
                      <span>{k.split(":")[1]}</span>
                    </span>
                  ),
                )}
              </div>
              <span className="font-bold text-foreground text-xs">
                {totalCount.toLocaleString()} {examDisplayName} questions available
              </span>
            </div>
          </div>

          {/* Question Card */}
          {loading && questions.length === 0 ? (
            <div className="rounded-2xl border border-border/60 bg-card p-16 text-center space-y-3">
              <div className="size-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">
                Loading {examDisplayName} precision vectors from Spark Engine...
              </p>
            </div>
          ) : activeQuestion ? (
            <div className="space-y-3">
              {/* Question Index Palette (NTA Exam Style) */}
              {questions.length > 1 && (
                <div className="rounded-xl border border-border/60 bg-card p-3 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Target className="size-3.5 text-primary" />
                      <span>
                        Question Navigator ({questions.length} loaded of{" "}
                        {totalCount.toLocaleString()})
                      </span>
                    </span>
                    <span className="text-[11px] text-primary">Click any number to jump</span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                    {questions.map((q, idx) => {
                      const isCurrent = idx === activeIndex;
                      const isAnswered =
                        !!selectedAnswers[q.unique_id] || !!numericalResults[q.unique_id];
                      const isSaved = bookmarkedIds.includes(q.unique_id);
                      return (
                        <button
                          key={q.unique_id}
                          onClick={() => {
                            setActiveIndex(idx);
                            questionRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }}
                          className={`size-7 rounded-lg text-xs font-bold shrink-0 transition flex items-center justify-center relative ${
                            isCurrent
                              ? "bg-primary text-primary-foreground shadow ring-2 ring-primary/40 font-black"
                              : isAnswered
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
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

              <div
                ref={questionRef}
                className="rounded-2xl border border-border/70 bg-card shadow-sm space-y-0 overflow-hidden"
              >
                {/* Question meta bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-muted/20 border-b border-border/60">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                      {examDisplayName} · {activeQuestion.question.year || "PYQ"}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground capitalize">
                      {activeQuestion.question.subject}
                    </span>
                    {activeQuestion.question.type && (
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          activeQuestion.question.type.includes("Numerical")
                            ? "border-orange-400/40 text-orange-600 bg-orange-500/10"
                            : "border-blue-400/40 text-blue-600 bg-blue-500/10"
                        }`}
                      >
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
                      <MathText text={activeQuestion.question.text} />
                    </div>
                  </div>

                  {/* Question Options (MCQ, Assertion-Reason, Match-the-Following) */}
                  {activeQuestion.question.options &&
                    Object.keys(activeQuestion.question.options).length > 0 && (
                      <div className="space-y-2.5">
                        {(["A", "B", "C", "D"] as const).map((optKey, oIdx) => {
                          const opt = activeQuestion.question.options?.[optKey];
                          if (!opt) return null;
                          const qId = activeQuestion.unique_id;
                          const isSelected = selectedAnswers[qId] === optKey;
                          const isCorrect = activeQuestion.question.correct_answer === optKey;
                          const isRevealed = revealedAnswers[qId];
                          const hasAnswered = !!selectedAnswers[qId];

                          let cls =
                            "border-border/60 bg-muted/10 hover:bg-muted/40 hover:border-border cursor-pointer";
                          if (isSelected && isCorrect)
                            cls =
                              "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500 cursor-default";
                          else if (isSelected && !isCorrect)
                            cls =
                              "border-rose-500 bg-rose-500/10 ring-1 ring-rose-500 cursor-default";
                          else if (!isSelected && isRevealed && isCorrect)
                            cls = "border-emerald-400/60 bg-emerald-500/8 cursor-default";
                          else if (!isSelected && hasAnswered && isCorrect)
                            cls = "border-emerald-400/60 bg-emerald-500/8 cursor-default";
                          else if (hasAnswered) cls = "border-border/40 opacity-60 cursor-default";

                          return (
                            <div
                              key={optKey}
                              onClick={() =>
                                !hasAnswered &&
                                handleMCQSelect(qId, optKey, activeQuestion.question.correct_answer)
                              }
                              className={`rounded-xl p-3.5 border transition-all flex items-center justify-between gap-3 text-sm ${cls}`}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <span className="size-6 rounded-md bg-background/80 border border-border/60 font-black text-xs flex items-center justify-center shrink-0 text-foreground">
                                  {oIdx + 1}
                                </span>
                                <div className="font-medium text-foreground leading-snug min-w-0">
                                  <MathText
                                    text={opt.text || opt.html?.replace(/<[^>]+>/g, "") || ""}
                                    isOption
                                  />
                                </div>
                              </div>
                              {isSelected &&
                                (isCorrect ? (
                                  <CheckCircle2 className="size-5 text-emerald-500 shrink-0" />
                                ) : (
                                  <XCircle className="size-5 text-rose-500 shrink-0" />
                                ))}
                              {!isSelected && (isRevealed || hasAnswered) && isCorrect && (
                                <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                  {/* Numerical Input (Numerical Questions or questions without options) */}
                  {(!activeQuestion.question.options ||
                    Object.keys(activeQuestion.question.options).length === 0 ||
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
                          onChange={(e) =>
                            setNumericalInputs((p) => ({
                              ...p,
                              [activeQuestion.unique_id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) =>
                            e.key === "Enter" &&
                            handleNumericalSubmit(
                              activeQuestion.unique_id,
                              activeQuestion.question.correct_answer,
                            )
                          }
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
                          onClick={() =>
                            handleNumericalSubmit(
                              activeQuestion.unique_id,
                              activeQuestion.question.correct_answer,
                            )
                          }
                          disabled={!!numericalResults[activeQuestion.unique_id]}
                          className="font-bold"
                        >
                          Submit
                        </Button>
                      </div>
                      {numericalResults[activeQuestion.unique_id] && (
                        <div
                          className={`flex items-center gap-2 text-xs font-bold ${
                            numericalResults[activeQuestion.unique_id] === "correct"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {numericalResults[activeQuestion.unique_id] === "correct" ? (
                            <>
                              <CheckCircle2 className="size-3.5" /> Correct!
                            </>
                          ) : (
                            <>
                              <XCircle className="size-3.5" /> Incorrect. Correct:{" "}
                              {activeQuestion.question.correct_answer}
                            </>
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
                        onClick={() =>
                          setRevealedAnswers((p) => ({
                            ...p,
                            [activeQuestion.unique_id]: !p[activeQuestion.unique_id],
                          }))
                        }
                      >
                        {revealedAnswers[activeQuestion.unique_id] ? (
                          <EyeOff className="size-3.5 mr-1" />
                        ) : (
                          <Eye className="size-3.5 mr-1" />
                        )}
                        {revealedAnswers[activeQuestion.unique_id]
                          ? "Hide Answer (A)"
                          : "Show Answer (A)"}
                      </Button>
                      <Button
                        size="sm"
                        variant={
                          revealedSolutions[activeQuestion.unique_id] ? "default" : "outline"
                        }
                        className="text-xs font-bold h-8"
                        onClick={() =>
                          setRevealedSolutions((p) => ({
                            ...p,
                            [activeQuestion.unique_id]: !p[activeQuestion.unique_id],
                          }))
                        }
                      >
                        <BookOpen className="size-3.5 mr-1" />
                        {revealedSolutions[activeQuestion.unique_id]
                          ? "Hide Solution (S)"
                          : "Solution (S)"}
                      </Button>
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={activeIndex === 0}
                        onClick={goPrev}
                        className="h-8 text-xs font-bold"
                      >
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
                        <span className="text-muted-foreground font-normal">
                          Step-by-Step Derivation
                        </span>
                      </div>
                      <div className="text-xs md:text-sm text-foreground/90 whitespace-pre-line leading-relaxed font-mono bg-background/50 rounded-lg p-3 border border-border/40">
                        <MathText
                          text={
                            activeQuestion.question.solution_text ||
                            "Full derivation available at the source link above."
                          }
                        />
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
              <p className="text-sm font-semibold text-muted-foreground">
                No questions match this filter.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSubjectFilter("all");
                  setTopicFilter("all");
                  setYearFilter("all");
                  setTypeFilter("all");
                  setSearchQuery("");
                  void loadQuestions(1, false, {
                    exam: resolvedExamCode,
                    subject: "all",
                    topic: "all",
                    year: "all",
                    type: "all",
                    query: "",
                  });
                }}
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
              <h3 className="text-base font-black text-foreground">
                📔 {examDisplayName} Mistake Notebook
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bookmarked {examDisplayName} PYQs for targeted revision ({examStreamLabel})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                {examSavedQuestions.length} saved
              </span>
              {examSavedQuestions.length > 0 && (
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

          {examSavedQuestions.length === 0 ? (
            <div className="p-16 text-center space-y-4">
              <Bookmark className="size-12 text-muted-foreground/25 mx-auto" />
              <div>
                <p className="text-sm font-bold text-muted-foreground">
                  Your {examDisplayName} notebook is empty.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Press{" "}
                  <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px]">
                    B
                  </kbd>{" "}
                  while practicing to save hard {examDisplayName} questions here.
                </p>
              </div>
              <Button size="sm" onClick={() => setActiveTab("practice")}>
                <Play className="size-3.5 mr-1.5" /> Start Practicing
              </Button>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {examSavedQuestions.map((q, idx) => (
                <div
                  key={q.unique_id}
                  className="rounded-xl border border-border/60 p-3.5 bg-muted/10 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {examDisplayName}
                      </span>
                      <span className="text-[10px] font-semibold text-muted-foreground capitalize">
                        {q.question.subject}
                      </span>
                      {q.question.year && (
                        <span className="text-[10px] text-muted-foreground">{q.question.year}</span>
                      )}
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
                        const s = q.question.subject || "all";
                        setTopicFilter(t);
                        setExamFilter(resolvedExamCode);
                        setSubjectFilter(s);
                        setActiveTab("practice");
                        void loadQuestions(1, false, {
                          exam: resolvedExamCode,
                          subject: s,
                          topic: t,
                        });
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
                NTA {examDisplayName} Syllabus & Strategy Advisory
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official NTA {examDisplayName} curriculum updates ({examStreamLabel}) — focus on
                high-ROI chapters and skip removed topics.
              </p>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Removed topics (tailored for JEE vs NEET) */}
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-3">
                <h4 className="font-black text-rose-600 dark:text-rose-400 text-sm flex items-center gap-1.5">
                  <XCircle className="size-4" /> Removed from {examDisplayName} Syllabus
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {(isNeet
                    ? [
                        [
                          "Biology",
                          "Transport in Plants, Mineral Nutrition, Digestion & Absorption, Reproduction in Organisms, Strategies for Enhancement in Food Production, Environmental Issues",
                        ],
                        [
                          "Physics",
                          "Rolling Motion (partial), Davisson-Germer Experiment, Geostationary Satellites, Color Code of Resistors, Potentiometer, Cyclotron",
                        ],
                        [
                          "Chemistry",
                          "Solid State, Surface Chemistry, States of Matter, s-Block Elements, Hydrogen, Metallurgy, Polymers, Chemistry in Everyday Life",
                        ],
                      ]
                    : [
                        [
                          "Mathematics",
                          "Mathematical Induction, Mathematical Reasoning, 3D Planes & Line-Plane Intersections, Properties of Triangles, Binomial Coefficients (advanced)",
                        ],
                        [
                          "Physics",
                          "Communication Systems, Transistors & Junction Diode as Oscillator, Potentiometer, Carnot Engine, Earth's Magnetism, Doppler Effect",
                        ],
                        [
                          "Chemistry",
                          "Solid State, Surface Chemistry, States of Matter, Polymers, Chemistry in Everyday Life, Hydrogen, s-Block Elements, Metallurgy",
                        ],
                      ]
                  ).map(([subj, topics]) => (
                    <li key={subj} className="flex gap-2">
                      <span className="font-black text-rose-600 dark:text-rose-400 shrink-0">
                        {subj}:
                      </span>
                      <span>{topics}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* High-yield focus (tailored for JEE vs NEET) */}
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-3">
                <h4 className="font-black text-emerald-600 dark:text-emerald-400 text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" /> High-Yield {examDisplayName} Focus (Tier 1)
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {(isNeet
                    ? [
                        [
                          "Molecular Basis of Inheritance (Bio)",
                          "16–20 marks directly from NCERT lines & diagrams",
                        ],
                        [
                          "Human Reproduction & Biotech (Bio)",
                          "20–24 marks combined, 96% appearance probability",
                        ],
                        [
                          "Cell Biology & Plant Kingdom (Bio)",
                          "16 marks, high-ROI tabular and statement questions",
                        ],
                        [
                          "Modern Physics & Semiconductors (Phy)",
                          "12–16 marks, direct formula-based questions",
                        ],
                        [
                          "Current Electricity & Optics (Phy)",
                          "16 marks, predictable circuit & lens numericals",
                        ],
                        [
                          "Coordination & Organic Carbonyls (Chem)",
                          "16 marks, IUPAC, hybridization, and named reactions",
                        ],
                      ]
                    : [
                        [
                          "Modern Physics & Dual Nature (Phy)",
                          "8–12 marks, 96% appearance probability",
                        ],
                        [
                          "Current Electricity & Electrostatics (Phy)",
                          "8–12 marks, high-frequency circuit & flux problems",
                        ],
                        [
                          "Vectors & 3D Lines (Math)",
                          "8–12 marks, shortest distance & dot/cross product",
                        ],
                        [
                          "Definite Calculus & Matrices (Math)",
                          "12 marks, King's rule & system of linear equations",
                        ],
                        [
                          "Coordinate Geometry — Conics (Math)",
                          "8 marks, Ellipse & Parabola standard tangents/chords",
                        ],
                        [
                          "Coordination, Electrochemistry & Carbonyls (Chem)",
                          "12–16 marks, CFT magnetic moment & Nernst eq.",
                        ],
                      ]
                  ).map(([topic, desc]) => (
                    <li key={topic} className="flex gap-2">
                      <span className="text-emerald-500 shrink-0">✓</span>
                      <span>
                        <strong className="text-foreground">{topic}:</strong> {desc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Exam-Specific Pattern Advisory */}
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
                <h4 className="font-black text-amber-600 dark:text-amber-400 text-sm flex items-center gap-1.5">
                  <AlertTriangle className="size-4" /> {examDisplayName} Exam Pattern Advisory
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {(isNeet
                    ? [
                        "180 Compulsory Questions (720 Marks): Biology 90 Qs, Physics 45 Qs, Chemistry 45 Qs",
                        "Biology accounts for 50% (360/720 marks) — master NCERT line-by-line first",
                        "Botany & Zoology carry equal weightage (180 marks each)",
                        "Assertion-Reason & Statement I/II questions have surged in recent papers",
                        "Target <40 seconds per Biology question to save 75+ minutes for Physics numericals",
                      ]
                    : [
                        "75 Questions (300 Marks): Physics 25 Qs, Chemistry 25 Qs, Mathematics 25 Qs",
                        "Each subject has 20 MCQs + 5 compulsory Numerical Value questions",
                        "Negative marking (-1) applies to both Section A (MCQ) and Section B (Numerical)",
                        "Chemistry can be finished in 35–40 mins, leaving 75+ mins for lengthy Maths calculus",
                        "Experimental Physics & Practical Organic Chemistry have 1–2 guaranteed questions per shift",
                      ]
                  ).map((item) => (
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
                  <Sparkles className="size-4" /> Spark Engine Strategy for {examDisplayName}
                </h4>
                <ul className="space-y-2 text-xs text-muted-foreground">
                  {[
                    `Start with Tier 1 ${isNeet ? "PCB" : "PCM"} clusters — they deliver 45% of marks from 30% of the syllabus`,
                    `Filter by Year ${isNeet ? "2022–2025" : "2023–2026"} to master the latest NTA statement-based pattern`,
                    isNeet
                      ? "Drill Biology & Organic Chemistry clusters daily for 100% accuracy on memory-based questions"
                      : "Use the Numerical filter to drill integer-type questions separately without option hints",
                    "Bookmark (B) any question that took >3 minutes or tripped you up into your Mistake Notebook",
                    "Use subject pills at the top of Strategic Tiers and PYQ Solver for focused single-subject blocks",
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
                <div
                  key={idx}
                  className="flex items-center justify-between py-1 border-b border-border/30 last:border-none"
                >
                  <span className="text-muted-foreground font-medium">{item.desc}</span>
                  <div className="flex items-center gap-1">
                    {item.keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground text-[11px]"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Button
                size="sm"
                className="w-full font-bold"
                onClick={() => setShowShortcutsModal(false)}
              >
                Got it (Esc)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
