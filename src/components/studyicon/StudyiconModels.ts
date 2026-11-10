export type StudyiconModelId =
  | "lumen_scholar"
  | "phoenix_egg"
  | "shadow_ninja"
  | "arcane_mage"
  | "excalibur_knight"
  | "crimson_warlord"
  | "underworld_reaper"
  | "cyber_ronin";

export type StudyiconPose = "studying" | "break" | "sleeping";
export type StudyiconStage = 1 | 2 | 3 | 4;

export type StudyiconRarity = "Starter" | "Rare" | "Epic" | "Mythic" | "Legendary";

export type StageVectorScene =
  | "lumen_sealed"
  | "lumen_blaze"
  | "phoenix_fledgling"
  | "excalibur_sealed"
  | "excalibur_cracking"
  | "excalibur_sun_king"
  | "ninja_meditate"
  | "ninja_kunai_unseal"
  | "ninja_susanoo"
  | "valkyrie_forged"
  | "valkyrie_inferno"
  | "arcane_sealed"
  | "arcane_vortex"
  | "reaper_dormant"
  | "reaper_awakened"
  | "reaper_hellfire"
  | "cyber_standby"
  | "cyber_bootup"
  | "cyber_shogun";

export interface StudyiconStageSpec {
  stage: StudyiconStage;
  hoursLabel: string;
  title: string;
  description: string;
  imageUrl?: string;
  vectorScene?: StageVectorScene;
  overlayEffect?: StageVectorScene;
}

