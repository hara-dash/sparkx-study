import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Link2, PlusCircle, Sparkles, ExternalLink, Download, ArrowRight, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { MessageMaker } from "@/components/MessageMaker";
import { PremiumGate } from "@/components/PremiumGate";
import { Link } from "@tanstack/react-router";
import { Mail, HelpCircle, BookOpen } from "lucide-react";
import { useUser } from "@/lib/auth";
import { activeExamId } from "@/lib/active-exam";
import { Block, BlockGroup, T } from "@/lib/studio";
import { MaterialRequestModal } from "@/components/MaterialRequestModal";
import { FormulaSheetsDeck } from "@/components/materials/FormulaSheetsDeck";
import { createSupportTicket } from "@/lib/support-ticket";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/materials")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "All materials — Study SparkX" },
      { name: "description", content: "Notes, PDFs and study materials for your exam on Study Spark." },
      { property: "og:title", content: "All materials — Study SparkX" },
      { property: "og:description", content: "Notes, PDFs and study materials for your exam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Materials,
});

const CATEGORIES = ["All", "Notes", "Books", "Practice", "Revision"] as const;
type Cat = (typeof CATEGORIES)[number];

type FallbackItem = { t: string; d: string; c: string };

const CURATED_MATERIALS: Record<
  string,
  {
    title: string;
    category: string;
    subtitle: string;
    sections: Array<{ heading: string; content: string[] }>;
    actionLabel?: string;
    actionUrl?: string;
    actionType?: "hub" | "bot" | "formula";
  }
