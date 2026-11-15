export type StudyiconSpriteFrame =
  | "mini"
  | "normal1"
  | "sweat1"
  | "sweat2"
  | "sweat3"
  | "smoke1"
  | "smoke2"
  | "ignite1"
  | "ignite2"
  | "fire1"
  | "explosion1";

export type StudyiconModelId =
  | "mochi_cat"
  | "lofi_bunny"
  | "shiba_scholar"
  | "cozy_fox"
  | "steady_turtle"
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
  | "ghost_buddy"
  | "warrior_deity"
  | "blue_dragon_egg"
  | "anubis_judge"
  | "sun_wukong"
  | "onmyoji_mystic"
  | "frosta_mage"
  | "frosta_hood"
  | "bamboo_blademaster"
  | "wuxia_strategist"
  | "desert_strategist"
  | "martial_girl"
  | "mystic_shaman"
  | "blossom_fairy"
  | "lavender_fairy"
  | "forest_fairy"
  | "unicorn_hatch"
  | "butterfly_hatch"
  | "bird_hatch"
  | "pebble_growth"
  | "black_tiger"
  | "guardian_haetae"
  | "astro_scholar"
  | "little_prince"
  | "boy_with_cat"
  | "girl_with_cat"
  | "yawnyan_cat"
  | "confi_bunny"
  | "blue_neon_cat"
  | "pink_neon_cat"
  | "moon_cat"
  | "boomkin_lantern";

export type StudyiconCategory = "Growth" | "Wuxia" | "Fantasy" | "Cute" | "Anime" | "Neon";

export type StudyiconPose = "studying" | "break" | "sleeping";
export type StudyiconTier = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface StudyiconSituation {
  id:
    | "sleeping"
    | "break"
    | "studying_1"
    | "studying_2"
    | "studying_3"
    | "studying_4"
    | "studying_5"
    | "studying_6"
    | "studying_7"
    | "studying_8"
    | "studying_9"
    | "studying_10";
  pose: StudyiconPose;
  tier: StudyiconTier;
  frame: StudyiconSpriteFrame;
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
    frame: "normal1",
    label: "🪑 Empty Desk (0m / Off)",
    shortLabel: "Idle",
    emoji: "🪑",
    description: "Default YPT empty desk & lamp icon when not yet studying or stopped for long.",
  },
  {
    id: "break",
    pose: "break",
    tier: 0,
    frame: "normal1",
    label: "💤 Break / Rest",
    shortLabel: "Break",
    emoji: "💤",
    description: "Cozy resting & power-nap animation while paused between study blocks.",
  },
  {
    id: "studying_1",
    pose: "studying",
    tier: 1,
    frame: "normal1",
    label: "✍️ Warm-Up (<1h)",
    shortLabel: "<1h",
    emoji: "✍️",
    description: "Fresh focus start — crisp starter sprite & warm starter spark.",
  },
  {
    id: "studying_2",
    pose: "studying",
    tier: 2,
    frame: "sweat1",
    label: "💧 Warming Up (1h+)",
    shortLabel: "1h+",
    emoji: "💧",
    description: "First sweat bead shows early momentum after 1 hour!",
  },
  {
    id: "studying_3",
    pose: "studying",
    tier: 3,
    frame: "sweat2",
    label: "🔥 Building Heat (2h+)",
    shortLabel: "2h+",
    emoji: "🔥",
    description: "Deep focus posture & rising determination at 2+ hours.",
  },
  {
    id: "studying_4",
    pose: "studying",
    tier: 4,
    frame: "sweat3",
    label: "⚡ Locked In (3h+)",
    shortLabel: "3h+",
    emoji: "⚡",
    description: "Intense focus expression & growing amber motivation glow.",
  },
  {
    id: "studying_5",
    pose: "studying",
    tier: 5,
    frame: "smoke1",
    label: "💨 Steam Rising (4h+)",
    shortLabel: "4h+",
    emoji: "💨",
    description: "Steam trails off the desk — Eggs crack open and warriors power up!",
  },
  {
    id: "studying_6",
    pose: "studying",
    tier: 6,
    frame: "smoke2",
    label: "🔥 Overdrive (5h+)",
    shortLabel: "5h+",
    emoji: "🔥",
    description: "Heavy inner energy surging behind the character at 5+ hours.",
  },
  {
    id: "studying_7",
    pose: "studying",
    tier: 7,
    frame: "ignite1",
    label: "✨ Spark Ignited (6h+)",
    shortLabel: "6h+",
    emoji: "✨",
    description: "First flames ignite around the study desk!",
  },
  {
    id: "studying_8",
    pose: "studying",
    tier: 8,
    frame: "ignite2",
    label: "🔥 Blazing Flow (7h+)",
    shortLabel: "7h+",
    emoji: "🔥",
    description: "Fierce twin-flame aura & evolved desk form at 7+ hours.",
  },
  {
    id: "studying_9",
    pose: "studying",
    tier: 9,
    frame: "fire1",
    label: "🔥 Full Inferno (8h+)",
    shortLabel: "8h+",
    emoji: "🔥",
    description: "Full roaring motivation fire behind your companion!",
  },
  {
    id: "studying_10",
    pose: "studying",
    tier: 10,
    frame: "explosion1",
    label: "💥 Supernova (10h+)",
    shortLabel: "10h+",
    emoji: "💥",
    description: "Ultimate final evolution form with explosive aura after 10 hours!",
  },
];

