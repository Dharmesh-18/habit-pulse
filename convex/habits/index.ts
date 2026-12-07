// convex/habits/index.ts
import { internalMutation, mutation, query } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import { authenticate } from "../common/auth";
import { assertRateLimit } from "../common/rateLimiter";
import { internal } from "../_generated/api";
import {
  calculateStreakStats,
  unlockEligibleMilestones,
} from "../achievements/helpers";

import { grantMysteryChest } from "../chests/index";
import { getChestTierForMilestone } from "../../src/lib/chests";

import {
  HABIT_COMPLETION_COINS,
  HABIT_COMPLETION_XP,
  computeMilestoneBonusCoins,
  creditWalletActivity,
} from "../shop/helpers";

import {
  CLEANUP_BATCH_LIMIT,
  cancelHabitReminderJob,
  isHabitInactive,
  purgeHabitCascade,
} from "./cleanup";

// 1. QUERY: Get Habits with Last 30 Days Heatmap Logs
export const listWithLogs = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    const habits = await ctx.db
      .query("habits")
      .withIndex("by_user", (q) =>
        q.eq("userId", user.userId).eq("isArchived", false),
      )
      .collect();

    // Fetch last 30 days logs
    const habitIds = new Set(habits.map((h) => h._id));
    const allUserLogs = await ctx.db
      .query("habitLogs")
      .withIndex("by_user_date", (q) => q.eq("userId", user.userId))
      .collect();

    // Group logs by habitId
    const logsByHabit = new Map<string, Record<string, boolean>>();
    const frozenByHabit = new Map<string, Record<string, boolean>>();

    for (const log of allUserLogs) {
      if (habitIds.has(log.habitId)) {
        const idStr = log.habitId;
        if (!logsByHabit.has(idStr)) {
          logsByHabit.set(idStr, {});
        }
        logsByHabit.get(idStr)![log.date] = log.completed;

        if (log.completed && log.isFrozen) {
          if (!frozenByHabit.has(idStr)) {
            frozenByHabit.set(idStr, {});
          }
          frozenByHabit.get(idStr)![log.date] = true;
        }
      }
    }

    const userPets = await ctx.db
      .query("userPets")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();

    const petByHabitId = new Map<string, (typeof userPets)[number]>();
    for (const pet of userPets) {
      if (pet.attachedHabitId) {
        petByHabitId.set(pet.attachedHabitId, pet);
      }
    }

    return habits.map((habit) => {
      const bondedPet = petByHabitId.get(habit._id);
      return {
        ...habit,
        logs: logsByHabit.get(habit._id) ?? {},
        frozenDates: frozenByHabit.get(habit._id) ?? {},
        attachedPet: bondedPet
          ? {
              _id: bondedPet._id,
              speciesId: bondedPet.speciesId,
              nickname: bondedPet.nickname,
            }
          : null,
      };
    });
  },
});

// 2. MUTATION: Create Habit with Deduplication
export const create = mutation({
  args: {
    sessionToken: v.string(),
    title: v.string(),
    category: v.string(),
    reminderTime: v.optional(v.string()),
    timezoneOffset: v.optional(v.number()),
    customImageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    // Rate limiting: max 15 creates per minute
    await assertRateLimit(ctx, {
      key: `createHabit:${user.userId}`,
      maxRequests: 15,
      windowMs: 60 * 1000,
    });

    const normalizedTitle = args.title.trim().toLowerCase();

    // Length validation
    if (normalizedTitle.length < 3) {
      throw new Error("Habit name must be at least 3 characters long.");
    }
    if (normalizedTitle.length > 30) {
      throw new Error("Habit name cannot exceed 30 characters.");
    }

    // DEDUPLICATION CHECK
    const existingActive = await ctx.db
      .query("habits")
      .withIndex("by_user_title", (q) =>
        q.eq("userId", user.userId).eq("normalizedTitle", normalizedTitle),
      )
      .filter((q) => q.eq(q.field("isArchived"), false))
      .first();

    if (existingActive) {
      throw new ConvexError(
        `Duplicate habit: "${args.title}" is already an active habit.`,
      );
    }

    const now = Date.now();
    const habitId = await ctx.db.insert("habits", {
      userId: user.userId,
      title: args.title.trim(),
      normalizedTitle,
      category: args.category,
      reminderTime: args.reminderTime,
      customImageStorageId: args.customImageStorageId,
      version: 1,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });

    const userDoc = await ctx.db.get(user.userId);

    // 1. Immediate Confirmation Email (Non-blocking background execution)
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.actions.sendHabitCreatedNotification,
      {
        userId: user.userId,
        email: user.email,
        userName: userDoc?.name,
        habitTitle: args.title.trim(),
        category: args.category,
        reminderTime: args.reminderTime,
      },
    );

    // 2. Scheduled Daily Reminder Email & Web Push (save jobId for instant cancel)
    if (args.reminderTime) {
      const { scheduledTimestamp, targetDateKey } = computeNextReminderSchedule(
        args.reminderTime,
        args.timezoneOffset ?? -330,
      );

      const jobId = await ctx.scheduler.runAt(
        scheduledTimestamp,
        internal.jobs.reminders.sendHabitReminder,
        {
          habitId,
          userEmail: user.email,
          todayDate: targetDateKey,
          scheduledTimestamp,
          expectedReminderTime: args.reminderTime,
        },
      );

      await ctx.db.patch(habitId, { reminderJobId: jobId });
    }

    return habitId;
  },
});