> = {
  "Short notes": {
    title: "High-Yield Chapter Revision Notes",
    category: "Notes",
    subtitle: "Concise formula derivations, key exceptions & rapid-recall summary points for JEE / NEET / Exams.",
    sections: [
      {
        heading: "Physics: Mechanics & Wave Motion Core",
        content: [
          "Kinematics: v² = u² + 2as; Range on inclined plane R = (u²/g cos²β) [sin(2α - β) - sin β].",
          "Work-Energy: Work done by pseudo forces MUST be included when analyzing in non-inertial reference frame.",
          "Rotation: If net torque about instantaneous axis of rotation (IAOR) is zero, angular momentum is conserved about that axis.",
          "SHM: Velocity v = ±ω√(A² - x²); Acceleration a = -ω²x; Average kinetic energy over full cycle = (1/4)mω²A².",
        ],
      },
      {
        heading: "Chemistry: Core Inorganic & Physical Rules",
        content: [
          "Periodic Table: Anomalous second ionization energy: O > N, but IE₁: N > O due to half-filled p³ stability.",
          "Thermodynamics: ΔG = ΔH - TΔS; At equilibrium ΔG° = -RT ln K; Endothermic reactions with positive ΔS become spontaneous at high T.",
          "Coordination Compounds: Ligand field splitting: Δ_oct > Δ_tet (Δ_tet ≈ 4/9 Δ_oct). Strong field ligands (CN⁻, CO) cause low-spin inner-orbital complexes.",
          "Electrochemistry: Nernst equation: E_cell = E°_cell - (0.0591/n) log Q at 298 K.",
        ],
      },
      {
        heading: "Mathematics: Key Vectors & Calculus Insights",
        content: [
          "Calculus: Leibniz rule: d/dx ∫[u(x) to v(x)] f(t) dt = f(v(x))·v'(x) - f(u(x))·u'(x).",
          "Vectors: Shortest distance between skew lines r = a₁ + λb₁ and r = a₂ + μb₂ is |(a₂ - a₁)·(b₁ × b₂)| / |b₁ × b₂|.",
          "Conic Sections: Condition for y = mx + c to be tangent to ellipse x²/a² + y²/b² = 1 is c² = a²m² + b².",
        ],
      },
    ],
    actionLabel: "Download Complete 500+ Page PDF Pack",
    actionUrl: "https://t.me/JeE227_bot",
    actionType: "bot",
  },
  "Handwritten notes": {
    title: "AIR Topper Handwritten Notes",
    category: "Notes",
    subtitle: "High-yield margin tips, solved milestone problems & mnemonic memory hooks.",
    sections: [
      {
        heading: "Topper Margin Strategy & Pitfall Avoidance",
        content: [
          "Double-check units: Convert kW·h, eV, dyne, and bar to standard SI before plugging into kinematics and thermodynamics equations.",
          "Option elimination: In MCQs with symmetric formulas, check dimensions and extreme limits (e.g. θ = 0 or m → ∞) to discard 2 incorrect options in 5 seconds.",
          "Sign conventions in optics: ALWAYS draw light rays left-to-right. Pole is origin (0,0). Virtual images have positive v in mirrors, negative in lenses.",
        ],
      },
      {
        heading: "Chemical Bonding Quick Cheat",
        content: [
          "Hybridization trick: Steric number = ½ [V + M - C + A] (V = valence e⁻ of central atom, M = monovalent atoms, C = cation charge, A = anion charge).",
          "Bond Order = ½ (N_b - N_a). Isoelectronic species (N₂, CO, NO⁺, CN⁻) all share bond order = 3.0 and are diamagnetic (14 e⁻).",
        ],
      },
    ],
    actionLabel: "Get Complete Topper Handwriting Set",
    actionUrl: "https://t.me/JeE227_bot",
    actionType: "bot",
  },
  "PDFs & books": {
    title: "Official Reference Books & Modules",
    category: "Books",
    subtitle: "Direct access to coaching modules, HC Verma, Irodov, Morrison Boyd & Hall & Knight.",
    sections: [
      {
        heading: "Curated Reference Material Catalog",
        content: [
          "Physics: Concepts of Physics (HCV Vol 1 & 2) with detailed question-by-question numerical hints.",
          "Chemistry: MS Chouhan Advanced Problems in Organic Chemistry & Narendra Awasthi Physical Chemistry.",
          "Mathematics: Cengage Learning Series (Algebra, Trigonometry, Coordinate Geometry, Calculus, Vectors).",
        ],
      },
    ],
    actionLabel: "Request Specific Book PDF to Bot",
    actionUrl: "https://t.me/JeE227_bot",
    actionType: "bot",
  },
  "NCERT": {
    title: "NCERT Highlights & Line-by-Line Decoded",
    category: "Books",
    subtitle: "Direct question extractions from NCERT lines, exemplar solutions, and hidden diagram labels.",
    sections: [
      {
        heading: "Biology & Chemistry NCERT Highlights",
        content: [
          "Organic Chemistry: All name reactions (Cannizzaro, Aldol, Reimer-Tiemann, Kolbe, Hoffman Bromamide) exactly from NCERT text.",
          "Biomolecules & Polymers: Structure of DNA, RNA, vitamins, amino acids (essential vs non-essential), peptide bonds and denaturation conditions.",
          "Environmental Chemistry: BOD threshold limits, photochemical smog components (PAN, ozone, aldehydes), acid rain pH threshold (< 5.6).",
        ],
      },
    ],
    actionLabel: "Download Line-by-Line NCERT Highlights",
    actionUrl: "https://t.me/JeE227_bot",
    actionType: "bot",
  },
  "Question banks": {
    title: "Precision Question Banks (21,300+ PYQs)",
    category: "Practice",
    subtitle: "Filtered by chapter, difficulty tier, and appearance frequency in official NTA papers.",
    sections: [
      {
        heading: "Available Inside SparkPrep & Spark Engine",
        content: [
          "21,300+ Official PYQs digitized with complete LaTeX derivations.",
          "Chapter-wise practice mode with instant CBT Hall timer.",
          "Topic frequency distribution and accuracy heatmap.",
        ],
      },
    ],
    actionLabel: "⚡ Launch Question Bank in SparkPrep",
    actionUrl: "/hub",
    actionType: "hub",
  },
  "Previous year papers": {
    title: "Official Past Year Papers (2018 - 2026)",
    category: "Practice",
    subtitle: "Simulate real exam hall conditions with timed CBT scoring, question palette, and instant analysis.",
    sections: [
      {
        heading: "Full Exam Papers Available in SparkPrep",
        content: [
          "JEE Main 2026, 2025, 2024 (January & April Shifts).",
          "NEET UG Full Length Official Question Papers.",
          "BITSAT, GATE, NDA, and UPSC Preliminary Practice Sets.",
        ],
      },
    ],
    actionLabel: "⚡ Start Official PYQ CBT Exam Hall",
    actionUrl: "/hub",
    actionType: "hub",
  },
  "Mock tests": {
    title: "Full-Length CBT Mocks & Mini Speed Tests",
    category: "Practice",
    subtitle: "Realistic NTA CBT simulator with live timer, question palette, review tags, and negative scoring.",
    sections: [
      {
        heading: "Full Length CBT Simulation Features",
        content: [
          "NTA UI parity with Section switching, question status indicators, and keyboard shortcuts.",
          "Real-time countdown timer with auto-submit safeguard.",
          "Instant scorecard with detailed topic-level mistakes breakdown and revision drawer.",
        ],
      },
    ],
    actionLabel: "⚡ Launch Full CBT Mock Test",
    actionUrl: "/hub",
    actionType: "hub",
  },
  "Formula sheets": {
    title: "Exam Formula Vault & Quick Revision Deck",
    category: "Revision",
    subtitle: "Instant interactive formulas for Physics, Chemistry & Math with one-click copy and high-yield filters.",
    sections: [
      {
        heading: "Formula Vault Features",
        content: [
          "Mechanics, Electrodynamics, Modern Physics, Optics, and Thermodynamics.",
          "Physical Chemistry equations, Equilibrium formulas, Kinetics rate laws.",
          "Calculus integrals, Coordinate Geometry tangents, Vector cross/dot products.",
        ],
      },
    ],
    actionLabel: "Browse Formula Deck Below ↓",
    actionUrl: "#formula-deck",
    actionType: "formula",
  },
  "Mind maps": {
    title: "One-Page Chapter Mind Maps & Summary Vectors",
    category: "Revision",
    subtitle: "Visual connection charts linking formulas, reactions, and concepts into a single glance.",
    sections: [
      {
        heading: "Rapid Concept Recall Maps",
        content: [
          "Complete Organic Reaction Mechanisms on a single interconnecting flow chart.",
          "Electromagnetism & Waves field-vector interaction summary maps.",
          "Conic Sections eccentricity and directrix comparative maps.",
        ],
      },
    ],
    actionLabel: "Download All Chapter Mind Maps",
    actionUrl: "https://t.me/JeE227_bot",
    actionType: "bot",
  },
};