export interface StudyiconSituation {
  id: "stage1" | "stage2" | "stage3" | "stage4" | "break";
  stage: StudyiconStage;
  pose: StudyiconPose;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export const STUDYICON_SITUATIONS: StudyiconSituation[] = [
  {
    id: "stage1",
    stage: 1,
    pose: "sleeping",
    label: "💤 Stage 1 · Sealed (0m)",
    shortLabel: "Stg 1 (0m)",
    emoji: "💤",
    description: "Dormant sealed form before today's first study session.",
  },
  {
    id: "stage2",
    stage: 2,
    pose: "studying",
    label: "⚡ Stage 2 · Awaken (<2h)",
    shortLabel: "Stg 2 (<2h)",
    emoji: "⚡",
    description: "First form unlocked as soon as you start studying today.",
  },
  {
    id: "stage3",
    stage: 3,
    pose: "studying",
    label: "🔥 Stage 3 · Unleash (2h+)",
    shortLabel: "Stg 3 (2h+)",
    emoji: "🔥",
    description: "Major evolution unlocked at 2+ hours of daily study.",
  },
  {
    id: "stage4",
    stage: 4,
    pose: "studying",
    label: "👑 Stage 4 · Inferno (5h+)",
    shortLabel: "Stg 4 (5h+)",
    emoji: "👑",
    description: "Final YPT-style blazing ascended form at 5+ hours today!",
  },
  {
    id: "break",
    stage: 3,
    pose: "break",
    label: "☕ On Break",
    shortLabel: "Break ☕",
    emoji: "☕",
    description: "Preserves your highest unlocked stage today while resting.",
  },
];

export function resolveStudyiconState(
  isStudying: boolean,
  todaySeconds = 0
): { pose: StudyiconPose; stage: StudyiconStage; label: string; emoji: string } {
  const stage: StudyiconStage =
    todaySeconds >= 5 * 3600
      ? 4
      : todaySeconds >= 2 * 3600
      ? 3
      : isStudying || todaySeconds > 0
      ? 2
      : 1;

  if (isStudying) {
    if (stage === 4) return { pose: "studying", stage: 4, label: "Stg 4 · 5h+ Inferno", emoji: "👑" };
    if (stage === 3) return { pose: "studying", stage: 3, label: "Stg 3 · 2h+ Unleash", emoji: "🔥" };
    return { pose: "studying", stage: 2, label: "Stg 2 · Awakened", emoji: "⚡" };
  }

  if (todaySeconds > 0) {
    return { pose: "break", stage, label: `Stg ${stage} · Break`, emoji: "☕" };
  }

  return { pose: "sleeping", stage: 1, label: "Stg 1 · Sealed", emoji: "💤" };
}

export interface StudyiconModel {
  id: StudyiconModelId;
  name: string;
  title: string;
  emoji: string;
  rarity: StudyiconRarity;
  rarityColor: string;
  tagline: string;
  description: string;
  orbCost: number;
  proOnly: boolean;
  themeColor: string;
  auraGradient: string;
  glowColor: string;
  stages: [
    StudyiconStageSpec,
    StudyiconStageSpec,
    StudyiconStageSpec,
    StudyiconStageSpec
  ];
}

export const STUDYICON_MODELS: StudyiconModel[] = [
  {
    id: "lumen_scholar",
    name: "Lumen Sage",
    title: "Keeper of Midnight Archives",
    emoji: "🏮",
    rarity: "Starter",
    rarityColor: "#f59e0b",
    tagline: "Dim lantern → Radiantly Ascended Scholar",
    description:
      "Starts with a closed tome in midnight silence; lights the golden lantern at <2h and awakens floating archive runes at 2h–5h+.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#f59e0b",
    auraGradient: "from-amber-500/80 via-yellow-400/50 to-amber-700/80",
    glowColor: "rgba(245, 158, 11, 0.5)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Sealed",
        title: "Resting Tome & Unlit Lantern",
        description: "Closed leather spellbook and dormant lantern waiting for the first spark.",
        vectorScene: "lumen_sealed",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Awakened",
        title: "Lit Lantern Scholar",
        description: "Lantern ignites warm gold as pages lift into motion.",
        imageUrl: "/spark-avatars/lumen_scholar.jpg",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Unleash",
        title: "Golden Runic Archives",
        description: "Swirling golden wisdom rings illuminate the scholar.",
        imageUrl: "/spark-avatars/lumen_scholar.jpg",
        overlayEffect: "lumen_blaze",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Inferno",
        title: "Illuminated Arch-Sage",
        description: "Solar crown & roaring golden enlightenment aura.",
        imageUrl: "/spark-avatars/lumen_scholar.jpg",
        overlayEffect: "excalibur_sun_king",
      },
    ],
  },
  {
    id: "phoenix_egg",
    name: "Phoenix Monarch",
    title: "Hatching Legend",
    emoji: "🔥",
    rarity: "Rare",
    rarityColor: "#f97316",
    tagline: "Obsidian Egg → Magma Hatch → Blazing Phoenix",
    description:
      "Classic YPT-style progression: starts as a silent volcanic egg, cracks open with fiery eyes at <2h, hatches into a fledgling at 2h+, and erupts into the Solar Phoenix Emperor at 5h+!",
    orbCost: 100,
    proOnly: false,
    themeColor: "#f97316",
    auraGradient: "from-yellow-400 via-orange-500 to-red-600",
    glowColor: "rgba(249, 115, 22, 0.72)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Dormant",
        title: "Dormant Obsidian Egg",
        description: "Silent volcanic egg slumbers in ancient ash.",
        imageUrl: "/spark-avatars/phoenix_egg_s1.jpg",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Cracking",
        title: "Magma Shell Fracture",
        description: "Fierce phoenix eyes pierce out through glowing magma cracks!",
        imageUrl: "/spark-avatars/phoenix_egg_s2.jpg",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Hatched",
        title: "Flame Phoenix Fledgling",
        description: "Fire-winged fledgling erupts from shattered golden shell!",
        vectorScene: "phoenix_fledgling",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Inferno",
        title: "Solar Phoenix Emperor",
        description: "Colossal winged flame monarch with blazing sun-blade!",
        imageUrl: "/spark-avatars/phoenix_emperor.jpg",
      },
    ],
  },
  {
    id: "shadow_ninja",
    name: "Shadow Shinobi",
    title: "Blood-Moon Assassin",
    emoji: "🥷",
    rarity: "Rare",
    rarityColor: "#a855f7",
    tagline: "Dojo Meditation → Kunai → Crimson Moon Strike",
    description:
      "Meditates in bamboo mist at 0m, unseals glowing purple kunai at <2h, dashes across rooftops under a crimson moon at 2h+, and unleashes Shadow Dragon aura at 5h+!",
    orbCost: 100,
    proOnly: false,
    themeColor: "#a855f7",
    auraGradient: "from-purple-600 via-fuchsia-500 to-indigo-700",
    glowColor: "rgba(168, 85, 247, 0.65)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Meditate",
        title: "Midnight Dojo Calm",
        description: "Silent shinobi resting beside a sheathed katana.",
        vectorScene: "ninja_meditate",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Unseal",
        title: "Shadow Eye Ignition",
        description: "Violet eyes blaze as twin shadow kunai materialize.",
        vectorScene: "ninja_kunai_unseal",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Blood Moon",
        title: "Crimson Moon Shinobi",
        description: "Rooftop ambush under a colossal glowing crimson moon!",
        imageUrl: "/spark-avatars/shadow_ninja.jpg",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Dragon",
        title: "Eclipse Shadow Hokage",
        description: "Engulfed in violet Susanoo lightning & shadow flames!",
        imageUrl: "/spark-avatars/shadow_ninja.jpg",
        overlayEffect: "ninja_susanoo",
      },
    ],
  },
  {
    id: "arcane_mage",
    name: "Arcane Wandweaver",
    title: "Celestial Sorcerer",
    emoji: "🪄",
    rarity: "Epic",
    rarityColor: "#06b6d4",
    tagline: "Closed Tome → Crystal Wand → Cosmic Empress",
    description:
      "Begins as a sealed grimoire & unlit wand, summons levitating spellbooks at <2h, activates swirling arcane circles at 2h+, and ascends into Astral Empress at 5h+!",
    orbCost: 150,
    proOnly: false,
    themeColor: "#06b6d4",
    auraGradient: "from-cyan-400 via-blue-500 to-fuchsia-500",
    glowColor: "rgba(6, 182, 212, 0.65)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Sealed",
        title: "Dormant Grimoire & Wand",
        description: "Clasped rune spellbook & unlit star wand resting quietly.",
        vectorScene: "arcane_sealed",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Cast",
        title: "Wandweaver Awakened",
        description: "Crystal star wand flares alive with orbiting spellbooks!",
        imageUrl: "/spark-avatars/arcane_mage.jpg",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Vortex",
        title: "Astrolabe Spell Storm",
        description: "Spinning runic astrolabe & celestial beam surround mage.",
        imageUrl: "/spark-avatars/arcane_mage.jpg",
        overlayEffect: "arcane_vortex",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Celestial",
        title: "Astral Cosmic Empress",
        description: "Divine galaxy robes & luminous crescent star-staff!",
        imageUrl: "/spark-avatars/astral_celestial.jpg",
      },
    ],
  },
  {
    id: "excalibur_knight",
    name: "Excalibur: Oathblade",
    title: "Holy Sovereign",
    emoji: "⚔️",
    rarity: "Epic",
    rarityColor: "#eab308",
    tagline: "Sword in Stone → Cracking Seal → Drawn Blade → Sun-King",
    description:
      "Iconic YPT-inspired progression! Starts sealed inside mossy ruins, cracks open when hands grip the hilt, pulls the radiant golden Excalibur out at 2h+, and blazes as the Sun-King at 5h+!",
    orbCost: 180,
    proOnly: false,
    themeColor: "#eab308",
    auraGradient: "from-yellow-300 via-amber-500 to-sky-400",
    glowColor: "rgba(234, 179, 8, 0.72)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Sealed",
        title: "Sword Buried in Stone",
        description: "Unlit Excalibur sealed deep inside ancient stone altar.",
        vectorScene: "excalibur_sealed",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Breaking",
        title: "Hands Grip the Hilt",
        description: "Cyan & gold fissures split the stone as the seal yields!",
        vectorScene: "excalibur_cracking",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Drawn",
        title: "Excalibur Unleashed!",
        description: "Radiant golden oathblade ripped free from crystal stone!",
        imageUrl: "/spark-avatars/excalibur_knight.jpg",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Sun-King",
        title: "Sovereign Solar Inferno",
        description: "Heavenly fire pillars & golden lightning erupt skyward!",
        imageUrl: "/spark-avatars/excalibur_knight.jpg",
        overlayEffect: "excalibur_sun_king",
      },
    ],
  },
  {
    id: "crimson_warlord",
    name: "Crimson Valkyrie",
    title: "Deity of War",
    emoji: "🛡️",
    rarity: "Epic",
    rarityColor: "#ef4444",
    tagline: "Dawn Squire → Crimson Armor → Winged War Deity",
    description:
      "Follow a true warrior's evolution: trains at dawn under cherry blossoms at 0m, forges crimson steel at <2h, unleashes molten battle aura at 2h+, and spreads huge fiery wings at 5h+!",
    orbCost: 180,
    proOnly: false,
    themeColor: "#ef4444",
    auraGradient: "from-red-500 via-orange-500 to-amber-400",
    glowColor: "rgba(239, 68, 68, 0.7)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Trainee",
        title: "Dawn Blade Trainee",
        description: "Disciplined squire training under sunrise sakura petals.",
        imageUrl: "/spark-avatars/focus_squire.jpg",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Forged",
        title: "Crimson Steel Ignition",
        description: "Dark war gauntlet grips glowing molten halberd spark.",
        vectorScene: "valkyrie_forged",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · War Cry",
        title: "Inferno Halberd Blaze",
        description: "Raging battle fire rings erupt around the spear!",
        vectorScene: "valkyrie_inferno",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Deity",
        title: "Winged Crimson Valkyrie",
        description: "Full armored War Deity spreading giant wings of flame!",
        imageUrl: "/spark-avatars/crimson_warlord.jpg",
      },
    ],
  },
  {
    id: "underworld_reaper",
    name: "Obsidian Reaper",
    title: "Void Soul Harvester",
    emoji: "💀",
    rarity: "Mythic",
    rarityColor: "#6366f1",
    tagline: "Resting Scythe → Icy Awakening → Abyss Hellfire",
    description:
      "Dormant scythe waits in mist at 0m, icy eyes awaken in dark cloak at <2h, cobalt flame scythe spins at 2h+, and Void Hellfire Sovereign dominates at 5h+!",
    orbCost: 250,
    proOnly: false,
    themeColor: "#6366f1",
    auraGradient: "from-indigo-500 via-cyan-400 to-purple-600",
    glowColor: "rgba(99, 102, 241, 0.75)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Dormant",
        title: "Silent Iron Scythe",
        description: "Unlit scythe planted in cold mist beneath pale moon.",
        vectorScene: "reaper_dormant",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Awaken",
        title: "Icy Gaze Awakens",
        description: "Cobalt soul wisps coil around the scythe as eyes ignite!",
        vectorScene: "reaper_awakened",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Harvest",
        title: "Obsidian Soul Reaper",
        description: "Cobalt-violet flame scythe unleashed against dark ruins!",
        imageUrl: "/spark-avatars/underworld_reaper.jpg",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Abyss",
        title: "Abyss Soul Sovereign",
        description: "Roaring blue hellfire & void lightning crown!",
        imageUrl: "/spark-avatars/underworld_reaper.jpg",
        overlayEffect: "reaper_hellfire",
      },
    ],
  },
  {
    id: "cyber_ronin",
    name: "Cybernetic Ronin",
    title: "Neon Strike Shogun",
    emoji: "🤖",
    rarity: "Legendary",
    rarityColor: "#22d3ee",
    tagline: "Standby Helm → Visor Boot → Plasma Katana → Cyber Shogun",
    description:
      "Sleeps in standby mode at 0m, visor boots cyan at <2h, unleashes electric katana in cyber rain at 2h+, and activates full Holographic Shogun Wings at 5h+!",
    orbCost: 280,
    proOnly: true,
    themeColor: "#22d3ee",
    auraGradient: "from-cyan-400 via-fuchsia-500 to-cyan-400",
    glowColor: "rgba(34, 211, 238, 0.75)",
    stages: [
      {
        stage: 1,
        hoursLabel: "0m · Standby",
        title: "Power-Save Standby",
        description: "Dark cyber helmet resting offline in neon rain.",
        vectorScene: "cyber_standby",
      },
      {
        stage: 2,
        hoursLabel: "<2h · Online",
        title: "Neon Visor Boot-Up",
        description: "Cyan visor locks in with electric katana spark!",
        vectorScene: "cyber_bootup",
      },
      {
        stage: 3,
        hoursLabel: "2h+ · Strike",
        title: "Plasma Blade Ronin",
        description: "Electric neon katana drawn amid cyberpunk skyline!",
        imageUrl: "/spark-avatars/cyber_ronin.jpg",
      },
      {
        stage: 4,
        hoursLabel: "5h+ · Overdrive",
        title: "Cyber Shogun Overdrive",
        description: "Neon holographic plasma wings & digital lightning storm!",
        imageUrl: "/spark-avatars/cyber_ronin.jpg",
        overlayEffect: "cyber_shogun",
      },
    ],
  },
];

