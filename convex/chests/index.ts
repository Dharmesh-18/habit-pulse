// convex/chests/index.ts
import { mutation, query, type MutationCtx } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { authenticate } from "../common/auth";
import {
  CHEST_TIER_CONFIG,
  rollChestRewards,
  type ChestTier,
} from "../../src/lib/chests";

/**
 * Idempotent internal helper to grant a Mystery Chest from milestones or challenges.
 */
export async function grantMysteryChest(
  ctx: MutationCtx,
  params: {
    userId: Id<"users">;
    tier: ChestTier;
    sourceType: "milestone" | "challenge" | "event";
    sourceRefId: string;
    sourceLabel: string;
  },
) {
  // Prevent duplicate chest grants for the exact same milestone/challenge
  const existing = await ctx.db
    .query("userChests")
    .withIndex("by_user_source", (q) =>
      q.eq("userId", params.userId).eq("sourceRefId", params.sourceRefId),
    )
    .first();

  if (existing) {
    return { granted: false, chestId: existing._id, tier: existing.tier };
  }

  const chestId = await ctx.db.insert("userChests", {
    userId: params.userId,
    tier: params.tier,
    sourceType: params.sourceType,
    sourceRefId: params.sourceRefId,
    sourceLabel: params.sourceLabel,
    status: "unopened",
    grantedAt: Date.now(),
  });

  return { granted: true, chestId, tier: params.tier };
}

export const listMyChests = query({
  args: { sessionToken: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (!args.sessionToken) {
      return { unopened: [], recentOpened: [] };
    }

    const session = await ctx.db
      .query("userSessions")
      .withIndex("by_token", (q) => q.eq("token", args.sessionToken!))
      .first();

    if (!session || session.expiresAt < Date.now()) {
      return { unopened: [], recentOpened: [] };
    }

    const unopened = await ctx.db
      .query("userChests")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", session.userId).eq("status", "unopened"),
      )
      .collect();

    const opened = await ctx.db
      .query("userChests")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", session.userId).eq("status", "opened"),
      )
      .collect();

    return {
      unopened: unopened.sort((a, b) => b.grantedAt - a.grantedAt),
      recentOpened: opened
        .sort((a, b) => (b.openedAt ?? 0) - (a.openedAt ?? 0))
        .slice(0, 6),
    };
  },
});

export const openChest = mutation({
  args: {
    sessionToken: v.string(),
    chestId: v.id("userChests"),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);
    const chest = await ctx.db.get(args.chestId);

    if (!chest || chest.userId !== user.userId) {
      throw new ConvexError("Mystery chest not found.");
    }

    if (chest.status === "opened") {
      throw new ConvexError("This mystery chest has already been opened!");
    }

    const tier = chest.tier as ChestTier;
    const tierMeta = CHEST_TIER_CONFIG[tier];
    const rewards = rollChestRewards(tier);
    const now = Date.now();

    let totalCoinsWon = 0;
    let unlockedPet: {
      petId: Id<"userPets">;
      speciesId: string;
      name: string;
      rarity: string;
    } | null = null;

    for (const card of rewards) {
      if (card.type === "coins" && card.coins) {
        totalCoinsWon += card.coins;
      } else if (card.type === "pet" && card.petSpeciesId) {
        const petId = await ctx.db.insert("userPets", {
          userId: user.userId,
          speciesId: card.petSpeciesId,
          source: "chest",
          acquiredAt: now,
        });
        unlockedPet = {
          petId,
          speciesId: card.petSpeciesId,
          name: card.label,
          rarity: card.rarity,
        };
      }
    }

    // Credit rolled coins to wallet & immutable audit ledger
    if (totalCoinsWon > 0) {
      const wallet = await ctx.db
        .query("userWallets")
        .withIndex("by_user", (q) => q.eq("userId", user.userId))
        .first();

      if (wallet) {
        await ctx.db.patch(wallet._id, {
          coins: wallet.coins + totalCoinsWon,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("userWallets", {
          userId: user.userId,
          coins: totalCoinsWon,
          xp: 0,
          shields: 0,
          boughtItems: [],
          updatedAt: now,
        });
      }

      await ctx.db.insert("coinTransactions", {
        userId: user.userId,
        type: "challenge_reward",
        coinsDelta: totalCoinsWon,
        referenceId: `chest:${chest._id}`,
        description: `Opened ${tierMeta.name} (+${totalCoinsWon} Coins)`,
        createdAt: now,
      });
    }

    await ctx.db.patch(chest._id, {
      status: "opened",
      rewards,
      openedAt: now,
    });

    return {
      chestId: chest._id,
      tier,
      chestName: tierMeta.name,
      sourceLabel: chest.sourceLabel,
      rewards,
      totalCoinsWon,
      unlockedPet,
    };
  },
});