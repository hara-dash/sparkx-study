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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Lock, Crown } from "lucide-react";
import { useIsPremium, formatKeyInput, playCelebrationFanfare } from "@/components/PremiumGate";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { MathView } from "@/components/MathView";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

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
}

// ============================================================================
// COMPLETE CATALOG OF PAST PAPERS (NEET & JEE from 2020 to 2024)
// ============================================================================
export const PAST_PAPERS: PastPaperItem[] = [
  // NEET PAPERS
  {
    id: "neet-2024-re",
    slug: "neet-2024-re-exam",
    exam: "neet",
    title: "NEET UG 2024 Re-Exam Official Question Paper",
    year: 2024,
    session: "Re-Exam (June 2024)",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2024",
    slug: "neet-2024-official",
    exam: "neet",
    title: "NEET UG 2024 Official Paper (Code Q1-Q6)",
    year: 2024,
    session: "May 2024",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2023-manipur",
    slug: "neet-2023-manipur",
    exam: "neet",
    title: "NEET UG 2023 Manipur State Exam Official Paper",
    year: 2023,
    session: "June 2023",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2023",
    slug: "neet-2023-official",
    exam: "neet",
    title: "NEET UG 2023 Official Question Paper (Code E1-F6)",
    year: 2023,
    session: "May 2023",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2022-phase2",
    slug: "neet-2022-phase-2",
    exam: "neet",
    title: "NEET UG 2022 Re-test / Phase 2 Question Paper",
    year: 2022,
    session: "Phase 2",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2022",
    slug: "neet-2022-official",
    exam: "neet",
    title: "NEET UG 2022 Official Question Paper (Code S1-S6)",
    year: 2022,
    session: "July 2022",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2021",
    slug: "neet-2021-official",
    exam: "neet",
    title: "NEET UG 2021 Official Question Paper (Code M1-P6)",
    year: 2021,
    session: "Sept 2021",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },
  {
    id: "neet-2020",
    slug: "neet-2020-official",
    exam: "neet",
    title: "NEET UG 2020 Official Question Paper (Code E1-H6)",
    year: 2020,
    session: "Sept 2020",
    totalQuestions: 180,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Botany, Zoology",
  },

  // JEE PAPERS
  {
    id: "jee-2024-s1-jan27-s1",
    slug: "jee-main-2024-jan-27-shift-1",
    exam: "jee",
    title: "JEE Main 2024 Session 1 (Jan 27 Shift 1)",
    year: 2024,
    session: "Session 1 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2024-s1-jan27-s2",
    slug: "jee-main-2024-jan-27-shift-2",
    exam: "jee",
    title: "JEE Main 2024 Session 1 (Jan 27 Shift 2)",
    year: 2024,
    session: "Session 1 - Shift 2",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2024-s2-apr4-s1",
    slug: "jee-main-2024-apr-4-shift-1",
    exam: "jee",
    title: "JEE Main 2024 Session 2 (Apr 4 Shift 1)",
    year: 2024,
    session: "Session 2 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2023-s1-jan24-s1",
    slug: "jee-main-2023-jan-24-shift-1",
    exam: "jee",
    title: "JEE Main 2023 Session 1 (Jan 24 Shift 1)",
    year: 2023,
    session: "Session 1 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2023-adv-p1",
    slug: "jee-adv-2023-paper-1",
    exam: "jee",
    title: "JEE Advanced 2023 Official Paper 1",
    year: 2023,
    session: "Paper 1",
    totalQuestions: 51,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2022-s1-jun24-s1",
    slug: "jee-main-2022-jun-24-shift-1",
    exam: "jee",
    title: "JEE Main 2022 Session 1 (Jun 24 Shift 1)",
    year: 2022,
    session: "Session 1 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2022-s2-jul25-s1",
    slug: "jee-main-2022-jul-25-shift-1",
    exam: "jee",
    title: "JEE Main 2022 Session 2 (Jul 25 Shift 1)",
    year: 2022,
    session: "Session 2 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2021-s1-feb24-s1",
    slug: "jee-main-2021-feb-24-shift-1",
    exam: "jee",
    title: "JEE Main 2021 Session 1 (Feb 24 Shift 1)",
    year: 2021,
    session: "Session 1 - Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  {
    id: "jee-2020-sep2-s1",
    slug: "jee-main-2020-sept-2-shift-1",
    exam: "jee",
    title: "JEE Main 2020 (Sept 2 Shift 1)",
    year: 2020,
    session: "Sept 2020 Shift 1",
    totalQuestions: 75,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics",
  },
  // BITSAT PAPERS
  {
    id: "bitsat-2024-s1",
    slug: "bitsat-2024-session-1",
    exam: "bitsat",
    title: "BITSAT 2024 Session 1 Official CBT Paper",
    year: 2024,
    session: "Session 1",
    totalQuestions: 130,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics, English, Logical Reasoning",
  },
  {
    id: "bitsat-2023-s1",
    slug: "bitsat-2023-session-1",
    exam: "bitsat",
    title: "BITSAT 2023 Session 1 Official Paper",
    year: 2023,
    session: "Session 1",
    totalQuestions: 130,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics, English, Logical Reasoning",
  },
  {
    id: "bitsat-2022-s1",
    slug: "bitsat-2022-session-1",
    exam: "bitsat",
    title: "BITSAT 2022 Official Paper",
    year: 2022,
    session: "Session 1",
    totalQuestions: 130,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics, English, Logical Reasoning",
  },
  {
    id: "bitsat-2021-official",
    slug: "bitsat-2021-official",
    exam: "bitsat",
    title: "BITSAT 2021 Official Paper",
    year: 2021,
    session: "Official",
    totalQuestions: 130,
    durationMinutes: 180,
    syllabus: "Physics, Chemistry, Mathematics, English, Logical Reasoning",
  },

  // GATE CSE PAPERS
  {
    id: "gate-2024-cs",
    slug: "gate-cse-2024-official",
    exam: "gate",
    title: "GATE CSE 2024 Official Paper (IIT IISc CBT)",
    year: 2024,
    session: "Feb 2024 Shift 1",
    totalQuestions: 65,
    durationMinutes: 180,
    syllabus: "Algorithms, OS, Networks, DBMS, TOC, Maths, Aptitude",
  },
  {
    id: "gate-2023-cs",
    slug: "gate-cse-2023-official",
    exam: "gate",
    title: "GATE CSE 2023 Official Paper",
    year: 2023,
    session: "Feb 2023",
    totalQuestions: 65,
    durationMinutes: 180,
    syllabus: "Algorithms, OS, Networks, DBMS, TOC, Maths, Aptitude",
  },
  {
    id: "gate-2022-cs",
    slug: "gate-cse-2022-official",
    exam: "gate",
    title: "GATE CSE 2022 Official Paper",
    year: 2022,
    session: "Feb 2022",
    totalQuestions: 65,
    durationMinutes: 180,
    syllabus: "Algorithms, OS, Networks, DBMS, TOC, Maths, Aptitude",
  },

  // UPSC CSE PAPERS
  {
    id: "upsc-2024-prelims",
    slug: "upsc-cse-2024-prelims-gs1",
    exam: "upsc",
    title: "UPSC CSE Prelims 2024 GS Paper I",
    year: 2024,
    session: "June 2024",
    totalQuestions: 100,
    durationMinutes: 120,
    syllabus: "Polity, History, Geography, Economy, Ecology, Sci & Tech",
  },
  {
    id: "upsc-2023-prelims",
    slug: "upsc-cse-2023-prelims-gs1",
    exam: "upsc",
    title: "UPSC CSE Prelims 2023 GS Paper I",
    year: 2023,
    session: "May 2023",
    totalQuestions: 100,
    durationMinutes: 120,
    syllabus: "Polity, History, Geography, Economy, Ecology, Sci & Tech",
  },
  {
    id: "upsc-2022-prelims",
    slug: "upsc-cse-2022-prelims-gs1",
    exam: "upsc",
    title: "UPSC CSE Prelims 2022 GS Paper I",
    year: 2022,
    session: "June 2022",
    totalQuestions: 100,
    durationMinutes: 120,
    syllabus: "Polity, History, Geography, Economy, Ecology, Sci & Tech",
  },

  // NDA & NA PAPERS
  {
    id: "nda-2024-maths",
    slug: "nda-2024-1-mathematics",
    exam: "nda",
    title: "NDA & NA 2024 (I) Mathematics Official Paper",
    year: 2024,
    session: "NDA 2024 (I)",
    totalQuestions: 120,
    durationMinutes: 150,
    syllabus: "Algebra, Trigonometry, Calculus, Vectors & Coordinate Geometry",
  },
  {
    id: "nda-2024-gat",
    slug: "nda-2024-1-gat",
    exam: "nda",
    title: "NDA & NA 2024 (I) General Ability Test",
    year: 2024,
    session: "NDA 2024 (I)",
    totalQuestions: 150,
    durationMinutes: 150,
    syllabus: "English, Physics, Chemistry, General Science, History, Geography",
  },
  {
    id: "nda-2023-maths",
    slug: "nda-2023-2-mathematics",
    exam: "nda",
    title: "NDA & NA 2023 (II) Mathematics Paper",
    year: 2023,
    session: "NDA 2023 (II)",
    totalQuestions: 120,
    durationMinutes: 150,
    syllabus: "Algebra, Trigonometry, Calculus, Vectors",
  },

  // SSC CGL PAPERS
  {
    id: "ssc-2024-tier1",
    slug: "ssc-cgl-2024-tier1-official",
    exam: "ssc",
    title: "SSC CGL 2024 Tier I Official CBT Paper",
    year: 2024,
    session: "Sept 2024",
    totalQuestions: 100,
    durationMinutes: 60,
    syllabus: "General Intelligence & Reasoning, General Awareness, Quantitative, English",
  },
  {
    id: "ssc-2023-tier1",
    slug: "ssc-cgl-2023-tier1-official",
    exam: "ssc",
    title: "SSC CGL 2023 Tier I Official CBT Paper",
    year: 2023,
    session: "July 2023",
    totalQuestions: 100,
    durationMinutes: 60,
    syllabus: "Reasoning, GA, Quantitative Aptitude, English",
  },

  // CAT PAPERS
  {
    id: "cat-2023-s1",
    slug: "cat-2023-slot-1-official",
    exam: "cat",
    title: "CAT 2023 Official Paper (Slot 1)",
    year: 2023,
    session: "Slot 1 (Nov 2023)",
    totalQuestions: 66,
    durationMinutes: 120,
    syllabus: "VARC, DILR, Quantitative Aptitude",
  },
  {
    id: "cat-2022-s1",
    slug: "cat-2022-slot-1-official",
    exam: "cat",
    title: "CAT 2022 Official Paper (Slot 1)",
    year: 2022,
    session: "Slot 1 (Nov 2022)",
    totalQuestions: 66,
    durationMinutes: 120,
    syllabus: "VARC, DILR, Quantitative Aptitude",
  },

  // CLAT PAPERS
  {
    id: "clat-2024-ug",
    slug: "clat-2024-official-ug",
    exam: "clat",
    title: "CLAT 2024 Official UG Question Paper",
    year: 2024,
    session: "Dec 2023",
    totalQuestions: 120,
    durationMinutes: 120,
    syllabus: "English, Current Affairs, Legal Reasoning, Logical Reasoning, Quantitative",
  },
  {
    id: "clat-2023-ug",
    slug: "clat-2023-official-ug",
    exam: "clat",
    title: "CLAT 2023 Official UG Question Paper",
    year: 2023,
    session: "Dec 2022",
    totalQuestions: 120,
    durationMinutes: 120,
    syllabus: "English, Current Affairs, Legal Reasoning, Logical Reasoning, Quantitative",
  },
];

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
];

