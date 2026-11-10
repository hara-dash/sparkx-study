export type StudyiconModelId =
  | "mochi_cat"
  | "lofi_bunny"
  | "shiba_scholar"
  | "cozy_fox"
  | "zen_panda"
  | "anime_boy"
  | "anime_girl"
  | "cyber_bot"
  | "midnight_owl"
  | "ghost_buddy";

export type StudyiconPose = "studying" | "break" | "sleeping";
export type StudyiconTier = 0 | 1 | 2 | 3;

export interface StudyiconSituation {
  id: "sleeping" | "break" | "studying_1" | "studying_2" | "studying_3";
  pose: StudyiconPose;
  tier: StudyiconTier;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export const STUDYICON_SITUATIONS: StudyiconSituation[] = [
  {
    id: "sleeping",
    pose: "sleeping",
    tier: 0,
    label: "💤 Sleeping (0m)",
    shortLabel: "Sleeping",
    emoji: "💤",
    description: "Slumped on desk with floating Zzz bubbles when inactive today.",
  },
  {
    id: "break",
    pose: "break",
    tier: 0,
    label: "☕ Break",
    shortLabel: "Break",
    emoji: "☕",
    description: "Leaning back sipping a warm drink with floating music notes.",
  },
  {
    id: "studying_1",
    pose: "studying",
    tier: 1,
    label: "✍️ Warm-Up (<2h)",
    shortLabel: "<2h Focus",
    emoji: "✍️",
    description: "Warm desk lamp ON with active typing & writing rhythm.",
  },
  {
    id: "studying_2",
    pose: "studying",
    tier: 2,
    label: "🔥 Deep Flow (2h+)",
    shortLabel: "2h+ Flow",
    emoji: "🔥",
    description: "Stacked completed books, amber aura halo & burning focus flame.",
  },
  {
    id: "studying_3",
    pose: "studying",
    tier: 3,
    label: "👑 Legend (5h+)",
    shortLabel: "5h+ Legend",
    emoji: "👑",
    description: "Floating golden crown, twin book towers, trophy & lightning aura.",
  },
];

export function resolveStudyiconState(
  isStudying: boolean,
  todaySeconds = 0
): { pose: StudyiconPose; tier: StudyiconTier; label: string; emoji: string } {
  if (isStudying) {
    if (todaySeconds >= 5 * 3600) {
      return { pose: "studying", tier: 3, label: "5h+ Legend", emoji: "👑" };
    }
    if (todaySeconds >= 2 * 3600) {
      return { pose: "studying", tier: 2, label: "2h+ Flow", emoji: "🔥" };
    }
    return { pose: "studying", tier: 1, label: "Focusing", emoji: "✍️" };
  }
  if (todaySeconds > 0) {
    return { pose: "break", tier: 0, label: "On Break", emoji: "☕" };
  }
  return { pose: "sleeping", tier: 0, label: "Sleeping", emoji: "💤" };
}

export interface StudyiconModel {
  id: StudyiconModelId;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  orbCost: number;
  proOnly: boolean;
  themeColor: string;
  deskStyle: string;
  mascot: string;
}

export const STUDYICON_MODELS: StudyiconModel[] = [
  {
    id: "mochi_cat",
    name: "Mochi Cat 🐱",
    emoji: "🐱",
    tagline: "Paws typing on laptop",
    description: "Cute chubby calico cat with mini scholar spectacles, typing away on a laptop with steam rising from a fish mug.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#f59e0b",
    deskStyle: "Warm Oak",
    mascot: "Cat",
  },
  {
    id: "lofi_bunny",
    name: "Lo-Fi Bunny 🐰",
    emoji: "🐰",
    tagline: "Beats & aesthetic notes",
    description: "Pastel white bunny with purple studio headphones, highlighting aesthetic notes with strawberry milk.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#a855f7",
    deskStyle: "Pastel Lavender",
    mascot: "Bunny",
  },
  {
    id: "shiba_scholar",
    name: "Shiba Scholar 🐕",
    emoji: "🐕",
    tagline: "Perseverance & high energy",
    description: "Cheerful golden Shiba Inu in Japanese school uniform with a red 'Victory' headband writing furiously.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#eab308",
    deskStyle: "Natural Wood",
    mascot: "Shiba",
  },
  {
    id: "cozy_fox",
    name: "Cozy Fox 🦊",
    emoji: "🦊",
    tagline: "Autumn notes & fountain pen",
    description: "Fluffy red woodland fox with a knit scarf and fountain pen, writing on thick parchment beside an acorn mug.",
    orbCost: 100,
    proOnly: false,
    themeColor: "#f97316",
    deskStyle: "Mahogany Wood",
    mascot: "Fox",
  },
  {
    id: "zen_panda",
    name: "Zen Panda 🐼",
    emoji: "🐼",
    tagline: "Calm mindfulness & tea",
    description: "Serene giant panda in bamboo robes practicing calligraphy with stone ink and a steaming green tea bowl.",
    orbCost: 100,
    proOnly: false,
    themeColor: "#10b981",
    deskStyle: "Bamboo Zen",
    mascot: "Panda",
  },
  {
    id: "anime_boy",
    name: "Rank 1 Boy 🧑‍🎓",
    emoji: "🧑‍🎓",
    tagline: "Top student formula grind",
    description: "Intense anime scholar with wireframe glasses and navy blazer, solving PYQs under a brass desk lamp.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#3b82f6",
    deskStyle: "Dark Walnut",
    mascot: "Anime Scholar",
  },
  {
    id: "anime_girl",
    name: "Chic Academy Girl 👩‍🎓",
    emoji: "👩‍🎓",
    tagline: "Cozy cardigan & highlighters",
    description: "Cute anime girl with high ponytail and knit cardigan, reviewing neat planner notes with matcha latte.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#ec4899",
    deskStyle: "Pastel Blush",
    mascot: "Anime Scholar",
  },
  {
    id: "cyber_bot",
    name: "Cyber Mecha Bot 🤖",
    emoji: "🤖",
    tagline: "Dual monitors & neon matrix",
    description: "Mini retro-futuristic robot with blinking CRT visor, dual hologram screens, and RGB mechanical keyboard.",
    orbCost: 200,
    proOnly: false,
    themeColor: "#06b6d4",
    deskStyle: "Cyber Holographic",
    mascot: "Robot",
  },
  {
    id: "midnight_owl",
    name: "Midnight Owl 🦉",
    emoji: "🦉",
    tagline: "Ancient grimoire & orb",
    description: "Wise wizard owl with golden monocle and starry robes, studying arcane mysteries by magical candlelight.",
    orbCost: 200,
    proOnly: false,
    themeColor: "#8b5cf6",
    deskStyle: "Obsidian Magic",
    mascot: "Owl",
  },
  {
    id: "ghost_buddy",
    name: "Ghost Buddy 👻",
    emoji: "👻",
    tagline: "VIP spectral companion",
    description: "Adorable floating ghost wearing mini study glasses with floating pen, soft aura, and glowing spectral flame.",
    orbCost: 300,
    proOnly: true,
    themeColor: "#f43f5e",
    deskStyle: "Floating Ethereal",
    mascot: "Ghost",
  },
];

export const DEFAULT_STUDYICON_MODEL: StudyiconModelId = "mochi_cat";

export function getStudyiconModel(id: string | undefined): StudyiconModel {
  return STUDYICON_MODELS.find((m) => m.id === id) ?? STUDYICON_MODELS[0]!;
}
