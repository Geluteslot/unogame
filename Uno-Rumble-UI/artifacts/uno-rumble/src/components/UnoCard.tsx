/**
 * UnoCard.tsx — Authentic UNO Card Design
 *
 * Matches real physical UNO cards:
 *  • Solid bright color background per suit
 *  • White solid oval in center (slightly rotated)
 *  • Number / symbol rendered in CARD COLOR inside the white oval
 *  • Skip  → circle with diagonal slash (⊘ style SVG)
 *  • Rev   → two circular arrows SVG
 *  • +2    → "+2" large bold + two card silhouettes
 *  • Wild  → four colored quadrants (red/blue/green/yellow)
 *  • +4    → four card silhouettes + "+4" text
 *  • Playable cards pulse with matching glow
 */

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// ── Public types ──────────────────────────────────────────────────────────────
export type CardColor = "red" | "blue" | "green" | "yellow" | "black";
export type CardValue =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "+2" | "+4" | "Skip" | "Rev" | "Wild";

// ── Per-color design tokens ───────────────────────────────────────────────────
const COLOR_BG: Record<CardColor, string> = {
  red:    "bg-red-500",
  blue:   "bg-blue-500",
  green:  "bg-green-500",
  yellow: "bg-yellow-400",
  black:  "bg-gray-950",
};

// Text color used INSIDE the white oval (matches card background)
const COLOR_TEXT: Record<CardColor, string> = {
  red:    "#dc2626",
  blue:   "#1d4ed8",
  green:  "#15803d",
  yellow: "#a16207",
  black:  "#111827",
};

const GLOW_COLOR: Record<CardColor, string> = {
  red:    "239,68,68",
  blue:   "59,130,246",
  green:  "34,197,94",
  yellow: "250,204,21",
  black:  "139,92,246",
};

// ── SVG Symbols ───────────────────────────────────────────────────────────────

/** Skip — circle with diagonal slash, like a "no entry" sign */
function SkipSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
      <circle cx="50" cy="50" r="38" stroke={color} strokeWidth="14" />
      <line x1="22" y1="78" x2="78" y2="22" stroke={color} strokeWidth="14" strokeLinecap="round" />
    </svg>
  );
}

/** Reverse — two half-circle arrows, one CW and one CCW */
function ReverseSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
      {/* Top arrow — points right */}
      <path
        d="M 20 35 A 28 28 0 0 1 80 35"
        stroke={color} strokeWidth="12" strokeLinecap="round"
      />
      <polygon points="78,22 88,40 68,40" fill={color} />
      {/* Bottom arrow — points left */}
      <path
        d="M 80 65 A 28 28 0 0 1 20 65"
        stroke={color} strokeWidth="12" strokeLinecap="round"
      />
      <polygon points="22,78 12,60 32,60" fill={color} />
    </svg>
  );
}

/** DrawTwo — two overlapping card outlines with +2 label */
function DrawTwoSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 100 110" className="w-full h-full" fill="none">
      {/* Back card */}
      <rect x="28" y="10" width="38" height="56" rx="5" fill={color} opacity="0.55" />
      {/* Front card */}
      <rect x="34" y="22" width="38" height="56" rx="5" fill={color} />
      {/* +2 label */}
      <text x="53" y="61" textAnchor="middle" fontSize="26" fontWeight="900"
        fontFamily="Arial,sans-serif" fill="white">+2</text>
    </svg>
  );
}

/**
 * Wild — four colored quadrants inside an oval.
 * Uses CSS overflow:hidden + border-radius to avoid SVG clipPath ID conflicts.
 */
function WildOval() {
  return (
    <div
      className="relative w-[62%] h-[72%] overflow-hidden -rotate-[15deg] flex-shrink-0"
      style={{
        borderRadius: "45%",
        boxShadow: "0 2px 8px rgba(0,0,0,0.3), inset 0 1px 3px rgba(255,255,255,0.3)",
        border: "2.5px solid rgba(255,255,255,0.7)",
      }}
    >
      {/* Four color quadrants */}
      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
        <div className="bg-red-500" />
        <div className="bg-blue-600" />
        <div className="bg-yellow-400" />
        <div className="bg-green-500" />
      </div>
      {/* Divider cross */}
      <div className="absolute inset-0 flex items-center pointer-events-none">
        <div className="w-full h-[2.5px] bg-white/70" />
      </div>
      <div className="absolute inset-0 flex justify-center pointer-events-none">
        <div className="w-[2.5px] h-full bg-white/70" />
      </div>
    </div>
  );
}

/** Wild Draw Four — four mini colored cards + "+4" text */
function DrawFourSVG() {
  const colors = ["#ef4444", "#facc15", "#3b82f6", "#22c55e"];
  const offsets = [0, 8, 16, 24];
  return (
    <svg viewBox="0 0 110 100" className="w-full h-full">
      {/* Stacked mini cards */}
      {colors.map((c, i) => (
        <rect key={i} x={offsets[i] + 4} y={offsets[i]} width="55" height="72" rx="5"
          fill={c} stroke="white" strokeWidth="2" />
      ))}
      {/* +4 text on top card */}
      <text x="58" y="50" textAnchor="middle" fontSize="28" fontWeight="900"
        fontFamily="Arial,sans-serif" fill="white"
        style={{ textShadow: "1px 1px 0 #000" }}>
        +4
      </text>
    </svg>
  );
}

// ── Corner indicator ──────────────────────────────────────────────────────────
function CornerValue({ value, flip, color }: { value: string; flip?: boolean; color: string }) {
  const display = value === "Rev" ? "↺" : value === "Skip" ? "⊘" : value;
  return (
    <span
      className={cn(
        "absolute font-black leading-none select-none",
        "text-sm md:text-base",
        flip ? "bottom-1 right-1.5 rotate-180" : "top-1 left-1.5"
      )}
      style={{ color, textShadow: "0 1px 2px rgba(0,0,0,0.25)" }}
    >
      {display}
    </span>
  );
}

