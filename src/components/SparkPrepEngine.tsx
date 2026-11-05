import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  Trophy,
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  Sparkles,
  BookOpen,
  FileText,
  BarChart3,
  ChevronRight,
  RotateCcw,
  Volume2,
  VolumeX,
  Target,
  Zap,
  ArrowRight,
  HelpCircle,
} from "lucide-react";

export interface Question {
  id: string;
  subject: string;
  chapter: string;
  year: number;
  q: string;
  opts: string[];
  ans: number;
  exp: string;
}

const DB: Record<string, Question[]> = {
  Physics: [
    {
      id: "phy-1",
      subject: "Physics",
      chapter: "Circular Motion",
      year: 2023,
      q: "A particle moves in a circle of radius r with constant speed v. The magnitude of its acceleration is:",
      opts: ["Zero", "v²/r towards center", "v²/r away from center", "v/r along tangent"],
      ans: 1,
      exp: "Uniform circular motion has centripetal acceleration ac = v²/r acting radially towards the center.",
    },
    {
      id: "phy-2",
      subject: "Physics",
      chapter: "Dimensions",
      year: 2022,
      q: "The dimensional formula of Planck's constant (h) is equivalent to:",
      opts: ["Energy", "Angular momentum", "Linear momentum", "Power"],
      ans: 1,
      exp: "Planck constant has dimensions [M L² T⁻¹], identical to angular momentum L = r × p.",
    },
    {
      id: "phy-3",
      subject: "Physics",
      chapter: "Thermodynamics",
      year: 2024,
      q: "An ideal gas undergoes adiabatic expansion from volume V to 2V. The gas temperature will:",
      opts: ["Increase", "Decrease", "Remain unchanged", "Double"],
      ans: 1,
      exp: "In adiabatic expansion, TV^(γ-1) = constant. As volume increases, temperature drops.",
    },
    {
      id: "phy-4",
      subject: "Physics",
      chapter: "Optics",
      year: 2023,
      q: "A convex lens of f = +20 cm is placed in contact with a concave lens of f = -40 cm. The combination power is:",
      opts: ["+2.5 D", "-2.5 D", "+5.0 D", "-1.25 D"],
      ans: 0,
      exp: "P = (100/20) + (100/-40) = +5 - 2.5 = +2.5 D.",
    },
    {
      id: "phy-5",
      subject: "Physics",
      chapter: "Modern Physics",
      year: 2024,
      q: "If the kinetic energy of a free electron doubles, its de Broglie wavelength changes by factor:",
      opts: ["1/√2", "√2", "1/2", "2"],
      ans: 0,
      exp: "λ = h / √(2mK). When K doubles, λ becomes λ / √2.",
    },
  ],
  Chemistry: [
    {
      id: "chem-1",
      subject: "Chemistry",
      chapter: "Chemical Bonding",
      year: 2023,
      q: "Which of the following molecules has a linear shape with zero dipole moment?",
      opts: ["CO₂", "H₂O", "SO₂", "NH₃"],
      ans: 0,
      exp: "CO₂ is linear (O=C=O) with sp hybridization; opposing bond dipoles cancel out giving μ = 0.",
    },
    {
      id: "chem-2",
      subject: "Chemistry",
      chapter: "GOC",
      year: 2024,
      q: "The correct stability order for carbocations is:",
      opts: ["3° > 2° > 1° > Methyl", "1° > 2° > 3° > Methyl", "Methyl > 1° > 2° > 3°", "2° > 3° > 1° > Methyl"],
      ans: 0,
      exp: "3° carbocations have maximum hyperconjugation and +I electron-donating stabilization.",
    },
    {
      id: "chem-3",
      subject: "Chemistry",
      chapter: "Coordination",
      year: 2023,
      q: "The oxidation state of Fe in [Fe(CN)₆]³⁻ is:",
      opts: ["+3", "+2", "+6", "-3"],
      ans: 0,
      exp: "x + 6(-1) = -3 => x = +3.",
    },
    {
      id: "chem-4",
      subject: "Chemistry",
      chapter: "Electrochemistry",
      year: 2024,
      q: "When a lead storage battery is discharged:",
      opts: ["PbSO₄ forms on both electrodes", "H₂SO₄ is regenerated", "Lead is deposited", "PbO₂ dissolves"],
      ans: 0,
      exp: "Both Pb anode and PbO₂ cathode are converted to insoluble PbSO₄ during discharge.",
    },
  ],
  Botany: [
    {
      id: "bot-1",
      subject: "Botany",
      chapter: "Photosynthesis",
      year: 2023,
      q: "The primary CO₂ acceptor in C₄ plants is:",
      opts: ["Phosphoenolpyruvate (PEP)", "RuBP", "PGA", "Oxaloacetic acid"],
      ans: 0,
      exp: "PEP carboxylase fixes CO₂ into Phosphoenolpyruvate (PEP) in mesophyll cells.",
    },
    {
      id: "bot-2",
      subject: "Botany",
      chapter: "Genetics",
      year: 2024,
      q: "In a dihybrid cross of heterozygous parents (AaBb × AaBb), the phenotypic ratio is:",
      opts: ["9:3:3:1", "1:2:1", "3:1", "1:1:1:1"],
      ans: 0,
      exp: "Mendelian dihybrid phenotypic ratio is 9:3:3:1.",
    },
  ],
  Zoology: [
    {
      id: "zoo-1",
      subject: "Zoology",
      chapter: "Endocrine",
      year: 2023,
      q: "Which of the following hormones is not a steroid hormone?",
      opts: ["Insulin", "Estrogen", "Progesterone", "Cortisol"],
      ans: 0,
      exp: "Insulin is a peptide hormone produced by pancreatic beta-cells.",
    },
    {
      id: "zoo-2",
      subject: "Zoology",
      chapter: "Circulation",
      year: 2024,
      q: "Normal human resting systolic and diastolic blood pressure is:",
      opts: ["120 / 80 mmHg", "80 / 120 mmHg", "140 / 90 mmHg", "100 / 60 mmHg"],
      ans: 0,
      exp: "Standard resting blood pressure is 120 mmHg systolic and 80 mmHg diastolic.",
    },
  ],
  Mathematics: [
    {
      id: "math-1",
      subject: "Mathematics",
      chapter: "Matrices",
      year: 2024,
      q: "If A is a square matrix such that A² = A, then (I + A)³ - 7A is equal to:",
      opts: ["I", "A", "I - A", "3A"],
      ans: 0,
      exp: "(I + A)³ = I + 3A + 3A² + A³ = I + 7A. Therefore (I + A)³ - 7A = I.",
    },
    {
      id: "math-2",
      subject: "Mathematics",
      chapter: "Integrals",
      year: 2023,
      q: "The value of ∫[0 to π/2] (sin x) / (sin x + cos x) dx is:",
      opts: ["π/4", "π/2", "0", "1"],
      ans: 0,
      exp: "Applying King property: 2I = ∫1 dx = π/2 => I = π/4.",
    },
  ],
};