const FALLBACK: FallbackItem[] = [
  { t: "Short notes", d: "Chapter-wise notes", c: "Notes" },
  { t: "Handwritten notes", d: "Topper-style pages", c: "Notes" },
  { t: "PDFs & books", d: "Reference material", c: "Books" },
  { t: "NCERT", d: "Textbooks and exemplars", c: "Books" },
  { t: "Question banks", d: "Practice sets", c: "Practice" },
  { t: "Previous year papers", d: "PYQs with solutions", c: "Practice" },
  { t: "Mock tests", d: "Full-length tests", c: "Practice" },
  { t: "Formula sheets", d: "Quick revision", c: "Revision" },
  { t: "Mind maps", d: "One-page chapter maps", c: "Revision" },
];

type Mat = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  exam_id: string | null;
  subject: string | null;
  tags: string;
  link_url: string | null;
  file_path: string | null;
};

async function openMaterial(m: Mat) {
  void supabase.rpc("track_material_open", { _id: m.id });
  if (m.link_url) {
    window.open(m.link_url, "_blank", "noopener,noreferrer");
    return;
  }
  if (!m.file_path) return;
  const w = window.open("", "_blank"); // open first so popup blockers allow it
  const { data, error } = await supabase.storage.from("materials").createSignedUrl(m.file_path, 3600);
  if (error || !data) {
    w?.close();
    toast.error("Could not open this file");
    return;
  }
  if (w) w.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}