// 3. MUTATION: Update with Conflict Check (Optimistic Concurrency Control)
export const updateWithVersionCheck = mutation({
  args: {
    sessionToken: v.string(),
    habitId: v.id("habits"),
    title: v.string(),
    category: v.string(),
    reminderTime: v.optional(v.string()),
    timezoneOffset: v.optional(v.number()),
    expectedVersion: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== user.userId) {
      throw new ConvexError("Habit not found or unauthorized");
    }

    // CONFLICT OCC CHECK
    if (habit.version !== args.expectedVersion) {
      throw new ConvexError(
        `CONFLICT: This habit was updated in another window. Current: v${habit.version}, yours: v${args.expectedVersion}. Please reload.`,
      );
    }

    const normalizedTitle = args.title.trim().toLowerCase();

    // Dedup check on rename
    if (normalizedTitle !== habit.normalizedTitle) {
      const duplicate = await ctx.db
        .query("habits")
        .withIndex("by_user_title", (q) =>
          q.eq("userId", user.userId).eq("normalizedTitle", normalizedTitle),
        )
        .filter((q) => q.eq(q.field("isArchived"), false))
        .first();

      if (duplicate && duplicate._id !== habit._id) {
        throw new ConvexError(`Habit name "${args.title}" already taken.`);
      }
    }

    const normalizedReminderTime = args.reminderTime?.trim() || undefined;
    const isReminderChanged = normalizedReminderTime !== habit.reminderTime;

    // Bump version atomically
    const nextVersion = habit.version + 1;
    await ctx.db.patch(habit._id, {
      title: args.title.trim(),
      normalizedTitle,
      category: args.category,
      reminderTime: normalizedReminderTime,
      version: nextVersion,
      updatedAt: Date.now(),
    });

    // Cancel previous scheduled reminder job & reschedule if new reminderTime is set
    if (isReminderChanged) {
      await cancelHabitReminderJob(ctx, habit.reminderJobId);

      if (normalizedReminderTime) {
        const { scheduledTimestamp, targetDateKey } =
          computeNextReminderSchedule(
            normalizedReminderTime,
            args.timezoneOffset ?? -330,
          );

        const jobId = await ctx.scheduler.runAt(
          scheduledTimestamp,
          internal.jobs.reminders.sendHabitReminder,
          {
            habitId: habit._id,
            userEmail: user.email,
            todayDate: targetDateKey,
            scheduledTimestamp,
            expectedReminderTime: normalizedReminderTime,
          },
        );

        await ctx.db.patch(habit._id, { reminderJobId: jobId });
      } else {
        await ctx.db.patch(habit._id, { reminderJobId: undefined });
      }
    }

    return { success: true, newVersion: nextVersion };
  },
});

