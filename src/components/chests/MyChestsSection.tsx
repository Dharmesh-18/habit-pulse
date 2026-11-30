// src/components/chests/MyChestsSection.tsx
import React, { useState } from "react";
import { useQuery } from "convex/react";
import { Gift, Sparkles, LockOpen } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { NeuCard } from "../ui/NeuCard";
import { NeuButton } from "../ui/NeuButton";
import { ChestArtwork } from "./ChestArtwork";
import {
  ChestUnboxModal,
  type UnopenedChestItem,
} from "./ChestUnboxModal";
import { CHEST_TIER_CONFIG, type ChestTier } from "../../lib/chests";

interface MyChestsSectionProps {
  sessionToken: string;
}

export const MyChestsSection: React.FC<MyChestsSectionProps> = ({
  sessionToken,
}) => {
  const effectiveToken =
    sessionToken ||
    (typeof window !== "undefined"
      ? localStorage.getItem("habit_token") || ""
      : "");

  const chestData = useQuery(
    api.chests.index.listMyChests,
    effectiveToken ? { sessionToken: effectiveToken } : "skip",
  );
  const [activeChest, setActiveChest] = useState<UnopenedChestItem | null>(
    null,
  );

  const unopened = (chestData?.unopened ?? []) as UnopenedChestItem[];

  return (
    <div id="mystery-chests" className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-neu-dark">
            Mystery Chests Vault
          </h3>
        </div>
        <span className="text-[11px] font-bold text-neu-muted">
          Earned from Habit Milestones &amp; Challenges
        </span>
      </div>

      {unopened.length === 0 ? (
        <NeuCard
          inset
          className="p-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left"
        >
          <div className="flex items-center gap-3">
            <ChestArtwork tier="gold" size="sm" />
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-neu-dark">
                No Unopened Chests Right Now
              </p>
              <p className="text-[11px] text-neu-muted mt-0.5">
                Unlock habit streak milestones or complete challenges to earn
                Bronze, Silver, Gold, Diamond &amp; Platinum chests!
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-neu-bg shadow-neu-flat-sm text-[10px] font-extrabold text-neu-accent shrink-0">
            Coins + Bonus Pets Inside
          </span>
        </NeuCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {unopened.map((chest) => {
            const meta = CHEST_TIER_CONFIG[chest.tier as ChestTier];
            return (
              <NeuCard
                key={chest._id}
                className="p-4 flex flex-col justify-between gap-3 border border-amber-500/25"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-20 rounded-2xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-center shrink-0">
                    <ChestArtwork tier={chest.tier as ChestTier} size="md" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-amber-500/15 text-amber-600">
                      <Sparkles className="w-2.5 h-2.5" />
                      Ready to Unbox
                    </span>
                    <h4 className="text-sm font-extrabold text-neu-dark mt-1">
                      {meta.name}
                    </h4>
                    <p className="text-[11px] text-neu-muted truncate mt-0.5">
                      {chest.sourceLabel}
                    </p>
                  </div>
                </div>

                <NeuButton
                  size="sm"
                  variant="primary"
                  onClick={() => setActiveChest(chest)}
                  className="w-full flex items-center justify-center gap-1.5 font-extrabold"
                >
                  <LockOpen className="w-3.5 h-3.5" />
                  <span>Open {meta.name}</span>
                </NeuButton>
              </NeuCard>
            );
          })}
        </div>
      )}

      <ChestUnboxModal
        chest={activeChest}
        sessionToken={effectiveToken}
        onClose={() => setActiveChest(null)}
      />
    </div>
  );
};