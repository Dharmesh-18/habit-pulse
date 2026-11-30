// convex/pets/index.ts
import { mutation, query } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import { authenticate } from "../common/auth";
import { PET_SPECIES_CATALOG, getPetSpeciesMeta } from "../../src/lib/pets";

export const listMyPets = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    const pets = await ctx.db
      .query("userPets")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();

    return await Promise.all(
      pets.map(async (pet) => {
        const habit = pet.attachedHabitId
          ? await ctx.db.get(pet.attachedHabitId)
          : null;

        const isAttachedToActiveHabit = Boolean(habit && !habit.isArchived);

        return {
          ...pet,
          attachedHabitId: isAttachedToActiveHabit
            ? pet.attachedHabitId
            : undefined,
          attachedHabitTitle: isAttachedToActiveHabit ? habit?.title : undefined,
          attachedLongestStreak: isAttachedToActiveHabit
            ? (habit?.longestStreak ?? 0)
            : 0,
        };
      }),
    );
  },
});

export const buyPet = mutation({
  args: {
    sessionToken: v.string(),
    speciesId: v.string(),
    nickname: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);
    const species = PET_SPECIES_CATALOG.find(
      (p) => p.speciesId === args.speciesId,
    );

    if (!species || species.chestExclusive || species.price <= 0) {
      throw new ConvexError("This companion pet is not available in the shop.");
    }

    const wallet = await ctx.db
      .query("userWallets")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .first();

    const currentCoins = wallet?.coins ?? 0;
    if (currentCoins < species.price) {
      throw new ConvexError(
        `Not enough coins! You need ${species.price - currentCoins} more coins.`,
      );
    }

    const now = Date.now();
    const updatedCoins = currentCoins - species.price;

    if (wallet) {
      await ctx.db.patch(wallet._id, {
        coins: updatedCoins,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("userWallets", {
        userId: user.userId,
        coins: updatedCoins,
        xp: 0,
        shields: 0,
        boughtItems: [],
        updatedAt: now,
      });
    }

    const cleanNickname = args.nickname?.trim().slice(0, 20) || undefined;
    const petId = await ctx.db.insert("userPets", {
      userId: user.userId,
      speciesId: species.speciesId,
      nickname: cleanNickname,
      source: "shop",
      acquiredAt: now,
    });

    await ctx.db.insert("coinTransactions", {
      userId: user.userId,
      type: "shop_spend",
      coinsDelta: -species.price,
      referenceId: `${species.speciesId}-${now}`,
      description: `Adopted Companion Pet: ${species.name}`,
      createdAt: now,
    });

    return {
      petId,
      speciesId: species.speciesId,
      name: species.name,
      remainingCoins: updatedCoins,
    };
  },
});

export const attachPetToHabit = mutation({
  args: {
    sessionToken: v.string(),
    petId: v.id("userPets"),
    habitId: v.id("habits"),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    const pet = await ctx.db.get(args.petId);
    if (!pet || pet.userId !== user.userId) {
      throw new ConvexError("Companion pet not found.");
    }

    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== user.userId || habit.isArchived) {
      throw new ConvexError("Habit not found or archived.");
    }

    // Enforce 1-to-1: Detach any existing pet currently bonded to this habit
    const existingOnHabit = await ctx.db
      .query("userPets")
      .withIndex("by_habit", (q) => q.eq("attachedHabitId", args.habitId))
      .collect();

    for (const oldPet of existingOnHabit) {
      if (oldPet._id !== pet._id) {
        await ctx.db.patch(oldPet._id, { attachedHabitId: undefined });
      }
    }

    await ctx.db.patch(pet._id, { attachedHabitId: args.habitId });
    const species = getPetSpeciesMeta(pet.speciesId);

    return {
      success: true,
      petName: pet.nickname || species.name,
      habitTitle: habit.title,
    };
  },
});

export const detachPetFromHabit = mutation({
  args: {
    sessionToken: v.string(),
    petId: v.id("userPets"),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);
    const pet = await ctx.db.get(args.petId);
    if (!pet || pet.userId !== user.userId) {
      throw new ConvexError("Companion pet not found.");
    }

    await ctx.db.patch(pet._id, { attachedHabitId: undefined });
    return { success: true };
  },
});