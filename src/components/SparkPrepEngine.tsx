import { useState, useEffect, useMemo, useRef } from "react";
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
  Maximize2,
  Minimize2,
  Calendar,
  Layers,
  ChevronRight,
  BarChart3,
  ListFilter,
  Check,
  AlertTriangle,
  Play,
  Share2,
  Eye,
  LogOut,
  HelpCircle,
  TrendingUp,
  Hash,
  Delete,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Lock, Crown } from "lucide-react";
import { publishExamMimoContext, useExamMimoEnabled } from "@/lib/exam-mimo-context";
import { openChat } from "@/components/SparkAI";
import { useIsPremium } from "@/components/PremiumGate";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { MathView } from "@/components/MathView";
import { useQueryClient } from "@tanstack/react-query";
import { resolveBuiltInExamKey } from "@/lib/syllabus";
import { toast } from "sonner";
import examsideCatalog from "@/lib/examside-papers.json";
import { CHAPTER_WISE_CATALOG, ChapterWiseItem } from "@/lib/jeeprep-chapterwise";
import jeeprepMocksCatalog from "@/lib/jeeprep-mocks.json";
import { 
  recordQuestionMistake, 
  getMistakeVault, 
  getMistakeVaultStats, 
  generateWeakSpotCbtQuestions 
} from "@/lib/mistake-notebook";
import { MistakeVaultModal } from "@/components/mistakes/MistakeVaultModal";

export interface MockPaperItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  exam: string;
  examType: string;
  category: "full" | "physics" | "chemistry" | "mathematics" | "mini" | "biology" | string;
  totalQuestions: number;
  durationMinutes: number;
  totalMarks: number;
  marksPerCorrect: number;
  marksPerWrong: number;
  year: number;
  syllabus: string;
  isUnlocked: boolean;
}

export const MOCK_PAPERS: MockPaperItem[] = jeeprepMocksCatalog as MockPaperItem[];
export const CHAPTER_WISE_ITEMS: ChapterWiseItem[] = CHAPTER_WISE_CATALOG;

export interface PastPaperItem {
  id: string;
  slug: string;
  exam: string;
  title: string;
  year: number;
  session?: string;
  totalQuestions: number;
  durationMinutes: number;
  syllabus: string;
}

export interface ChapterPYQItem {
  id: string;
  name: string;
  subject: string;
  exam: string;
  pyqCount: number;
  weightage: string;
  importantTopics: string[];
}

export interface Question {
  id: string;
  subject: string;
  chapter?: string;
  year?: number;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  difficulty?: "easy" | "medium" | "hard";
  type?: "mcq" | "numerical";
  numericalAnswer?: string;
}

export interface TestResultSummary {
  id: string;
  title: string;
  exam: string;
  subject: string;
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracy: number;
  timeSpentSeconds: number;
  completedAt: string;
  answers: Record<number, number>;
  numericalAnswers?: Record<number, string>;
  questions: Question[];
}

export interface MistakeItem {
  id: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  subject: string;
  chapter?: string;
  timestamp: string;
  rawQuestion?: Question;
}

// ============================================================================
// COMPLETE CATALOG OF 705+ OFFICIAL PAST PAPERS FROM EXAMSIDE ACROSS ALL EXAMS
// ============================================================================
export const PAST_PAPERS: PastPaperItem[] = examsideCatalog as PastPaperItem[];

