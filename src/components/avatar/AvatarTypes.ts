/**
 * Spark Avatar – Unique modular vector avatar engine for Study Spark.
 * Zero external downloads, pure SVG rendering, fully customizable via Spark Orbs & Pro.
 */

// ─── Configurable Trait Catalogs ─────────────────────────────────────
export const FACE_OPTIONS = ["classic", "glasses", "determined", "sleepy", "happy"] as const;
export const HAIR_OPTIONS = ["messy_short", "bob", "ponytail", "curly", "beanie", "hoodie"] as const;
export const HAIR_COLOR_OPTIONS = ["natural_dark", "chestnut", "blonde", "pastel_blue", "cherry"] as const;
export const OUTFIT_OPTIONS = ["cozy_hoodie", "school_blazer", "lab_coat", "striped_tee", "pro_golden_robe"] as const;
export const DESK_OPTIONS = ["natural_oak", "minimal_white", "dark_walnut", "neon_cyber", "pro_marble"] as const;
export const LAMP_OPTIONS = ["classic_pixar", "neon_bar", "bankers_green", "off"] as const;
export const ACCESSORY_OPTIONS = ["none", "headphones", "cat_ears", "reading_glasses", "samurai_band"] as const;
export const PROP_OPTIONS = ["laptop", "open_book", "steaming_mug", "notebook_pen"] as const;
export const PET_OPTIONS = ["none", "calico_cat", "shiba_dog", "baby_owl"] as const;
export const POSE_OPTIONS = ["studying", "break", "sleeping"] as const;

export type Face = (typeof FACE_OPTIONS)[number];
export type Hair = (typeof HAIR_OPTIONS)[number];
export type HairColor = (typeof HAIR_COLOR_OPTIONS)[number];
export type Outfit = (typeof OUTFIT_OPTIONS)[number];
export type Desk = (typeof DESK_OPTIONS)[number];
export type Lamp = (typeof LAMP_OPTIONS)[number];
export type Accessory = (typeof ACCESSORY_OPTIONS)[number];
export type Prop = (typeof PROP_OPTIONS)[number];
export type Pet = (typeof PET_OPTIONS)[number];
export type Pose = (typeof POSE_OPTIONS)[number];

export type AvatarSize = "desk" | "avatar" | "mini";

export interface AvatarConfig {
  face: Face;
  hair: Hair;
  hairColor: HairColor;
  outfit: Outfit;
  desk: Desk;
  lamp: Lamp;
  accessory: Accessory;
  prop: Prop;
  pet: Pet;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  face: "classic",
  hair: "messy_short",
  hairColor: "natural_dark",
  outfit: "cozy_hoodie",
  desk: "natural_oak",
  lamp: "classic_pixar",
  accessory: "none",
  prop: "notebook_pen",
  pet: "none",
};

// ─── Compact Encoding (for realtime presence transmission) ───────────
export function encodeAvatar(c: AvatarConfig): string {
  return [
    FACE_OPTIONS.indexOf(c.face),
    HAIR_OPTIONS.indexOf(c.hair),
    HAIR_COLOR_OPTIONS.indexOf(c.hairColor),
    OUTFIT_OPTIONS.indexOf(c.outfit),
    DESK_OPTIONS.indexOf(c.desk),
    LAMP_OPTIONS.indexOf(c.lamp),
    ACCESSORY_OPTIONS.indexOf(c.accessory),
    PROP_OPTIONS.indexOf(c.prop),
    PET_OPTIONS.indexOf(c.pet),
  ].join("-");
}

export function decodeAvatar(code: string | undefined): AvatarConfig {
  if (!code || typeof code !== "string") return { ...DEFAULT_AVATAR };
  const parts = code.split("-").map(Number);
  return {
    face: FACE_OPTIONS[parts[0] ?? 0] ?? "classic",
    hair: HAIR_OPTIONS[parts[1] ?? 0] ?? "messy_short",
    hairColor: HAIR_COLOR_OPTIONS[parts[2] ?? 0] ?? "natural_dark",
    outfit: OUTFIT_OPTIONS[parts[3] ?? 0] ?? "cozy_hoodie",
    desk: DESK_OPTIONS[parts[4] ?? 0] ?? "natural_oak",
    lamp: LAMP_OPTIONS[parts[5] ?? 0] ?? "classic_pixar",
    accessory: ACCESSORY_OPTIONS[parts[6] ?? 0] ?? "none",
    prop: PROP_OPTIONS[parts[7] ?? 0] ?? "notebook_pen",
    pet: PET_OPTIONS[parts[8] ?? 0] ?? "none",
  };
}

// ─── Catalog items with Orb pricing & Pro gates ─────────────────────
export interface AvatarCatalogItem {
  id: string;
  label: string;
  emoji: string;
  orbCost: number;
  proOnly: boolean;
  category: "face" | "hair" | "hairColor" | "outfit" | "desk" | "lamp" | "accessory" | "prop" | "pet";
}