export const DEFAULT_STUDYICON_MODEL: StudyiconModelId = "lumen_scholar";

const LEGACY_MODEL_MAP: Record<string, StudyiconModelId> = {
  mochi_cat: "lumen_scholar",
  lofi_bunny: "phoenix_egg",
  shiba_scholar: "crimson_warlord",
  cozy_fox: "shadow_ninja",
  zen_panda: "arcane_mage",
  anime_boy: "excalibur_knight",
  anime_girl: "arcane_mage",
  cyber_bot: "cyber_ronin",
  midnight_owl: "underworld_reaper",
  ghost_buddy: "phoenix_egg",
  focus_squire: "crimson_warlord",
  phoenix_emperor: "phoenix_egg",
  astral_celestial: "arcane_mage",
};

export function normalizeModelId(id: string | undefined): StudyiconModelId {
  if (!id) return DEFAULT_STUDYICON_MODEL;
  if (id in LEGACY_MODEL_MAP) return LEGACY_MODEL_MAP[id]!;
  if (STUDYICON_MODELS.some((m) => m.id === id)) return id as StudyiconModelId;
  return DEFAULT_STUDYICON_MODEL;
}

export function getStudyiconModel(id: string | undefined): StudyiconModel {
  const normalized = normalizeModelId(id);
  return STUDYICON_MODELS.find((m) => m.id === normalized) ?? STUDYICON_MODELS[0]!;
}