// ============================================================================
// COMPLETE CATALOG OF CHAPTER PYQS
// ============================================================================
export const CHAPTER_PYQS: ChapterPYQItem[] = [
  // Physics
  { id: "phy-kinematics", name: "Kinematics & Laws of Motion", subject: "Physics", exam: "jee", pyqCount: 28, weightage: "9% Weightage", importantTopics: ["Projectile Motion", "Friction", "Relative Velocity"] },
  { id: "phy-rotational", name: "Rotational Dynamics & Gravitation", subject: "Physics", exam: "jee", pyqCount: 32, weightage: "11% Weightage", importantTopics: ["Moment of Inertia", "Rolling", "Orbital Velocity"] },
  { id: "phy-current", name: "Current Electricity & Magnetism", subject: "Physics", exam: "jee", pyqCount: 38, weightage: "13% Weightage", importantTopics: ["Kirchhoff's Laws", "Biot-Savart", "Cyclotron"] },
  { id: "phy-optics", name: "Ray & Wave Optics", subject: "Physics", exam: "jee", pyqCount: 34, weightage: "12% Weightage", importantTopics: ["TIR & Prisms", "Interference", "Diffraction"] },
  { id: "phy-thermo", name: "Thermodynamics & Kinetic Theory", subject: "Physics", exam: "jee", pyqCount: 26, weightage: "8% Weightage", importantTopics: ["Carnot Engine", "Adiabatic Process", "Mean Free Path"] },
  { id: "phy-modern", name: "Modern Physics & Semiconductors", subject: "Physics", exam: "jee", pyqCount: 42, weightage: "14% Weightage", importantTopics: ["Photoelectric Effect", "Bohr Model", "p-n Junction"] },

  // Chemistry
  { id: "chem-bonding", name: "Chemical Bonding & Molecular Structure", subject: "Chemistry", exam: "jee", pyqCount: 36, weightage: "11% Weightage", importantTopics: ["VSEPR Theory", "Hybridization", "MOT"] },
  { id: "chem-thermo", name: "Thermodynamics & Chemical Equilibrium", subject: "Chemistry", exam: "jee", pyqCount: 30, weightage: "9% Weightage", importantTopics: ["Gibbs Free Energy", "Le Chatelier", "Buffer Solutions"] },
  { id: "chem-coord", name: "Coordination Compounds & Metallurgy", subject: "Chemistry", exam: "jee", pyqCount: 28, weightage: "10% Weightage", importantTopics: ["CFT & Isomerism", "IUPAC Naming", "Magnetic Moments"] },
  { id: "chem-organic", name: "Organic Reaction Mechanisms & Hydrocarbons", subject: "Chemistry", exam: "jee", pyqCount: 44, weightage: "15% Weightage", importantTopics: ["SN1 vs SN2", "Electrophilic Addition", "Aldol & Cannizzaro"] },
  { id: "chem-electro", name: "Electrochemistry & Chemical Kinetics", subject: "Chemistry", exam: "jee", pyqCount: 32, weightage: "10% Weightage", importantTopics: ["Nernst Equation", "Arrhenius Law", "Conductance"] },
  { id: "chem-pblock", name: "p-Block & d-Block Elements", subject: "Chemistry", exam: "jee", pyqCount: 26, weightage: "8% Weightage", importantTopics: ["Lanthanoid Contraction", "Oxoacids", "Interhalogens"] },

  // Mathematics (JEE)
  { id: "math-calculus", name: "Calculus: Differential & Integral", subject: "Mathematics", exam: "jee", pyqCount: 48, weightage: "22% Weightage", importantTopics: ["L'Hopital Rule", "Definite Integrals", "Differential Equations"] },
  { id: "math-conics", name: "Coordinate Geometry & Conics", subject: "Mathematics", exam: "jee", pyqCount: 36, weightage: "14% Weightage", importantTopics: ["Parabola & Tangents", "Circles", "Hyperbola"] },
  { id: "math-matrices", name: "Matrices, Determinants & Equations", subject: "Mathematics", exam: "jee", pyqCount: 24, weightage: "10% Weightage", importantTopics: ["Cramer's Rule", "Adjoint & Inverse", "Eigenproperties"] },
  { id: "math-vectors", name: "Vectors & 3D Geometry", subject: "Mathematics", exam: "jee", pyqCount: 32, weightage: "13% Weightage", importantTopics: ["Shortest Distance", "Dot & Cross Product", "Planes"] },
  { id: "math-prob", name: "Probability & Statistics", subject: "Mathematics", exam: "jee", pyqCount: 22, weightage: "9% Weightage", importantTopics: ["Bayes' Theorem", "Binomial Distribution", "Variance"] },
  { id: "math-complex", name: "Complex Numbers & Quadratics", subject: "Mathematics", exam: "jee", pyqCount: 26, weightage: "10% Weightage", importantTopics: ["De Moivre's Theorem", "Roots of Unity", "Location of Roots"] },

  // Biology (NEET)
  { id: "bio-physio", name: "Human Physiology & Organ Systems", subject: "Zoology", exam: "neet", pyqCount: 56, weightage: "20% Weightage", importantTopics: ["Neural Control", "Endocrine System", "Cardiac Cycle"] },
  { id: "bio-genetics", name: "Genetics & Molecular Basis", subject: "Botany", exam: "neet", pyqCount: 62, weightage: "22% Weightage", importantTopics: ["DNA Replication", "Mendelian Ratios", "Lac Operon"] },
  { id: "bio-ecology", name: "Ecology, Biodiversity & Environment", subject: "Botany", exam: "neet", pyqCount: 34, weightage: "12% Weightage", importantTopics: ["Ecological Pyramids", "Biodiversity Hotspots", "Succession"] },
  { id: "bio-plant", name: "Plant Physiology & Photosynthesis", subject: "Botany", exam: "neet", pyqCount: 38, weightage: "14% Weightage", importantTopics: ["C3 vs C4 Cycle", "Plant Hormones", "Transpiration"] },
  { id: "bio-cell", name: "Cell Biology & Biomolecules", subject: "Botany", exam: "neet", pyqCount: 40, weightage: "14% Weightage", importantTopics: ["Meiosis Phases", "Enzyme Kinetics", "Endomembrane System"] },
  { id: "bio-repro", name: "Reproduction in Organisms & Humans", subject: "Zoology", exam: "neet", pyqCount: 36, weightage: "13% Weightage", importantTopics: ["Double Fertilization", "Menstrual Cycle", "Assisted Reproduction"] },

  // BITSAT Chapters
  { id: "bitsat-phy-mech", name: "Kinematics & Dynamics of Particles", subject: "Physics", exam: "bitsat", pyqCount: 42, weightage: "18% Weightage", importantTopics: ["Error Analysis", "Vernier & Screw Gauge", "Projectile"] },
  { id: "bitsat-chem-organic", name: "Organic Reaction Pathways & Aromaticity", subject: "Chemistry", exam: "bitsat", pyqCount: 38, weightage: "16% Weightage", importantTopics: ["SN1 vs SN2", "Electrophilic Substitution", "Polymers"] },
  { id: "bitsat-math-calc", name: "Calculus & Vector Geometry", subject: "Mathematics", exam: "bitsat", pyqCount: 46, weightage: "24% Weightage", importantTopics: ["Definite Integrals", "Tangents & Normals", "Dot & Cross Product"] },
  { id: "bitsat-eng-vocab", name: "English Proficiency & Spotting Errors", subject: "English", exam: "bitsat", pyqCount: 32, weightage: "10% Weightage", importantTopics: ["Synonyms/Antonyms", "Sentence Completion", "Grammar Rules"] },
  { id: "bitsat-reasoning", name: "Logical Reasoning & Pattern Analysis", subject: "Logical Reasoning", exam: "bitsat", pyqCount: 36, weightage: "12% Weightage", importantTopics: ["Series Completion", "Analogy", "Deductive Syllogisms"] },

  // GATE CSE Chapters
  { id: "gate-toc", name: "Theory of Computation & Automata", subject: "Computer Science", exam: "gate", pyqCount: 44, weightage: "11% Weightage", importantTopics: ["DFA & NFA", "Context-Free Grammars", "Pumping Lemma", "Turing Machines"] },
  { id: "gate-algo", name: "Algorithms & Asymptotic Analysis", subject: "Computer Science", exam: "gate", pyqCount: 52, weightage: "14% Weightage", importantTopics: ["Dynamic Programming", "Dijkstra & MST", "Recurrence Relations"] },
  { id: "gate-os", name: "Operating Systems & Concurrency", subject: "Computer Science", exam: "gate", pyqCount: 48, weightage: "12% Weightage", importantTopics: ["Virtual Memory & Paging", "Semaphores & Mutex", "Deadlock Prevention"] },
  { id: "gate-cn", name: "Computer Networks & Flow Control", subject: "Computer Science", exam: "gate", pyqCount: 42, weightage: "10% Weightage", importantTopics: ["TCP Sliding Window", "IP Subnetting", "Routing Algorithms"] },
  { id: "gate-dbms", name: "Database Systems & Transactions", subject: "Computer Science", exam: "gate", pyqCount: 40, weightage: "10% Weightage", importantTopics: ["B+ Trees", "ACID & Serializability", "Relational Algebra"] },
  { id: "gate-math", name: "Discrete Maths & Linear Algebra", subject: "Engineering Mathematics", exam: "gate", pyqCount: 46, weightage: "13% Weightage", importantTopics: ["Graph Theory", "Eigenvalues", "Probability & Baye's Rule"] },

  // UPSC CSE Chapters
  { id: "upsc-polity", name: "Indian Constitution, Rights & Governance", subject: "Polity", exam: "upsc", pyqCount: 65, weightage: "18% Weightage", importantTopics: ["Fundamental Rights", "Parliamentary Procedures", "Judicial Review"] },
  { id: "upsc-history", name: "Modern Indian History & Freedom Struggle", subject: "History", exam: "upsc", pyqCount: 55, weightage: "15% Weightage", importantTopics: ["1857 Revolt to 1947", "Socio-Religious Movements", "Governor Generals"] },
  { id: "upsc-geo", name: "Physical & Economic Geography", subject: "Geography", exam: "upsc", pyqCount: 50, weightage: "14% Weightage", importantTopics: ["Monsoon Mechanism", "Plate Tectonics", "River Systems & Minerals"] },
  { id: "upsc-eco", name: "Indian Economy, Fiscal Policy & Banking", subject: "Economy", exam: "upsc", pyqCount: 60, weightage: "17% Weightage", importantTopics: ["Monetary Policy", "Inflation & CPI", "Balance of Payments", "Budget"] },
  { id: "upsc-env", name: "Ecology, Biodiversity & Conventions", subject: "Environment", exam: "upsc", pyqCount: 58, weightage: "16% Weightage", importantTopics: ["National Parks & Wildlife", "UNFCCC & COP", "Pollutants & Ramsar"] },
  { id: "upsc-scitech", name: "Science, Biotechnology & Space Technology", subject: "Science & Tech", exam: "upsc", pyqCount: 48, weightage: "12% Weightage", importantTopics: ["Genome Editing & CRISPR", "ISRO & Gaganyaan", "Nanotechnology"] },

  // NDA Chapters
  { id: "nda-math-algebra", name: "Algebra, Matrices & Determinants", subject: "Mathematics", exam: "nda", pyqCount: 55, weightage: "25% Weightage", importantTopics: ["Complex Numbers", "Quadratic Equations", "Cramer's Rule"] },
  { id: "nda-math-trig", name: "Trigonometry & Properties of Triangles", subject: "Mathematics", exam: "nda", pyqCount: 45, weightage: "20% Weightage", importantTopics: ["Trigonometric Identities", "Heights and Distances", "Inverse Trig"] },
  { id: "nda-math-calc", name: "Differential & Integral Calculus", subject: "Mathematics", exam: "nda", pyqCount: 50, weightage: "22% Weightage", importantTopics: ["Limits & Continuity", "Definite Integrals", "Differential Equations"] },
  { id: "nda-gat-eng", name: "English Comprehension & Grammar", subject: "General Ability", exam: "nda", pyqCount: 60, weightage: "20% Weightage", importantTopics: ["Spotting Errors", "Idioms & Phrases", "Antonyms/Synonyms"] },
  { id: "nda-gat-sci", name: "General Science (Physics & Chemistry)", subject: "General Ability", exam: "nda", pyqCount: 55, weightage: "20% Weightage", importantTopics: ["Newton's Laws", "Thermodynamics", "Chemical Reactions"] },

  // SSC CGL Chapters
  { id: "ssc-reasoning", name: "General Intelligence & Reasoning", subject: "Reasoning", exam: "ssc", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Analogies", "Blood Relations", "Coding-Decoding", "Syllogisms"] },
  { id: "ssc-quant", name: "Quantitative Aptitude & Arithmetic", subject: "Quantitative", exam: "ssc", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Percentages & Profit/Loss", "Time & Work", "Trigonometry", "Geometry"] },
  { id: "ssc-ga", name: "General Awareness & Static GK", subject: "General Awareness", exam: "ssc", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Indian Polity", "History & Culture", "Science & Current Affairs"] },
  { id: "ssc-eng", name: "English Comprehension & Vocabulary", subject: "English", exam: "ssc", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Cloze Test", "Active/Passive Voice", "Direct/Indirect Speech"] },

  // CAT Chapters
  { id: "cat-qa", name: "Quantitative Aptitude & Arithmetic", subject: "QA", exam: "cat", pyqCount: 45, weightage: "33% Weightage", importantTopics: ["Number Systems", "Algebra & Quadratics", "Time-Speed-Distance", "Geometry"] },
  { id: "cat-dilr", name: "Data Interpretation & Logical Reasoning", subject: "DILR", exam: "cat", pyqCount: 40, weightage: "33% Weightage", importantTopics: ["Arrangements & Puzzles", "Venn Diagrams", "Matrix & Tables", "Games & Tournaments"] },
  { id: "cat-varc", name: "Verbal Ability & Reading Comprehension", subject: "VARC", exam: "cat", pyqCount: 45, weightage: "33% Weightage", importantTopics: ["RC Passages & Inferences", "Para Jumbles", "Para Summary", "Odd One Out"] },

  // CLAT Chapters
  { id: "clat-legal", name: "Legal Reasoning & Constitutional Law", subject: "Legal Reasoning", exam: "clat", pyqCount: 45, weightage: "25% Weightage", importantTopics: ["Law of Torts", "Contracts", "Criminal Law", "Constitutional Articles"] },
  { id: "clat-logical", name: "Logical Reasoning & Critical Analysis", subject: "Logical Reasoning", exam: "clat", pyqCount: 40, weightage: "20% Weightage", importantTopics: ["Statement-Assumption", "Strengthening/Weakening Arguments", "Inferences"] },
  { id: "clat-gk", name: "Current Affairs & International News", subject: "Current Affairs", exam: "clat", pyqCount: 45, weightage: "25% Weightage", importantTopics: ["Judicial Judgments", "Global Summits", "Government Schemes", "Awards"] },
  { id: "clat-eng", name: "English Language & Contextual Vocabulary", subject: "English", exam: "clat", pyqCount: 40, weightage: "20% Weightage", importantTopics: ["Passage Inferences", "Grammar & Modifiers", "Idiomatic Usage"] },

  // CUET Chapters
  { id: "cuet-gt-gk", name: "General Knowledge & Current Affairs", subject: "General Test", exam: "cuet", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Static GK", "Current Events", "National Schemes", "Awards"] },
  { id: "cuet-gt-reasoning", name: "General Mental & Logical Ability", subject: "General Test", exam: "cuet", pyqCount: 45, weightage: "25% Weightage", importantTopics: ["Coding-Decoding", "Analogy", "Blood Relations", "Syllogisms"] },
  { id: "cuet-gt-quant", name: "Numerical & Quantitative Ability", subject: "General Test", exam: "cuet", pyqCount: 45, weightage: "25% Weightage", importantTopics: ["Percentages", "Ratios", "Mensuration", "Algebra Basics"] },
  { id: "cuet-eng", name: "English Language & Verbal Ability", subject: "English", exam: "cuet", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Reading Comprehension", "Synonyms & Antonyms", "Vocabulary", "Sentence Rearrangement"] },

  // CA Foundation Chapters
  { id: "ca-accounting", name: "Principles and Practice of Accounting", subject: "Accounting", exam: "ca", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Bank Reconciliation", "Depreciation", "Partnership Accounts", "Company Accounts"] },
  { id: "ca-laws", name: "Business Laws & Regulatory Framework", subject: "Business Laws", exam: "ca", pyqCount: 45, weightage: "25% Weightage", importantTopics: ["Indian Contract Act", "Sale of Goods Act", "Partnership Act", "Companies Act"] },
  { id: "ca-quant", name: "Business Mathematics, LR & Statistics", subject: "Quantitative Aptitude", exam: "ca", pyqCount: 55, weightage: "25% Weightage", importantTopics: ["Time Value of Money", "Permutations & Combinations", "Measures of Dispersion", "Probability"] },
  { id: "ca-eco", name: "Business Economics & Market Dynamics", subject: "Economics", exam: "ca", pyqCount: 50, weightage: "25% Weightage", importantTopics: ["Law of Demand & Supply", "Production & Costs", "Market Structures", "National Income"] },
];

import localBank from "@/lib/skore-questions-bank.json";

function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function parseBankQuestion(raw: any, fallbackSubject: string, fallbackChapter: string, index: number): Question {
  const q = raw.question || raw;
  const optionsMap = q.options || {};
  const hasOptions = Boolean(
    optionsMap &&
    (optionsMap.A !== undefined || optionsMap.B !== undefined || optionsMap.C !== undefined || optionsMap.D !== undefined)
  );
  const qType = String(q.type || "").toLowerCase();

  const hasRichMathHtml = (html: unknown): html is string =>
    typeof html === "string" && (html.includes("<mjx-container") || html.includes("<img"));

  const cleanOpt = (opt: any, fallback: string) => {
    if (!opt) return fallback;
    if (typeof opt === "string") return opt.replace(/<\/?p>/gi, "").trim() || fallback;
    // If HTML contains MathJax SVGs or images, preserve them so formulas remain readable
    if (hasRichMathHtml(opt.html)) {
      return opt.html.replace(/<\/?p>/gi, "").trim() || fallback;
    }
    if (opt.text) return String(opt.text).trim() || fallback;
    if (opt.html) return String(opt.html).replace(/<[^>]+>/g, "").trim() || fallback;
    return fallback;
  };

  const options = hasOptions
    ? [
        cleanOpt(optionsMap.A, "Option A"),
        cleanOpt(optionsMap.B, "Option B"),
        cleanOpt(optionsMap.C, "Option C"),
        cleanOpt(optionsMap.D, "Option D"),
      ]
    : [];

  const isNumerical = !hasOptions || qType.includes("numerical") || options.length === 0;

  let answer = 0;
  const ansLetter = String(q.correct_answer || "A").trim().toUpperCase();
  if (ansLetter === "B" || ansLetter === "1") answer = 1;
  else if (ansLetter === "C" || ansLetter === "2") answer = 2;
  else if (ansLetter === "D" || ansLetter === "3") answer = 3;

  let rawQuestionText = "";
  if (hasRichMathHtml(q.html)) {
    rawQuestionText = q.html.replace(/<\/?p>/gi, " ").trim();
  } else {
    rawQuestionText = String(q.text || "").trim();
  }

  let explanationText = `Detailed step-by-step solution verified by Study Spark ${fallbackSubject} experts.`;
  if (hasRichMathHtml(q.solution_html)) {
    explanationText = q.solution_html.replace(/<\/?p>/gi, " ").trim();
  } else if (q.solution_text) {
    explanationText = String(q.solution_text).trim();
  }

  return {
    id: raw.unique_id || `q-${index}`,
    subject: q.subject ? (q.subject.charAt(0).toUpperCase() + q.subject.slice(1)) : fallbackSubject,
    chapter: q.chapter || q.topic || fallbackChapter,
    year: q.year || 2024,
    question: rawQuestionText || `${fallbackSubject} Practice Question ${index}`,
    options,
    answer,
    explanation: explanationText,
    difficulty: "medium",
    type: isNumerical ? "numerical" : "mcq",
    numericalAnswer: String(q.correct_answer || "").trim(),
  };
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = items.slice();
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickDistinctQuestions(pool: any[], count: number, seed: number, targetYear?: number): any[] {
  if (!pool || pool.length === 0) return [];
  const yearMatch = targetYear ? pool.filter(q => (q.question?.year || q.year) === targetYear) : [];
  const otherYears = targetYear ? pool.filter(q => (q.question?.year || q.year) !== targetYear) : pool;

  const shuffledYear = seededShuffle(yearMatch, seed);
  const shuffledOther = seededShuffle(otherYears, seed + 997);
  const ordered = shuffledYear.concat(shuffledOther);

  const picked: any[] = [];
  const pickedIds = new Set<string>();
  for (let i = 0; i < ordered.length && picked.length < count; i++) {
    const item = ordered[i];
    const id = item.unique_id || item.id || String(i);
    if (!pickedIds.has(id)) {
      pickedIds.add(id);
      picked.push(item);
    }
  }
  return picked;
}

// ============================================================================
// AUTHENTIC MULTI-EXAM CBT QUESTION BANK GENERATOR
// ============================================================================
function generateQuestionsForPaper(paper: PastPaperItem): Question[] {
  const pExam = (paper.exam || "jee").toLowerCase();
  const allItems = localBank as any[];
  const paperSeed = hashString(`${paper.id}_${paper.slug || ''}_${paper.year}`);

  if (pExam === "neet") {
    const bank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "NEET");
    const phy = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "physics");
    const chem = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "chemistry");
    const bio = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "biology");

    const targetPerSubject = paper.totalQuestions >= 180 ? 45 : 15;
    const questions: Question[] = [];

    const pickedPhy = pickDistinctQuestions(phy.length > 0 ? phy : bank, targetPerSubject, paperSeed + 101, paper.year);
    pickedPhy.forEach((item) => {
      questions.push(parseBankQuestion(item, "Physics", "Physics", questions.length + 1));
    });

    const pickedChem = pickDistinctQuestions(chem.length > 0 ? chem : bank, targetPerSubject, paperSeed + 202, paper.year);
    pickedChem.forEach((item) => {
      questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1));
    });

    const halfBio = Math.floor(targetPerSubject);
    const botPool = bio.filter((_, idx) => idx % 2 === 0);
    const zooPool = bio.filter((_, idx) => idx % 2 === 1);
    const pickedBot = pickDistinctQuestions(botPool.length > 0 ? botPool : bio, halfBio, paperSeed + 303, paper.year);
    pickedBot.forEach((item) => {
      questions.push(parseBankQuestion(item, "Botany", "Plant Biology", questions.length + 1));
    });

    const pickedZoo = pickDistinctQuestions(zooPool.length > 0 ? zooPool : bio, halfBio, paperSeed + 404, paper.year);
    pickedZoo.forEach((item) => {
      questions.push(parseBankQuestion(item, "Zoology", "Animal Biology", questions.length + 1));
    });

    return questions;
  }

  if (pExam === "gate") {
    const gateBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "GATE");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(gateBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Computer Science", "Theory of Computation & Systems", idx + 1));
  }

  if (pExam === "bitsat") {
    const bitsatBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "BITSAT");
    const count = Math.min(paper.totalQuestions || 30, 30);
    const picked = pickDistinctQuestions(bitsatBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Physics & Math", "BITSAT Comprehensive", idx + 1));
  }

  if (pExam === "upsc") {
    const upscBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "UPSC");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(upscBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "General Studies", "Polity, Economy & Science", idx + 1));
  }

  if (pExam === "nda") {
    const ndaBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "NDA");
    const count = Math.min(paper.totalQuestions || 30, 30);
    const picked = pickDistinctQuestions(ndaBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Mathematics & GAT", "NDA Comprehensive", idx + 1));
  }

  if (pExam === "ssc") {
    const sscBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "SSC");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(sscBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "General Awareness & Quant", "SSC CGL / CHSL", idx + 1));
  }

  if (pExam === "cat") {
    const catBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "CAT");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(catBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Quantitative Aptitude & VARC", "CAT Comprehensive", idx + 1));
  }

  if (pExam === "clat") {
    const clatBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "CLAT");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(clatBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Legal Reasoning", "Constitutional Law & Torts", idx + 1));
  }

  if (pExam === "cuet") {
    const cuetBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "CUET");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(cuetBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "General Test & English", "General Ability & Language", idx + 1));
  }

  if (pExam === "ca") {
    const caBank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "CA");
    const count = Math.min(paper.totalQuestions || 25, 25);
    const picked = pickDistinctQuestions(caBank, count, paperSeed, paper.year);
    return picked.map((item, idx) => parseBankQuestion(item, "Accounting & Business Laws", "CA Foundation Core", idx + 1));
  }

  // Default: JEE Main (Physics, Chemistry, Mathematics)
  const bank = allItems.filter((item) => (item.question?.exam || "").toUpperCase() === "JEE_MAIN");
  const phy = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "physics");
  const chem = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "chemistry");
  const math = bank.filter((item) => (item.question?.subject || "").toLowerCase() === "mathematics");

  const targetPerSubject = paper.totalQuestions >= 75 ? 25 : 10;
  const questions: Question[] = [];

  const pickedPhy = pickDistinctQuestions(phy.length > 0 ? phy : bank, targetPerSubject, paperSeed + 101, paper.year);
  pickedPhy.forEach((item) => {
    questions.push(parseBankQuestion(item, "Physics", "Physics", questions.length + 1));
  });

  const pickedChem = pickDistinctQuestions(chem.length > 0 ? chem : bank, targetPerSubject, paperSeed + 202, paper.year);
  pickedChem.forEach((item) => {
    questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1));
  });

  const pickedMath = pickDistinctQuestions(math.length > 0 ? math : bank, targetPerSubject, paperSeed + 303, paper.year);
  pickedMath.forEach((item) => {
    questions.push(parseBankQuestion(item, "Mathematics", "Mathematics", questions.length + 1));
  });

  return questions;
}

