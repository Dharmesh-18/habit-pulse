// src/components/chests/ChestUnboxModal.tsx
import React, { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import {
  Coins,
  Sparkles,
  PawPrint,
  Gift,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { NeuModal } from "../ui/NeuModal";
import { NeuButton } from "../ui/NeuButton";
import { ChestArtwork } from "./ChestArtwork";
import { CompanionPetRenderer } from "../pets/CompanionPetRenderer";
import {
  CHEST_TIER_CONFIG,
  type ChestTier,
  type RolledChestCard,
} from "../../lib/chests";
import { getPetSpeciesMeta } from "../../lib/pets";
import { soundFX } from "../../lib/soundEffects";
import { useToast } from "../../context/ToastContext";
import { parseConvexError } from "../../lib/errorUtils";

export interface UnopenedChestItem {
  _id: Id<"userChests">;
  tier: ChestTier;
  sourceLabel: string;
  grantedAt: number;
}

interface ChestUnboxModalProps {
  chest: UnopenedChestItem | null;
  sessionToken: string;
  onClose: () => void;
}

export const ChestUnboxModal: React.FC<ChestUnboxModalProps> = ({
  chest,
  sessionToken,
  onClose,
}) => {
  const toast = useToast();
  const navigate = useNavigate();
  const openChestMutation = useMutation(api.chests.index.openChest);

  // 0: Ready to Tap | 1: Shaking & Opening | 2: Sequential Card Reveal
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [cards, setCards] = useState<RolledChestCard[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [unlockedPetName, setUnlockedPetName] = useState<string | null>(null);

  useEffect(() => {
    if (chest) {
      setStage(0);
      setCards([]);
      setRevealedCount(0);
      setUnlockedPetName(null);
    }
  }, [chest]);

  if (!chest) return null;
  const tierMeta = CHEST_TIER_CONFIG[chest.tier];

  const handleTapToOpen = async () => {
    if (stage !== 0) return;
    try {
      setStage(1);
      const [res] = await Promise.all([
        openChestMutation({ sessionToken, chestId: chest._id }),
        new Promise((r) => setTimeout(r, 950)),
      ]);

      soundFX.achievementUnlock();
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
      });

      const rolled = (res.rewards ?? []) as RolledChestCard[];
      setCards(rolled);
      setRevealedCount(1);
      setUnlockedPetName(res.unlockedPet?.name ?? null);
      setStage(2);
    } catch (err: unknown) {
      setStage(0);
      toast.error(parseConvexError(err));
    }
  };

  const allCardsRevealed = revealedCount >= cards.length;

  const getRarityBadgeStyle = (rarity: string) => {
    switch (rarity) {
      case "Mythic":
        return "bg-rose-500/15 text-rose-600";
      case "Epic":
        return "bg-amber-500/15 text-amber-600";
      case "Rare":
        return "bg-indigo-500/15 text-indigo-600";
      default:
        return "bg-sky-500/15 text-sky-600";
    }
  };

  return (
    <NeuModal
      isOpen={Boolean(chest)}
      onClose={stage === 1 ? () => {} : onClose}
      title={stage < 2 ? tierMeta.name : `${tierMeta.name} Rewards!`}
    >
      <div className="flex flex-col items-center text-center gap-4 py-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neu-bg shadow-neu-flat-sm text-[11px] font-extrabold text-neu-accent">
          <Gift className="w-3.5 h-3.5" />
          <span>Earned from: {chest.sourceLabel}</span>
        </span>

        {stage < 2 ? (
          <>
            <button
              type="button"
              onClick={handleTapToOpen}
              disabled={stage === 1}
              className="w-44 h-44 rounded-3xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-center cursor-pointer hover:scale-[1.02] active:scale-95 transition-transform"
            >
              <ChestArtwork
                tier={chest.tier}
                isOpen={false}
                isShaking={stage === 1}
                size="lg"
              />
            </button>

            <div className="space-y-1">
              <h3 className="text-base font-black text-neu-dark">
                {stage === 1
                  ? "Unlocking Treasure..."
                  : "Tap the Chest to Unbox!"}
              </h3>
              <p className="text-xs text-neu-muted max-w-xs">
                {tierMeta.tagline} ({tierMeta.minCoins}–{tierMeta.maxCoins}{" "}
                Coins{tierMeta.petDropChance >= 1 ? " + Guaranteed Pet" : ""})
              </p>
            </div>

            <NeuButton
              type="button"
              variant="primary"
              size="sm"
              disabled={stage === 1}
              onClick={handleTapToOpen}
              className="w-full flex items-center justify-center gap-1.5 font-extrabold"
            >
              <Sparkles className="w-4 h-4" />
              <span>{stage === 1 ? "Opening..." : "Open Mystery Chest"}</span>
            </NeuButton>
          </>
        ) : (
          <>
            {/* Opened Chest Mini Header */}
            <ChestArtwork tier={chest.tier} isOpen={true} size="sm" />

            {/* Collectible Reward Cards Grid */}
            <div
              className={`w-full grid gap-3 ${
                cards.length > 1 ? "grid-cols-2" : "grid-cols-1 max-w-[210px]"
              }`}
            >
              {cards.map((card, idx) => {
                const isRevealed = idx < revealedCount;
                const petMeta =
                  card.type === "pet" && card.petSpeciesId
                    ? getPetSpeciesMeta(card.petSpeciesId)
                    : null;

                if (!isRevealed) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        soundFX.checkHabit();
                        setRevealedCount((c) => c + 1);
                      }}
                      className="h-44 rounded-2xl bg-neu-bg shadow-neu-flat border-2 border-dashed border-neu-accent/40 flex flex-col items-center justify-center gap-2 p-3 cursor-pointer hover:scale-[1.02] transition-transform animate-pulse"
                    >
                      <Sparkles className="w-7 h-7 text-neu-accent" />
                      <span className="text-xs font-extrabold text-neu-dark">
                        Card #{idx + 1}
                      </span>
                      <span className="text-[10px] font-bold text-neu-accent">
                        Tap to Flip!
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={idx}
                    className="h-44 rounded-2xl bg-neu-bg shadow-neu-flat-sm border border-neu-accent/20 flex flex-col items-center justify-between p-3.5 animate-[fadeIn_0.3s_ease-out]"
                  >
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${getRarityBadgeStyle(card.rarity)}`}
                    >
                      {card.rarity}
                    </span>

                    {card.type === "coins" ? (
                      <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shadow-neu-pressed-sm">
                        <Coins className="w-8 h-8" />
                      </div>
                    ) : (
                      card.petSpeciesId && (
                        <CompanionPetRenderer
                          speciesId={card.petSpeciesId}
                          longestStreak={7}
                          mood="happy"
                          size="card"
                          className="!w-16 !h-16"
                        />
                      )
                    )}

                    <div className="leading-tight">
                      <p className="text-xs sm:text-sm font-black text-neu-dark">
                        {card.label}
                      </p>
                      <p className="text-[10px] font-semibold text-neu-muted mt-0.5">
                        {card.type === "coins"
                          ? "Credited to Wallet"
                          : petMeta
                            ? `${petMeta.element} Companion`
                            : "New Companion"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Action CTA */}
            {!allCardsRevealed ? (
              <NeuButton
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  soundFX.checkHabit();
                  setRevealedCount((c) => c + 1);
                }}
                className="w-full flex items-center justify-center gap-1.5 font-extrabold"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  Reveal Next Card ({revealedCount}/{cards.length})
                </span>
              </NeuButton>
            ) : unlockedPetName ? (
              <div className="w-full flex flex-col sm:flex-row items-center gap-2">
                <NeuButton
                  type="button"
                  size="sm"
                  onClick={onClose}
                  className="w-full font-bold"
                >
                  Collect
                </NeuButton>
                <NeuButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    navigate("/");
                  }}
                  className="w-full flex items-center justify-center gap-1.5 font-extrabold"
                >
                  <PawPrint className="w-3.5 h-3.5" />
                  <span>Bond {unlockedPetName}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </NeuButton>
              </div>
            ) : (
              <NeuButton
                type="button"
                variant="primary"
                size="sm"
                onClick={onClose}
                className="w-full flex items-center justify-center gap-1.5 font-extrabold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Awesome!</span>
              </NeuButton>
            )}
          </>
        )}
      </div>
    </NeuModal>
  );
};