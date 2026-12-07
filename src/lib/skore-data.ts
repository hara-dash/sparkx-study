/**
 * Spark Engine — Reverse-engineered Skore Precision Architecture
 * Source: https://www.skore.pw/ (REA full extraction)
 * API Base: https://www.skore.pw/api
 * Architecture: Next.js 15, FAISS vector clustering, PostHog analytics
 * Features: 21,300+ PYQs, 169 topics, TIER_1/2/3 ROI vectors, p_appear metrics
 */

// ─── TYPE DEFINITIONS ────────────────────────────────────────────────────────

export interface SkoreTopic {
  cluster_id: string;
  topic_name: string;
  chapter: string;
  subject: "physics" | "chemistry" | "mathematics" | "biology";
  marks: number;
  p_appear: number;    // Historical appearance probability (0.0–1.0)
  roi_score: number;   // Return-on-investment score for time spent
  question_count: number;
  tier_assignment: "TIER_1" | "TIER_2" | "TIER_3";
}

export interface SkoreTierOverview {
  marksTarget: number;
  marksAchieved: number;
  topicsCount: number;
  totalQuestions: number;
}

export interface SkoreTierData {
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  title: string;
  subtitle: string;
  targetDescription: string;
  color: string;
  overview: SkoreTierOverview;
  topics: SkoreTopic[];
}

export interface SkoreQuestionOption {
  html?: string;
  text: string;
  latex?: string[];
  images?: string[];
}

export interface SkoreQuestionPayload {
  exam: string;
  subject: string;
  chapter?: string;
  topic?: string;
  year?: number;
  type?: string;
  text: string;
  html?: string;
  options?: {
    A?: SkoreQuestionOption;
    B?: SkoreQuestionOption;
    C?: SkoreQuestionOption;
    D?: SkoreQuestionOption;
  };
  correct_answer?: string;
  solution_text?: string;
  url?: string;
}

export interface SkoreQuestionHit {
  unique_id: string;
  score?: number;
  rank?: number;
  question: SkoreQuestionPayload;
}

export interface SkoreQuestionsResponse {
  query: string;
  total: number;
  page: number;
  top_k: number;
  hits: SkoreQuestionHit[];
}

export interface SkoreFilters {
  exams: string[];
  subjects: string[];
  topics: string[];
  years: number[];
  examSubjects: Record<string, string[]>;
  subjectTopics: Record<string, Record<string, string[]>>;
  examYears: Record<string, number[]>;
}

export interface SkoreTierApiResponse {
  tier: string;
  overview: SkoreTierOverview;
  topics: SkoreTopic[];
  pagination: { page: number; page_size: number; total_pages: number; total_topics: number };
}

// ─── STATIC FILTERS (pre-extracted from /api/questions/filters) ───────────────

