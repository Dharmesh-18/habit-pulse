    // convex/habits/cleanup.ts
import type { MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

export const INACTIVITY_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 full days
export const CLEANUP_BATCH_LIMIT = 100; // Prevents hitting Convex per-mutation read/write limits

/**
 * Safely cancels a scheduled reminder function if it is still pending.
 * Swallows already-executed or missing job errors so deletions never fail.
 */
export async function cancelHabitReminderJob(
  ctx: MutationCtx,
  jobId?: Id<"_scheduled_functions">,
): Promise<void> {
  if (!jobId) return;
  try {
    await ctx.scheduler.cancel(jobId);
  } catch {
    // Job already executed, canceled, or expired — safe to ignore
  }
}

/**
 * Determines whether an active habit has had zero completions for > 7 full days
 * since its creation or its most recent completed log.
 */
export async function isHabitInactive(
  ctx: MutationCtx,
  habit: Doc<"habits">,
  nowMs: number,
): Promise<boolean> {
  if (habit.isArchived) return false;

  // Fast-path: if habit was created within the last 7 days, it cannot be inactive
  if (nowMs - habit.createdAt <= INACTIVITY_THRESHOLD_MS) {
    return false;
  }

  const logs = await ctx.db
    .query("habitLogs")
    .withIndex("by_habit_date", (q) => q.eq("habitId", habit._id))
    .collect();

  let lastCompletedAt = 0;
  for (const log of logs) {
    if (log.completed && log.timestamp > lastCompletedAt) {
      lastCompletedAt = log.timestamp;
    }
  }

  const lastActiveAt = Math.max(habit.createdAt, lastCompletedAt);
  return nowMs - lastActiveAt > INACTIVITY_THRESHOLD_MS;
}

/**
 * Hard-deletes a habit and cascades cleanup across all child tables & storage
 * while safely unbonding any attached companion pet.
 */
export async function purgeHabitCascade(
  ctx: MutationCtx,
  habit: Doc<"habits">,
): Promise<void> {
  // 1. Cancel any pending scheduled reminder job immediately
  await cancelHabitReminderJob(ctx, habit.reminderJobId);

  // 2. Delete all habitLogs for this habit
  const logs = await ctx.db
    .query("habitLogs")
    .withIndex("by_habit_date", (q) => q.eq("habitId", habit._id))
    .collect();

  for (const log of logs) {
    await ctx.db.delete(log._id);
  }

  // 3. Delete per-habit milestone achievements (prevents orphan rows)
  const achievements = await ctx.db
    .query("habitAchievements")
    .withIndex("by_habit", (q) => q.eq("habitId", habit._id))
    .collect();

  for (const ach of achievements) {
    await ctx.db.delete(ach._id);
  }

  // 4. Safely unbond any attached Companion Pet (do NOT delete user's pet!)
  const bondedPets = await ctx.db
    .query("userPets")
    .withIndex("by_habit", (q) => q.eq("attachedHabitId", habit._id))
    .collect();

  for (const pet of bondedPets) {
    await ctx.db.patch(pet._id, { attachedHabitId: undefined });
  }

  // 5. Delete custom uploaded habit icon from Convex File Storage if present
  if (habit.customImageStorageId) {
    try {
      await ctx.storage.delete(habit.customImageStorageId);
    } catch {
      // Storage object already removed — safe to ignore
    }
  }

  // 6. Hard-delete the habit document itself
  await ctx.db.delete(habit._id);
}