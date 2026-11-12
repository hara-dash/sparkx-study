// Editable syllabus templates: exam -> subject -> class level (0 = unified/non-school, 11, 12) -> chapters.
// chapter_key is stable — never change it once users have rated a chapter.

export type ExamKey =
  | "jee"
  | "neet"
  | "upsc"
  | "gate"
  | "cat"
  | "clat"
  | "ssc"
  | "cuet"
  | "bitsat"
  | "nda"
  | "ca";

export type ClassLevel = 0 | 11 | 12;
export type Chapter = { key: string; title: string; note?: string; custom?: boolean; id?: string };
export type Subject = { key: string; name: string; classes: Record<ClassLevel, Chapter[]> };

const slug = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function subject(
  exam: ExamKey,
  name: string,
  c11: string[],
  c12: string[],
  notes: Record<string, string> = {},
  c0: string[] = []
): Subject {
  const key = slug(name);
  const mk = (lvl: ClassLevel) => (t: string): Chapter => ({
    key: `${exam}.${key}.${lvl}.${slug(t)}`,
    title: t,
    ...(notes[t] ? { note: notes[t] } : {}),
  });
  return {
    key,
    name,
    classes: {
      0: c0.map(mk(0)),
      11: c11.map(mk(11)),
      12: c12.map(mk(12)),
    },
  };
}

function unifiedSubject(
  exam: ExamKey,
  name: string,
  chapters: string[],
  notes: Record<string, string> = {}
): Subject {
  return subject(exam, name, [], [], notes, chapters);
}

const JEE_NOTES: Record<string, string> = {
  "p-Block Elements": "NTA updated: Group 13–18 general trends & selected properties",
};

const NEET_NOTES: Record<string, string> = {
  "p-Block Elements": "NMC/NTA updated: Group 13–18 general trends & properties",
  "Experimental Skills": "NMC Unit 20: Vernier, screw gauge, meter bridge, Ohm's law & optics",
  "Principles Related to Practical Chemistry": "NMC Unit 20: Salt analysis, functional groups & titrations",
};