export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  // Faces
  { id: "face_classic", label: "Classic Focus", emoji: "😊", orbCost: 0, proOnly: false, category: "face" },
  { id: "face_happy", label: "Joyful Study", emoji: "😄", orbCost: 0, proOnly: false, category: "face" },
  { id: "face_glasses", label: "Scholar Glasses", emoji: "🤓", orbCost: 60, proOnly: false, category: "face" },
  { id: "face_determined", label: "Rank 1 Drive", emoji: "😤", orbCost: 80, proOnly: false, category: "face" },
  { id: "face_sleepy", label: "Night Owl", emoji: "😴", orbCost: 40, proOnly: false, category: "face" },

  // Hairstyles
  { id: "hair_messy_short", label: "Messy Crop", emoji: "💇", orbCost: 0, proOnly: false, category: "hair" },
  { id: "hair_bob", label: "Chic Bob", emoji: "💇‍♀️", orbCost: 50, proOnly: false, category: "hair" },
  { id: "hair_ponytail", label: "High Ponytail", emoji: "🎀", orbCost: 60, proOnly: false, category: "hair" },
  { id: "hair_curly", label: "Curly Waves", emoji: "🌀", orbCost: 70, proOnly: false, category: "hair" },
  { id: "hair_beanie", label: "Street Beanie", emoji: "🧢", orbCost: 90, proOnly: false, category: "hair" },
  { id: "hair_hoodie", label: "Stealth Hood", emoji: "🧥", orbCost: 100, proOnly: false, category: "hair" },

  // Hair Colors
  { id: "hc_natural_dark", label: "Obsidian Dark", emoji: "⬛", orbCost: 0, proOnly: false, category: "hairColor" },
  { id: "hc_chestnut", label: "Chestnut Brown", emoji: "🟫", orbCost: 40, proOnly: false, category: "hairColor" },
  { id: "hc_blonde", label: "Warm Honey", emoji: "🟡", orbCost: 50, proOnly: false, category: "hairColor" },
  { id: "hc_pastel_blue", label: "Pastel Cyan", emoji: "🔵", orbCost: 120, proOnly: false, category: "hairColor" },
  { id: "hc_cherry", label: "Cherry Blossom", emoji: "🔴", orbCost: 150, proOnly: false, category: "hairColor" },

  // Outfits
  { id: "outfit_cozy_hoodie", label: "Warm Hoodie", emoji: "🧥", orbCost: 0, proOnly: false, category: "outfit" },
  { id: "outfit_school_blazer", label: "Elite Blazer", emoji: "🎒", orbCost: 100, proOnly: false, category: "outfit" },
  { id: "outfit_lab_coat", label: "Scientist Coat", emoji: "🥼", orbCost: 150, proOnly: false, category: "outfit" },
  { id: "outfit_striped_tee", label: "Lo-Fi Tee", emoji: "👕", orbCost: 80, proOnly: false, category: "outfit" },
  { id: "outfit_pro_golden_robe", label: "Imperial Scholar Robe", emoji: "👑", orbCost: 400, proOnly: true, category: "outfit" },

  // Desks
  { id: "desk_natural_oak", label: "Natural Oak", emoji: "🪵", orbCost: 0, proOnly: false, category: "desk" },
  { id: "desk_minimal_white", label: "Minimalist White", emoji: "⬜", orbCost: 100, proOnly: false, category: "desk" },
  { id: "desk_dark_walnut", label: "Rich Walnut", emoji: "🟤", orbCost: 150, proOnly: false, category: "desk" },
  { id: "desk_neon_cyber", label: "Cyberpunk Neon", emoji: "💜", orbCost: 300, proOnly: false, category: "desk" },
  { id: "desk_pro_marble", label: "Carrara Marble", emoji: "🏛️", orbCost: 350, proOnly: true, category: "desk" },

  // Lamps
  { id: "lamp_classic_pixar", label: "Architect Lamp", emoji: "💡", orbCost: 0, proOnly: false, category: "lamp" },
  { id: "lamp_neon_bar", label: "Neon Lightbar", emoji: "🟣", orbCost: 120, proOnly: false, category: "lamp" },
  { id: "lamp_bankers_green", label: "Banker's Emerald", emoji: "🟢", orbCost: 150, proOnly: false, category: "lamp" },
  { id: "lamp_off", label: "Daylight Only", emoji: "☀️", orbCost: 0, proOnly: false, category: "lamp" },

  // Accessories
  { id: "acc_none", label: "None", emoji: "🚫", orbCost: 0, proOnly: false, category: "accessory" },
  { id: "acc_headphones", label: "Studio Headphones", emoji: "🎧", orbCost: 80, proOnly: false, category: "accessory" },
  { id: "acc_cat_ears", label: "Neko Headset", emoji: "🐱", orbCost: 120, proOnly: false, category: "accessory" },
  { id: "acc_reading_glasses", label: "Wireframe Glasses", emoji: "👓", orbCost: 60, proOnly: false, category: "accessory" },
  { id: "acc_samurai_band", label: "Tenacity Headband", emoji: "⚔️", orbCost: 150, proOnly: false, category: "accessory" },

  // Study Props
  { id: "prop_notebook_pen", label: "Notes & Pen", emoji: "📝", orbCost: 0, proOnly: false, category: "prop" },
  { id: "prop_laptop", label: "MacBook Pro", emoji: "💻", orbCost: 80, proOnly: false, category: "prop" },
  { id: "prop_open_book", label: "Heavy PYQ Book", emoji: "📖", orbCost: 60, proOnly: false, category: "prop" },
  { id: "prop_steaming_mug", label: "Warm Matcha", emoji: "☕", orbCost: 80, proOnly: false, category: "prop" },

  // Companions
  { id: "pet_none", label: "Solo Study", emoji: "🚫", orbCost: 0, proOnly: false, category: "pet" },
  { id: "pet_calico_cat", label: "Sleeping Mochi 🐱", emoji: "🐈", orbCost: 350, proOnly: false, category: "pet" },
  { id: "pet_shiba_dog", label: "Loyal Hachi 🐕", emoji: "🐕", orbCost: 350, proOnly: false, category: "pet" },
  { id: "pet_baby_owl", label: "Wisdom Owl 🦉", emoji: "🦉", orbCost: 300, proOnly: false, category: "pet" },
];
