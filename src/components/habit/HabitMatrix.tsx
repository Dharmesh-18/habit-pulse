// src/components/habit/HabitMatrix.tsx
import React, { useState, useMemo, useRef, useEffect } from "react";
import { NeuCard } from "../ui/NeuCard";
import { NeuButton } from "../ui/NeuButton";
import { NeuInput } from "../ui/NeuInput";
import { NeuCategorySelect } from "../ui/NeuCategorySelect";
import { NeuModal } from "../ui/NeuModal";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Trash2,
  AlertTriangle,
  Calendar,
  Snowflake,
  PawPrint,
} from "lucide-react";
import { cn, getDaysInMonth } from "../../lib/utils";
import { getCategoryMeta } from "../../lib/categories";
import { useToast } from "../../context/ToastContext";
import { parseConvexError } from "../../lib/errorUtils";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { CompanionPetRenderer } from "../pets/CompanionPetRenderer";
import {
  computePetMood,
  getPetEvolutionStage,
  getPetSpeciesMeta,
} from "../../lib/pets";

export interface HabitItem {
  _id: string;
  _creationTime?: number;
  createdAt?: number;
  title: string;
  category: string;
  reminderTime?: string;
  longestStreak?: number;
  version: number;
  customImageStorageId?: Id<"_storage">;
  logs: Record<string, boolean>;
  frozenDates?: Record<string, boolean>;
  attachedPet?: {
    _id: string;
    speciesId: string;
    nickname?: string;
  } | null;
}

interface HabitMatrixProps {
  habits: HabitItem[];
  onToggleDate: (habitId: string, date: string) => Promise<unknown>;
  onFreezeDate: (
    habit: HabitItem,
    date: string,
    yesterdayDate: string,
    dayBeforeYesterdayDate: string,
  ) => void;
  onOpenPetModal: (habit: HabitItem) => void;
  onUpdate: (
    habitId: string,
    title: string,
    category: string,
    expectedVersion: number,
    reminderTime?: string,
  ) => Promise<void>;
  onDelete: (habitId: string) => Promise<void>;
}

function formatLocalDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const HabitThumbnail: React.FC<{ storageId?: Id<"_storage"> }> = ({
  storageId,
}) => {
  const url = useQuery(
    api.storage.index.getImageUrl,
    storageId ? { storageId } : "skip",
  );
  if (!url) return null;
  return (
    <img
      src={url}
      alt="Habit icon"
      className="w-5 h-5 rounded-md object-cover shadow-neu-flat-sm shrink-0"
    />
  );
};

