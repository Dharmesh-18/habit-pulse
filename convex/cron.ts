// convex/crons.ts
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Runs daily at 1:00 AM IST (19:30 UTC) to hard-delete soft-deleted & >7d inactive habits
crons.daily(
  "daily-habit-cleanup",
  { hourUTC: 19, minuteUTC: 30 },
  internal.habits.index.internalCleanupHabits,
  {},
);

// Runs hourly to clean up unaccepted >24h challenge invites & audit missed streaks
crons.hourly(
  "hourly-challenge-audit",
  { minuteUTC: 15 },
  internal.challenges.index.internalAuditChallenges,
  {},
);

export default crons;