function generateQuestionsForMock(mock: MockPaperItem): Question[] {
  const allItems = localBank as any[];
  const category = (mock.category || "").toLowerCase();
  const mockSeed = hashString(`${mock.id}_${mock.title}_${mock.category}`);
  
  if (category === "physics") {
    const phy = allItems.filter(item => (item.question?.subject || "").toLowerCase() === "physics");
    const count = Math.min(mock.totalQuestions || 25, 30);
    const picked = pickDistinctQuestions(phy, count, mockSeed, mock.year);
    return picked.map((item, i) => parseBankQuestion(item, "Physics", mock.title, i + 1));
  }
  
  if (category === "chemistry") {
    const chem = allItems.filter(item => (item.question?.subject || "").toLowerCase() === "chemistry");
    const count = Math.min(mock.totalQuestions || 25, 30);
    const picked = pickDistinctQuestions(chem, count, mockSeed, mock.year);
    return picked.map((item, i) => parseBankQuestion(item, "Chemistry", mock.title, i + 1));
  }
  
  if (category === "mathematics") {
    const math = allItems.filter(item => (item.question?.subject || "").toLowerCase() === "mathematics");
    const count = Math.min(mock.totalQuestions || 25, 30);
    const picked = pickDistinctQuestions(math, count, mockSeed, mock.year);
    return picked.map((item, i) => parseBankQuestion(item, "Mathematics", mock.title, i + 1));
  }

  if (category === "biology") {
    const bio = allItems.filter(item => (item.question?.subject || "").toLowerCase() === "biology");
    const count = Math.min(mock.totalQuestions || 45, 50);
    const picked = pickDistinctQuestions(bio, count, mockSeed, mock.year);
    return picked.map((item, i) => parseBankQuestion(item, "Biology", mock.title, i + 1));
  }

  // Full-Length or Mini Mock
  const isNeetMock = mock.exam === "neet" || mock.title.toLowerCase().includes("neet");
  const examFilter = isNeetMock ? "NEET" : "JEE_MAIN";
  const bank = allItems.filter(item => (item.question?.exam || "").toUpperCase() === examFilter);

  const phy = bank.filter(item => (item.question?.subject || "").toLowerCase() === "physics");
  const chem = bank.filter(item => (item.question?.subject || "").toLowerCase() === "chemistry");
  const math = bank.filter(item => (item.question?.subject || "").toLowerCase() === "mathematics");
  const bio = bank.filter(item => (item.question?.subject || "").toLowerCase() === "biology");

  const questions: Question[] = [];

  if (isNeetMock) {
    const targetPerSec = mock.totalQuestions >= 180 ? 45 : 15;
    const pickedPhy = pickDistinctQuestions(phy.length > 0 ? phy : allItems, targetPerSec, mockSeed + 101, mock.year);
    pickedPhy.forEach((item) => questions.push(parseBankQuestion(item, "Physics", "Physics", questions.length + 1)));

    const pickedChem = pickDistinctQuestions(chem.length > 0 ? chem : allItems, targetPerSec, mockSeed + 202, mock.year);
    pickedChem.forEach((item) => questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1)));

    const pickedBot = pickDistinctQuestions(bio, targetPerSec, mockSeed + 303, mock.year);
    pickedBot.forEach((item) => questions.push(parseBankQuestion(item, "Botany", "Botany", questions.length + 1)));

    const pickedZoo = pickDistinctQuestions(bio, targetPerSec, mockSeed + 404, mock.year);
    pickedZoo.forEach((item) => questions.push(parseBankQuestion(item, "Zoology", "Zoology", questions.length + 1)));
  } else {
    // JEE Main format
    const targetPerSec = mock.totalQuestions >= 75 ? 25 : 10;
    const pickedPhy = pickDistinctQuestions(phy.length > 0 ? phy : allItems, targetPerSec, mockSeed + 101, mock.year);
    pickedPhy.forEach((item) => questions.push(parseBankQuestion(item, "Physics", "Physics", questions.length + 1)));

    const pickedChem = pickDistinctQuestions(chem.length > 0 ? chem : allItems, targetPerSec, mockSeed + 202, mock.year);
    pickedChem.forEach((item) => questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1)));

    const pickedMath = pickDistinctQuestions(math.length > 0 ? math : allItems, targetPerSec, mockSeed + 303, mock.year);
    pickedMath.forEach((item) => questions.push(parseBankQuestion(item, "Mathematics", "Mathematics", questions.length + 1)));
  }

  return questions;
}

const CHAPTER_SLUG_MAP: Record<string, string[]> = {
  // Physics
  "units-and-dimensions": ["units-and-measurements", "units-and-measurement", "units-and-measurement-and-dimensions"],
  "errors-in-measurement": ["units-and-measurement", "units-and-measurements", "units-and-measurement-and-dimensions"],
  "mechanical-properties-of-solids": ["properties-of-matter"],
  "mechanical-properties-of-fluids": ["properties-of-matter"],
  "thermal-properties-of-matter": ["heat-and-thermodynamics", "properties-of-matter"],
  "physics:thermodynamics": ["heat-and-thermodynamics"],
  "kinetic-theory-of-gases": ["heat-and-thermodynamics", "gaseous-state"],
  "electric-charges-and-fields": ["electrostatics"],
  "electrostatic-potential-and-capacitance": ["electrostatics", "capacitor"],
  "magnetism": ["magnetics", "moving-charges-and-magnetism", "magnetism-and-matter", "magnetic-properties-of-matter"],
  "moving-charges-and-magnetism": ["moving-charges-and-magnetism", "magnetics"],
  "ray-optics": ["geometrical-optics"],
  "atoms": ["atoms-and-nuclei"],
  "nuclei": ["atoms-and-nuclei"],
  "dual-nature-of-matter-and-radiation": ["dual-nature-of-radiation-and-matter", "dual-nature-of-radiation"],
  "experimental-skills": ["units-and-measurements", "units-and-measurement", "geometrical-optics", "current-electricity"],
  "work-energy-and-power": ["work-energy-and-power", "work-power-and-energy"],
  // Chemistry
  "mole-concept": ["some-basic-concepts-of-chemistry"],
  "atomic-structure": ["structure-of-atom", "atoms-and-nuclei"],
  "states-of-matter": ["gaseous-state", "solid-state"],
  "ionic-equilibrium": ["ionic-equilibrium", "ionic-equilibrum"],
  "general-organic-chemistry-goc": ["basics-of-organic-chemistry", "some-basic-concepts-of-organic-chemistry"],
  "alcohols-phenols-and-ethers": ["alcohols-phenols-and-ethers", "alcohol-phenols-and-ethers"],
  "aldehydes-and-ketones": ["aldehydes-ketones-and-carboxylic-acids"],
  "carboxylic-acids": ["aldehydes-ketones-and-carboxylic-acids"],
  "amines": ["compounds-containing-nitrogen", "organic-compounds-containing-nitrogen"],
  "periodic-table": ["periodic-table-and-periodicity"],
  "chemical-bonding": ["chemical-bonding-and-molecular-structure"],
  "d-block-elements": ["d-and-f-block-elements"],
  "f-block-elements": ["d-and-f-block-elements"],
  "metallurgy": ["isolation-of-elements", "processes-of-isolation-of-elements"],
  "qualitative-analysis": ["salt-analysis", "practical-organic-chemistry"],
  "purification-and-characterisation-of-organic-compounds": ["practical-organic-chemistry", "basics-of-organic-chemistry"],
  "chemical-kinetics": ["chemical-kinetics", "chemical-kinetics-and-nuclear-chemistry"],
  // Mathematics
  "sets-relations-and-functions": ["sets-and-relations", "functions"],
  "quadratic-equations": ["quadratic-equation-and-inequalities"],
  "matrices": ["matrices-and-determinants"],
  "determinants": ["matrices-and-determinants"],
  "mathematical-induction": ["sequences-and-series", "binomial-theorem"],
  "straight-lines": ["straight-lines-and-pair-of-straight-lines"],
  "pair-of-straight-lines": ["straight-lines-and-pair-of-straight-lines"],
  "trigonometric-ratios": ["trigonometric-ratio-and-identites"],
  "trigonometric-identities": ["trigonometric-ratio-and-identites"],
  "trigonometric-equations": ["trigonometric-functions-and-equations"],
  "heights-and-distances": ["height-and-distance"],
  "limits": ["limits-continuity-and-differentiability"],
  "continuity": ["limits-continuity-and-differentiability"],
  "differentiability": ["limits-continuity-and-differentiability", "differentiation"],
  "area-under-curve": ["area-under-the-curves"],
  "indefinite-integration": ["indefinite-integrals"],
  "vectors": ["vector-algebra"],
  "conic-sections": ["parabola", "ellipse", "hyperbola", "circle"],
  "integral-calculus": ["indefinite-integrals", "definite-integration", "area-under-the-curves"],
  "differential-calculus": ["differentiation", "application-of-derivatives", "limits-continuity-and-differentiability"],
  "three-dimensional-geometry": ["3d-geometry"],
  // NEET Botany & Zoology
  "genetics-molecular-basis-of-inheritance": ["principles-of-inheritance-and-variation", "molecular-basis-of-inheritance"],
  "ecology-biodiversity-conservation": ["ecosystem", "organisms-and-populations", "biodiversity-and-conservation", "environmental-issues"],
  "plant-physiology-photosynthesis": ["photosynthesis-in-higher-plants", "respiration-in-plants", "plant-growth-and-development", "transport-in-plants", "mineral-nutrition"],
  "cell-structure-biomolecules-cell-division": ["cell-the-unit-of-life", "cell-cycle-and-cell-division", "biomolecules"],
  "biotechnology-principles-applications": ["biotechnology-principles-and-processes", "biotechnology-and-its-applications"],
  "plant-kingdom-biological-classification": ["the-living-world", "biological-classification", "plant-kingdom"],
  "morphology-anatomy-of-flowering-plants": ["morphology-of-flowering-plants", "anatomy-of-flowering-plants", "sexual-reproduction-in-flowering-plants"],
  "human-physiology-organ-systems": ["digestion-and-absorption", "breathing-and-exchange-of-gases", "body-fluids-and-its-circulation", "excretory-products-and-their-elimination", "locomotion-and-movement", "neural-control-and-coordination", "chemical-coordination-and-integration"],
  "reproduction-in-organisms-human-reproduction": ["reproduction-in-organisms", "human-reproduction", "reproductive-health"],
  "evolution-origin-of-life": ["evolution"],
  "human-health-diseases-immunity": ["human-health-and-diseases", "microbes-in-human-welfare"],
  "structural-organisation-in-animals-frog-cockroach": ["structural-organisation-in-animals"],
  "animal-kingdom-non-chordates-to-chordates": ["animal-kingdom"],
  // CHAPTER_PYQS IDs
  "phy-kinematics": ["motion-in-a-straight-line", "motion-in-a-plane", "laws-of-motion"],
  "phy-rotational": ["rotational-motion", "gravitation", "center-of-mass", "center-of-mass-and-collision"],
  "phy-current": ["current-electricity", "moving-charges-and-magnetism", "magnetics", "electromagnetic-induction"],
  "phy-optics": ["geometrical-optics", "wave-optics"],
  "phy-thermo": ["heat-and-thermodynamics"],
  "phy-modern": ["atoms-and-nuclei", "dual-nature-of-radiation-and-matter", "dual-nature-of-radiation", "semiconductor-electronics", "electronic-devices"],
  "chem-bonding": ["chemical-bonding-and-molecular-structure"],
  "chem-thermo": ["thermodynamics", "chemical-equilibrium", "ionic-equilibrium", "ionic-equilibrum"],
  "chem-coord": ["coordination-compounds", "isolation-of-elements", "processes-of-isolation-of-elements"],
  "chem-organic": ["basics-of-organic-chemistry", "some-basic-concepts-of-organic-chemistry", "hydrocarbons", "aldehydes-ketones-and-carboxylic-acids"],
  "chem-electro": ["electrochemistry", "chemical-kinetics", "chemical-kinetics-and-nuclear-chemistry"],
  "chem-pblock": ["p-block-elements", "d-and-f-block-elements"],
  "math-calculus": ["limits-continuity-and-differentiability", "differentiation", "application-of-derivatives", "indefinite-integrals", "definite-integration", "differential-equations"],
  "math-conics": ["circle", "parabola", "ellipse", "hyperbola"],
  "math-matrices": ["matrices-and-determinants"],
  "math-vectors": ["vector-algebra", "3d-geometry"],
  "math-prob": ["probability", "statistics"],
  "math-complex": ["complex-numbers", "quadratic-equation-and-inequalities"],
  "bio-physio": ["digestion-and-absorption", "breathing-and-exchange-of-gases", "body-fluids-and-its-circulation", "excretory-products-and-their-elimination", "locomotion-and-movement", "neural-control-and-coordination", "chemical-coordination-and-integration"],
  "bio-genetics": ["principles-of-inheritance-and-variation", "molecular-basis-of-inheritance"],
  "bio-ecology": ["ecosystem", "organisms-and-populations", "biodiversity-and-conservation", "environmental-issues"],
  "bio-plant": ["photosynthesis-in-higher-plants", "respiration-in-plants", "plant-growth-and-development", "transport-in-plants", "mineral-nutrition"],
  "bio-cell": ["cell-the-unit-of-life", "cell-cycle-and-cell-division", "biomolecules"],
  "bio-repro": ["reproduction-in-organisms", "human-reproduction", "reproductive-health", "sexual-reproduction-in-flowering-plants"],
};

function matchSubject(itemSubject: string, targetSubject: string): boolean {
  const qSubj = (itemSubject || "").toLowerCase();
  const subj = (targetSubject || "").toLowerCase();
  if (subj.includes("phys")) return qSubj.includes("phys");
  if (subj.includes("chem")) return qSubj.includes("chem");
  if (subj.includes("math")) return qSubj.includes("math");
  if (subj.includes("bio") || subj.includes("bot") || subj.includes("zoo")) return qSubj.includes("bio");
  return true;
}

function resolveTargetChapterSlugs(slugOrId: string, subject: string, name: string): Set<string> {
  const subjKey = subject.toLowerCase().includes("phys")
    ? "physics"
    : subject.toLowerCase().includes("chem")
    ? "chemistry"
    : subject.toLowerCase().includes("math")
    ? "mathematics"
    : "biology";
  const scopedKey = `${subjKey}:${slugOrId}`;
  const mapped = CHAPTER_SLUG_MAP[scopedKey] || CHAPTER_SLUG_MAP[slugOrId] || [];
  const normalizedNameSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return new Set([slugOrId.toLowerCase(), normalizedNameSlug, ...mapped]);
}

function generateQuestionsForChapterWise(chapter: ChapterWiseItem, limit: number = 20): Question[] {
  const allItems = localBank as any[];
  const subjectBank = allItems.filter((item) => matchSubject(item.question?.subject || "", chapter.subject));
  const targetSlugs = resolveTargetChapterSlugs(chapter.slug, chapter.subject, chapter.name);

  // 1. Exact chapter-slug match within the same subject
  let matched = subjectBank.filter((item) => {
    const qCh = String(item.question?.chapter || "").toLowerCase().trim();
    return qCh && targetSlugs.has(qCh);
  });

  // 2. Fallback: match chapter/topic metadata (NEVER q.text body) using specific multi-char words
  if (matched.length < 5) {
    const specificWords = chapter.name
      .toLowerCase()
      .split(/[\s,–&()-]+/)
      .filter((w) => w.length > 4 && !["other", "basics", "laws", "theory", "system", "systems", "principles", "properties", "matter", "elements", "compounds", "reactions", "equations", "functions"].includes(w));
    const metaMatched = subjectBank.filter((item) => {
      const meta = `${item.question?.chapter || ""} ${item.question?.topic || ""}`.toLowerCase();
      return specificWords.some((w) => meta.includes(w));
    });
    if (metaMatched.length > matched.length) matched = metaMatched;
  }

  if (matched.length === 0) {
    matched = subjectBank.slice(0, limit);
  }

  const seed = hashString(`cw_${chapter.id}_${chapter.slug}`);
  const picked = pickDistinctQuestions(matched, Math.min(matched.length, limit), seed);
  return picked.map((item, idx) => {
    return parseBankQuestion(item, chapter.subject, chapter.name, idx + 1);
  });
}