const OFFICIAL_PAPERS = [
  { id: "neet-2024-re", track: "neet", year: 2024, title: "NEET 2024 Re-Exam Official Paper", totalQ: 200, time: 180, tags: ["Official NTA", "Re-Exam"] },
  { id: "neet-2024", track: "neet", year: 2024, title: "NEET 2024 National Exam (May 5)", totalQ: 200, time: 180, tags: ["National", "High Yield"] },
  { id: "neet-2023-mn", track: "neet", year: 2023, title: "NEET 2023 Manipur Special Exam", totalQ: 200, time: 180, tags: ["Special", "Unique Qs"] },
  { id: "neet-2023", track: "neet", year: 2023, title: "NEET 2023 National Paper", totalQ: 200, time: 180, tags: ["Official", "Standard"] },
  { id: "jee-2024-s1", track: "jee", year: 2024, title: "JEE Main 2024 (27 Jan Shift 1)", totalQ: 90, time: 180, tags: ["Session 1"] },
  { id: "jee-2024-s2", track: "jee", year: 2024, title: "JEE Main 2024 (27 Jan Shift 2)", totalQ: 90, time: 180, tags: ["Session 1"] },
  { id: "jee-2023-adv", track: "jee", year: 2023, title: "JEE Advanced 2023 Paper 1", totalQ: 54, time: 180, tags: ["IIT Guwahati"] },
];