// 4. MUTATION: Mark Habit Completed for Date (One-Way Immutable Lock + Streak/Milestone Check)
export const toggleToday = mutation({
  args: {
    sessionToken: v.string(),
    habitId: v.id("habits"),
    date: v.string(), // "YYYY-MM-DD"
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    await assertRateLimit(ctx, {
      key: `toggle_habit:${user.userId}`,
      maxRequests: 30,
      windowMs: 60 * 1000,
    });

    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== user.userId || habit.isArchived) {
      throw new ConvexError("Unauthorized");
    }

    const existingLog = await ctx.db
      .query("habitLogs")
      .withIndex("by_habit_date", (q) =>
        q.eq("habitId", args.habitId).eq("date", args.date),
      )
      .first();

    // One-way lock: if already completed, prevent unchecking
    if (existingLog?.completed) {
      return {
        completed: true,
        alreadyCompleted: true,
        currentStreak: 0,
        longestStreak: habit.longestStreak ?? 0,
        newlyUnlockedMilestones: [] as number[],
        firstTimeUserMilestones: [] as number[],
        evolvedPet: null,
      };
    }

    if (existingLog) {
      await ctx.db.patch(existingLog._id, {
        completed: true,
        timestamp: Date.now(),
      });
    } else {
      await ctx.db.insert("habitLogs", {
        habitId: args.habitId,
        userId: user.userId,
        date: args.date,
        completed: true,
        timestamp: Date.now(),
      });
    }

    // Recompute streak stats for this habit
    const habitLogs = await ctx.db
      .query("habitLogs")
      .withIndex("by_habit_date", (q) => q.eq("habitId", args.habitId))
      .collect();

    const completedEntries = habitLogs
      .filter((l) => l.completed)
      .map((l) => ({ date: l.date, isFrozen: l.isFrozen }));

    const { currentStreak, longestStreak } = calculateStreakStats(
      completedEntries,
      args.date,
    );

    const nextLongest = Math.max(habit.longestStreak ?? 0, longestStreak);
    if (nextLongest !== (habit.longestStreak ?? 0)) {
      await ctx.db.patch(habit._id, { longestStreak: nextLongest });
    }

    // Check milestones already unlocked across ANY habit for this user
    const existingUserAchievements = await ctx.db
      .query("habitAchievements")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();

    const previouslyReachedMilestones = new Set<number>(
      existingUserAchievements.map((a) => a.milestone),
    );

    // Unlock per-habit milestones
    const newlyUnlockedMilestones = await unlockEligibleMilestones(ctx, {
      userId: user.userId,
      habitId: habit._id,
      streakToCheck: currentStreak,
    });

    let grantedChestTier: string | null = null;
    if (newlyUnlockedMilestones.length > 0) {
      const highestM =
        newlyUnlockedMilestones[newlyUnlockedMilestones.length - 1];
      const tier = getChestTierForMilestone(highestM);
      const chestRes = await grantMysteryChest(ctx, {
        userId: user.userId,
        tier,
        sourceType: "milestone",
        sourceRefId: `milestone:${habit._id}:${highestM}`,
        sourceLabel: `${highestM}-Day Streak: ${habit.title}`,
      });
      if (chestRes.granted) {
        grantedChestTier = chestRes.tier;
      }
    }

    // Filter only brand-new global milestones (for account-wide theme unlocks)
    const firstTimeUserMilestones = newlyUnlockedMilestones.filter(
      (m) => !previouslyReachedMilestones.has(m),
    );

    const milestoneBonus = computeMilestoneBonusCoins(newlyUnlockedMilestones);
    const totalCoinsEarned = HABIT_COMPLETION_COINS + milestoneBonus;

    await creditWalletActivity(ctx, {
      userId: user.userId,
      coinsToAdd: totalCoinsEarned,
      xpToAdd: HABIT_COMPLETION_XP,
    });

    // Check if this habit has an attached pet & a new milestone triggered evolution
    const attachedPet = await ctx.db
      .query("userPets")
      .withIndex("by_habit", (q) => q.eq("attachedHabitId", habit._id))
      .first();

    const highestNewMilestone =
      newlyUnlockedMilestones.length > 0
        ? newlyUnlockedMilestones[newlyUnlockedMilestones.length - 1]
        : null;

    const evolvedPet =
      attachedPet && highestNewMilestone !== null
        ? {
            petId: attachedPet._id,
            speciesId: attachedPet.speciesId,
            nickname: attachedPet.nickname,
            habitTitle: habit.title,
            previousLongestStreak: habit.longestStreak ?? 0,
            newLongestStreak: nextLongest,
            unlockedMilestone: highestNewMilestone,
          }
        : null;

    return {
      completed: true,
      alreadyCompleted: false,
      currentStreak,
      longestStreak: nextLongest,
      newlyUnlockedMilestones,
      firstTimeUserMilestones,
      coinsEarned: totalCoinsEarned,
      xpEarned: HABIT_COMPLETION_XP,
      evolvedPet,
      grantedChestTier,
    };
  },
});

// 5. INTERNAL MUTATION: Used by background crons/workers only
// 5. INTERNAL MUTATION: Daily 1:00 AM IST Purge for Soft-Deleted & >7d Inactive Habits
export const internalCleanupHabits = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const allHabits = await ctx.db.query("habits").collect();

    let purgedArchivedCount = 0;
    let purgedInactiveCount = 0;
    let hasMoreWork = false;

    for (const habit of allHabits) {
      if (purgedArchivedCount + purgedInactiveCount >= CLEANUP_BATCH_LIMIT) {
        hasMoreWork = true;
        break;
      }

      if (habit.isArchived) {
        await purgeHabitCascade(ctx, habit);
        purgedArchivedCount += 1;
        continue;
      }

      const inactive = await isHabitInactive(ctx, habit, now);
      if (inactive) {
        await purgeHabitCascade(ctx, habit);
        purgedInactiveCount += 1;
      }
    }

    // Self-chain if more habits remain beyond batch limit
    if (hasMoreWork) {
      await ctx.scheduler.runAfter(
        0,
        internal.habits.index.internalCleanupHabits,
        {},
      );
    }

    console.log(
      `[DailyHabitCleanup] Purged ${purgedArchivedCount} soft-deleted & ${purgedInactiveCount} inactive (>7d) habits.`,
    );

    return { purgedArchivedCount, purgedInactiveCount, hasMoreWork };
  },
});