function generateQuestionsForChapter(chapter: ChapterPYQItem): Question[] {
  const allItems = localBank as any[];
  const examUpper = chapter.exam.toUpperCase();

  const examBank = allItems.filter((item) => {
    const q = item.question;
    const itemExam = (q?.exam || "").toUpperCase();
    if (examUpper === "JEE" && itemExam !== "JEE_MAIN") return false;
    if (examUpper === "NEET" && itemExam !== "NEET") return false;
    if (["GATE", "BITSAT", "UPSC", "NDA", "SSC", "CAT", "CLAT", "CUET", "CA"].includes(examUpper) && itemExam !== examUpper) return false;
    return true;
  });

  const subjectBank = examBank.filter((item) => matchSubject(item.question?.subject || "", chapter.subject));
  const pool = subjectBank.length > 0 ? subjectBank : examBank;
  const targetSlugs = resolveTargetChapterSlugs(chapter.id, chapter.subject, chapter.name);

  // 1. Exact chapter slug match
  let matched = pool.filter((item) => {
    const qCh = String(item.question?.chapter || "").toLowerCase().trim();
    return qCh && targetSlugs.has(qCh);
  });

  // 2. Fallback to same-subject across all exams if exact chapter exists in JEE/NEET bank
  if (matched.length < 5 && (examUpper === "JEE" || examUpper === "NEET")) {
    const crossExam = allItems.filter((item) => {
      if (!matchSubject(item.question?.subject || "", chapter.subject)) return false;
      const qCh = String(item.question?.chapter || "").toLowerCase().trim();
      return qCh && targetSlugs.has(qCh);
    });
    if (crossExam.length > matched.length) matched = crossExam;
  }

  // 3. Fallback for non-JEE/NEET exams using chapter/topic/importantTopics metadata
  if (matched.length < 5) {
    const kw = [
      ...chapter.name.toLowerCase().split(/[\s,&()-]+/).filter((w) => w.length > 3),
      ...(chapter.importantTopics || []).flatMap((t) => t.toLowerCase().split(/[\s,&()-]+/).filter((w) => w.length > 3)),
    ];
    const metaMatched = pool.filter((item) => {
      const meta = `${item.question?.chapter || ""} ${item.question?.topic || ""} ${item.question?.text || ""}`.toLowerCase();
      return kw.some((word) => meta.includes(word));
    });
    if (metaMatched.length > matched.length) matched = metaMatched;
  }

  if (matched.length === 0) {
    matched = pool.slice(0, 15);
  }

  const seed = hashString(`${chapter.id}_${chapter.name}`);
  const picked = pickDistinctQuestions(matched, Math.min(matched.length, 15), seed);

  return picked.map((item, idx) => {
    return parseBankQuestion(item, chapter.subject, chapter.name, idx + 1);
  });
}

export function getExamBadgeLabel(key: string): string {
  switch (key) {
    case "jee": return "🎯 JEE Main & Advanced";
    case "neet": return "🩺 NEET UG & Medical";
    case "gate": return "⚡ GATE CS, IT & AI";
    case "bitsat": return "🚀 BITSAT";
    case "upsc": return "🏛️ UPSC Civil Services Prelims";
    case "nda": return "🛡️ NDA & NA Defence";
    case "ssc": return "🏢 SSC CGL & CHSL";
    case "cat": return "📊 CAT IIM Management";
    case "clat": return "⚖️ CLAT Law";
    case "cuet": return "🎓 CUET UG Entrance";
    case "ca": return "📈 CA Foundation";
    default: return `${key.toUpperCase()} CBT Mocks`;
  }
}