const CHAPTERS_LIST = {
  neet: [
    { name: "Ray & Wave Optics", subject: "Physics", count: 26, weight: "High (12%)", acc: 44, status: "urgent", boost: "+16" },
    { name: "Thermodynamics & KTG", subject: "Physics", count: 22, weight: "High (10%)", acc: 52, status: "urgent", boost: "+12" },
    { name: "General Organic Chemistry (GOC)", subject: "Chemistry", count: 28, weight: "High (12%)", acc: 56, status: "urgent", boost: "+12" },
    { name: "Chemical Bonding", subject: "Chemistry", count: 24, weight: "High (10%)", acc: 74, status: "moderate", boost: "+8" },
    { name: "Laws of Motion", subject: "Physics", count: 18, weight: "High (8%)", acc: 78, status: "moderate", boost: "+8" },
    { name: "Kinematics & Vectors", subject: "Physics", count: 20, weight: "High (8%)", acc: 89, status: "mastered", boost: "+4" },
    { name: "Genetics & Molecular Basis", subject: "Botany", count: 42, weight: "High (18%)", acc: 92, status: "mastered", boost: "+4" },
    { name: "Photosynthesis & Respiration", subject: "Botany", count: 28, weight: "High (12%)", acc: 86, status: "mastered", boost: "+4" },
    { name: "Endocrine & Neural System", subject: "Zoology", count: 25, weight: "High (10%)", acc: 88, status: "mastered", boost: "+4" },
  ],
  jee: [
    { name: "Integrals & Diff Equations", subject: "Mathematics", count: 28, weight: "High (14%)", acc: 48, status: "urgent", boost: "+16" },
    { name: "Rotational Dynamics", subject: "Physics", count: 22, weight: "High (12%)", acc: 52, status: "urgent", boost: "+12" },
    { name: "Thermodynamics", subject: "Physics", count: 18, weight: "High (10%)", acc: 58, status: "urgent", boost: "+12" },
    { name: "Coordination Compounds", subject: "Chemistry", count: 20, weight: "High (10%)", acc: 75, status: "moderate", boost: "+8" },
    { name: "Matrices & Determinants", subject: "Mathematics", count: 24, weight: "High (10%)", acc: 79, status: "moderate", boost: "+8" },
    { name: "Vectors & 3D Geometry", subject: "Mathematics", count: 26, weight: "High (12%)", acc: 88, status: "mastered", boost: "+4" },
  ],
};

interface SparkPrepEngineProps {
  exam: "neet" | "jee";
  onSyllabusView?: () => void;
}

