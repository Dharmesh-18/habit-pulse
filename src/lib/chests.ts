// src/lib/chests.ts
import { PET_SPECIES_CATALOG } from "./pets";

export type ChestTier = "bronze" | "silver" | "gold" | "diamond" | "platinum";

export interface ChestTierMeta {
  tier: ChestTier;
  name: string;
  tagline: string;
  minCoins: number;
  maxCoins: number;
  petDropChance: number; // 0.0 to 1.0
  allowedPetRarities: Array<"Common" | "Rare" | "Epic" | "Mythic">;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  glowColor: string;
}

export const CHEST_TIER_CONFIG: Record<ChestTier, ChestTierMeta> = {
  bronze: {
    tier: "bronze",
    name: "Bronze Chest",
    tagline: "Early momentum reward",
    minCoins: 30,
    maxCoins: 65,
    petDropChance: 0.25,
    allowedPetRarities: ["Common"],
    primaryColor: "#b45309",
    secondaryColor: "#d97706",
    trimColor: "#fcd34d",
    glowColor: "rgba(217, 119, 6, 0.4)",
  },
  silver: {
    tier: "silver",
    name: "Silver Chest",
    tagline: "Solid discipline cache",
    minCoins: 75,
    maxCoins: 140,
    petDropChance: 0.45,
    allowedPetRarities: ["Common", "Rare"],
    primaryColor: "#475569",
    secondaryColor: "#94a3b8",
    trimColor: "#e2e8f0",
    glowColor: "rgba(148, 163, 184, 0.45)",
  },
  gold: {
    tier: "gold",
    name: "Gold Chest",
    tagline: "High-streak treasure",
    minCoins: 160,
    maxCoins: 300,
    petDropChance: 0.65,
    allowedPetRarities: ["Rare", "Epic"],
    primaryColor: "#d97706",
    secondaryColor: "#fbbf24",
    trimColor: "#fef08a",
    glowColor: "rgba(251, 191, 36, 0.5)",
  },
  diamond: {
    tier: "diamond",
    name: "Diamond Chest",
    tagline: "Mastery vault • Guaranteed rare+ companion",
    minCoins: 350,
    maxCoins: 650,
    petDropChance: 1.0,
    allowedPetRarities: ["Rare", "Epic", "Mythic"],
    primaryColor: "#0284c7",
    secondaryColor: "#38bdf8",
    trimColor: "#e0f2fe",
    glowColor: "rgba(56, 189, 248, 0.55)",
  },
  platinum: {
    tier: "platinum",
    name: "Platinum Chest",
    tagline: "Legendary ascension • Guaranteed Epic/Mythic pet",
    minCoins: 750,
    maxCoins: 1500,
    petDropChance: 1.0,
    allowedPetRarities: ["Epic", "Mythic"],
    primaryColor: "#7c3aed",
    secondaryColor: "#c084fc",
    trimColor: "#fae8ff",
    glowColor: "rgba(192, 132, 252, 0.6)",
  },
};

/**
 * Map a habit milestone (1d .. 1000d) to an appropriate Mystery Chest tier.
 */
export function getChestTierForMilestone(milestoneDays: number): ChestTier {
  if (milestoneDays >= 365) return "platinum"; // 365d, 500d, 1000d
  if (milestoneDays >= 100) return "diamond"; // 100d, 200d
  if (milestoneDays >= 21) return "gold"; // 21d, 30d, 50d
  if (milestoneDays >= 7) return "silver"; // 7d, 14d
  return "bronze"; // 1d, 3d
}

/**
 * Map a completed Challenge (duration + mode) to an appropriate Mystery Chest tier.
 */
export function getChestTierForChallenge(
  durationDays: number,
  mode: "solo" | "duo" | "clan",
): ChestTier {
  if (durationDays >= 30 && (mode === "duo" || mode === "clan")) {
    return "platinum";
  }
  if (durationDays >= 30 || (durationDays >= 21 && mode !== "solo")) {
    return "diamond";
  }
  if (durationDays >= 14) {
    return "gold";
  }
  if (mode === "duo" || mode === "clan") {
    return "silver";
  }
  return "bronze";
}

export interface RolledChestCard {
  type: "coins" | "pet";
  rarity: string;
  coins?: number;
  petSpeciesId?: string;
  label: string;
}

/**
 * Roll collectible reward cards when a user opens a chest.
 */
export function rollChestRewards(tier: ChestTier): RolledChestCard[] {
  const cfg = CHEST_TIER_CONFIG[tier];
  const cards: RolledChestCard[] = [];

  // Card 1: Guaranteed Coin Bag (rounded to nearest 5)
  const rawCoins =
    cfg.minCoins + Math.floor(Math.random() * (cfg.maxCoins - cfg.minCoins + 1));
  const coins = Math.max(10, Math.round(rawCoins / 5) * 5);

  const coinRarity =
    tier === "platinum" || tier === "diamond"
      ? "Epic"
      : tier === "gold"
        ? "Rare"
        : "Common";

  cards.push({
    type: "coins",
    rarity: coinRarity,
    coins,
    label: `+${coins} Coins`,
  });

  // Card 2: Companion Pet Drop Roll
  if (Math.random() <= cfg.petDropChance) {
    const eligiblePets = PET_SPECIES_CATALOG.filter((p) =>
      cfg.allowedPetRarities.includes(p.rarity),
    );
    const pool =
      eligiblePets.length > 0 ? eligiblePets : PET_SPECIES_CATALOG;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    cards.push({
      type: "pet",
      rarity: chosen.rarity,
      petSpeciesId: chosen.speciesId,
      label: chosen.name,
    });
  }

  return cards;
}