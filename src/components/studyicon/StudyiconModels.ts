export type StudyiconModelId =
  | "lumen_scholar"
  | "focus_squire"
  | "shadow_ninja"
  | "arcane_mage"
  | "excalibur_knight"
  | "crimson_warlord"
  | "underworld_reaper"
  | "cyber_ronin"
  | "phoenix_emperor"
  | "astral_celestial";

export type StudyiconPose = "studying" | "break" | "sleeping";
export type StudyiconTier = 0 | 1 | 2 | 3;

export type StudyiconRarity =
  | "Starter"
  | "Rare"
  | "Epic"
  | "Mythic"
  | "Legendary"
  | "VIP Divine";

export type CardFxType =
  | "amber_dust"
  | "sakura_steel"
  | "shadow_moon"
  | "arcane_runes"
  | "holy_prism"
  | "crimson_flames"
  | "soul_wisps"
  | "cyber_matrix"
  | "phoenix_blaze"
  | "celestial_halo";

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
    label: "💤 Resting (0m)",
    shortLabel: "Idle",
    emoji: "💤",
    description: "Dimmed moonlit card when no study sessions are logged today.",
  },
  {
    id: "break",
    pose: "break",
    tier: 0,
    label: "☕ Recharge Break",
    shortLabel: "Break",
    emoji: "☕",
    description: "Warm amber calm frame while recharging between focus sprints.",
  },
  {
    id: "studying_1",
    pose: "studying",
    tier: 1,
    label: "⚡ Awakened (<2h)",
    shortLabel: "<2h Awakened",
    emoji: "⚡",
    description: "Full vivid card art with signature elemental sheen while focusing.",
  },
  {
    id: "studying_2",
    pose: "studying",
    tier: 2,
    label: "🔥 Overdrive (2h+)",
    shortLabel: "2h+ Flow",
    emoji: "🔥",
    description: "Rising fire embers & intensified glowing frame unlocked after 2h today.",
  },
  {
    id: "studying_3",
    pose: "studying",
    tier: 3,
    label: "👑 Ascended (5h+)",
    shortLabel: "5h+ Legend",
    emoji: "👑",
    description: "Conic spinning mythic aura, radiant foil sweep & Golden Crown at 5h+!",
  },
];

export function resolveStudyiconState(
  isStudying: boolean,
  todaySeconds = 0
): { pose: StudyiconPose; tier: StudyiconTier; label: string; emoji: string } {
  if (isStudying) {
    if (todaySeconds >= 5 * 3600) {
      return { pose: "studying", tier: 3, label: "5h+ Ascended", emoji: "👑" };
    }
    if (todaySeconds >= 2 * 3600) {
      return { pose: "studying", tier: 2, label: "2h+ Overdrive", emoji: "🔥" };
    }
    return { pose: "studying", tier: 1, label: "Awakened", emoji: "⚡" };
  }
  if (todaySeconds > 0) {
    return { pose: "break", tier: 0, label: "On Break", emoji: "☕" };
  }
  return { pose: "sleeping", tier: 0, label: "Resting", emoji: "💤" };
}

export interface StudyiconModel {
  id: StudyiconModelId;
  name: string;
  title: string;
  emoji: string;
  rarity: StudyiconRarity;
  rarityColor: string;
  imageUrl: string;
  tagline: string;
  description: string;
  orbCost: number;
  proOnly: boolean;
  themeColor: string;
  auraGradient: string;
  glowColor: string;
  fxType: CardFxType;
  unlockPerks: string[];
}