import localBank from "@/lib/skore-questions-bank.json";

function parseBankQuestion(raw: any, fallbackSubject: string, fallbackChapter: string, index: number): Question {
  const q = raw.question || raw;
  const optionsMap = q.options || {};
  const options = [
    optionsMap.A?.text || optionsMap.A || "Option A",
    optionsMap.B?.text || optionsMap.B || "Option B",
    optionsMap.C?.text || optionsMap.C || "Option C",
    optionsMap.D?.text || optionsMap.D || "Option D",
  ];

  let answer = 0;
  const ansLetter = String(q.correct_answer || "A").trim().toUpperCase();
  if (ansLetter === "B" || ansLetter === "1") answer = 1;
  else if (ansLetter === "C" || ansLetter === "2") answer = 2;
  else if (ansLetter === "D" || ansLetter === "3") answer = 3;

  return {
    id: raw.unique_id || `q-${index}`,
    subject: q.subject ? (q.subject.charAt(0).toUpperCase() + q.subject.slice(1)) : fallbackSubject,
    chapter: q.chapter || q.topic || fallbackChapter,
    year: q.year || 2024,
    question: q.text || "Question content",
    options,
    answer,
    explanation: q.solution_text || "Step-by-step solution verified by Study Spark subject experts.",
    difficulty: "medium",
  };
}