export function frameForTier(tier: StudyiconTier): StudyiconSpriteFrame {
  switch (tier) {
    case 10:
      return "explosion1";
    case 9:
      return "fire1";
    case 8:
      return "ignite2";
    case 7:
      return "ignite1";
    case 6:
      return "smoke2";
    case 5:
      return "smoke1";
    case 4:
      return "sweat3";
    case 3:
      return "sweat2";
    case 2:
      return "sweat1";
    default:
      return "normal1";
  }
}

export function resolveStudyiconState(
  isStudying: boolean,
  todaySeconds = 0
): {
  pose: StudyiconPose;
  tier: StudyiconTier;
  frame: StudyiconSpriteFrame;
  label: string;
  emoji: string;
} {
  if (isStudying) {
    if (todaySeconds >= 10 * 3600) return { pose: "studying", tier: 10, frame: "explosion1", label: "10h+ Supernova", emoji: "💥" };
    if (todaySeconds >= 8 * 3600) return { pose: "studying", tier: 9, frame: "fire1", label: "8h+ Inferno", emoji: "🔥" };
    if (todaySeconds >= 7 * 3600) return { pose: "studying", tier: 8, frame: "ignite2", label: "7h+ Blazing", emoji: "🔥" };
    if (todaySeconds >= 6 * 3600) return { pose: "studying", tier: 7, frame: "ignite1", label: "6h+ Ignited", emoji: "✨" };
    if (todaySeconds >= 5 * 3600) return { pose: "studying", tier: 6, frame: "smoke2", label: "5h+ Overdrive", emoji: "🔥" };
    if (todaySeconds >= 4 * 3600) return { pose: "studying", tier: 5, frame: "smoke1", label: "4h+ Steaming", emoji: "💨" };
    if (todaySeconds >= 3 * 3600) return { pose: "studying", tier: 4, frame: "sweat3", label: "3h+ Locked In", emoji: "⚡" };
    if (todaySeconds >= 2 * 3600) return { pose: "studying", tier: 3, frame: "sweat2", label: "2h+ Heating Up", emoji: "🔥" };
    if (todaySeconds >= 1 * 3600) return { pose: "studying", tier: 2, frame: "sweat1", label: "1h+ Focus", emoji: "💧" };
    return { pose: "studying", tier: 1, frame: "normal1", label: "Focusing", emoji: "✍️" };
  }
  if (todaySeconds > 0) {
    return { pose: "break", tier: 0, frame: "normal1", label: "Break / Rest", emoji: "💤" };
  }
  return { pose: "sleeping", tier: 0, frame: "normal1", label: "Empty Desk", emoji: "🪑" };
}

