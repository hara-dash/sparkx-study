/** Studicon – Modular vector avatar system for Study Spark. */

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

export type StudiconSize = "desk" | "avatar" | "mini";

export interface StudiconConfig {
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

export const DEFAULT_STUDICON: StudiconConfig = {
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

// ─── Compact Encoding (for realtime presence) ──────────────────────
export function encodeStudicon(c: StudiconConfig): string {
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

export function decodeStudicon(code: string): StudiconConfig {
  const parts = code.split("-").map(Number);
  return {
    face: FACE_OPTIONS[parts[0]] ?? "classic",
    hair: HAIR_OPTIONS[parts[1]] ?? "messy_short",
    hairColor: HAIR_COLOR_OPTIONS[parts[2]] ?? "natural_dark",
    outfit: OUTFIT_OPTIONS[parts[3]] ?? "cozy_hoodie",
    desk: DESK_OPTIONS[parts[4]] ?? "natural_oak",
    lamp: LAMP_OPTIONS[parts[5]] ?? "classic_pixar",
    accessory: ACCESSORY_OPTIONS[parts[6]] ?? "none",
    prop: PROP_OPTIONS[parts[7]] ?? "notebook_pen",
    pet: PET_OPTIONS[parts[8]] ?? "none",
  };
}

// ─── Catalog items with Orb pricing & Pro gates ─────────────────────
export interface CatalogItem {
  id: string;
  label: string;
  emoji: string;
  orbCost: number;
  proOnly: boolean;
  category: "face" | "hair" | "hairColor" | "outfit" | "desk" | "lamp" | "accessory" | "prop" | "pet";
}

export const STUDICON_CATALOG: CatalogItem[] = [
  // Free defaults (cost 0)
  { id: "face_classic", label: "Classic Face", emoji: "😊", orbCost: 0, proOnly: false, category: "face" },
  { id: "face_happy", label: "Happy Face", emoji: "😄", orbCost: 0, proOnly: false, category: "face" },
  { id: "face_glasses", label: "Glasses Face", emoji: "🤓", orbCost: 60, proOnly: false, category: "face" },
  { id: "face_determined", label: "Determined Face", emoji: "😤", orbCost: 80, proOnly: false, category: "face" },
  { id: "face_sleepy", label: "Sleepy Face", emoji: "😴", orbCost: 40, proOnly: false, category: "face" },

  { id: "hair_messy_short", label: "Messy Short", emoji: "💇", orbCost: 0, proOnly: false, category: "hair" },
  { id: "hair_bob", label: "Bob Cut", emoji: "💇‍♀️", orbCost: 50, proOnly: false, category: "hair" },
  { id: "hair_ponytail", label: "Ponytail", emoji: "🎀", orbCost: 60, proOnly: false, category: "hair" },
  { id: "hair_curly", label: "Curly Hair", emoji: "🌀", orbCost: 70, proOnly: false, category: "hair" },
  { id: "hair_beanie", label: "Beanie Cap", emoji: "🧢", orbCost: 90, proOnly: false, category: "hair" },
  { id: "hair_hoodie", label: "Hoodie Up", emoji: "🧥", orbCost: 100, proOnly: false, category: "hair" },

  { id: "hc_natural_dark", label: "Natural Dark", emoji: "⬛", orbCost: 0, proOnly: false, category: "hairColor" },
  { id: "hc_chestnut", label: "Chestnut", emoji: "🟫", orbCost: 40, proOnly: false, category: "hairColor" },
  { id: "hc_blonde", label: "Blonde", emoji: "🟡", orbCost: 50, proOnly: false, category: "hairColor" },
  { id: "hc_pastel_blue", label: "Pastel Blue", emoji: "🔵", orbCost: 120, proOnly: false, category: "hairColor" },
  { id: "hc_cherry", label: "Cherry Red", emoji: "🔴", orbCost: 150, proOnly: false, category: "hairColor" },

  { id: "outfit_cozy_hoodie", label: "Cozy Hoodie", emoji: "🧥", orbCost: 0, proOnly: false, category: "outfit" },
  { id: "outfit_school_blazer", label: "School Blazer", emoji: "🎒", orbCost: 100, proOnly: false, category: "outfit" },
  { id: "outfit_lab_coat", label: "Scientist Lab Coat", emoji: "🥼", orbCost: 150, proOnly: false, category: "outfit" },
  { id: "outfit_striped_tee", label: "Striped Tee", emoji: "👕", orbCost: 80, proOnly: false, category: "outfit" },
  { id: "outfit_pro_golden_robe", label: "Golden Scholar Robe", emoji: "👑", orbCost: 400, proOnly: true, category: "outfit" },

  { id: "desk_natural_oak", label: "Natural Oak", emoji: "🪵", orbCost: 0, proOnly: false, category: "desk" },
  { id: "desk_minimal_white", label: "Minimal White", emoji: "⬜", orbCost: 100, proOnly: false, category: "desk" },
  { id: "desk_dark_walnut", label: "Dark Walnut", emoji: "🟤", orbCost: 150, proOnly: false, category: "desk" },
  { id: "desk_neon_cyber", label: "Neon Cyber", emoji: "💜", orbCost: 300, proOnly: false, category: "desk" },
  { id: "desk_pro_marble", label: "Marble Scholar", emoji: "🏛️", orbCost: 350, proOnly: true, category: "desk" },

  { id: "acc_headphones", label: "Headphones", emoji: "🎧", orbCost: 80, proOnly: false, category: "accessory" },
  { id: "acc_cat_ears", label: "Cat Ears", emoji: "🐱", orbCost: 120, proOnly: false, category: "accessory" },
  { id: "acc_reading_glasses", label: "Reading Glasses", emoji: "👓", orbCost: 60, proOnly: false, category: "accessory" },
  { id: "acc_samurai_band", label: "Samurai Headband", emoji: "⚔️", orbCost: 150, proOnly: false, category: "accessory" },

  { id: "prop_laptop", label: "Laptop", emoji: "💻", orbCost: 0, proOnly: false, category: "prop" },
  { id: "prop_open_book", label: "Open Textbook", emoji: "📖", orbCost: 0, proOnly: false, category: "prop" },
  { id: "prop_steaming_mug", label: "Steaming Mug", emoji: "☕", orbCost: 80, proOnly: false, category: "prop" },
  { id: "prop_notebook_pen", label: "Notebook & Pen", emoji: "📝", orbCost: 0, proOnly: false, category: "prop" },

  { id: "pet_calico_cat", label: "Calico Study Cat", emoji: "🐈", orbCost: 350, proOnly: false, category: "pet" },
  { id: "pet_shiba_dog", label: "Shiba Focus Dog", emoji: "🐕", orbCost: 350, proOnly: false, category: "pet" },
  { id: "pet_baby_owl", label: "Baby Owl", emoji: "🦉", orbCost: 300, proOnly: false, category: "pet" },
];