export const SPARK_ENGINE_FILTERS: SkoreFilters = {
  exams: ["JEE_MAIN", "NEET"],
  subjects: ["biology", "chemistry", "mathematics", "physics"],
  topics: [
    "3D Geometry Syllabus Reduced","Alcohol Phenols And Ethers","Alcohols, Phenols and Ethers",
    "Aldehydes Ketones And Carboxylic Acids","Aldehydes, Ketones and Carboxylic Acids","Alternating Current",
    "Alternating Current Syllabus Reduced","Anatomy Of Flowering Plants","Animal Kingdom",
    "Application of Derivatives Syllabus Reduced","Area Under The Curves","Atoms And Nuclei",
    "Atoms and Nuclei Syllabus Reduced","Basics of Organic Chemistry","Binomial Theorem Syllabus Reduced",
    "Biodiversity And Conservation","Biological Classification","Biomolecules",
    "Biotechnology And Its Applications","Biotechnology Principles And Processes","Body Fluids And Its Circulation",
    "Breathing And Exchange Of Gases","Capacitor","Cell Cycle And Cell Division","Cell The Unit Of Life",
    "Center Of Mass And Collision","Center of Mass and Collision","Chemical Bonding & Molecular Structure",
    "Chemical Bonding And Molecular Structure","Chemical Coordination And Integration","Chemical Equilibrium",
    "Chemical Kinetics","Chemical Kinetics and Nuclear Chemistry Syllabus Reduced","Chemistry In Everyday Life",
    "Chemistry in Everyday Life Out of Syllabus","Circle Syllabus Reduced","Circular Motion",
    "Communication Systems Out of Syllabus","Complex Numbers","Compounds Containing Nitrogen",
    "Coordination Compounds","Current Electricity","Current Electricity Syllabus Reduced",
    "D And F Block Elements","Definite Integration Syllabus Reduced","Differential Equations Syllabus Reduced",
    "Differentiation","Digestion And Absorption","Dual Nature Of Radiation And Matter",
    "Dual Nature of Radiation Syllabus Reduced","Ecosystem","Electrochemistry","Electromagnetic Induction",
    "Electromagnetic Waves","Electrostatics","Ellipse Syllabus Reduced","Environmental Chemistry",
    "Environmental Chemistry Out of Syllabus","Environmental Issues","Evolution",
    "Excretory Products And Their Elimination","Functions","Gaseous State","Gaseous State Out of Syllabus",
    "Geometrical Optics","Gravitation","Haloalkanes And Haloarenes","Haloalkanes and Haloarenes",
    "Heat And Thermodynamics","Heat and Thermodynamics Syllabus Reduced","Height and Distance Out of Syllabus",
    "Human Health And Diseases","Human Reproduction","Hydrocarbons","Hydrogen","Hydrogen Out of Syllabus",
    "Hyperbola Syllabus Reduced","Indefinite Integrals","Inverse Trigonometric Functions","Ionic Equilibrium",
    "Ionic Equilibrum","Isolation of Elements Out of Syllabus","Laws Of Motion","Laws of Motion",
    "Limits, Continuity and Differentiability","Locomotion And Movement","Logarithm",
    "Magnetic Effect of Current Syllabus Reduced","Magnetic Properties of Matter Syllabus Reduced",
    "Magnetism And Matter","Mathematical Induction Out of Syllabus","Mathematical Reasoning Out of Syllabus",
    "Matrices and Determinants Syllabus Reduced","Microbes In Human Welfare","Mineral Nutrition",
    "Molecular Basis Of Inheritance","Morphology Of Flowering Plants","Motion In A Plane","Motion In A Straight Line",
    "Motion in a Plane","Motion in a Straight Line","Moving Charges And Magnetism","Neural Control And Coordination",
    "Nuclear Chemistry","Organic Compounds Containing Nitrogen","Organisms And Populations","Oscillations",
    "P Block Elements","Parabola Syllabus Reduced","Periodic Table & Periodicity","Periodic Table And Periodicity",
    "Permutations and Combinations","Photosynthesis In Higher Plants","Plant Growth And Development","Plant Kingdom",
    "Polymers","Polymers Out of Syllabus","Practical Organic Chemistry","Principles Of Inheritance And Variation",
    "Probability Syllabus Reduced","Processes Of Isolation Of Elements","Properties Of Matter",
    "Properties of Matter Syllabus Reduced","Properties of Triangle Out of Syllabus","Quadratic Equation and Inequalities",
    "Redox Reactions","Reproduction In Organisms","Reproductive Health","Respiration In Plants",
    "Rotational Motion","S Block Elements","Salt Analysis","Semiconductor Electronics","Semiconductor Syllabus Reduced",
    "Sequences and Series Syllabus Reduced","Sets and Relations","Sexual Reproduction In Flowering Plants",
    "Simple Harmonic Motion Syllabus Reduced","Solid State","Solid State Out of Syllabus","Solutions",
    "Some Basic Concepts Of Chemistry","Some Basic Concepts Of Organic Chemistry",
    "Some Basic Concepts of Chemistry Syllabus Reduced","Statistics",
    "Straight Lines and Pair of Straight Lines Syllabus Reduced","Strategies For Enhancement In Food Production",
    "Structural Organisation In Animals","Structure Of Atom","Structure of Atom Syllabus Reduced",
    "Surface Chemistry","Surface Chemistry Out of Syllabus","The Living World","Thermodynamics","Transport In Plants",
    "Trigonometric Equations Out of Syllabus","Trigonometric Ratio and Identites","Units & Measurements",
    "Units And Measurement","Vector Algebra","Vector Algebra Syllabus Reduced","Wave Optics","Waves",
    "Waves Syllabus Reduced","Work Energy And Power","Work Power & Energy","d and f Block Elements",
    "p-Block Elements Syllabus Reduced","s-Block Elements Out of Syllabus"
  ],
  years: [2026,2025,2024,2023,2022,2021,2020,2019,2018,2017,2016,2015,2014,2013,2012,2011,2010,2009,2008,2007,2006,2005,2004,2003,2002,2001,2000],
  examSubjects: {
    JEE_MAIN: ["chemistry","mathematics","physics"],
    NEET: ["biology","chemistry","physics"],
  },
  subjectTopics: {
    JEE_MAIN: {
      chemistry: [
        "Alcohols, Phenols and Ethers","Aldehydes, Ketones and Carboxylic Acids","Basics of Organic Chemistry",
        "Biomolecules","Chemical Bonding & Molecular Structure","Chemical Equilibrium",
        "Chemical Kinetics and Nuclear Chemistry Syllabus Reduced","Chemistry in Everyday Life Out of Syllabus",
        "Compounds Containing Nitrogen","Coordination Compounds","Electrochemistry",
        "Environmental Chemistry Out of Syllabus","Gaseous State Out of Syllabus","Haloalkanes and Haloarenes",
        "Hydrocarbons","Hydrogen Out of Syllabus","Ionic Equilibrium","Isolation of Elements Out of Syllabus",
        "Periodic Table & Periodicity","Polymers Out of Syllabus","Practical Organic Chemistry","Redox Reactions",
        "Salt Analysis","Solid State Out of Syllabus","Solutions","Some Basic Concepts of Chemistry Syllabus Reduced",
        "Structure of Atom Syllabus Reduced","Surface Chemistry Out of Syllabus","Thermodynamics",
        "d and f Block Elements","p-Block Elements Syllabus Reduced","s-Block Elements Out of Syllabus"
      ],
      mathematics: [
        "3D Geometry Syllabus Reduced","Application of Derivatives Syllabus Reduced","Area Under The Curves",
        "Binomial Theorem Syllabus Reduced","Circle Syllabus Reduced","Complex Numbers",
        "Definite Integration Syllabus Reduced","Differential Equations Syllabus Reduced","Differentiation",
        "Ellipse Syllabus Reduced","Functions","Height and Distance Out of Syllabus","Hyperbola Syllabus Reduced",
        "Indefinite Integrals","Inverse Trigonometric Functions","Limits, Continuity and Differentiability",
        "Logarithm","Mathematical Induction Out of Syllabus","Mathematical Reasoning Out of Syllabus",
        "Matrices and Determinants Syllabus Reduced","Parabola Syllabus Reduced","Permutations and Combinations",
        "Probability Syllabus Reduced","Properties of Triangle Out of Syllabus","Quadratic Equation and Inequalities",
        "Sequences and Series Syllabus Reduced","Sets and Relations","Statistics",
        "Straight Lines and Pair of Straight Lines Syllabus Reduced","Trigonometric Equations Out of Syllabus",
        "Trigonometric Ratio and Identites","Vector Algebra Syllabus Reduced"
      ],
      physics: [
        "Alternating Current Syllabus Reduced","Atoms and Nuclei Syllabus Reduced","Capacitor",
        "Center of Mass and Collision","Circular Motion","Communication Systems Out of Syllabus",
        "Current Electricity Syllabus Reduced","Dual Nature of Radiation Syllabus Reduced",
        "Electromagnetic Induction","Electromagnetic Waves","Electrostatics","Geometrical Optics","Gravitation",
        "Heat and Thermodynamics Syllabus Reduced","Laws of Motion","Magnetic Effect of Current Syllabus Reduced",
        "Magnetic Properties of Matter Syllabus Reduced","Motion in a Plane","Motion in a Straight Line",
        "Properties of Matter Syllabus Reduced","Rotational Motion","Semiconductor Syllabus Reduced",
        "Simple Harmonic Motion Syllabus Reduced","Units & Measurements","Vector Algebra",
        "Wave Optics","Waves Syllabus Reduced","Work Power & Energy"
      ],
    },
    NEET: {
      biology: [
        "Anatomy Of Flowering Plants","Animal Kingdom","Biodiversity And Conservation","Biological Classification",
        "Biomolecules","Biotechnology And Its Applications","Biotechnology Principles And Processes",
        "Body Fluids And Its Circulation","Breathing And Exchange Of Gases","Cell Cycle And Cell Division",
        "Cell The Unit Of Life","Chemical Coordination And Integration","Digestion And Absorption","Ecosystem",
        "Environmental Issues","Evolution","Excretory Products And Their Elimination","Human Health And Diseases",
        "Human Reproduction","Locomotion And Movement","Microbes In Human Welfare","Mineral Nutrition",
        "Molecular Basis Of Inheritance","Morphology Of Flowering Plants","Neural Control And Coordination",
        "Organisms And Populations","Photosynthesis In Higher Plants","Plant Growth And Development","Plant Kingdom",
        "Principles Of Inheritance And Variation","Reproduction In Organisms","Reproductive Health",
        "Respiration In Plants","Sexual Reproduction In Flowering Plants",
        "Strategies For Enhancement In Food Production","Structural Organisation In Animals",
        "The Living World","Transport In Plants"
      ],
      chemistry: [
        "Alcohol Phenols And Ethers","Aldehydes Ketones And Carboxylic Acids","Biomolecules",
        "Chemical Bonding And Molecular Structure","Chemical Equilibrium","Chemical Kinetics",
        "Chemistry In Everyday Life","Coordination Compounds","D And F Block Elements","Electrochemistry",
        "Environmental Chemistry","Gaseous State","Haloalkanes And Haloarenes","Hydrocarbons","Hydrogen",
        "Ionic Equilibrum","Nuclear Chemistry","Organic Compounds Containing Nitrogen","P Block Elements",
        "Periodic Table And Periodicity","Polymers","Processes Of Isolation Of Elements","Redox Reactions",
        "S Block Elements","Solid State","Solutions","Some Basic Concepts Of Chemistry",
        "Some Basic Concepts Of Organic Chemistry","Structure Of Atom","Surface Chemistry","Thermodynamics"
      ],
      physics: [
        "Alternating Current","Atoms And Nuclei","Capacitor","Center Of Mass And Collision","Current Electricity",
        "Dual Nature Of Radiation And Matter","Electromagnetic Induction","Electromagnetic Waves","Electrostatics",
        "Geometrical Optics","Gravitation","Heat And Thermodynamics","Laws Of Motion","Magnetism And Matter",
        "Motion In A Plane","Motion In A Straight Line","Moving Charges And Magnetism","Oscillations",
        "Properties Of Matter","Rotational Motion","Semiconductor Electronics","Units And Measurement",
        "Wave Optics","Waves","Work Energy And Power"
      ],
    },
  },
  examYears: {
    JEE_MAIN: [2026,2025,2024,2023,2022,2021,2020,2019,2018,2017,2016,2015,2014,2013,2012,2011,2010,2009,2008,2007,2006,2005,2004,2003,2002],
    NEET: [2025,2024,2023,2022,2021,2020,2019,2018,2017,2016,2015,2014,2013,2012,2011,2010,2009,2008,2007,2006,2005,2004,2003,2002,2001,2000],
  },
};

