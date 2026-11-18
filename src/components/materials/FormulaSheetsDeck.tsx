import { useState, useMemo, useEffect } from "react";
import { BookOpen, Search, Copy, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { useExamProfile } from "@/lib/exam-data";
import { activeExamId, resolveSparkEngineExam } from "@/lib/active-exam";

interface FormulaItem {
  id: string;
  subject: "Physics" | "Chemistry" | "Mathematics" | "Biology";
  topic: string;
  name: string;
  formula: string;
  notes: string;
  highYield: boolean;
}

const FORMULA_VAULT: FormulaItem[] = [
  // ── PHYSICS: MECHANICS ──
  {
    id: "phy-1",
    subject: "Physics",
    topic: "Mechanics",
    name: "Kinematics 1D/2D (Constant Acceleration)",
    formula: "v = u + at | s = ut + ½at² | v² = u² + 2as | sₙ = u + ½a(2n - 1)",
    notes:
      "Applicable only when acceleration 'a' is strictly constant. For projectile motion, separate into horizontal (ax=0) and vertical (ay=-g).",
    highYield: true,
  },
  {
    id: "phy-2",
    subject: "Physics",
    topic: "Mechanics",
    name: "Work-Energy Theorem & Power",
    formula: "W_net = ΔK = ½m(v₂² - v₁²) | P = dW/dt = F · v",
    notes:
      "Net work done by all forces (conservative, non-conservative, pseudo) equals the change in kinetic energy.",
    highYield: true,
  },
  {
    id: "phy-3",
    subject: "Physics",
    topic: "Mechanics",
    name: "Moment of Inertia & Parallel Axis Theorem",
    formula: "I = ∫r² dm | I = I_cm + Md² | τ_net = I · α",
    notes:
      "Parallel axis theorem is valid for any rigid body. Perpendicular axis theorem (Iz = Ix + Iy) is valid ONLY for planar (2D) lamina.",
    highYield: true,
  },
  {
    id: "phy-4",
    subject: "Physics",
    topic: "Mechanics",
    name: "Gravitation & Escape Velocity",
    formula: "F = G(m₁m₂)/r² | v_e = √(2GM/R) = √(2gR) | T² ∝ a³",
    notes:
      "Escape velocity from Earth's surface ≈ 11.2 km/s, independent of the mass or launch angle of the projectile.",
    highYield: true,
  },
  {
    id: "phy-5",
    subject: "Physics",
    topic: "Mechanics",
    name: "Simple Harmonic Motion (SHM)",
    formula: "a = -ω²x | x(t) = A sin(ωt + φ) | T = 2π√(m/k) = 2π√(L/g)",
    notes:
      "Total energy in SHM: E = ½kA² (constant). At mean position, K = max, U = min. At extremes, U = max, K = 0.",
    highYield: true,
  },

  // ── PHYSICS: ELECTRODYNAMICS ──
  {
    id: "phy-6",
    subject: "Physics",
    topic: "Electrodynamics",
    name: "Gauss's Law & Electric Potential",
    formula: "∮ E · dA = q_in / ε₀ | V = -∫ E · dr | E = -∇V",
    notes:
      "Electric field inside a charged conducting shell is 0. Potential is constant everywhere inside equal to surface potential.",
    highYield: true,
  },
  {
    id: "phy-7",
    subject: "Physics",
    topic: "Electrodynamics",
    name: "Capacitance & Energy Density",
    formula: "C = κε₀A / d | U = ½CV² = Q² / (2C) | u_E = ½ε₀E²",
    notes:
      "Dielectric insertion: with battery connected, V remains constant, C increases κ-fold. With battery disconnected, Q remains constant.",
    highYield: true,
  },
  {
    id: "phy-8",
    subject: "Physics",
    topic: "Electrodynamics",
    name: "Biot-Savart Law & Ampere's Circuital Law",
    formula: "dB = (μ₀/4π) · (I dl × r̂) / r² | ∮ B · dl = μ₀ I_enclosed",
    notes:
      "Magnetic field at the center of circular loop of radius R with N turns: B = μ₀NI / (2R). On axis: B = μ₀NIR² / [2(R² + x²)^(3/2)].",
    highYield: true,
  },
  {
    id: "phy-9",
    subject: "Physics",
    topic: "Electrodynamics",
    name: "Faraday-Lenz Law & AC Resonance",
    formula: "ε = -dΦ_B / dt | ω₀ = 1 / √(LC) | Q = (1/R) · √(L/C)",
    notes:
      "At resonance in series LCR circuit, impedance Z = R (minimum), current I is maximum and in phase with applied voltage (power factor cos φ = 1).",
    highYield: true,
  },

  // ── PHYSICS: MODERN PHYSICS ──
  {
    id: "phy-10",
    subject: "Physics",
    topic: "Modern Physics",
    name: "Photoelectric Effect & de Broglie Wavelength",
    formula: "K_max = hν - Φ = eV₀ | λ = h / p = h / √(2mK) = 12.27 / √V Å (for e⁻)",
    notes:
      "Stopping potential V₀ depends linearly on incident frequency ν and work function Φ, but is completely independent of light intensity.",
    highYield: true,
  },
  {
    id: "phy-11",
    subject: "Physics",
    topic: "Modern Physics",
    name: "Bohr Hydrogen Model",
    formula: "r_n = 0.529 · (n² / Z) Å | E_n = -13.6 · (Z² / n²) eV | 1/λ = R·Z²(1/n₁² - 1/n₂²)",
    notes:
      "Lyman series lies in UV region (n₁=1), Balmer in Visible (n₁=2), Paschen, Brackett, Pfund in Infrared.",
    highYield: true,
  },

  // ── CHEMISTRY: PHYSICAL ──
  {
    id: "chem-1",
    subject: "Chemistry",
    topic: "Physical Chemistry",
    name: "Thermodynamics & Gibbs Free Energy",
    formula: "ΔG = ΔH - TΔS | ΔG° = -RT ln K_eq | ΔU = q + w",
    notes:
      "Spontaneity criterion: ΔG < 0 (at const T, P). If ΔH < 0 and ΔS > 0, spontaneous at all temperatures.",
    highYield: true,
  },
  {
    id: "chem-2",
    subject: "Chemistry",
    topic: "Physical Chemistry",
    name: "Chemical Equilibrium & Le Chatelier",
    formula: "K_p = K_c(RT)^(Δn_g) | pH = pKa + log([Conjugate Base]/[Acid])",
    notes:
      "Henderson-Hasselbalch equation for acidic buffers. Adding inert gas at constant volume has no effect on equilibrium position.",
    highYield: true,
  },
  {
    id: "chem-3",
    subject: "Chemistry",
    topic: "Physical Chemistry",
    name: "Nernst Equation & Electrochemistry",
    formula: "E_cell = E°_cell - (0.0591 / n) · log Q (at 298 K) | ΔG° = -nFE°_cell",
    notes:
      "For spontaneous electrochemical cell, E°_cell must be positive and ΔG° must be negative. 1 Faraday = 96,485 C/mol.",
    highYield: true,
  },
  {
    id: "chem-4",
    subject: "Chemistry",
    topic: "Physical Chemistry",
    name: "Chemical Kinetics (First Order)",
    formula: "k = (2.303 / t) · log([A]₀ / [A]) | t_½ = 0.693 / k | k = A · exp(-Ea / RT)",
    notes:
      "For 1st-order reactions, half-life is completely independent of initial reactant concentration [A]₀.",
    highYield: true,
  },

  // ── CHEMISTRY: INORGANIC & ORGANIC ──
  {
    id: "chem-5",
    subject: "Chemistry",
    topic: "Inorganic Chemistry",
    name: "Coordination Compounds (CFSE & Magnetic Moment)",
    formula: "μ = √(n(n + 2)) B.M. | Δ_t = (4/9)Δ_o",
    notes:
      "Strong field ligands (CN⁻, CO) cause pairing (low spin, Δ_o > P). Weak field ligands (I⁻, Br⁻, F⁻) produce high spin complexes.",
    highYield: true,
  },
  {
    id: "chem-6",
    subject: "Chemistry",
    topic: "Organic Chemistry",
    name: "Markovnikov vs Anti-Markovnikov Addition",
    formula: "R-CH=CH₂ + HBr → R-CH(Br)-CH₃ (Markovnikov) | With Peroxide → R-CH₂-CH₂-Br",
    notes:
      "Peroxide effect (Kharasch effect) is observed ONLY with HBr, not with HCl or HI due to thermodynamic endothermic radical steps.",
    highYield: true,
  },

  // ── MATHEMATICS: CALCULUS ──
  {
    id: "math-1",
    subject: "Mathematics",
    topic: "Calculus",
    name: "Standard Derivatives & L'Hôpital's Rule",
    formula:
      "d/dx(xⁿ) = nxⁿ⁻¹ | d/dx(ln x) = 1/x | d/dx(tan x) = sec²x | lim f(x)/g(x) = lim f'(x)/g'(x)",
    notes:
      "L'Hôpital is valid strictly for indeterminate forms [0/0] or [∞/∞]. Always verify condition before differentiating numerator and denominator.",
    highYield: true,
  },
  {
    id: "math-2",
    subject: "Mathematics",
    topic: "Calculus",
    name: "Definite Integral Properties (King's Rule)",
    formula: "∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b - x) dx | ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a - x) dx",
    notes:
      "The most tested property in JEE Main/Advanced. If f(a + b - x) = -f(x), the integral evaluates directly to 0.",
    highYield: true,
  },
  {
    id: "math-3",
    subject: "Mathematics",
    topic: "Calculus",
    name: "Linear Differential Equations",
    formula: "dy/dx + P(x)y = Q(x) → I.F. = e^(∫P dx) → y · (I.F.) = ∫(Q · I.F.) dx + C",
    notes:
      "Ensure the coefficient of dy/dx is reduced to 1 before calculating the integrating factor I.F.",
    highYield: true,
  },

  // ── MATHEMATICS: COORDINATE & VECTORS ──
  {
    id: "math-4",
    subject: "Mathematics",
    topic: "Coordinate Geometry",
    name: "Conic Sections Standard Eccentricity & Focus",
    formula:
      "Parabola: e=1 (y²=4ax) | Ellipse: e<1 (x²/a² + y²/b²=1, b²=a²(1-e²)) | Hyperbola: e>1 (b²=a²(e²-1))",
    notes:
      "Equation of tangent in slope form: Parabola y = mx + a/m; Ellipse y = mx ± √(a²m² + b²); Hyperbola y = mx ± √(a²m² - b²).",
    highYield: true,
  },
  {
    id: "math-5",
    subject: "Mathematics",
    topic: "Vectors & 3D",
    name: "Dot & Cross Product & Shortest Distance",
    formula:
      "a · b = |a||b| cos θ | a × b = |a||b| sin θ n̂ | d = |(a₂ - a₁) · (b₁ × b₂)| / |b₁ × b₂|",
    notes:
      "Shortest distance between two skew lines r = a₁ + λb₁ and r = a₂ + μb₂. If lines intersect, d = 0.",
    highYield: true,
  },

  // ── BIOLOGY: GENETICS, PHYSIOLOGY & ECOLOGY ──
  {
    id: "bio-1",
    subject: "Biology",
    topic: "Genetics & Evolution",
    name: "Hardy-Weinberg Equilibrium & Gamete Combinations",
    formula: "p + q = 1 | p² + 2pq + q² = 1 | Gametes = 2ⁿ | Genotypes = 3ⁿ | Phenotypes = 2ⁿ",
    notes:
      "Here n = number of heterozygous gene pairs (e.g. AaBb has n=2 → 4 gametes, 9 genotypes, 4 phenotypes).",
    highYield: true,
  },
  {
    id: "bio-2",
    subject: "Biology",
    topic: "Human Physiology",
    name: "Cardiac Output & Respiratory Volumes",
    formula:
      "CO = Stroke Volume (SV) × Heart Rate (HR) ≈ 70 mL × 72/min = 5040 mL/min | VC = TV + IRV + ERV",
    notes:
      "Total Lung Capacity (TLC) = VC + RV ≈ 5800 mL. Tidal Volume (TV) ≈ 500 mL in a healthy adult.",
    highYield: true,
  },
  {
    id: "bio-3",
    subject: "Biology",
    topic: "Plant Physiology",
    name: "Water Potential & Photosynthetic ATP/NADPH Budget",
    formula:
      "Ψ_w = Ψ_s + Ψ_p | C₃ Cycle: 1 Glucose = 18 ATP + 12 NADPH | C₄ Cycle: 1 Glucose = 30 ATP + 12 NADPH",
    notes:
      "Pure water at atmospheric pressure has maximum water potential (Ψ_w = 0). Adding solutes always makes Ψ_s negative.",
    highYield: true,
  },
  {
    id: "bio-4",
    subject: "Biology",
    topic: "Ecology",
    name: "Population Growth & Species-Area Relationship",
    formula: "Exponential: dN/dt = rN | Logistic: dN/dt = rN[(K - N)/K] | log S = log C + Z log A",
    notes:
      "For typical大陆/continental regions, slope Z ranges from 0.1 to 0.2; for frugivorous birds/mammals across continents, Z ≈ 1.15.",
    highYield: true,
  },
];

export function FormulaSheetsDeck() {
  const { user } = useUser();
  const profile = useExamProfile(user?.id);
  const examId = activeExamId(profile.data);
  const sparkExam = resolveSparkEngineExam(examId);
  const isNeet = sparkExam === "neet";

  const allowedSubjects = useMemo<
    Array<"All" | "Physics" | "Chemistry" | "Mathematics" | "Biology">
  >(() => {
    if (isNeet) return ["All", "Physics", "Chemistry", "Biology"];
    return ["All", "Physics", "Chemistry", "Mathematics"];
  }, [isNeet]);

  const [activeSubject, setActiveSubject] = useState<
    "All" | "Physics" | "Chemistry" | "Mathematics" | "Biology"
  >("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!allowedSubjects.includes(activeSubject)) {
      setActiveSubject("All");
    }
  }, [allowedSubjects, activeSubject]);

  const filteredFormulas = useMemo(() => {
    return FORMULA_VAULT.filter((item) => {
      if (isNeet && item.subject === "Mathematics") return false;
      if (!isNeet && item.subject === "Biology") return false;
      const matchSubject = activeSubject === "All" || item.subject === activeSubject;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.formula.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q);
      return matchSubject && matchQuery;
    });
  }, [activeSubject, searchQuery, isNeet]);

  function handleCopy(item: FormulaItem) {
    const textToCopy = `${item.name} (${item.subject} • ${item.topic})\nFormula: ${item.formula}\nNotes: ${item.notes}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(item.id);
    toast.success("Formula copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Deck Header */}
      <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-brand/10 text-brand border border-brand/20">
              <BookOpen className="size-3.5" />
              <span>Verified Topper Formula Vault</span>
            </div>
            <h2 className="font-display text-2xl font-black text-foreground">
              High-Yield Exam Formula Sheets ⚡
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              {isNeet
                ? "Authentic equations, key concepts, and high-yield revision cards for Physics, Chemistry, and Biology."
                : "Authentic derivations, key formulas, and high-yield revision cards for Physics, Chemistry, and Mathematics."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground px-3 py-1.5 rounded-full bg-muted border border-border/60">
              {filteredFormulas.length} Formulas Available
            </span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {/* Subject Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-muted/60 border border-border/60">
            {allowedSubjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSubject(sub)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeSubject === sub
                    ? "bg-brand text-brand-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/60"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search formulas by concept, law, or keyword (e.g. Gauss, King's Rule, Nernst)..."
              className="w-full h-10 pl-10 pr-4 rounded-2xl bg-muted/40 border border-border/70 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>
        </div>
      </div>

      {/* Formulas Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredFormulas.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              {/* Badge + Topic */}
              <div className="flex items-center justify-between text-[11px] font-bold">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                      item.subject === "Physics"
                        ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                        : item.subject === "Chemistry"
                          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          : "bg-purple-500/10 text-purple-500 border border-purple-500/20"
                    }`}
                  >
                    {item.subject}
                  </span>
                  <span className="text-muted-foreground font-semibold">{item.topic}</span>
                </div>

                {item.highYield && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    <Sparkles className="size-3" /> High Yield
                  </span>
                )}
              </div>

              {/* Formula Title */}
              <h3 className="font-display text-base font-black text-foreground tracking-tight">
                {item.name}
              </h3>

              {/* Formula Display Box */}
              <div className="rounded-2xl border border-brand/20 bg-brand/5 dark:bg-brand/10 p-3.5 font-mono text-xs sm:text-sm font-bold text-foreground leading-relaxed break-words shadow-inner">
                {item.formula}
              </div>

              {/* Practical Notes & Derivation Hints */}
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground font-semibold">Key Takeaway:</strong>{" "}
                {item.notes}
              </p>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-between border-t border-border/60 text-xs">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Verified NTA standard
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleCopy(item)}
                className="h-8 rounded-xl px-3 text-xs font-bold hover:bg-muted text-foreground flex items-center gap-1.5"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" />
                    <span className="text-emerald-500">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5 text-muted-foreground" />
                    <span>Copy Formula</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {filteredFormulas.length === 0 && (
        <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-2">
          <BookOpen className="size-8 mx-auto text-muted-foreground" />
          <h4 className="font-bold text-foreground">No formulas found</h4>
          <p className="text-xs text-muted-foreground">
            Try adjusting your search terms or subject filter.
          </p>
        </div>
      )}
    </div>
  );
}