export const SYLLABUS: Record<ExamKey, { name: string; authority: string; subjects: Subject[] }> = {
  // ── 1. JEE Main (NTA Rationalized Latest Syllabus) ───────────────────
  jee: {
    name: "JEE Main",
    authority: "NTA",
    subjects: [
      subject(
        "jee",
        "Physics",
        [
          "Units and Dimensions",
          "Errors in Measurement",
          "Motion in One Dimension",
          "Motion in Two Dimensions",
          "Relative Motion",
          "Laws of Motion",
          "Friction",
          "Work, Energy and Power",
          "Circular Motion",
          "Center of Mass and Collisions",
          "Rotational Motion",
          "Gravitation",
          "Mechanical Properties of Solids",
          "Mechanical Properties of Fluids",
          "Thermal Properties of Matter",
          "Thermodynamics",
          "Kinetic Theory of Gases",
          "Oscillations",
          "Waves and Sound",
        ],
        [
          "Electrostatics",
          "Capacitors",
          "Current Electricity",
          "Magnetic Effects of Current",
          "Magnetism and Matter",
          "Electromagnetic Induction",
          "Alternating Current",
          "Electromagnetic Waves",
          "Ray Optics",
          "Wave Optics",
          "Dual Nature of Matter",
          "Atoms",
          "Nuclei",
          "Semiconductors",
          "Experimental Physics",
        ]
      ),
      subject(
        "jee",
        "Chemistry",
        [
          "Some Basic Concepts of Chemistry",
          "Atomic Structure",
          "Periodic Table and Periodicity",
          "Chemical Bonding",
          "Thermodynamics",
          "Chemical Equilibrium",
          "Ionic Equilibrium",
          "Redox Reactions",
          "General Organic Chemistry",
          "Purification and Characterisation of Organic Compounds",
          "Hydrocarbons",
          "Isomerism",
        ],
        [
          "Solutions",
          "Electrochemistry",
          "Chemical Kinetics",
          "d and f Block Elements",
          "Coordination Compounds",
          "p-Block Elements",
          "Haloalkanes and Haloarenes",
          "Alcohols, Phenols and Ethers",
          "Aldehydes and Ketones",
          "Carboxylic Acids",
          "Amines",
          "Biomolecules",
          "Qualitative Analysis",
        ],
        JEE_NOTES
      ),
      subject(
        "jee",
        "Mathematics",
        [
          "Sets, Relations and Functions",
          "Complex Numbers",
          "Quadratic Equations",
          "Sequences and Series",
          "Permutations and Combinations",
          "Binomial Theorem",
          "Straight Lines",
          "Circles",
          "Parabola",
          "Ellipse",
          "Hyperbola",
          "Trigonometry",
          "Inverse Trigonometric Functions",
        ],
        [
          "Limits, Continuity and Differentiability",
          "Application of Derivatives",
          "Indefinite Integration",
          "Definite Integration",
          "Area Under Curves",
          "Differential Equations",
          "Matrices and Determinants",
          "Vector Algebra",
          "Three Dimensional Geometry",
          "Probability",
          "Statistics",
        ]
      ),
    ],
  },

  // ── 2. NEET UG (NMC UGMEB / NTA Latest 50-Unit Syllabus) ─────────────
  neet: {
    name: "NEET UG",
    authority: "NMC / NTA",
    subjects: [
      subject(
        "neet",
        "Physics",
        [
          "Units and Measurements",
          "Motion in a Straight Line",
          "Motion in a Plane",
          "Laws of Motion",
          "Work, Energy and Power",
          "System of Particles and Rotational Motion",
          "Gravitation",
          "Mechanical Properties of Solids",
          "Mechanical Properties of Fluids",
          "Thermal Properties of Matter",
          "Thermodynamics",
          "Kinetic Theory",
          "Oscillations",
          "Waves",
        ],
        [
          "Electric Charges and Fields",
          "Electrostatic Potential and Capacitance",
          "Current Electricity",
          "Moving Charges and Magnetism",
          "Magnetism and Matter",
          "Electromagnetic Induction",
          "Alternating Current",
          "Electromagnetic Waves",
          "Ray Optics and Optical Instruments",
          "Wave Optics",
          "Dual Nature of Radiation and Matter",
          "Atoms",
          "Nuclei",
          "Semiconductor Electronics",
          "Experimental Skills",
        ],
        NEET_NOTES
      ),
      subject(
        "neet",
        "Chemistry",
        [
          "Some Basic Concepts of Chemistry",
          "Structure of Atom",
          "Classification of Elements and Periodicity in Properties",
          "Chemical Bonding and Molecular Structure",
          "Thermodynamics",
          "Equilibrium",
          "Redox Reactions",
          "Purification and Characterisation of Organic Compounds",
          "Organic Chemistry: Some Basic Principles and Techniques",
          "Hydrocarbons",
        ],
        [
          "Solutions",
          "Electrochemistry",
          "Chemical Kinetics",
          "The d- and f-Block Elements",
          "Coordination Compounds",
          "p-Block Elements",
          "Haloalkanes and Haloarenes",
          "Alcohols, Phenols and Ethers",
          "Aldehydes, Ketones and Carboxylic Acids",
          "Amines",
          "Biomolecules",
          "Principles Related to Practical Chemistry",
        ],
        NEET_NOTES
      ),
      subject(
        "neet",
        "Botany",
        [
          "The Living World",
          "Biological Classification",
          "Plant Kingdom",
          "Morphology of Flowering Plants",
          "Anatomy of Flowering Plants",
          "Cell: The Unit of Life",
          "Cell Cycle and Cell Division",
          "Photosynthesis in Higher Plants",
          "Respiration in Plants",
          "Plant Growth and Development",
        ],
        [
          "Sexual Reproduction in Flowering Plants",
          "Principles of Inheritance and Variation",
          "Molecular Basis of Inheritance",
          "Organisms and Populations",
          "Ecosystem",
          "Biodiversity and Conservation",
        ]
      ),
      subject(
        "neet",
        "Zoology",
        [
          "Animal Kingdom",
          "Structural Organisation in Animals",
          "Biomolecules",
          "Breathing and Exchange of Gases",
          "Body Fluids and Circulation",
          "Excretory Products and their Elimination",
          "Locomotion and Movement",
          "Neural Control and Coordination",
          "Chemical Coordination and Integration",
        ],
        [
          "Human Reproduction",
          "Reproductive Health",
          "Evolution",
          "Human Health and Disease",
          "Microbes in Human Welfare",
          "Biotechnology: Principles and Processes",
          "Biotechnology and its Applications",
        ]
      ),
    ],
  },

  // ── 3. UPSC CSE (Union Public Service Commission) ────────────────────
  upsc: {
    name: "UPSC CSE",
    authority: "UPSC",
    subjects: [
      unifiedSubject("upsc", "Prelims GS I", [
        "Current Events of National and International Importance",
        "History of India and Indian National Movement",
        "Indian and World Geography (Physical, Social & Economic)",
        "Indian Polity, Constitution, Panchayati Raj & Public Policy",
        "Economic and Social Development, Poverty & Demographics",
        "Environmental Ecology, Biodiversity and Climate Change",
        "General Science",
      ]),
      unifiedSubject("upsc", "Prelims CSAT (II)", [
        "Reading Comprehension",
        "Interpersonal and Communication Skills",
        "Logical Reasoning and Analytical Ability",
        "Decision Making and Problem Solving",
        "General Mental Ability",
        "Basic Numeracy (Class X Level)",
        "Data Interpretation (Charts, Graphs & Tables)",
      ]),
      unifiedSubject("upsc", "Mains GS I", [
        "Indian Culture: Art Forms, Literature and Architecture",
        "Modern Indian History (Mid-18th Century to Present)",
        "Indian Freedom Struggle & Key Contributors",
        "Post-Independence Consolidation and Reorganization",
        "World History (Industrial Revolution, World Wars & Colonization)",
        "Indian Society, Diversity, Women, Urbanization & Globalization",
        "World Physical Geography, Resources & Geophysical Phenomena",
      ]),
      unifiedSubject("upsc", "Mains GS II", [
        "Indian Constitution: Evolution, Features, Amendments & Basic Structure",
        "Union & State Legislatures: Structure, Functioning & Privileges",
        "Federalism, Separation of Powers & Dispute Redressal",
        "Judiciary, Constitutional, Statutory & Regulatory Bodies",
        "Governance, Transparency, E-Governance & Citizen Charters",
        "Welfare Schemes, Health, Education & Social Justice",
        "India and Its Neighbourhood & International Relations",
      ]),
      unifiedSubject("upsc", "Mains GS III", [
        "Indian Economy, Planning, Inclusive Growth & Budgeting",
        "Agriculture, Cropping Patterns, Irrigation & Food Processing",
        "Land Reforms, Liberalization & Infrastructure Investment Models",
        "Science & Technology: IT, Space, Robotics, Nano & Biotech",
        "Environmental Conservation, Pollution & EIA",
        "Disaster and Disaster Management",
        "Internal Security, Border Management & Cyber Security",
      ]),
      unifiedSubject("upsc", "Mains GS IV (Ethics)", [
        "Ethics and Human Interface & Human Values",
        "Attitude, Moral & Political Attitudes and Persuasion",
        "Civil Service Aptitude, Integrity, Impartiality & Empathy",
        "Emotional Intelligence in Administration and Governance",
        "Contributions of Moral Thinkers and Philosophers",
        "Public Administration Ethics, Dilemmas & Corporate Governance",
        "Probity in Governance, RTI, Citizen Charters & Case Studies",
      ]),
      unifiedSubject("upsc", "Essay & Optional", [
        "Essay Paper (Philosophical & Socio-Economic Essays)",
        "Optional Subject Paper I",
        "Optional Subject Paper II",
        "Qualifying Paper A (Indian Language) & Paper B (English)",
      ]),
    ],
  },

  // ── 4. GATE CS & IT (IIT Guwahati / IISc) ────────────────────────────
  gate: {
    name: "GATE CS & IT",
    authority: "IIT / IISc",
    subjects: [
      unifiedSubject("gate", "General Aptitude", [
        "Verbal Aptitude: Grammar, Sentence Completion & Deduction",
        "Quantitative Aptitude: Numeracy & Data Interpretation",
        "Analytical Aptitude: Logic, Induction & Deduction",
        "Spatial Aptitude: Rotation, Folding & Pattern Transformation",
      ]),
      unifiedSubject("gate", "Engg Mathematics", [
        "Propositional and First-Order Logic",
        "Sets, Relations, Functions, Partial Orders & Lattices",
        "Monoids, Groups & Graph Theory (Connectivity, Matching, Coloring)",
        "Combinatorics: Counting, Recurrences & Generating Functions",
        "Linear Algebra: Matrices, Determinants, Eigenvalues & LU",
        "Calculus: Limits, Continuity, Maxima/Minima & Integration",
        "Probability, Distributions, Conditional Probability & Bayes Theorem",
      ]),
      unifiedSubject("gate", "Systems & Architecture", [
        "Digital Logic: Boolean Algebra & Minimization",
        "Combinational & Sequential Circuits and Number Representation",
        "Machine Instructions, Addressing Modes, ALU & Control Unit",
        "Instruction Pipelining & Pipeline Hazards",
        "Memory Hierarchy: Cache, Main Memory & I/O (Interrupt, DMA)",
        "Operating Systems: Processes, Threads, IPC & Synchronization",
        "Deadlock, CPU/I/O Scheduling, Virtual Memory & File Systems",
      ]),
      unifiedSubject("gate", "DSA & Algorithms", [
        "Programming in C and Recursion",
        "Arrays, Stacks, Queues & Linked Lists",
        "Trees, Binary Search Trees, Binary Heaps & Graphs",
        "Asymptotic Complexity, Searching, Sorting & Hashing",
        "Greedy Algorithms, Dynamic Programming & Divide-and-Conquer",
        "Graph Traversals, Minimum Spanning Trees & Shortest Paths",
      ]),
      unifiedSubject("gate", "Theory & Compilers", [
        "Regular Expressions and Finite Automata",
        "Context-Free Grammars and Push-Down Automata",
        "Pumping Lemma, Turing Machines & Undecidability",
        "Lexical Analysis, Parsing & Syntax-Directed Translation",
        "Runtime Environments & Intermediate Code Generation",
        "Local Optimization & Data Flow Analyses",
      ]),
      unifiedSubject("gate", "Databases & Networks", [
        "ER-Model, Relational Algebra, Tuple Calculus & SQL",
        "Integrity Constraints, Normal Forms, B/B+ Trees & Transactions",
        "OSI & TCP/IP Layers, Framing, Error & Flow Control",
        "Ethernet, Switching, IPv4/IPv6 & Routing Algorithms",
        "TCP, UDP, Congestion Control & Application Layer (DNS, HTTP)",
        "Wi-Fi Basics & Network Security (Firewalls, Cryptography)",
      ]),
    ],
  },

  // ── 5. CAT (IIMs) ────────────────────────────────────────────────────
  cat: {
    name: "CAT (IIM)",
    authority: "IIMs",
    subjects: [
      unifiedSubject("cat", "VARC", [
        "Reading Comprehension: Philosophy, Psychology & Social Sciences",
        "Reading Comprehension: Economics, Politics & Science Passages",
        "RC Question Types: Inference, Central Idea, Tone & Application",
        "Verbal Ability: Para-Jumbles (TITA & MCQ)",
        "Verbal Ability: Para-Summary",
        "Verbal Ability: Odd-One-Out",
        "Verbal Ability: Paragraph & Sentence Completion",
      ]),
      unifiedSubject("cat", "DILR", [
        "Tables, Bar Graphs, Line Graphs & Pie Charts",
        "Mixed Graphs, Caselets & Missing Data Sets",
        "Linear, Circular & Multi-Row Seating Arrangements",
        "Games and Tournaments (Knockout & Round-Robin)",
        "Scheduling, Calendars & Clocks",
        "Routes, Networks & Quantitative Reasoning",
        "Venn Diagrams & Max-Min Optimization",
        "Blood Relations & Binary Logic",
      ]),
      unifiedSubject("cat", "Quantitative Ability", [
        "Percentages, Profit, Loss and Discount",
        "Simple and Compound Interest",
        "Ratio, Proportion, Partnership, Averages & Alligation",
        "Time, Speed, Distance, Boats & Streams",
        "Time and Work, Pipes and Cisterns",
        "Linear and Quadratic Equations",
        "Logarithms, Indices, Inequalities and Modulus",
        "Functions, Graphs, Sequences and Series (AP, GP, HP)",
        "Geometry: Lines, Triangles, Circles & Polygons",
        "Coordinate Geometry and 2D/3D Mensuration",
        "Permutations, Combinations and Probability",
        "Number System: Divisibility, Remainders, HCF/LCM & Factors",
      ]),
    ],
  },

  // ── 6. CLAT UG (Consortium of NLUs) ──────────────────────────────────
  clat: {
    name: "CLAT UG",
    authority: "Consortium of NLUs",
    subjects: [
      unifiedSubject("clat", "English Language", [
        "Main Point, Arguments & Viewpoints in Passages",
        "Inferences and Conclusions from Fiction & Non-Fiction",
        "Summarizing, Comparing & Contrasting Arguments",
        "Vocabulary, Idioms and Figures of Speech in Context",
      ]),
      unifiedSubject("clat", "Current Affairs & GK", [
        "Contemporary National and International Events",
        "Arts, Culture and Historical Events of Significance",
        "Statutory Policies, Governance & Environment News",
        "Background General & Legal Awareness from News",
      ]),
      unifiedSubject("clat", "Legal Reasoning", [
        "Applying Legal Principles to Hypothetical Fact Scenarios",
        "Law of Torts & Negligence Principles",
        "Law of Contracts & Obligations",
        "Criminal Law Principles",
        "Constitutional Law, Fundamental Rights & Public Policy",
        "Intellectual Property & Contemporary Legislative Updates",
      ]),
      unifiedSubject("clat", "Logical Reasoning", [
        "Identifying Premises, Conclusions & Argument Structure",
        "Strengthening and Weakening Arguments",
        "Hidden Assumptions, Inferences & Analogies",
        "Syllogisms, Statement-Assumptions & Courses of Action",
      ]),
      unifiedSubject("clat", "Quantitative Techniques", [
        "Data Interpretation from Text, Graphs, Pie Charts & Tables",
        "Ratios, Proportions, Percentages & Averages",
        "Profit & Loss, Simple & Compound Interest",
        "Time, Work, Speed & Distance (Class X Level)",
      ]),
    ],
  },

  // ── 7. SSC CGL (Staff Selection Commission) ──────────────────────────
  ssc: {
    name: "SSC CGL",
    authority: "SSC",
    subjects: [
      unifiedSubject("ssc", "Reasoning", [
        "Semantic, Symbolic & Figural Analogy and Classification",
        "Number & Figural Series and Missing Numbers",
        "Coding-Decoding, Word Building & Numerical Operations",
        "Venn Diagrams, Syllogism & Statement Inferences",
        "Blood Relations, Direction Sense & Seating Arrangement",
        "Space Orientation, Paper Folding, Mirror & Embedded Figures",
      ]),
      unifiedSubject("ssc", "General Awareness", [
        "Indian History, Culture & Freedom Struggle",
        "Geography of India and Neighbouring Countries",
        "Indian Polity, Constitution & Governance",
        "Indian Economy, Banking & Five-Year/Budget Scene",
        "General Science: Physics, Chemistry & Biology Basics",
        "Environment, Scientific Research & Current Affairs",
      ]),
      unifiedSubject("ssc", "Quantitative Aptitude", [
        "Number System, Decimals, Fractions & Simplification",
        "Percentage, Ratio, Proportion & Partnership",
        "Averages, Mixture and Alligation",
        "Profit, Loss, Discount, Simple & Compound Interest",
        "Time, Work, Pipes, Time, Speed & Distance",
        "Algebraic Identities, Surds & Linear Equations",
        "Geometry: Triangles, Congruence, Similarity & Circles",
        "Mensuration: Prisms, Cones, Cylinders, Spheres & Pyramids",
        "Trigonometry, Standard Identities & Heights/Distances",
        "Statistics, Graphs, Histogram & Probability",
      ]),
      unifiedSubject("ssc", "English Comprehension", [
        "Synonyms, Antonyms, Homonyms & One-Word Substitution",
        "Idioms, Phrases & Spelling Error Detection",
        "Error Spotting, Fill in the Blanks & Sentence Improvement",
        "Active/Passive Voice & Direct/Indirect Narration",
        "Para-Jumbles, Cloze Passage & Reading Comprehension",
      ]),
      unifiedSubject("ssc", "Computer Knowledge", [
        "CPU, Input/Output Devices, Memory, Ports & Shortcuts",
        "Windows OS & MS Office (Word, Excel, PowerPoint)",
        "Internet, Web Browsing, Email & E-Banking",
        "Networking Devices, Malware & Cyber Security Basics",
      ]),
    ],
  },

  // ── 8. CUET UG (NTA NCERT Class 12 Curriculum) ───────────────────────
  cuet: {
    name: "CUET UG",
    authority: "NTA",
    subjects: [
      unifiedSubject("cuet", "English & General Test", [
        "Reading Comprehension (Factual, Literary & Narrative)",
        "Grammar, Tenses, Voice, Narration & Sentence Rearrangement",
        "Vocabulary: Synonyms, Antonyms, Idioms & One-Word Substitution",
        "Static GK, National & International Current Affairs",
        "Numerical Ability & Basic Maths (Ratio, %, Interest, Profit/Loss)",
        "Logical & Analytical Reasoning (Series, Coding, Blood Relations)",
      ]),
      unifiedSubject("cuet", "Science Domains", [
        "Physics: Electrostatics & Current Electricity",
        "Physics: Magnetism, EMI, AC & Electromagnetic Waves",
        "Physics: Optics, Dual Nature, Atoms, Nuclei & Electronics",
        "Chemistry: Solutions, Electrochemistry & Chemical Kinetics",
        "Chemistry: p-, d-, f-Block Elements & Coordination Compounds",
        "Chemistry: Haloalkanes, Alcohols, Aldehydes, Amines & Biomolecules",
        "Mathematics: Matrices, Determinants & Differential Calculus",
        "Mathematics: Integrals, Differential Equations, Vectors, 3D & Probability",
      ]),
      unifiedSubject("cuet", "Commerce & Economics", [
        "Accountancy: NPO & Partnership Firms (Admission to Dissolution)",
        "Accountancy: Share Capital, Debentures, Ratios & Cash Flow",
        "Microeconomics: Consumer Equilibrium, Demand, Supply & Markets",
        "Macroeconomics: National Income, Money, Banking & Budget",
        "Indian Economic Development (1947–Present & Reforms)",
      ]),
    ],
  },

  // ── 9. BITSAT (BITS Pilani Official Syllabus) ────────────────────────
  bitsat: {
    name: "BITSAT",
    authority: "BITS Pilani",
    subjects: [
      subject(
        "bitsat",
        "Physics",
        [
          "Units and Measurement",
          "Kinematics",
          "Newton's Laws of Motion",
          "Work, Power and Energy",
          "Impulse and Momentum & Rotational Motion",
          "Gravitation",
          "Mechanics of Solids and Fluids",
          "Heat and Thermodynamics",
          "Oscillations",
          "Waves",
        ],
        [
          "Electrostatics",
          "Current Electricity",
          "Magnetic Effects of Current",
          "Electromagnetic Induction & Alternating Currents",
          "Optics",
          "Dual Nature of Matter and Radiation",
          "Atoms and Nuclei",
          "Electronic Devices",
          "Communication Systems",
        ]
      ),
      subject(
        "bitsat",
        "Chemistry",
        [
          "States of Matter",
          "Atomic Structure",
          "Chemical Bonding and Molecular Structure",
          "Thermodynamics",
          "Physical and Chemical Equilibria",
          "Hydrogen and s-Block Elements",
          "Organic Chemistry Basics & Hydrocarbons",
        ],
        [
          "Solid State & Solutions",
          "Electrochemistry",
          "Chemical Kinetics & Surface Chemistry",
          "p-, d- and f-Block Elements",
          "Coordination Compounds",
          "Haloalkanes, Alcohols, Aldehydes & Amines",
          "Biomolecules, Polymers & Chemistry in Everyday Life",
          "Principles Related to Practical Chemistry",
        ]
      ),
      subject(
        "bitsat",
        "Mathematics",
        [
          "Complex Numbers & Quadratic Equations",
          "Progressions, Binomial Theorem & Mathematical Induction",
          "Permutations and Combinations",
          "Trigonometry & Heights and Distances",
          "Two-Dimensional Coordinate Geometry",
          "Mathematical Reasoning",
        ],
        [
          "Matrices and Determinants",
          "Differential Calculus & Applications",
          "Integral Calculus & Differential Equations",
          "Three-Dimensional Coordinate Geometry & Vectors",
          "Linear Programming",
          "Statistics and Probability",
        ]
      ),
      unifiedSubject("bitsat", "English & Reasoning", [
        "English Grammar, Agreement, Voice & Narration",
        "Vocabulary, Synonyms, Antonyms & Idioms",
        "Reading Comprehension & Jumbled Sentences",
        "Verbal Reasoning: Analogy, Series, Coding & Blood Relations",
        "Non-Verbal Reasoning: Figure Matrix, Paper Folding & Mirror Images",
      ]),
    ],
  },

  // ── 10. NDA & NA (UPSC) ──────────────────────────────────────────────
  nda: {
    name: "NDA & NA",
    authority: "UPSC",
    subjects: [
      unifiedSubject("nda", "Mathematics", [
        "Sets, Relations, Functions & Venn Diagrams",
        "Complex Numbers, Quadratic Equations & Binary Numbers",
        "AP, GP, Logarithms, P&C & Binomial Theorem",
        "Matrices and Determinants",
        "Trigonometry, Inverse Trig & Heights and Distances",
        "2D Analytical Geometry (Line, Circle, Conics)",
        "3D Geometry & Vector Algebra",
        "Differential Calculus & Applications",
        "Integral Calculus & Differential Equations",
        "Statistics and Probability",
      ]),
      unifiedSubject("nda", "GAT: English", [
        "Grammar, Usage & Spotting Errors",
        "Vocabulary: Synonyms, Antonyms, Idioms & Phrases",
        "Sentence Completion & Rearrangement (Para-Jumbles)",
        "Reading Comprehension & Cohesion",
      ]),
      unifiedSubject("nda", "GAT: General Knowledge", [
        "Physics: Motion, Laws, Work, Gravitation, Light, Sound & Electricity",
        "Chemistry: Chemical Changes, Elements, Acids, Bases & Atomic Structure",
        "General Science: Cell Structure, Human Body Systems & Nutrition",
        "Indian History, Culture, Civilization & Freedom Movement",
        "Geography: Earth, Climate, Atmosphere, Indian Resources & Transport",
        "Current Events, Polity & Defence Awareness",
      ]),
    ],
  },

  // ── 11. CA Foundation (ICAI New Scheme) ──────────────────────────────
  ca: {
    name: "CA Foundation",
    authority: "ICAI",
    subjects: [
      unifiedSubject("ca", "Accounting", [
        "Theoretical Framework & Accounting Process",
        "Bank Reconciliation Statements & Inventories",
        "Depreciation, Accounting Policies & Bills of Exchange",
        "Final Accounts of Sole Proprietors",
        "Accounting for Partnership Firms & LLP",
        "Financial Statements of Not-for-Profit Organisations (NPO)",
        "Company Accounts: Issue & Forfeiture of Shares and Debentures",
      ]),
      unifiedSubject("ca", "Business Laws", [
        "Indian Regulatory Framework",
        "The Indian Contract Act, 1872",
        "The Sale of Goods Act, 1930",
        "The Indian Partnership Act, 1932",
        "The Limited Liability Partnership Act, 2008",
        "The Companies Act, 2013",
        "The Negotiable Instruments Act, 1881",
      ]),
      unifiedSubject("ca", "Quantitative Aptitude", [
        "Ratio, Proportion, Indices, Logarithms & Equations",
        "Linear Inequalities & Mathematics of Finance (Time Value of Money)",
        "Permutations, Combinations, Sequences & Series",
        "Sets, Relations, Functions & Basic Calculus",
        "Logical Reasoning: Series, Coding, Direction, Seating & Blood Relations",
        "Statistics: Central Tendency, Dispersion, Probability & Distributions",
        "Correlation, Regression & Index Numbers",
      ]),
      unifiedSubject("ca", "Business Economics", [
        "Nature & Scope of Business Economics",
        "Theory of Demand, Supply & Consumer Behaviour",
        "Theory of Production and Cost",
        "Price Determination in Different Markets & Business Cycles",
        "Determination of National Income",
        "Public Finance, Money Market, RBI & International Trade",
        "Indian Economy & Economic Reforms",
      ]),
    ],
  },
};

