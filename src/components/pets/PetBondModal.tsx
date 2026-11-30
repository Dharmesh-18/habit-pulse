// src/components/pets/PetBondModal.tsx
import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useNavigate } from "react-router-dom";
import { HeartHandshake, Sparkles, Store, Unlink, Check } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { NeuModal } from "../ui/NeuModal";
import { NeuButton } from "../ui/NeuButton";
import { CompanionPetRenderer } from "./CompanionPetRenderer";
import { getPetSpeciesMeta, getPetEvolutionStage } from "../../lib/pets";
import { useToast } from "../../context/ToastContext";
import { parseConvexError } from "../../lib/errorUtils";

interface PetBondModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionToken: string;
  habitId: string;
  habitTitle: string;
  habitLongestStreak: number;
  currentPetId?: string;
}

export const PetBondModal: React.FC<PetBondModalProps> = ({
  isOpen,
  onClose,
  sessionToken,
  habitId,
  habitTitle,
  habitLongestStreak,
  currentPetId,
}) => {
  const toast = useToast();
  const navigate = useNavigate();
  const [busyPetId, setBusyPetId] = useState<string | null>(null);

  const myPets = useQuery(
    api.pets.index.listMyPets,
    isOpen ? { sessionToken } : "skip",
  );

  const attachMutation = useMutation(api.pets.index.attachPetToHabit);
  const detachMutation = useMutation(api.pets.index.detachPetFromHabit);

  const handleAttach = async (petId: Id<"userPets">) => {
    try {
      setBusyPetId(petId);
      const res = await attachMutation({
        sessionToken,
        petId,
        habitId: habitId as Id<"habits">,
      });
      toast.success(`🐾 ${res.petName} is now bonded to "${res.habitTitle}"!`);
      onClose();
    } catch (err: unknown) {
      toast.error(parseConvexError(err));
    } finally {
      setBusyPetId(null);
    }
  };

  const handleDetach = async (petId: Id<"userPets">) => {
    try {
      setBusyPetId(petId);
      await detachMutation({ sessionToken, petId });
      toast.success(`Unbonded companion from "${habitTitle}"`);
      onClose();
    } catch (err: unknown) {
      toast.error(parseConvexError(err));
    } finally {
      setBusyPetId(null);
    }
  };

  const { current: habitStage } = getPetEvolutionStage(habitLongestStreak);

  return (
    <NeuModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Companion for "${habitTitle}"`}
    >
      <div className="flex flex-col gap-4">
        <div className="p-3 rounded-2xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-between text-xs">
          <span className="text-neu-muted font-semibold">
            Habit Evolution Power
          </span>
          <span className="font-extrabold text-neu-accent inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Lv.{habitStage.level} • {habitStage.rankTitle}
          </span>
        </div>

        {myPets === undefined ? (
          <p className="text-xs text-neu-muted text-center py-6">
            Loading your companions...
          </p>
        ) : myPets.length === 0 ? (
          <div className="py-6 px-4 text-center flex flex-col items-center gap-3 rounded-2xl bg-neu-bg shadow-neu-pressed-sm">
            <HeartHandshake className="w-9 h-9 text-neu-accent/70" />
            <div>
              <p className="text-sm font-extrabold text-neu-dark">
                No Companion Pets Yet
              </p>
              <p className="text-xs text-neu-muted mt-1 max-w-xs">
                Adopt a companion pet in the Rewards Shop and bond it to this
                habit to watch it evolve with every milestone!
              </p>
            </div>
            <NeuButton
              size="sm"
              variant="primary"
              onClick={() => {
                onClose();
                navigate("/shop");
              }}
              className="flex items-center gap-1.5 font-bold mt-1"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Visit Pet Shop</span>
            </NeuButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
            {myPets.map((pet) => {
              const species = getPetSpeciesMeta(pet.speciesId);
              const isBondedHere =
                pet._id === currentPetId || pet.attachedHabitId === habitId;
              const isBondedElsewhere =
                Boolean(pet.attachedHabitId) && !isBondedHere;

              return (
                <div
                  key={pet._id}
                  className={`p-3 rounded-2xl bg-neu-bg flex items-center justify-between gap-3 transition-all ${
                    isBondedHere
                      ? "shadow-neu-pressed-sm border border-neu-accent/30"
                      : "shadow-neu-flat-sm"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CompanionPetRenderer
                      speciesId={pet.speciesId}
                      longestStreak={habitLongestStreak}
                      mood="happy"
                      size="mini"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs sm:text-sm font-extrabold text-neu-dark truncate">
                          {pet.nickname || species.name}
                        </p>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-neu-accent/10 text-neu-accent">
                          {species.element}
                        </span>
                      </div>
                      <p className="text-[11px] text-neu-muted truncate mt-0.5">
                        {isBondedHere
                          ? "Currently bonded to this habit"
                          : isBondedElsewhere
                            ? `Bonded to "${pet.attachedHabitTitle}"`
                            : "Available • Ready to bond"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isBondedHere ? (
                      <NeuButton
                        size="sm"
                        disabled={busyPetId === pet._id}
                        onClick={() => handleDetach(pet._id)}
                        className="flex items-center gap-1 text-neu-danger font-bold"
                      >
                        <Unlink className="w-3 h-3" />
                        <span>Unbond</span>
                      </NeuButton>
                    ) : (
                      <NeuButton
                        size="sm"
                        variant="primary"
                        disabled={busyPetId === pet._id}
                        onClick={() => handleAttach(pet._id)}
                        className="flex items-center gap-1 font-bold"
                      >
                        <Check className="w-3 h-3" />
                        <span>{isBondedElsewhere ? "Move Here" : "Bond"}</span>
                      </NeuButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </NeuModal>
  );
};