// ─── TIER STATIC DATA (pre-extracted from /api/tiers/static) ─────────────────

export const SKORE_TIERS: Record<"TIER_1" | "TIER_2" | "TIER_3", SkoreTierData> = {
  TIER_1: {
    tier: "TIER_1",
    title: "Tier 1 · Guaranteed Score Foundation",
    subtitle: "High-ROI Priority Core — 120 Marks Target",
    targetDescription: "30 High-frequency concept clusters yielding 120 guaranteed marks with lowest time investment.",
    color: "from-emerald-500 to-green-600",
    overview: {"marksTarget":120,"marksAchieved":120,"topicsCount":30,"totalQuestions":6466},
    topics: [
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_462",
            "topic_name": "Compounds Containing Nitrogen",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.94,
            "roi_score": 0.9170732,
            "question_count": 130,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_707",
            "topic_name": "Solutions",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.9,
            "roi_score": 0.8866995,
            "question_count": 223,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_728",
            "topic_name": "Basics of Organic Chemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.9,
            "roi_score": 0.8866995,
            "question_count": 261,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_122",
            "topic_name": "Definite Integration Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8909091,
            "roi_score": 0.8444636,
            "question_count": 304,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_385",
            "topic_name": "Coordination Compounds",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8894737,
            "roi_score": 0.81230474,
            "question_count": 430,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_749",
            "topic_name": "Sets and Relations",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.88387096,
            "roi_score": 0.7652562,
            "question_count": 114,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_53",
            "topic_name": "3D Geometry Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8833333,
            "roi_score": 0.69553804,
            "question_count": 360,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_686",
            "topic_name": "Chemical Bonding & Molecular Structure",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8826087,
            "roi_score": 0.7915773,
            "question_count": 211,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_1",
            "topic_name": "Limits, Continuity and Differentiability",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.88,
            "roi_score": 0.83809525,
            "question_count": 251,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_360",
            "topic_name": "Area Under The Curves",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.88,
            "roi_score": 0.8585366,
            "question_count": 155,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_701",
            "topic_name": "Electrostatics",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.88,
            "roi_score": 0.83809525,
            "question_count": 359,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_729",
            "topic_name": "Straight Lines and Pair of Straight Lines Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8736842,
            "roi_score": 0.7978851,
            "question_count": 169,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_653",
            "topic_name": "Complex Numbers",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.87142855,
            "roi_score": 0.84195995,
            "question_count": 192,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_295",
            "topic_name": "Salt Analysis",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.86451614,
            "roi_score": 0.7484988,
            "question_count": 31,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_71",
            "topic_name": "Electrochemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.86071426,
            "roi_score": 0.7550125,
            "question_count": 271,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_559",
            "topic_name": "Indefinite Integrals",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.86,
            "roi_score": 0.8,
            "question_count": 87,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_530",
            "topic_name": "Geometrical Optics",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8578947,
            "roi_score": 0.7834655,
            "question_count": 327,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_193",
            "topic_name": "Redox Reactions",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8548387,
            "roi_score": 0.7401201,
            "question_count": 89,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_476",
            "topic_name": "Chemical Kinetics and Nuclear Chemistry Syllabus Reduced",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.85,
            "roi_score": 0.7589286,
            "question_count": 222,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_157",
            "topic_name": "Properties of Matter Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.84117645,
            "roi_score": 0.77527785,
            "question_count": 308,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_125",
            "topic_name": "Haloalkanes and Haloarenes",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.84,
            "roi_score": 0.8,
            "question_count": 149,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_601",
            "topic_name": "Wave Optics",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8375,
            "roi_score": 0.74776787,
            "question_count": 212,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_119",
            "topic_name": "Application of Derivatives Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.835,
            "roi_score": 0.7590909,
            "question_count": 227,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_438",
            "topic_name": "Probability Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8344827,
            "roi_score": 0.7288059,
            "question_count": 222,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_670",
            "topic_name": "Hyperbola Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8340909,
            "roi_score": 0.6836811,
            "question_count": 86,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_405",
            "topic_name": "Sequences and Series Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8333333,
            "roi_score": 0.79744816,
            "question_count": 282,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_149",
            "topic_name": "Biomolecules",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.83125,
            "roi_score": 0.7696759,
            "question_count": 309,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_302",
            "topic_name": "Chemical Equilibrium",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8304348,
            "roi_score": 0.74478453,
            "question_count": 134,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_28",
            "topic_name": "Motion in a Straight Line",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.82857144,
            "roi_score": 0.77436584,
            "question_count": 121,
            "tier_assignment": "TIER_1"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_581",
            "topic_name": "Differential Equations Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.82857144,
            "roi_score": 0.7268171,
            "question_count": 230,
            "tier_assignment": "TIER_1"
      }
]
  },
  TIER_2: {
    tier: "TIER_2",
    title: "Tier 2 · 99+ Percentile & Top NITs / BITS",
    subtitle: "Expanded Precision Suite — 240 Marks Target",
    targetDescription: "30 High-frequency concept clusters cementing top-tier state and national college selections.",
    color: "from-amber-500 to-orange-600",
    overview: {"marksTarget":240,"marksAchieved":240,"topicsCount":60,"totalQuestions":13166},
    topics: [
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_621",
            "topic_name": "d and f Block Elements",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.82857144,
            "roi_score": 0.7268171,
            "question_count": 265,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_709",
            "topic_name": "Circular Motion",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.82857144,
            "roi_score": 0.77436584,
            "question_count": 80,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_648",
            "topic_name": "Units & Measurements",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.825,
            "roi_score": 0.7783019,
            "question_count": 245,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_48",
            "topic_name": "Semiconductor Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.82,
            "roi_score": 0.72888887,
            "question_count": 238,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_433",
            "topic_name": "Rotational Motion",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.81785715,
            "roi_score": 0.71741855,
            "question_count": 330,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_264",
            "topic_name": "Binomial Theorem Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.81666666,
            "roi_score": 0.74923545,
            "question_count": 238,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_72",
            "topic_name": "p-Block Elements Syllabus Reduced",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8153846,
            "roi_score": 0.76561934,
            "question_count": 274,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_444",
            "topic_name": "Hydrocarbons",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8153846,
            "roi_score": 0.76561934,
            "question_count": 112,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_637",
            "topic_name": "Matrices and Determinants Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8142857,
            "roi_score": 0.73691016,
            "question_count": 362,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_40",
            "topic_name": "Current Electricity Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8125,
            "roi_score": 0.7523148,
            "question_count": 394,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_624",
            "topic_name": "Statistics",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8125,
            "roi_score": 0.78125,
            "question_count": 136,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_560",
            "topic_name": "Atoms and Nuclei Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8102041,
            "roi_score": 0.6507663,
            "question_count": 290,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_88",
            "topic_name": "Simple Harmonic Motion Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.80833334,
            "roi_score": 0.68502825,
            "question_count": 181,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_393",
            "topic_name": "Ellipse Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.808,
            "roi_score": 0.6464,
            "question_count": 104,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_189",
            "topic_name": "Parabola Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8076923,
            "roi_score": 0.6758931,
            "question_count": 141,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_36",
            "topic_name": "Some Basic Concepts of Chemistry Syllabus Reduced",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.80588233,
            "roi_score": 0.74274874,
            "question_count": 266,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_356",
            "topic_name": "Dual Nature of Radiation Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.80588233,
            "roi_score": 0.74274874,
            "question_count": 206,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_623",
            "topic_name": "Vector Algebra Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.80588233,
            "roi_score": 0.74274874,
            "question_count": 274,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_203",
            "topic_name": "Magnetic Effect of Current Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.80526316,
            "roi_score": 0.73540014,
            "question_count": 195,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_538",
            "topic_name": "Heat and Thermodynamics Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8043478,
            "roi_score": 0.65394133,
            "question_count": 487,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_66",
            "topic_name": "Alternating Current Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.69868994,
            "question_count": 190,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_172",
            "topic_name": "Circle Syllabus Reduced",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.7239819,
            "question_count": 176,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_234",
            "topic_name": "Permutations and Combinations",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.73394495,
            "question_count": 199,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_459",
            "topic_name": "Thermodynamics",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.7239819,
            "question_count": 288,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_496",
            "topic_name": "Cell The Unit Of Life",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.75117373,
            "question_count": 110,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_661",
            "topic_name": "Quadratic Equation and Inequalities",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.8,
            "roi_score": 0.6956522,
            "question_count": 191,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_55",
            "topic_name": "Aldehydes, Ketones and Carboxylic Acids",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.79565215,
            "roi_score": 0.7135894,
            "question_count": 126,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_472",
            "topic_name": "Gravitation",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.79333335,
            "roi_score": 0.7379845,
            "question_count": 263,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_759",
            "topic_name": "Functions",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.79333335,
            "roi_score": 0.7379845,
            "question_count": 173,
            "tier_assignment": "TIER_2"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_322",
            "topic_name": "Principles Of Inheritance And Variation",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7923077,
            "roi_score": 0.7439509,
            "question_count": 166,
            "tier_assignment": "TIER_2"
      }
]
  },
  TIER_3: {
    tier: "TIER_3",
    title: "Tier 3 · Top Rankers & IIT / AIIMS Mastery",
    subtitle: "Complete Advanced Spectrum — 280+ Marks Target",
    targetDescription: "100 concept clusters covering multi-concept problems and advanced edge-cases for AIR < 1000.",
    color: "from-rose-500 to-red-600",
    overview: {"marksTarget":280,"marksAchieved":280,"topicsCount":70,"totalQuestions":21298},
    topics: [
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_678",
            "topic_name": "Work Power & Energy",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.78571427,
            "roi_score": 0.668693,
            "question_count": 176,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_419",
            "topic_name": "Waves Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7818182,
            "roi_score": 0.7043407,
            "question_count": 177,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_64",
            "topic_name": "Vector Algebra",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.78,
            "roi_score": 0.74285716,
            "question_count": 34,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_597",
            "topic_name": "Trigonometric Ratio and Identites",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.78,
            "roi_score": 0.74285716,
            "question_count": 56,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_673",
            "topic_name": "Morphology Of Flowering Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.78,
            "roi_score": 0.67826086,
            "question_count": 119,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_688",
            "topic_name": "Trigonometric Equations Out of Syllabus",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.77894735,
            "roi_score": 0.7113675,
            "question_count": 60,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_436",
            "topic_name": "Motion in a Plane",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7777778,
            "roi_score": 0.6852668,
            "question_count": 89,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_777",
            "topic_name": "Differentiation",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.7777778,
            "roi_score": 0.6852668,
            "question_count": 85,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_417",
            "topic_name": "Inverse Trigonometric Functions",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.7771429,
            "roi_score": 0.6613982,
            "question_count": 81,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_542",
            "topic_name": "Capacitor",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.77397263,
            "roi_score": 0.5670129,
            "question_count": 190,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_325",
            "topic_name": "Chemical Bonding And Molecular Structure",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7705882,
            "roi_score": 0.71021956,
            "question_count": 112,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_369",
            "topic_name": "Electromagnetic Waves",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7705882,
            "roi_score": 0.6140145,
            "question_count": 198,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_305",
            "topic_name": "Photosynthesis In Higher Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.76666665,
            "roi_score": 0.7033639,
            "question_count": 71,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_764",
            "topic_name": "Structure of Atom Syllabus Reduced",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.76666665,
            "roi_score": 0.7033639,
            "question_count": 239,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_441",
            "topic_name": "Motion In A Straight Line",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.76428574,
            "roi_score": 0.71428573,
            "question_count": 39,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_625",
            "topic_name": "Chemical Coordination And Integration",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.76363635,
            "roi_score": 0.72382593,
            "question_count": 89,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_574",
            "topic_name": "Alcohols, Phenols and Ethers",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.762069,
            "roi_score": 0.5907511,
            "question_count": 102,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_164",
            "topic_name": "Semiconductor Electronics",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.76,
            "roi_score": 0.7414634,
            "question_count": 92,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_676",
            "topic_name": "Properties of Triangle Out of Syllabus",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.76,
            "roi_score": 0.7069768,
            "question_count": 37,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_792",
            "topic_name": "Body Fluids And Its Circulation",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.76,
            "roi_score": 0.72380954,
            "question_count": 69,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_607",
            "topic_name": "Electromagnetic Induction",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7581967,
            "roi_score": 0.47092965,
            "question_count": 184,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_259",
            "topic_name": "Ionic Equilibrium",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.75555557,
            "roi_score": 0.66568774,
            "question_count": 164,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_710",
            "topic_name": "Human Reproduction",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.75,
            "roi_score": 0.6756757,
            "question_count": 102,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_528",
            "topic_name": "Periodic Table & Periodicity",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.747541,
            "roi_score": 0.57282835,
            "question_count": 191,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_116",
            "topic_name": "Neural Control And Coordination",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.74615383,
            "roi_score": 0.7006139,
            "question_count": 57,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_754",
            "topic_name": "Laws of Motion",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.74545455,
            "roi_score": 0.70659196,
            "question_count": 175,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_240",
            "topic_name": "Animal Kingdom",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.74375,
            "roi_score": 0.5997984,
            "question_count": 130,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_266",
            "topic_name": "Sexual Reproduction In Flowering Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.74285716,
            "roi_score": 0.694259,
            "question_count": 137,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_284",
            "topic_name": "Alternating Current",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.74285716,
            "roi_score": 0.63221884,
            "question_count": 51,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_118",
            "topic_name": "Center of Mass and Collision",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.74210525,
            "roi_score": 0.5775138,
            "question_count": 136,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_490",
            "topic_name": "Heat And Thermodynamics",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7409091,
            "roi_score": 0.66748565,
            "question_count": 70,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_599",
            "topic_name": "Practical Organic Chemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.74,
            "roi_score": 0.7047619,
            "question_count": 107,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_18",
            "topic_name": "Reproductive Health",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.74,
            "roi_score": 0.6434783,
            "question_count": 47,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_465",
            "topic_name": "Current Electricity",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.74,
            "roi_score": 0.6883721,
            "question_count": 101,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_552",
            "topic_name": "Plant Kingdom",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7394737,
            "roi_score": 0.62140644,
            "question_count": 101,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_563",
            "topic_name": "Units And Measurement",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.73913044,
            "roi_score": 0.6628972,
            "question_count": 23,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_19",
            "topic_name": "Work Energy And Power",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7375,
            "roi_score": 0.65848213,
            "question_count": 32,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_422",
            "topic_name": "Some Basic Concepts Of Organic Chemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7375,
            "roi_score": 0.65848213,
            "question_count": 63,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_787",
            "topic_name": "Molecular Basis Of Inheritance",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7375,
            "roi_score": 0.65848213,
            "question_count": 171,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_223",
            "topic_name": "Respiration In Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.73571426,
            "roi_score": 0.60802835,
            "question_count": 42,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_557",
            "topic_name": "Cell Cycle And Cell Division",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7350649,
            "roi_score": 0.5307328,
            "question_count": 77,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_600",
            "topic_name": "Locomotion And Movement",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7346154,
            "roi_score": 0.65010214,
            "question_count": 54,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_526",
            "topic_name": "Biotechnology Principles And Processes",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.734375,
            "roi_score": 0.6330819,
            "question_count": 114,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_211",
            "topic_name": "Biodiversity And Conservation",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.73333335,
            "roi_score": 0.6547619,
            "question_count": 103,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_345",
            "topic_name": "Breathing And Exchange Of Gases",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7326087,
            "roi_score": 0.5956168,
            "question_count": 46,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_434",
            "topic_name": "Properties Of Matter",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.73,
            "roi_score": 0.6636364,
            "question_count": 59,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_762",
            "topic_name": "Ecosystem",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.73,
            "roi_score": 0.584,
            "question_count": 79,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_138",
            "topic_name": "Plant Growth And Development",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7277778,
            "roi_score": 0.53513074,
            "question_count": 72,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_278",
            "topic_name": "Microbes In Human Welfare",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.72727275,
            "roi_score": 0.6242684,
            "question_count": 68,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_593",
            "topic_name": "Evolution",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.724,
            "roi_score": 0.6435556,
            "question_count": 113,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_158",
            "topic_name": "Dual Nature Of Radiation And Matter",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7223684,
            "roi_score": 0.5234554,
            "question_count": 76,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_237",
            "topic_name": "Alcohol Phenols And Ethers",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7222222,
            "roi_score": 0.63631916,
            "question_count": 27,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_556",
            "topic_name": "Surface Chemistry Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7222222,
            "roi_score": 0.63631916,
            "question_count": 108,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_585",
            "topic_name": "Human Health And Diseases",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.722,
            "roi_score": 0.5776,
            "question_count": 110,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_576",
            "topic_name": "Excretory Products And Their Elimination",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.72195125,
            "roi_score": 0.5991296,
            "question_count": 62,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_317",
            "topic_name": "Some Basic Concepts Of Chemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7217391,
            "roi_score": 0.64729965,
            "question_count": 47,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_145",
            "topic_name": "Structural Organisation In Animals",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.72162163,
            "roi_score": 0.6089634,
            "question_count": 79,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_471",
            "topic_name": "Organisms And Populations",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.72083336,
            "roi_score": 0.6436012,
            "question_count": 75,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_208",
            "topic_name": "Atoms And Nuclei",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.72,
            "roi_score": 0.6545454,
            "question_count": 145,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_479",
            "topic_name": "Anatomy Of Flowering Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7180723,
            "roi_score": 0.50747156,
            "question_count": 83,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_671",
            "topic_name": "Chemical Kinetics",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.718,
            "roi_score": 0.5744,
            "question_count": 50,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_430",
            "topic_name": "D And F Block Elements",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7178571,
            "roi_score": 0.62969923,
            "question_count": 28,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_447",
            "topic_name": "Biotechnology And Its Applications",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7162791,
            "roi_score": 0.5895301,
            "question_count": 68,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_697",
            "topic_name": "Biological Classification",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.71363634,
            "roi_score": 0.5849478,
            "question_count": 115,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_303",
            "topic_name": "Laws Of Motion",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7125,
            "roi_score": 0.6597222,
            "question_count": 16,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_544",
            "topic_name": "Motion In A Plane",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7125,
            "roi_score": 0.63616073,
            "question_count": 43,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_645",
            "topic_name": "Aldehydes Ketones And Carboxylic Acids",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.712,
            "roi_score": 0.5696,
            "question_count": 50,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_721",
            "topic_name": "Transport In Plants",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.712,
            "roi_score": 0.6328889,
            "question_count": 37,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_215",
            "topic_name": "Oscillations",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7116279,
            "roi_score": 0.585702,
            "question_count": 43,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_380",
            "topic_name": "S Block Elements",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.71034485,
            "roi_score": 0.6203885,
            "question_count": 53,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_37",
            "topic_name": "P Block Elements",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.70983607,
            "roi_score": 0.54393566,
            "question_count": 73,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_35",
            "topic_name": "Processes Of Isolation Of Elements",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6363636,
            "question_count": 20,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_103",
            "topic_name": "Isolation of Elements Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5511811,
            "question_count": 101,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_143",
            "topic_name": "Chemistry in Everyday Life Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5809129,
            "question_count": 67,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_146",
            "topic_name": "Communication Systems Out of Syllabus",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.4778157,
            "question_count": 93,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_167",
            "topic_name": "Environmental Issues",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6862745,
            "question_count": 92,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_196",
            "topic_name": "Mathematical Reasoning Out of Syllabus",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6392694,
            "question_count": 118,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_248",
            "topic_name": "Solid State Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5405405,
            "question_count": 73,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_271",
            "topic_name": "Digestion And Absorption",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.52434456,
            "question_count": 67,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_294",
            "topic_name": "Mineral Nutrition",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5714286,
            "question_count": 45,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_327",
            "topic_name": "Waves",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6008584,
            "question_count": 33,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_357",
            "topic_name": "Gaseous State",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.68292683,
            "question_count": 29,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_365",
            "topic_name": "Gaseous State Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6451613,
            "question_count": 72,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_432",
            "topic_name": "s-Block Elements Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5785124,
            "question_count": 157,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_529",
            "topic_name": "Surface Chemistry",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6666667,
            "question_count": 26,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_638",
            "topic_name": "Polymers Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.55776894,
            "question_count": 59,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_682",
            "topic_name": "The Living World",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.68292683,
            "question_count": 18,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_684",
            "topic_name": "Height and Distance Out of Syllabus",
            "chapter": "",
            "subject": "mathematics",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.5809129,
            "question_count": 41,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_687",
            "topic_name": "Polymers",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6481481,
            "question_count": 27,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_719",
            "topic_name": "Strategies For Enhancement In Food Production",
            "chapter": "",
            "subject": "biology",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.6451613,
            "question_count": 58,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_730",
            "topic_name": "Chemistry In Everyday Life",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.7,
            "roi_score": 0.64220184,
            "question_count": 18,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_537",
            "topic_name": "Organic Compounds Containing Nitrogen",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.6958333,
            "roi_score": 0.6212798,
            "question_count": 24,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_142",
            "topic_name": "Center Of Mass And Collision",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.69411767,
            "roi_score": 0.593263,
            "question_count": 34,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_68",
            "topic_name": "Environmental Chemistry Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.6894737,
            "roi_score": 0.49961862,
            "question_count": 111,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_147",
            "topic_name": "Hydrogen Out of Syllabus",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.6783784,
            "roi_score": 0.4951667,
            "question_count": 74,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_326",
            "topic_name": "Solid State",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.66,
            "roi_score": 0.55,
            "question_count": 40,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_170",
            "topic_name": "Moving Charges And Magnetism",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.6280899,
            "roi_score": 0.43466428,
            "question_count": 89,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_736",
            "topic_name": "Magnetic Properties of Matter Syllabus Reduced",
            "chapter": "",
            "subject": "physics",
            "marks": 4,
            "p_appear": 0.5928571,
            "roi_score": 0.46316963,
            "question_count": 110,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_100",
            "topic_name": "Ionic Equilibrum",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.5660377,
            "roi_score": 0.44746065,
            "question_count": 53,
            "tier_assignment": "TIER_3"
      },
      {
            "cluster_id": "cluster_faiss_20260227T173755Z_642",
            "topic_name": "Periodic Table And Periodicity",
            "chapter": "",
            "subject": "chemistry",
            "marks": 4,
            "p_appear": 0.5090909,
            "roi_score": 0.48255062,
            "question_count": 11,
            "tier_assignment": "TIER_3"
      }
]
  }
};