export interface StudyiconModel {
  id: StudyiconModelId;
  name: string;
  emoji: string;
  category: StudyiconCategory;
  tags: string[];
  isGrowth?: boolean;
  darkBackdrop?: boolean;
  tagline: string;
  description: string;
  orbCost: number;
  proOnly: boolean;
  themeColor: string;
  deskStyle: string;
  mascot: string;
  spritePath: string;
}

export const STUDYICON_MODELS: StudyiconModel[] = [
  // ── 5 Free Starters ───────────────────────────────────────────────
  {
    id: "mochi_cat",
    name: "Mochi Calico 🐱",
    emoji: "🐱",
    category: "Cute",
    tags: ["Starter", "Cat", "Cute"],
    tagline: "Pink pen & determined paw",
    description: "Plump calico cat furiously scribbling notes with a favorite pink marker.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#f97316",
    deskStyle: "Warm Notebook",
    mascot: "Cat",
    spritePath: "/companions/mochi_cat",
  },
  {
    id: "lofi_bunny",
    name: "Burnie Bunny 🐰",
    emoji: "🐰",
    category: "Cute",
    tags: ["Starter", "Bunny", "Cute"],
    tagline: "Don't stop, keep burning",
    description: "Fluffy cream bunny leaning over open textbooks with unstoppable grit.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#fb7185",
    deskStyle: "Soft Pastel",
    mascot: "Bunny",
    spritePath: "/companions/lofi_bunny",
  },
  {
    id: "shiba_scholar",
    name: "Brave Study Pup 🐕",
    emoji: "🐕",
    category: "Cute",
    tags: ["Starter", "Puppy", "Cute"],
    tagline: "You're doing amazing!",
    description: "Cheerful golden floppy-eared puppy gripping a pencil at its tiny desk.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#eab308",
    deskStyle: "Cozy Oak",
    mascot: "Puppy",
    spritePath: "/companions/shiba_scholar",
  },
  {
    id: "cozy_fox",
    name: "Lumi Frost Fox 🦊",
    emoji: "🦊",
    category: "Neon",
    tags: ["Starter", "Fox", "Glow"],
    darkBackdrop: true,
    tagline: "Quiet focus, bright aura",
    description: "Luminous arctic white fox sketching notes inside a twilight aura.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#38bdf8",
    deskStyle: "Starlight Halo",
    mascot: "Fox",
    spritePath: "/companions/cozy_fox",
  },
  {
    id: "steady_turtle",
    name: "Steady Shell 🐢",
    emoji: "🐢",
    category: "Cute",
    tags: ["Starter", "Cute"],
    tagline: "Consistency always wins",
    description: "Gentle round turtle proving one slow steady hour beats rushing.",
    orbCost: 0,
    proOnly: false,
    themeColor: "#22c55e",
    deskStyle: "Leaf Desk",
    mascot: "Turtle",
    spritePath: "/companions/steady_turtle",
  },

  // ── Growth & Hatch Legends (Evolve dramatically across 10h!) ──────
  {
    id: "excalibur_knight",
    name: "Excalibur Knight ⚔️",
    emoji: "⚔️",
    category: "Growth",
    tags: ["Growth", "Fantasy", "Inkpaint"],
    isGrowth: true,
    tagline: "Draws the sacred blade at peak hours",
    description: "Begins as a calm squire writing by candlelight; unlocks armor & draws Excalibur!",
    orbCost: 160,
    proOnly: false,
    themeColor: "#eab308",
    deskStyle: "Sacred Stone",
    mascot: "Knight",
    spritePath: "/companions/excalibur_knight",
  },
  {
    id: "flame_phoenix",
    name: "Phoenix Hatch 🔥",
    emoji: "🔥",
    category: "Growth",
    tags: ["Growth", "Hatch", "Fantasy"],
    isGrowth: true,
    tagline: "Cracks from magma egg into blazing bird",
    description: "Starts as a glowing red ember egg and hatches into a roaring phoenix!",
    orbCost: 150,
    proOnly: false,
    themeColor: "#ef4444",
    deskStyle: "Ember Altar",
    mascot: "Phoenix",
    spritePath: "/companions/flame_phoenix",
  },
  {
    id: "blue_dragon_egg",
    name: "Azure Dragon Hatch 🐉",
    emoji: "🐉",
    category: "Growth",
    tags: ["Growth", "Hatch", "Fantasy"],
    isGrowth: true,
    tagline: "Hatches an oriental sky dragon",
    description: "Iridescent sapphire dragon egg that awakens hour by hour into a mythical dragon.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#0ea5e9",
    deskStyle: "Celestial Scroll",
    mascot: "Dragon",
    spritePath: "/companions/blue_dragon_egg",
  },
  {
    id: "warrior_deity",
    name: "Warrior Deity 🥋",
    emoji: "🥋",
    category: "Growth",
    tags: ["Growth", "Wuxia", "Inkpaint"],
    isGrowth: true,
    tagline: "Inkpaint swordsman ascending realms",
    description: "Master calligraphy martial artist whose ink aura erupts with lightning & flame.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#14b8a6",
    deskStyle: "Calligraphy Table",
    mascot: "Deity",
    spritePath: "/companions/warrior_deity",
  },
  {
    id: "unicorn_hatch",
    name: "Unicorn Prism Hatch 🦄",
    emoji: "🦄",
    category: "Growth",
    tags: ["Growth", "Hatch", "Cute"],
    isGrowth: true,
    tagline: "Pastel rainbow egg evolution",
    description: "Opalescent dream egg that hatches into a radiant horned companion.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#d946ef",
    deskStyle: "Cloud Desk",
    mascot: "Unicorn",
    spritePath: "/companions/unicorn_hatch",
  },
  {
    id: "butterfly_hatch",
    name: "Pink Wing Hatch 🦋",
    emoji: "🦋",
    category: "Growth",
    tags: ["Growth", "Cute"],
    isGrowth: true,
    tagline: "Metamorphosis through study",
    description: "Dreamy pink sprite growing dazzling butterfly wings as study hours stack.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#ec4899",
    deskStyle: "Petal Desk",
    mascot: "Butterfly",
    spritePath: "/companions/butterfly_hatch",
  },
  {
    id: "bird_hatch",
    name: "Golden Sun Hatch 🐣",
    emoji: "🐣",
    category: "Growth",
    tags: ["Growth", "Hatch", "Cute"],
    isGrowth: true,
    tagline: "Small start, giant wings",
    description: "Cracked golden egg growing stronger & fiercer with every focus milestone.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#f59e0b",
    deskStyle: "Sunlit Desk",
    mascot: "Griffin",
    spritePath: "/companions/bird_hatch",
  },
  {
    id: "pebble_growth",
    name: "Buddy Pebble 🪨",
    emoji: "🪨",
    category: "Growth",
    tags: ["Growth", "Cute"],
    isGrowth: true,
    tagline: "What I become depends on you",
    description: "Tiny blushing stone that transforms through hard work into a sparkling gem.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#a855f7",
    deskStyle: "Mineral Desk",
    mascot: "Pebble",
    spritePath: "/companions/pebble_growth",
  },

  // ── Wuxia, Samurai & Legend Icons ─────────────────────────────────
  {
    id: "shadow_ninja",
    name: "Shadow Ninja 🥷",
    emoji: "🥷",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint", "Action"],
    tagline: "Study like a shadow",
    description: "Ink-wash shinobi with katana, shuriken & unstoppable inner fire.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#9333ea",
    deskStyle: "Midnight Tatami",
    mascot: "Ninja",
    spritePath: "/companions/shadow_ninja",
  },
  {
    id: "anubis_judge",
    name: "Exam Judge Anubis ⚖️",
    emoji: "⚖️",
    category: "Fantasy",
    tags: ["Fantasy", "Ink"],
    tagline: "Weighing every solved question",
    description: "Jackal-headed guardian grading mocks with razor focus and golden aura.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#f59e0b",
    deskStyle: "Obsidian Stone",
    mascot: "Anubis",
    spritePath: "/companions/anubis_judge",
  },
  {
    id: "obsidian_reaper",
    name: "Underworld Reaper 💀",
    emoji: "💀",
    category: "Wuxia",
    tags: ["Wuxia", "Fantasy", "Dark"],
    tagline: "Those who learn rule the exam",
    description: "Bamboo-hat ink reaper mastering late-night revision sheets.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#6366f1",
    deskStyle: "Abyss Ledger",
    mascot: "Reaper",
    spritePath: "/companions/obsidian_reaper",
  },
  {
    id: "sun_wukong",
    name: "Sun Wukong Sage 🐒",
    emoji: "🐒",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint"],
    tagline: "Monkey King brushstroke focus",
    description: "Mythic rebel sage wearing the golden headband, mastering ancient scrolls.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#eab308",
    deskStyle: "Cloud Parchment",
    mascot: "Wukong",
    spritePath: "/companions/sun_wukong",
  },
  {
    id: "frosta_mage",
    name: "Frosta Ice Sovereign ❄️",
    emoji: "❄️",
    category: "Fantasy",
    tags: ["Fantasy", "Wuxia"],
    tagline: "Silver heir of the Ice Art",
    description: "Ice-cold composure at the study desk that freezes every distraction.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#38bdf8",
    deskStyle: "Glacier Velvet",
    mascot: "IceSage",
    spritePath: "/companions/frosta_mage",
  },
  {
    id: "frosta_hood",
    name: "Glacier Initiate 🧊",
    emoji: "🧊",
    category: "Fantasy",
    tags: ["Fantasy", "Mage"],
    tagline: "Ascending realm by realm",
    description: "Hooded frost adept turning daily hours into crystal clarity.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#60a5fa",
    deskStyle: "Frost Marble",
    mascot: "Frost",
    spritePath: "/companions/frosta_hood",
  },
  {
    id: "bamboo_blademaster",
    name: "Ronin Blade Master 🗡️",
    emoji: "🗡️",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint"],
    tagline: "Discipline sharper than steel",
    description: "Wandering reed-hat swordsman carving formulas with calligraphy ink.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#64748b",
    deskStyle: "Bamboo Brush",
    mascot: "Ronin",
    spritePath: "/companions/bamboo_blademaster",
  },
  {
    id: "crimson_warrior",
    name: "Crimson Tactician 🔥",
    emoji: "🛡️",
    category: "Wuxia",
    tags: ["Fantasy", "Warrior"],
    tagline: "Read to the end, claim victory",
    description: "Scarlet desert strategist deciphering tough mock papers under heat.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#ef4444",
    deskStyle: "Crimson Sandstone",
    mascot: "Warrior",
    spritePath: "/companions/crimson_warrior",
  },
  {
    id: "desert_strategist",
    name: "Dune Strategist 🏜️",
    emoji: "🏜️",
    category: "Wuxia",
    tags: ["Fantasy", "Warrior"],
    tagline: "Calm even in the storm",
    description: "Stoic desert tactician turning heavy textbooks into effortless mastery.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#d97706",
    deskStyle: "Ancient Map",
    mascot: "Strategist",
    spritePath: "/companions/desert_strategist",
  },
  {
    id: "wuxia_strategist",
    name: "Grand Strategist 📜",
    emoji: "📜",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint"],
    tagline: "Composure creates mastery",
    description: "Scholarly tactician brushing strategy notes with unshakeable focus.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#475569",
    deskStyle: "Rice Paper",
    mascot: "Tactician",
    spritePath: "/companions/wuxia_strategist",
  },
  {
    id: "onmyoji_mystic",
    name: "Onmyoji Exorcist 🔮",
    emoji: "🔮",
    category: "Wuxia",
    tags: ["Wuxia", "Anime"],
    tagline: "Zero tolerance for procrastination",
    description: "Spiky-haired mystic chanting formulas and banishing distractions.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#2563eb",
    deskStyle: "Shrine Scroll",
    mascot: "Exorcist",
    spritePath: "/companions/onmyoji_mystic",
  },
  {
    id: "martial_girl",
    name: "Wuxia Maiden 💮",
    emoji: "💮",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint"],
    tagline: "Training to become #1",
    description: "Spirited ink-art martial apprentice conquering endless practice sets.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#f43f5e",
    deskStyle: "Dojo Mat",
    mascot: "Maiden",
    spritePath: "/companions/martial_girl",
  },
  {
    id: "mystic_shaman",
    name: "Moon Shaman 🌙",
    emoji: "🌙",
    category: "Wuxia",
    tags: ["Wuxia", "Inkpaint"],
    tagline: "10h flow awakens genius",
    description: "Serene shrine oracle writing clean brush strokes until midnight.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#8b5cf6",
    deskStyle: "Moonlight Desk",
    mascot: "Shaman",
    spritePath: "/companions/mystic_shaman",
  },

  // ── Fantasy, Magic & Fairies ──────────────────────────────────────
  {
    id: "arcane_wizard",
    name: "Arcane Witch 🪄",
    emoji: "🪄",
    category: "Fantasy",
    tags: ["Fantasy", "Cute", "Magic"],
    tagline: "Midnight spells & starlight ink",
    description: "Blueberry-eyed witch in an oversized starry hat casting A+ energy.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#8b5cf6",
    deskStyle: "Starry Grimoire",
    mascot: "Witch",
    spritePath: "/companions/arcane_wizard",
  },
  {
    id: "blossom_fairy",
    name: "Blossom Fairy 🌸",
    emoji: "🌸",
    category: "Fantasy",
    tags: ["Fantasy", "Fairy", "Cute"],
    tagline: "Efforts bloom unseen",
    description: "Cherry-petal fairy taking delicate notes among spring blossoms.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#f472b6",
    deskStyle: "Sakura Branch",
    mascot: "Fairy",
    spritePath: "/companions/blossom_fairy",
  },
  {
    id: "lavender_fairy",
    name: "Lavender Fairy 💜",
    emoji: "🧚",
    category: "Fantasy",
    tags: ["Fantasy", "Fairy", "Cute"],
    tagline: "Twilight wing stardust",
    description: "Purple-winged fairy sparkling brighter as late-night sessions grow.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#a855f7",
    deskStyle: "Violet Petal",
    mascot: "Fairy",
    spritePath: "/companions/lavender_fairy",
  },
  {
    id: "forest_fairy",
    name: "Forest Sylph 🌿",
    emoji: "🌿",
    category: "Fantasy",
    tags: ["Fantasy", "Fairy"],
    tagline: "Emerald woodland serenity",
    description: "Mint-haired woodland sprite sketching crystal diagrams in calm focus.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#10b981",
    deskStyle: "Moss Journal",
    mascot: "Sylph",
    spritePath: "/companions/forest_fairy",
  },
  {
    id: "astro_scholar",
    name: "Zero-G Astronaut 🚀",
    emoji: "🚀",
    category: "Fantasy",
    tags: ["Space", "Cool"],
    tagline: "Exploring deep focus orbit",
    description: "Gravity-defying space cadet floating upside down over orbital physics.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#2563eb",
    deskStyle: "Zero-G Console",
    mascot: "Astronaut",
    spritePath: "/companions/astro_scholar",
  },
  {
    id: "black_tiger",
    name: "Black Tiger Scholar 🐯",
    emoji: "🐯",
    category: "Fantasy",
    tags: ["Tiger", "Animal"],
    tagline: "Sharpening claws every hour",
    description: "Fierce dark-striped cub resting paws across stacked revision notes.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#f97316",
    deskStyle: "Striped Tiger",
    mascot: "Tiger",
    spritePath: "/companions/black_tiger",
  },
  {
    id: "guardian_haetae",
    name: "Guardian Lion 🦁",
    emoji: "🦁",
    category: "Fantasy",
    tags: ["Mythic", "Ink"],
    tagline: "Stone protector of streaks",
    description: "Ancient mythical guardian keeping watch over your study hall desk.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#64748b",
    deskStyle: "Temple Stone",
    mascot: "Haetae",
    spritePath: "/companions/guardian_haetae",
  },

  // ── Anime & Cozy Scholars ─────────────────────────────────────────
  {
    id: "anime_girl",
    name: "Cecilia Scholar 🎀",
    emoji: "🎀",
    category: "Anime",
    tags: ["Anime", "Student"],
    tagline: "Only bows her head to books",
    description: "Elegant golden-locked academy topper surrounded by neat stacks.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#ec4899",
    deskStyle: "Library Rose",
    mascot: "Scholar",
    spritePath: "/companions/anime_girl",
  },
  {
    id: "anime_boy",
    name: "Theodore Prodigy 🎓",
    emoji: "🎓",
    category: "Anime",
    tags: ["Anime", "Student"],
    tagline: "Secret all-nighter champion",
    description: "Composed blonde ace flipping through hardcover reference volumes.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#3b82f6",
    deskStyle: "Academy Velvet",
    mascot: "Prodigy",
    spritePath: "/companions/anime_boy",
  },
  {
    id: "boy_with_cat",
    name: "Midnight Duo 🧑‍🎓",
    emoji: "🐱",
    category: "Anime",
    tags: ["Anime", "Cat", "With"],
    tagline: "Study boy & napping kitty",
    description: "Cozy late-night student reading beside an adorable curled-up companion.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#6366f1",
    deskStyle: "Midnight Lamp",
    mascot: "Duo",
    spritePath: "/companions/boy_with_cat",
  },
  {
    id: "girl_with_cat",
    name: "Cozy Loft Duo 👩‍🎓",
    emoji: "🧶",
    category: "Anime",
    tags: ["Anime", "Cat", "With"],
    tagline: "Study girl & whiskered buddy",
    description: "Warm cream sweater student taking neat summary notes with her cat.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#f59e0b",
    deskStyle: "Warm Cardigan",
    mascot: "Duo",
    spritePath: "/companions/girl_with_cat",
  },

  // ── Cute Pets, Retro & Owls ───────────────────────────────────────
  {
    id: "midnight_owl",
    name: "Night Hoot 🦉",
    emoji: "🦉",
    category: "Cute",
    tags: ["Owl", "Cute", "Night"],
    tagline: "One more problem tonight",
    description: "Big-glasses nocturnal owl clutching a pink pencil under desk lamplight.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#8b5cf6",
    deskStyle: "Owlet Nook",
    mascot: "Owl",
    spritePath: "/companions/midnight_owl",
  },
  {
    id: "cyber_bot",
    name: "PixPup 8-Bit 👾",
    emoji: "👾",
    category: "Cute",
    tags: ["Pixel", "Retro", "New"],
    tagline: "Study mode: Biri Bara Bop!",
    description: "Crisp pixel-art poodle wearing a focus headband in retro arcade style.",
    orbCost: 160,
    proOnly: false,
    themeColor: "#fb7185",
    deskStyle: "8-Bit Console",
    mascot: "PixelPup",
    spritePath: "/companions/cyber_bot",
  },
  {
    id: "zen_panda",
    name: "Cookie Snack Bear 🐻",
    emoji: "🐻",
    category: "Cute",
    tags: ["Bear", "Cute"],
    tagline: "Sweet treat + steady grind",
    description: "Soft pastel bear nibbling a chocolate-chip cookie while outlining notes.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#f59e0b",
    deskStyle: "Bakery Desk",
    mascot: "Bear",
    spritePath: "/companions/zen_panda",
  },
  {
    id: "yawnyan_cat",
    name: "Yawnyan Cat 😿",
    emoji: "😺",
    category: "Cute",
    tags: ["Cat", "Relatable"],
    tagline: "Dark circles, bright future",
    description: "Tired-eyed gray kitty pushing through tough chapters anyway.",
    orbCost: 150,
    proOnly: false,
    themeColor: "#64748b",
    deskStyle: "Espresso Desk",
    mascot: "Yawnyan",
    spritePath: "/companions/yawnyan_cat",
  },
  {
    id: "confi_bunny",
    name: "Ruby Eye Bunny 🐇",
    emoji: "🐇",
    category: "Cute",
    tags: ["Bunny", "Cute"],
    tagline: "Believe, jump, achieve",
    description: "Bright-eyed white rabbit radiating quiet confidence across pages.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#f43f5e",
    deskStyle: "Ivory Page",
    mascot: "Rabbit",
    spritePath: "/companions/confi_bunny",
  },

  // ── Neon Glowing Styles ───────────────────────────────────────────
  {
    id: "blue_neon_cat",
    name: "Cyan Neon Meow 💙",
    emoji: "💙",
    category: "Neon",
    tags: ["Neon", "Cat"],
    darkBackdrop: true,
    tagline: "Electric cyan focus lines",
    description: "Sleek minimalist neon cyan feline sketching at midnight speed.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#06b6d4",
    deskStyle: "Cyber Neon",
    mascot: "NeonCat",
    spritePath: "/companions/blue_neon_cat",
  },
  {
    id: "pink_neon_cat",
    name: "Rose Neon Meow 💗",
    emoji: "💗",
    category: "Neon",
    tags: ["Neon", "Cat"],
    darkBackdrop: true,
    tagline: "Synthwave sakura glow",
    description: "Glowing pink wireframe kitty built for focused lo-fi study nights.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#ec4899",
    deskStyle: "Synthwave Neon",
    mascot: "NeonCat",
    spritePath: "/companions/pink_neon_cat",
  },
  {
    id: "moon_cat",
    name: "Luna Mooncat 🌛",
    emoji: "🌛",
    category: "Neon",
    tags: ["Cat", "Moonlight"],
    darkBackdrop: true,
    tagline: "Awakens beneath moonlight",
    description: "Ethereal white kitty illuminated by mystic twilight violet.",
    orbCost: 140,
    proOnly: false,
    themeColor: "#a855f7",
    deskStyle: "Lunar Shrine",
    mascot: "Mooncat",
    spritePath: "/companions/moon_cat",
  },

  // ── VIP Pro Pass Exclusives ───────────────────────────────────────
  {
    id: "ghost_buddy",
    name: "Specter Scholar 👻",
    emoji: "👻",
    category: "Fantasy",
    tags: ["VIP Pro", "Ghost", "Cute"],
    tagline: "VIP floating companion",
    description: "Adorable blush-cheeked spirit scribbling flash notes with spectral flames.",
    orbCost: 160,
    proOnly: true,
    themeColor: "#f43f5e",
    deskStyle: "Ethereal Fog",
    mascot: "Ghost",
    spritePath: "/companions/ghost_buddy",
  },
  {
    id: "little_prince",
    name: "Starlight Prince 🌟",
    emoji: "🌟",
    category: "Anime",
    tags: ["VIP Pro", "Storybook"],
    tagline: "Crafted with dedication",
    description: "Storybook traveler turning patient daily effort into planetary brilliance.",
    orbCost: 160,
    proOnly: true,
    themeColor: "#eab308",
    deskStyle: "Asteroid B-612",
    mascot: "Prince",
    spritePath: "/companions/little_prince",
  },
  {
    id: "boomkin_lantern",
    name: "Blaze Boomkin 🎃",
    emoji: "🎃",
    category: "Cute",
    tags: ["VIP Pro", "Spooky", "Cute"],
    tagline: "Not studying is scarier!",
    description: "Mischievous carved pumpkin burning bright with focus fire all night.",
    orbCost: 160,
    proOnly: true,
    themeColor: "#f97316",
    deskStyle: "Lantern Glow",
    mascot: "Pumpkin",
    spritePath: "/companions/boomkin_lantern",
  },
];

export const DEFAULT_STUDYICON_MODEL: StudyiconModelId = "mochi_cat";

export function getStudyiconModel(id: string | undefined): StudyiconModel {
  return STUDYICON_MODELS.find((m) => m.id === id) ?? STUDYICON_MODELS[0]!;
}
