// ============================================================================
// OFFICIAL CHAPTER-WISE PYQ & PRACTICE CATALOG EXTRACTED FROM JEEPREP & NTA
// Total: 113 Chapters across Physics, Chemistry, Mathematics & Biology
// ============================================================================

export interface ChapterWiseItem {
  id: string;
  chapterId?: string | number;
  name: string;
  subject: "Physics" | "Chemistry" | "Mathematics" | "Botany" | "Zoology" | string;
  exam: "jee" | "neet" | "all";
  pyqCount: number;
  approvedCount: number;
  mockCount: number;
  weightage: string;
  importantTopics: string[];
  totalTopicsCount: number;
  slug: string;
}

export const CHAPTER_WISE_CATALOG: ChapterWiseItem[] = [
  {
    "id": "jp-phy-4",
    "chapterId": 4,
    "name": "Units and Dimensions",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 94,
    "approvedCount": 112,
    "mockCount": 18,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Physical quantities",
      "Dimensional analysis",
      "Least count and precision of instruments",
      "Significant figures"
    ],
    "totalTopicsCount": 4,
    "slug": "units-and-dimensions"
  },
  {
    "id": "jp-phy-5",
    "chapterId": 5,
    "name": "Errors in Measurement",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 57,
    "approvedCount": 74,
    "mockCount": 17,
    "weightage": "5% Weightage",
    "importantTopics": [
      "Types of errors",
      "Combination of errors",
      "Significant figures",
      "Errors in Measurement Other"
    ],
    "totalTopicsCount": 4,
    "slug": "errors-in-measurement"
  },
  {
    "id": "jp-phy-6",
    "chapterId": 6,
    "name": "Motion in a Straight Line",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 100,
    "approvedCount": 128,
    "mockCount": 28,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Motion in 1D",
      "Velocity & acceleration",
      "Relative motion",
      "Motion in a Straight Line Other",
      "Motion under gravity"
    ],
    "totalTopicsCount": 8,
    "slug": "motion-in-a-straight-line"
  },
  {
    "id": "jp-phy-7",
    "chapterId": 7,
    "name": "Laws of Motion",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 146,
    "approvedCount": 174,
    "mockCount": 28,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Newton’s laws",
      "Friction",
      "Free body diagrams",
      "Circular motion basics",
      "Laws of Motion Other"
    ],
    "totalTopicsCount": 8,
    "slug": "laws-of-motion"
  },
  {
    "id": "jp-phy-8",
    "chapterId": 8,
    "name": "Work, Energy and Power",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 137,
    "approvedCount": 166,
    "mockCount": 29,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Work-energy theorem",
      "Kinetic & potential energy",
      "Power",
      "Conservative forces",
      "Work, Energy and Power Other"
    ],
    "totalTopicsCount": 8,
    "slug": "work-energy-and-power"
  },
  {
    "id": "jp-phy-9",
    "chapterId": 9,
    "name": "Rotational Motion",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 206,
    "approvedCount": 246,
    "mockCount": 40,
    "weightage": "18% Weightage",
    "importantTopics": [
      "Torque",
      "Moment of inertia",
      "Angular momentum",
      "Rolling motion",
      "Rotational Motion Other"
    ],
    "totalTopicsCount": 8,
    "slug": "rotational-motion"
  },
  {
    "id": "jp-phy-10",
    "chapterId": 10,
    "name": "Gravitation",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 145,
    "approvedCount": 165,
    "mockCount": 20,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Newton's law of gravitation",
      "Gravitational field & potential",
      "Escape velocity",
      "Satellites & orbital motion",
      "Kepler's laws"
    ],
    "totalTopicsCount": 6,
    "slug": "gravitation"
  },
  {
    "id": "jp-phy-11",
    "chapterId": 11,
    "name": "Mechanical Properties of Solids",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 85,
    "approvedCount": 98,
    "mockCount": 13,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Elastic & plastic behavior",
      "Stress & strain",
      "Hooke's law",
      "Mechanical Properties of Solids Other",
      "Young's modulus, Bulk modulus, Rigidity modulus"
    ],
    "totalTopicsCount": 6,
    "slug": "mechanical-properties-of-solids"
  },
  {
    "id": "jp-phy-12",
    "chapterId": 12,
    "name": "Oscillations",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 132,
    "approvedCount": 154,
    "mockCount": 22,
    "weightage": "12% Weightage",
    "importantTopics": [
      "SHM",
      "Energy in SHM",
      "Damped oscillations",
      "Oscillations Other",
      "Simple pendulum"
    ],
    "totalTopicsCount": 6,
    "slug": "oscillations"
  },
  {
    "id": "jp-phy-13",
    "chapterId": 13,
    "name": "Waves",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 90,
    "approvedCount": 109,
    "mockCount": 19,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Wave motion",
      "Sound waves",
      "Doppler effect",
      "Waves Other",
      "Standing waves and harmonics"
    ],
    "totalTopicsCount": 7,
    "slug": "waves"
  },
  {
    "id": "jp-phy-14",
    "chapterId": 14,
    "name": "Thermal Properties of Matter",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 71,
    "approvedCount": 89,
    "mockCount": 18,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Thermal expansion",
      "Specific heat capacity",
      "Calorimetry",
      "Heat transfer - conduction, convection, radiation",
      "Newton's law of cooling"
    ],
    "totalTopicsCount": 6,
    "slug": "thermal-properties-of-matter"
  },
  {
    "id": "jp-phy-15",
    "chapterId": 15,
    "name": "Thermodynamics",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 143,
    "approvedCount": 173,
    "mockCount": 30,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Laws of thermodynamics",
      "Heat & temperature",
      "Carnot engine",
      "Entropy basics",
      "Thermodynamics Other"
    ],
    "totalTopicsCount": 5,
    "slug": "thermodynamics"
  },
  {
    "id": "jp-phy-16",
    "chapterId": 16,
    "name": "Kinetic Theory of Gases",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 117,
    "approvedCount": 137,
    "mockCount": 20,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Gas laws",
      "RMS velocity",
      "Degrees of freedom",
      "Kinetic Theory of Gases Other"
    ],
    "totalTopicsCount": 4,
    "slug": "kinetic-theory-of-gases"
  },
  {
    "id": "jp-phy-17",
    "chapterId": 17,
    "name": "Electric Charges and Fields",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 135,
    "approvedCount": 226,
    "mockCount": 91,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Coulomb's law",
      "Electric field & potential",
      "Electric Charges and Fields Other",
      "Electric dipole",
      "Gauss's law and applications"
    ],
    "totalTopicsCount": 10,
    "slug": "electric-charges-and-fields"
  },
  {
    "id": "jp-phy-18",
    "chapterId": 18,
    "name": "Current Electricity",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 233,
    "approvedCount": 254,
    "mockCount": 21,
    "weightage": "21% Weightage",
    "importantTopics": [
      "Ohm's law",
      "Kirchhoff laws",
      "Resistivity",
      "Current Electricity Other",
      "Wheatstone bridge and Metre bridge"
    ],
    "totalTopicsCount": 7,
    "slug": "current-electricity"
  },
  {
    "id": "jp-phy-19",
    "chapterId": 19,
    "name": "Magnetism",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 86,
    "approvedCount": 136,
    "mockCount": 50,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Magnetic field",
      "Biot-Savart law",
      "Ampere's law",
      "Magnetism Other",
      "Bar magnet and magnetic dipole"
    ],
    "totalTopicsCount": 7,
    "slug": "magnetism"
  },
  {
    "id": "jp-phy-20",
    "chapterId": 20,
    "name": "Moving Charges and Magnetism",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 145,
    "approvedCount": 179,
    "mockCount": 34,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Force on a moving charge",
      "Cyclotron",
      "Force on a current carrying conductor",
      "Torque on a current loop",
      "Moving coil galvanometer"
    ],
    "totalTopicsCount": 6,
    "slug": "moving-charges-and-magnetism"
  },
  {
    "id": "jp-phy-21",
    "chapterId": 21,
    "name": "Electromagnetic Induction",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 107,
    "approvedCount": 125,
    "mockCount": 18,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Faraday's law",
      "Lenz law",
      "Inductance",
      "Electromagnetic Induction Other"
    ],
    "totalTopicsCount": 4,
    "slug": "electromagnetic-induction"
  },
  {
    "id": "jp-phy-22",
    "chapterId": 22,
    "name": "Alternating Current",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 100,
    "approvedCount": 123,
    "mockCount": 23,
    "weightage": "9% Weightage",
    "importantTopics": [
      "AC circuits",
      "RMS values",
      "Reactance",
      "Alternating Current Other"
    ],
    "totalTopicsCount": 4,
    "slug": "alternating-current"
  },
  {
    "id": "jp-phy-23",
    "chapterId": 23,
    "name": "Ray Optics",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 173,
    "approvedCount": 213,
    "mockCount": 40,
    "weightage": "15% Weightage",
    "importantTopics": [
      "Reflection & refraction",
      "Lenses & mirrors",
      "Optical instruments",
      "Ray Optics Other"
    ],
    "totalTopicsCount": 4,
    "slug": "ray-optics"
  },
  {
    "id": "jp-phy-24",
    "chapterId": 24,
    "name": "Wave Optics",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 117,
    "approvedCount": 137,
    "mockCount": 20,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Interference",
      "Diffraction",
      "Polarization",
      "Wave Optics Other"
    ],
    "totalTopicsCount": 4,
    "slug": "wave-optics"
  },
  {
    "id": "jp-phy-26",
    "chapterId": 26,
    "name": "Atoms",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 86,
    "approvedCount": 99,
    "mockCount": 13,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Alpha particle scattering",
      "Rutherford's model",
      "Bohr's model",
      "Hydrogen spectrum",
      "Energy levels"
    ],
    "totalTopicsCount": 6,
    "slug": "atoms"
  },
  {
    "id": "jp-phy-27",
    "chapterId": 27,
    "name": "Nuclei",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 95,
    "approvedCount": 114,
    "mockCount": 19,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Nuclear composition",
      "Binding energy",
      "Radioactivity",
      "Alpha, beta, gamma decay",
      "Nuclear fission & fusion"
    ],
    "totalTopicsCount": 6,
    "slug": "nuclei"
  },
  {
    "id": "jp-phy-28",
    "chapterId": 28,
    "name": "Semiconductor Electronics",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 165,
    "approvedCount": 169,
    "mockCount": 4,
    "weightage": "15% Weightage",
    "importantTopics": [
      "Semiconductors",
      "p-n junction diode",
      "Rectifier",
      "Transistor",
      "Logic gates"
    ],
    "totalTopicsCount": 9,
    "slug": "semiconductor-electronics"
  },
  {
    "id": "jp-phy-29",
    "chapterId": 29,
    "name": "Experimental Skills",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 40,
    "approvedCount": 46,
    "mockCount": 6,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Vernier calipers",
      "Screw gauge",
      "Young's modulus experiment",
      "Resonance tube experiment",
      "Metre bridge and Wheatstone bridge experiment"
    ],
    "totalTopicsCount": 7,
    "slug": "experimental-skills"
  },
  {
    "id": "jp-phy-92",
    "chapterId": 92,
    "name": "Electromagnetic Waves",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 177,
    "approvedCount": 186,
    "mockCount": 9,
    "weightage": "16% Weightage",
    "importantTopics": [
      "Electromagnetic spectrum",
      "Properties of EM waves",
      "Uses of EM waves",
      "Electromagnetic Waves Other"
    ],
    "totalTopicsCount": 4,
    "slug": "electromagnetic-waves"
  },
  {
    "id": "jp-phy-93",
    "chapterId": 93,
    "name": "Dual Nature of Matter and Radiation",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 136,
    "approvedCount": 160,
    "mockCount": 24,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Bohr model",
      "Wave nature of matter",
      "de Broglie wavelength",
      "Davisson-Germer experiment",
      "Photoelectric effect"
    ],
    "totalTopicsCount": 6,
    "slug": "dual-nature-of-matter-and-radiation"
  },
  {
    "id": "jp-phy-101",
    "chapterId": 101,
    "name": "Mechanical Properties of Fluids",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 116,
    "approvedCount": 138,
    "mockCount": 22,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Viscosity",
      "Surface tension",
      "Bernoulli's theorem",
      "Pascal's law",
      "Capillary rise"
    ],
    "totalTopicsCount": 11,
    "slug": "mechanical-properties-of-fluids"
  },
  {
    "id": "jp-phy-102",
    "chapterId": 102,
    "name": "Electrostatic Potential and Capacitance",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 153,
    "approvedCount": 235,
    "mockCount": 82,
    "weightage": "14% Weightage",
    "importantTopics": [
      "Capacitance",
      "Equipotential surfaces",
      "Dielectrics and polarisation",
      "Electric potential due to point charge and dipole",
      "Potential difference"
    ],
    "totalTopicsCount": 10,
    "slug": "electrostatic-potential-and-capacitance"
  },
  {
    "id": "jp-phy-104",
    "chapterId": 104,
    "name": "Motion in a Plane",
    "subject": "Physics",
    "exam": "jee",
    "pyqCount": 105,
    "approvedCount": 125,
    "mockCount": 20,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Projectile motion",
      "Uniform circular motion",
      "Scalars and vectors",
      "Addition and resolution of vectors",
      "Dot product and cross product"
    ],
    "totalTopicsCount": 6,
    "slug": "motion-in-a-plane"
  },
  {
    "id": "jp-chem-30",
    "chapterId": 30,
    "name": "Mole Concept",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 165,
    "approvedCount": 224,
    "mockCount": 59,
    "weightage": "14% Weightage",
    "importantTopics": [
      "Moles & molar mass",
      "Stoichiometry",
      "Mole Concept Other",
      "Laws of chemical combination",
      "Empirical and molecular formula"
    ],
    "totalTopicsCount": 7,
    "slug": "mole-concept"
  },
  {
    "id": "jp-chem-31",
    "chapterId": 31,
    "name": "Atomic Structure",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 142,
    "approvedCount": 190,
    "mockCount": 48,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Quantum numbers",
      "Orbitals",
      "Atomic Structure Other",
      "Bohr model postulates",
      "Heisenberg uncertainty principle"
    ],
    "totalTopicsCount": 7,
    "slug": "atomic-structure"
  },
  {
    "id": "jp-chem-32",
    "chapterId": 32,
    "name": "States of Matter",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 80,
    "approvedCount": 92,
    "mockCount": 12,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Intermolecular forces",
      "Properties of gases",
      "Ideal gas equation",
      "Real gases & van der Waals",
      "Properties of liquids"
    ],
    "totalTopicsCount": 6,
    "slug": "states-of-matter"
  },
  {
    "id": "jp-chem-33",
    "chapterId": 33,
    "name": "Thermodynamics",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 142,
    "approvedCount": 183,
    "mockCount": 41,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Enthalpy",
      "Gibbs free energy",
      "Thermodynamics Other",
      "Hess's law",
      "Entropy and spontaneity"
    ],
    "totalTopicsCount": 6,
    "slug": "thermodynamics"
  },
  {
    "id": "jp-chem-34",
    "chapterId": 34,
    "name": "Chemical Equilibrium",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 82,
    "approvedCount": 101,
    "mockCount": 19,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Chemical equilibrium",
      "Le Chatelier principle",
      "Chemical Equilibrium Other",
      "Kp and Kc expressions",
      "Relation between Kp and Kc"
    ],
    "totalTopicsCount": 7,
    "slug": "chemical-equilibrium"
  },
  {
    "id": "jp-chem-35",
    "chapterId": 35,
    "name": "Ionic Equilibrium",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 89,
    "approvedCount": 116,
    "mockCount": 27,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Ionic equilibrium",
      "Ionic Equilibrium Other",
      "pH scale",
      "Buffer solutions",
      "Solubility product"
    ],
    "totalTopicsCount": 6,
    "slug": "ionic-equilibrium"
  },
  {
    "id": "jp-chem-36",
    "chapterId": 36,
    "name": "Electrochemistry",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 136,
    "approvedCount": 191,
    "mockCount": 55,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Electrochemical cells",
      "Electrochemistry Other",
      "Nernst equation",
      "Kohlrausch's law",
      "Fuel cells and batteries"
    ],
    "totalTopicsCount": 9,
    "slug": "electrochemistry"
  },
  {
    "id": "jp-chem-37",
    "chapterId": 37,
    "name": "Chemical Kinetics",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 129,
    "approvedCount": 183,
    "mockCount": 54,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Rate law",
      "Order of reaction",
      "Chemical Kinetics Other",
      "Arrhenius equation and activation energy",
      "Half-life of reactions"
    ],
    "totalTopicsCount": 5,
    "slug": "chemical-kinetics"
  },
  {
    "id": "jp-chem-38",
    "chapterId": 38,
    "name": "Solutions",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 142,
    "approvedCount": 177,
    "mockCount": 35,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Types of solutions",
      "Concentration terms",
      "Raoult's law",
      "Colligative properties",
      "Osmosis & osmotic pressure"
    ],
    "totalTopicsCount": 6,
    "slug": "solutions"
  },
  {
    "id": "jp-chem-39",
    "chapterId": 39,
    "name": "Surface Chemistry",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 95,
    "approvedCount": 101,
    "mockCount": 6,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Adsorption",
      "Colloids",
      "Emulsions",
      "Catalysis",
      "Types of colloids"
    ],
    "totalTopicsCount": 6,
    "slug": "surface-chemistry"
  },
  {
    "id": "jp-chem-40",
    "chapterId": 40,
    "name": "General Organic Chemistry (GOC)",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 161,
    "approvedCount": 178,
    "mockCount": 17,
    "weightage": "14% Weightage",
    "importantTopics": [
      "Inductive effect",
      "Resonance",
      "Acidity/basicity",
      "General Organic Chemistry (GOC) Other"
    ],
    "totalTopicsCount": 4,
    "slug": "general-organic-chemistry-goc"
  },
  {
    "id": "jp-chem-41",
    "chapterId": 41,
    "name": "Hydrocarbons",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 192,
    "approvedCount": 223,
    "mockCount": 31,
    "weightage": "16% Weightage",
    "importantTopics": [
      "Alkanes, alkenes, alkynes",
      "Hydrocarbons Other",
      "Alkanes - conformations and halogenation",
      "Alkenes - electrophilic addition",
      "Markownikoff rule and peroxide effect"
    ],
    "totalTopicsCount": 8,
    "slug": "hydrocarbons"
  },
  {
    "id": "jp-chem-42",
    "chapterId": 42,
    "name": "Haloalkanes and Haloarenes",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 133,
    "approvedCount": 148,
    "mockCount": 15,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Reactions & mechanisms",
      "Haloalkanes and Haloarenes Other",
      "Nature of C-X bond",
      "SN1 and SN2 reactions",
      "Elimination reactions"
    ],
    "totalTopicsCount": 6,
    "slug": "haloalkanes-and-haloarenes"
  },
  {
    "id": "jp-chem-43",
    "chapterId": 43,
    "name": "Alcohols, Phenols and Ethers",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 95,
    "approvedCount": 104,
    "mockCount": 9,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Preparation & reactions",
      "Alcohols, Phenols and Ethers Other",
      "Alcohols - preparation and reactions",
      "Phenols - acidic nature and reactions",
      "Ethers - structure and properties"
    ],
    "totalTopicsCount": 7,
    "slug": "alcohols-phenols-and-ethers"
  },
  {
    "id": "jp-chem-44",
    "chapterId": 44,
    "name": "Aldehydes and Ketones",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 90,
    "approvedCount": 107,
    "mockCount": 17,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Nucleophilic addition",
      "Aldehydes and Ketones Other",
      "Preparation of aldehydes and ketones",
      "Aldol condensation",
      "Cannizzaro reaction"
    ],
    "totalTopicsCount": 7,
    "slug": "aldehydes-and-ketones"
  },
  {
    "id": "jp-chem-45",
    "chapterId": 45,
    "name": "Carboxylic Acids",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 21,
    "approvedCount": 23,
    "mockCount": 2,
    "weightage": "2% Weightage",
    "importantTopics": [
      "Properties & derivatives",
      "Carboxylic Acids Other",
      "Acidic strength and factors",
      "Preparation of carboxylic acids",
      "Reactions of carboxylic acids"
    ],
    "totalTopicsCount": 6,
    "slug": "carboxylic-acids"
  },
  {
    "id": "jp-chem-46",
    "chapterId": 46,
    "name": "Amines",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 141,
    "approvedCount": 157,
    "mockCount": 16,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Basicity",
      "Reactions",
      "Amines Other",
      "Classification of amines",
      "Preparation of amines"
    ],
    "totalTopicsCount": 7,
    "slug": "amines"
  },
  {
    "id": "jp-chem-47",
    "chapterId": 47,
    "name": "Biomolecules",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 134,
    "approvedCount": 147,
    "mockCount": 13,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Proteins",
      "Carbohydrates",
      "DNA basics",
      "Biomolecules Other"
    ],
    "totalTopicsCount": 4,
    "slug": "biomolecules"
  },
  {
    "id": "jp-chem-48",
    "chapterId": 48,
    "name": "Polymers",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 62,
    "approvedCount": 64,
    "mockCount": 2,
    "weightage": "5% Weightage",
    "importantTopics": [
      "Classification of polymers",
      "Addition polymers",
      "Condensation polymers",
      "Natural & synthetic polymers",
      "Rubber"
    ],
    "totalTopicsCount": 5,
    "slug": "polymers"
  },
  {
    "id": "jp-chem-49",
    "chapterId": 49,
    "name": "Chemistry in Everyday Life",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 67,
    "approvedCount": 68,
    "mockCount": 1,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Drugs & medicines",
      "Detergents & soaps",
      "Food additives",
      "Rocket propellants",
      "Chemistry in Everyday Life Other"
    ],
    "totalTopicsCount": 5,
    "slug": "chemistry-in-everyday-life"
  },
  {
    "id": "jp-chem-50",
    "chapterId": 50,
    "name": "Periodic Table",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 125,
    "approvedCount": 163,
    "mockCount": 38,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Periodic trends",
      "Properties of elements",
      "Periodic Table Other",
      "Modern periodic law",
      "Ionization enthalpy"
    ],
    "totalTopicsCount": 7,
    "slug": "periodic-table"
  },
  {
    "id": "jp-chem-51",
    "chapterId": 51,
    "name": "Chemical Bonding",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 151,
    "approvedCount": 196,
    "mockCount": 45,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Ionic & covalent bonds",
      "VSEPR theory",
      "Hybridization",
      "Chemical Bonding Other"
    ],
    "totalTopicsCount": 4,
    "slug": "chemical-bonding"
  },
  {
    "id": "jp-chem-52",
    "chapterId": 52,
    "name": "Hydrogen",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 71,
    "approvedCount": 77,
    "mockCount": 6,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Position of hydrogen",
      "Isotopes of hydrogen",
      "Properties of water",
      "Hard & soft water",
      "Hydrogen peroxide"
    ],
    "totalTopicsCount": 6,
    "slug": "hydrogen"
  },
  {
    "id": "jp-chem-53",
    "chapterId": 53,
    "name": "s-Block Elements",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 74,
    "approvedCount": 79,
    "mockCount": 5,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Alkali & alkaline earth metals",
      "s-Block Elements Other",
      "Group 1 - properties and compounds",
      "Group 2 - properties and compounds",
      "Anomalous properties of Li and Be"
    ],
    "totalTopicsCount": 6,
    "slug": "s-block-elements"
  },
  {
    "id": "jp-chem-54",
    "chapterId": 54,
    "name": "p-Block Elements",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 160,
    "approvedCount": 190,
    "mockCount": 30,
    "weightage": "14% Weightage",
    "importantTopics": [
      "Groups 13-18",
      "Important compounds",
      "p-Block Elements Other",
      "Group 13 - Boron family",
      "Group 14 - Carbon family"
    ],
    "totalTopicsCount": 9,
    "slug": "p-block-elements"
  },
  {
    "id": "jp-chem-55",
    "chapterId": 55,
    "name": "d-Block Elements",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 100,
    "approvedCount": 114,
    "mockCount": 14,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Transition elements",
      "d-Block Elements Other",
      "General trends in transition elements",
      "Oxidation states and colour",
      "Magnetic properties and catalytic behaviour"
    ],
    "totalTopicsCount": 6,
    "slug": "d-block-elements"
  },
  {
    "id": "jp-chem-56",
    "chapterId": 56,
    "name": "f-Block Elements",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 33,
    "approvedCount": 38,
    "mockCount": 5,
    "weightage": "3% Weightage",
    "importantTopics": [
      "Lanthanides & actinides",
      "f-Block Elements Other",
      "Lanthanoid contraction",
      "Oxidation states of lanthanoids",
      "Actinoids - electronic configuration"
    ],
    "totalTopicsCount": 5,
    "slug": "f-block-elements"
  },
  {
    "id": "jp-chem-57",
    "chapterId": 57,
    "name": "Coordination Compounds",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 209,
    "approvedCount": 255,
    "mockCount": 46,
    "weightage": "18% Weightage",
    "importantTopics": [
      "Ligands",
      "Isomerism",
      "Coordination Compounds Other",
      "Werner's theory",
      "IUPAC nomenclature"
    ],
    "totalTopicsCount": 7,
    "slug": "coordination-compounds"
  },
  {
    "id": "jp-chem-58",
    "chapterId": 58,
    "name": "Metallurgy",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 107,
    "approvedCount": 116,
    "mockCount": 9,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Occurrence of metals",
      "Concentration of ores",
      "Extraction of metals",
      "Refining",
      "Alloys"
    ],
    "totalTopicsCount": 6,
    "slug": "metallurgy"
  },
  {
    "id": "jp-chem-59",
    "chapterId": 59,
    "name": "Environmental Chemistry",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 82,
    "approvedCount": 84,
    "mockCount": 2,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Air pollution",
      "Water pollution",
      "Green chemistry",
      "Environmental Chemistry Other"
    ],
    "totalTopicsCount": 4,
    "slug": "environmental-chemistry"
  },
  {
    "id": "jp-chem-94",
    "chapterId": 94,
    "name": "Aldehydes, Ketones and Carboxylic Acids",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 74,
    "approvedCount": 82,
    "mockCount": 8,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Nomenclature",
      "Preparation of aldehydes & ketones",
      "Nucleophilic addition",
      "Carboxylic acid properties",
      "Derivatives of carboxylic acids"
    ],
    "totalTopicsCount": 6,
    "slug": "aldehydes-ketones-and-carboxylic-acids"
  },
  {
    "id": "jp-chem-95",
    "chapterId": 95,
    "name": "Qualitative Analysis",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 47,
    "approvedCount": 56,
    "mockCount": 9,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Acid-base reactions",
      "Flame test",
      "Identification of cations",
      "Identification of anions",
      "Qualitative Analysis Other"
    ],
    "totalTopicsCount": 5,
    "slug": "qualitative-analysis"
  },
  {
    "id": "jp-chem-96",
    "chapterId": 96,
    "name": "Purification and Characterisation of Organic Compounds",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 75,
    "approvedCount": 80,
    "mockCount": 5,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Sublimation",
      "Crystallisation",
      "Distillation",
      "Chromatography",
      "Elemental analysis"
    ],
    "totalTopicsCount": 6,
    "slug": "purification-and-characterisation-of-organic-compounds"
  },
  {
    "id": "jp-chem-103",
    "chapterId": 103,
    "name": "Redox Reactions",
    "subject": "Chemistry",
    "exam": "jee",
    "pyqCount": 80,
    "approvedCount": 110,
    "mockCount": 30,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Redox reactions",
      "Oxidation and reduction concepts",
      "Balancing redox reactions",
      "Oxidation number rules",
      "Redox Reactions Other"
    ],
    "totalTopicsCount": 5,
    "slug": "redox-reactions"
  },
  {
    "id": "jp-math-60",
    "chapterId": 60,
    "name": "Sets, Relations and Functions",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 315,
    "approvedCount": 385,
    "mockCount": 70,
    "weightage": "25% Weightage",
    "importantTopics": [
      "Sets",
      "Functions",
      "Sets, Relations and Functions Other",
      "Relations and types of relations",
      "Equivalence relations"
    ],
    "totalTopicsCount": 6,
    "slug": "sets-relations-and-functions"
  },
  {
    "id": "jp-math-61",
    "chapterId": 61,
    "name": "Complex Numbers",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 146,
    "approvedCount": 179,
    "mockCount": 33,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Argand plane",
      "Modulus & argument",
      "Complex Numbers Other",
      "Algebra of complex numbers",
      "Conjugate and polar form"
    ],
    "totalTopicsCount": 7,
    "slug": "complex-numbers"
  },
  {
    "id": "jp-math-62",
    "chapterId": 62,
    "name": "Quadratic Equations",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 138,
    "approvedCount": 174,
    "mockCount": 36,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Roots & nature",
      "Quadratic Equations Other",
      "Nature of roots",
      "Sum and product of roots",
      "Formation of quadratic equation"
    ],
    "totalTopicsCount": 8,
    "slug": "quadratic-equations"
  },
  {
    "id": "jp-math-63",
    "chapterId": 63,
    "name": "Matrices",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 120,
    "approvedCount": 162,
    "mockCount": 42,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Types of matrices",
      "Matrix operations",
      "Transpose",
      "Symmetric & skew-symmetric",
      "Inverse of a matrix"
    ],
    "totalTopicsCount": 6,
    "slug": "matrices"
  },
  {
    "id": "jp-math-64",
    "chapterId": 64,
    "name": "Determinants",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 167,
    "approvedCount": 191,
    "mockCount": 24,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Properties of determinants",
      "Cofactors & minors",
      "Area of triangle",
      "Cramer's rule",
      "System of equations"
    ],
    "totalTopicsCount": 6,
    "slug": "determinants"
  },
  {
    "id": "jp-math-65",
    "chapterId": 65,
    "name": "Permutations and Combinations",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 135,
    "approvedCount": 162,
    "mockCount": 27,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Fundamental principle of counting",
      "Permutations",
      "Combinations",
      "Circular permutation",
      "Applications"
    ],
    "totalTopicsCount": 6,
    "slug": "permutations-and-combinations"
  },
  {
    "id": "jp-math-66",
    "chapterId": 66,
    "name": "Binomial Theorem",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 143,
    "approvedCount": 163,
    "mockCount": 20,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Expansion",
      "General term",
      "Binomial Theorem Other",
      "Properties of binomial coefficients",
      "Middle term and greatest term"
    ],
    "totalTopicsCount": 5,
    "slug": "binomial-theorem"
  },
  {
    "id": "jp-math-67",
    "chapterId": 67,
    "name": "Sequences and Series",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 211,
    "approvedCount": 243,
    "mockCount": 32,
    "weightage": "17% Weightage",
    "importantTopics": [
      "AP, GP",
      "Sum formulas",
      "Sequences and Series Other",
      "Geometric mean and arithmetic mean",
      "Relation between AM and GM"
    ],
    "totalTopicsCount": 5,
    "slug": "sequences-and-series"
  },
  {
    "id": "jp-math-68",
    "chapterId": 68,
    "name": "Mathematical Induction",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 1,
    "approvedCount": 3,
    "mockCount": 2,
    "weightage": "2% Weightage",
    "importantTopics": [
      "Principle of mathematical induction",
      "Steps of induction",
      "Mathematical Induction Other"
    ],
    "totalTopicsCount": 3,
    "slug": "mathematical-induction"
  },
  {
    "id": "jp-math-69",
    "chapterId": 69,
    "name": "Probability",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 152,
    "approvedCount": 209,
    "mockCount": 57,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Conditional probability",
      "Bayes theorem",
      "Probability Other",
      "Classical probability",
      "Addition theorem"
    ],
    "totalTopicsCount": 7,
    "slug": "probability"
  },
  {
    "id": "jp-math-70",
    "chapterId": 70,
    "name": "Statistics",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 96,
    "approvedCount": 132,
    "mockCount": 36,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Mean, median",
      "Variance",
      "Statistics Other",
      "Mean deviation",
      "Standard deviation"
    ],
    "totalTopicsCount": 5,
    "slug": "statistics"
  },
  {
    "id": "jp-math-71",
    "chapterId": 71,
    "name": "Straight Lines",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 90,
    "approvedCount": 126,
    "mockCount": 36,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Slope",
      "Equation of line",
      "Straight Lines Other",
      "Angle between two lines",
      "Distance of point from line"
    ],
    "totalTopicsCount": 6,
    "slug": "straight-lines"
  },
  {
    "id": "jp-math-72",
    "chapterId": 72,
    "name": "Pair of Straight Lines",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 8,
    "approvedCount": 12,
    "mockCount": 4,
    "weightage": "2% Weightage",
    "importantTopics": [
      "Pair of straight lines through origin",
      "Angle between pair of lines",
      "Combined equation",
      "Pair of Straight Lines Other"
    ],
    "totalTopicsCount": 4,
    "slug": "pair-of-straight-lines"
  },
  {
    "id": "jp-math-73",
    "chapterId": 73,
    "name": "Circle",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 143,
    "approvedCount": 161,
    "mockCount": 18,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Equation of circle",
      "Tangents",
      "Circle Other",
      "General equation of circle",
      "Chord of contact"
    ],
    "totalTopicsCount": 7,
    "slug": "circle"
  },
  {
    "id": "jp-math-74",
    "chapterId": 74,
    "name": "Parabola",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 99,
    "approvedCount": 128,
    "mockCount": 29,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Vertex, focus, directrix",
      "Parabola Other",
      "Standard equation of parabola",
      "Focus, directrix and latus rectum",
      "Tangent and normal to parabola"
    ],
    "totalTopicsCount": 8,
    "slug": "parabola"
  },
  {
    "id": "jp-math-75",
    "chapterId": 75,
    "name": "Ellipse",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 73,
    "approvedCount": 84,
    "mockCount": 11,
    "weightage": "6% Weightage",
    "importantTopics": [
      "Semi-major axis, eccentricity",
      "Ellipse Other",
      "Standard equation of ellipse",
      "Foci, directrix and eccentricity",
      "Tangent and normal to ellipse"
    ],
    "totalTopicsCount": 9,
    "slug": "ellipse"
  },
  {
    "id": "jp-math-76",
    "chapterId": 76,
    "name": "Hyperbola",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 52,
    "approvedCount": 66,
    "mockCount": 14,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Asymptotes, eccentricity",
      "Hyperbola Other",
      "Standard equation of hyperbola",
      "Foci, directrix and eccentricity",
      "Rectangular hyperbola"
    ],
    "totalTopicsCount": 7,
    "slug": "hyperbola"
  },
  {
    "id": "jp-math-77",
    "chapterId": 77,
    "name": "Trigonometric Ratios",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 27,
    "approvedCount": 38,
    "mockCount": 11,
    "weightage": "2% Weightage",
    "importantTopics": [
      "Identities",
      "Trigonometric Ratios Other",
      "Trigonometric ratios of standard angles",
      "Graphs of trig functions"
    ],
    "totalTopicsCount": 4,
    "slug": "trigonometric-ratios"
  },
  {
    "id": "jp-math-78",
    "chapterId": 78,
    "name": "Trigonometric Identities",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 31,
    "approvedCount": 39,
    "mockCount": 8,
    "weightage": "3% Weightage",
    "importantTopics": [
      "Pythagorean identities",
      "Sum & difference formulas",
      "Double angle formulas",
      "Half angle formulas",
      "Product to sum formulas"
    ],
    "totalTopicsCount": 6,
    "slug": "trigonometric-identities"
  },
  {
    "id": "jp-math-79",
    "chapterId": 79,
    "name": "Trigonometric Equations",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 52,
    "approvedCount": 74,
    "mockCount": 22,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Solutions",
      "Trigonometric Equations Other",
      "General solutions of trig equations",
      "Principal solutions",
      "Equations reducible to quadratic form"
    ],
    "totalTopicsCount": 5,
    "slug": "trigonometric-equations"
  },
  {
    "id": "jp-math-80",
    "chapterId": 80,
    "name": "Inverse Trigonometric Functions",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 88,
    "approvedCount": 110,
    "mockCount": 22,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Functions & properties",
      "Inverse Trigonometric Functions Other",
      "Domain and range of inverse trig functions",
      "Properties of inverse trig functions",
      "Simplification of inverse trig expressions"
    ],
    "totalTopicsCount": 6,
    "slug": "inverse-trigonometric-functions"
  },
  {
    "id": "jp-math-81",
    "chapterId": 81,
    "name": "Heights and Distances",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 37,
    "approvedCount": 37,
    "mockCount": 10,
    "weightage": "3% Weightage",
    "importantTopics": [
      "Angle of elevation",
      "Angle of depression",
      "Applications of trigonometry"
    ],
    "totalTopicsCount": 3,
    "slug": "heights-and-distances"
  },
  {
    "id": "jp-math-82",
    "chapterId": 82,
    "name": "Limits",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 105,
    "approvedCount": 133,
    "mockCount": 28,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Limits",
      "Continuity",
      "Limits Other",
      "Left hand and right hand limits",
      "Standard limits"
    ],
    "totalTopicsCount": 7,
    "slug": "limits"
  },
  {
    "id": "jp-math-83",
    "chapterId": 83,
    "name": "Continuity",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 55,
    "approvedCount": 68,
    "mockCount": 13,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Continuity at a point",
      "Continuity on an interval",
      "Discontinuity types",
      "Continuity Other"
    ],
    "totalTopicsCount": 4,
    "slug": "continuity"
  },
  {
    "id": "jp-math-84",
    "chapterId": 84,
    "name": "Differentiability",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 51,
    "approvedCount": 68,
    "mockCount": 17,
    "weightage": "4% Weightage",
    "importantTopics": [
      "Derivatives",
      "Chain rule",
      "Differentiability Other",
      "Differentiability at a point",
      "Implicit differentiation"
    ],
    "totalTopicsCount": 7,
    "slug": "differentiability"
  },
  {
    "id": "jp-math-85",
    "chapterId": 85,
    "name": "Application of Derivatives",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 115,
    "approvedCount": 170,
    "mockCount": 55,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Maxima & minima",
      "Tangents",
      "Application of Derivatives Other",
      "Rate of change of quantities",
      "Increasing and decreasing functions"
    ],
    "totalTopicsCount": 6,
    "slug": "application-of-derivatives"
  },
  {
    "id": "jp-math-86",
    "chapterId": 86,
    "name": "Indefinite Integration",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 42,
    "approvedCount": 58,
    "mockCount": 16,
    "weightage": "3% Weightage",
    "importantTopics": [
      "Indefinite & definite integrals",
      "Standard integrals",
      "Integration by substitution",
      "Integration by parts",
      "Integration by partial fractions"
    ],
    "totalTopicsCount": 9,
    "slug": "indefinite-integration"
  },
  {
    "id": "jp-math-87",
    "chapterId": 87,
    "name": "Definite Integration",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 148,
    "approvedCount": 182,
    "mockCount": 34,
    "weightage": "12% Weightage",
    "importantTopics": [
      "Definite integral properties",
      "Fundamental theorem of calculus",
      "Integration by substitution",
      "Integration by parts",
      "Definite Integration Other"
    ],
    "totalTopicsCount": 5,
    "slug": "definite-integration"
  },
  {
    "id": "jp-math-88",
    "chapterId": 88,
    "name": "Differential Equations",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 193,
    "approvedCount": 225,
    "mockCount": 32,
    "weightage": "16% Weightage",
    "importantTopics": [
      "Formation & solution",
      "Differential Equations Other",
      "Variable separable method",
      "Homogeneous differential equations",
      "Linear differential equations"
    ],
    "totalTopicsCount": 5,
    "slug": "differential-equations"
  },
  {
    "id": "jp-math-89",
    "chapterId": 89,
    "name": "Area Under Curve",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 97,
    "approvedCount": 114,
    "mockCount": 17,
    "weightage": "8% Weightage",
    "importantTopics": [
      "Area under a curve",
      "Area between two curves",
      "Area using integration",
      "Area Under Curve Other"
    ],
    "totalTopicsCount": 4,
    "slug": "area-under-curve"
  },
  {
    "id": "jp-math-90",
    "chapterId": 90,
    "name": "Vectors",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 158,
    "approvedCount": 196,
    "mockCount": 38,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Dot product",
      "Cross product",
      "Vectors Other",
      "Types of vectors",
      "Addition and subtraction of vectors"
    ],
    "totalTopicsCount": 7,
    "slug": "vectors"
  },
  {
    "id": "jp-math-91",
    "chapterId": 91,
    "name": "3D Geometry",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 221,
    "approvedCount": 243,
    "mockCount": 22,
    "weightage": "18% Weightage",
    "importantTopics": [
      "Line & plane",
      "3D Geometry Other",
      "Direction cosines and ratios",
      "Equation of line in 3D",
      "Equation of plane"
    ],
    "totalTopicsCount": 10,
    "slug": "3d-geometry"
  },
  {
    "id": "jp-math-97",
    "chapterId": 97,
    "name": "Conic Sections",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 41,
    "approvedCount": 48,
    "mockCount": 7,
    "weightage": "3% Weightage",
    "importantTopics": [
      "General conic equation",
      "Parabola",
      "Ellipse",
      "Hyperbola",
      "Identifying conics"
    ],
    "totalTopicsCount": 6,
    "slug": "conic-sections"
  },
  {
    "id": "jp-math-98",
    "chapterId": 98,
    "name": "Integral Calculus ",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 58,
    "approvedCount": 67,
    "mockCount": 9,
    "weightage": "5% Weightage",
    "importantTopics": [
      "Indefinite integrals",
      "Definite integrals",
      "Applications",
      "Integral Calculus  Other"
    ],
    "totalTopicsCount": 4,
    "slug": "integral-calculus"
  },
  {
    "id": "jp-math-99",
    "chapterId": 99,
    "name": "Differential Calculus ",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 58,
    "approvedCount": 77,
    "mockCount": 19,
    "weightage": "5% Weightage",
    "importantTopics": [
      "Limits",
      "Derivatives",
      "Differentiation rules",
      "Applications of derivatives",
      "Differential Calculus  Other"
    ],
    "totalTopicsCount": 5,
    "slug": "differential-calculus"
  },
  {
    "id": "jp-math-100",
    "chapterId": 100,
    "name": " Three Dimensional Geometry ",
    "subject": "Mathematics",
    "exam": "jee",
    "pyqCount": 36,
    "approvedCount": 40,
    "mockCount": 4,
    "weightage": "3% Weightage",
    "importantTopics": [
      "Direction cosines & ratios",
      "Equation of a line in 3D",
      "Equation of a plane",
      "Angle between line & plane",
      "Distance formula in 3D"
    ],
    "totalTopicsCount": 6,
    "slug": "three-dimensional-geometry"
  },
  {
    "id": "jp-bio-1",
    "chapterId": "jp-bio-1",
    "name": "Human Physiology & Organ Systems",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 168,
    "approvedCount": 195,
    "mockCount": 35,
    "weightage": "20% Weightage",
    "importantTopics": [
      "Neural Control & Coordination",
      "Chemical Coordination & Endocrine",
      "Circulatory System & Cardiac Cycle",
      "Locomotion & Movement",
      "Excretory Products & Elimination"
    ],
    "totalTopicsCount": 5,
    "slug": "human-physiology-organ-systems"
  },
  {
    "id": "jp-bio-2",
    "chapterId": "jp-bio-2",
    "name": "Genetics & Molecular Basis of Inheritance",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 182,
    "approvedCount": 210,
    "mockCount": 40,
    "weightage": "22% Weightage",
    "importantTopics": [
      "DNA Replication & Transcription",
      "Mendelian Genetics & Pedigree",
      "Genetic Code & Translation",
      "Lac Operon Regulation",
      "Human Genome Project"
    ],
    "totalTopicsCount": 5,
    "slug": "genetics-molecular-basis-of-inheritance"
  },
  {
    "id": "jp-bio-3",
    "chapterId": "jp-bio-3",
    "name": "Ecology, Biodiversity & Conservation",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 115,
    "approvedCount": 135,
    "mockCount": 25,
    "weightage": "14% Weightage",
    "importantTopics": [
      "Organisms and Populations",
      "Ecosystem & Energy Flow",
      "Biodiversity Hotspots & Conservation",
      "Ecological Succession",
      "Population Growth Models"
    ],
    "totalTopicsCount": 5,
    "slug": "ecology-biodiversity-conservation"
  },
  {
    "id": "jp-bio-4",
    "chapterId": "jp-bio-4",
    "name": "Plant Physiology & Photosynthesis",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 124,
    "approvedCount": 145,
    "mockCount": 28,
    "weightage": "15% Weightage",
    "importantTopics": [
      "Photosynthesis (C3, C4, CAM Pathways)",
      "Respiration in Plants & TCA Cycle",
      "Plant Growth Regulators & Auxins",
      "Transport in Plants & Phloem Loading",
      "Mineral Nutrition in Plants"
    ],
    "totalTopicsCount": 5,
    "slug": "plant-physiology-photosynthesis"
  },
  {
    "id": "jp-bio-5",
    "chapterId": "jp-bio-5",
    "name": "Cell Structure, Biomolecules & Cell Division",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 138,
    "approvedCount": 160,
    "mockCount": 30,
    "weightage": "16% Weightage",
    "importantTopics": [
      "Cell Theory & Organelles",
      "Mitosis and Meiosis Phases",
      "Enzyme Catalysis & Activation Energy",
      "Proteins, Lipids & Carbohydrates",
      "Nucleic Acids Structure"
    ],
    "totalTopicsCount": 5,
    "slug": "cell-structure-biomolecules-cell-division"
  },
  {
    "id": "jp-bio-6",
    "chapterId": "jp-bio-6",
    "name": "Reproduction in Organisms & Human Reproduction",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 128,
    "approvedCount": 150,
    "mockCount": 26,
    "weightage": "15% Weightage",
    "importantTopics": [
      "Male & Female Reproductive Systems",
      "Gametogenesis & Spermatogenesis",
      "Menstrual Cycle & Hormones",
      "Fertilization & Embryonic Development",
      "Reproductive Health & Contraception"
    ],
    "totalTopicsCount": 5,
    "slug": "reproduction-in-organisms-human-reproduction"
  },
  {
    "id": "jp-bio-7",
    "chapterId": "jp-bio-7",
    "name": "Biotechnology: Principles & Applications",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 96,
    "approvedCount": 115,
    "mockCount": 20,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Recombinant DNA Technology",
      "Restriction Enzymes & Vectors",
      "PCR & Gel Electrophoresis",
      "Bt Cotton & Transgenic Plants",
      "Gene Therapy & Molecular Diagnosis"
    ],
    "totalTopicsCount": 5,
    "slug": "biotechnology-principles-applications"
  },
  {
    "id": "jp-bio-8",
    "chapterId": "jp-bio-8",
    "name": "Evolution & Origin of Life",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 78,
    "approvedCount": 92,
    "mockCount": 18,
    "weightage": "9% Weightage",
    "importantTopics": [
      "Darwinism & Natural Selection",
      "Hardy-Weinberg Equilibrium",
      "Homologous vs Analogous Organs",
      "Human Evolution Stages",
      "Adaptive Radiation"
    ],
    "totalTopicsCount": 5,
    "slug": "evolution-origin-of-life"
  },
  {
    "id": "jp-bio-9",
    "chapterId": "jp-bio-9",
    "name": "Human Health, Diseases & Immunity",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 110,
    "approvedCount": 128,
    "mockCount": 22,
    "weightage": "13% Weightage",
    "importantTopics": [
      "Innate & Acquired Immunity",
      "Antibodies & Vaccines",
      "Cancer Biology & Proto-oncogenes",
      "AIDS & Retrovirus Mechanism",
      "Common Bacterial & Viral Pathogens"
    ],
    "totalTopicsCount": 5,
    "slug": "human-health-diseases-immunity"
  },
  {
    "id": "jp-bio-10",
    "chapterId": "jp-bio-10",
    "name": "Structural Organisation in Animals (Frog & Cockroach)",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 65,
    "approvedCount": 80,
    "mockCount": 15,
    "weightage": "7% Weightage",
    "importantTopics": [
      "Epithelial & Connective Tissues",
      "Muscular and Neural Tissues",
      "Morphology & Anatomy of Frog",
      "Cockroach Organ Systems"
    ],
    "totalTopicsCount": 4,
    "slug": "structural-organisation-in-animals-frog-cockroach"
  },
  {
    "id": "jp-bio-11",
    "chapterId": "jp-bio-11",
    "name": "Plant Kingdom & Biological Classification",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 92,
    "approvedCount": 110,
    "mockCount": 20,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Five Kingdom System",
      "Monera, Fungi & Algae",
      "Bryophytes & Pteridophytes",
      "Gymnosperms & Angiosperms",
      "Viruses, Viroids & Lichens"
    ],
    "totalTopicsCount": 5,
    "slug": "plant-kingdom-biological-classification"
  },
  {
    "id": "jp-bio-12",
    "chapterId": "jp-bio-12",
    "name": "Morphology & Anatomy of Flowering Plants",
    "subject": "Botany",
    "exam": "neet",
    "pyqCount": 88,
    "approvedCount": 105,
    "mockCount": 18,
    "weightage": "10% Weightage",
    "importantTopics": [
      "Root, Stem & Leaf Modifications",
      "Inflorescence & Floral Formulas",
      "Meristematic & Permanent Tissues",
      "Secondary Growth in Dicot Stem",
      "Xylem & Phloem Elements"
    ],
    "totalTopicsCount": 5,
    "slug": "morphology-anatomy-of-flowering-plants"
  },
  {
    "id": "jp-bio-13",
    "chapterId": "jp-bio-13",
    "name": "Animal Kingdom & Non-Chordates to Chordates",
    "subject": "Zoology",
    "exam": "neet",
    "pyqCount": 98,
    "approvedCount": 118,
    "mockCount": 22,
    "weightage": "11% Weightage",
    "importantTopics": [
      "Levels of Organisation & Symmetry",
      "Porifera to Echinodermata",
      "Hemichordata & Chordata Characteristics",
      "Pisces, Amphibia, Reptilia, Aves, Mammalia",
      "Coelom & Body Plan Evolution"
    ],
    "totalTopicsCount": 5,
    "slug": "animal-kingdom-non-chordates-to-chordates"
  }
];
