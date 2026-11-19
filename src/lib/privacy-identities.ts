/**
 * Privacy & Stealth Identity Manager
 * Replaces repetitive "Anonymous Learner" with unique, cool codenames
 * and provides identity resolution for private / anonymous learners.
 */

const ADJECTIVES = [
  "Shadow", "Stealth", "Phantom", "Quantum", "Cyber", "Astral", "Midnight", "Cosmic",
  "Silent", "Enigma", "Apex", "Vortex", "Frost", "Hyper", "Solar", "Echo",
  "Obsidian", "Neon", "Zenith", "Glitch", "Nova", "Chrono", "Aura", "Mystic"
];

const NOUNS = [
  "Scholar", "Prodigy", "Voyager", "Mind", "Nomad", "Sage", "Seeker", "Ronin",
  "Alchemist", "Knight", "Falcon", "Specter", "Strategist", "Pioneer", "Spartan",
  "Ace", "Sentinel", "Oracle", "Pilot", "Titan"
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Generates a persistent, unique stealth codename based on userId (or fallback).
 * Examples: "Stealth Sage #341", "Quantum Strategist #379", "Shadow Scholar #429".
 */
export function getStealthCodename(userId?: string | null): string {
  if (!userId) return "Stealth Scholar #007";
  const h = hashString(userId);
  const adj = ADJECTIVES[h % ADJECTIVES.length];
  const noun = NOUNS[(h >> 3) % NOUNS.length];
  const num = (h % 900) + 100;
  return `${adj} ${noun} #${num}`;
}

/**
 * Checks if a given display name is an anonymous placeholder or stealth identity.
 */
export function isAnonymousName(name: string | null | undefined): boolean {
  if (!name || !name.trim()) return true;
  const lower = name.trim().toLowerCase();
  return (
    lower === "anonymous" ||
    lower === "anonymous learner" ||
    lower === "anonymous student" ||
    lower === "student" ||
    lower === "deleted user" ||
    lower.startsWith("anonymous") ||
    lower === "??" ||
    lower === "··" ||
    lower === "?" ||
    lower.includes("stealth") ||
    lower.includes("shadow") ||
    lower.includes("phantom") ||
    lower.includes("incognito")
  );
}

/**
 * Checks if a bubble or avatar label represents an incognito/anonymous user.
 */
export function isIncognitoLabel(label?: string | null): boolean {
  if (!label || !label.trim()) return true;
  const norm = label.trim().toUpperCase();
  if (
    norm === "?" ||
    norm === "??" ||
    norm === "··" ||
    norm === "AL" || // Anonymous Learner
    norm === "AS" || // Anonymous Student
    norm === "AN" || // Anonymous
    norm === "ST"    // Student fallback
  ) {
    return true;
  }
  const lower = label.toLowerCase();
  return (
    lower.includes("anon") ||
    lower.includes("stealth") ||
    lower.includes("shadow") ||
    lower.includes("phantom") ||
    lower.includes("incognito")
  );
}

/**
 * Resolves a learner's public display name. If private or anonymous,
 * returns their unique, cool stealth codename.
 */
export function resolveDisplayName(
  name: string | null | undefined,
  userId?: string | null,
  isPrivate?: boolean
): string {
  if (isPrivate || isAnonymousName(name)) {
    return getStealthCodename(userId);
  }
  return name!.trim();
}