export const HabitMatrix: React.FC<HabitMatrixProps> = ({
  habits,
  onToggleDate,
  onFreezeDate,
  onOpenPetModal,
  onUpdate,
  onDelete,
}) => {
  const toast = useToast();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());

  // Compute today, yesterday & day-before-yesterday keys
  const { todayDateStr, yesterdayDateStr, dayBeforeYesterdayDateStr } =
    useMemo(() => {
      const today = new Date();
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      const dayBefore = new Date();
      dayBefore.setDate(dayBefore.getDate() - 2);
      return {
        todayDateStr: formatLocalDateKey(today),
        yesterdayDateStr: formatLocalDateKey(yest),
        dayBeforeYesterdayDateStr: formatLocalDateKey(dayBefore),
      };
    }, []);

  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("Health");
  const [editReminderTime, setEditReminderTime] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [deletingHabit, setDeletingHabit] = useState<HabitItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const days = useMemo(
    () => getDaysInMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth],
  );

  const monthYearLabel = useMemo(() => {
    return new Date(selectedYear, selectedMonth, 1).toLocaleDateString(
      "en-US",
      {
        month: "long",
        year: "numeric",
      },
    );
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const todayEl = container.querySelector(
      '[data-today="true"]',
    ) as HTMLElement;
    if (todayEl) {
      const offset = todayEl.offsetLeft - container.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, offset), behavior: "smooth" });
    }
  }, [selectedMonth, selectedYear, habits.length]);

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const d = new Date();
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth());
  };

  const openEditModal = (habit: HabitItem) => {
    setDeletingHabit(null);
    setEditingHabit(habit);
    setEditTitle(habit.title);
    setEditCategory(habit.category);
    setEditReminderTime(habit.reminderTime ?? "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit || !editTitle.trim()) return;
    try {
      setIsSaving(true);
      await onUpdate(
        editingHabit._id,
        editTitle.trim(),
        editCategory,
        editingHabit.version,
        editReminderTime || undefined,
      );
      setEditingHabit(null);
    } catch (err: unknown) {
      toast.error(parseConvexError(err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingHabit) return;
    try {
      setIsDeleting(true);
      await onDelete(deletingHabit._id);
      setDeletingHabit(null);
    } catch (err: unknown) {
      toast.error(parseConvexError(err));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <NeuCard className="p-0 overflow-hidden flex flex-col">
        {/* Top Grid Header: Month & Year Navigation */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-black/5 bg-neu-bg">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-center text-neu-accent shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-neu-dark tracking-tight truncate">
                {monthYearLabel}
              </h2>
              <p className="text-[11px] text-neu-muted truncate">
                Tap today&apos;s cell to log • Tap 🐾 to bond a companion pet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <NeuButton size="sm" onClick={handleJumpToday}>
              Today
            </NeuButton>
            <button
              type="button"
              onClick={handlePrevMonth}
              title="Previous Month"
              className="w-8 h-8 rounded-xl bg-neu-bg shadow-neu-flat active:shadow-neu-pressed flex items-center justify-center text-neu-text hover:text-neu-accent transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              title="Next Month"
              className="w-8 h-8 rounded-xl bg-neu-bg shadow-neu-flat active:shadow-neu-pressed flex items-center justify-center text-neu-text hover:text-neu-accent transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Matrix Table */}
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto relative scroll-smooth"
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-black/5">
                <th className="sticky left-0 z-20 bg-neu-bg px-3 sm:px-5 py-2.5 sm:py-3 w-[162px] min-w-[162px] max-w-[162px] sm:w-[255px] sm:min-w-[255px] sm:max-w-[255px] text-[11px] sm:text-xs font-bold uppercase tracking-wider text-neu-muted shadow-[4px_0_8px_-4px_rgba(0,0,0,0.08)]">
                  Habit
                </th>

                {days.map((day) => (
                  <th
                    key={day.dateStr}
                    data-today={day.isToday ? "true" : undefined}
                    className={cn(
                      "px-1 sm:px-1.5 py-2 sm:py-2.5 text-center min-w-[40px] sm:min-w-[44px] select-none transition-colors",
                      day.isToday && "bg-neu-accent/5",
                    )}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="text-[10px] font-medium text-neu-muted">
                        {day.weekday}
                      </span>
                      <span
                        className={cn(
                          "w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold",
                          day.isToday
                            ? "bg-neu-accent text-white shadow-[0_0_8px_rgba(79,70,229,0.4)]"
                            : "text-neu-dark",
                        )}
                      >
                        {day.dayNumber}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-black/5">
              {habits.map((habit) => {
                const catMeta = getCategoryMeta(habit.category);
                const CategoryIcon = catMeta.icon;
                const hadActiveStreakBeforeYesterday =
                  habit.logs[dayBeforeYesterdayDateStr] === true;

                const petLongest = habit.longestStreak ?? 0;
                const petMood = computePetMood(
                  habit.logs,
                  todayDateStr,
                  yesterdayDateStr,
                );
                const petStage = getPetEvolutionStage(petLongest).current;
                const petSpecies = habit.attachedPet
                  ? getPetSpeciesMeta(habit.attachedPet.speciesId)
                  : null;

                return (
                  <tr
                    key={habit._id}
                    className="group hover:bg-black/[0.015] transition-colors"
                  >
                    {/* Sticky Habit Info Cell */}
                    <td className="sticky left-0 z-10 bg-neu-bg px-2.5 sm:px-5 py-2.5 sm:py-3 w-[162px] min-w-[162px] max-w-[162px] sm:w-[255px] sm:min-w-[255px] sm:max-w-[255px] shadow-[4px_0_8px_-4px_rgba(0,0,0,0.08)]">
                      <div className="flex items-start sm:items-center justify-between gap-2">
                        <div className="flex items-start sm:items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                          <div
                            title={catMeta.label}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-neu-bg shadow-neu-pressed-sm flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
                          >
                            <CategoryIcon
                              className={cn(
                                "w-3.5 h-3.5 sm:w-4 sm:h-4",
                                catMeta.color,
                              )}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                title={habit.title}
                                className="font-semibold text-xs sm:text-sm text-neu-dark truncate block"
                              >
                                {habit.title}
                              </span>
                              <HabitThumbnail
                                storageId={habit.customImageStorageId}
                              />
                            </div>

                            <div className="flex items-center gap-1.5 text-[10px] text-neu-muted mt-0.5">
                              {habit.reminderTime && (
                                <span className="flex items-center gap-1 whitespace-nowrap font-medium">
                                  <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                                  {habit.reminderTime}
                                </span>
                              )}
                              {habit.attachedPet && petSpecies && (
                                <span className="text-[10px] font-bold text-neu-accent truncate">
                                  Lv.{petStage.level}
                                </span>
                              )}
                            </div>

                            {/* Mobile Action Row */}
                            <div className="flex sm:hidden items-center gap-1.5 mt-1.5">
                              <button
                                type="button"
                                title={
                                  habit.attachedPet && petSpecies
                                    ? `${habit.attachedPet.nickname || petSpecies.name} (Lv.${petStage.level} ${petStage.rankTitle}) • Tap to manage`
                                    : "Bond a Companion Pet"
                                }
                                onClick={() => onOpenPetModal(habit)}
                                className="p-1 rounded-md bg-neu-bg shadow-neu-flat-sm active:shadow-neu-pressed text-neu-accent flex items-center justify-center"
                              >
                                {habit.attachedPet ? (
                                  <CompanionPetRenderer
                                    speciesId={habit.attachedPet.speciesId}
                                    longestStreak={petLongest}
                                    mood={petMood}
                                    size="mini"
                                    className="!w-5 !h-5"
                                  />
                                ) : (
                                  <PawPrint className="w-2.5 h-2.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="Edit Habit"
                                onClick={() => openEditModal(habit)}
                                className="p-1 rounded-md bg-neu-bg shadow-neu-flat-sm active:shadow-neu-pressed text-neu-muted hover:text-neu-accent"
                              >
                                <Edit2 className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete Habit"
                                onClick={() => setDeletingHabit(habit)}
                                className="p-1 rounded-md bg-neu-bg shadow-neu-flat-sm active:shadow-neu-pressed text-neu-muted hover:text-neu-danger"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Desktop Companion Pet + Edit/Delete Controls */}
                        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenPetModal(habit)}
                            title={
                              habit.attachedPet && petSpecies
                                ? `${habit.attachedPet.nickname || petSpecies.name} • Lv.${petStage.level} ${petStage.rankTitle} (${petMood}) — Click to switch/unbond`
                                : "Bond a Companion Pet to this habit"
                            }
                            className={cn(
                              "rounded-xl bg-neu-bg transition-all flex items-center justify-center cursor-pointer",
                              habit.attachedPet
                                ? "p-0.5 shadow-neu-flat-sm hover:scale-105"
                                : "p-1.5 shadow-neu-flat-sm active:shadow-neu-pressed text-neu-muted hover:text-neu-accent opacity-75 group-hover:opacity-100",
                            )}
                          >
                            {habit.attachedPet ? (
                              <CompanionPetRenderer
                                speciesId={habit.attachedPet.speciesId}
                                longestStreak={petLongest}
                                mood={petMood}
                                size="mini"
                              />
                            ) : (
                              <PawPrint className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              title="Edit Habit"
                              onClick={() => openEditModal(habit)}
                              className="p-1.5 rounded-lg bg-neu-bg shadow-neu-flat-sm active:shadow-neu-pressed text-neu-muted hover:text-neu-accent transition-all"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              title="Delete Habit"
                              onClick={() => setDeletingHabit(habit)}
                              className="p-1.5 rounded-lg bg-neu-bg shadow-neu-flat-sm active:shadow-neu-pressed text-neu-muted hover:text-neu-danger transition-all"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Date Grid Cells */}
                    {days.map((day) => {
                      const isDone = habit.logs[day.dateStr] === true;
                      const isFrozen = habit.frozenDates?.[day.dateStr] === true;
                      const canFreezeYesterday =
                        day.dateStr === yesterdayDateStr &&
                        !isDone &&
                        hadActiveStreakBeforeYesterday;

                      return (
                        <td
                          key={day.dateStr}
                          className={cn(
                            "px-1 sm:px-1.5 py-2 sm:py-2.5 text-center",
                            day.isToday && "bg-neu-accent/5",
                          )}
                        >
                          <button
                            disabled={
                              (!day.isToday && !canFreezeYesterday) || isDone
                            }
                            type="button"
                            onClick={() => {
                              if (canFreezeYesterday) {
                                onFreezeDate(
                                  habit,
                                  day.dateStr,
                                  yesterdayDateStr,
                                  dayBeforeYesterdayDateStr,
                                );
                                return;
                              }
                              onToggleDate(habit._id, day.dateStr);
                            }}
                            title={
                              isFrozen
                                ? `${habit.title} — Protected with Streak Freeze Shield ❄️`
                                : canFreezeYesterday
                                  ? `${habit.title} — Streak at risk! Tap to apply Streak Freeze Shield ❄️`
                                  : day.isToday
                                    ? `${habit.title} — Today: ${
                                        isDone ? "Completed" : "Mark Done"
                                      }`
                                    : `${habit.title} — ${day.dateStr} (${
                                        isDone ? "Completed" : "Locked"
                                      })`
                            }
                            className={cn(
                              "w-8 h-8 sm:w-7 sm:h-7 rounded-lg mx-auto flex items-center justify-center transition-all duration-200 outline-none",
                              !day.isToday &&
                                !canFreezeYesterday &&
                                !isFrozen &&
                                "opacity-50 cursor-not-allowed",
                              isFrozen
                                ? "bg-sky-500 text-white shadow-[0_0_8px_rgba(14,165,233,0.45)] scale-105 cursor-default"
                                : isDone
                                  ? "bg-neu-accent text-white shadow-[0_0_8px_rgba(79,70,229,0.45)] scale-105"
                                  : canFreezeYesterday
                                    ? "bg-sky-500/15 text-sky-500 shadow-neu-flat-sm hover:bg-sky-500/25 active:shadow-neu-pressed cursor-pointer"
                                    : cn(
                                        "bg-neu-bg shadow-neu-pressed-sm text-transparent",
                                        day.isToday &&
                                          "hover:shadow-neu-flat-sm hover:text-neu-accent/40",
                                      ),
                            )}
                          >
                            {isFrozen || canFreezeYesterday ? (
                              <Snowflake className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </NeuCard>

      {/* 1. Centered Edit Modal */}
      <NeuModal
        isOpen={Boolean(editingHabit)}
        onClose={() => setEditingHabit(null)}
        title={`Edit Habit (v${editingHabit?.version ?? 1})`}
      >
        {editingHabit && (
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
            <NeuInput
              label="Habit Name"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Habit title"
              required
            />

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <NeuInput
                  label="Daily Reminder Time"
                  type="time"
                  value={editReminderTime}
                  onChange={(e) => setEditReminderTime(e.target.value)}
                />
              </div>
              {editReminderTime && (
                <NeuButton
                  type="button"
                  size="sm"
                  onClick={() => setEditReminderTime("")}
                  className="h-[42px] px-3 text-neu-muted hover:text-neu-danger"
                  title="Remove daily reminder"
                >
                  Clear
                </NeuButton>
              )}
            </div>

            <NeuCategorySelect
              label="Category"
              value={editCategory}
              onChange={(cat) => setEditCategory(cat)}
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-black/5">
              <div className="flex items-center gap-3 justify-end w-full">
                <NeuButton
                  type="button"
                  size="sm"
                  onClick={() => setEditingHabit(null)}
                >
                  Cancel
                </NeuButton>
                <NeuButton
                  type="submit"
                  size="sm"
                  variant="primary"
                  disabled={isSaving}
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </NeuButton>
              </div>
            </div>
          </form>
        )}
      </NeuModal>

      {/* 2. Centered Delete Confirmation Modal */}
      <NeuModal
        isOpen={Boolean(deletingHabit)}
        onClose={() => setDeletingHabit(null)}
        title="Delete Habit"
      >
        {deletingHabit && (
          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-neu-bg shadow-neu-pressed-sm border border-neu-danger/20">
              <div className="w-9 h-9 rounded-xl bg-neu-danger/10 text-neu-danger flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="text-xs leading-relaxed text-neu-text">
                Are you sure you want to delete{" "}
                <span className="font-bold text-neu-dark">
                  &quot;{deletingHabit.title}&quot;
                </span>
                ? This will remove it from your active matrix tracker.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <NeuButton
                type="button"
                size="sm"
                onClick={() => setDeletingHabit(null)}
                disabled={isDeleting}
              >
                Cancel
              </NeuButton>
              <NeuButton
                type="button"
                size="sm"
                variant="danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </NeuButton>
            </div>
          </div>
        )}
      </NeuModal>
    </>
  );
};