// Editable syllabus templates: exam -> subject -> class level -> chapters.
// chapter_key is stable — never change it once users have rated a chapter.

export type ExamKey = "jee" | "neet";
export type ClassLevel = 0 | 11 | 12;
export type Chapter = { key: string; title: string; note?: string; custom?: boolean; id?: string };
export type Subject = { key: string; name: string; classes: Record<ClassLevel, Chapter[]> };

const NTA_NOTE = "Check the official NTA syllabus; may be removed";

const slug = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function subject(exam: ExamKey, name: string, c11: string[], c12: string[], notes: string[] = []): Subject {
  const key = slug(name);
  const mk = (lvl: ClassLevel) => (t: string): Chapter => ({
    key: `${exam}.${key}.${lvl}.${slug(t)}`,
    title: t,
    ...(notes.includes(t) ? { note: NTA_NOTE } : {}),
  });
  return { key, name, classes: { 0: [], 11: c11.map(mk(11)), 12: c12.map(mk(12)) } };
}

const JEE_NOTES = ["Communication Systems", "States of Matter", "Polymers", "Metallurgy", "Chemistry in Everyday Life"];

export const SYLLABUS: Record<ExamKey, { name: string; subjects: Subject[] }> = {
  jee: {
    name: "JEE",
    subjects: [
      subject("jee", "Physics",
        ["Units and Dimensions", "Errors in Measurement", "Motion in One Dimension", "Motion in Two Dimensions", "Relative Motion", "Laws of Motion", "Friction", "Work, Energy and Power", "Circular Motion", "Center of Mass and Collisions", "Rotational Motion", "Gravitation", "Mechanical Properties of Solids", "Mechanical Properties of Fluids", "Thermal Properties of Matter", "Thermodynamics", "Kinetic Theory of Gases", "Oscillations", "Waves and Sound"],
        ["Electrostatics", "Capacitors", "Current Electricity", "Magnetic Effects of Current", "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current", "Electromagnetic Waves", "Ray Optics", "Wave Optics", "Dual Nature of Matter", "Atoms", "Nuclei", "Semiconductors", "Communication Systems", "Experimental Physics"],
        JEE_NOTES),
      subject("jee", "Chemistry",
        ["Some Basic Concepts of Chemistry", "Atomic Structure", "Periodic Table and Periodicity", "Chemical Bonding", "States of Matter", "Thermodynamics", "Chemical Equilibrium", "Ionic Equilibrium", "Redox Reactions", "General Organic Chemistry", "Purification and Characterisation of Organic Compounds", "Hydrocarbons", "Isomerism"],
        ["Solid State", "Solutions", "Electrochemistry", "Chemical Kinetics", "d and f Block Elements", "Coordination Compounds", "p-Block Elements", "Haloalkanes and Haloarenes", "Alcohols, Phenols and Ethers", "Aldehydes and Ketones", "Carboxylic Acids", "Amines", "Biomolecules", "Polymers", "Chemistry in Everyday Life", "Metallurgy", "Qualitative Analysis"],
        JEE_NOTES),
      subject("jee", "Mathematics",
        ["Sets, Relations and Functions", "Complex Numbers", "Quadratic Equations", "Sequences and Series", "Permutations and Combinations", "Binomial Theorem", "Straight Lines", "Circles", "Parabola", "Ellipse", "Hyperbola", "Trigonometry", "Inverse Trigonometric Functions"],
        ["Limits, Continuity and Differentiability", "Application of Derivatives", "Indefinite Integration", "Definite Integration", "Area Under Curves", "Differential Equations", "Matrices and Determinants", "Vector Algebra", "Three Dimensional Geometry", "Probability", "Statistics"]),
    ],
  },
  neet: {
    name: "NEET",
    subjects: [
      subject("neet", "Physics",
        ["Units and Measurements", "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion", "Work, Energy and Power", "System of Particles and Rotational Motion", "Gravitation", "Mechanical Properties of Solids", "Mechanical Properties of Fluids", "Thermal Properties of Matter", "Thermodynamics", "Kinetic Theory", "Oscillations", "Waves"],
        ["Electric Charges and Fields", "Electrostatic Potential and Capacitance", "Current Electricity", "Moving Charges and Magnetism", "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current", "Electromagnetic Waves", "Ray Optics and Optical Instruments", "Wave Optics", "Dual Nature of Radiation and Matter", "Atoms", "Nuclei", "Semiconductor Electronics", "Experimental Skills"]),
      subject("neet", "Chemistry",
        ["Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements and Periodicity in Properties", "Chemical Bonding and Molecular Structure", "Thermodynamics", "Equilibrium", "Redox Reactions", "Organic Chemistry: Some Basic Principles and Techniques", "Hydrocarbons"],
        ["Solutions", "Electrochemistry", "Chemical Kinetics", "The d- and f-Block Elements", "Coordination Compounds", "Haloalkanes and Haloarenes", "Alcohols, Phenols and Ethers", "Aldehydes, Ketones and Carboxylic Acids", "Amines", "Biomolecules", "p-Block Elements", "Principles Related to Practical Chemistry"]),
      subject("neet", "Botany",
        ["The Living World", "Biological Classification", "Plant Kingdom", "Morphology of Flowering Plants", "Anatomy of Flowering Plants", "Cell: The Unit of Life", "Cell Cycle and Cell Division", "Photosynthesis in Higher Plants", "Respiration in Plants", "Plant Growth and Development"],
        ["Sexual Reproduction in Flowering Plants", "Principles of Inheritance and Variation", "Molecular Basis of Inheritance", "Organisms and Populations", "Ecosystem", "Biodiversity and Conservation"]),
      subject("neet", "Zoology",
        ["Animal Kingdom", "Structural Organisation in Animals", "Biomolecules", "Breathing and Exchange of Gases", "Body Fluids and Circulation", "Excretory Products and their Elimination", "Locomotion and Movement", "Neural Control and Coordination", "Chemical Coordination and Integration"],
        ["Human Reproduction", "Reproductive Health", "Evolution", "Human Health and Disease", "Microbes in Human Welfare", "Biotechnology: Principles and Processes", "Biotechnology and its Applications"]),
    ],
  },
};

export const NTA_URL: Record<ExamKey, string> = {
  jee: "https://jeemain.nta.nic.in/",
  neet: "https://neet.nta.nic.in/",
};

export const pct = (stars: number, chapters: number) => (chapters ? Math.round((stars / (3 * chapters)) * 100) : 0);
