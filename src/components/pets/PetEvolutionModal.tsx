// src/components/pets/PetEvolutionModal.tsx
import React, { useEffect, useState } from "react";
import { Sparkles, ArrowRight, Flame, Rocket } from "lucide-react";
import { NeuModal } from "../ui/NeuModal";
import { NeuButton } from "../ui/NeuButton";
import { CompanionPetRenderer } from "./CompanionPetRenderer";
import { getPetSpeciesMeta, getPetEvolutionStage } from "../../lib/pets";

export interface EvolvedPetEvent {
  petId: string;
  speciesId: string;
  nickname?: string;
  habitTitle: string;
  previousLongestStreak: number;
  newLongestStreak: number;
  unlockedMilestone: number;
}

interface PetEvolutionModalProps {
  event: EvolvedPetEvent | null;
  onClose: () => void;
}

export const PetEvolutionModal: React.FC<PetEvolutionModalProps> = ({
  event,
  onClose,
}) => {
  // 0: Charging Energy (0-1.1s) -> 1: Evolved Reveal!
  const [phase, setPhase] = useState<0 | 1>(0);

  useEffect(() => {
    if (!event) return;
    setPhase(0);
    const t = setTimeout(() => setPhase(1), 1100);
    return () => clearTimeout(t);
  }, [event]);

  if (!event) return null;

  const species = getPetSpeciesMeta(event.speciesId);
  const petName = event.nickname || species.name;
  const { current: prevStage } = getPetEvolutionStage(
    event.previousLongestStreak,
  );
  const { current: nextStage } = getPetEvolutionStage(event.newLongestStreak);

  return (
    <NeuModal
      isOpen={Boolean(event)}
      onClose={onClose}
      title={phase === 0 ? "Something is Happening..." : "Companion Evolved!"}
    >
      <div className="flex flex-col items-center text-center gap-4 py-2">
        {/* Top Milestone Badge */}
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-extrabold uppercase tracking-wider">
          <Flame className="w-3.5 h-3.5" />
          <span>
            {event.unlockedMilestone}-Day Milestone • {event.habitTitle}
          </span>
        </span>

        {/* Animated Evolution Stage */}
        <div className="relative w-40 h-40 rounded-3xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-center overflow-visible">
          {phase === 0 ? (
            <div className="animate-pulse scale-95 transition-all">
              <CompanionPetRenderer
                speciesId={event.speciesId}
                longestStreak={event.previousLongestStreak}
                mood="happy"
                size="hero"
              />
            </div>
          ) : (
            <div className="animate-[fadeIn_0.35s_ease-out] scale-105">
              <CompanionPetRenderer
                speciesId={event.speciesId}
                longestStreak={event.newLongestStreak}
                mood="happy"
                size="hero"
              />
            </div>
          )}
        </div>

        {phase === 0 ? (
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-neu-dark animate-pulse">
              {petName} is absorbing your streak energy...
            </h3>
            <p className="text-xs text-neu-muted">
              Channeling {event.unlockedMilestone} days of consistency!
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-neu-dark">
                {petName} Reached Lv.{nextStage.level}!
              </h3>

              {/* Before -> After Stage Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-neu-bg shadow-neu-flat-sm text-xs font-extrabold">
                <span className="text-neu-muted">
                  Lv.{prevStage.level} {prevStage.rankTitle}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-neu-accent" />
                <span className="text-neu-accent">
                  Lv.{nextStage.level} {nextStage.rankTitle}
                </span>
              </div>
            </div>

            {/* New Visual Trait Unlocked Box */}
            <div className="w-full p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center gap-2 text-xs font-extrabold text-emerald-700">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Unlocked: {nextStage.unlockedTrait}</span>
            </div>

            <NeuButton
              type="button"
              variant="primary"
              size="sm"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-1.5 font-extrabold mt-1"
            >
              <Rocket className="w-4 h-4" />
              <span>Awesome!</span>
            </NeuButton>
          </>
        )}
      </div>
    </NeuModal>
  );
};