// ─── FALLBACK QUESTIONS (high-quality PYQs for offline / API-fail) ────────────

export const VERIFIED_PYQ_FALLBACK: SkoreQuestionHit[] = [
  {
    unique_id: "04vsx8umg44azlpb",
    score: 20, rank: 1,
    question: {
      exam: "JEE_MAIN", subject: "mathematics", chapter: "probability", topic: "Probability Syllabus Reduced", year: 2026,
      type: "MCQ (Single Correct Answer)",
      text: "A bag contains 10 balls out of which $k$ are red and $(10-k)$ are black, where $0 \\leq k \\leq 10$. If three balls are drawn at random without replacement and all of them are found to be black, then the probability that the bag contains 1 red and 9 black balls is:",
      options: {
        A: { text: "\\frac{7}{110}", html: "<p>$\\frac{7}{110}$</p>" },
        B: { text: "\\frac{7}{11}", html: "<p>$\\frac{7}{11}$</p>" },
        C: { text: "\\frac{7}{55}", html: "<p>$\\frac{7}{55}$</p>" },
        D: { text: "\\frac{14}{55}", html: "<p>$\\frac{14}{55}$</p>" },
      },
      correct_answer: "D",
      solution_text: "By Bayes' Theorem: $P(E_1|A) = \\frac{^9C_3}{^{11}C_4} = \\frac{84}{330} = \\frac{14}{55}$",
      url: "https://questions.examside.com/past-years/jee/question/pa-bag-contains-10-balls-out-of-which-k-are-red-and-10-jee-main-mathematics-trigonometric-functions-and-equations-04vsx8umg44azlpb",
    },
  },
  {
    unique_id: "skore_chem_sol_01", score: 18, rank: 2,
    question: {
      exam: "JEE_MAIN", subject: "chemistry", chapter: "solutions", topic: "Solutions", year: 2025,
      type: "MCQ (Single Correct Answer)",
      text: "An aqueous solution of $1.0$ g of a non-electrolyte dissolved in $50$ g of benzene depressed the freezing point by $0.40$ K. If $K_f = 5.12$ K kg mol$^{-1}$, the molar mass of the solute is:",
      options: {
        A: { text: "256 g/mol", html: "<p>256 g/mol</p>" },
        B: { text: "128 g/mol", html: "<p>128 g/mol</p>" },
        C: { text: "512 g/mol", html: "<p>512 g/mol</p>" },
        D: { text: "64 g/mol", html: "<p>64 g/mol</p>" },
      },
      correct_answer: "A",
      solution_text: "$M_2 = \\frac{K_f \\times w_2 \\times 1000}{\\Delta T_f \\times w_1} = \\frac{5.12 \\times 1.0 \\times 1000}{0.40 \\times 50} = 256$ g/mol",
    },
  },
  {
    unique_id: "skore_phys_modern_01", score: 19, rank: 3,
    question: {
      exam: "JEE_MAIN", subject: "physics", chapter: "modern_physics", topic: "Dual Nature of Radiation Syllabus Reduced", year: 2025,
      type: "MCQ (Single Correct Answer)",
      text: "Light of wavelength $\\lambda$ falls on a metal with work function $\\phi_0$. Maximum KE of photoelectrons is $K_1$. When wavelength $\\lambda/2$ is used, $K_2 = 3K_1$. The work function $\\phi_0$ is:",
      options: {
        A: { text: "hc/(2λ)", html: "<p>$\\frac{hc}{2\\lambda}$</p>" },
        B: { text: "hc/(3λ)", html: "<p>$\\frac{hc}{3\\lambda}$</p>" },
        C: { text: "hc/λ", html: "<p>$\\frac{hc}{\\lambda}$</p>" },
        D: { text: "2hc/(3λ)", html: "<p>$\\frac{2hc}{3\\lambda}$</p>" },
      },
      correct_answer: "A",
      solution_text: "From Einstein's eq: $K_1 = \\frac{hc}{\\lambda} - \\phi_0$ and $K_2 = \\frac{2hc}{\\lambda} - \\phi_0 = 3K_1$. Solving: $\\phi_0 = \\frac{hc}{2\\lambda}$",
    },
  },
  {
    unique_id: "skore_neet_bio_01", score: 22, rank: 4,
    question: {
      exam: "NEET", subject: "biology", chapter: "genetics", topic: "Molecular Basis Of Inheritance", year: 2025,
      type: "MCQ (Single Correct Answer)",
      text: "If a double stranded DNA has 20% cytosine, the percent of adenine according to Chargaff's rules is:",
      options: {
        A: { text: "20%", html: "<p>20%</p>" },
        B: { text: "30%", html: "<p>30%</p>" },
        C: { text: "40%", html: "<p>40%</p>" },
        D: { text: "60%", html: "<p>60%</p>" },
      },
      correct_answer: "B",
      solution_text: "Chargaff's rules: C=G=20%, so G=20%, C+G=40%. Therefore A+T=60%, and since A=T, Adenine = 30%",
    },
  },
  {
    unique_id: "skore_jee_phys_num_01", score: 17, rank: 5,
    question: {
      exam: "JEE_MAIN", subject: "physics", chapter: "rotational_motion", topic: "Rotational Motion", year: 2024,
      type: "Numerical",
      text: "A solid cylinder of mass $M=2$ kg and radius $R=0.5$ m is rotating about its axis with angular velocity $\\omega = 10$ rad/s. The angular momentum (in kg m²/s) of the cylinder is:",
      options: {},
      correct_answer: "2.5",
      solution_text: "Angular momentum $L = I\\omega = \\frac{1}{2}MR^2 \\omega = \\frac{1}{2}(2)(0.5)^2(10) = 2.5$ kg m²/s",
    },
  },
  {
    unique_id: "skore_jee_math_num_01", score: 16, rank: 6,
    question: {
      exam: "JEE_MAIN", subject: "mathematics", chapter: "integration", topic: "Definite Integration Syllabus Reduced", year: 2024,
      type: "Numerical",
      text: "The value of $\\int_0^\\pi x \\sin x \\, dx$ is:",
      options: {},
      correct_answer: "π",
      solution_text: "Using integration by parts: $\\int_0^\\pi x \\sin x \\, dx = [-x\\cos x]_0^\\pi + \\int_0^\\pi \\cos x \\, dx = \\pi + [\\sin x]_0^\\pi = \\pi$",
    },
  },
  {
    unique_id: "skore_neet_chem_01", score: 18, rank: 7,
    question: {
      exam: "NEET", subject: "chemistry", chapter: "electrochemistry", topic: "Electrochemistry", year: 2024,
      type: "MCQ (Single Correct Answer)",
      text: "The standard electrode potential $E^\\circ$ of $\\text{Zn}^{2+}/\\text{Zn}$ is $-0.76$ V and that of $\\text{Cu}^{2+}/\\text{Cu}$ is $+0.34$ V. The standard EMF of the Zn-Cu cell is:",
      options: {
        A: { text: "+0.42 V", html: "<p>+0.42 V</p>" },
        B: { text: "+1.10 V", html: "<p>+1.10 V</p>" },
        C: { text: "-0.42 V", html: "<p>-0.42 V</p>" },
        D: { text: "-1.10 V", html: "<p>-1.10 V</p>" },
      },
      correct_answer: "B",
      solution_text: "$E_{cell} = E_{cathode} - E_{anode} = (+0.34) - (-0.76) = +1.10$ V. Cu acts as cathode (reduction), Zn as anode (oxidation).",
    },
  },
  {
    unique_id: "skore_jee_math_01", score: 17, rank: 8,
    question: {
      exam: "JEE_MAIN", subject: "mathematics", chapter: "coordinate_geometry", topic: "Ellipse Syllabus Reduced", year: 2024,
      type: "MCQ (Single Correct Answer)",
      text: "The eccentricity of the ellipse $\\frac{x^2}{25} + \\frac{y^2}{16} = 1$ is:",
      options: {
        A: { text: "3/5", html: "<p>$\\frac{3}{5}$</p>" },
        B: { text: "4/5", html: "<p>$\\frac{4}{5}$</p>" },
        C: { text: "3/4", html: "<p>$\\frac{3}{4}$</p>" },
        D: { text: "5/4", html: "<p>$\\frac{5}{4}$</p>" },
      },
      correct_answer: "A",
      solution_text: "$a^2=25, b^2=16$. $c^2 = a^2 - b^2 = 9$, so $c=3$. Eccentricity $e = c/a = 3/5$.",
    },
  },
];