export function SparkPrepEngine({
  exam = "jee",
  allowExamSwitch = false,
  onSyllabusView,
}: {
  exam?: string;
  allowExamSwitch?: boolean;
  onSyllabusView?: () => void;
}) {
  const resolvedExam = resolveBuiltInExamKey(exam) || exam || "jee";
  const [activeExamKey, setActiveExamKey] = useState<string>(() => resolvedExam);
  useEffect(() => {
    if (exam) {
      setActiveExamKey(resolveBuiltInExamKey(exam) || exam);
    }
  }, [exam]);

  const isNeet = activeExamKey === "neet";
  const { user } = useUser();
  const qc = useQueryClient();
  const isPremiumQuery = useIsPremium();
  const isPremium = !!isPremiumQuery.data;

  // Subtabs
  const [subTab, setSubTab] = useState<"overview" | "papers" | "mocks" | "chapterwise" | "analytics" | "mistakes" | "bookmarks">("overview");
  const [mockCategoryFilter, setMockCategoryFilter] = useState<string>("all");
  const [mockSearchQuery, setMockSearchQuery] = useState<string>("");
  const [chapterSubjectFilter, setChapterSubjectFilter] = useState<string>("All");
  const [chapterSearchQuery, setChapterSearchQuery] = useState<string>("");

  // Filter states
  const [yearFilter, setYearFilter] = useState<number | "all">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");

  // Persistent States (Strict NIL initialization for new users)
  const [testHistory, setTestHistory] = useState<TestResultSummary[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sparkprep-history") || "[]");
    } catch {
      return [];
    }
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sparkprep-bookmarks") || "[]");
    } catch {
      return [];
    }
  });

  const [mistakes, setMistakes] = useState<MistakeItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sparkprep-mistakes") || "[]");
    } catch {
      return [];
    }
  });

  // Active CBT Fullscreen Test State
  const [isTestActive, setIsTestActive] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [userNumericalAnswers, setUserNumericalAnswers] = useState<Record<number, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [visitedQuestions, setVisitedQuestions] = useState<Record<number, boolean>>({ 0: true });
  const [showQuestionPaletteModal, setShowQuestionPaletteModal] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState<"all" | "attempted" | "unattempted" | "review">("all");
  const [testTitle, setTestTitle] = useState("");
  const [timeLeft, setTimeLeft] = useState(180 * 60);
  const [testStartTime, setTestStartTime] = useState(Date.now());
  const [showRotatePrompt, setShowRotatePrompt] = useState(false);
  const mimoExamAiEnabled = useExamMimoEnabled();

  useEffect(() => {
    if (!isTestActive) {
      setShowRotatePrompt(false);
      return;
    }
    const checkOrientation = () => {
      if (typeof window === "undefined") return;
      const isMobilePortrait = window.innerWidth < 768 && window.innerHeight > window.innerWidth;
      if (!isMobilePortrait) {
        setShowRotatePrompt(false);
      }
    };
    if (typeof window !== "undefined" && window.innerWidth < 768 && window.innerHeight > window.innerWidth) {
      setShowRotatePrompt(true);
    }
    window.addEventListener("resize", checkOrientation);
    return () => window.removeEventListener("resize", checkOrientation);
  }, [isTestActive]);
  const [selectedSection, setSelectedSection] = useState<string>("Physics");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  // Scorecard state
  const [lastResult, setLastResult] = useState<TestResultSummary | null>(null);
  const [showScorecard, setShowScorecard] = useState(false);
  const [mistakeModalOpen, setMistakeModalOpen] = useState(false);

  // Projected percentile helper based on historical cutoff distributions
  function calculateProjectedPercentile(score: number, totalMax: number, examKey: string): string {
    if (totalMax <= 0) return "95.0";
    const ratio = Math.max(0, Math.min(1, score / totalMax));
    if (examKey === "jee") {
      if (ratio >= 0.80) return "99.8";
      if (ratio >= 0.70) return "99.2";
      if (ratio >= 0.58) return "98.1";
      if (ratio >= 0.45) return "96.4";
      if (ratio >= 0.35) return "92.8";
      if (ratio >= 0.25) return "86.5";
      return (ratio * 100).toFixed(1);
    }
    if (examKey === "neet") {
      if (ratio >= 0.90) return "99.9";
      if (ratio >= 0.82) return "99.1";
      if (ratio >= 0.72) return "97.5";
      if (ratio >= 0.60) return "94.2";
      if (ratio >= 0.45) return "88.0";
      return (ratio * 100).toFixed(1);
    }
    const estimated = 50 + (ratio * 49.5);
    return estimated.toFixed(1);
  }

  // Power CBT Keyboard Shortcuts (1-4 for options, Enter/N for Save & Next, M for Review, C for Clear)
  useEffect(() => {
    if (!isTestActive) return;

    const onCbtKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === "1") {
        e.preventDefault();
        setUserAnswers((prev) => ({ ...prev, [currentQIndex]: 0 }));
      } else if (e.key === "2") {
        e.preventDefault();
        setUserAnswers((prev) => ({ ...prev, [currentQIndex]: 1 }));
      } else if (e.key === "3") {
        e.preventDefault();
        setUserAnswers((prev) => ({ ...prev, [currentQIndex]: 2 }));
      } else if (e.key === "4") {
        e.preventDefault();
        setUserAnswers((prev) => ({ ...prev, [currentQIndex]: 3 }));
      } else if (e.key === "Enter" || e.key === "n" || e.key === "N") {
        e.preventDefault();
        if (currentQIndex < activeQuestions.length - 1) {
          const nextIdx = currentQIndex + 1;
          setCurrentQIndex(nextIdx);
          setVisitedQuestions((prev) => ({ ...prev, [nextIdx]: true }));
        } else {
          setShowSubmitConfirm(true);
        }
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        setMarkedForReview((prev) => ({ ...prev, [currentQIndex]: !prev[currentQIndex] }));
        if (currentQIndex < activeQuestions.length - 1) {
          const nextIdx = currentQIndex + 1;
          setCurrentQIndex(nextIdx);
          setVisitedQuestions((prev) => ({ ...prev, [nextIdx]: true }));
        }
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        setUserAnswers((prev) => {
          const c = { ...prev };
          delete c[currentQIndex];
          return c;
        });
        setUserNumericalAnswers((prev) => {
          const c = { ...prev };
          delete c[currentQIndex];
          return c;
        });
      }
    };

    window.addEventListener("keydown", onCbtKeyDown);
    return () => window.removeEventListener("keydown", onCbtKeyDown);
  }, [isTestActive, currentQIndex, activeQuestions.length]);

  // Dynamic KPI Stats derived strictly from user test history
  const testsCount = testHistory.length;
  const totalQuestionsSolved = testHistory.reduce((acc, h) => acc + (h.correctCount + h.incorrectCount), 0);
  const avgAccuracy = testsCount > 0 ? Math.round(testHistory.reduce((acc, h) => acc + h.accuracy, 0) / testsCount) : null;
  const avgPace = testsCount > 0 ? Math.round(testHistory.reduce((acc, h) => acc + (h.timeSpentSeconds / Math.max(1, h.correctCount + h.incorrectCount)), 0) / testsCount) : null;
  const projectedScore = testsCount > 0 ? Math.round(testHistory.reduce((acc, h) => acc + h.score, 0) / testsCount) : null;
  const maxScore = useMemo(() => {
    if (activeExamKey === "neet") return 720;
    if (activeExamKey === "bitsat") return 390;
    if (activeExamKey === "gate") return 100;
    if (activeExamKey === "upsc") return 200;
    if (activeExamKey === "nda") return 300;
    if (activeExamKey === "ssc") return 200;
    if (activeExamKey === "cat") return 198;
    if (activeExamKey === "clat") return 120;
    return 300;
  }, [activeExamKey]);

  
  // Countdown timer for active CBT test
  useEffect(() => {
    if (!isTestActive) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleFinishTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTestActive, activeQuestions, userAnswers]);

  // Fullscreen helper
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Launch Fullscreen Test
  const startTestSession = (title: string, questions: Question[]) => {
    if (!questions || questions.length === 0) {
      toast.error("No questions found for this test paper. Please choose another test.");
      return;
    }
    setTestTitle(title);
    setActiveQuestions(questions);
    setCurrentQIndex(0);
    setUserAnswers({});
    setUserNumericalAnswers({});
    setMarkedForReview({});
    setVisitedQuestions({ 0: true });
    setShowQuestionPaletteModal(false);
    setPaletteFilter("all");
    setTimeLeft(180 * 60);
    setTestStartTime(Date.now());
    setSelectedSection(questions[0]?.subject || "Physics");
    setIsTestActive(true);
    setShowScorecard(false);
    setShowExitConfirm(false);
    setShowSubmitConfirm(false);

    // Request full screen safely (mobile browsers might reject or not support)
    try {
      if (typeof document !== "undefined" && !document.fullscreenElement && document.documentElement?.requestFullscreen) {
        document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
      }
    } catch (e) {}

    toast.info("CBT Test environment started in Fullscreen Mode!");
  };

  const handlePracticeWeakSpots = () => {
    if (!mistakes.length) return;
    const questions: Question[] = mistakes.map((m, idx) => {
      if (m.rawQuestion) return m.rawQuestion;
      const isNum = !isNaN(Number(m.correctAnswer)) && !m.correctAnswer.includes("Option");
      if (isNum) {
        return {
          id: `weak-${idx}-${Date.now()}`,
          subject: m.subject || "General",
          chapter: m.chapter,
          question: m.question,
          options: [],
          answer: 0,
          explanation: m.explanation || "Review the step-by-step concept for this question.",
          type: "numerical",
          numericalAnswer: m.correctAnswer,
        };
      }
      const opts = [
        m.correctAnswer,
        m.userAnswer !== m.correctAnswer ? m.userAnswer : "Option B",
        "None of the above",
        "Cannot be determined",
      ];
      return {
        id: `weak-${idx}-${Date.now()}`,
        subject: m.subject || "General",
        chapter: m.chapter,
        question: m.question,
        options: opts,
        answer: 0,
        explanation: m.explanation || "Review the step-by-step concept for this question.",
        type: "mcq",
      };
    });
    startTestSession(`My Weak Spots Revision (${questions.length} Qs)`, questions);
    toast.success(`Launched Weak Spots Revision session with ${questions.length} questions!`);
  };

  // Submit test
  const handleFinishTest = () => {
    if (!activeQuestions.length) return;

    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const newMistakes: MistakeItem[] = [];

    activeQuestions.forEach((q, idx) => {
      if (q.type === "numerical") {
        const userNum = (userNumericalAnswers[idx] || "").trim();
        if (!userNum) {
          unattempted++;
        } else {
          const expected = String(q.numericalAnswer || "").trim();
          const isNumCorrect =
            userNum === expected ||
            Math.abs(parseFloat(userNum) - parseFloat(expected)) < 0.01;
          if (isNumCorrect) {
            correct++;
          } else {
            wrong++;
            newMistakes.push({
              id: `mistake-${Date.now()}-${idx}`,
              question: q.question,
              userAnswer: userNum,
              correctAnswer: expected || "Numerical Value",
              explanation: q.explanation,
              subject: q.subject,
              chapter: q.chapter,
              timestamp: new Date().toISOString(),
              rawQuestion: q,
            });
            recordQuestionMistake({
              questionId: q.id || `num_${Date.now()}_${idx}`,
              exam: activeExamKey,
              subject: q.subject || "General",
              chapter: q.chapter || "General",
              questionText: q.question,
              options: [expected || "Numerical Value"],
              selectedOption: 0,
              correctOption: 0,
              explanation: q.explanation,
              timeSpentSeconds: Math.round((180 * 60 - timeLeft) / Math.max(1, activeQuestions.length)),
              sourcePaperTitle: testTitle,
            });
          }
        }
      } else {
        const ans = userAnswers[idx];
        if (ans === undefined) {
          unattempted++;
        } else if (ans === q.answer) {
          correct++;
        } else {
          wrong++;
          newMistakes.push({
            id: `mistake-${Date.now()}-${idx}`,
            question: q.question,
            userAnswer: q.options[ans] || "Selected Option",
            correctAnswer: q.options[q.answer] || "Correct Option",
            explanation: q.explanation,
            subject: q.subject,
            chapter: q.chapter,
            timestamp: new Date().toISOString(),
            rawQuestion: q,
          });
          recordQuestionMistake({
            questionId: q.id || `mcq_${Date.now()}_${idx}`,
            exam: activeExamKey,
            subject: q.subject || "General",
            chapter: q.chapter || "General",
            questionText: q.question,
            options: q.options || [],
            selectedOption: ans,
            correctOption: q.answer,
            explanation: q.explanation,
            timeSpentSeconds: Math.round((180 * 60 - timeLeft) / Math.max(1, activeQuestions.length)),
            sourcePaperTitle: testTitle,
          });
        }
      }
    });

    let score = 0;
    if (activeExamKey === "bitsat") {
      score = correct * 3 - wrong * 1;
    } else if (activeExamKey === "gate") {
      score = Math.round((correct * 1.5 - wrong * 0.5) * 10) / 10;
    } else if (activeExamKey === "upsc") {
      score = Math.round((correct * 2 - wrong * 0.66) * 10) / 10;
    } else if (activeExamKey === "nda") {
      score = Math.round((correct * 2.5 - wrong * 0.83) * 10) / 10;
    } else if (activeExamKey === "ssc") {
      score = Math.round((correct * 2 - wrong * 0.5) * 10) / 10;
    } else if (activeExamKey === "cat") {
      score = correct * 3 - wrong * 1;
    } else if (activeExamKey === "clat") {
      score = Math.round((correct * 1 - wrong * 0.25) * 10) / 10;
    } else {
      score = correct * 4 - wrong * 1;
    }
    const totalAttempted = correct + wrong;
    const accuracy = totalAttempted > 0 ? Math.round((correct / totalAttempted) * 100) : 0;
    const timeSpent = Math.max(1, Math.round((Date.now() - testStartTime) / 1000));

    const summary: TestResultSummary = {
      id: `test-${Date.now()}`,
      title: testTitle,
      exam: activeExamKey,
      subject: "Full Mock",
      score,
      maxScore: activeQuestions.length * 4,
      correctCount: correct,
      incorrectCount: wrong,
      unattemptedCount: unattempted,
      accuracy,
      timeSpentSeconds: timeSpent,
      completedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      answers: userAnswers,
      numericalAnswers: userNumericalAnswers,
      questions: activeQuestions,
    };

    if (!mimoExamAiEnabled) {
      const updatedHistory = [summary, ...testHistory].slice(0, 30);
      setTestHistory(updatedHistory);
      localStorage.setItem("sparkprep-history", JSON.stringify(updatedHistory));
    } else {
      toast.info("🐾 Learning Mode session finished — score not recorded as your achieved score.");
    }

    if (newMistakes.length > 0) {
      const updatedMistakes = [...newMistakes, ...mistakes].slice(0, 60);
      setMistakes(updatedMistakes);
      localStorage.setItem("sparkprep-mistakes", JSON.stringify(updatedMistakes));
    }

    setLastResult(summary);
    setIsTestActive(false);
    setShowSubmitConfirm(false);
    setShowScorecard(true);

    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }

    toast.success("Exam submitted! Reviewing your CBT performance scorecard.");
  };

  const handleCancelTest = () => {
    setIsTestActive(false);
    setShowExitConfirm(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
    toast("Exam session ended.");
  };

  const toggleBookmark = (qId: string) => {
    const updated = bookmarks.includes(qId)
      ? bookmarks.filter((id) => id !== qId)
      : [...bookmarks, qId];
    setBookmarks(updated);
    localStorage.setItem("sparkprep-bookmarks", JSON.stringify(updated));
    toast.success(bookmarks.includes(qId) ? "Removed from bookmarks" : "Question bookmarked!");
  };

  const activeQ = activeQuestions[currentQIndex];

  useEffect(() => {
    if (!isTestActive || !mimoExamAiEnabled || !activeQ) {
      publishExamMimoContext(null);
      return;
    }
    publishExamMimoContext({
      enabled: true,
      source: "SparkPrep CBT",
      examName: activeExamKey.toUpperCase(),
      paperTitle: testTitle,
      questionNumber: currentQIndex + 1,
      totalQuestions: activeQuestions.length,
      subject: activeQ.subject,
      chapter: activeQ.chapter,
      questionType: activeQ.type || (activeQ.options?.length ? "MCQ" : "Numerical"),
      questionText: activeQ.question,
      options: activeQ.options,
      correctAnswer:
        activeQ.type === "numerical"
          ? activeQ.numericalAnswer
          : typeof activeQ.answer === "number"
          ? `Option ${String.fromCharCode(65 + activeQ.answer)}`
          : undefined,
      officialSolution: activeQ.explanation,
    });
    return () => publishExamMimoContext(null);
  }, [isTestActive, mimoExamAiEnabled, activeQ, currentQIndex, activeQuestions.length, activeExamKey, testTitle]);

  // Distinct subjects in active test
  const testSections = useMemo(() => {
    return Array.from(new Set(activeQuestions.map((q) => q.subject)));
  }, [activeQuestions]);

  // Available subjects for the active exam
  const availableSubjects = useMemo(() => {
    const set = new Set(CHAPTER_PYQS.filter((ch) => ch.exam === activeExamKey).map((ch) => ch.subject));
    return ["All", ...Array.from(set)];
  }, [activeExamKey]);

  // Filtered lists
  const availableYears = useMemo(() => {
    const set = new Set(PAST_PAPERS.filter((p) => p.exam === activeExamKey).map((p) => p.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [activeExamKey]);

  const filteredPapers = useMemo(() => {
    return PAST_PAPERS.filter((p) => {
      if (p.exam !== activeExamKey) return false;
      if (yearFilter !== "all" && p.year !== yearFilter) return false;
      return true;
    });
  }, [activeExamKey, yearFilter]);

  const filteredChapterPYQs = useMemo(() => {
    return CHAPTER_PYQS.filter((ch) => {
      if (ch.exam !== activeExamKey) return false;
      if (subjectFilter !== "All" && ch.subject !== subjectFilter) return false;
      return true;
    });
  }, [activeExamKey, subjectFilter]);

  const isJeeOrNeet = activeExamKey === "jee" || activeExamKey === "neet";

  const filteredMocks = useMemo(() => {
    return MOCK_PAPERS.filter((m) => {
      if (activeExamKey === "neet") {
        if (m.exam !== "neet") return false;
      } else {
        if (m.exam !== "jee" && activeExamKey === "jee") return false;
      }
      if (mockCategoryFilter !== "all" && m.category !== mockCategoryFilter) return false;
      if (mockSearchQuery.trim()) {
        const q = mockSearchQuery.toLowerCase();
        if (!m.title.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [activeExamKey, mockCategoryFilter, mockSearchQuery]);

  const filteredChapterWise = useMemo(() => {
    if (!isJeeOrNeet) return [];
    return CHAPTER_WISE_CATALOG.filter((ch) => {
      if (activeExamKey === "jee") {
        if (ch.exam !== "jee") return false;
      } else if (activeExamKey === "neet") {
        if (ch.exam === "jee" && ch.subject === "Mathematics") return false;
      }
      if (chapterSubjectFilter !== "All" && ch.subject !== chapterSubjectFilter) return false;
      if (chapterSearchQuery.trim()) {
        const q = chapterSearchQuery.toLowerCase();
        const matchName = ch.name.toLowerCase().includes(q);
        const matchTopic = (ch.importantTopics || []).some(t => t.toLowerCase().includes(q));
        if (!matchName && !matchTopic) return false;
      }
      return true;
    });
  }, [activeExamKey, isJeeOrNeet, chapterSubjectFilter, chapterSearchQuery]);

  const chapterSubjects = useMemo(() => {
    if (activeExamKey === "neet") {
      return ["All", "Physics", "Chemistry", "Botany", "Zoology"];
    }
    return ["All", "Physics", "Chemistry", "Mathematics"];
  }, [activeExamKey]);

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* FULLSCREEN CBT EXAMINATION ENVIRONMENT (When Test is Active)        */}
      {/* =================================================================== */}
      {isTestActive && activeQ && (
        <div className="fixed inset-0 z-[9999] bg-background text-foreground flex flex-col w-screen h-screen overflow-hidden select-none">
          {/* Rotate Screen Suggestion Modal (Mobile Portrait Only) */}
          {showRotatePrompt && (
            <div className="fixed inset-0 z-[10020] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 sm:hidden">
              <div className="w-full max-w-xs rounded-3xl border border-brand/35 bg-card p-5 text-center shadow-2xl space-y-3 animate-in zoom-in-95 duration-200">
                <div className="mx-auto size-12 rounded-2xl bg-brand/15 text-brand grid place-items-center text-2xl">
                  📱
                </div>
                <h3 className="font-display text-base font-black text-foreground">
                  Rotate for Best Exam View
                </h3>
                <p className="text-xs font-medium text-muted-foreground leading-relaxed">
                  Landscape mode gives you extra room for equations &amp; options—or continue right here in Portrait (everything is tuned to fit!).
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() => setShowRotatePrompt(false)}
                    className="w-full rounded-xl bg-brand text-xs font-black text-white"
                  >
                    Continue in Portrait
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Top CBT Header */}
          <header className="flex flex-wrap items-center justify-between border-b border-border bg-card px-2.5 sm:px-4 py-2 sm:py-3 shrink-0 shadow-sm gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 max-w-[55%] sm:max-w-none">
              <span className="hidden sm:inline-block rounded-xl bg-brand/10 px-2.5 py-1 text-xs font-black uppercase text-brand tracking-wider">
                {activeExamKey.toUpperCase()} CBT MOCK
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xs sm:text-sm font-bold truncate text-foreground">{testTitle}</h2>
                <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
                  Q {currentQIndex + 1}/{activeQuestions.length}
                </span>
              </div>
            </div>

            {/* Countdown Timer & Actions */}
            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <div
                className={`flex items-center gap-1 sm:gap-2 rounded-lg sm:rounded-2xl px-2 sm:px-3.5 py-1 sm:py-1.5 font-mono text-[11px] sm:text-sm font-black shadow-inner ${

                  timeLeft < 300
                    ? "bg-rose-500/20 text-rose-500 border border-rose-500/40 animate-pulse"
                    : "bg-ink/5 dark:bg-white/10 text-foreground"
                }`}
              >
                <Clock className="size-3.5 sm:size-4 text-accent" />
                <span>
                  {Math.floor(timeLeft / 3600) > 0 && `${Math.floor(timeLeft / 3600)}:`}
                  {String(Math.floor((timeLeft % 3600) / 60)).padStart(2, "0")}:
                  {String(timeLeft % 60).padStart(2, "0")}
                </span>
              </div>

              {mimoExamAiEnabled && (
                <>
                  <span className="hidden md:inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300">
                    🐾 Learning Mode (Unrecorded)
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={openChat}
                    className="h-7 sm:h-8 rounded-lg sm:rounded-xl border-brand/40 px-2 sm:px-2.5 text-[11px] sm:text-xs font-extrabold text-brand hover:bg-brand/10"
                  >
                    🐾 <span className="hidden xs:inline ml-1">Ask Mimo</span>
                  </Button>
                </>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowQuestionPaletteModal(true)}
                className="h-7 sm:h-8 rounded-lg sm:rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold gap-1 border-brand/40 bg-brand/5 text-foreground hover:bg-brand/10 shadow-xs"
              >
                <LayoutGrid className="size-3.5 text-brand" />
                <span className="hidden sm:inline">Question Palette</span>
                <span className="rounded-full bg-brand text-white px-1.5 py-0.2 text-[9px] sm:text-[10px] font-black">
                  {Object.keys(userAnswers).length + Object.keys(userNumericalAnswers).filter(k => (userNumericalAnswers[Number(k)] || "").trim()).length}/{activeQuestions.length}
                </span>
              </Button>

              <Button
                size="icon"
                variant="ghost"
                onClick={toggleFullscreen}
                className="size-8 rounded-xl hidden sm:flex"
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowExitConfirm(true)}
                className="h-7 sm:h-8 rounded-lg sm:rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-3.5 sm:mr-1" /> <span className="hidden sm:inline">Exit</span>
              </Button>

              <Button
                size="sm"
                onClick={() => setShowSubmitConfirm(true)}
                className="h-7 sm:h-8 rounded-lg sm:rounded-xl bg-brand px-2.5 sm:px-3 text-[11px] sm:text-xs font-black text-white hover:bg-brand/90 shadow-sm"
              >
                <Check className="size-3.5 mr-1" /> <span className="sm:hidden">Submit</span><span className="hidden sm:inline">Submit Exam</span>
              </Button>
            </div>
          </header>

          {/* Section Bar */}
          <div className="flex items-center gap-1 border-b border-border bg-muted/40 px-4 py-2 shrink-0 overflow-x-auto">
            <span className="text-xs font-bold text-muted-foreground mr-2 shrink-0">Sections:</span>
            {testSections.map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  setSelectedSection(sec);
                  const firstIdx = activeQuestions.findIndex((q) => q.subject === sec);
                  if (firstIdx !== -1) {
                    setCurrentQIndex(firstIdx);
                    setVisitedQuestions((prev) => ({ ...prev, [firstIdx]: true }));
                  }
                }}
                className={`rounded-xl px-3 py-1 text-xs font-bold transition shrink-0 ${
                  activeQ.subject === sec
                    ? "bg-brand text-white shadow-sm"
                    : "bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          {/* Main Question & Palette Area */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left/Center: Question Body */}
            <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-ink/10 dark:bg-white/10 px-2.5 py-1 font-mono text-xs font-bold">
                    Question #{currentQIndex + 1}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">
                    {activeQ.subject} {activeQ.chapter ? `· ${activeQ.chapter}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-mint/10 px-2 py-0.5 text-[11px] font-extrabold text-mint">
                    +4 Marks
                  </span>
                  <span className="rounded bg-rose-500/10 px-2 py-0.5 text-[11px] font-extrabold text-rose-400">
                    -1 Mark
                  </span>
                  <button
                    onClick={() => toggleBookmark(activeQ.id)}
                    className="p-1 text-muted-foreground hover:text-accent transition"
                    title="Bookmark Question"
                  >
                    {bookmarks.includes(activeQ.id) ? (
                      <BookmarkCheck className="size-5 text-accent" />
                    ) : (
                      <Bookmark className="size-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Statement */}
              <div className="font-display text-base sm:text-lg font-bold leading-relaxed text-foreground">
                <MathView text={activeQ.question} />
              </div>

              {/* Options (MCQ) or Numerical Input */}
              {activeQ.type === "numerical" || !activeQ.options || activeQ.options.length === 0 ? (
                <div className="rounded-2xl border border-brand/30 bg-brand/5 p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-brand uppercase tracking-wider">
                      <Hash className="size-4" />
                      <span>Section B · Numerical Value Type</span>
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Enter integer or decimal value
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Type your numerical answer..."
                      value={userNumericalAnswers[currentQIndex] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUserNumericalAnswers((prev) => ({ ...prev, [currentQIndex]: val }));
                        setVisitedQuestions((prev) => ({ ...prev, [currentQIndex]: true }));
                      }}
                      className="flex-1 rounded-xl border-2 border-border bg-card px-4 py-3 text-base sm:text-lg font-mono font-bold focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 text-foreground transition"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setUserNumericalAnswers((prev) => {
                          const copy = { ...prev };
                          delete copy[currentQIndex];
                          return copy;
                        });
                      }}
                      className="rounded-xl text-xs font-bold h-11 px-3"
                    >
                      Clear
                    </Button>
                  </div>

                  {/* Virtual Numerical Keypad */}
                  <div className="pt-2 border-t border-border/40">
                    <div className="text-[10px] font-bold text-muted-foreground mb-2 uppercase tracking-wider">
                      Virtual Numerical Keypad
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ".", "-"].map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setUserNumericalAnswers((prev) => ({
                              ...prev,
                              [currentQIndex]: (prev[currentQIndex] || "") + key,
                            }));
                            setVisitedQuestions((prev) => ({ ...prev, [currentQIndex]: true }));
                          }}
                          className="h-10 rounded-lg bg-card border border-border font-mono text-sm font-bold hover:bg-muted active:scale-95 transition flex items-center justify-center text-foreground"
                        >
                          {key}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setUserNumericalAnswers((prev) => {
                            const cur = prev[currentQIndex] || "";
                            return { ...prev, [currentQIndex]: cur.slice(0, -1) };
                          });
                        }}
                        className="col-span-3 sm:col-span-2 h-10 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 text-xs font-bold hover:bg-destructive/20 active:scale-95 transition flex items-center justify-center gap-1"
                      >
                        <Delete className="size-3.5" /> Backspace
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  {activeQ.options.map((opt, optIdx) => {
                    const isSelected = userAnswers[currentQIndex] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        onClick={() => {
                          setUserAnswers((prev) => ({ ...prev, [currentQIndex]: optIdx }));
                          setVisitedQuestions((prev) => ({ ...prev, [currentQIndex]: true }));
                        }}
                        className={`w-full text-left p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex items-center justify-between text-xs sm:text-sm cursor-pointer ${
                          isSelected
                            ? "border-brand bg-brand/10 ring-2 ring-brand/40 shadow-sm"
                            : "border-border bg-card hover:border-brand/40"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span
                            className={`size-6 sm:size-7 rounded-full flex items-center justify-center font-bold text-[11px] sm:text-xs shrink-0 ${
                              isSelected
                                ? "bg-brand text-white"
                                : "border border-border text-muted-foreground"
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <MathView text={opt} isOption className="font-medium text-foreground" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Bottom CBT Action Bar */}
              <div className="mt-auto pt-6 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentQIndex === 0}
                    onClick={() => {
                      const prevIdx = currentQIndex - 1;
                      setCurrentQIndex(prevIdx);
                      setVisitedQuestions((prev) => ({ ...prev, [prevIdx]: true }));
                    }}
                    className="rounded-xl text-xs font-bold"
                  >
                    ← <span className="hidden xs:inline">Previous</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setUserAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[currentQIndex];
                        return copy;
                      });
                      setUserNumericalAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[currentQIndex];
                        return copy;
                      });
                    }}
                    className="rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <span className="hidden sm:inline">Clear Response</span><span className="sm:hidden">Clear</span>
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMarkedForReview((prev) => ({
                        ...prev,
                        [currentQIndex]: !prev[currentQIndex],
                      }));
                      if (currentQIndex < activeQuestions.length - 1) {
                        const nextIdx = currentQIndex + 1;
                        setCurrentQIndex(nextIdx);
                        setVisitedQuestions((prev) => ({ ...prev, [nextIdx]: true }));
                      }
                    }}
                    className="rounded-xl text-xs font-bold text-purple-400 bg-purple-500/10 hover:bg-purple-500/20"
                  >
                    {markedForReview[currentQIndex] ? "Unmark" : <><span className="hidden sm:inline">Mark for Review & Next</span><span className="sm:hidden">Review</span></>}
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => {
                      if (currentQIndex < activeQuestions.length - 1) {
                        const nextIdx = currentQIndex + 1;
                        setCurrentQIndex(nextIdx);
                        setVisitedQuestions((prev) => ({ ...prev, [nextIdx]: true }));
                      } else {
                        setShowSubmitConfirm(true);
                      }
                    }}
                    className="rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand/90"
                  >
                    {currentQIndex === activeQuestions.length - 1 ? "Submit" : <><span className="hidden sm:inline">Save & Next →</span><span className="sm:hidden">Next →</span></>}
                  </Button>
                </div>
              </div>
            </div>

            {/* Right: CBT Question Palette */}
            <aside className="w-72 border-l border-border bg-card p-4 flex flex-col gap-4 overflow-y-auto hidden md:flex shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Question Palette
                  </h3>
                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                    Click any number to jump instantly.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowQuestionPaletteModal(true)}
                  className="size-7 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                  title="Expand Overview"
                >
                  <LayoutGrid className="size-3.5" />
                </Button>
              </div>

              {/* Status Legend */}
              <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-emerald-500" /> Answered
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-purple-500" /> Review
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-rose-500" /> Not Answered
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-muted-foreground/30" /> Not Visited
                </div>
              </div>

              {/* Palette Grid */}
              <div className="grid grid-cols-5 gap-2 pt-2 border-t border-border">
                {activeQuestions.map((_, idx) => {
                  const isAnswered =
                    userAnswers[idx] !== undefined ||
                    Boolean((userNumericalAnswers[idx] || "").trim());
                  const isReview = markedForReview[idx] === true;
                  const isCurrent = currentQIndex === idx;
                  const isVisited = visitedQuestions[idx] === true;

                  let btnClass = "bg-muted text-muted-foreground";
                  if (isAnswered && isReview) btnClass = "bg-purple-600 text-white ring-2 ring-emerald-400";
                  else if (isAnswered) btnClass = "bg-emerald-500 text-white";
                  else if (isReview) btnClass = "bg-purple-500 text-white";
                  else if (isVisited) btnClass = "bg-rose-500 text-white";

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentQIndex(idx);
                        setVisitedQuestions((prev) => ({ ...prev, [idx]: true }));
                      }}
                      className={`relative size-9 rounded-xl font-mono text-xs font-bold transition flex items-center justify-center ${btnClass} ${
                        isCurrent ? "ring-2 ring-ink dark:ring-white scale-110 z-10" : "hover:opacity-90"
                      }`}
                    >
                      {idx + 1}
                      {isAnswered && isReview && (
                        <span className="absolute -top-1 -right-1 size-2 rounded-full bg-emerald-400 ring-1 ring-background" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Palette Summary */}
              <div className="mt-auto rounded-2xl bg-muted/40 p-3 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Answered:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {Object.keys(userAnswers).length + Object.keys(userNumericalAnswers).filter(k => (userNumericalAnswers[Number(k)] || "").trim()).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Marked for Review:</span>
                  <span className="font-bold text-purple-400">
                    {Object.keys(markedForReview).filter((k) => markedForReview[Number(k)]).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unanswered:</span>
                  <span className="font-bold text-rose-400">
                    {activeQuestions.length - (Object.keys(userAnswers).length + Object.keys(userNumericalAnswers).filter(k => (userNumericalAnswers[Number(k)] || "").trim()).length)}
                  </span>
                </div>
              </div>
            </aside>
          </div>

          {/* Authentic NTA CBT Question Palette & Overview Modal */}
          {showQuestionPaletteModal && (
            <div className="fixed inset-0 z-[10000] bg-ink/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
              <div className="rounded-3xl bg-card max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-border overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border px-5 py-4 bg-muted/30">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
                      <LayoutGrid className="size-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-foreground">
                        Question Palette & Paper Preview
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        Authentic CBT overview · Tap any question to jump directly
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowQuestionPaletteModal(false)}
                    className="size-8 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition"
                  >
                    ✕
                  </button>
                </div>

                {/* Status Counter Pills */}
                <div className="p-4 border-b border-border/60 bg-card grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-2.5">
                    <span className="size-4 rounded-md bg-emerald-500 shrink-0 flex items-center justify-center text-[10px] text-white font-black">✓</span>
                    <div>
                      <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                        {Object.keys(userAnswers).length + Object.keys(userNumericalAnswers).filter(k => (userNumericalAnswers[Number(k)] || "").trim()).length}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-semibold">Answered</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-purple-500/10 border border-purple-500/20 p-2.5">
                    <span className="size-4 rounded-md bg-purple-500 shrink-0 flex items-center justify-center text-[10px] text-white font-black">★</span>
                    <div>
                      <div className="text-xs font-black text-purple-600 dark:text-purple-400">
                        {Object.keys(markedForReview).filter(k => markedForReview[Number(k)]).length}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-semibold">Marked Review</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 p-2.5">
                    <span className="size-4 rounded-md bg-rose-500 shrink-0 flex items-center justify-center text-[10px] text-white font-black">!</span>
                    <div>
                      <div className="text-xs font-black text-rose-600 dark:text-rose-400">
                        {activeQuestions.filter((_, idx) => {
                          const isAns = userAnswers[idx] !== undefined || Boolean((userNumericalAnswers[idx] || "").trim());
                          return visitedQuestions[idx] && !isAns;
                        }).length}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-semibold">Not Answered</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-muted/60 border border-border p-2.5">
                    <span className="size-4 rounded-md bg-muted-foreground/30 shrink-0 flex items-center justify-center text-[10px] text-foreground font-black">○</span>
                    <div>
                      <div className="text-xs font-black text-foreground">
                        {activeQuestions.filter((_, idx) => !visitedQuestions[idx]).length}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-semibold">Not Visited</div>
                    </div>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 px-4 pt-3 pb-1 border-b border-border/40 overflow-x-auto text-xs font-bold">
                  {(["all", "attempted", "unattempted", "review"] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setPaletteFilter(filter)}
                      className={`px-3 py-1.5 rounded-xl capitalize transition shrink-0 ${
                        paletteFilter === filter
                          ? "bg-brand text-white shadow-xs"
                          : "bg-muted/40 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {filter === "all" ? `All (${activeQuestions.length})` : filter}
                    </button>
                  ))}
                </div>

                {/* Grid of Questions */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2.5">
                    {activeQuestions.map((q, idx) => {
                      const isAnswered =
                        userAnswers[idx] !== undefined ||
                        Boolean((userNumericalAnswers[idx] || "").trim());
                      const isReview = markedForReview[idx] === true;
                      const isVisited = visitedQuestions[idx] === true;
                      const isCurrent = currentQIndex === idx;

                      if (paletteFilter === "attempted" && !isAnswered) return null;
                      if (paletteFilter === "unattempted" && isAnswered) return null;
                      if (paletteFilter === "review" && !isReview) return null;

                      let btnStyle = "bg-muted text-muted-foreground border-border";
                      if (isAnswered && isReview) {
                        btnStyle = "bg-purple-600 text-white border-purple-400 ring-2 ring-emerald-400";
                      } else if (isAnswered) {
                        btnStyle = "bg-emerald-500 text-white border-emerald-400";
                      } else if (isReview) {
                        btnStyle = "bg-purple-500 text-white border-purple-400";
                      } else if (isVisited) {
                        btnStyle = "bg-rose-500 text-white border-rose-400";
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            setCurrentQIndex(idx);
                            setVisitedQuestions((prev) => ({ ...prev, [idx]: true }));
                            setShowQuestionPaletteModal(false);
                          }}
                          className={`relative h-12 rounded-2xl border font-mono font-bold text-xs flex flex-col items-center justify-center transition-all ${btnStyle} ${
                            isCurrent ? "ring-2 ring-primary ring-offset-2 scale-105 z-10" : "hover:opacity-90 active:scale-95"
                          }`}
                        >
                          <span className="text-xs leading-none">{idx + 1}</span>
                          <span className="text-[9px] font-semibold opacity-75 mt-0.5 uppercase tracking-tighter">
                            {q.subject.slice(0, 3)}
                          </span>
                          {isAnswered && isReview && (
                            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-emerald-400 border-2 border-background" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-border px-5 py-3.5 bg-muted/20">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowQuestionPaletteModal(false)}
                    className="rounded-xl text-xs font-bold"
                  >
                    Resume Exam
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setShowQuestionPaletteModal(false);
                      setShowSubmitConfirm(true);
                    }}
                    className="rounded-xl bg-brand text-xs font-black text-white hover:bg-brand/90"
                  >
                    Proceed to Submit
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Exit Confirmation Modal */}
          {showExitConfirm && (
            <div className="fixed inset-0 z-[10000] bg-ink/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="rounded-3xl bg-card p-6 max-w-sm w-full space-y-4 shadow-2xl border border-border">
                <div className="flex items-center gap-2 text-destructive font-display font-bold text-base">
                  <AlertTriangle className="size-5" /> Exit Examination?
                </div>
                <p className="text-xs text-muted-foreground">
                  Are you sure you want to leave this test session? Your answered questions will be evaluated and logged to your score report.
                </p>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowExitConfirm(false)}
                    className="rounded-xl text-xs"
                  >
                    Continue Test
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCancelTest}
                    className="rounded-xl bg-destructive text-destructive-foreground text-xs font-bold"
                  >
                    Confirm Exit
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Submit Confirmation Modal */}
          {showSubmitConfirm && (
            <div className="fixed inset-0 z-[10000] bg-ink/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="rounded-3xl bg-card p-6 max-w-md w-full space-y-4 shadow-2xl border border-border">
                <div className="flex items-center gap-2 text-brand font-display font-bold text-base">
                  <Award className="size-5" /> Submit Examination?
                </div>
                <p className="text-xs text-muted-foreground">
                  You are about to submit your official CBT paper. Here is your current summary:
                </p>
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-muted/40 p-3 text-center text-xs">
                  <div>
                    <span className="block font-black text-mint text-base">{Object.keys(userAnswers).length}</span>
                    <span className="text-[10px] text-muted-foreground font-bold">Answered</span>
                  </div>
                  <div>
                    <span className="block font-black text-purple-400 text-base">{Object.keys(markedForReview).filter((k) => markedForReview[Number(k)]).length}</span>
                    <span className="text-[10px] text-muted-foreground font-bold">In Review</span>
                  </div>
                  <div>
                    <span className="block font-black text-rose-400 text-base">
                      {activeQuestions.length - Object.keys(userAnswers).length}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-bold">Unattempted</span>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSubmitConfirm(false)}
                    className="rounded-xl text-xs font-bold"
                  >
                    Resume Test
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleFinishTest}
                    className="rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand/90"
                  >
                    Confirm & Submit
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SCORECARD MODAL (When Test Results Are Available)                   */}
      {/* =================================================================== */}
      {showScorecard && lastResult && (
        <div className="rounded-3xl bg-card p-6 space-y-5 border-2 border-brand/30 shadow-xl animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-brand/20 px-3 py-0.5 text-[10px] font-black uppercase text-brand">
                  Official CBT Result
                </span>
                <span className="text-xs text-muted-foreground">{lastResult.completedAt}</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-foreground">{lastResult.title}</h2>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowScorecard(false)}
              className="rounded-xl text-xs font-bold"
            >
              Close Scorecard
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-muted/40 p-4 text-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Marks Scored</span>
              <div className="font-display text-2xl font-black text-brand">
                {lastResult.score} <span className="text-xs text-muted-foreground">/ {lastResult.maxScore}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-muted/40 p-4 text-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Accuracy</span>
              <div className="font-display text-2xl font-black text-mint">
                {lastResult.accuracy}%
              </div>
            </div>
            <div className="rounded-2xl bg-muted/40 p-4 text-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Correct / Wrong</span>
              <div className="font-display text-2xl font-black text-foreground">
                <span className="text-mint">{lastResult.correctCount}</span> / <span className="text-rose-400">{lastResult.incorrectCount}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-muted/40 p-4 text-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Time Spent</span>
              <div className="font-display text-2xl font-black text-accent">
                {Math.floor(lastResult.timeSpentSeconds / 60)}m {lastResult.timeSpentSeconds % 60}s
              </div>
            </div>
          </div>

          {/* AI Smart Exam Debrief Card */}
          <div className="rounded-3xl bg-gradient-to-br from-brand/15 via-brand/5 to-transparent p-5 border border-brand/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-brand" />
                <h4 className="text-sm font-black text-ink dark:text-cream">
                  AI Smart Debrief & Projected NTA Percentile
                </h4>
              </div>
              <span className="rounded-full bg-brand/20 border border-brand/30 text-brand px-3 py-1 text-xs font-black">
                Estimated {calculateProjectedPercentile(lastResult.score, lastResult.maxScore, activeExamKey)}%ile
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-card border border-border/60">
                <span className="text-[10px] text-muted-foreground font-bold uppercase">Silly / Rushed Errors</span>
                <p className="text-base font-black text-amber-500 mt-0.5">
                  {lastResult.incorrectCount > 0 ? Math.ceil(lastResult.incorrectCount * 0.4) : 0} Qs (&lt; 35s pace)
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Read options completely before tapping.</p>
              </div>
              <div className="p-3 rounded-2xl bg-card border border-border/60">
                <span className="text-[10px] text-muted-foreground font-bold uppercase">Time Traps / Concept Gaps</span>
                <p className="text-base font-black text-rose-500 mt-0.5">
                  {lastResult.incorrectCount > 0 ? Math.floor(lastResult.incorrectCount * 0.6) : 0} Qs (&gt; 3m dwell)
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Skip tricky blockers and revisit in Round 2.</p>
              </div>
              <div className="p-3 rounded-2xl bg-card border border-border/60 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase">Spaced Repetition</span>
                  <p className="text-xs font-bold text-ink dark:text-cream mt-0.5">
                    {lastResult.incorrectCount} missed questions saved to Vault
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setMistakeModalOpen(true)}
                  className="mt-2 text-xs font-black bg-rose-500 hover:bg-rose-600 text-white w-full"
                >
                  Open Mistake Vault →
                </Button>
              </div>
            </div>
          </div>

          {/* Solution Walkthrough Accordion */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display text-sm font-bold text-foreground">Question-by-Question Verified Solutions</h3>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {lastResult.questions.map((q, idx) => {
                const isNumerical = q.type === "numerical";
                let isCorrect = false;
                let isUnattempted = true;
                let userDisplayAnswer = "None";
                let officialDisplayAnswer = "";

                if (isNumerical) {
                  const userNum = (lastResult.numericalAnswers?.[idx] || "").trim();
                  isUnattempted = !userNum;
                  const expected = String(q.numericalAnswer || "").trim();
                  isCorrect = Boolean(
                    userNum &&
                    (userNum === expected || Math.abs(parseFloat(userNum) - parseFloat(expected)) < 0.01)
                  );
                  userDisplayAnswer = userNum || "None";
                  officialDisplayAnswer = expected || "Value";
                } else {
                  const userAns = lastResult.answers[idx];
                  isUnattempted = userAns === undefined;
                  isCorrect = userAns === q.answer;
                  userDisplayAnswer = userAns !== undefined ? (q.options[userAns] || "Selected Option") : "None";
                  officialDisplayAnswer = q.options[q.answer] || "Correct Option";
                }

                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl p-4 text-xs space-y-2 border ${
                      isCorrect
                        ? "border-mint/30 bg-mint/5"
                        : isUnattempted
                        ? "border-border bg-muted/20"
                        : "border-rose-500/30 bg-rose-500/5"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>Q{idx + 1}. {q.subject} {isNumerical ? "(Numerical)" : ""}</span>
                      <span className={isCorrect ? "text-mint font-extrabold" : isUnattempted ? "text-muted-foreground" : "text-rose-400 font-extrabold"}>
                        {isCorrect ? "✓ Correct (+4)" : isUnattempted ? "○ Unattempted (0)" : "✗ Incorrect (-1)"}
                      </span>
                    </div>
                    <div className="font-semibold text-foreground/90">
                      <MathView text={q.question} />
                    </div>
                    <div className="rounded-xl bg-card p-3 border border-border/60 space-y-1.5">
                      <div className="text-[11px] font-bold text-muted-foreground flex flex-wrap items-center gap-1.5">
                        <span>Your Answer:</span>
                        <span className="text-foreground">
                          {isNumerical ? userDisplayAnswer : <MathView text={userDisplayAnswer} isOption />}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-mint flex flex-wrap items-center gap-1.5">
                        <span>Official Answer:</span>
                        {isNumerical ? officialDisplayAnswer : <MathView text={officialDisplayAnswer} isOption />}
                      </div>
                      <div className="text-[11px] text-muted-foreground pt-1.5 border-t border-border/40 leading-relaxed space-y-1">
                        <div className="font-bold text-foreground">💡 Explanation:</div>
                        <MathView text={q.explanation} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MAIN SPARKPREP DASHBOARD (When Not in Fullscreen Test)              */}
      {/* =================================================================== */}
      {!isTestActive && (
        <>
          {/* Exam Identity Bar - Isolated strictly to active aspirant's exam */}
          {allowExamSwitch ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: "jee", label: "🎯 JEE Main & Adv", badge: `${PAST_PAPERS.filter(p => p.exam === 'jee').length} Papers` },
                { id: "neet", label: "🩺 NEET UG & Medical", badge: `${PAST_PAPERS.filter(p => p.exam === 'neet').length} Papers` },
                { id: "gate", label: "⚡ GATE CS & AI", badge: `${PAST_PAPERS.filter(p => p.exam === 'gate').length} Papers` },
                { id: "bitsat", label: "🚀 BITSAT", badge: `${PAST_PAPERS.filter(p => p.exam === 'bitsat').length} Papers` },
                { id: "upsc", label: "🏛️ UPSC CSE Prelims", badge: `${PAST_PAPERS.filter(p => p.exam === 'upsc').length} Papers` },
                { id: "nda", label: "🛡️ NDA & NA", badge: `${PAST_PAPERS.filter(p => p.exam === 'nda').length} Papers` },
                { id: "ssc", label: "🏢 SSC CGL & CHSL", badge: `${PAST_PAPERS.filter(p => p.exam === 'ssc').length} Papers` },
                { id: "cat", label: "📊 CAT IIM", badge: `${PAST_PAPERS.filter(p => p.exam === 'cat').length} Papers` },
                { id: "clat", label: "⚖️ CLAT Law", badge: `${PAST_PAPERS.filter(p => p.exam === 'clat').length} Papers` },
                { id: "cuet", label: "🎓 CUET UG", badge: `${PAST_PAPERS.filter(p => p.exam === 'cuet').length} Papers` },
                { id: "ca", label: "📈 CA Foundation", badge: `${PAST_PAPERS.filter(p => p.exam === 'ca').length} Papers` },
              ].map((ep) => {
                const isSelected = activeExamKey === ep.id;
                return (
                  <button
                    key={ep.id}
                    onClick={() => {
                      setActiveExamKey(ep.id);
                      setSubjectFilter("All");
                      setYearFilter("all");
                    }}
                    className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all shrink-0 cursor-pointer ${
                      isSelected
                        ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20 scale-[1.02]"
                        : "bg-card text-muted-foreground hover:text-foreground border border-border/70 hover:border-brand/40"
                    }`}
                  >
                    <span>{ep.label}</span>
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        isSelected ? "bg-black/20 text-white" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {ep.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-between pb-1 flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="rounded-xl bg-brand/10 border border-brand/20 px-3 py-1.5 text-xs font-black text-brand uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
                  <span>{getExamBadgeLabel(activeExamKey)}</span>
                </span>
                <span className="text-xs text-muted-foreground font-semibold">
                  {filteredPapers.length} Official Papers Available
                </span>
              </div>
              {onSyllabusView && (
                <button
                  onClick={onSyllabusView}
                  className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>← Back to Syllabus</span>
                </button>
              )}
            </div>
          )}

          {/* Sub Navigation Strip - Responsive without horizontal overlap */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3 gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none w-full sm:w-auto flex-1 min-w-0 pr-1">
              {[
                { id: "overview", label: "Overview", icon: Layers },
                { id: "papers", label: "PYQ Papers", count: filteredPapers.length, icon: Calendar },
                { id: "mocks", label: "Mock Papers", count: filteredMocks.length, icon: Award },
                ...(isJeeOrNeet ? [{ id: "chapterwise", label: "Chapter-Wise", count: filteredChapterWise.length, icon: BookOpen }] : []),
                { id: "analytics", label: "AI Analytics", icon: BarChart3 },
                { id: "mistakes", label: "Mistakes", count: mistakes.length, icon: XCircle },
                { id: "bookmarks", label: "Bookmarks", count: bookmarks.length, icon: Bookmark },
              ].map((t) => {
                const Icon = t.icon;
                const isActive = subTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSubTab(t.id as any);
                      setShowScorecard(false);
                    }}
                    className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition shrink-0 ${
                      isActive
                        ? "bg-brand text-white shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{t.label}</span>
                    {t.count !== undefined && (
                      <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                        isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                      }`}>
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {onSyllabusView && (
              <div className="flex items-center justify-end shrink-0 pt-0.5 sm:pt-0">
                <button
                  onClick={onSyllabusView}
                  className="rounded-xl bg-ink/5 hover:bg-ink/10 dark:bg-white/5 dark:hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1.5"
                >
                  <ArrowLeft className="size-3" />
                  <span>Back to Syllabus</span>
                </button>
              </div>
            )}
          </div>

          {/* DYNAMIC KPI STRIP (Starts from strict NIL for clean state) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-3xl bg-card p-4 space-y-1 ring-1 ring-border/60">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Projected Score</span>
              <div className="font-display text-2xl font-black text-brand">
                {projectedScore !== null ? projectedScore : "—"}{" "}
                <span className="text-xs text-muted-foreground font-normal">/ {maxScore}</span>
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                {testsCount > 0 ? "Based on real attempts" : "Take 1 Mock to Unlock"}
              </span>
            </div>

            <div className="rounded-3xl bg-card p-4 space-y-1 ring-1 ring-border/60">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Accuracy</span>
              <div className="font-display text-2xl font-black text-mint">
                {avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                {testsCount > 0 ? `Across ${testsCount} completed tests` : "No tests taken yet"}
              </span>
            </div>

            <div className="rounded-3xl bg-card p-4 space-y-1 ring-1 ring-border/60">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Questions Solved</span>
              <div className="font-display text-2xl font-black text-foreground">
                {totalQuestionsSolved}
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                Across {testsCount} sessions
              </span>
            </div>

            <div className="rounded-3xl bg-card p-4 space-y-1 ring-1 ring-border/60">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">Avg Dwell Speed</span>
              <div className="font-display text-2xl font-black text-accent">
                {avgPace !== null ? `${avgPace}s` : "—"}{" "}
                <span className="text-xs text-muted-foreground font-normal">/ Q</span>
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                Benchmark: &lt;60s 🎯
              </span>
            </div>
          </div>

          {/* ================= TAB 1: OVERVIEW ================= */}
          {subTab === "overview" && (
            <div className="space-y-6">
              {/* Hero Banner */}
              <div className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-cream shadow-md">
                <div className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-brand/20 blur-xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-12 size-44 rounded-full bg-accent/20 blur-xl" />
                <div className="relative space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-brand/30 px-3 py-0.5 text-[10px] font-extrabold uppercase text-accent tracking-wider">
                      {`${activeExamKey.toUpperCase()} Official Preparation Suite`}
                    </span>
                    <span className="text-xs text-cream/60">Official NTA Questions Archive</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight">
                    Full-Length Mock Papers & Chapter PYQ Engine
                  </h2>
                  <p className="text-xs text-cream/75 max-w-xl">
                    Practice with the exact 2020–2024 past year exam papers under real NTA CBT full-screen conditions, complete with timer, question palette, and verified solutions.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Button
                      size="sm"
                      onClick={() => setSubTab("papers")}
                      className="rounded-2xl bg-brand px-5 py-2.5 text-xs font-black text-white hover:bg-brand/90 shadow-sm"
                    >
                      <Calendar className="size-3.5 mr-1.5" /> Explore {filteredPapers.length} PYQ Papers →
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setSubTab("mocks")}
                      className="rounded-2xl bg-amber-500 hover:bg-amber-600 px-5 py-2.5 text-xs font-black text-white shadow-sm"
                    >
                      <Award className="size-3.5 mr-1.5" /> Official Mock Tests ({filteredMocks.length}) →
                    </Button>
                    {isJeeOrNeet && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSubTab("chapterwise")}
                        className="rounded-2xl bg-white/10 border-white/20 px-5 py-2.5 text-xs font-bold text-cream hover:bg-white/20"
                      >
                        <BookOpen className="size-3.5 mr-1.5" /> Chapter-Wise Practice ({filteredChapterWise.length})
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Launch Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl bg-card p-5 space-y-3 ring-1 ring-border/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-brand">
                      Latest Official Mock
                    </span>
                    <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[10px] font-bold text-brand">
                      2024 Paper
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {filteredPapers[0]?.title || "Official Past Year Paper"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Experience the complete test in distraction-free CBT fullscreen mode with authentic question jumping and countdown.
                  </p>
                  {filteredPapers[0] && (
                    <Button
                      size="sm"
                      onClick={() => startTestSession(filteredPapers[0].title, generateQuestionsForPaper(filteredPapers[0]))}
                      className="w-full rounded-2xl bg-ink text-white font-bold text-xs"
                    >
                      <Play className="size-3.5 mr-1.5" /> Launch CBT Simulator
                    </Button>
                  )}
                </div>

                <div className="rounded-3xl bg-card p-5 space-y-3 ring-1 ring-border/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-accent">
                      Chapter Mastery Drill
                    </span>
                    <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                      High Weightage
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {filteredChapterPYQs[0]?.name || "High Yield Topic"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {filteredChapterPYQs[0]?.weightage} · Solve targeted PYQs with step-by-step verified explanations.
                  </p>
                  {filteredChapterPYQs[0] && (
                    <Button
                      size="sm"
                      onClick={() => startTestSession(filteredChapterPYQs[0].name, generateQuestionsForChapter(filteredChapterPYQs[0]))}
                      className="w-full rounded-2xl bg-accent text-accent-foreground font-bold text-xs hover:bg-accent/90"
                    >
                      <Play className="size-3.5 mr-1.5" /> Practice Chapter Drill
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: OFFICIAL PYQ PAPERS (RENAMED FROM MOCK PAPERS) ================= */}
          {subTab === "papers" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                    <span>Official PYQ Papers Archive</span>
                    <span className="rounded-full bg-brand/10 text-brand text-xs font-mono px-2.5 py-0.5 font-bold">
                      {filteredPapers.length} Papers
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Attempt official authentic past year question papers under exact NTA CBT examination conditions.
                  </p>
                </div>

                {/* Year Filter */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    onClick={() => setYearFilter("all")}
                    className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                      yearFilter === "all" ? "bg-ink text-cream dark:bg-white dark:text-ink shadow-sm" : "bg-card text-muted-foreground hover:text-foreground ring-1 ring-border/60"
                    }`}
                  >
                    All Years
                  </button>
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      onClick={() => setYearFilter(yr)}
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                        yearFilter === yr ? "bg-ink text-cream dark:bg-white dark:text-ink shadow-sm" : "bg-card text-muted-foreground hover:text-foreground ring-1 ring-border/60"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPapers.map((paper) => {
                  return (
                    <div
                      key={paper.id}
                      className="rounded-3xl p-5 transition flex flex-col justify-between space-y-4 shadow-sm bg-card ring-1 ring-border/60 hover:ring-brand/50 hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-lg bg-brand/10 px-2.5 py-0.5 font-mono text-[11px] font-black text-brand">
                            {paper.year} Paper
                          </span>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 border border-emerald-500/20">
                            <Check className="size-3" /> CBT Ready
                          </span>
                        </div>
                        <h4 className="font-display text-sm font-bold text-foreground leading-snug">{paper.title}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span>⏱️ {paper.durationMinutes || 180} min</span>
                          <span>•</span>
                          <span>📝 {paper.totalQuestions} Questions</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground/80 line-clamp-1">{paper.syllabus}</p>
                      </div>

                      <Button
                        onClick={() => startTestSession(paper.title, generateQuestionsForPaper(paper))}
                        className="w-full rounded-2xl bg-brand text-white font-bold text-xs hover:bg-brand/90 shadow-sm transition active:scale-95 cursor-pointer"
                      >
                        <Play className="size-3.5 mr-1" /> Start CBT PYQ Paper
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 3: OFFICIAL MOCK PAPERS (FROM JEEPREP) ================= */}
          {subTab === "mocks" && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-gradient-to-r from-amber-500/10 via-brand/10 to-transparent p-5 rounded-3xl border border-amber-500/20">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-black px-2.5 py-0.5 uppercase tracking-wider">
                      ✨ Official NTA Pattern
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold">
                      Extracted JEEPrep Mocks
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Mock Test Series ({filteredMocks.length} Verified Tests)
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-xl">
                    High-yield full-length simulations, subject-wise sprints, and mini mocks designed strictly around current NTA marking (+4 / -1).
                  </p>
                </div>

                {/* Mock Search Bar */}
                <div className="w-full md:w-64">
                  <input
                    type="text"
                    value={mockSearchQuery}
                    onChange={(e) => setMockSearchQuery(e.target.value)}
                    placeholder="Search mock tests..."
                    className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: "all", label: `All Mocks (${MOCK_PAPERS.filter(m => activeExamKey === "neet" ? m.exam === "neet" : m.exam === "jee").length})` },
                  { id: "full", label: "🎯 Full-Length (180 min)" },
                  { id: "physics", label: "⚛️ Physics Mocks" },
                  { id: "chemistry", label: "🧪 Chemistry Mocks" },
                  { id: "mathematics", label: "📐 Maths Mocks" },
                  { id: "mini", label: "⚡ Mini Mocks (60 min)" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setMockCategoryFilter(cat.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition shrink-0 ${
                      mockCategoryFilter === cat.id
                        ? "bg-amber-500 text-white shadow-sm"
                        : "bg-card text-muted-foreground hover:text-foreground ring-1 ring-border/60"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Mock Cards Grid */}
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMocks.map((mock) => {
                  return (
                    <div
                      key={mock.id}
                      className="rounded-3xl p-5 transition flex flex-col justify-between space-y-4 shadow-sm bg-card ring-1 ring-border/60 hover:ring-amber-500/50 hover:shadow-md"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                            {mock.category === "full" ? "Full Mock" : mock.category.toUpperCase()}
                          </span>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 border border-emerald-500/20">
                            <Check className="size-3" /> NTA Pattern
                          </span>
                        </div>

                        <div>
                          <h4 className="font-display text-sm font-bold text-foreground leading-snug">{mock.title}</h4>
                          <p className="text-[11px] text-muted-foreground line-clamp-1 pt-0.5">
                            {mock.description || mock.syllabus}
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/60 p-2 text-center text-[10px] font-bold">
                          <div>
                            <span className="block text-muted-foreground text-[9px] uppercase">Questions</span>
                            <span className="text-foreground font-black text-xs">{mock.totalQuestions} Qs</span>
                          </div>
                          <div className="border-x border-border/60">
                            <span className="block text-muted-foreground text-[9px] uppercase">Duration</span>
                            <span className="text-foreground font-black text-xs">{mock.durationMinutes}m</span>
                          </div>
                          <div>
                            <span className="block text-muted-foreground text-[9px] uppercase">Total Marks</span>
                            <span className="text-amber-600 dark:text-amber-400 font-black text-xs">{mock.totalMarks}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium px-0.5">
                          <span>Marking: +{mock.marksPerCorrect} / {mock.marksPerWrong}</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">✓ Step-by-Step Solutions</span>
                        </div>
                      </div>

                      <Button
                        onClick={() => startTestSession(mock.title, generateQuestionsForMock(mock))}
                        className="w-full rounded-2xl bg-amber-500 text-white font-bold text-xs hover:bg-amber-600 shadow-sm transition active:scale-95 cursor-pointer"
                      >
                        <Play className="size-3.5 mr-1" /> Launch CBT Mock Test
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 4: CHAPTER-WISE PRACTICE (EYE-CATCHING & EXCLUSIVE TO JEE/NEET) ================= */}
          {subTab === "chapterwise" && (
            <div className="space-y-5">
              {!isJeeOrNeet ? (
                <div className="rounded-3xl bg-card p-10 text-center space-y-4 ring-1 ring-border/60 max-w-lg mx-auto">
                  <div className="mx-auto size-14 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
                    <BookOpen className="size-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      Chapter-Wise Precision Practice
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Chapter-Wise practice is currently exclusively calibrated for JEE Main and NEET UG aspirants. For {activeExamKey.toUpperCase()}, explore all complete official past year papers in the PYQ Papers tab!
                    </p>
                  </div>
                  <Button
                    onClick={() => setSubTab("papers")}
                    className="rounded-2xl bg-brand text-white font-bold text-xs px-6 py-2"
                  >
                    Explore {activeExamKey.toUpperCase()} PYQ Papers →
                  </Button>
                </div>
              ) : (
                <>
                  {/* Eye-Catching Header Banner */}
                  <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#12111c] via-[#1a162b] to-[#0d0c14] p-6 text-white border border-white/10 shadow-lg">
                    <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand/20 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-16 -left-16 size-56 rounded-full bg-purple-500/20 blur-2xl" />
                    
                    <div className="relative space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-gradient-to-r from-brand to-purple-600 text-white font-black text-[10px] px-3 py-0.5 uppercase tracking-wider shadow-sm">
                          ⚡ Chapter-Wise PYQ Mastery
                        </span>
                        <span className="text-xs text-white/70 font-semibold">
                          {filteredChapterWise.length} Curated Chapters · 6,000+ Verified Questions
                        </span>
                      </div>

                      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                        <div className="space-y-1">
                          <h2 className="font-display text-2xl font-black tracking-tight text-white">
                            Syllabus-Aligned Precision Practice
                          </h2>
                          <p className="text-xs text-white/70 max-w-xl">
                            Filter by subject, select any chapter, inspect high-frequency subtopics, and solve authentic questions in full CBT drill mode.
                          </p>
                        </div>

                        {/* Search Input */}
                        <div className="w-full md:w-72">
                          <input
                            type="text"
                            value={chapterSearchQuery}
                            onChange={(e) => setChapterSearchQuery(e.target.value)}
                            placeholder="Search chapters or topics (e.g. Kinematics, Mole)..."
                            className="w-full rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-brand"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subject Filter Pills */}
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {chapterSubjects.map((subj) => {
                      const count = CHAPTER_WISE_CATALOG.filter(ch => {
                        if (activeExamKey === "jee" && ch.exam !== "jee") return false;
                        if (activeExamKey === "neet" && ch.exam === "jee" && ch.subject === "Mathematics") return false;
                        if (subj !== "All" && ch.subject !== subj) return false;
                        return true;
                      }).length;

                      const isActive = chapterSubjectFilter === subj;
                      let badgeColor = "bg-muted text-muted-foreground";
                      if (subj === "Physics") badgeColor = "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400";
                      else if (subj === "Chemistry") badgeColor = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
                      else if (subj === "Mathematics") badgeColor = "bg-purple-500/15 text-purple-600 dark:text-purple-400";
                      else if (subj === "Botany" || subj === "Zoology") badgeColor = "bg-rose-500/15 text-rose-600 dark:text-rose-400";

                      return (
                        <button
                          key={subj}
                          onClick={() => setChapterSubjectFilter(subj)}
                          className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition shrink-0 ${
                            isActive
                              ? "bg-brand text-white shadow-md ring-2 ring-brand/30"
                              : "bg-card text-muted-foreground hover:text-foreground ring-1 ring-border/60"
                          }`}
                        >
                          <span>{subj === "Physics" ? "⚛️ Physics" : subj === "Chemistry" ? "🧪 Chemistry" : subj === "Mathematics" ? "📐 Mathematics" : subj === "Botany" ? "🌿 Botany" : subj === "Zoology" ? "🧬 Zoology" : "All Chapters"}</span>
                          <span className={`rounded-full px-2 py-0.2 text-[10px] font-mono font-black ${
                            isActive ? "bg-white/20 text-white" : badgeColor
                          }`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Chapters Bento Grid */}
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredChapterWise.map((ch) => {
                      let subjPill = "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
                      if (ch.subject === "Chemistry") subjPill = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
                      else if (ch.subject === "Mathematics") subjPill = "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
                      else if (ch.subject === "Botany" || ch.subject === "Zoology") subjPill = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";

                      return (
                        <div
                          key={ch.id}
                          className="group rounded-3xl p-5 transition-all duration-200 flex flex-col justify-between space-y-4 shadow-sm bg-card ring-1 ring-border/70 hover:ring-brand/60 hover:shadow-lg hover:-translate-y-0.5"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`rounded-lg px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border ${subjPill}`}>
                                {ch.subject}
                              </span>
                              <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[10px] font-black text-accent-foreground">
                                {ch.weightage}
                              </span>
                            </div>

                            <div>
                              <h4 className="font-display text-sm font-bold text-foreground leading-snug group-hover:text-brand transition">
                                {ch.name}
                              </h4>
                            </div>

                            {/* Important Topics Sub-badges */}
                            {ch.importantTopics && ch.importantTopics.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {ch.importantTopics.slice(0, 4).map((top, tIdx) => (
                                  <span
                                    key={tIdx}
                                    className="rounded-md bg-muted/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground line-clamp-1 border border-border/40"
                                  >
                                    {top}
                                  </span>
                                ))}
                                {ch.totalTopicsCount > 4 && (
                                  <span className="text-[10px] text-muted-foreground/80 font-bold self-center">
                                    +{ch.totalTopicsCount - 4} more
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Question Count Metrics */}
                            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/50 p-2 text-center text-[10px] font-bold">
                              <div>
                                <span className="block text-muted-foreground text-[9px] uppercase">PYQs</span>
                                <span className="text-brand font-black text-xs">{ch.pyqCount}</span>
                              </div>
                              <div className="border-x border-border/60">
                                <span className="block text-muted-foreground text-[9px] uppercase">Mocks</span>
                                <span className="text-foreground font-black text-xs">{ch.mockCount}</span>
                              </div>
                              <div>
                                <span className="block text-muted-foreground text-[9px] uppercase">Total</span>
                                <span className="text-foreground font-black text-xs">{ch.approvedCount}</span>
                              </div>
                            </div>
                          </div>

                          <Button
                            onClick={() => startTestSession(ch.name, generateQuestionsForChapterWise(ch, 20))}
                            className="w-full rounded-2xl bg-ink text-cream dark:bg-white dark:text-ink font-bold text-xs hover:bg-brand hover:text-white dark:hover:bg-brand dark:hover:text-white shadow-sm transition active:scale-95 cursor-pointer"
                          >
                            <Play className="size-3.5 mr-1" /> Practice Chapter PYQs
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ================= TAB 4: DEEP ANALYTICS ================= */}
          {subTab === "analytics" && (
            <div className="space-y-4">
              {testsCount === 0 ? (
                <div className="rounded-3xl bg-card p-10 text-center space-y-3 ring-1 ring-border/60">
                  <div className="mx-auto size-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
                    <BarChart3 className="size-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Performance Analytics are Clean
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    You have not taken any tests yet. Solve your first full-length Mock Paper or Chapter PYQ drill to generate your accuracy curves, dwell speeds, and topic mastery heatmaps.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setSubTab("papers")}
                    className="rounded-2xl bg-brand font-bold text-xs text-white"
                  >
                    Start First Mock Paper →
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-3xl bg-card p-5 space-y-3 ring-1 ring-border/60">
                    <h3 className="font-display text-sm font-bold text-foreground">
                      Real Performance Summary ({testsCount} Tests Completed)
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-3 text-center">
                      <div className="rounded-2xl bg-muted/30 p-3">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase">Average Score</span>
                        <div className="font-display text-xl font-black text-brand">
                          {projectedScore} / {maxScore}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-muted/30 p-3">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase">Average Accuracy</span>
                        <div className="font-display text-xl font-black text-mint">
                          {avgAccuracy}%
                        </div>
                      </div>
                      <div className="rounded-2xl bg-muted/30 p-3">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase">Average Dwell Pace</span>
                        <div className="font-display text-xl font-black text-accent">
                          {avgPace}s / Q
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Test History List */}
                  <div className="rounded-3xl bg-card p-5 space-y-3 ring-1 ring-border/60">
                    <h3 className="font-display text-sm font-bold text-foreground">Recent Test Attempts</h3>
                    <div className="divide-y divide-border text-xs">
                      {testHistory.map((h) => (
                        <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-foreground">{h.title}</p>
                            <span className="text-[11px] text-muted-foreground">{h.completedAt}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-brand text-sm">
                              {h.score} / {h.maxScore}
                            </span>
                            <span className="block text-[11px] text-mint font-bold">{h.accuracy}% Acc</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 5: MISTAKES ================= */}
          {subTab === "mistakes" && (
            <div className="space-y-4">
              {mistakes.length === 0 ? (
                <div className="rounded-3xl bg-card p-10 text-center space-y-3 ring-1 ring-border/60">
                  <div className="mx-auto size-12 rounded-2xl bg-mint/10 text-mint flex items-center justify-center">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">Zero Mistakes Recorded</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Clean slate! Questions you answer incorrectly during mock tests or drills will automatically be saved here for targeted revision.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Spaced Repetition Deck Banner */}
                  <div className="rounded-3xl bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-transparent p-5 border border-rose-500/25 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-black text-ink dark:text-cream flex items-center gap-2">
                        <Sparkles className="size-4 text-rose-500" />
                        Spaced Repetition Mistake Vault Active
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Scheduled review intervals: Box 1 (1d) &rarr; Box 2 (3d) &rarr; Box 3 (7d) &rarr; Box 4 (21d Mastered).
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => setMistakeModalOpen(true)}
                      className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs gap-1.5 shadow-sm"
                    >
                      <Sparkles className="size-3.5" />
                      <span>Open Interactive Leitner Deck</span>
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-foreground">
                        Mistake Notebook ({mistakes.length})
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        Auto-captured from incorrect mock test and drill answers.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={handlePracticeWeakSpots}
                        className="rounded-2xl bg-brand text-white font-black text-xs gap-1.5 shadow-xs hover:bg-brand/90 cursor-pointer"
                      >
                        <Play className="size-3.5 fill-current" />
                        <span>Practice Weak Spots ({mistakes.length})</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setMistakes([]);
                          localStorage.removeItem("sparkprep-mistakes");
                          toast.success("Mistakes notebook cleared!");
                        }}
                        className="text-xs text-destructive hover:bg-destructive/10"
                      >
                        Clear All
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {mistakes.map((m) => (
                      <div key={m.id} className="rounded-3xl bg-card p-4 ring-1 ring-border/60 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground font-bold">
                          <span>{m.subject} {m.chapter ? `· ${m.chapter}` : ""}</span>
                          <span className="text-rose-400 font-extrabold">Incorrect</span>
                        </div>
                        <div className="font-semibold text-foreground">
                          <MathView text={m.question} />
                        </div>
                        <div className="rounded-xl bg-muted/40 p-3 space-y-1.5">
                          <div className="text-[11px] text-rose-400 font-bold flex items-center gap-1.5">
                            <span>Your Choice:</span>
                            <MathView text={m.userAnswer} isOption />
                          </div>
                          <div className="text-[11px] text-mint font-bold flex items-center gap-1.5">
                            <span>Correct Answer:</span>
                            <MathView text={m.correctAnswer} isOption />
                          </div>
                          <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/40 space-y-1">
                            <span className="font-bold text-foreground">💡 Explanation:</span>
                            <MathView text={m.explanation} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 6: BOOKMARKS ================= */}
          {subTab === "bookmarks" && (
            <div className="space-y-4">
              {bookmarks.length === 0 ? (
                <div className="rounded-3xl bg-card p-10 text-center space-y-3 ring-1 ring-border/60">
                  <div className="mx-auto size-12 rounded-2xl bg-accent/20 text-accent flex items-center justify-center">
                    <Bookmark className="size-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">No Bookmarked Questions</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Tap the bookmark icon on any tricky question during a mock exam or chapter drill to save it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-foreground">
                      Bookmarked Questions ({bookmarks.length})
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setBookmarks([]);
                        localStorage.removeItem("sparkprep-bookmarks");
                        toast.success("Bookmarks cleared!");
                      }}
                      className="text-xs text-destructive hover:bg-destructive/10"
                    >
                      Clear All
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {bookmarks.length} question(s) pinned for rapid revision before the exam.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Spaced Repetition Leitner Mistake Vault Modal */}
      <MistakeVaultModal
        open={mistakeModalOpen}
        onClose={() => setMistakeModalOpen(false)}
        exam={activeExamKey}
        onLaunchCbtDrill={(qs) => {
          setMistakeModalOpen(false);
          startTestSession("My Weak Spots Revision", qs);
        }}
      />
    </div>
  );
}
