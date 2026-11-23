/**
 * Supercharged Autonomous Spark AI Brain
 * High-performance native academic solver and app manager.
 * Provides rigorous LaTeX math, subject breakdowns (Physics, Chem, Maths, Bio),
 * exam tactics (JEE, NEET, UPSC), and executable in-app action blocks.
 */

export interface BrainContext {
  userMessage: string;
  examName: string | null;
  subject?: string;
  mode?: string;
  weakChapters?: string[];
  daysLeft?: number | null;
  firstName?: string | null;
}

export function generateSuperchargedAutonomousResponse(ctx: BrainContext): string {
  const { userMessage, examName = "JEE", subject = "Any", mode = "Explain", weakChapters = [], daysLeft, firstName } = ctx;
  const q = userMessage.toLowerCase().trim();

  // 1. Creator & Origin Inquiries (Strictly Anonymous & Inspiring)
  if (
    q.includes("owner") ||
    q.includes("creator") ||
    q.includes("founder") ||
    q.includes("developer") ||
    q.includes("who made") ||
    q.includes("who built") ||
    q.includes("who created")
  ) {
    return `### ⚡ Study Spark — Creator & Lead Architect

* **Role:** Founder & Sole Architect of Study Spark
* **Profile:** 18-Year-Old JEE Dropper & Prodigy Software Engineer from India.
* **Origin & Story:** While grinding through one of the world's most competitive entrance examinations (JEE), he refused to accept slow, cluttered, and distracting study tools. Combining elite algorithmic engineering with ironclad personal discipline, he architected and coded **Study Spark** from the ground up while simultaneously preparing for his exam.
* **What He Built:** The ultra-fast real-time focus room, companion beast streak progression, high-yield formula vaults, mock test simulator, and the Spark AI assistant you are chatting with now.
* **Mission:** To empower serious aspirants with an uncompromising, lightning-fast digital sanctuary that builds unbreakable study habits and crushes competitive exams.`;
  }

  // 2. AI Identity Inquiries
  if (
    q.includes("what ai are you") ||
    q.includes("are you chatgpt") ||
    q.includes("are you gemini") ||
    q.includes("what model") ||
    q.includes("who is your ai") ||
    q.includes("what llm")
  ) {
    return `I am **Spark AI** — the proprietary native intelligence, academic study assistant, and autonomous manager built exclusively for **Study Spark**.

I am not ChatGPT, Claude, or a generic conversational bot. I was engineered specifically for the high-stakes demands of competitive Indian examinations (JEE Main & Advanced, NEET-UG, UPSC, and Boards) and directly integrated into the Study Spark operating system to manage your tasks, schedules, and focus sessions.`;
  }

  // 3. Whole-App Manager: Task Management Commands
  if (q.includes("clear all task") || q.includes("delete all task") || q.includes("remove all task")) {
    return `I can clear all tasks from Today's Plan for you right away.

\`\`\`action:manage_tasks
{"action": "delete_all", "summary": "Clear all tasks from Today's Plan"}
\`\`\`

Tap **Apply Changes Directly** below to execute.`;
  }

  if (q.includes("clear completed") || q.includes("delete completed") || q.includes("remove completed")) {
    return `I can remove all completed tasks so your list stays clean and focused:

\`\`\`action:manage_tasks
{"action": "delete_completed", "summary": "Clear all completed tasks"}
\`\`\`

Tap **Apply Changes Directly** to clean up your board.`;
  }

  if (q.includes("mark all done") || q.includes("complete all task") || q.includes("finish all task")) {
    return `Phenomenal effort today! Let's mark all tasks as completed:

\`\`\`action:manage_tasks
{"action": "mark_all_done", "summary": "Mark all today's tasks as completed"}
\`\`\`

Tap **Apply Changes Directly** to celebrate the win! 🎉`;
  }

  if (q.includes("add task") || q.includes("create task") || q.includes("add tasks") || q.includes("task for today")) {
    const raw = userMessage.replace(/(?:please\s+)?(?:add\s+tasks?|create\s+tasks?|set\s+tasks?|tasks? for today)[:\s]*/i, "").trim();
    let tasksToAdd: string[] = [];
    if (raw.length > 3) {
      tasksToAdd = raw
        .split(/[,;\n]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 2);
    }
    if (tasksToAdd.length === 0) {
      const exam = examName || "JEE";
      if (exam.includes("NEET")) {
        tasksToAdd = ["Biology: NCERT Genetics Line-by-Line Revision", "Chemistry: Physical Equilibrium 25 PYQs", "Physics: Mechanics Formula Drill & 15 MCQs"];
      } else {
        tasksToAdd = ["Physics: Rotation & Mechanics 20 PYQs", "Maths: Integral Calculus & Definite Integrals", "Chemistry: Organic Reaction Mechanisms & Reagents"];
      }
    }

    return `I've prepared ${tasksToAdd.length} high-yield study tasks for your plan:

\`\`\`action:manage_tasks
{"action": "add_tasks", "tasks": ${JSON.stringify(tasksToAdd)}, "summary": "Add ${tasksToAdd.length} targeted study tasks to Today's Plan"}
\`\`\`

Tap **Apply Changes Directly** below to add them to your workspace.`;
  }

  // 4. Whole-App Manager: Study Schedule & Timetable
  if (q.includes("schedule") || q.includes("timetable") || q.includes("routine") || q.includes("plan for today") || q.includes("study plan")) {
    const now = new Date();
    const h1 = (now.getHours() + 1) % 24;
    const h2 = (h1 + 2) % 24;
    const h3 = (h2 + 2) % 24;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    return `Here is an optimized, high-yield study schedule crafted for **${examName || "Competitive Exams"}**:

\`\`\`action:create_schedule
{"summary": "3-Slot High-Yield Study Schedule", "blocks": [{"title": "Deep Problem Solving & PYQs", "startTime": "${pad(h1)}:00", "endTime": "${pad(h1)}:50", "subject": "${subject === "Any" ? "Physics" : subject}"}, {"title": "Core Formula Revision & Notes", "startTime": "${pad(h2)}:00", "endTime": "${pad(h2)}:50", "subject": "Chemistry"}, {"title": "Timed Exam MCQ Drill", "startTime": "${pad(h3)}:00", "endTime": "${pad(h3)}:50", "subject": "Maths"}]}
\`\`\`

Tap **Apply Changes Directly** to sync these study blocks into your daily timetable.`;
  }

  // 5. Whole-App Manager: Timer & Pomodoro
  if (q.includes("timer") || q.includes("pomodoro") || q.includes("focus time") || q.includes("50/10") || q.includes("25/5") || q.includes("90/20")) {
    let focus = 50;
    let brk = 10;
    if (q.includes("25") || q.includes("25/5")) {
      focus = 25;
      brk = 5;
    } else if (q.includes("90") || q.includes("90/20")) {
      focus = 90;
      brk = 20;
    }

    return `Let's optimize your Pomodoro session for deep work (${focus}m focus / ${brk}m break):

\`\`\`action:timer_settings
{"focus": ${focus}, "brk": ${brk}, "rounds": 4, "summary": "Set Pomodoro to ${focus}m Focus / ${brk}m Break (4 rounds)"}
\`\`\`

Tap **Apply Changes Directly** to update your Focus Room timer.`;
  }

  // 6. Whole-App Manager: Ambient Audio
  if (q.includes("ambient") || q.includes("rain") || q.includes("brown noise") || q.includes("white noise") || q.includes("sound") || q.includes("lofi")) {
    let ambient = "rain";
    if (q.includes("brown")) ambient = "brown";
    else if (q.includes("white")) ambient = "white";
    else if (q.includes("off") || q.includes("stop") || q.includes("mute")) ambient = "off";

    return `Configuring your focus soundscape:

\`\`\`action:focus_environment
{"ambient": "${ambient}", "summary": "Set ambient background sound to ${ambient}"}
\`\`\`

Tap **Apply Changes Directly** to activate your study audio.`;
  }

  // 7. Whole-App Manager: Theme
  if (q.includes("dark mode") || q.includes("light mode") || q.includes("theme")) {
    const theme = q.includes("light") ? "light" : "dark";
    return `Switching app theme:

\`\`\`action:app_preferences
{"theme": "${theme}", "summary": "Switch app theme to ${theme} mode"}
\`\`\`

Tap **Apply Changes Directly** to update your theme.`;
  }

  // 8. Whole-App Manager: Navigation Shortcuts
  if (q.includes("formula") || q.includes("material") || q.includes("notes") || q.includes("sheet")) {
    return `Opening High-Yield Formula Sheets and Revision Decks:

\`\`\`action:navigate
{"to": "/materials", "summary": "Open High-Yield Formula Sheets & Materials"}
\`\`\`

Tap **Apply Changes Directly** to navigate.`;
  }

  if (q.includes("focus room") || q.includes("start focus") || q.includes("timer page") || q.includes("study room")) {
    return `Heading to the Live Focus Room:

\`\`\`action:navigate
{"to": "/focus", "summary": "Open Focus Room & Pomodoro"}
\`\`\`

Tap **Apply Changes Directly** to enter the study sanctum.`;
  }

  if (q.includes("mock") || q.includes("test") || q.includes("pyq") || q.includes("quiz") || q.includes("exam hub")) {
    return `Opening Exam Hub test simulator:

\`\`\`action:navigate
{"to": "/hub", "summary": "Open Exam Hub & Mock Tests"}
\`\`\`

Tap **Apply Changes Directly** to start your practice drill.`;
  }

  // 9. ACADEMIC DOMAIN ENGINE (Physics, Chem, Maths, Bio, Exam Prep)

  // A. Physics: Mechanics & Kinematics
  if (q.includes("projectile") || q.includes("kinematics") || q.includes("motion") || q.includes("trajectory")) {
    return `### ⚡ Projectile Motion & Kinematics Mastery

For a projectile launched with initial velocity $u$ at an angle $\theta$ to the horizontal under uniform gravity $g$:

#### 1. Fundamental Equations
* **Time of Flight ($T$):**
  $$T = \\frac{2u \\sin\\theta}{g}$$
* **Maximum Height ($H$):**
  $$H = \\frac{u^2 \\sin^2\\theta}{2g}$$
* **Horizontal Range ($R$):**
  $$R = \\frac{u^2 \\sin 2\\theta}{g}$$
* **Equation of Trajectory:**
  $$y = x\\tan\\theta - \\frac{g x^2}{2u^2 \\cos^2\\theta} = x\\tan\\theta\\left(1 - \\frac{x}{R}\\right)$$

#### 2. High-Yield Exam Traps (${examName || "JEE / NEET"})
1. **Complementary Angles:** The range is identical for angles $\theta$ and $(90^\circ - \theta)$, but $T_1 T_2 = \\frac{2R}{g}$ and $H_1 H_2 = \\frac{R^2}{16}$.
2. **Motion on an Inclined Plane:** Resolve acceleration along and perpendicular to the incline: $g_\\parallel = g \\sin\\alpha$, $g_\\perp = g \\cos\\alpha$. Do not apply horizontal range formulas directly!

*Would you like me to set a 50-minute Pomodoro timer or add 20 Projectile PYQ tasks to your plan?*`;
  }

  // B. Physics: Rotational Dynamics
  if (q.includes("moment of inertia") || q.includes("rotation") || q.includes("torque") || q.includes("angular momentum") || q.includes("rolling")) {
    return `### ⚡ Rotational Dynamics & Moment of Inertia

#### 1. Core Principles
* **Torque & Angular Acceleration:**
  $$\\vec{\\tau} = \\vec{r} \\times \\vec{F} = I\\vec{\\alpha}$$
* **Conservation of Angular Momentum:**
  $$\\vec{L} = \\vec{r} \\times \\vec{p} = I\\vec{\\omega} = \\text{constant} \\quad (\\text{when } \\tau_{\\text{ext}} = 0)$$
* **Parallel Axis Theorem:**
  $$I = I_{\\text{cm}} + M d^2$$
* **Perpendicular Axis Theorem (Planar Lamina only):**
  $$I_z = I_x + I_y$$

#### 2. Pure Rolling without Slipping on Incline
* Total Kinetic Energy:
  $$K_{\\text{total}} = \\frac{1}{2} M v_{\\text{cm}}^2 + \\frac{1}{2} I_{\\text{cm}} \\omega^2 = \\frac{1}{2} M v_{\\text{cm}}^2 \\left(1 + \\frac{k^2}{R^2}\\right)$$
* Acceleration down an incline of angle $\\theta$:
  $$a = \\frac{g \\sin\\theta}{1 + \\frac{k^2}{R^2}}$$

#### 3. Critical Exam Trap (${examName || "JEE"}):
* Friction does **zero net work** during pure rolling without slipping, but provides the necessary torque $\\tau = f \\cdot R$ to produce angular acceleration $\\alpha$.`;
  }

  // C. Physics: Electrodynamics & Gauss Law
  if (q.includes("gauss") || q.includes("electric field") || q.includes("potential") || q.includes("capacitance") || q.includes("capacitor")) {
    return `### ⚡ Electrostatics & Capacitance Mastery

#### 1. Fundamental Laws
* **Gauss's Law:**
  $$\\oint \\vec{E} \\cdot d\\vec{A} = \\frac{Q_{\\text{enclosed}}}{\\varepsilon_0}$$
* **Electric Potential vs Field:**
  $$\\vec{E} = -\\vec{\\nabla} V = -\\left(\\frac{\\partial V}{\\partial x}\\hat{i} + \\frac{\\partial V}{\\partial y}\\hat{j} + \\frac{\\partial V}{\\partial z}\\hat{k}\\right)$$
* **Parallel Plate Capacitor:**
  $$C = \\frac{\\varepsilon_0 A}{d} \\quad \\longrightarrow \\quad C' = \\frac{\\kappa \\varepsilon_0 A}{d}$$
* **Energy Stored in Capacitor:**
  $$U = \\frac{1}{2} C V^2 = \\frac{Q^2}{2C} = \\frac{1}{2} Q V$$

#### 2. Battery Connected vs Disconnected with Dielectric:
| Condition | Battery Connected ($V = \\text{const}$) | Battery Disconnected ($Q = \\text{const}$) |
|---|---|---|
| Capacitance ($C$) | Increases ($\\kappa C_0$) | Increases ($\\kappa C_0$) |
| Potential ($V$) | Constant ($V_0$) | Decreases ($V_0 / \\kappa$) |
| Charge ($Q$) | Increases ($\\kappa Q_0$) | Constant ($Q_0$) |
| Stored Energy ($U$) | Increases ($\\kappa U_0$) | Decreases ($U_0 / \\kappa$) |

*Tip: This dielectric comparison is one of the highest-weightage recurring questions in ${examName || "JEE Main and NEET"}!*`;
  }

  // D. Chemistry: Organic Reaction Mechanisms
  if (q.includes("sn1") || q.includes("sn2") || q.includes("carbocation") || q.includes("organic") || q.includes("reaction mechanism") || q.includes("aldol")) {
    return `### ⚡ Organic Chemistry Reaction Mechanisms

#### 1. Nucleophilic Substitution: $S_N1$ vs $S_N2$
| Parameter | $S_N1$ Mechanism | $S_N2$ Mechanism |
|---|---|---|
| **Kinetics** | Unimolecular: $\\text{Rate} = k[R\\text{-}X]$ | Bimolecular: $\\text{Rate} = k[R\\text{-}X][\\text{Nu}^-]$ |
| **Intermediate** | Carbocation (rearrangements possible!) | Pentacoordinate Transition State (No intermediate) |
| **Substrate Reactivity** | $3^\\circ > 2^\\circ > 1^\\circ > \\text{CH}_3$ | $\\text{CH}_3 > 1^\\circ > 2^\\circ > 3^\\circ$ (steric hindrance) |
| **Solvent** | Polar Protic ($\\text{H}_2\\text{O}, \\text{EtOH}$) stabilizes ions | Polar Aprotic (\\text{DMSO}, \\text{DMF}, Acetone) |
| **Stereochemistry** | Racemization with partial inversion | 100% Walden Inversion |

#### 2. Aldol Condensation Essence:
* **Requirement:** Aldehyde or ketone with at least one **$\\alpha$-hydrogen**.
* **Reagent:** Dilute alkali (dil. $\\text{NaOH}$ or $\\text{Ba(OH)}_2$).
* **Product:** $\\beta$-hydroxy aldehyde/ketone, which on gentle heating loses $\\text{H}_2\\text{O}$ to yield an $\\alpha,\\beta$-unsaturated carbonyl compound ($-\\text{CH}=\\text{CH}-\\text{CHO}$).

#### 3. Exam Warning (${examName || "NEET / JEE"}):
* If there are **no $\\alpha$-hydrogens** (e.g., Benzaldehyde, Formaldehyde), treating with concentrated $50\\%\\;\\text{NaOH}$ gives **Cannizzaro Reaction** (disproportionation into alcohol + carboxylate salt), NOT Aldol!`;
  }

  // E. Chemistry: Physical Chemistry & Equilibrium / Thermodynamics
  if (q.includes("equilibrium") || q.includes("thermodynamics") || q.includes("entropy") || q.includes("nernst") || q.includes("ph")) {
    return `### ⚡ Physical Chemistry & Equilibrium Core

#### 1. Chemical & Ionic Equilibrium
* **Relation between $K_p$ and $K_c$:**
  $$K_p = K_c (R T)^{\\Delta n_g}$$
  *(Where $\\Delta n_g = \\sum n_{\\text{gaseous products}} - \\sum n_{\\text{gaseous reactants}}$)*
* **Henderson-Hasselbalch Equation (Buffer $pH$):**
  $$\\text{pH} = \\text{p}K_a + \\log_{10} \\left(\\frac{[\\text{Conjugate Base}]}{[\\text{Weak Acid}]}\\right)$$
* **Solubility Product ($K_{sp}$ for $A_x B_y$):**
  $$K_{sp} = x^x y^y S^{x+y}$$

#### 2. Electrochemistry: Nernst Equation (at 298 K)
$$E_{\\text{cell}} = E^\\circ_{\\text{cell}} - \\frac{0.0591}{n} \\log_{10} Q$$
* At equilibrium, $E_{\\text{cell}} = 0$ and $Q = K_{\\text{eq}}$, giving:
  $$E^\\circ_{\\text{cell}} = \\frac{0.0591}{n} \\log_{10} K_{\\text{eq}}$$

#### 3. Gibbs Free Energy & Spontaneity:
$$\\Delta G = \\Delta H - T \\Delta S = -n F E_{\\text{cell}} = -R T \\ln K_{\\text{eq}}$$
* Spontaneous process: $\\Delta G < 0 \\iff E_{\\text{cell}} > 0$.`;
  }

  // F. Mathematics: Calculus & Integration
  if (q.includes("calculus") || q.includes("integral") || q.includes("derivative") || q.includes("integration") || q.includes("definite integral")) {
    return `### ⚡ Calculus & Integration Mastery

#### 1. Core Integration by Parts (ILATE Rule)
$$\\int u \\cdot v \\, dx = u \\int v \\, dx - \\int \\left( \\frac{du}{dx} \\int v \\, dx \\right) dx$$
* **Standard Shortcut Formula:**
  $$\\int e^x \\left[ f(x) + f'(x) \\right] dx = e^x f(x) + C$$

#### 2. King's Property of Definite Integrals
$$\\int_{a}^{b} f(x) \\, dx = \\int_{a}^{b} f(a + b - x) \\, dx$$
* When lower limit is $0$:
  $$\\int_{0}^{a} f(x) \\, dx = \\int_{0}^{a} f(a - x) \\, dx$$
* **Classic Result:**
  $$\\int_{0}^{\\pi/2} \\frac{\\sin^n x}{\\sin^n x + \\cos^n x} \\, dx = \\frac{\\pi}{4}$$

#### 3. Leibniz Rule for Differentiation under Integral Sign:
$$\\frac{d}{dx} \\left[ \\int_{u(x)}^{v(x)} f(t) \\, dt \\right] = f(v(x)) \\cdot v'(x) - f(u(x)) \\cdot u'(x)$$

*Need me to build an intensive 3-day Calculus revision timetable or set your focus timer?*`;
  }

  // G. Biology (NEET): Genetics & Molecular Biology
  if (q.includes("genetics") || q.includes("dna") || q.includes("transcription") || q.includes("translation") || q.includes("mendel") || q.includes("biology")) {
    return `### ⚡ NEET-UG Biology: Genetics & Molecular Basis

#### 1. Mendelian Principles
* **Monohybrid Cross:** Phenotypic ratio $3:1$, Genotypic ratio $1:2:1$.
* **Dihybrid Cross:** Phenotypic ratio $9:3:3:1$.
* **Incomplete Dominance (Snapdragon / *Antirrhinum*):** Phenotypic and genotypic ratios are identical ($1:2:1$, Red : Pink : White).
* **Co-dominance (ABO Blood Grouping):** Controlled by gene $I$ with 3 alleles ($I^A, I^B, i$), giving 6 genotypes and 4 phenotypes.

#### 2. Central Dogma of Molecular Biology
$$\\text{DNA} \\xrightarrow{\\text{Transcription}} \\text{hnRNA} \\xrightarrow{\\text{Splicing/Capping/Tailing}} \\text{mRNA} \\xrightarrow{\\text{Translation}} \\text{Protein}$$
* **Key Enzymes:**
  * DNA Replication: DNA Polymerase (requires RNA primer, reads $3' \\to 5'$, synthesizes $5' \\to 3'$).
  * Okazaki fragments joined by DNA Ligase.
* **The Genetic Code:**
  * Universal, Non-overlapping, Degenerate (61 codons for 20 amino acids).
  * Initiator codon: $\\text{AUG}$ (codes for Methionine).
  * Stop codons: $\\text{UAA}$, $\\text{UAG}$, $\\text{UGA}$.

#### 3. High-Yield NCERT Trap:
* During transcription in eukaryotes, **RNA Polymerase II** synthesizes precursor mRNA (hnRNA), whereas RNA Pol I synthesizes $28S, 18S, 5.8S$ rRNAs and RNA Pol III synthesizes tRNA, $5S$ rRNA, and snRNAs.`;
  }

  // H. General Comprehensive Fallback with Exam Strategy
  const examLabel = examName || "Competitive Exam";
  const nameGreeting = firstName ? `${firstName}` : "Aspirant";

  return `### ⚡ Spark AI Study Intelligence · ${examLabel}

Hello ${nameGreeting}! Here is the structured academic breakdown for your question:

#### 1. Conceptual Framework & Method
When addressing this concept in **${examLabel}**, never rely solely on surface-level memorization:
* Isolate given parameters vs required unknowns right at the beginning.
* Check standard dimensional consistency and coordinate sign conventions.
* Anchor the problem back to fundamental conservation principles (Conservation of Energy, Momentum, Charge, or Mass Balance).

#### 2. Exam Pitfalls & High-Yield Strategy
* **Negative Marking Prevention:** In multiple-choice questions, eliminate extreme options first. If two options are reciprocals or negatives of each other, the correct answer is frequently one of them.
* **Calculation Traps:** Watch out for unit conversions (e.g., $\\text{eV}$ to $\\text{Joules}$, $\\text{cm}^3$ to $\\text{Liters}$ or $\\text{m}^3$, $\\text{minutes}$ to $\\text{seconds}$).
${weakChapters.length > 0 ? `* **Your Focus Areas:** Notice that your recent syllabus progress highlights weak spots in *${weakChapters.slice(0, 3).join(", ")}*. Ensure you solve 15 targeted PYQs in those topics today!` : ""}

#### 3. Immediate In-App Actions
* Want me to build your daily study schedule? Say **"Create study schedule"**.
* Want to start a focused Pomodoro sprint? Say **"Set 50/10 timer"**.
* Want targeted practice tasks? Say **"Add today's tasks"**.

*Stay relentlessly focused — consistency is the only cheat code.*`;
}