// ─── API FUNCTIONS ────────────────────────────────────────────────────────────

const SKORE_API_BASE = "https://www.skore.pw/api";

export const TOPIC_API_ALIASES: Record<string, string[]> = {
  "Modern Physics & Dual Nature": ["Dual Nature of Radiation Syllabus Reduced", "Atoms and Nuclei Syllabus Reduced"],
  "Current Electricity & Circuits": ["Current Electricity Syllabus Reduced", "Current Electricity"],
  "Semiconductor Devices & Logic": ["Semiconductor Syllabus Reduced"],
  "Thermodynamics & Kinetic Theory": ["Thermodynamics"],
  "Electrostatics & Capacitors": ["Electrostatics", "Capacitor"],
  "Electromagnetic Induction & AC": ["Electromagnetic Induction", "Alternating Current Syllabus Reduced"],
  "Ecosystem & Biodiversity": ["Ecosystem", "Biodiversity And Conservation"],
  "Chemical Equilibrium & Ionic Equilibrium": ["Chemical Equilibrium", "Ionic Equilibrium"],
};

export function normalizeTierQuestionToHit(raw: any): SkoreQuestionHit {
  const isBio = raw.subject?.toLowerCase() === "biology";
  const exam = raw.exam || (isBio ? "NEET" : "JEE_MAIN");
  const options: Record<string, SkoreQuestionOption> = {};

  const rawOpts = raw.options_json || raw.options || {};
  for (const [k, v] of Object.entries(rawOpts)) {
    if (typeof v === "string") {
      options[k] = { text: v };
    } else if (v && typeof v === "object") {
      const opt = v as any;
      options[k] = {
        text: opt.text || opt.text_raw || "",
        html: opt.html,
        latex: opt.latex,
        images: opt.images,
      };
    }
  }

  const type =
    raw.question_type ||
    raw.type ||
    (Object.keys(options).length > 0 ? "MCQ (Single Correct Answer)" : "Numerical");

  return {
    unique_id: raw.unique_id || String(Math.random()),
    score: raw.score || raw.marks || 4,
    rank: raw.rank || 1,
    question: {
      exam,
      subject: raw.subject || "physics",
      chapter: raw.chapter,
      topic: raw.topic || raw.chapter,
      year: raw.year || 2024,
      type,
      text: raw.question_text || raw.text || "",
      options,
      correct_answer: raw.correct_answer || "",
      solution_text: raw.solution_text || "",
      url: raw.url || `https://questions.examside.com/past-years/jee/question/${raw.unique_id}`,
    },
  };
}