export function SparkPrepEngine({ exam, onSyllabusView }: SparkPrepEngineProps) {
  const [subTab, setSubTab] = useState<"overview" | "papers" | "pyqs" | "analytics" | "mistakes" | "bookmarks">("overview");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showFormulaSheet, setShowFormulaSheet] = useState(false);

  // Custom drill settings
  const [selectedSubject, setSelectedSubject] = useState("Physics");
  const [qCount, setQCount] = useState(5);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [instantReveal, setInstantReveal] = useState(true);

  // Active Simulator State
  const [isTestActive, setIsTestActive] = useState(false);
  const [testTitle, setTestTitle] = useState("");
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [markedReview, setMarkedReview] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [dwellSeconds, setDwellSeconds] = useState(0);

  // Scorecard / Result State
  const [showScorecard, setShowScorecard] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  // Mistakes & Bookmarks State
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sparkprep-bookmarks") || '["phy-2"]');
    } catch {
      return ["phy-2"];
    }
  });

  const [mistakes, setMistakes] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sparkprep-mistakes") || "[]");
    } catch {
      return [];
    }
  });

  const isNeet = exam === "neet";
  const maxScore = isNeet ? 720 : 300;
  const projectedScore = isNeet ? 612 : 218;

  // Synthesizer Audio
  function playAudio(type: "click" | "chime" | "error") {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === "click") {
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "chime") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(140, now + 0.15);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch {
      // Audio fallback
    }
  }

  // Timer Effect
  useEffect(() => {
    if (!isTestActive) return;
    const interval = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(interval);
          finishTest();
          return 0;
        }
        return s - 1;
      });
      setDwellSeconds((d) => d + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTestActive]);

  function startTestSession(title: string, questions: Question[], mins: number) {
    playAudio("click");
    setTestTitle(title);
    setActiveQuestions(questions);
    setCurrentQIdx(0);
    setUserAnswers({});
    setMarkedReview({});
    setSecondsLeft(mins * 60);
    setDwellSeconds(0);
    setShowScorecard(false);
    setIsTestActive(true);
  }

  function startCustomDrill() {
    const pool = DB[selectedSubject] || DB["Physics"]!;
    const qList = [...pool].sort(() => 0.5 - Math.random()).slice(0, qCount);
    startTestSession(`${selectedSubject} Drill Session`, qList, timerMinutes);
  }

  function startWeaknessDrill(chapter: string) {
    let pool: Question[] = [];
    const subjects = isNeet ? ["Physics", "Chemistry", "Botany", "Zoology"] : ["Physics", "Chemistry", "Mathematics"];
    subjects.forEach((s) => {
      if (DB[s]) {
        const found = DB[s]!.filter((q) => q.chapter.toLowerCase().includes(chapter.toLowerCase()));
        if (found.length) pool.push(...found);
      }
    });
    if (!pool.length) pool = DB["Physics"]!;
    startTestSession(`${chapter} Targeted Drill`, pool.slice(0, 5), 5);
  }

  function finishTest() {
    setIsTestActive(false);
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const newMistakes: any[] = [];

    activeQuestions.forEach((q, idx) => {
      const ans = userAnswers[idx];
      if (ans === undefined) {
        unattempted++;
      } else if (ans === q.ans) {
        correct++;
      } else {
        wrong++;
        newMistakes.unshift({
          id: q.id,
          subject: q.subject,
          chapter: q.chapter,
          q: q.q,
          marked: q.opts[ans],
          correct: q.opts[q.ans],
          exp: q.exp,
        });
      }
    });

    const totalAttempted = correct + wrong;
    const score = correct * 4 - wrong * 1;
    const accuracy = totalAttempted > 0 ? Math.round((correct / totalAttempted) * 100) : 0;

    const result = {
      title: testTitle,
      score,
      maxPossible: activeQuestions.length * 4,
      accuracy,
      correct,
      wrong,
      unattempted,
      questions: activeQuestions,
    };

    setLastResult(result);
    setShowScorecard(true);

    if (newMistakes.length) {
      const updated = [...newMistakes, ...mistakes].slice(0, 50);
      setMistakes(updated);
      localStorage.setItem("sparkprep-mistakes", JSON.stringify(updated));
    }

    if (accuracy >= 60) {
      playAudio("chime");
    } else {
      playAudio("error");
    }

    toast.success("Test submitted! Check your scorecard.");
  }

  function toggleBookmark(qId: string) {
    playAudio("click");
    let updated: string[];
    if (bookmarks.includes(qId)) {
      updated = bookmarks.filter((id) => id !== qId);
      toast("Bookmark removed");
    } else {
      updated = [...bookmarks, qId];
      toast.success("Question saved to Revision Vault!");
    }
    setBookmarks(updated);
    localStorage.setItem("sparkprep-bookmarks", JSON.stringify(updated));
  }

  const activeQ = activeQuestions[currentQIdx];
  const chapters = CHAPTERS_LIST[exam] || CHAPTERS_LIST.neet;

  return (
    <div className="space-y-4">
      {/* Sub-Navigation & Tools Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs font-extrabold">
          {[
            { id: "overview", label: "Overview", icon: Zap },
            { id: "papers", label: "Past Papers", icon: FileText },
            { id: "pyqs", label: "Chapter PYQs", icon: BookOpen },
            { id: "analytics", label: "Deep Analytics", icon: BarChart3 },
            { id: "mistakes", label: "Mistakes", icon: Target },
            { id: "bookmarks", label: `Saved (${bookmarks.length})`, icon: Bookmark },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = subTab === t.id && !isTestActive && !showScorecard;
            return (
              <button
                key={t.id}
                onClick={() => {
                  playAudio("click");
                  setSubTab(t.id as any);
                  setIsTestActive(false);
                  setShowScorecard(false);
                }}
                className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 whitespace-nowrap transition ${
                  isActive
                    ? "bg-ink text-cream shadow-sm"
                    : "bg-card text-ink/70 hover:text-ink hover:bg-card/80"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowFormulaSheet(true)}
            className="flex items-center gap-1 rounded-2xl bg-card px-3 py-1.5 text-xs font-extrabold text-ink shadow-sm transition active:scale-95"
          >
            <BookOpen className="size-3.5 text-brand" /> Formulas
          </button>
          <button
            onClick={() => setSoundEnabled((v) => !v)}
            className="rounded-2xl bg-card p-2 text-ink shadow-sm transition active:scale-95"
            title={soundEnabled ? "Audio Effects ON" : "Audio Effects OFF"}
          >
            {soundEnabled ? <Volume2 className="size-3.5 text-brand" /> : <VolumeX className="size-3.5 text-ink/40" />}
          </button>
        </div>
      </div>

      {/* KPI Performance Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-3xl bg-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-ink/50 uppercase">Projected Score</span>
          <div className="font-display text-2xl font-black text-brand">
            {projectedScore} <span className="text-xs text-ink/40 font-normal">/ {maxScore}</span>
          </div>
          <span className="text-[10px] font-extrabold text-mint">Top 3.8% (AIR &lt; 4,500)</span>
        </div>

        <div className="rounded-3xl bg-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-ink/50 uppercase">Accuracy</span>
          <div className="font-display text-2xl font-black text-mint">76.4%</div>
          <span className="text-[10px] font-extrabold text-mint">+4.6% this week</span>
        </div>

        <div className="rounded-3xl bg-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-ink/50 uppercase">Questions Solved</span>
          <div className="font-display text-2xl font-black text-ink">164</div>
          <span className="text-[10px] font-bold text-ink/50">Across 8 sessions</span>
        </div>

        <div className="rounded-3xl bg-card p-4 space-y-1">
          <span className="text-[11px] font-bold text-ink/50 uppercase">Avg Dwell Speed</span>
          <div className="font-display text-2xl font-black text-accent-foreground">
            56s <span className="text-xs text-ink/40 font-normal">/ Q</span>
          </div>
          <span className="text-[10px] font-bold text-ink/60">Benchmark: &lt;60s 🎯</span>
        </div>
      </div>

      {/* ================= ACTIVE TEST SIMULATOR ================= */}
      {isTestActive && activeQ && (
        <div className="rounded-3xl bg-card p-6 space-y-5 border border-brand/30 shadow-xl animate-in fade-in zoom-in-95">
          <div className="flex flex-wrap items-center justify-between border-b border-ink/10 pb-3 gap-2">
            <div>
              <span className="font-display text-sm font-bold text-ink">{testTitle}</span>
              <div className="text-[11px] font-bold text-ink/50">
                Question {currentQIdx + 1} of {activeQuestions.length} • {activeQ.subject} ({activeQ.chapter})
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-cream px-2.5 py-1 text-xs font-mono font-bold text-ink/70">
                This Q: {Math.floor(dwellSeconds / 60)}:{dwellSeconds % 60 < 10 ? "0" : ""}{dwellSeconds % 60}
              </div>
              <div className="rounded-xl bg-brand px-3 py-1 text-xs font-mono font-black text-brand-foreground">
                ⏱️ {Math.floor(secondsLeft / 60)}:{secondsLeft % 60 < 10 ? "0" : ""}{secondsLeft % 60}
              </div>
              <button
                onClick={finishTest}
                className="rounded-xl bg-ink px-3 py-1 text-xs font-extrabold text-cream shadow hover:opacity-90 transition"
              >
                End Test
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-cream px-2 py-0.5 text-xs font-bold text-ink/60">
                +4 / -1 Marks
              </span>
              <button
                onClick={() => toggleBookmark(activeQ.id)}
                className="text-xs font-bold text-ink/70 hover:text-brand flex items-center gap-1"
              >
                <Bookmark className={`size-3.5 ${bookmarks.includes(activeQ.id) ? "fill-brand text-brand" : ""}`} />
                {bookmarks.includes(activeQ.id) ? "Saved" : "Save"}
              </button>
            </div>
            <p className="font-display text-base font-bold text-ink leading-relaxed">{activeQ.q}</p>
          </div>

          <div className="space-y-2">
            {activeQ.opts.map((opt, idx) => {
              const isSelected = userAnswers[currentQIdx] === idx;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    playAudio("click");
                    setUserAnswers({ ...userAnswers, [currentQIdx]: idx });
                  }}
                  className={`w-full text-left rounded-2xl p-3.5 text-sm font-semibold transition flex items-center gap-3 ${
                    isSelected
                      ? "bg-brand text-brand-foreground shadow"
                      : "bg-cream text-ink hover:bg-cream/80"
                  }`}
                >
                  <span className="size-6 rounded-lg bg-ink/10 flex items-center justify-center text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          {instantReveal && userAnswers[currentQIdx] !== undefined && (
            <div className="rounded-2xl bg-cream p-3 text-xs space-y-1">
              <span className="font-bold text-mint block">
                {userAnswers[currentQIdx] === activeQ.ans ? "✓ Correct (+4 Marks)" : "✗ Incorrect (-1 Mark)"}
              </span>
              <p className="text-ink/70">{activeQ.exp}</p>
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-ink/10">
            <button
              onClick={() => {
                playAudio("click");
                setMarkedReview({ ...markedReview, [currentQIdx]: !markedReview[currentQIdx] });
              }}
              className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                markedReview[currentQIdx] ? "bg-accent text-accent-foreground" : "bg-cream text-ink/70"
              }`}
            >
              🟪 Mark Review
            </button>
            <div className="flex gap-2">
              <button
                disabled={currentQIdx === 0}
                onClick={() => {
                  playAudio("click");
                  setCurrentQIdx((q) => q - 1);
                  setDwellSeconds(0);
                }}
                className="rounded-2xl bg-cream px-4 py-2 text-xs font-extrabold text-ink disabled:opacity-40"
              >
                ← Prev
              </button>
              <button
                onClick={() => {
                  playAudio("click");
                  if (currentQIdx < activeQuestions.length - 1) {
                    setCurrentQIdx((q) => q + 1);
                    setDwellSeconds(0);
                  } else {
                    finishTest();
                  }
                }}
                className="rounded-2xl bg-ink px-5 py-2 text-xs font-extrabold text-cream shadow"
              >
                {currentQIdx === activeQuestions.length - 1 ? "Submit ✓" : "Save & Next →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= SCORECARD MODAL ================= */}
      {showScorecard && lastResult && (
        <div className="rounded-3xl bg-card p-6 space-y-5 border border-mint/30 shadow-2xl text-center animate-in fade-in">
          <Trophy className="size-12 mx-auto text-brand" />
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Mock Session Completed!</h2>
            <p className="text-xs font-semibold text-ink/60">{lastResult.title}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-cream p-3">
              <span className="text-[10px] font-bold text-ink/50 block">Score</span>
              <span className="font-display text-lg font-black text-brand">
                {lastResult.score} / {lastResult.maxPossible}
              </span>
            </div>
            <div className="rounded-2xl bg-cream p-3">
              <span className="text-[10px] font-bold text-ink/50 block">Accuracy</span>
              <span className="font-display text-lg font-black text-mint">
                {lastResult.accuracy}%
              </span>
            </div>
            <div className="rounded-2xl bg-cream p-3">
              <span className="text-[10px] font-bold text-ink/50 block">Result</span>
              <span className="font-display text-xs font-bold text-ink block mt-1">
                +{lastResult.correct} / -{lastResult.wrong}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowScorecard(false)}
            className="w-full rounded-2xl bg-brand py-3 text-xs font-extrabold text-brand-foreground shadow"
          >
            Continue to Exam Hub
          </button>
        </div>
      )}

      {/* ================= TAB 1: OVERVIEW ================= */}
      {!isTestActive && !showScorecard && subTab === "overview" && (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-lg">
            <div className="absolute -right-8 -top-8 size-40 rounded-full bg-brand/30 blur-2xl" />
            <div className="relative z-10 space-y-2">
              <span className="rounded-full bg-accent/20 px-3 py-1 text-[11px] font-extrabold uppercase text-accent">
                Study Spark Companion
              </span>
              <h2 className="font-display text-xl font-bold">
                {isNeet ? "NEET 2024 Re-Exam Official Simulation" : "JEE Main 2024 Official Paper"}
              </h2>
              <p className="text-xs text-cream/70 max-w-lg">
                Reinforce what you studied in your Pomodoro focus session. Run targeted 5-question drills or full 3-hour mocks.
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const all = [...(DB["Physics"] || []), ...(DB["Chemistry"] || [])];
                    startTestSession(isNeet ? "NEET 2024 Simulation" : "JEE 2024 Mock", all, 15);
                  }}
                  className="rounded-2xl bg-brand px-5 py-2.5 text-xs font-extrabold text-brand-foreground shadow transition active:scale-95 flex items-center gap-1.5"
                >
                  <Play className="size-3.5" /> Start Instant Mock
                </button>
                {onSyllabusView && (
                  <button
                    onClick={onSyllabusView}
                    className="rounded-2xl bg-cream/10 px-4 py-2.5 text-xs font-extrabold text-cream hover:bg-cream/20 transition"
                  >
                    View Syllabus Checklist →
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Custom Drill Generator */}
          <div className="rounded-3xl bg-card p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-ink">🎯 Custom Practice Drill Generator</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-ink/50">Subject</span>
                <div className="flex gap-1 flex-wrap">
                  {(isNeet ? ["Physics", "Chemistry", "Botany", "Zoology"] : ["Physics", "Chemistry", "Mathematics"]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSubject(s)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                        selectedSubject === s ? "bg-brand text-brand-foreground" : "bg-cream text-ink"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-ink/50">Questions</span>
                <div className="flex gap-1">
                  {[5, 10, 20].map((c) => (
                    <button
                      key={c}
                      onClick={() => setQCount(c)}
                      className={`flex-1 rounded-xl py-1 text-xs font-bold transition ${
                        qCount === c ? "bg-brand text-brand-foreground" : "bg-cream text-ink"
                      }`}
                    >
                      {c} Qs
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-ink/50">Duration</span>
                <div className="flex gap-1">
                  {[5, 15, 30].map((m) => (
                    <button
                      key={m}
                      onClick={() => setTimerMinutes(m)}
                      className={`flex-1 rounded-xl py-1 text-xs font-bold transition ${
                        timerMinutes === m ? "bg-brand text-brand-foreground" : "bg-cream text-ink"
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={startCustomDrill}
              className="w-full rounded-2xl bg-ink py-3 text-xs font-extrabold text-cream shadow transition active:scale-95 flex items-center justify-center gap-1.5"
            >
              <Zap className="size-3.5 text-accent" /> Launch Drill Session →
            </button>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PAST PAPERS ================= */}
      {!isTestActive && !showScorecard && subTab === "papers" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OFFICIAL_PAPERS.filter((p) => p.track === exam).map((p) => (
            <div key={p.id} className="rounded-3xl bg-card p-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-bold text-brand">{p.year}</span>
                <span className="text-ink/50 font-semibold">{p.time} Mins • {p.totalQ} Qs</span>
              </div>
              <h3 className="font-display text-sm font-bold">{p.title}</h3>
              <button
                onClick={() => {
                  const all = [...(DB["Physics"] || []), ...(DB["Chemistry"] || [])];
                  startTestSession(p.title, all, 180);
                }}
                className="w-full rounded-2xl bg-brand py-2 text-xs font-extrabold text-brand-foreground shadow hover:opacity-95 transition"
              >
                Start 3-Hour Mock →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB 3: CHAPTER PYQS ================= */}
      {!isTestActive && !showScorecard && subTab === "pyqs" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {chapters.map((c, i) => (
            <div key={i} className="rounded-3xl bg-card p-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="rounded-full bg-mint/20 px-2 py-0.5 font-bold text-mint">{c.count} PYQs</span>
                <span className="text-ink/50 font-semibold">{c.weight}</span>
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-ink">{c.name}</h4>
                <span className="text-xs text-ink/50 font-semibold">{c.subject}</span>
              </div>
              <button
                onClick={() => startWeaknessDrill(c.name)}
                className="w-full rounded-2xl bg-ink py-2 text-xs font-extrabold text-cream shadow hover:opacity-95 transition"
              >
                Practice Chapter Drill →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB 4: DEEP ANALYTICS ================= */}
      {!isTestActive && !showScorecard && subTab === "analytics" && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-card p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-ink">Subject Accuracy & Pace</h3>
            {[
              { subj: "Physics", acc: 68, pace: "72s/Q", color: "bg-sky-400" },
              { subj: "Chemistry", acc: 79, pace: "54s/Q", color: "bg-mint" },
              { subj: isNeet ? "Botany & Zoology" : "Mathematics", acc: 88, pace: "38s/Q", color: "bg-brand" },
            ].map((s) => (
              <div key={s.subj} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{s.subj}</span>
                  <span className="text-ink/60">{s.pace} • {s.acc}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-cream overflow-hidden">
                  <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.acc}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-card p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-ink">Weak Spot Diagnostic & Heatmap</h3>
            <div className="p-3.5 rounded-2xl bg-brand/10 border border-brand/20 text-xs space-y-1">
              <span className="font-extrabold text-brand block">🚨 Priority Fix: Ray Optics & Thermodynamics</span>
              <p className="text-ink/70">
                Dwell time averages 72s with only 44% accuracy. Practicing 15 targeted PYQs will fix your largest score leakage (+28 potential marks).
              </p>
              <button
                onClick={() => startWeaknessDrill("Optics")}
                className="mt-2 rounded-xl bg-brand px-3 py-1.5 text-xs font-extrabold text-brand-foreground shadow"
              >
                Launch 5-Q Optics Drill →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: MISTAKES HUB ================= */}
      {!isTestActive && !showScorecard && subTab === "mistakes" && (
        <div className="space-y-3">
          {mistakes.length === 0 ? (
            <div className="rounded-3xl bg-card p-8 text-center text-xs font-semibold text-ink/50">
              No mistakes logged yet! Great work on your test drills.
            </div>
          ) : (
            mistakes.map((m, i) => (
              <div key={i} className="rounded-3xl bg-card p-4 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="rounded-full bg-brand/10 px-2 py-0.5 font-bold text-brand">{m.chapter}</span>
                  <span className="text-brand font-bold">-1 Mark</span>
                </div>
                <p className="font-display text-sm font-bold text-ink">{m.q}</p>
                <div className="rounded-xl bg-cream p-2.5 text-xs space-y-1">
                  <div className="text-brand font-semibold">Your Pick: {m.marked}</div>
                  <div className="text-mint font-semibold">Official Answer: {m.correct}</div>
                  <div className="text-ink/70 pt-1">{m.exp}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= TAB 6: BOOKMARKS ================= */}
      {!isTestActive && !showScorecard && subTab === "bookmarks" && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div className="rounded-3xl bg-card p-8 text-center text-xs font-semibold text-ink/50">
              No bookmarked questions yet. Click the bookmark button during a test to save difficult concepts.
            </div>
          ) : (
            bookmarks.map((id) => (
              <div key={id} className="rounded-3xl bg-card p-4 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-brand">Saved Concept</span>
                  <button
                    onClick={() => toggleBookmark(id)}
                    className="text-xs text-brand hover:underline font-bold"
                  >
                    Remove
                  </button>
                </div>
                <p className="font-display text-sm font-bold text-ink">
                  Question ID: {id} (Saved in your active recall revision vault).
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Formula Sheet Modal */}
      {showFormulaSheet && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-card p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center border-b border-ink/10 pb-3">
              <h3 className="font-display text-base font-bold text-ink">📖 High-Yield Formulas</h3>
              <button
                onClick={() => setShowFormulaSheet(false)}
                className="rounded-full bg-cream p-1.5 text-xs font-bold text-ink"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="rounded-2xl bg-cream p-3 space-y-1">
                <span className="font-extrabold text-brand">Kinematics & Projectiles</span>
                <p className="font-mono">v = u + at | s = ut + ½at² | R = (u² sin 2θ)/g</p>
              </div>
              <div className="rounded-2xl bg-cream p-3 space-y-1">
                <span className="font-extrabold text-mint">Optics</span>
                <p className="font-mono">1/f = 1/v - 1/u | P = 100/f(cm) | n₁ sin i = n₂ sin r</p>
              </div>
              <div className="rounded-2xl bg-cream p-3 space-y-1">
                <span className="font-extrabold text-accent-foreground">Thermodynamics</span>
                <p className="font-mono">ΔU = Q - W | PV^γ = C | v_rms = √(3RT/M)</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