// ============================================================================
// AUTHENTIC MULTI-EXAM CBT QUESTION BANK GENERATOR
// ============================================================================
function generateQuestionsForPaper(paper: PastPaperItem): Question[] {
  const pExam = (paper.exam || "jee").toLowerCase();
  const allItems = localBank as any[];

  if (pExam === "neet") {
    const bank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "NEET");
    const phy = bank.filter((item) => item.question?.subject?.toLowerCase() === "physics");
    const chem = bank.filter((item) => item.question?.subject?.toLowerCase() === "chemistry");
    const bio = bank.filter((item) => item.question?.subject?.toLowerCase() === "biology");

    const targetPerSubject = paper.totalQuestions >= 180 ? 45 : 10;
    const questions: Question[] = [];

    for (let i = 0; i < targetPerSubject; i++) {
      const item = phy[i % Math.max(1, phy.length)];
      if (item) questions.push(parseBankQuestion(item, "Physics", "Physics", i + 1));
    }
    for (let i = 0; i < targetPerSubject; i++) {
      const item = chem[i % Math.max(1, chem.length)];
      if (item) questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1));
    }
    for (let i = 0; i < targetPerSubject; i++) {
      const item = bio[i % Math.max(1, bio.length)];
      if (item) questions.push(parseBankQuestion(item, "Botany", "Plant Biology", questions.length + 1));
    }
    for (let i = 0; i < targetPerSubject; i++) {
      const item = bio[(i + 20) % Math.max(1, bio.length)];
      if (item) questions.push(parseBankQuestion(item, "Zoology", "Animal Biology", questions.length + 1));
    }
    return questions;
  }

  if (pExam === "gate") {
    const gateBank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "GATE");
    const questions: Question[] = [];
    const count = Math.min(paper.totalQuestions || 25, Math.max(15, gateBank.length));
    for (let i = 0; i < count; i++) {
      const item = gateBank[i % Math.max(1, gateBank.length)];
      if (item) questions.push(parseBankQuestion(item, "Computer Science", "Theory of Computation", i + 1));
    }
    return questions;
  }

  if (pExam === "bitsat") {
    const bitsatBank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "BITSAT");
    const questions: Question[] = [];
    const count = Math.min(paper.totalQuestions || 30, Math.max(15, bitsatBank.length));
    for (let i = 0; i < count; i++) {
      const item = bitsatBank[i % Math.max(1, bitsatBank.length)];
      if (item) questions.push(parseBankQuestion(item, "Physics", "Mechanics & Errors", i + 1));
    }
    return questions;
  }

  if (pExam === "upsc") {
    const upscBank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "UPSC");
    const questions: Question[] = [];
    const count = Math.min(paper.totalQuestions || 25, Math.max(15, upscBank.length));
    for (let i = 0; i < count; i++) {
      const item = upscBank[i % Math.max(1, upscBank.length)];
      if (item) questions.push(parseBankQuestion(item, "General Studies", "Science & Technology", i + 1));
    }
    return questions;
  }

  if (pExam === "nda") {
    const ndaBank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "NDA");
    const questions: Question[] = [];
    const count = Math.min(paper.totalQuestions || 30, Math.max(15, ndaBank.length));
    for (let i = 0; i < count; i++) {
      const item = ndaBank[i % Math.max(1, ndaBank.length)];
      if (item) questions.push(parseBankQuestion(item, "Mathematics", "Sets & Logarithms", i + 1));
    }
    return questions;
  }

  // Default: JEE Main (Physics, Chemistry, Mathematics)
  const bank = allItems.filter((item) => item.question?.exam?.toUpperCase() === "JEE_MAIN");
  const phy = bank.filter((item) => item.question?.subject?.toLowerCase() === "physics");
  const chem = bank.filter((item) => item.question?.subject?.toLowerCase() === "chemistry");
  const math = bank.filter((item) => item.question?.subject?.toLowerCase() === "mathematics");

  const targetPerSubject = paper.totalQuestions >= 75 ? 25 : 10;
  const questions: Question[] = [];

  for (let i = 0; i < targetPerSubject; i++) {
    const item = phy[i % Math.max(1, phy.length)];
    if (item) questions.push(parseBankQuestion(item, "Physics", "Physics", i + 1));
  }
  for (let i = 0; i < targetPerSubject; i++) {
    const item = chem[i % Math.max(1, chem.length)];
    if (item) questions.push(parseBankQuestion(item, "Chemistry", "Chemistry", questions.length + 1));
  }
  for (let i = 0; i < targetPerSubject; i++) {
    const item = math[i % Math.max(1, math.length)];
    if (item) questions.push(parseBankQuestion(item, "Mathematics", "Mathematics", questions.length + 1));
  }

  return questions;
}

