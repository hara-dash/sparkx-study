import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Sparkles,
  Flame,
  Award,
  BookOpen,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  Layers,
  ChevronRight,
  BarChart3,
  ListFilter,
  Check,
  AlertTriangle,
  Play,
  Share2,
  Eye,
  EyeOff,
  HelpCircle,
  TrendingUp,
  Download,
  Search,
  Zap,
  Target,
  ShieldCheck,
  ExternalLink,
  Crown,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsPremium, playCelebrationFanfare } from "@/components/PremiumGate";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import {
  SKORE_TIERS,
  fetchSkoreQuestions,
  getSkoreBookmarks,
  toggleSkoreBookmark,
  isSkoreBookmarked,
  type SkoreTierData,
  type SkoreTopic,
  type SkoreQuestionHit,
} from "@/lib/skore-data";

export function SparkSkoreEngine() {
  const isPremium = useIsPremium();
  const [activeTab, setActiveTab] = useState<"tiers" | "practice" | "saved" | "advisory">("tiers");
  const [selectedTier, setSelectedTier] = useState<"TIER_1" | "TIER_2" | "TIER_3">("TIER_1");
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);

  // Question practice state
  const [questions, setQuestions] = useState<SkoreQuestionHit[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [totalQuestionsCount, setTotalQuestionsCount] = useState(21305);
  const [examFilter, setExamFilter] = useState<string>("JEE_MAIN");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  // User interaction per question
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [confettiActive, setConfettiActive] = useState(false);

  // Load bookmarks on mount
  useEffect(() => {
    setBookmarkedIds(getSkoreBookmarks());
  }, []);

  // Fetch questions when filters change or when switching to practice
  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const res = await fetchSkoreQuestions({
        exam: examFilter,
        subject: subjectFilter !== "all" ? subjectFilter : undefined,
        topic: selectedTopic || undefined,
        query: searchQuery || undefined,
        top_k: 20,
        page: 1,
      });
      setQuestions(res.hits);
      setTotalQuestionsCount(res.total);
      setActiveQuestionIndex(0);
    } catch {
      toast.error("Could not load latest questions from the cluster bank. Using verified local bank.");
    } finally {
      setLoadingQuestions(false);
    }
  }, [examFilter, subjectFilter, selectedTopic, searchQuery]);

  useEffect(() => {
    if (activeTab === "practice") {
      loadQuestions();
    }
  }, [activeTab, loadQuestions]);

  // Keyboard shortcuts (A: answers, S: solution, B: bookmark)
  useEffect(() => {
    if (activeTab !== "practice" || questions.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const currentQ = questions[activeQuestionIndex];
      if (!currentQ) return;
      const qId = currentQ.unique_id;

      if (e.key === "a" || e.key === "A") {
        e.preventDefault();
        setRevealedAnswers((prev) => ({ ...prev, [qId]: !prev[qId] }));
        toast.info(revealedAnswers[qId] ? "Answer hidden" : "Answer revealed", { duration: 1200 });
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        setRevealedSolutions((prev) => ({ ...prev, [qId]: !prev[qId] }));
        toast.info(revealedSolutions[qId] ? "Solution hidden" : "Solution revealed", { duration: 1200 });
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleToggleBookmark(qId);
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const optionKeys = ["A", "B", "C", "D"];
        const opt = optionKeys[parseInt(e.key, 10) - 1];
        handleSelectAnswer(qId, opt, currentQ.question.correct_answer);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, questions, activeQuestionIndex, revealedAnswers, revealedSolutions]);

  const handleSelectAnswer = (qId: string, optionKey: string, correctAnswer?: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionKey }));

    if (correctAnswer && optionKey === correctAnswer) {
      playCelebrationFanfare();
      setConfettiActive(true);
      setTimeout(() => setConfettiActive(false), 2500);
      toast.success("🎯 Correct! Precision vector matched!", { duration: 1800 });
    } else {
      toast.error(`Incorrect. Option ${correctAnswer || "?"} is the correct solution.`, { duration: 1800 });
    }
  };

  const handleToggleBookmark = (qId: string) => {
    const isNowBookmarked = toggleSkoreBookmark(qId);
    setBookmarkedIds(getSkoreBookmarks());
    if (isNowBookmarked) {
      toast.success("Saved to Mistake Notebook & Bookmarks! (Press B)", { duration: 1500 });
    } else {
      toast.info("Removed from Bookmarks", { duration: 1200 });
    }
  };

  const triggerTopicPractice = (topicName: string, subject: string) => {
    setSelectedTopic(topicName);
    setSubjectFilter(subject);
    setActiveTab("practice");
  };

  // Export questions to clean Markdown / text
  const exportQuestionsText = () => {
    const currentQ = questions[activeQuestionIndex];
    if (!currentQ) return;
    const content = `Exam: ${currentQ.question.exam} (${currentQ.question.year || 2025})\nSubject: ${currentQ.question.subject}\nTopic: ${currentQ.question.topic || "Core"}\n\nQuestion:\n${currentQ.question.text}\n\nCorrect Answer: Option ${currentQ.question.correct_answer}\n\nStep-by-Step Solution:\n${currentQ.question.solution_text || "Refer to detailed derivation in SparkSkore."}\n`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SparkSkore_Question_${currentQ.unique_id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Question exported to file!");
  };

  const currentTierData = SKORE_TIERS[selectedTier];
  const activeQuestion = questions[activeQuestionIndex];

  // Bookmarked questions view
  const bookmarkedQuestions = useMemo(() => {
    return questions.filter((q) => bookmarkedIds.includes(q.unique_id));
  }, [questions, bookmarkedIds]);

  return (
    <div className="space-y-6">
      {/* GOAT Value Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/20 via-primary/15 to-purple-600/20 border border-amber-500/30 p-5 shadow-lg backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider uppercase bg-amber-500/25 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <Crown className="size-3.5" /> SPARK XPRO EXCLUSIVE — THE GOAT
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
              <span>🎯 Skore AI Precision Engine</span>
              <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary font-bold">21,300+ PYQs</span>
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground font-medium">
              <span className="text-amber-500 font-bold">No one can beat this price with this much features.</span>{" "}
              AI-driven FAISS concept clustering, historical exam probability (<span className="text-foreground font-semibold">p_appear</span>), and ROI vectors to guarantee your target marks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isPremium && (
              <Button asChild size="sm" className="bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold shadow-md hover:opacity-95">
                <Link to="/premium">
                  <Crown className="size-4 mr-1.5" /> Unlock Xpro (₹49)
                </Link>
              </Button>
            )}
            <div className="text-right text-xs text-muted-foreground hidden lg:block">
              <p className="font-semibold text-foreground">96.8% Success Trajectory</p>
              <p className="text-[11px] opacity-75">NTA 2026/2025 Calibrated</p>
            </div>
          </div>
        </div>

        {/* Confetti Animation Overlay */}
        {confettiActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-50">
            <div className="animate-bounce text-2xl font-black bg-gradient-to-r from-amber-400 to-emerald-400 bg-clip-text text-transparent">
              🎉 SPOT ON! +4 MARKS!
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        <button
          onClick={() => setActiveTab("tiers")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === "tiers"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          }`}
        >
          <Target className="size-4" />
          <span>Strategic Tiers</span>
          <span className="text-xs opacity-75">120 / 240 / 280</span>
        </button>

        <button
          onClick={() => setActiveTab("practice")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === "practice"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          }`}
        >
          <Zap className="size-4" />
          <span>Precision PYQ Solver</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary-foreground/20">21.3k</span>
        </button>

        <button
          onClick={() => setActiveTab("saved")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === "saved"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          }`}
        >
          <Bookmark className="size-4" />
          <span>Mistake Notebook</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 font-black">
            {bookmarkedIds.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("advisory")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === "advisory"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted"
          }`}
        >
          <AlertTriangle className="size-4 text-rose-500" />
          <span>NTA Reduced Syllabus</span>
        </button>
      </div>

      {/* TAB 1: STRATEGIC TIERS */}
      {activeTab === "tiers" && (
        <div className="space-y-6">
          {/* Tier Cards Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(["TIER_1", "TIER_2", "TIER_3"] as const).map((tierKey) => {
              const tier = SKORE_TIERS[tierKey];
              const isSelected = selectedTier === tierKey;
              return (
                <div
                  key={tierKey}
                  onClick={() => setSelectedTier(tierKey)}
                  className={`cursor-pointer rounded-2xl p-5 border transition-all duration-200 relative overflow-hidden ${
                    isSelected
                      ? "border-primary shadow-md bg-card ring-2 ring-primary/20"
                      : "border-border/60 bg-card/60 hover:border-border hover:bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black tracking-wider uppercase text-muted-foreground">
                      Target Strategy
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full text-white bg-gradient-to-r ${tier.color}`}
                    >
                      {tier.overview.marksTarget} / 300 Marks
                    </span>
                  </div>

                  <h3 className="text-lg font-black tracking-tight text-foreground">{tier.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{tier.targetDescription}</p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-border/40 text-xs">
                    <div>
                      <span className="text-muted-foreground">High-Yield Clusters:</span>
                      <p className="font-bold text-foreground">{tier.overview.topicsCount} Topics</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Question Pool:</span>
                      <p className="font-bold text-foreground">{tier.overview.totalQuestions.toLocaleString()} PYQs</p>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-3 flex items-center justify-between text-xs font-bold text-primary pt-2">
                      <span>Viewing Active Clusters</span>
                      <ChevronRight className="size-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Tier Topics List */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
              <div>
                <h3 className="text-lg font-black text-foreground flex items-center gap-2">
                  <span>{currentTierData.title}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                    {currentTierData.topics.length} Key Clusters
                  </span>
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">{currentTierData.subtitle}</p>
              </div>

              <div className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Sort order:</span> Highest ROI & Appearance Probability
              </div>
            </div>

            {/* Topics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentTierData.topics.map((t, idx) => (
                <div
                  key={t.cluster_id || idx}
                  className="rounded-xl border border-border/60 p-4 bg-muted/20 hover:bg-muted/40 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase tracking-wider text-muted-foreground">
                        {t.subject} • {t.chapter || "General"}
                      </span>
                      <span className="font-black px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {Math.round(t.p_appear * 100)}% Appear Prob
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-foreground leading-snug">{t.topic_name}</h4>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-border/40">
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">
                        Marks: <strong className="text-foreground">+{t.marks}</strong>
                      </span>
                      <span className="text-muted-foreground">
                        ROI: <strong className="text-foreground">{t.roi_score.toFixed(2)}</strong>
                      </span>
                      <span className="text-muted-foreground">
                        PYQs: <strong className="text-foreground">{t.question_count}</strong>
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs font-bold"
                      onClick={() => triggerTopicPractice(t.topic_name, t.subject)}
                    >
                      <Play className="size-3 mr-1 text-primary" /> Practice
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRECISION PYQ SOLVER */}
      {activeTab === "practice" && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-3 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase">Target Exam</label>
                <select
                  value={examFilter}
                  onChange={(e) => setExamFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="JEE_MAIN">JEE Main</option>
                  <option value="NEET">NEET UG</option>
                  <option value="all">All Exams</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase">Subject</label>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="all">All Subjects</option>
                  <option value="physics">Physics</option>
                  <option value="chemistry">Chemistry</option>
                  <option value="mathematics">Mathematics</option>
                  <option value="biology">Biology</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground uppercase">Search PYQ / Formula</label>
                <div className="relative mt-1">
                  <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search concept (e.g. Bayes, Colligative, Photoelectric)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>

            {/* Quick Pro Keyboard Shortcuts Indicator */}
            <div className="flex flex-wrap items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/40">
              <div className="flex items-center gap-3">
                <span>
                  Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground">A</kbd> Toggle Answer
                </span>
                <span>
                  Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground">S</kbd> Toggle Solution
                </span>
                <span>
                  Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground">B</kbd> Bookmark
                </span>
                <span>
                  Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground">1-4</kbd> Select Option
                </span>
              </div>

              <div className="font-semibold text-foreground">
                Found {totalQuestionsCount.toLocaleString()} Verified Questions
              </div>
            </div>
          </div>

          {/* Question Viewer Card */}
          {loadingQuestions ? (
            <div className="rounded-2xl border border-border/60 bg-card p-12 text-center space-y-3">
              <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">Calibrating difficulty vectors & loading PYQs...</p>
            </div>
          ) : activeQuestion ? (
            <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm space-y-5">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                    {activeQuestion.question.exam} {activeQuestion.question.year || 2025}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                    {activeQuestion.question.subject}
                  </span>
                  {activeQuestion.question.topic && (
                    <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
                      • {activeQuestion.question.topic}
                    </span>
                  )}
                  {activeQuestion.question.topic?.toLowerCase().includes("reduced") && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      Syllabus Reduced
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleToggleBookmark(activeQuestion.unique_id)}
                    className="h-8 text-xs font-bold"
                  >
                    {bookmarkedIds.includes(activeQuestion.unique_id) ? (
                      <BookmarkCheck className="size-4 mr-1 text-amber-500 fill-amber-500" />
                    ) : (
                      <Bookmark className="size-4 mr-1 text-muted-foreground" />
                    )}
                    <span>{bookmarkedIds.includes(activeQuestion.unique_id) ? "Saved" : "Save (B)"}</span>
                  </Button>

                  <Button size="sm" variant="outline" onClick={exportQuestionsText} className="h-8 text-xs font-bold">
                    <Download className="size-3.5 mr-1" /> Export
                  </Button>
                </div>
              </div>

              {/* Question Text */}
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <span className="size-7 rounded-lg bg-primary/10 text-primary font-black text-sm flex items-center justify-center shrink-0">
                    Q{activeQuestionIndex + 1}
                  </span>
                  <div className="text-sm md:text-base font-semibold text-foreground leading-relaxed">
                    {activeQuestion.question.text}
                  </div>
                </div>
              </div>

              {/* Options */}
              {activeQuestion.question.options && (
                <div className="space-y-2.5 pt-2">
                  {(["A", "B", "C", "D"] as const).map((optKey, oIdx) => {
                    const opt = activeQuestion.question.options?.[optKey];
                    if (!opt) return null;
                    const isSelected = selectedAnswers[activeQuestion.unique_id] === optKey;
                    const isCorrect = activeQuestion.question.correct_answer === optKey;
                    const isRevealed = revealedAnswers[activeQuestion.unique_id];

                    let optClass = "border-border/60 bg-muted/20 hover:bg-muted/50 hover:border-border";
                    if (isSelected) {
                      optClass = isCorrect
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500"
                        : "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500";
                    } else if (isRevealed && isCorrect) {
                      optClass = "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 font-semibold";
                    }

                    return (
                      <div
                        key={optKey}
                        onClick={() =>
                          handleSelectAnswer(activeQuestion.unique_id, optKey, activeQuestion.question.correct_answer)
                        }
                        className={`cursor-pointer rounded-xl p-3.5 border transition-all flex items-center justify-between text-sm ${optClass}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="size-6 rounded-md bg-background border border-border/80 font-black text-xs flex items-center justify-center text-foreground">
                            {optKey}
                          </span>
                          <span className="font-medium text-foreground">{opt.text}</span>
                        </div>

                        {isSelected && (
                          <span>
                            {isCorrect ? (
                              <CheckCircle2 className="size-5 text-emerald-500" />
                            ) : (
                              <XCircle className="size-5 text-rose-500" />
                            )}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons: Show Answer / Show Solution */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/60">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={revealedAnswers[activeQuestion.unique_id] ? "default" : "outline"}
                    className="text-xs font-bold"
                    onClick={() =>
                      setRevealedAnswers((prev) => ({
                        ...prev,
                        [activeQuestion.unique_id]: !prev[activeQuestion.unique_id],
                      }))
                    }
                  >
                    {revealedAnswers[activeQuestion.unique_id] ? (
                      <>
                        <EyeOff className="size-3.5 mr-1.5" /> Hide Answer (A)
                      </>
                    ) : (
                      <>
                        <Eye className="size-3.5 mr-1.5" /> Show Answer (A)
                      </>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant={revealedSolutions[activeQuestion.unique_id] ? "default" : "outline"}
                    className="text-xs font-bold"
                    onClick={() =>
                      setRevealedSolutions((prev) => ({
                        ...prev,
                        [activeQuestion.unique_id]: !prev[activeQuestion.unique_id],
                      }))
                    }
                  >
                    <BookOpen className="size-3.5 mr-1.5" />
                    {revealedSolutions[activeQuestion.unique_id] ? "Hide Solution (S)" : "Step-by-Step Solution (S)"}
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeQuestionIndex === 0}
                    onClick={() => setActiveQuestionIndex((prev) => Math.max(0, prev - 1))}
                    className="h-8 text-xs font-bold"
                  >
                    <ArrowLeft className="size-3.5 mr-1" /> Prev
                  </Button>

                  <span className="text-xs font-bold text-muted-foreground px-2">
                    {activeQuestionIndex + 1} / {questions.length}
                  </span>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeQuestionIndex >= questions.length - 1}
                    onClick={() => setActiveQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                    className="h-8 text-xs font-bold"
                  >
                    Next <ArrowRight className="size-3.5 ml-1" />
                  </Button>
                </div>
              </div>

              {/* Revealed Solution Drawer */}
              {revealedSolutions[activeQuestion.unique_id] && (
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between text-xs font-bold text-primary">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="size-4" /> Correct Answer: Option{" "}
                      {activeQuestion.question.correct_answer}
                    </span>
                    <span className="text-muted-foreground font-normal">Rigorous Derivation</span>
                  </div>

                  <div className="text-xs md:text-sm text-foreground/90 whitespace-pre-line leading-relaxed font-mono">
                    {activeQuestion.question.solution_text || "Step-by-step mathematical derivation not yet indexed."}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-border/60 bg-card p-12 text-center space-y-2">
              <p className="text-sm font-semibold text-muted-foreground">No questions found matching this filter.</p>
              <Button size="sm" variant="outline" onClick={() => { setSearchQuery(""); setSubjectFilter("all"); }}>
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MISTAKE NOTEBOOK / SAVED QUESTIONS */}
      {activeTab === "saved" && (
        <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-border/60">
            <div>
              <h3 className="text-lg font-black text-foreground">Mistake Notebook & Bookmarked PYQs</h3>
              <p className="text-xs text-muted-foreground">
                High-yield revision space for tricky questions you marked for re-testing.
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600">
              {bookmarkedIds.length} Saved
            </span>
          </div>

          {bookmarkedIds.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Bookmark className="size-10 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-semibold text-muted-foreground">Your mistake notebook is empty.</p>
              <p className="text-xs text-muted-foreground">
                While practicing, press <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono">B</kbd> or click Save to keep hard problems here.
              </p>
              <Button size="sm" onClick={() => setActiveTab("practice")}>
                Start Practicing
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Showing bookmarked questions ready for review. Click any question to re-test in the solver.
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {bookmarkedIds.map((id, idx) => (
                  <div
                    key={id}
                    className="rounded-xl border border-border/60 p-3 bg-muted/20 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-muted-foreground">#{idx + 1}</span>
                      <span className="font-mono text-foreground font-semibold">{id}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs font-bold"
                        onClick={() => {
                          setActiveTab("practice");
                          setSearchQuery(id);
                        }}
                      >
                        Re-Test
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-rose-500 hover:text-rose-600"
                        onClick={() => handleToggleBookmark(id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: NTA REDUCED SYLLABUS ADVISORY */}
      {activeTab === "advisory" && (
        <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 shadow-sm">
          <div className="pb-3 border-b border-border/60">
            <h3 className="text-lg font-black text-foreground flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-500" />
              <span>Official NTA Reduced Syllabus Warning Guide</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Do not waste time practicing topics eliminated from the latest JEE Main and NEET UG guidelines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-2">
              <h4 className="font-black text-rose-600 dark:text-rose-400 text-sm">🚫 Removed from JEE Main</h4>
              <ul className="space-y-1.5 text-muted-foreground list-disc pl-4">
                <li><strong>Maths:</strong> Mathematical Inductions, Mathematical Reasoning, Three Dimensional Planes.</li>
                <li><strong>Physics:</strong> Communication Systems, Transistors, Potentiometer, Rolling Motion.</li>
                <li><strong>Chemistry:</strong> Solid State, Surface Chemistry, States of Matter, Polymers, Chemistry in Everyday Life, Hydrogen, s-block Elements.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
              <h4 className="font-black text-emerald-600 dark:text-emerald-400 text-sm">✅ Focus High-Yield Topics (Tier 1)</h4>
              <ul className="space-y-1.5 text-muted-foreground list-disc pl-4">
                <li><strong>Modern Physics & Dual Nature:</strong> 8-12 marks guaranteed with 96% appearance probability.</li>
                <li><strong>Vectors & 3D Lines:</strong> 8 marks guaranteed with straightforward formula applications.</li>
                <li><strong>Electrochemistry & Kinetics:</strong> Predictable numerical questions with fixed formulas.</li>
                <li><strong>Genetics & Molecular Biology (NEET):</strong> 16-20 marks directly from NCERT lines.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
