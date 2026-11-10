export type StudyiconModelId =
  | "mochi_cat"
  | "lofi_bunny"
  | "shiba_scholar"
  | "cozy_fox"
  | "zen_panda"
  | "flame_phoenix"
  | "shadow_ninja"
  | "arcane_wizard"
  | "anime_boy"
  | "anime_girl"
  | "excalibur_knight"
  | "crimson_warrior"
  | "cyber_bot"
  | "midnight_owl"
  | "obsidian_reaper"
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
    description: "Resting head-down on desk in calm moonlight when inactive today.",
  },
  {
    id: "break",
    pose: "break",
    tier: 0,
    label: "☕ Break",
    shortLabel: "Break",
    emoji: "☕",
    description: "Relaxed smile sipping a warm drink with cozy room glow.",
  },
  {
    id: "studying_1",
    pose: "studying",
    tier: 1,
    label: "✍️ Warm-Up (<2h)",
    shortLabel: "<2h Focus",
    emoji: "✍️",
    description: "Focused desk pose with a warm starter spark glowing behind.",
  },
  {
    id: "studying_2",
    pose: "studying",
    tier: 2,
    label: "🔥 Deep Flow (2h+)",
    shortLabel: "2h+ Flow",
    emoji: "🔥",
    description: "Books stacked on desk + growing inner motivation fire behind!",
  },
  {
    id: "studying_3",
    pose: "studying",
    tier: 3,
    label: "👑 Legend (5h+)",
    shortLabel: "5h+ Legend",
    emoji: "👑",
    description: "Twin book towers, Golden Crown & towering blazing inner fire!",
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
    tagline: "Paws on laptop & fish mug",
    description: "Cute chubby calico cat with mini spectacles studying at a warm oak desk.",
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
    tagline: "Beats & aesthetic planner",
    description: "Pastel white bunny with purple studio headphones and strawberry milk.",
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
    tagline: "Victory headband & exam grind",
    description: "Determined golden Shiba in school uniform with red perseverance headband.",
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
    tagline: "Autumn parchment & quill",
    description: "Fluffy woodland fox with an emerald knit scarf and golden fountain pen.",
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
    tagline: "Calm calligraphy & tea",
    description: "Serene giant panda in bamboo robes practicing calligraphy with green tea.",
    orbCost: 100,
    proOnly: false,
    themeColor: "#10b981",
    deskStyle: "Bamboo Zen",
    mascot: "Panda",
  },
  {
    id: "flame_phoenix",
    name: "Flame Phoenix 🔥",
    emoji: "🔥",
    tagline: "Hatches from egg as hours grow",
    description: "Sleeps as a cracked magma egg at 0m, hatches into a fiery phoenix spirit as you study!",
    orbCost: 120,
    proOnly: false,
    themeColor: "#f97316",
    deskStyle: "Ember Hearth",
    mascot: "Phoenix",
  },
  {
    id: "shadow_ninja",
    name: "Shadow Ninja 🥷",
    emoji: "🥷",
    tagline: "Secret scroll & violet kunai",
    description: "Stealthy shinobi studying hidden scrolls with katana & purple chakra kunai.",
    orbCost: 120,
    proOnly: false,
    themeColor: "#9333ea",
    deskStyle: "Midnight Cedar",
    mascot: "Ninja",
  },
  {
    id: "arcane_wizard",
    name: "Arcane Mage 🪄",
    emoji: "🪄",
    tagline: "Crystal wand & spellbook",
    description: "Star-hatted wizard channeling a glowing crystal wand over an open spell tome.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#06b6d4",
    deskStyle: "Astral Velvet",
    mascot: "Wizard",
  },
  {
    id: "anime_boy",
    name: "Rank 1 Boy 🧑‍🎓",
    emoji: "🧑‍🎓",
    tagline: "Topper formula grind",
    description: "Focused scholar with wireframe glasses and navy academy blazer.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#3b82f6",
    deskStyle: "Dark Walnut",
    mascot: "Scholar",
  },
  {
    id: "anime_girl",
    name: "Chic Academy Girl 👩‍🎓",
    emoji: "👩‍🎓",
    tagline: "Cardigan & matcha notes",
    description: "Stylish student with high ponytail, cream cardigan and highlighters.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#ec4899",
    deskStyle: "Pastel Blush",
    mascot: "Scholar",
  },
  {
    id: "excalibur_knight",
    name: "Excalibur Knight ⚔️",
    emoji: "⚔️",
    tagline: "Draw the golden sword from stone",
    description: "Noble silver knight beside the sacred Blade Excalibur — shines brighter every hour!",
    orbCost: 180,
    proOnly: false,
    themeColor: "#eab308",
    deskStyle: "Stone Altar",
    mascot: "Knight",
  },
  {
    id: "crimson_warrior",
    name: "Crimson Warrior 🛡️",
    emoji: "🛡️",
    tagline: "Crested helm & battle spear",
    description: "Unstoppable armored warrior championing focus battles with a glowing spear.",
    orbCost: 180,
    proOnly: false,
    themeColor: "#ef4444",
    deskStyle: "Crimson Forge",
    mascot: "Warrior",
  },
  {
    id: "cyber_bot",
    name: "Cyber Mecha Bot 🤖",
    emoji: "🤖",
    tagline: "CRT visor & RGB keyboard",
    description: "Retro-futuristic robot with glowing visor screen and mechanical keyboard.",
    orbCost: 200,
    proOnly: false,
    themeColor: "#06b6d4",
    deskStyle: "Cyber Holo",
    mascot: "Robot",
  },
  {
    id: "midnight_owl",
    name: "Midnight Owl 🦉",
    emoji: "🦉",
    tagline: "Golden monocle & crystal orb",
    description: "Wise scholar owl studying nocturnal secrets beside a glowing crystal orb.",
    orbCost: 200,
    proOnly: false,
    themeColor: "#8b5cf6",
    deskStyle: "Obsidian Magic",
    mascot: "Owl",
  },
  {
    id: "obsidian_reaper",
    name: "Obsidian Reaper 💀",
    emoji: "💀",
    tagline: "Cobalt scythe & soul lantern",
    description: "Hooded reaper studying midnight tomes beside a glowing cobalt soul scythe.",
    orbCost: 250,
    proOnly: false,
    themeColor: "#6366f1",
    deskStyle: "Abyss Stone",
    mascot: "Reaper",
  },
  {
    id: "ghost_buddy",
    name: "Ghost Buddy 👻",
    emoji: "👻",
    tagline: "VIP spectral companion",
    description: "VIP floating ghost with round spectacles, floating tome and spectral flame.",
    orbCost: 300,
    proOnly: true,
    themeColor: "#f43f5e",
    deskStyle: "Ethereal Cloud",
    mascot: "Ghost",
  },
];

export const DEFAULT_STUDYICON_MODEL: StudyiconModelId = "mochi_cat";

export function getStudyiconModel(id: string | undefined): StudyiconModel {
  return STUDYICON_MODELS.find((m) => m.id === id) ?? STUDYICON_MODELS[0]!;
}