function generateQuestionsForChapter(chapter: ChapterPYQItem): Question[] {
  const allItems = localBank as any[];
  const examUpper = chapter.exam.toUpperCase();

  const bank = allItems.filter((item) => {
    const q = item.question;
    const itemExam = (q?.exam || "").toUpperCase();
    if (examUpper === "JEE" && itemExam !== "JEE_MAIN") return false;
    if (examUpper === "NEET" && itemExam !== "NEET") return false;
    if (["GATE", "BITSAT", "UPSC", "NDA"].includes(examUpper) && itemExam !== examUpper) return false;
    return true;
  });

  const kw = chapter.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  let matched = bank.filter((item) => {
    const text = `${item.question?.chapter || ""} ${item.question?.topic || ""} ${item.question?.text || ""}`.toLowerCase();
    return kw.some((word) => text.includes(word));
  });

  if (matched.length < 5) {
    matched = bank.length > 0 ? bank.slice(0, 15) : allItems.slice(0, 15);
  }

  return matched.slice(0, Math.min(matched.length, 15)).map((item, idx) => {
    return parseBankQuestion(item, chapter.subject, chapter.name, idx + 1);
  });
}

export function SparkPrepEngine({
  exam = "jee",
  onSyllabusView,
}: {
  exam?: string;
  onSyllabusView?: () => void;
}) {
  const [activeExamKey, setActiveExamKey] = useState<string>(() => exam || "jee");
  useEffect(() => {
    if (exam) {
      setActiveExamKey(exam);
    }
  }, [exam]);

  const isNeet = activeExamKey === "neet";
  const { user } = useUser();
  const qc = useQueryClient();
  const isPremiumQuery = useIsPremium();
  const isPremium = !!isPremiumQuery.data;

  const [ownerForceLock, setOwnerForceLock] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const isFreePreview = localStorage.getItem("study-spark-owner-preview-free") === "true";
    const saved = localStorage.getItem("study-spark-force-lock");
    return isFreePreview || saved === "true";
  });
  const effectivePremium = isPremium && !ownerForceLock;

  const [lockedModal, setLockedModal] = useState<{ title: string; onUnlock?: () => void } | null>(null);
  const [modalKeyInput, setModalKeyInput] = useState("");
  const [modalActivating, setModalActivating] = useState(false);

  // Subtabs
  const [subTab, setSubTab] = useState<"overview" | "papers" | "pyqs" | "analytics" | "mistakes" | "bookmarks">("overview");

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
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [visitedQuestions, setVisitedQuestions] = useState<Record<number, boolean>>({ 0: true });
  const [testTitle, setTestTitle] = useState("");
  const [timeLeft, setTimeLeft] = useState(180 * 60);
  const [testStartTime, setTestStartTime] = useState(Date.now());
  const [selectedSection, setSelectedSection] = useState<string>("Physics");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  // Scorecard state
  const [lastResult, setLastResult] = useState<TestResultSummary | null>(null);
  const [showScorecard, setShowScorecard] = useState(false);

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

  
  const handleModalActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in first to activate your key.");
      return;
    }
    const clean = modalKeyInput.trim().toUpperCase();
    if (clean.length < 15) {
      toast.error("Please enter a valid 16-character key (SPKX-XXXX-XXXX-XXXX-XXXX)");
      return;
    }
    setModalActivating(true);
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(clean);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashHex = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

      const { data: configData } = await supabase.from("app_config").select("key,value").in("key", ["system_activation_keys", "keys_global_paused"]);
      const configMap = Object.fromEntries((configData ?? []).map((r) => [r.key, r.value]));

      if (configMap["keys_global_paused"] === true) {
        toast.error("Key activation is temporarily paused by the administrator.");
        setModalActivating(false);
        return;
      }

      const allKeys = (Array.isArray(configMap["system_activation_keys"]) ? configMap["system_activation_keys"] : []) as any[];
      const matchedIdx = allKeys.findIndex((k) => k.key_hash === hashHex);
      const item = matchedIdx !== -1 ? allKeys[matchedIdx]! : null;

      if (item) {
        if (item.is_paused) {
          toast.error("This activation key has been paused.");
          setModalActivating(false);
          return;
        }
        const usedBy = Array.isArray(item.used_by) ? [...item.used_by] : [];
        if (!usedBy.includes(user.id)) {
          usedBy.push(user.id);
          item.used_by = usedBy;
          item.use_count = usedBy.length;
          item.is_used = item.max_uses > 0 && usedBy.length >= item.max_uses;
          if (matchedIdx !== -1) {
            allKeys[matchedIdx] = item;
          }
          try {
            await supabase.from("app_config").upsert({ key: "system_activation_keys", value: allKeys, updated_at: new Date().toISOString() });
          } catch {}
        }
        const days = item.expires_days || 365;
        const expiresAt = days >= 9999 ? null : new Date(Date.now() + days * 86400000).toISOString();
        localStorage.setItem(
          `study_spark_premium_${user.id}`,
          JSON.stringify({
            tier: "premium",
            expiresAt,
            keyId: item.id,
            keyHash: hashHex,
            keyPrefix: item.display_prefix,
          }),
        );
        localStorage.setItem("study-spark-force-lock", "false");
        setOwnerForceLock(false);

        // Fetch existing focus_layout to preserve layout settings
        const { data: profData } = await supabase
          .from("profiles")
          .select("focus_layout")
          .eq("id", user.id)
          .maybeSingle();

        const curFl = (profData?.focus_layout && typeof profData.focus_layout === "object" ? profData.focus_layout : {}) as Record<string, unknown>;

        await supabase.from("profiles").update({
          focus_layout: {
            ...curFl,
            premium_tier: "premium",
            premium_expires_at: expiresAt,
            premium_key_id: item.id,
            premium_key_hash: hashHex,
            premium_key_prefix: item.display_prefix,
            premium_redeemed_at: new Date().toISOString(),
          },
        } as any).eq("id", user.id);

        playCelebrationFanfare();
        toast.success("🎉 Key Activated! Starting Full Mock Test...");
        try {
          localStorage.removeItem("study-spark-force-lock");
          localStorage.removeItem("study-spark-owner-preview-free");
        } catch {}
        void qc.invalidateQueries({ queryKey: ["premium-status"] });
        void qc.invalidateQueries({ queryKey: ["my-premium-status"] });
        void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] });
        void qc.invalidateQueries({ queryKey: ["owner-all-profiles-keys"] });
        void qc.invalidateQueries({ queryKey: ["app-config"] });
        setModalKeyInput("");
        const cb = lockedModal?.onUnlock;
        setLockedModal(null);
        cb?.();
        return;
      }
      toast.error("Invalid activation key. Please verify the code.");
    } catch (err) {
      toast.error("Activation failed. Please try again.");
    } finally {
      setModalActivating(false);
    }
  };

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
    setTestTitle(title);
    setActiveQuestions(questions);
    setCurrentQIndex(0);
    setUserAnswers({});
    setMarkedForReview({});
    setVisitedQuestions({ 0: true });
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

  // Submit test
  const handleFinishTest = () => {
    if (!activeQuestions.length) return;

    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const newMistakes: MistakeItem[] = [];

    activeQuestions.forEach((q, idx) => {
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
        });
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
      questions: activeQuestions,
    };

    const updatedHistory = [summary, ...testHistory].slice(0, 30);
    setTestHistory(updatedHistory);
    localStorage.setItem("sparkprep-history", JSON.stringify(updatedHistory));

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

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* FULLSCREEN CBT EXAMINATION ENVIRONMENT (When Test is Active)        */}
      {/* =================================================================== */}
      {isTestActive && activeQ && (
        <div className="fixed inset-0 z-[9999] bg-background text-foreground flex flex-col w-screen h-screen overflow-hidden select-none">
          {/* Top CBT Header */}
          <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 shrink-0 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <span className="rounded-xl bg-brand/10 px-2.5 py-1 text-xs font-black uppercase text-brand tracking-wider">
                {activeExamKey.toUpperCase()} CBT MOCK
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold truncate text-foreground">{testTitle}</h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Q {currentQIndex + 1} of {activeQuestions.length}
                </span>
              </div>
            </div>

            {/* Countdown Timer */}
            <div className="flex items-center gap-2">
              <div
                className={`flex items-center gap-2 rounded-2xl px-4 py-1.5 font-mono text-sm font-black shadow-inner ${
                  timeLeft < 300
                    ? "bg-rose-500/20 text-rose-500 border border-rose-500/40 animate-pulse"
                    : "bg-ink/5 dark:bg-white/10 text-foreground"
                }`}
              >
                <Clock className="size-4 text-accent" />
                <span>
                  {Math.floor(timeLeft / 3600) > 0 && `${Math.floor(timeLeft / 3600)}:`}
                  {String(Math.floor((timeLeft % 3600) / 60)).padStart(2, "0")}:
                  {String(timeLeft % 60).padStart(2, "0")}
                </span>
              </div>

              <Button
                size="icon"
                variant="ghost"
                onClick={toggleFullscreen}
                className="size-9 rounded-xl hidden sm:flex"
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowExitConfirm(true)}
                className="rounded-xl text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-3.5 mr-1" /> Exit
              </Button>

              <Button
                size="sm"
                onClick={() => setShowSubmitConfirm(true)}
                className="rounded-xl bg-brand text-xs font-black text-white hover:bg-brand/90 shadow-sm"
              >
                <Check className="size-3.5 mr-1" /> Submit Exam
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

              {/* Options */}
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
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between text-sm cursor-pointer ${
                        isSelected
                          ? "border-brand bg-brand/10 ring-2 ring-brand/40 shadow-sm"
                          : "border-border bg-card hover:border-brand/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`size-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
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
                    ← Previous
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
                    }}
                    className="rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Clear Response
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
                    {markedForReview[currentQIndex] ? "Unmark Review" : "Mark for Review & Next"}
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
                    {currentQIndex === activeQuestions.length - 1 ? "Review & Submit" : "Save & Next →"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Right: CBT Question Palette */}
            <aside className="w-72 border-l border-border bg-card p-4 flex flex-col gap-4 overflow-y-auto hidden md:flex shrink-0">
              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Question Palette
                </h3>
                <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                  Click any number to jump instantly.
                </p>
              </div>

              {/* Status Legend */}
              <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-mint" /> Answered
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-purple-400" /> Review
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-rose-400" /> Not Answered
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-muted-foreground/30" /> Not Visited
                </div>
              </div>

              {/* Palette Grid */}
              <div className="grid grid-cols-5 gap-2 pt-2 border-t border-border">
                {activeQuestions.map((_, idx) => {
                  const isAnswered = userAnswers[idx] !== undefined;
                  const isReview = markedForReview[idx] === true;
                  const isCurrent = currentQIndex === idx;
                  const isVisited = visitedQuestions[idx] === true;

                  let btnClass = "bg-muted text-muted-foreground";
                  if (isAnswered) btnClass = "bg-mint text-white";
                  else if (isReview) btnClass = "bg-purple-500 text-white";
                  else if (isVisited) btnClass = "bg-rose-400 text-white";

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentQIndex(idx);
                        setVisitedQuestions((prev) => ({ ...prev, [idx]: true }));
                      }}
                      className={`size-9 rounded-xl font-mono text-xs font-bold transition flex items-center justify-center ${btnClass} ${
                        isCurrent ? "ring-2 ring-ink dark:ring-white scale-110 z-10" : "hover:opacity-90"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Palette Summary */}
              <div className="mt-auto rounded-2xl bg-muted/40 p-3 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Answered:</span>
                  <span className="font-bold text-mint">{Object.keys(userAnswers).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Marked for Review:</span>
                  <span className="font-bold text-purple-400">{Object.keys(markedForReview).filter((k) => markedForReview[Number(k)]).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unanswered:</span>
                  <span className="font-bold text-rose-400">
                    {activeQuestions.length - Object.keys(userAnswers).length}
                  </span>
                </div>
              </div>
            </aside>
          </div>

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

          {/* Solution Walkthrough Accordion */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display text-sm font-bold text-foreground">Question-by-Question Verified Solutions</h3>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {lastResult.questions.map((q, idx) => {
                const userAns = lastResult.answers[idx];
                const isCorrect = userAns === q.answer;
                const isUnattempted = userAns === undefined;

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
                      <span>Q{idx + 1}. {q.subject}</span>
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
                          {userAns !== undefined ? <MathView text={q.options[userAns]} isOption /> : "None"}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-mint flex flex-wrap items-center gap-1.5">
                        <span>Official Answer:</span>
                        <MathView text={q.options[q.answer]} isOption />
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
          {/* Multi-Exam Switcher Pill Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "jee", label: "🎯 JEE Main & Adv", badge: "75 Qs · 300M" },
              { id: "neet", label: "🩺 NEET UG", badge: "180 Qs · 720M" },
              { id: "gate", label: "⚡ GATE CSE / IT", badge: "65 Qs · 100M" },
              { id: "bitsat", label: "🚀 BITSAT", badge: "130 Qs · 390M" },
              { id: "upsc", label: "🏛️ UPSC CSE Prelims", badge: "100 Qs · 200M" },
              { id: "nda", label: "🛡️ NDA & NA", badge: "120 Qs · 300M" },
              { id: "ssc", label: "🏢 SSC CGL Tier I", badge: "100 Qs · 200M" },
              { id: "cat", label: "📊 CAT IIM", badge: "66 Qs · 198M" },
              { id: "clat", label: "⚖️ CLAT Law", badge: "120 Qs · 120M" },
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

          {/* Sub Navigation Strip - Responsive without horizontal overlap */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3 gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none w-full sm:w-auto flex-1 min-w-0 pr-1">
              {[
                { id: "overview", label: "Overview", icon: Layers },
                { id: "papers", label: "Mock Papers", count: filteredPapers.length, icon: Calendar },
                { id: "pyqs", label: "Chapter PYQs", count: filteredChapterPYQs.length, icon: BookOpen },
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
                      <Calendar className="size-3.5 mr-1.5" /> Explore {filteredPapers.length} Mock Papers →
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSubTab("pyqs")}
                      className="rounded-2xl bg-white/10 border-white/20 px-5 py-2.5 text-xs font-bold text-cream hover:bg-white/20"
                    >
                      <BookOpen className="size-3.5 mr-1.5" /> Chapter-wise PYQs ({filteredChapterPYQs.length})
                    </Button>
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

          {/* ================= TAB 2: MOCK PAPERS ================= */}
          {subTab === "papers" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    Official Question Papers Archive (2020–2024)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Select any past year paper to begin an authentic NTA full-screen mock test.
                  </p>
                </div>

                {/* Year Filter */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <button
                    onClick={() => setYearFilter("all")}
                    className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                      yearFilter === "all" ? "bg-ink text-cream" : "bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All Years
                  </button>
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      onClick={() => setYearFilter(yr)}
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                        yearFilter === yr ? "bg-ink text-cream" : "bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPapers.map((paper, idx) => {
                  const isFreeSample = idx === 0;
                  const isLocked = !effectivePremium && !isFreeSample;

                  return (
                    <div
                      key={paper.id}
                      className={`rounded-3xl p-5 transition flex flex-col justify-between space-y-4 shadow-sm ${
                        isLocked
                          ? "bg-card/70 border-2 border-amber-500/25 ring-1 ring-amber-500/10 hover:border-amber-500/40"
                          : "bg-card ring-1 ring-border/60 hover:ring-brand/40"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-lg bg-brand/10 px-2 py-0.5 font-mono text-[11px] font-black text-brand">
                            {paper.year}
                          </span>
                          {isLocked ? (
                            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400 flex items-center gap-1 border border-amber-500/30">
                              <Lock className="size-2.5" /> PRO Locked
                            </span>
                          ) : isFreeSample ? (
                            <span className="rounded-full bg-mint/20 px-2.5 py-0.5 text-[10px] font-black text-mint">
                              🎁 Free Sample
                            </span>
                          ) : (
                            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[10px] font-black text-brand">
                              👑 Unlocked
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-sm font-bold text-foreground">{paper.title}</h4>
                        <p className="text-[11px] text-muted-foreground">{paper.syllabus}</p>
                      </div>

                      {isLocked ? (
                        <Button
                          onClick={() => setLockedModal({
                            title: paper.title,
                            onUnlock: () => startTestSession(paper.title, generateQuestionsForPaper(paper))
                          })}
                          className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-brand hover:from-amber-600 hover:to-brand/90 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition active:scale-95"
                        >
                          <Lock className="size-3.5" /> Unlock with Code / Premium
                        </Button>
                      ) : (
                        <Button
                          onClick={() => startTestSession(paper.title, generateQuestionsForPaper(paper))}
                          className="w-full rounded-2xl bg-brand text-white font-bold text-xs hover:bg-brand/90 shadow-sm"
                        >
                          <Play className="size-3.5 mr-1" /> Start Full CBT Mock
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 3: CHAPTER PYQS ================= */}
          {subTab === "pyqs" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    Chapter-Wise PYQ Mastery
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Practice chapter-specific question banks with instant step-by-step verified solutions.
                  </p>
                </div>

                {/* Subject Filter */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {availableSubjects.map((subj) => (
                    <button
                      key={subj}
                      onClick={() => setSubjectFilter(subj)}
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                        subjectFilter === subj ? "bg-ink text-cream" : "bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredChapterPYQs.map((ch, idx) => {
                  const isFreeDrill = idx === 0;
                  const isLocked = !effectivePremium && !isFreeDrill;

                  return (
                    <div
                      key={ch.id}
                      className={`rounded-3xl p-5 transition flex flex-col justify-between space-y-4 shadow-sm ${
                        isLocked
                          ? "bg-card/70 border-2 border-amber-500/25 ring-1 ring-amber-500/10 hover:border-amber-500/40"
                          : "bg-card ring-1 ring-border/60 hover:ring-accent/40"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-lg bg-accent/20 px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
                            {ch.pyqCount} PYQs
                          </span>
                          {isLocked ? (
                            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400 flex items-center gap-1 border border-amber-500/30">
                              <Lock className="size-2.5" /> PRO Locked
                            </span>
                          ) : isFreeDrill ? (
                            <span className="rounded-full bg-mint/20 px-2.5 py-0.5 text-[10px] font-black text-mint">
                              🎁 Free
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground font-semibold">
                              {ch.weightage}
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-sm font-bold text-foreground">{ch.name}</h4>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {ch.importantTopics.map((top, tIdx) => (
                            <span
                              key={tIdx}
                              className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                            >
                              {top}
                            </span>
                          ))}
                        </div>
                      </div>

                      {isLocked ? (
                        <Button
                          onClick={() => setLockedModal({
                            title: `${ch.name} Drill`,
                            onUnlock: () => startTestSession(ch.name, generateQuestionsForChapter(ch))
                          })}
                          className="w-full rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition active:scale-95"
                        >
                          <Lock className="size-3.5" /> Unlock Chapter PYQs
                        </Button>
                      ) : (
                        <Button
                          onClick={() => startTestSession(ch.name, generateQuestionsForChapter(ch))}
                          className="w-full rounded-2xl bg-ink text-cream font-bold text-xs hover:bg-ink/90 shadow-sm"
                        >
                          <Play className="size-3.5 mr-1" /> Practice Chapter Drill
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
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
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-foreground">
                      Mistake Notebook ({mistakes.length})
                    </h3>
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
                  <div className="space-y-2.5">
                    {mistakes.map((m) => (
                      <div key={m.id} className="rounded-3xl bg-card p-4 ring-1 ring-border/60 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground font-bold">
                          <span>{m.subject} {m.chapter ? `· ${m.chapter}` : ""}</span>
                          <span className="text-rose-400 font-extrabold">Incorrect</span>
                        </div>
                        <p className="font-semibold text-foreground">{m.question}</p>
                        <div className="rounded-xl bg-muted/40 p-3 space-y-1">
                          <p className="text-[11px] text-rose-400 font-bold">Your Choice: {m.userAnswer}</p>
                          <p className="text-[11px] text-mint font-bold">Correct Answer: {m.correctAnswer}</p>
                          <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                            💡 {m.explanation}
                          </p>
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
      {/* =================================================================== */}
      {/* INTERACTIVE PREMIUM LOCK MODAL (WITH INLINE ACTIVATION CODE)        */}
      {/* =================================================================== */}
      {lockedModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-ink/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl border-2 border-brand/30 bg-card p-6 shadow-2xl overflow-hidden">
            <div className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full bg-brand/20 blur-xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 size-36 rounded-full bg-amber-500/20 blur-xl" />

            <div className="text-center relative space-y-2">
              <div className="mx-auto size-14 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-brand text-white shadow-md grid animate-bounce">
                <Lock className="size-7" />
              </div>

              <div className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-brand">
                <Crown className="size-3 text-accent" /> Premium Feature Locked
              </div>

              <h3 className="font-display text-xl font-black text-foreground">
                Unlock {lockedModal.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Full-length past papers, verified step-by-step explanations, and NTA CBT fullscreen test mode require an active Premium key.
              </p>

              <form onSubmit={handleModalActivate} className="pt-2 space-y-2.5 text-left">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-foreground block">
                  Enter 16-Character Activation Key:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={modalKeyInput}
                    onChange={(e) => setModalKeyInput(formatKeyInput(e.target.value))}
                    placeholder="SPKX-XXXX-XXXX-XXXX-XXXX"
                    maxLength={24}
                    className="flex-1 rounded-2xl border-2 border-border bg-cream dark:bg-ink px-3.5 py-2.5 text-xs font-mono font-bold tracking-widest text-foreground uppercase outline-none focus:border-brand"
                  />
                  <Button
                    type="submit"
                    disabled={modalActivating || modalKeyInput.length < 15}
                    className="rounded-2xl bg-brand px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-brand/90 transition active:scale-95 disabled:opacity-50"
                  >
                    {modalActivating ? "Verifying…" : "Unlock"}
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground text-center">
                  Enter the key given by the Study Spark team to unlock all tests immediately.
                </p>
              </form>

              <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setLockedModal(null)}
                  className="text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
                <a
                  href="/premium"
                  className="font-bold text-brand hover:underline inline-flex items-center gap-1"
                >
                  Get an Activation Key →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