const EXAM_ALIASES: Record<string, ExamKey> = {
  jee: "jee",
  "jee-main": "jee",
  "jee-advanced": "jee",
  neet: "neet",
  "neet-ug": "neet",
  upsc: "upsc",
  "upsc-cse": "upsc",
  ias: "upsc",
  gate: "gate",
  "gate-cs": "gate",
  "gate-cs-it": "gate",
  cat: "cat",
  clat: "clat",
  "clat-ug": "clat",
  ssc: "ssc",
  "ssc-cgl": "ssc",
  cuet: "cuet",
  "cuet-ug": "cuet",
  bitsat: "bitsat",
  nda: "nda",
  "nda-na": "nda",
  ca: "ca",
  "ca-foundation": "ca",
};

export function resolveBuiltInExamKey(examId: string | null | undefined): ExamKey | null {
  if (!examId) return null;
  const normalized = examId.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return EXAM_ALIASES[normalized] ?? (normalized in SYLLABUS ? (normalized as ExamKey) : null);
}

export const NTA_URL: Record<ExamKey, string> = {
  jee: "https://jeemain.nta.nic.in/",
  neet: "https://neet.nta.nic.in/",
  upsc: "https://upsc.gov.in/",
  gate: "https://gate2026.iitg.ac.in/",
  cat: "https://iimcat.ac.in/",
  clat: "https://consortiumofnlus.ac.in/",
  ssc: "https://ssc.gov.in/",
  cuet: "https://cuet.nta.nic.in/",
  bitsat: "https://www.bitsadmission.com/",
  nda: "https://upsc.gov.in/",
  ca: "https://www.icai.org/",
};

export function getOfficialExamUrl(examId: string | null | undefined): string | null {
  const key = resolveBuiltInExamKey(examId);
  return key ? NTA_URL[key] : null;
}

export const pct = (stars: number, chapters: number) =>
  chapters ? Math.round((stars / (3 * chapters)) * 100) : 0;
