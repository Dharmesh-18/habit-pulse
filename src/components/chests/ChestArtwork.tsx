// src/components/chests/ChestArtwork.tsx
import React, { useId } from "react";
import { CHEST_TIER_CONFIG, type ChestTier } from "../../lib/chests";

interface ChestArtworkProps {
  tier: ChestTier;
  isOpen?: boolean;
  isShaking?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const ChestArtwork: React.FC<ChestArtworkProps> = ({
  tier,
  isOpen = false,
  isShaking = false,
  size = "md",
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const meta = CHEST_TIER_CONFIG[tier];

  const sizeClass =
    size === "sm"
      ? "w-11 h-11"
      : size === "md"
        ? "w-20 h-20"
        : "w-32 h-32 sm:w-36 sm:h-36";

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${
        isShaking ? "animate-bounce" : ""
      } ${className}`}
      style={{
        filter: `drop-shadow(0 8px 14px ${meta.glowColor})`,
      }}
    >
      <svg viewBox="0 0 120 110" className="w-full h-full overflow-visible" fill="none">
        <defs>
          <linearGradient id={`chestBody-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.secondaryColor} />
            <stop offset="100%" stopColor={meta.primaryColor} />
          </linearGradient>

          <linearGradient id={`chestTrim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={meta.trimColor} />
            <stop offset="55%" stopColor={meta.secondaryColor} />
            <stop offset="100%" stopColor={meta.primaryColor} />
          </linearGradient>

          <radialGradient id={`burstGlow-${uid}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="45%" stopColor={meta.trimColor} stopOpacity="0.7" />
            <stop offset="100%" stopColor={meta.secondaryColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground Shadow */}
        <ellipse cx="60" cy="98" rx="40" ry="7" fill="rgba(15, 23, 42, 0.18)" />

        {/* Radiant Light Burst when Opened */}
        {isOpen && (
          <g>
            <circle cx="60" cy="52" r="46" fill={`url(#burstGlow-${uid})`} />
            <polygon
              points="60,6 66,46 108,34 70,56 96,90 60,64 24,90 50,56 12,34 54,46"
              fill={meta.trimColor}
              opacity="0.45"
            />
          </g>
        )}

        {/* Chest Base Box */}
        <rect
          x="22"
          y="50"
          width="76"
          height="42"
          rx="9"
          fill={`url(#chestBody-${uid})`}
          stroke={meta.trimColor}
          strokeWidth="2.5"
        />

        {/* Vertical Metallic Straps on Base */}
        <rect x="30" y="50" width="7" height="42" fill={`url(#chestTrim-${uid})`} />
        <rect x="83" y="50" width="7" height="42" fill={`url(#chestTrim-${uid})`} />

        {/* Inner Glow Slot when Lid Opens */}
        {isOpen && (
          <rect
            x="27"
            y="45"
            width="66"
            height="12"
            rx="4"
            fill="#fef9c3"
          />
        )}

        {/* Chest Lid (Tilts upward when isOpen === true) */}
        <g
          style={{
            transform: isOpen
              ? "translateY(-16px) rotate(-14deg)"
              : "translateY(0px) rotate(0deg)",
            transformOrigin: "26px 50px",
            transition: "transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <path
            d="M20 50 C20 30, 34 22, 60 22 C86 22, 100 30, 100 50 Z"
            fill={`url(#chestBody-${uid})`}
            stroke={meta.trimColor}
            strokeWidth="2.5"
          />
          {/* Lid Trim Straps */}
          <path
            d="M30 50 C30 33, 36 25, 37 23 L37 50 Z"
            fill={`url(#chestTrim-${uid})`}
          />
          <path
            d="M83 50 L83 23 C84 25, 90 33, 90 50 Z"
            fill={`url(#chestTrim-${uid})`}
          />
          {/* Top Rim Bar */}
          <rect
            x="19"
            y="46"
            width="82"
            height="7"
            rx="3.5"
            fill={`url(#chestTrim-${uid})`}
          />

          {/* Center Lock Emblem / Gem */}
          <rect
            x="51"
            y="42"
            width="18"
            height="20"
            rx="5"
            fill={`url(#chestTrim-${uid})`}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          {tier === "diamond" || tier === "platinum" ? (
            <polygon
              points="60,46 65,52 60,58 55,52"
              fill={tier === "platinum" ? "#f0abfc" : "#38bdf8"}
              stroke="#ffffff"
              strokeWidth="1"
            />
          ) : (
            <circle cx="60" cy="52" r="3.2" fill="#1e293b" />
          )}
        </g>

        {/* Corner Rivets */}
        <circle cx="26" cy="86" r="2" fill={meta.trimColor} />
        <circle cx="94" cy="86" r="2" fill={meta.trimColor} />
      </svg>
    </div>
  );
};