export const STUDYICON_MODELS: StudyiconModel[] = [
  {
    id: "lumen_scholar",
    name: "Lumen Apprentice",
    title: "Keeper of the Night Library",
    emoji: "🏮",
    rarity: "Starter",
    rarityColor: "#f59e0b",
    imageUrl: "/spark-avatars/lumen_scholar.jpg",
    tagline: "Lantern glow in the midnight archives",
    description:
      "A resolute scholar illuminating dark chapters with an eternal golden study lantern and levitating ancient grimoire.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#f59e0b",
    auraGradient: "from-amber-500/70 via-yellow-400/40 to-amber-700/70",
    glowColor: "rgba(245, 158, 11, 0.45)",
    fxType: "amber_dust",
    unlockPerks: ["Warm amber dust motes", "Free Starter Card"],
  },
  {
    id: "focus_squire",
    name: "Focus Blade Trainee",
    title: "Dawn Discipline",
    emoji: "🌸",
    rarity: "Starter",
    rarityColor: "#ec4899",
    imageUrl: "/spark-avatars/focus_squire.jpg",
    tagline: "Steel resolve beneath sunrise blossoms",
    description:
      "Sworn to daily consistency — every morning session sharpens the blade amidst drifting sakura petals.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#ec4899",
    auraGradient: "from-pink-400/70 via-sky-400/40 to-rose-500/70",
    glowColor: "rgba(236, 72, 153, 0.4)",
    fxType: "sakura_steel",
    unlockPerks: ["Drifting sakura petals FX", "Free Starter Card"],
  },
  {
    id: "shadow_ninja",
    name: "Shadow Shinobi",
    title: "Blood-Moon Assassin",
    emoji: "🥷",
    rarity: "Rare",
    rarityColor: "#a855f7",
    imageUrl: "/spark-avatars/shadow_ninja.jpg",
    tagline: "Silent midnight grind & dual kunai",
    description:
      "Strikes through distractions in complete silence. Channels purple shadow mist and razor-sharp focus beneath the crimson moon.",
    orbCost: 100,
    proOnly: false,
    themeColor: "#a855f7",
    auraGradient: "from-purple-600 via-fuchsia-500 to-indigo-700",
    glowColor: "rgba(168, 85, 247, 0.55)",
    fxType: "shadow_moon",
    unlockPerks: ["Violet shadow sparks FX", "Holographic moon sheen", "Unlocks for ₹20 (100 Orbs)"],
  },
  {
    id: "arcane_mage",
    name: "Arcane Wandweaver",
    title: "Astral Sorcerer",
    emoji: "🪄",
    rarity: "Rare",
    rarityColor: "#06b6d4",
    imageUrl: "/spark-avatars/arcane_mage.jpg",
    tagline: "Astral wand & orbiting grimoires",
    description:
      "Commands complex formulas with a luminous Astral Wand while arcane spellbooks orbit effortlessly in cosmic formation.",
    orbCost: 100,
    proOnly: false,
    themeColor: "#06b6d4",
    auraGradient: "from-cyan-400 via-blue-500 to-amber-400",
    glowColor: "rgba(6, 182, 212, 0.55)",
    fxType: "arcane_runes",
    unlockPerks: ["Twinkling arcane runes FX", "Starlight prism foil", "Unlocks for ₹20 (100 Orbs)"],
  },
  {
    id: "excalibur_knight",
    name: "Excalibur: Oathblade",
    title: "Holy Sovereign",
    emoji: "⚔️",
    rarity: "Epic",
    rarityColor: "#eab308",
    imageUrl: "/spark-avatars/excalibur_knight.jpg",
    tagline: "Draw the radiant sword from the tome",
    description:
      "Inspired by the legend of Excalibur — the longer your daily marathon, the brighter your golden oathblade blazes before your whole Circle.",
    orbCost: 180,
    proOnly: false,
    themeColor: "#eab308",
    auraGradient: "from-yellow-300 via-amber-500 to-sky-400",
    glowColor: "rgba(234, 179, 8, 0.65)",
    fxType: "holy_prism",
    unlockPerks: ["Signature Gold Sunburst Foil", "Rising golden light shards", "Epic Sovereign Crest"],
  },
  {
    id: "crimson_warlord",
    name: "Crimson Valkyrie",
    title: "Deity of War",
    emoji: "🛡️",
    rarity: "Epic",
    rarityColor: "#ef4444",
    imageUrl: "/spark-avatars/crimson_warlord.jpg",
    tagline: "Unbreakable armor & burning halberd",
    description:
      "Forged for brutal exam battles. Wields a blazing crimson halberd surrounded by raging embers that never yield to fatigue.",
    orbCost: 180,
    proOnly: false,
    themeColor: "#ef4444",
    auraGradient: "from-red-500 via-orange-500 to-amber-400",
    glowColor: "rgba(239, 68, 68, 0.65)",
    fxType: "crimson_flames",
    unlockPerks: ["Raging battle ember storm", "Molten crimson aura frame", "Epic Valkyrie Crest"],
  },
  {
    id: "underworld_reaper",
    name: "Obsidian Reaper",
    title: "Void Soul Harvester",
    emoji: "💀",
    rarity: "Mythic",
    rarityColor: "#6366f1",
    imageUrl: "/spark-avatars/underworld_reaper.jpg",
    tagline: "Cobalt soul scythe & dark wisps",
    description:
      "Cuts down entire syllabi in the dead of night. Blue-violet spectral wisps spiral relentlessly around its mythic scythe blade.",
    orbCost: 250,
    proOnly: false,
    themeColor: "#6366f1",
    auraGradient: "from-indigo-500 via-cyan-400 to-purple-600",
    glowColor: "rgba(99, 102, 241, 0.7)",
    fxType: "soul_wisps",
    unlockPerks: ["Orbiting Cobalt Soul Wisps", "Mythic foil sweep + dark rim", "Intimidating Void Rank Aura"],
  },
  {
    id: "cyber_ronin",
    name: "Cybernetic Ronin",
    title: "Neon Strike Samurai",
    emoji: "⚡",
    rarity: "Mythic",
    rarityColor: "#22d3ee",
    imageUrl: "/spark-avatars/cyber_ronin.jpg",
    tagline: "Plasma katana & cybernetic overdrive",
    description:
      "High-voltage futuristic samurai built for relentless deep work sprints. Neon cybernetic scanlines & plasma lightning pulse nonstop.",
    orbCost: 250,
    proOnly: false,
    themeColor: "#22d3ee",
    auraGradient: "from-cyan-400 via-fuchsia-500 to-cyan-400",
    glowColor: "rgba(34, 211, 238, 0.7)",
    fxType: "cyber_matrix",
    unlockPerks: ["Animated Cyber HUD Scanlines", "Dual Cyan-Magenta Arc Rim", "Mythic Neon Foil Sweep"],
  },
  {
    id: "phoenix_emperor",
    name: "Solar Phoenix Emperor",
    title: "Ascended Flame Monarch",
    emoji: "🔥",
    rarity: "Legendary",
    rarityColor: "#f97316",
    imageUrl: "/spark-avatars/phoenix_emperor.jpg",
    tagline: "Blazing phoenix wings & inferno vortex",
    description:
      "The pinnacle of study mastery. Golden phoenix wings erupt in roaring flames with a spinning solar-gold halo visible to everyone in your Circle.",
    orbCost: 320,
    proOnly: false,
    themeColor: "#f97316",
    auraGradient: "from-yellow-400 via-orange-500 to-red-600",
    glowColor: "rgba(249, 115, 22, 0.8)",
    fxType: "phoenix_blaze",
    unlockPerks: ["Permanent Spinning Solar Halo", "Quadruple Rising Inferno Embers", "Legendary Monarch Foil"],
  },
  {
    id: "astral_celestial",
    name: "Astral Celestial",
    title: "VIP Cosmic Empress",
    emoji: "✨",
    rarity: "VIP Divine",
    rarityColor: "#d946ef",
    imageUrl: "/spark-avatars/astral_celestial.jpg",
    tagline: "Crescent star wand & nebula halo",
    description:
      "Reserved exclusively for SparkX Pro VIP scholars. Commands cosmic constellations with an animated prism galaxy halo and divine star wand.",
    orbCost: 300,
    proOnly: true,
    themeColor: "#d946ef",
    auraGradient: "from-fuchsia-400 via-amber-300 to-violet-500",
    glowColor: "rgba(217, 70, 239, 0.75)",
    fxType: "celestial_halo",
    unlockPerks: ["Exclusive VIP Pro Halo Ring", "Cosmic Constellation Sparkles", "Rainbow Prismatic Card Sweep"],
  },
];

export const DEFAULT_STUDYICON_MODEL: StudyiconModelId = "lumen_scholar";

const LEGACY_MODEL_MAP: Record<string, StudyiconModelId> = {
  mochi_cat: "lumen_scholar",
  lofi_bunny: "focus_squire",
  shiba_scholar: "crimson_warlord",
  cozy_fox: "shadow_ninja",
  zen_panda: "arcane_mage",
  anime_boy: "excalibur_knight",
  anime_girl: "astral_celestial",
  cyber_bot: "cyber_ronin",
  midnight_owl: "underworld_reaper",
  ghost_buddy: "phoenix_emperor",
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