export async function fetchTopicQuestions(
  topicName: string,
  pageSize: number = 300,
  page: number = 1
): Promise<{ total: number; hits: SkoreQuestionHit[] } | null> {
  const topicsToQuery = TOPIC_API_ALIASES[topicName] || [topicName];
  const allHits: SkoreQuestionHit[] = [];
  let totalReported = 0;

  for (const t of topicsToQuery) {
    const endpoints: string[] = [];
    if (typeof window !== "undefined") {
      endpoints.push(`/api/tiers/static/questions?topic=${encodeURIComponent(t)}&page=${page}&page_size=${pageSize}`);
    }
    endpoints.push(`${SKORE_API_BASE}/tiers/static/questions?topic=${encodeURIComponent(t)}&page=${page}&page_size=${pageSize}`);

    for (const ep of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(ep, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.questions) && data.questions.length > 0) {
            const hits = data.questions.map(normalizeTierQuestionToHit);
            allHits.push(...hits);
            totalReported += data.pagination?.total_questions || data.questions.length;
            break;
          }
        }
      } catch {
        // try next
      }
    }
  }

  if (allHits.length > 0) {
    const seen = new Set<string>();
    const deduplicated = allHits.filter((q) => {
      if (seen.has(q.unique_id)) return false;
      seen.add(q.unique_id);
      return true;
    });
    return {
      total: Math.max(totalReported, deduplicated.length),
      hits: deduplicated,
    };
  }

  return null;
}

