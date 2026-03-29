/**
 * UnoCard.tsx  — Enhanced visual design
 * Gradient colors, gloss overlay, animated glow for playable cards,
 * rich special-card symbols, better back design
 */

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type CardColor = "red" | "blue" | "green" | "yellow" | "black";
export type CardValue =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "+2" | "+4" | "Skip" | "Rev" | "Wild";

// ── Human-readable symbols for special values ─────────────────────────────────
const VALUE_DISPLAY: Partial<Record<CardValue, string>> = {
  Skip: "⊘",
  Rev:  "↺",
  Wild: "★",
  "+2": "+2",
  "+4": "+4",
};

// ── Color themes ──────────────────────────────────────────────────────────────
const COLOR_GRADIENT: Record<CardColor, string> = {
  red:    "bg-gradient-to-br from-red-400 via-red-500 to-red-800",
  blue:   "bg-gradient-to-br from-blue-400 via-blue-500 to-blue-800",
  green:  "bg-gradient-to-br from-emerald-400 via-green-500 to-green-800",
  yellow: "bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600",
  black:  "bg-gradient-to-br from-violet-600 via-gray-800 to-gray-950",
};

const GLOW_RGBA: Record<CardColor, string> = {
  red:    "239,68,68",
  blue:   "59,130,246",
  green:  "34,197,94",
  yellow: "250,204,21",
  black:  "139,92,246",
};

// ── Props ─────────────────────────────────────────────────────────────────────
interface UnoCardProps {
  color: CardColor;
  value: CardValue;
  isPlayable?: boolean;
  onClick?: () => void;
  className?: string;
  isBack?: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────
export function UnoCard({
  color,
  value,
  isPlayable = false,
  onClick,
  className,
  isBack = false,
}: UnoCardProps) {
  const display = VALUE_DISPLAY[value] ?? value;
  const glow    = GLOW_RGBA[color];

  // ── CARD BACK ────────────────────────────────────────────────────────────────
  if (isBack) {
    return (
      <div
        className={cn(
          "relative w-20 h-32 md:w-24 md:h-36 rounded-xl border-[3px] border-white",
          "bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950",
          "flex items-center justify-center flex-shrink-0 overflow-hidden",
          "shadow-[0_6px_24px_rgba(0,0,0,0.6)]",
          className
        )}
      >
        {/* Diagonal stripe pattern */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg,rgba(255,255,255,0.8) 0,rgba(255,255,255,0.8) 1px,transparent 1px,transparent 9px)",
          }}
        />
        {/* Center UNO oval */}
        <div className="relative w-14 h-20 rounded-full border-2 border-white/70 flex items-center justify-center -rotate-12 bg-primary shadow-[0_0_20px_rgba(255,0,127,0.5)]">
          <span className="text-lg font-display text-white tracking-tighter drop-shadow-md rotate-12">
            UNO
          </span>
        </div>
        {/* Top-left / bottom-right mini dots */}
        <span className="absolute top-1.5 left-2 text-[9px] text-white/50 font-display">●</span>
        <span className="absolute bottom-1.5 right-2 text-[9px] text-white/50 font-display rotate-180">●</span>
        {/* Gloss */}
        <div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ background: "linear-gradient(135deg,rgba(255,255,255,0.15) 0%,transparent 50%)" }}
        />
      </div>
    );
  }

  // ── CARD FACE ────────────────────────────────────────────────────────────────
  // Playable cards pulse with a glow animation
  const playableAnimate = isPlayable
    ? {
        y: [0, -5, 0],
        boxShadow: [
          `0 6px 20px rgba(${glow},0.45)`,
          `0 10px 36px 6px rgba(${glow},0.85)`,
          `0 6px 20px rgba(${glow},0.45)`,
        ],
      }
    : {
        y: 0,
        boxShadow: `0 4px 14px rgba(0,0,0,0.45)`,
      };

  return (
    <motion.div
      whileHover={isPlayable ? { y: -18, scale: 1.08 } : {}}
      whileTap={isPlayable ? { scale: 0.92, y: -6 } : {}}
      animate={playableAnimate}
      transition={
        isPlayable
          ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
          : { duration: 0.3 }
      }
      onClick={isPlayable ? onClick : undefined}
      className={cn(
        "relative w-20 h-32 md:w-28 md:h-40 rounded-xl border-[4px] border-white",
        "flex items-center justify-center flex-shrink-0 overflow-hidden",
        COLOR_GRADIENT[color],
        isPlayable ? "cursor-pointer" : "cursor-not-allowed",
        className
      )}
    >
      {/* Gloss overlay (top-left diagonal shine) */}
      <div
        className="absolute inset-0 rounded-xl pointer-events-none z-10"
        style={{
          background:
            "linear-gradient(135deg,rgba(255,255,255,0.30) 0%,rgba(255,255,255,0.06) 40%,transparent 60%)",
        }}
      />

      {/* Center oval */}
      <div className="w-[60%] h-[72%] rounded-[40%] border-[2.5px] border-white/90 flex items-center justify-center -rotate-12 bg-white/15 shadow-inner z-0">
        <span
          className={cn(
            "font-display text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] tracking-tight",
            // Bigger for single digits, smaller for long strings
            value.length === 1
              ? "text-4xl md:text-5xl"
              : value.length === 2
              ? "text-3xl md:text-4xl"
              : "text-2xl md:text-3xl",
          )}
          style={{
            // Slight rotation to match oval tilt
            transform: "rotate(12deg)",
            textShadow: "1px 2px 0 rgba(0,0,0,0.6),-1px -1px 0 rgba(0,0,0,0.3)",
          }}
        >
          {display}
        </span>
      </div>

      {/* Corner indicators */}
      <span className="absolute top-1.5 left-2 text-xs md:text-sm font-display text-white drop-shadow z-10 leading-none">
        {display}
      </span>
      <span className="absolute bottom-1.5 right-2 text-xs md:text-sm font-display text-white drop-shadow rotate-180 z-10 leading-none">
        {display}
      </span>

      {/* Playable sparkle corner dot */}
      {isPlayable && (
        <motion.div
          className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-yellow-300 z-20"
          animate={{ scale: [1, 1.6, 1] }}
          transition={{ repeat: Infinity, duration: 0.75 }}
          style={{ boxShadow: "0 0 10px 3px rgba(250,204,21,0.9)" }}
        />
      )}
    </motion.div>
  );
}