function Materials() {
  const { user } = useUser();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("All");
  const [onlyMine, setOnlyMine] = useState(true);
  const [reqOpen, setReqOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<FallbackItem | null>(null);

  const profile = useQuery({
    queryKey: ["mat-exam", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("exam_choice").eq("id", user!.id).maybeSingle()).data,
  });
  const exam = activeExamId(profile.data);
  const items = useQuery({
    queryKey: ["materials"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials")
        .select("id, title, description, category, exam_id, subject, tags, link_url, file_path")
        .eq("visible", true)
        .order("sort_order")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return data as Mat[];
    },
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items.data ?? []).filter(
      (m) =>
        (cat === "All" || m.category === cat) &&
        (!onlyMine || !exam || !m.exam_id || m.exam_id === exam) &&
        (!s || `${m.title} ${m.description ?? ""} ${m.subject ?? ""} ${m.tags}`.toLowerCase().includes(s)),
    );
  }, [items.data, q, cat, onlyMine, exam]);
  const fallback = FALLBACK.filter((k) => (cat === "All" || k.c === cat) && (!q.trim() || `${k.t} ${k.d}`.toLowerCase().includes(q.trim().toLowerCase())));
  const useFallback = items.isSuccess && (items.data?.length ?? 0) === 0;

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="font-display text-xl"><T k="materials.title">All materials</T></h1>
        <PremiumGate featureName="Study Materials & Topper Notes">
          <BlockGroup>
            <Block id="materials.bot" page="materials">
              <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-sm">
                <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-brand/30" />
                <div className="pointer-events-none absolute -bottom-10 -left-10 size-36 rounded-full bg-accent/20" />
                <p className="relative text-[11px] font-extrabold uppercase tracking-[0.15em] text-accent">
                  Study Spark Official Library
                </p>
                <p className="relative mt-2 font-display text-2xl font-bold">Need Custom Material?</p>
                <p className="relative mt-1 text-[13px] font-semibold text-cream/75">
                  Looking for specific coaching modules, handwritten formula sheets, or PYQ sets? Dispatched directly to your device upon request.
                </p>
                <div className="relative mt-4 flex flex-wrap gap-2.5">
                  <a
                    href="https://t.me/JeE227_bot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-brand-foreground shadow-sm transition active:scale-[0.98] hover:bg-brand/90"
                  >
                    <Sparkles className="size-4" /> Download Complete Study Package →
                  </a>
                  <Link
                    to="/support"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm font-extrabold text-cream backdrop-blur transition active:scale-[0.98] hover:bg-white/20"
                  >
                    <HelpCircle className="size-4" /> Support Desk
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const ticket = createSupportTicket({
                        category: "Material Request",
                        title: "Study Material Request",
                        description: "Student requesting new study notes / formula sheet / PYQ upload.",
                        userEmail: user?.email,
                        userId: user?.id,
                      });
                      window.location.href = ticket.mailtoUrl;
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm font-extrabold text-cream backdrop-blur transition active:scale-[0.98] hover:bg-white/20"
                  >
                    <Mail className="size-4 text-accent" /> studysparkx@yahoo.com
                  </button>
                </div>
              </div>
            </Block>

            <Block id="materials.list" page="materials">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="mat-search" className="sr-only">Search materials</label>
                  <input id="mat-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes, PYQs, formula sheets…"
                    className="w-full rounded-2xl bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground" />
                  <a
                    href="https://t.me/JeE227_bot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 flex items-center gap-1.5 rounded-2xl bg-ink text-cream px-4 py-3 text-xs font-extrabold transition active:scale-95 hover:bg-ink/90"
                  >
                    <PlusCircle className="size-4 text-brand" /> Request Notes
                  </a>
                </div>

                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Category">
                  {CATEGORIES.map((c) => (
                    <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition active:scale-95 ${cat === c ? "bg-ink text-cream" : "bg-card text-muted-foreground"}`}>{c}</button>
                  ))}
                  {exam && !useFallback && (
                    <button aria-pressed={onlyMine} onClick={() => setOnlyMine((v) => !v)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition active:scale-95 ${onlyMine ? "bg-brand text-brand-foreground" : "bg-card text-muted-foreground"}`}>My exam only</button>
                  )}
                </div>

                {items.isPending ? (
                  <p role="status" className="text-sm text-muted-foreground">Loading your spark…</p>
                ) : useFallback || items.isError ? (
                  fallback.length ? (
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                      {fallback.map((k) => (
                        <button
                          key={k.t}
                          type="button"
                          onClick={() => setSelectedMaterial(k)}
                          className="rounded-3xl bg-card p-4 text-left transition active:scale-95 hover:shadow-sm border border-border/70 hover:border-brand/40 group cursor-pointer flex flex-col justify-between"
                        >
                          <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand">{k.c}</span>
                            <p className="mt-1 font-display text-[14px] font-bold text-foreground group-hover:text-brand transition-colors">{k.t}</p>
                            <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{k.d}</p>
                          </div>
                          <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-brand">
                            <span>Open Reader</span>
                            <span className="group-hover:translate-x-1 transition-transform">→</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-3xl bg-card p-5 text-center">
                      <p className="text-[13px] font-semibold text-muted-foreground">Nothing matches “{q}”.</p>
                      <a
                        href="https://t.me/JeE227_bot"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-xs font-extrabold text-brand-foreground shadow-sm transition active:scale-95"
                      >
                        <Sparkles className="size-3.5" /> Request &ldquo;{q}&rdquo; to be added
                      </a>
                    </div>
                  )
                ) : list.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {list.map((m) => (
                      <button key={m.id} onClick={() => void openMaterial(m)} className="rounded-3xl bg-card p-4 text-left transition active:scale-95">
                        <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-brand">
                          <BookOpen className="size-3" /> {m.category}
                        </span>
                        <p className="mt-1 font-display text-[14px] font-bold">{m.title}</p>
                        <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{m.description ?? "No description"}</p>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-ink/60">
                          <span>{m.subject ?? "General"}</span>
                          <span className="text-brand">Open →</span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-sm text-muted-foreground py-8">No materials found in this category.</p>
                )}

                {/* High Yield Exam Formula Sheets (Positioned down below materials) */}
                <div id="formula-deck" className="pt-4 scroll-mt-6">
                  <FormulaSheetsDeck />
                </div>
              </div>
            </Block>

            <Block id="materials.maker" page="materials"><MessageMaker /></Block>
          </BlockGroup>
        </PremiumGate>

        {/* In-App Study Material Reader Modal */}
        <Dialog open={!!selectedMaterial} onOpenChange={(open) => !open && setSelectedMaterial(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
            {selectedMaterial && (() => {
              const details = CURATED_MATERIALS[selectedMaterial.t] || {
                title: selectedMaterial.t,
                category: selectedMaterial.c,
                subtitle: selectedMaterial.d,
                sections: [
                  {
                    heading: "Overview & Revision Guidelines",
                    content: [
                      `Verified high-yield ${selectedMaterial.t} covering all syllabus chapters.`,
                      "Includes step-by-step problem patterns, common NTA traps, and key formula references.",
                      "Use in combination with timed CBT mock sessions on SparkPrep to benchmark retention.",
                    ],
                  },
                ],
                actionLabel: "Request Additional Custom Notes",
                actionType: "support" as const,
              };

              return (
                <div className="space-y-5">
                  <DialogHeader className="text-left space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-brand/10 border border-brand/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-brand">
                        {details.category}
                      </span>
                      <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> VIP Verified
                      </span>
                    </div>
                    <DialogTitle className="font-display text-xl sm:text-2xl font-bold">
                      {details.title}
                    </DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {details.subtitle}
                    </DialogDescription>
                  </DialogHeader>

                  {/* Curated Content Sections */}
                  <div className="space-y-4">
                    {details.sections.map((sec, idx) => (
                      <div key={idx} className="rounded-2xl bg-muted/40 p-4 border border-border/70 space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-brand flex items-center gap-1.5">
                          <span>⚡</span> {sec.heading}
                        </h4>
                        <ul className="space-y-1.5">
                          {sec.content.map((item, cIdx) => (
                            <li key={cIdx} className="text-xs text-foreground/90 flex items-start gap-2 leading-relaxed">
                              <span className="text-brand shrink-0 mt-0.5">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                    <div className="flex flex-wrap items-center gap-2">
                      {details.actionType === "hub" ? (
                        <Button
                          asChild
                          className="rounded-2xl bg-brand text-brand-foreground font-extrabold text-xs px-4 py-2 hover:bg-brand/90 cursor-pointer shadow-sm"
                        >
                          <Link to="/hub" onClick={() => setSelectedMaterial(null)}>
                            {details.actionLabel || "⚡ Launch in SparkPrep"} <ArrowRight className="size-3.5 ml-1" />
                          </Link>
                        </Button>
                      ) : details.actionType === "formula" ? (
                        <Button
                          type="button"
                          onClick={() => {
                            setSelectedMaterial(null);
                            const el = document.getElementById("formula-deck");
                            if (el) el.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="rounded-2xl bg-brand text-brand-foreground font-extrabold text-xs px-4 py-2 hover:bg-brand/90 cursor-pointer shadow-sm"
                        >
                          {details.actionLabel || "Browse Formula Vault ↓"}
                        </Button>
                      ) : (
                        <a
                          href={details.actionUrl || "https://t.me/JeE227_bot"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-2xl bg-brand text-brand-foreground font-extrabold text-xs px-4 py-2 hover:bg-brand/90 transition shadow-sm"
                        >
                          <Download className="size-3.5" />
                          <span>{details.actionLabel || "Download Complete Study Package"}</span>
                        </a>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setSelectedMaterial(null);
                          setReqOpen(true);
                        }}
                        className="rounded-2xl font-bold text-xs px-3.5 py-2 cursor-pointer"
                      >
                        Request Specific Notes
                      </Button>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setSelectedMaterial(null)}
                      className="rounded-2xl text-xs font-bold text-muted-foreground"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              );
            })()}
          </DialogContent>
        </Dialog>

        <MaterialRequestModal
          open={reqOpen}
          onOpenChange={setReqOpen}
          initialQuery={q}
        />
      </div>
    </AppShell>
  );
}
export default Materials;