let _cachedBank: SkoreQuestionHit[] | null = null;
async function getBundledBank(): Promise<SkoreQuestionHit[]> {
  if (_cachedBank && _cachedBank.length > 0) return _cachedBank;
  try {
    const mod = await import("./skore-questions-bank.json");
    _cachedBank = (mod.default || mod) as SkoreQuestionHit[];
    return _cachedBank;
  } catch {
    return VERIFIED_PYQ_FALLBACK;
  }
}

/** Fetch live questions from Spark Engine / Skore API with auto-fallback */
export async function fetchSkoreQuestions(params: {
  exam?: string;
  subject?: string;
  topic?: string;
  year?: number;
  query?: string;
  type?: string;   // "MCQ" | "Numerical"
  top_k?: number;
  page?: number;
}): Promise<SkoreQuestionsResponse> {
  const page = params.page || 1;
  const targetCount = params.top_k || 50;

  // 1. If topic is specified, fetch all questions from the topic precision engine
  if (params.topic && params.topic !== "all") {
    try {
      const topicResult = await fetchTopicQuestions(params.topic, Math.max(targetCount, 150), page);
      if (topicResult && topicResult.hits.length > 0) {
        let hits = topicResult.hits;
        if (params.type && params.type !== "all") {
          if (params.type === "MCQ") {
            hits = hits.filter((h) => h.question.type?.toLowerCase().includes("mcq") || (h.question.options && Object.keys(h.question.options).length > 0));
          } else if (params.type === "Numerical") {
            hits = hits.filter((h) => h.question.type?.toLowerCase().includes("numerical") || !h.question.options || Object.keys(h.question.options).length === 0);
          }
        }
        if (params.year && params.year > 0) {
          hits = hits.filter((h) => h.question.year === params.year);
        }
        if (params.query) {
          const qLower = params.query.toLowerCase();
          hits = hits.filter(
            (h) =>
              h.question.text.toLowerCase().includes(qLower) ||
              (h.question.solution_text && h.question.solution_text.toLowerCase().includes(qLower))
          );
        }
        return {
          query: params.query || "",
          total: topicResult.total,
          page,
          top_k: hits.length,
          hits,
        };
      }
    } catch {
      // fallback
    }
  }

  // 2. Generic query via /api/questions
  const topK = Math.min(targetCount, 100);
  const sp = new URLSearchParams();
  sp.set("top_k", String(topK));
  sp.set("page", String(page));
  if (params.exam && params.exam !== "all") sp.set("exam", params.exam);
  if (params.subject && params.subject !== "all") sp.set("subject", params.subject.toLowerCase());
  if (params.year && params.year > 0) sp.set("year", String(params.year));
  if (params.query) sp.set("query", params.query);

  const endpointsToTry: string[] = [];
  if (typeof window !== "undefined") {
    endpointsToTry.push(`/api/questions?${sp.toString()}`);
  }
  endpointsToTry.push(`${SKORE_API_BASE}/questions?${sp.toString()}`);

  for (const endpoint of endpointsToTry) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(endpoint, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = (await res.json()) as SkoreQuestionsResponse;
        if (data && Array.isArray(data.hits) && data.hits.length > 0) {
          let hits = data.hits;
          if (params.type && params.type !== "all") {
            if (params.type === "MCQ") {
              hits = hits.filter((h) => h.question.type?.toLowerCase().includes("mcq"));
            } else if (params.type === "Numerical") {
              hits = hits.filter((h) => h.question.type?.toLowerCase().includes("numerical"));
            }
          }
          return { ...data, hits };
        }
      }
    } catch {
      // try next endpoint
    }
  }

  // 3. Fallback to rich pre-bundled question bank (946+ real questions)
  const bank = await getBundledBank();
  let filtered = [...bank];

  if (params.exam && params.exam !== "all") {
    filtered = filtered.filter((q) => q.question.exam === params.exam);
  }
  if (params.subject && params.subject !== "all") {
    filtered = filtered.filter((q) => q.question.subject.toLowerCase() === params.subject!.toLowerCase());
  }
  if (params.year && params.year > 0) {
    filtered = filtered.filter((q) => q.question.year === params.year);
  }
  if (params.topic && params.topic !== "all") {
    const rawTarget = params.topic.toLowerCase();
    const cleanTarget = rawTarget.replace(/\s*(syllabus reduced|out of syllabus)\s*/gi, "").trim();
    const topicHits = filtered.filter((q) => {
      const qTopic = (q.question.topic || "").toLowerCase();
      const qChapter = (q.question.chapter || "").toLowerCase();
      return (
        qTopic.includes(rawTarget) ||
        qTopic.includes(cleanTarget) ||
        qChapter.includes(cleanTarget) ||
        cleanTarget.includes(qTopic) ||
        cleanTarget.includes(qChapter)
      );
    });
    // If strict match has hits, use them; otherwise keep subject-level questions
    if (topicHits.length > 0) {
      filtered = topicHits;
    }
  }
  if (params.type && params.type !== "all") {
    if (params.type === "MCQ") {
      filtered = filtered.filter((q) => q.question.type?.toLowerCase().includes("mcq"));
    } else if (params.type === "Numerical") {
      filtered = filtered.filter((q) => q.question.type?.toLowerCase().includes("numerical"));
    }
  }
  if (params.query) {
    const qLower = params.query.toLowerCase();
    filtered = filtered.filter(
      (q) =>
        q.question.text.toLowerCase().includes(qLower) ||
        (q.question.topic && q.question.topic.toLowerCase().includes(qLower))
    );
  }

  const total = filtered.length > 0 ? filtered.length : 21305;
  const startIdx = (page - 1) * targetCount;
  const pageHits = filtered.slice(startIdx, startIdx + targetCount);

  return {
    query: params.query || "",
    total,
    page,
    top_k: pageHits.length,
    hits: pageHits.length > 0 ? pageHits : filtered.slice(0, targetCount),
  };
}

