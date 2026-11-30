// src/components/achievements/HabitAchievementRow.tsx
import React from "react";
import { Flame, Trophy, Sparkles, PawPrint, Plus } from "lucide-react";
import { NeuCard } from "../ui/NeuCard";
import { BadgeArtwork } from "./BadgeArtwork";
import { getMilestoneMeta } from "../../lib/achievements";
import { getCategoryMeta } from "../../lib/categories";
import { CompanionPetRenderer } from "../pets/CompanionPetRenderer";
import { getPetEvolutionStage, getPetSpeciesMeta } from "../../lib/pets";

export interface HabitAchievementItem {
  habitId: string;
  title: string;
  category: string;
  currentStreak: number;
  longestStreak: number;
  unlockedMilestones: Array<{ milestone: number; unlockedAt: number }>;
}

export interface AttachedAchievementPet {
  _id: string;
  speciesId: string;
  nickname?: string;
}

interface HabitAchievementRowProps {
  item: HabitAchievementItem;
  milestones: number[];
  attachedPet?: AttachedAchievementPet | null;
  onOpenBondModal: () => void;
  onSelectBadge: (milestone: number, unlockedAt: number) => void;
}

export const HabitAchievementRow: React.FC<HabitAchievementRowProps> = ({
  item,
  milestones,
  attachedPet,
  onOpenBondModal,
  onSelectBadge,
}) => {
  const catMeta = getCategoryMeta(item.category);
  const CategoryIcon = catMeta.icon;

  const unlockedMap = new Map(
    item.unlockedMilestones.map((u) => [u.milestone, u.unlockedAt]),
  );

  // Calculate segmented progress percentage across milestone nodes
  const progressPercent = React.useMemo(() => {
    if (milestones.length <= 1 || item.currentStreak <= 0) return 0;
    const maxMilestone = milestones[milestones.length - 1];
    if (item.currentStreak >= maxMilestone) return 100;

    for (let i = 0; i < milestones.length; i++) {
      if (item.currentStreak < milestones[i]) {
        if (i === 0) {
          return (
            (item.currentStreak / milestones[0]) *
            (100 / milestones.length) *
            0.5
          );
        }
        const prev = milestones[i - 1];
        const next = milestones[i];
        const segmentProgress = (item.currentStreak - prev) / (next - prev);
        const basePct = ((i - 1) / (milestones.length - 1)) * 100;
        const stepPct = 100 / (milestones.length - 1);
        return Math.min(100, basePct + segmentProgress * stepPct);
      }
    }
    return 100;
  }, [item.currentStreak, milestones]);

  const nextTarget = milestones.find((m) => !unlockedMap.has(m));
  const petSpecies = attachedPet
    ? getPetSpeciesMeta(attachedPet.speciesId)
    : null;
  const { current: currentEvolution, next: nextEvolution } =
    getPetEvolutionStage(item.longestStreak);

  return (
    <NeuCard className="flex flex-col gap-4 p-5 sm:p-6">
      {/* Header: Left (Habit Title + Pet Avatar on Mobile) | Right (Pet Avatar on Desktop + Streak Pills) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Top Row on Mobile: Title/Subtitle on Left + Profile-Style Pet Avatar in Empty Right Space */}
        <div className="flex items-start justify-between gap-3 flex-1 min-w-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-neu-dark tracking-tight">
                {item.title}
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-neu-bg shadow-neu-pressed-sm text-[11px] font-semibold text-neu-dark">
                <CategoryIcon className={`w-3 h-3 ${catMeta.color}`} />
                {catMeta.label}
              </span>
            </div>

            <p className="text-xs text-neu-muted">
              {nextTarget
                ? `${Math.max(0, nextTarget - item.currentStreak)} more day${
                    nextTarget - item.currentStreak === 1 ? "" : "s"
                  } to unlock ${getMilestoneMeta(nextTarget).title} (${nextTarget}d)`
                : "All streak milestones conquered!"}
            </p>
          </div>

          {/* Mobile-only Circular Pet Avatar (fills empty space right of Habit Title) */}
          <div className="sm:hidden shrink-0">
            {attachedPet && petSpecies ? (
              <button
                type="button"
                onClick={onOpenBondModal}
                title={`${attachedPet.nickname || petSpecies.name} • Lv.${currentEvolution.level} ${currentEvolution.rankTitle}`}
                className="relative w-14 h-14 rounded-full bg-neu-bg shadow-neu-flat flex items-center justify-center cursor-pointer active:shadow-neu-pressed transition-transform"
              >
                <CompanionPetRenderer
                  speciesId={attachedPet.speciesId}
                  longestStreak={item.longestStreak}
                  mood={item.currentStreak > 0 ? "happy" : "neutral"}
                  size="card"
                  className="!w-12 !h-12"
                />
                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-neu-accent text-white text-[9px] font-extrabold leading-none shadow-sm ring-2 ring-neu-bg tabular-nums">
                  Lv.{currentEvolution.level}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenBondModal}
                title="Bond Companion Pet"
                className="relative w-12 h-12 rounded-full bg-neu-bg shadow-neu-flat flex items-center justify-center text-neu-muted hover:text-neu-accent cursor-pointer active:shadow-neu-pressed transition-all"
              >
                <PawPrint className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-neu-accent text-white flex items-center justify-center shadow-sm ring-2 ring-neu-bg">
                  <Plus className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right Cluster: Desktop Pet Avatar + Streak Pills */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Desktop Circular Pet Avatar (identical aesthetic to Header Profile Icon) */}
          <div className="hidden sm:block shrink-0">
            {attachedPet && petSpecies ? (
              <button
                type="button"
                onClick={onOpenBondModal}
                title={
                  nextEvolution
                    ? `${attachedPet.nickname || petSpecies.name} • Lv.${currentEvolution.level} ${currentEvolution.rankTitle} • Next (${nextEvolution.milestoneDays}d): ${nextEvolution.unlockedTrait}`
                    : `${attachedPet.nickname || petSpecies.name} • Lv.${currentEvolution.level} ${currentEvolution.rankTitle} (Max Evolution)`
                }
                className="relative w-16 h-16 rounded-full bg-neu-bg shadow-neu-flat hover:scale-105 active:shadow-neu-pressed flex items-center justify-center cursor-pointer transition-all"
              >
                <CompanionPetRenderer
                  speciesId={attachedPet.speciesId}
                  longestStreak={item.longestStreak}
                  mood={item.currentStreak > 0 ? "happy" : "neutral"}
                  size="card"
                  className="!w-14 !h-14"
                />
                <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-neu-accent text-white text-[10px] font-extrabold leading-none shadow-sm ring-2 ring-neu-bg tabular-nums">
                  Lv.{currentEvolution.level}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenBondModal}
                title="Bond Companion Pet"
                className="relative w-12 h-12 rounded-full bg-neu-bg shadow-neu-flat hover:scale-105 active:shadow-neu-pressed flex items-center justify-center text-neu-muted hover:text-neu-accent cursor-pointer transition-all"
              >
                <PawPrint className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-neu-accent text-white flex items-center justify-center shadow-sm ring-2 ring-neu-bg">
                  <Plus className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              </button>
            )}
          </div>

          {/* Streak Stats */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neu-bg shadow-neu-pressed-sm">
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <div className="leading-tight">
                <span className="text-xs font-extrabold text-neu-dark">
                  {item.currentStreak}d
                </span>
                <span className="text-[10px] text-neu-muted block">
                  Current
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neu-bg shadow-neu-pressed-sm">
              <Trophy className="w-4 h-4 text-amber-500" />
              <div className="leading-tight">
                <span className="text-xs font-extrabold text-neu-dark">
                  {item.longestStreak}d
                </span>
                <span className="text-[10px] text-neu-muted block">Best</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Milestone Track */}
      <div className="overflow-x-auto pb-2 pt-1 -mx-1 px-1">
        <div className="relative min-w-[740px] flex items-center justify-between py-2 px-3">
          {/* Background Track Line */}
          <div className="absolute left-8 right-8 top-8 h-2 rounded-full bg-neu-bg shadow-neu-pressed-sm overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Milestone Nodes */}
          {milestones.map((days) => {
            const unlockedAt = unlockedMap.get(days);
            const isUnlocked = unlockedAt !== undefined;
            const meta = getMilestoneMeta(days);

            return (
              <button
                key={days}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectBadge(days, unlockedAt)}
                title={
                  isUnlocked
                    ? `${meta.title} (${days}d) — Tap to view & share`
                    : `Locked: Reach a ${days}-day streak to unlock`
                }
                className={`relative z-10 flex flex-col items-center gap-1.5 group outline-none ${
                  isUnlocked
                    ? "cursor-pointer hover:-translate-y-0.5 transition-transform"
                    : "cursor-not-allowed opacity-75"
                }`}
              >
                <BadgeArtwork milestone={days} unlocked={isUnlocked} size="sm" />
                <span
                  className={`text-[10px] font-bold max-w-[58px] text-center leading-tight ${
                    isUnlocked ? "text-neu-dark" : "text-neu-muted"
                  }`}
                >
                  {meta.title}
                </span>
                {isUnlocked && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-neu-accent">
                    <Sparkles className="w-2.5 h-2.5" />
                    Share
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </NeuCard>
  );
};