// ── Card face content ─────────────────────────────────────────────────────────
function CardCenter({ color, value }: { color: CardColor; value: CardValue }) {
  const textColor = COLOR_TEXT[color];

  // Wild cards: 4-color oval (no white bg, use WildOval)
  if (value === "Wild") return <WildOval />;
  if (value === "+4")   return <DrawFourSVG />;

  // ── White oval container ──────────────────────────────────────────────────
  return (
    <div
      className="w-[62%] h-[72%] rounded-[45%] flex items-center justify-center bg-white -rotate-[15deg]"
      style={{ boxShadow: "inset 0 2px 6px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.15)" }}
    >
      {/* Inner content — rotate back to read */}
      <div className="rotate-[15deg] w-full h-full flex items-center justify-center">
        {value === "Skip" && (
          <div className="w-[65%] h-[65%]"><SkipSVG color={textColor} /></div>
        )}
        {value === "Rev" && (
          <div className="w-[72%] h-[72%]"><ReverseSVG color={textColor} /></div>
        )}
        {value === "+2" && (
          <div className="w-[72%] h-[82%]"><DrawTwoSVG color={textColor} /></div>
        )}
        {/* Numbers 0–9 */}
        {!["Skip", "Rev", "+2"].includes(value) && (
          <span
            className="font-black leading-none tracking-tight"
            style={{
              color: textColor,
              fontSize: "clamp(2rem,6vw,3.2rem)",
              textShadow: "1px 2px 0 rgba(0,0,0,0.15)",
            }}
          >
            {value}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface UnoCardProps {
  color: CardColor;
  value: CardValue;
  isPlayable?: boolean;
  onClick?: () => void;
  className?: string;
  isBack?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD BACK
// ─────────────────────────────────────────────────────────────────────────────
function CardBack({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative w-20 h-32 md:w-24 md:h-36 rounded-xl border-[3px] border-white flex-shrink-0 overflow-hidden",
        "bg-black shadow-[0_4px_18px_rgba(0,0,0,0.55)]",
        className
      )}
    >
      {/* Red/black wavy diagonal pattern */}
      <div className="absolute inset-0 bg-red-700">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 80 128" preserveAspectRatio="none">
          {/* Diagonal stripes */}
          {Array.from({ length: 20 }).map((_, i) => (
            <line key={i}
              x1={-40 + i * 16} y1="0" x2={-40 + i * 16 + 80} y2="128"
              stroke="rgba(0,0,0,0.35)" strokeWidth="8"
            />
          ))}
        </svg>
      </div>
      {/* Black border frame */}
      <div className="absolute inset-[6px] rounded-lg border-[3px] border-black/50" />
      {/* Center UNO oval */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-10 h-16 rounded-full bg-black flex items-center justify-center -rotate-12 border-2 border-white/80 shadow-lg">
          <span className="text-white font-black text-xs tracking-tight rotate-12 select-none">UNO</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN CARD
// ─────────────────────────────────────────────────────────────────────────────
export function UnoCard({ color, value, isPlayable = false, onClick, className, isBack = false }: UnoCardProps) {
  if (isBack) return <CardBack className={className} />;

  const glow = GLOW_COLOR[color];
  const isWild = value === "Wild" || value === "+4";

  const cornerVal = value === "Rev" ? "↺" : value === "Skip" ? "⊘" : value;
  const cornerColor = isWild ? "white" : "white";

  return (
    <motion.div
      whileHover={isPlayable ? { y: -20, scale: 1.08 } : {}}
      whileTap={isPlayable ? { scale: 0.91, y: -6 } : {}}
      animate={
        isPlayable
          ? {
              y: [0, -5, 0],
              boxShadow: [
                `0 4px 18px rgba(${glow},0.4)`,
                `0 10px 36px 6px rgba(${glow},0.85)`,
                `0 4px 18px rgba(${glow},0.4)`,
              ],
            }
          : { y: 0, boxShadow: `0 4px 14px rgba(0,0,0,0.4)` }
      }
      transition={
        isPlayable
          ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
          : { duration: 0.3 }
      }
      onClick={isPlayable ? onClick : undefined}
      className={cn(
        // Size
        "relative w-20 h-32 md:w-28 md:h-40",
        // Shape & border
        "rounded-xl border-[4px] border-white",
        // Background color
        COLOR_BG[color],
        // Layout
        "flex items-center justify-center flex-shrink-0 overflow-hidden",
        // Cursor
        isPlayable ? "cursor-pointer" : "cursor-default",
        className
      )}
    >
      {/* Subtle inner shadow / depth */}
      <div className="absolute inset-[3px] rounded-[10px] border border-white/25 pointer-events-none" />

      {/* Top-left gloss shine */}
      <div
        className="absolute inset-0 pointer-events-none rounded-xl"
        style={{
          background:
            "linear-gradient(140deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 35%, transparent 55%)",
        }}
      />

      {/* Center face content */}
      <CardCenter color={color} value={value} />

      {/* Corner indicators */}
      <CornerValue value={cornerVal} color={cornerColor} />
      <CornerValue value={cornerVal} color={cornerColor} flip />

      {/* Playable sparkle dot */}
      {isPlayable && (
        <motion.div
          className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-yellow-300 z-20 border border-yellow-400"
          animate={{ scale: [1, 1.7, 1] }}
          transition={{ repeat: Infinity, duration: 0.7 }}
          style={{ boxShadow: "0 0 12px 3px rgba(250,204,21,1)" }}
        />
      )}
    </motion.div>
  );
}