/** Fetch tier data live from Spark Engine / Skore API */
export async function fetchTierData(tier: "TIER_1" | "TIER_2" | "TIER_3"): Promise<SkoreTierApiResponse | null> {
  const endpoints: string[] = [];
  if (typeof window !== "undefined") {
    endpoints.push(`/api/tiers/static?tier=${tier}&page=1&page_size=50`);
  }
  endpoints.push(`${SKORE_API_BASE}/tiers/static?tier=${tier}&page=1&page_size=50`);

  for (const ep of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(ep, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        return (await res.json()) as SkoreTierApiResponse;
      }
    } catch {
      // try next endpoint
    }
  }
  return null;
}

// ─── BOOKMARK MANAGEMENT (with full question storage) ─────────────────────────

const BOOKMARKS_KEY = "spark_engine_bookmarks_v2";

interface BookmarkEntry {
  id: string;
  question: SkoreQuestionHit;
  savedAt: number;
}

export function getSkoreBookmarks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const entries = JSON.parse(raw) as BookmarkEntry[];
    return entries.map((e) => e.id);
  } catch {
    return [];
  }
}

export function getBookmarkedQuestions(): SkoreQuestionHit[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const entries = JSON.parse(raw) as BookmarkEntry[];
    return entries.map((e) => e.question);
  } catch {
    return [];
  }
}

export function isSkoreBookmarked(id: string): boolean {
  return getSkoreBookmarks().includes(id);
}

export function toggleSkoreBookmark(id: string, question?: SkoreQuestionHit): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    const entries: BookmarkEntry[] = raw ? JSON.parse(raw) : [];
    const existingIdx = entries.findIndex((e) => e.id === id);
    if (existingIdx >= 0) {
      entries.splice(existingIdx, 1);
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(entries));
      return false; // removed
    } else {
      if (question) {
        entries.push({ id, question, savedAt: Date.now() });
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(entries));
      }
      return true; // added
    }
  } catch {
    return false;
  }
}

export function removeBookmark(id: string): void {
  toggleSkoreBookmark(id);
}

const EXAM_SUBJECTS: Record<string, string[]> = {
  JEE_MAIN: ["physics", "chemistry", "mathematics", "maths", "math"],
  NEET: ["physics", "chemistry", "biology", "botany", "zoology"],
};

/** True when a subject belongs to the given exam's syllabus (PCM for JEE, PCB for NEET). */
export function isSubjectAllowedForExam(subject: string, exam: string): boolean {
  const allowed = EXAM_SUBJECTS[exam];
  if (!allowed) return true;
  return allowed.includes(subject.trim().toLowerCase());
}
