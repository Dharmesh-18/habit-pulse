// src/lib/pets.ts

export type PetMood = "happy" | "neutral" | "sad";

export interface PetSpeciesMeta {
  speciesId: string;
  name: string;
  element: "Fire" | "Solar" | "Spirit" | "Aqua" | "Storm";
  rarity: "Common" | "Rare" | "Epic" | "Mythic";
  price: number; // Shop price in coins (0 if chest-exclusive)
  chestExclusive?: boolean;
  tagline: string;
  signatureSkillName: string; // Unlocked at Stage 7 (50d)
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  sortOrder: number;
}

export interface EvolutionStageMeta {
  level: number; // 0 to 12
  milestoneDays: number; // 0, 1, 3, 7, 14, 21, 30, 50, 100, 200, 365, 500, 1000
  rankTitle: string;
  unlockedTrait: string;
  bodyMorph: 1 | 2 | 3 | 4; // 1: Hatchling, 2: Juvenile, 3: Prime, 4: Apex
}

export const PET_EVOLUTION_STAGES: EvolutionStageMeta[] = [
  {
    level: 0,
    milestoneDays: 0,
    rankTitle: "Tiny Hatchling",
    unlockedTrait: "Freshly Bonded Companion",
    bodyMorph: 1,
  },
  {
    level: 1,
    milestoneDays: 1,
    rankTitle: "Spark Awakened",
    unlockedTrait: "Inner Elemental Core Glow",
    bodyMorph: 1,
  },
  {
    level: 2,
    milestoneDays: 3,
    rankTitle: "Quickened",
    unlockedTrait: "Energy Cheek Sparks",
    bodyMorph: 1,
  },
  {
    level: 3,
    milestoneDays: 7,
    rankTitle: "Week Warrior",
    unlockedTrait: "Juvenile Growth + Forehead Crest",
    bodyMorph: 2,
  },
  {
    level: 4,
    milestoneDays: 14,
    rankTitle: "Fortnight Force",
    unlockedTrait: "Blazing Elemental Tail / Mane",
    bodyMorph: 2,
  },
  {
    level: 5,
    milestoneDays: 21,
    rankTitle: "Habit Formed",
    unlockedTrait: "Ancient Rune Collar",
    bodyMorph: 2,
  },
  {
    level: 6,
    milestoneDays: 30,
    rankTitle: "Monthly Master",
    unlockedTrait: "Prime Growth + Spirit Wings",
    bodyMorph: 3,
  },
  {
    level: 7,
    milestoneDays: 50,
    rankTitle: "Half-Century",
    unlockedTrait: "Signature Elemental Breath / Roar",
    bodyMorph: 3,
  },
  {
    level: 8,
    milestoneDays: 100,
    rankTitle: "Centurion",
    unlockedTrait: "Rotating Ground Magic Circle",
    bodyMorph: 3,
  },
  {
    level: 9,
    milestoneDays: 200,
    rankTitle: "Unstoppable",
    unlockedTrait: "Expanded Ascendant Wings",
    bodyMorph: 3,
  },
  {
    level: 10,
    milestoneDays: 365,
    rankTitle: "Year Legend",
    unlockedTrait: "Apex Form + Celestial Crown",
    bodyMorph: 4,
  },
  {
    level: 11,
    milestoneDays: 500,
    rankTitle: "Titan",
    unlockedTrait: "Orbiting Elemental Relics",
    bodyMorph: 4,
  },
  {
    level: 12,
    milestoneDays: 1000,
    rankTitle: "Immortal",
    unlockedTrait: "Prismatic Immortal Ascension",
    bodyMorph: 4,
  },
];

export const PET_SPECIES_CATALOG: PetSpeciesMeta[] = [
  {
    speciesId: "aqua-turtle",
    name: "Tide Shell",
    element: "Aqua",
    rarity: "Common",
    price: 150,
    tagline: "Steady & unbreakable—thrives on daily consistency.",
    signatureSkillName: "Hydro Pulse Wave",
    primaryColor: "#0ea5e9",
    secondaryColor: "#38bdf8",
    accentColor: "#bae6fd",
    glowColor: "rgba(14, 165, 233, 0.45)",
    sortOrder: 1,
  },
  {
    speciesId: "aura-fox",
    name: "Kitsune Spark",
    element: "Spirit",
    rarity: "Common",
    price: 250,
    tagline: "Agile spirit fox whose tails ignite with every milestone.",
    signatureSkillName: "Orbiting Spirit Orbs",
    primaryColor: "#8b5cf6",
    secondaryColor: "#c084fc",
    accentColor: "#f3e8ff",
    glowColor: "rgba(139, 92, 246, 0.45)",
    sortOrder: 2,
  },
  {
    speciesId: "volt-owl",
    name: "Storm Feather",
    element: "Storm",
    rarity: "Rare",
    price: 450,
    tagline: "Sharp-eyed nocturnal guardian of deep focus habits.",
    signatureSkillName: "Arcane Lightning Ring",
    primaryColor: "#6366f1",
    secondaryColor: "#818cf8",
    accentColor: "#fde047",
    glowColor: "rgba(99, 102, 241, 0.45)",
    sortOrder: 3,
  },
  {
    speciesId: "solis-lion",
    name: "Solis Cub",
    element: "Solar",
    rarity: "Epic",
    price: 750,
    tagline: "Breathes a golden solar roar as your streak grows.",
    signatureSkillName: "Golden Solar Roar",
    primaryColor: "#f59e0b",
    secondaryColor: "#fbbf24",
    accentColor: "#fef3c7",
    glowColor: "rgba(245, 158, 11, 0.5)",
    sortOrder: 4,
  },
  {
    speciesId: "ignis-dragon",
    name: "Ignis Drake",
    element: "Fire",
    rarity: "Mythic",
    price: 1200,
    tagline: "Forged in discipline—evolves into an Apex Fire Dragon.",
    signatureSkillName: "Inferno Dragon Breath",
    primaryColor: "#ef4444",
    secondaryColor: "#f97316",
    accentColor: "#fde047",
    glowColor: "rgba(239, 68, 68, 0.55)",
    sortOrder: 5,
  },
];

export function getPetSpeciesMeta(speciesId: string): PetSpeciesMeta {
  return (
    PET_SPECIES_CATALOG.find((p) => p.speciesId === speciesId) ??
    PET_SPECIES_CATALOG[0]
  );
}

/**
 * Compute permanent evolution stage (0..12) from a habit's all-time longestStreak.
 */
export function getPetEvolutionStage(longestStreak: number): {
  current: EvolutionStageMeta;
  next: EvolutionStageMeta | null;
} {
  let current = PET_EVOLUTION_STAGES[0];
  let next: EvolutionStageMeta | null = null;

  for (let i = 0; i < PET_EVOLUTION_STAGES.length; i++) {
    if (longestStreak >= PET_EVOLUTION_STAGES[i].milestoneDays) {
      current = PET_EVOLUTION_STAGES[i];
      next = PET_EVOLUTION_STAGES[i + 1] ?? null;
    } else {
      break;
    }
  }

  return { current, next };
}

/**
 * Compute live emotional mood from today's & yesterday's check-in logs.
 */
export function computePetMood(
  logs: Record<string, boolean>,
  todayDate: string,
  yesterdayDate: string,
): PetMood {
  if (logs[todayDate] === true) return "happy";
  if (logs[yesterdayDate] === true) return "neutral";
  // Only sad if user had at least one check-in previously (not a brand-new day-0 habit)
  const hasAnyHistory = Object.values(logs).some(Boolean);
  return hasAnyHistory ? "sad" : "neutral";
}