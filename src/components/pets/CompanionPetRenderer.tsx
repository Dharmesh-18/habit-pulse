// src/components/pets/CompanionPetRenderer.tsx
import React, { useId } from "react";
import {
  getPetSpeciesMeta,
  getPetEvolutionStage,
  type PetMood,
} from "../../lib/pets";

interface CompanionPetRendererProps {
  speciesId: string;
  longestStreak: number;
  mood?: PetMood;
  size?: "mini" | "card" | "hero";
  className?: string;
}

export const CompanionPetRenderer: React.FC<CompanionPetRendererProps> = ({
  speciesId,
  longestStreak,
  mood = "neutral",
  size = "hero",
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const species = getPetSpeciesMeta(speciesId);
  const { current: stage } = getPetEvolutionStage(longestStreak);
  const lv = stage.level; // 0 .. 12

  const dimensionClass =
    size === "mini"
      ? "w-8 h-8"
      : size === "card"
        ? "w-20 h-20"
        : "w-28 h-28 sm:w-32 sm:h-32";

  const motionClass =
    mood === "happy"
      ? "animate-bounce"
      : mood === "sad"
        ? "translate-y-0.5 opacity-90"
        : "animate-pulse";

  // Progressive scale across 4 core body morphs (Hatchling -> Juvenile -> Prime -> Apex)
  const bodyScale =
    stage.bodyMorph === 1
      ? 0.88
      : stage.bodyMorph === 2
        ? 0.94
        : stage.bodyMorph === 3
          ? 1.0
          : 1.05;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${dimensionClass} ${className}`}
      style={{
        filter:
          lv >= 1
            ? `drop-shadow(0 6px 12px ${species.glowColor})`
            : "drop-shadow(0 4px 6px rgba(0,0,0,0.12))",
      }}
    >
      <svg
        viewBox="0 0 120 120"
        className={`w-full h-full overflow-visible transition-transform duration-500 ${motionClass}`}
        fill="none"
      >
        <defs>
          {/* 3D Claymorphic Sphere/Body Shading */}
          <radialGradient id={`bodyGrad-${uid}`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor={species.accentColor} />
            <stop offset="42%" stopColor={species.secondaryColor} />
            <stop offset="100%" stopColor={species.primaryColor} />
          </radialGradient>

          <radialGradient id={`bellyGrad-${uid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop
              offset="100%"
              stopColor={species.accentColor}
              stopOpacity="0.85"
            />
          </radialGradient>

          <linearGradient id={`goldGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>

          <linearGradient id={`prismGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="35%" stopColor="#c084fc" />
            <stop offset="70%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
        </defs>

        {/* LEVEL 12 (1000d): Prismatic Immortal Ascension Halo */}
        {lv >= 12 && (
          <g className="animate-spin" style={{ transformOrigin: "60px 60px", animationDuration: "14s" }}>
            <circle
              cx="60"
              cy="60"
              r="54"
              stroke={`url(#prismGrad-${uid})`}
              strokeWidth="2.5"
              strokeDasharray="8 6"
              opacity="0.85"
            />
            <circle cx="60" cy="6" r="3" fill="#fde047" />
            <circle cx="114" cy="60" r="3" fill="#38bdf8" />
            <circle cx="60" cy="114" r="3" fill="#f472b6" />
            <circle cx="6" cy="60" r="3" fill="#c084fc" />
          </g>
        )}

        {/* LEVEL 8 (100d): Rotating Elemental Ground Magic Circle */}
        {lv >= 8 && (
          <g opacity="0.85">
            <ellipse
              cx="60"
              cy="103"
              rx="38"
              ry="9"
              stroke={lv >= 12 ? `url(#prismGrad-${uid})` : species.primaryColor}
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <ellipse
              cx="60"
              cy="103"
              rx="28"
              ry="6"
              stroke={species.secondaryColor}
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Soft Ground Contact Shadow */}
        <ellipse
          cx="60"
          cy="103"
          rx={22 * bodyScale}
          ry="5"
          fill="rgba(15, 23, 42, 0.16)"
        />

        {/* Main Scalable Creature Rig */}
        <g
          style={{
            transform: `scale(${bodyScale}) ${mood === "sad" ? "translateY(3px)" : ""}`,
            transformOrigin: "60px 98px",
          }}
        >
          {/* LEVEL 6 (30d) & LEVEL 9 (200d): Spirit / Ascendant Wings */}
          {lv >= 6 && (
            <g opacity={lv >= 9 ? 0.96 : 0.85}>
              {/* Left Wing */}
              <path
                d={
                  lv >= 9
                    ? "M36 62 C12 42, 6 22, 22 18 C30 28, 36 36, 40 48 Z"
                    : "M38 64 C22 52, 18 38, 28 35 C34 42, 38 48, 41 56 Z"
                }
                fill={`url(#bodyGrad-${uid})`}
                stroke={species.accentColor}
                strokeWidth="1.5"
              />
              {/* Right Wing */}
              <path
                d={
                  lv >= 9
                    ? "M84 62 C108 42, 114 22, 98 18 C90 28, 84 36, 80 48 Z"
                    : "M82 64 C98 52, 102 38, 92 35 C86 42, 82 48, 79 56 Z"
                }
                fill={`url(#bodyGrad-${uid})`}
                stroke={species.accentColor}
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* LEVEL 4 (14d): Blazing Elemental Tail / Plume */}
          {lv >= 4 && (
            <g>
              <path
                d="M82 82 C98 78, 106 64, 98 52 C92 60, 86 66, 78 72 Z"
                fill={species.secondaryColor}
              />
              <circle
                cx="99"
                cy="52"
                r={lv >= 9 ? 7 : 5}
                fill={species.accentColor}
                opacity="0.9"
              />
            </g>
          )}

          {/* Species-Specific Ears / Shell / Back Details */}
          {speciesId === "aqua-turtle" && (
            <ellipse
              cx="60"
              cy="73"
              rx="29"
              ry="24"
              fill={species.primaryColor}
              stroke="#e0f2fe"
              strokeWidth="2.5"
            />
          )}

          {(speciesId === "aura-fox" || speciesId === "ignis-dragon") && (
            <>
              <polygon
                points="36,46 28,22 48,36"
                fill={`url(#bodyGrad-${uid})`}
              />
              <polygon
                points="84,46 92,22 72,36"
                fill={`url(#bodyGrad-${uid})`}
              />
            </>
          )}

          {speciesId === "volt-owl" && (
            <>
              <polygon points="35,40 27,25 45,33" fill="#fde047" />
              <polygon points="85,40 93,25 75,33" fill="#fde047" />
            </>
          )}

          {/* Solis Lion Mane (Grows dramatically at Lv.4+) */}
          {speciesId === "solis-lion" && (
            <circle
              cx="60"
              cy="56"
              r={lv >= 4 ? 33 : 28}
              fill="#d97706"
              stroke="#fbbf24"
              strokeWidth="2"
            />
          )}

          {/* Core 3D Clay Body */}
          <ellipse
            cx="60"
            cy="74"
            rx="23"
            ry="22"
            fill={`url(#bodyGrad-${uid})`}
          />

          {/* Belly Patch */}
          <ellipse
            cx="60"
            cy="76"
            rx="14"
            ry="14"
            fill={`url(#bellyGrad-${uid})`}
          />

          {/* LEVEL 1 (1d): Inner Elemental Core Crystal Glow */}
          {lv >= 1 && (
            <polygon
              points="60,68 65,75 60,82 55,75"
              fill={lv >= 12 ? `url(#prismGrad-${uid})` : species.primaryColor}
              stroke="#ffffff"
              strokeWidth="1.2"
            />
          )}

          {/* LEVEL 5 (21d): Ancient Rune Collar */}
          {lv >= 5 && (
            <g>
              <path
                d="M42 61 Q60 68 78 61"
                stroke={`url(#goldGrad-${uid})`}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle
                cx="60"
                cy="65"
                r="3.5"
                fill="#ffffff"
                stroke="#b45309"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Cute Clay Feet */}
          <ellipse cx="48" cy="94" rx="7" ry="4.5" fill={species.primaryColor} />
          <ellipse cx="72" cy="94" rx="7" ry="4.5" fill={species.primaryColor} />

          {/* 3D Clay Head */}
          <circle
            cx="60"
            cy="49"
            r="22"
            fill={`url(#bodyGrad-${uid})`}
          />

          {/* Specular 3D Clay Shine Highlight */}
          <ellipse
            cx="51"
            cy="36"
            rx="6"
            ry="3"
            transform="rotate(-22 51 36)"
            fill="#ffffff"
            opacity="0.45"
          />

          {/* LEVEL 3 (7d): Forehead Horns / Elemental Crest */}
          {lv >= 3 && (
            <g>
              <polygon
                points="46,31 41,17 52,28"
                fill={`url(#goldGrad-${uid})`}
              />
              <polygon
                points="74,31 79,17 68,28"
                fill={`url(#goldGrad-${uid})`}
              />
            </g>
          )}

          {/* LEVEL 10 (365d): Celestial Apex Crown */}
          {lv >= 10 && (
            <g>
              <polygon
                points="48,26 52,14 60,21 68,14 72,26"
                fill={`url(#goldGrad-${uid})`}
                stroke="#ffffff"
                strokeWidth="1"
              />
              <circle cx="60" cy="13" r="2.2" fill="#38bdf8" />
            </g>
          )}

          {/* LEVEL 2 (3d): Energy Cheek Sparks */}
          {lv >= 2 && (
            <g opacity="0.9">
              <circle cx="42" cy="53" r="3.2" fill={species.accentColor} />
              <circle cx="78" cy="53" r="3.2" fill={species.accentColor} />
            </g>
          )}

          {/* Dynamic Facial Expressions: Happy / Neutral / Sad */}
          {mood === "happy" ? (
            <g>
              {/* Happy Curved Eyes (^ ^) */}
              <path
                d="M47 48 Q51 43 55 48"
                stroke="#1e293b"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M65 48 Q69 43 73 48"
                stroke="#1e293b"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Joyful Smile */}
              <path
                d="M55 54 Q60 60 65 54 Z"
                fill="#fb7185"
                stroke="#1e293b"
                strokeWidth="1.8"
              />
            </g>
          ) : mood === "sad" ? (
            <g>
              {/* Droopy Sad Eyes */}
              <circle cx="51" cy="49" r="3.2" fill="#1e293b" />
              <circle cx="69" cy="49" r="3.2" fill="#1e293b" />
              <path
                d="M46 44 L55 46"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M74 44 L65 46"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Sad Frown + Tiny Tear */}
              <path
                d="M55 58 Q60 54 65 58"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M74 52 C76 55, 76 58, 74 58 C72 58, 72 55, 74 52 Z"
                fill="#38bdf8"
              />
            </g>
          ) : (
            <g>
              {/* Crisp Glossy Eyes */}
              <circle cx="51" cy="48" r="3.6" fill="#1e293b" />
              <circle cx="50" cy="46.8" r="1.3" fill="#ffffff" />
              <circle cx="69" cy="48" r="3.6" fill="#1e293b" />
              <circle cx="68" cy="46.8" r="1.3" fill="#ffffff" />
              {/* Cute Cat/Pet Mouth */}
              <path
                d="M56 54 Q60 57 64 54"
                stroke="#1e293b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* LEVEL 7 (50d): Signature Elemental Breath / Roar / Spirit Orbs */}
          {lv >= 7 && (
            <g>
              {speciesId === "ignis-dragon" && (
                <path
                  d="M66 56 C78 52, 92 46, 104 42 C96 54, 84 60, 68 58 Z"
                  fill="#f97316"
                  opacity="0.88"
                />
              )}
              {speciesId === "solis-lion" && (
                <circle
                  cx="60"
                  cy="54"
                  r="36"
                  stroke="#fbbf24"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  opacity="0.85"
                />
              )}
              {speciesId !== "ignis-dragon" && speciesId !== "solis-lion" && (
                <>
                  <circle cx="24" cy="46" r="3.5" fill={species.accentColor} />
                  <circle cx="96" cy="46" r="3.5" fill={species.accentColor} />
                </>
              )}
            </g>
          )}

          {/* LEVEL 11 (500d): Orbiting Elemental Titan Relics */}
          {lv >= 11 && (
            <g>
              <polygon
                points="18,24 22,30 18,36 14,30"
                fill="#fde047"
                stroke="#ffffff"
                strokeWidth="1"
              />
              <polygon
                points="102,24 106,30 102,36 98,30"
                fill="#fde047"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};