export const remove = mutation({
  args: {
    sessionToken: v.string(),
    habitId: v.id("habits"),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== user.userId) {
      throw new ConvexError("Habit not found or unauthorized");
    }

    // Immediately cancel pending email/push reminder job
    await cancelHabitReminderJob(ctx, habit.reminderJobId);

    // Soft delete so active list & dedup index remain clean until 1:00 AM purge
    await ctx.db.patch(habit._id, {
      isArchived: true,
      reminderJobId: undefined,
      updatedAt: Date.now(),
    });

    return { success: true, title: habit.title };
  },
});

function computeNextReminderSchedule(
  reminderTime: string,
  timezoneOffset: number = -330,
): { scheduledTimestamp: number; targetDateKey: string } {
  const [hours, minutes] = reminderTime.split(":").map(Number);
  const nowMs = Date.now();
  const offsetMs = timezoneOffset * 60 * 1000;
  const userLocalNow = new Date(nowMs - offsetMs);

  const targetLocal = new Date(userLocalNow);
  targetLocal.setUTCHours(hours, minutes, 0, 0);

  let scheduledTimestamp = targetLocal.getTime() + offsetMs;

  // If target time has already passed today in user's local timezone, schedule for tomorrow
  if (scheduledTimestamp <= nowMs) {
    scheduledTimestamp += 24 * 60 * 60 * 1000;
    targetLocal.setUTCDate(targetLocal.getUTCDate() + 1);
  }

  const yyyy = targetLocal.getUTCFullYear();
  const mm = String(targetLocal.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(targetLocal.getUTCDate()).padStart(2, "0");

  return {
    scheduledTimestamp,
    targetDateKey: `${yyyy}-${mm}-${dd}`,
  };
}

// Use Streak Freeze
export const useStreakFreeze = mutation({
  args: {
    sessionToken: v.string(),
    habitId: v.id("habits"),
    date: v.string(), // Must match yesterdayDate
    yesterdayDate: v.string(),
    dayBeforeYesterdayDate: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authenticate(ctx, args.sessionToken);

    if (args.date !== args.yesterdayDate) {
      throw new ConvexError(
        "Streak Freeze Shield can only be used on yesterday's missed day.",
      );
    }

    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== user.userId || habit.isArchived) {
      throw new ConvexError("Habit not found or unauthorized.");
    }

    const wallet = await ctx.db
      .query("userWallets")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .first();

    const currentShields = wallet?.shields ?? 0;
    if (!wallet || currentShields < 1) {
      throw new ConvexError(
        "No Streak Freeze Shields left! Buy one in the Shop (75 Coins).",
      );
    }

    const existingYesterday = await ctx.db
      .query("habitLogs")
      .withIndex("by_habit_date", (q) =>
        q.eq("habitId", args.habitId).eq("date", args.yesterdayDate),
      )
      .first();

    if (existingYesterday?.completed) {
      throw new ConvexError("This day is already completed or frozen.");
    }

    const dayBeforeLog = await ctx.db
      .query("habitLogs")
      .withIndex("by_habit_date", (q) =>
        q.eq("habitId", args.habitId).eq("date", args.dayBeforeYesterdayDate),
      )
      .first();

    if (!dayBeforeLog?.completed) {
      throw new ConvexError("No active streak to protect on this habit.");
    }

    const now = Date.now();

    // Deduct 1 Shield from wallet
    await ctx.db.patch(wallet._id, {
      shields: currentShields - 1,
      updatedAt: now,
    });

    // Save frozen bridge log (does NOT award XP/coins or increment streak count)
    if (existingYesterday) {
      await ctx.db.patch(existingYesterday._id, {
        completed: true,
        isFrozen: true,
        timestamp: now,
      });
    } else {
      await ctx.db.insert("habitLogs", {
        habitId: args.habitId,
        userId: user.userId,
        date: args.yesterdayDate,
        completed: true,
        isFrozen: true,
        timestamp: now,
      });
    }

    return {
      success: true,
      remainingShields: currentShields - 1,
      habitTitle: habit.title,
    };
  },
});
