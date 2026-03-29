/**
 * gameplay.tsx — Enhanced Visual & Animation Edition
 *
 * VISUAL LAYERS:
 *  GameBackground   → Dynamic colorful bg with orbs + particles
 *  EffectOverlay    → Dramatic special-card animations (Skip/Rev/+2/+4/Wild)
 *  OpponentHand     → Larger, vibrant, animated opponent panels
 *  ColorPicker      → Glassy color selection modal
 *  Gameplay (main)  → Full game with all visual enhancements
 *
 * MECHANICS: unchanged from base implementation
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { UnoCard } from "@/components/UnoCard";
import type { CardColor } from "@/components/UnoCard";
import { NeonButton } from "@/components/NeonElements";
import { cn } from "@/lib/utils";
import {
  Card,
  Player,
  GameState,
  ActiveEffect,
  isValidPlay,
  nextIdx,
  drawCards,
  chooseBotPlay,
  chooseBotColor,
  initGame,
} from "@/lib/uno-engine";

// ─────────────────────────────────────────────────────────────────────────────
// SOUND EFFECTS
// ─────────────────────────────────────────────────────────────────────────────
function playSound(type: "play" | "draw" | "special" | "win" | "lose") {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const cfgs: Record<string, [number, OscillatorType, number, number]> = {
      play:    [440, "sine",     0.12, 0.25],
      draw:    [260, "triangle", 0.10, 0.18],
      special: [660, "square",   0.22, 0.18],
      win:     [880, "sine",     0.50, 0.30],
      lose:    [220, "triangle", 0.40, 0.20],
    };
    const [freq, shape, dur, vol] = cfgs[type];
    o.type = shape; o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (type === "win") o.frequency.linearRampToValueAtTime(1320, ctx.currentTime + 0.3);
    if (type === "lose") o.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.35);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* silent */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// THEME — colors react to the active Uno color
// ─────────────────────────────────────────────────────────────────────────────
const COLOR_THEME: Record<CardColor, {
  bg: string; orb1: string; orb2: string;
  particle: string; accent: string; textAccent: string;
}> = {
  red:    { bg: "#1a0406", orb1: "#c0392b", orb2: "#e74c3c", particle: "#ff6b6b", accent: "rgba(239,68,68,0.6)",  textAccent: "#ff4444" },
  blue:   { bg: "#04091a", orb1: "#1a5c8a", orb2: "#2980b9", particle: "#74b9ff", accent: "rgba(59,130,246,0.6)", textAccent: "#4488ff" },
  green:  { bg: "#041a08", orb1: "#1e8449", orb2: "#27ae60", particle: "#55efc4", accent: "rgba(34,197,94,0.6)",  textAccent: "#22dd77" },
  yellow: { bg: "#1a0f03", orb1: "#d35400", orb2: "#f39c12", particle: "#fdcb6e", accent: "rgba(250,204,21,0.6)", textAccent: "#ffd700" },
  black:  { bg: "#06051a", orb1: "#6c3483", orb2: "#8e44ad", particle: "#a29bfe", accent: "rgba(139,92,246,0.6)", textAccent: "#bb99ff" },
};

// ─────────────────────────────────────────────────────────────────────────────
// GAME BACKGROUND — reactive gradient + floating orbs + particles
// ─────────────────────────────────────────────────────────────────────────────
const PARTICLE_COUNT = 24;
const PARTICLE_CONFIGS = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  x: `${(i * 4.2 + 1) % 100}%`,
  size: i % 4 === 0 ? 7 : i % 3 === 0 ? 5 : 3,
  delay: (i * 0.31) % 8,
  dur: 7 + (i % 5) * 1.8,
  drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 6) * 8),
}));

function GameBackground({ color }: { color: CardColor }) {
  const t = COLOR_THEME[color];
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Base bg */}
      <motion.div
        className="absolute inset-0 transition-colors duration-1000"
        animate={{ backgroundColor: t.bg }}
        transition={{ duration: 1.2 }}
      />
      {/* Orb 1 — large slow mover */}
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[130px]"
        animate={{
          backgroundColor: [t.orb1, t.orb2, t.orb1],
          x: ["-10%", "8%", "-10%"],
          y: ["-15%", "25%", "-15%"],
          scale: [1, 1.25, 1],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        style={{ top: 0, left: 0, opacity: 0.45 }}
      />
      {/* Orb 2 — bottom-right */}
      <motion.div
        className="absolute w-[380px] h-[380px] rounded-full blur-[100px]"
        animate={{
          backgroundColor: [t.orb2, t.orb1, t.orb2],
          x: ["75%", "55%", "75%"],
          y: ["55%", "20%", "55%"],
          scale: [1, 1.3, 1],
        }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        style={{ opacity: 0.40 }}
      />
      {/* Orb 3 — small accent, center */}
      <motion.div
        className="absolute w-[200px] h-[200px] rounded-full blur-[70px]"
        animate={{
          x: ["40%", "50%", "40%"],
          y: ["30%", "50%", "30%"],
          opacity: [0.25, 0.45, 0.25],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        style={{ backgroundColor: t.orb1 }}
      />
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.12) 1px,transparent 1px)," +
            "linear-gradient(90deg,rgba(255,255,255,0.12) 1px,transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      {/* Rising particles */}
      {PARTICLE_CONFIGS.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: t.particle,
            boxShadow: `0 0 ${p.size * 2}px ${t.particle}`,
            left: p.x,
            bottom: "-10px",
          }}
          animate={{
            y: [0, -(620 + (i % 5) * 80)],
            x: [0, p.drift],
            opacity: [0, 0.8, 0.5, 0],
            scale: [1, 1.3, 0.8, 0],
          }}
          transition={{
            duration: p.dur,
            repeat: Infinity,
            ease: "easeOut",
            delay: p.delay,
          }}
        />
      ))}
      {/* Shimmer sweep */}
      <motion.div
        animate={{ x: ["-120%", "220%"] }}
        transition={{ duration: 6, repeat: Infinity, repeatDelay: 5, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.05) 50%,transparent 60%)",
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EFFECT OVERLAY — dramatic card effect animations
// ─────────────────────────────────────────────────────────────────────────────
function EffectOverlay({ effect }: { effect: ActiveEffect }) {
  const colorMap: Record<string, string> = {
    red: "#ef4444", blue: "#3b82f6", green: "#22c55e", yellow: "#facc15", black: "#a78bfa",
  };
  const effectColor = effect.color ? colorMap[effect.color] : "#facc15";

  const content = {
    skip: (
      <div className="flex flex-col items-center gap-3">
        <motion.div
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: [0, 1.4, 1], rotate: [-90, 20, 0] }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="text-8xl select-none"
        >
          ⛔
        </motion.div>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-display text-white tracking-widest uppercase"
        >
          {effect.targetName} Dilewati!
        </motion.p>
      </div>
    ),
    reverse: (
      <div className="flex flex-col items-center gap-3">
        <motion.div
          initial={{ scale: 0, rotate: 0 }}
          animate={{ scale: [0, 1.5, 1], rotate: [0, 720] }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="text-9xl select-none"
        >
          🔄
        </motion.div>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-display text-white tracking-widest uppercase"
        >
          Arah Dibalik!
        </motion.p>
      </div>
    ),
    draw2: (
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-2">
          {[0, 1].map(i => (
            <motion.div
              key={i}
              initial={{ y: -80, opacity: 0, rotate: -20 + i * 40 }}
              animate={{ y: 0, opacity: 1, rotate: -8 + i * 16 }}
              transition={{ delay: i * 0.15, type: "spring", stiffness: 280, damping: 22 }}
            >
              <UnoCard color="red" value="0" isBack />
            </motion.div>
          ))}
        </div>
        <motion.p
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          transition={{ delay: 0.3, type: "spring" }}
          className="text-4xl font-display text-yellow-300 tracking-widest"
          style={{ textShadow: "0 0 20px rgba(250,204,21,0.8)" }}
        >
          +2! {effect.targetName} Ambil 2!
        </motion.p>
      </div>
    ),
    draw4: (
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-1">
          {[0, 1, 2, 3].map(i => (
            <motion.div
              key={i}
              initial={{ y: -100, opacity: 0, rotate: -30 + i * 20 }}
              animate={{ y: 0, opacity: 1, rotate: -12 + i * 8 }}
              transition={{ delay: i * 0.1, type: "spring", stiffness: 260, damping: 20 }}
              className="scale-75"
            >
              <UnoCard color="black" value="+4" isBack />
            </motion.div>
          ))}
        </div>
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: [0, 1.4, 1], rotate: 0 }}
          transition={{ delay: 0.45, type: "spring" }}
          style={{ textShadow: `0 0 30px ${effectColor}` }}
          className="text-3xl md:text-4xl font-display tracking-widest text-white text-center"
        >
          +4 Wild! {effect.targetName} Ambil 4!
        </motion.div>
        {/* Color burst circles */}
        {["#ef4444","#3b82f6","#22c55e","#facc15"].map((c, i) => (
          <motion.div
            key={i}
            className="absolute w-6 h-6 rounded-full"
            style={{ backgroundColor: c }}
            initial={{ scale: 0, x: 0, y: 0 }}
            animate={{
              scale: [0, 1.5, 0],
              x: [0, Math.cos((i * Math.PI) / 2) * 120],
              y: [0, Math.sin((i * Math.PI) / 2) * 120],
            }}
            transition={{ delay: 0.5 + i * 0.05, duration: 0.8 }}
          />
        ))}
      </div>
    ),
    wild: (
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-3">
          {(["red","blue","green","yellow"] as CardColor[]).map((c, i) => (
            <motion.div
              key={c}
              initial={{ scale: 0, y: 30, rotate: -20 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              transition={{ delay: i * 0.08, type: "spring", stiffness: 300, damping: 20 }}
              className="w-10 h-10 rounded-full border-3 border-white"
              style={{
                backgroundColor:
                  c === "red" ? "#ef4444" : c === "blue" ? "#3b82f6" :
                  c === "green" ? "#22c55e" : "#facc15",
                boxShadow: `0 0 20px ${colorMap[c]}`,
              }}
            />
          ))}
        </div>
        <motion.p
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          transition={{ delay: 0.35, type: "spring" }}
          className="text-3xl font-display tracking-widest"
          style={{ color: effectColor, textShadow: `0 0 25px ${effectColor}` }}
        >
          ★ Wild! Warna → {effect.color?.toUpperCase()}
        </motion.p>
      </div>
    ),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none"
      style={{ background: "radial-gradient(ellipse,rgba(0,0,0,0.55) 0%,transparent 70%)" }}
    >
      <motion.div
        initial={{ scale: 0.7, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="text-center relative"
      >
        {content[effect.type]}
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// OPPONENT HAND
// ─────────────────────────────────────────────────────────────────────────────
function OpponentHand({
  player, isActive, position,
}: {
  player: Player; isActive: boolean; position: "top" | "left" | "right";
}) {
  const count   = player.hand.length;
  const visible = Math.min(count, 10);
  const isHoriz = position === "top";

  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      animate={isActive ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={{ repeat: Infinity, duration: 1.2 }}
    >
      {/* Player badge */}
      <div
        className={cn(
          "px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap backdrop-blur-sm transition-all duration-300",
          isActive
            ? "border-yellow-400 text-yellow-200 bg-yellow-400/20 shadow-[0_0_16px_rgba(250,204,21,0.7)]"
            : "border-white/20 text-white/60 bg-black/40"
        )}
      >
        {isActive && (
          <motion.span
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ repeat: Infinity, duration: 0.7 }}
            className="mr-1"
          >
            ⚡
          </motion.span>
        )}
        {player.name} · {count} kartu
      </div>

      {/* Card stacks */}
      <div
        className={cn(
          "relative flex",
          isHoriz ? "flex-row" : "flex-col",
          isActive && "drop-shadow-[0_0_12px_rgba(250,204,21,0.5)]"
        )}
      >
        {Array.from({ length: visible }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.03 }}
            className={cn(
              "w-9 h-14 rounded-lg border-2 flex items-center justify-center flex-shrink-0 overflow-hidden",
              "bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950",
              isHoriz ? "-mx-2.5 first:ml-0" : "-my-3 first:mt-0",
              position === "left"  && "rotate-90",
              position === "right" && "-rotate-90",
              isActive ? "border-yellow-300/70" : "border-white/60",
            )}
            style={{ zIndex: i }}
          >
            <div className="w-6 h-10 rounded-full border border-white/50 flex items-center justify-center -rotate-12 bg-primary/80">
              <span className="text-[7px] font-display text-white leading-none tracking-tight">UNO</span>
            </div>
          </motion.div>
        ))}
        {count === 0 && (
          <div className="w-9 h-14 rounded-lg border-2 border-dashed border-white/20 flex items-center justify-center">
            <span className="text-white/30 text-[8px]">✓</span>
          </div>
        )}
      </div>

      {/* "UNO!" alert when 1 card left */}
      {count === 1 && (
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [-5, 5, -5] }}
          transition={{ repeat: Infinity, duration: 0.6 }}
          className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-display tracking-widest shadow-[0_0_12px_rgba(239,68,68,0.8)]"
        >
          UNO!
        </motion.div>
      )}
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COLOR PICKER
// ─────────────────────────────────────────────────────────────────────────────
function ColorPicker({ onPick }: { onPick: (c: CardColor) => void }) {
  const opts: { color: CardColor; label: string; bg: string; glow: string }[] = [
    { color: "red",    label: "MERAH",  bg: "#ef4444", glow: "rgba(239,68,68,0.9)" },
    { color: "blue",   label: "BIRU",   bg: "#3b82f6", glow: "rgba(59,130,246,0.9)" },
    { color: "green",  label: "HIJAU",  bg: "#22c55e", glow: "rgba(34,197,94,0.9)" },
    { color: "yellow", label: "KUNING", bg: "#facc15", glow: "rgba(250,204,21,0.9)" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 flex items-center justify-center backdrop-blur-md"
      style={{ background: "radial-gradient(ellipse at center,rgba(0,0,0,0.75) 0%,rgba(0,0,0,0.6) 100%)" }}
    >
      <motion.div
        initial={{ scale: 0.7, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="relative p-8 rounded-3xl text-center border border-white/20 bg-black/60 backdrop-blur-xl shadow-2xl"
      >
        {/* Decorative glow behind */}
        <div className="absolute -inset-4 rounded-[40px] blur-2xl opacity-30"
          style={{ background: "conic-gradient(from 0deg,#ef4444,#3b82f6,#22c55e,#facc15,#ef4444)" }} />

        <p className="relative text-white/50 text-xs uppercase tracking-[0.25em] mb-1 z-10">Wild Card!</p>
        <h3 className="relative text-3xl font-display text-white mb-7 tracking-widest z-10">
          PILIH WARNA
        </h3>

        <div className="relative grid grid-cols-2 gap-4 z-10">
          {opts.map(({ color, label, bg, glow }) => (
            <motion.button
              key={color}
              whileHover={{ scale: 1.12, y: -6 }}
              whileTap={{ scale: 0.91 }}
              onClick={() => onPick(color)}
              className="w-28 h-28 rounded-2xl border-4 border-white font-display text-white text-base tracking-widest relative overflow-hidden"
              style={{ backgroundColor: bg, boxShadow: `0 0 30px ${glow}` }}
            >
              {/* Gloss */}
              <div className="absolute inset-0" style={{
                background: "linear-gradient(135deg,rgba(255,255,255,0.3) 0%,transparent 55%)",
              }} />
              <span className="relative z-10">{label}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN GAMEPLAY COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function Gameplay() {
  const [, setLocation] = useLocation();

  const params      = new URLSearchParams(window.location.search);
  const playerCount = Math.min(4, Math.max(2, Number(params.get("players") || 2)));
  const humanName   = (() => {
    try { return JSON.parse(localStorage.getItem("uno_player") || "{}").displayName || "You"; }
    catch { return "You"; }
  })();

  // ── State ────────────────────────────────────────────────────────────────
  const [game, setGame]             = useState<GameState>(() => initGame(playerCount, humanName));
  const [countdown, setCountdown]   = useState(5);
  const [notification, setNotif]    = useState("");
  const [flyCardId, setFlyCardId]   = useState<string | null>(null);
  const [drawBounce, setDrawBounce] = useState(false);
  const [activeEffect, setEffect]   = useState<ActiveEffect | null>(null);

  const notifyRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const botRef     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Notification ─────────────────────────────────────────────────────────
  const notify = useCallback((msg: string) => {
    if (notifyRef.current) clearTimeout(notifyRef.current);
    setNotif(msg);
    notifyRef.current = setTimeout(() => setNotif(""), 2500);
  }, []);

  // ── Show effect overlay (auto-clears after 1.7s) ─────────────────────────
  const showEffect = useCallback((eff: ActiveEffect) => {
    if (effectRef.current) clearTimeout(effectRef.current);
    setEffect(eff);
    effectRef.current = setTimeout(() => setEffect(null), 1750);
  }, []);

  // ── Countdown ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (game.phase !== "countdown") return;
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setGame(g => ({ ...g, phase: "playing" })), 800);
    return () => clearTimeout(t);
  }, [countdown, game.phase]);

  // ── Watch pendingEffect from game state → trigger visual overlay ─────────
  useEffect(() => {
    if (!game.pendingEffect) return;
    showEffect(game.pendingEffect);
    // Clear from game state
    setGame(g => ({ ...g, pendingEffect: null }));
  }, [game.pendingEffect, showEffect]);

  // ── Play a card ───────────────────────────────────────────────────────────
  const playCard = useCallback((card: Card, chosenColor?: CardColor) => {
    setFlyCardId(card.id);
    setTimeout(() => setFlyCardId(null), 480);

    setGame(prev => {
      if (prev.phase !== "playing" && prev.phase !== "colorPick") return prev;

      const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
      const count   = players.length;
      const current = players[currentPlayerIndex];

      const newHand    = current.hand.filter(c => c.id !== card.id);
      let newPlayers   = players.map(p => p.id === current.id ? { ...p, hand: newHand } : p);
      const newDiscard = [...discardPile, card];

      // Win
      if (newHand.length === 0) {
        setTimeout(() => {
          playSound(current.isHuman ? "win" : "lose");
          if (current.isHuman) {
            confetti({ particleCount: 250, spread: 100, origin: { y: 0.5 } });
            setTimeout(() => confetti({ particleCount: 180, spread: 140, origin: { x: 0.1, y: 0.4 } }), 350);
            setTimeout(() => confetti({ particleCount: 180, spread: 140, origin: { x: 0.9, y: 0.4 } }), 700);
          }
        }, 280);
        return { ...prev, players: newPlayers, discardPile: newDiscard, phase: "gameOver", winner: { ...current, hand: [] }, pendingWild: null, pendingEffect: null };
      }

      // Wild → color pick
      if ((card.value === "Wild" || card.value === "+4") && !chosenColor) {
        playSound("special");
        return { ...prev, players: newPlayers, discardPile: newDiscard, phase: "colorPick", pendingWild: card };
      }

      const newColor: CardColor = chosenColor ?? card.color;
      let newDir      = direction;
      let newPile     = [...drawPile];
      let finalDiscard= [...newDiscard];
      let nextPlayer  = nextIdx(currentPlayerIndex, newDir, count);
      let effectMsg   = "";
      let pendingEffect: ActiveEffect | null = null;

      switch (card.value) {
        case "Rev": {
          newDir = (direction === 1 ? -1 : 1) as 1 | -1;
          effectMsg = "🔄 Arah dibalik!";
          pendingEffect = { type: "reverse" };
          if (count === 2) { nextPlayer = currentPlayerIndex; }
          else             { nextPlayer = nextIdx(currentPlayerIndex, newDir, count); }
          playSound("special");
          break;
        }
        case "Skip": {
          const skipped = newPlayers[nextPlayer];
          effectMsg = `⛔ ${skipped.name} dilewati!`;
          pendingEffect = { type: "skip", targetName: skipped.name };
          nextPlayer = nextIdx(nextPlayer, newDir, count);
          playSound("special");
          break;
        }
        case "+2": {
          const target = newPlayers[nextPlayer];
          const { drawn, drawPile: dp, discardPile: dd } = drawCards(2, newPile, finalDiscard);
          newPile = dp; finalDiscard = dd;
          newPlayers = newPlayers.map(p => p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p);
          effectMsg = `+2! ${target.name} ambil 2 kartu!`;
          pendingEffect = { type: "draw2", targetName: target.name };
          nextPlayer = nextIdx(nextPlayer, newDir, count);
          playSound("special");
          break;
        }
        case "+4": {
          const target = newPlayers[nextPlayer];
          const { drawn, drawPile: dp, discardPile: dd } = drawCards(4, newPile, finalDiscard);
          newPile = dp; finalDiscard = dd;
          newPlayers = newPlayers.map(p => p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p);
          effectMsg = `+4! ${target.name} ambil 4 kartu!`;
          pendingEffect = { type: "draw4", targetName: target.name, color: newColor };
          nextPlayer = nextIdx(nextPlayer, newDir, count);
          playSound("special");
          break;
        }
        case "Wild": {
          effectMsg = `🎨 Warna → ${newColor.toUpperCase()}!`;
          pendingEffect = { type: "wild", color: newColor };
          playSound("special");
          break;
        }
        default: playSound("play"); break;
      }

      if (effectMsg) setTimeout(() => notify(effectMsg), 80);

      return {
        ...prev,
        players: newPlayers,
        drawPile: newPile,
        discardPile: finalDiscard,
        currentPlayerIndex: nextPlayer,
        direction: newDir,
        currentColor: newColor,
        phase: "playing",
        pendingWild: null,
        lastEffect: effectMsg,
        pendingEffect,
      };
    });
  }, [notify]);

  // ── Human draws ───────────────────────────────────────────────────────────
  const humanDraw = useCallback(() => {
    setGame(prev => {
      if (prev.phase !== "playing") return prev;
      const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
      const current = players[currentPlayerIndex];
      if (!current.isHuman) return prev;

      setDrawBounce(true); setTimeout(() => setDrawBounce(false), 500);
      playSound("draw");

      const { drawn, drawPile: dp, discardPile: dd } = drawCards(1, drawPile, discardPile);
      if (!drawn.length) return prev;
      const newPlayers = players.map(p => p.id === current.id ? { ...p, hand: [...p.hand, ...drawn] } : p);
      setTimeout(() => notify("Kamu ambil 1 kartu"), 80);
      return { ...prev, players: newPlayers, drawPile: dp, discardPile: dd, currentPlayerIndex: nextIdx(currentPlayerIndex, direction, players.length) };
    });
  }, [notify]);

  // ── Pick color after Wild/+4 ──────────────────────────────────────────────
  const pickColor = useCallback((color: CardColor) => {
    setGame(prev => {
      if (prev.phase !== "colorPick" || !prev.pendingWild) return prev;
      const wild = prev.pendingWild;
      const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
      const count = players.length;
      let next = nextIdx(currentPlayerIndex, direction, count);
      let np = [...players], ndp = [...drawPile], fd = [...discardPile];
      let msg = "";
      let pendingEffect: ActiveEffect | null = null;

      if (wild.value === "+4") {
        const target = np[next];
        const { drawn, drawPile: dp, discardPile: dd } = drawCards(4, ndp, fd);
        ndp = dp; fd = dd;
        np = np.map(p => p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p);
        msg = `+4! ${target.name} ambil 4 kartu!`;
        pendingEffect = { type: "draw4", targetName: target.name, color };
        next = nextIdx(next, direction, count);
      } else {
        msg = `🎨 Warna → ${color.toUpperCase()}!`;
        pendingEffect = { type: "wild", color };
      }

      if (msg) setTimeout(() => notify(msg), 80);
      playSound("special");
      return { ...prev, players: np, drawPile: ndp, discardPile: fd, currentPlayerIndex: next, currentColor: color, phase: "playing", pendingWild: null, pendingEffect };
    });
  }, [notify]);

  // ── Bot automation ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (game.phase !== "playing") return;
    const current = game.players[game.currentPlayerIndex];
    if (current.isHuman) return;
    if (botRef.current) clearTimeout(botRef.current);

    botRef.current = setTimeout(() => {
      const topCard = game.discardPile[game.discardPile.length - 1];
      const cardToPlay = chooseBotPlay(current.hand, topCard, game.currentColor);
      if (cardToPlay) {
        const chosen = (cardToPlay.value === "Wild" || cardToPlay.value === "+4")
          ? chooseBotColor(current.hand.filter(c => c.id !== cardToPlay.id)) : undefined;
        playCard(cardToPlay, chosen);
      } else {
        playSound("draw");
        setGame(prev => {
          const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
          const bot = players[currentPlayerIndex];
          const { drawn, drawPile: dp, discardPile: dd } = drawCards(1, drawPile, discardPile);
          const np = players.map(p => p.id === bot.id ? { ...p, hand: [...p.hand, ...drawn] } : p);
          setTimeout(() => notify(`${bot.name} ambil 1 kartu`), 80);
          return { ...prev, players: np, drawPile: dp, discardPile: dd, currentPlayerIndex: nextIdx(currentPlayerIndex, direction, players.length) };
        });
      }
    }, 1250 + Math.random() * 650);

    return () => { if (botRef.current) clearTimeout(botRef.current); };
  }, [game.phase, game.currentPlayerIndex, game.currentColor, playCard, notify]);

  // ── Restart ───────────────────────────────────────────────────────────────
  const restart = useCallback(() => {
    setCountdown(5); setNotif(""); setEffect(null);
    setGame(initGame(playerCount, humanName));
  }, [playerCount, humanName]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const topCard       = game.discardPile[game.discardPile.length - 1];
  const humanPlayer   = game.players.find(p => p.isHuman);
  const activePlayer  = game.players[game.currentPlayerIndex];
  const humanIsActive = humanPlayer?.id === activePlayer?.id;
  const theme         = COLOR_THEME[game.currentColor] ?? COLOR_THEME.black;
  const byPos         = (pos: "top"|"left"|"right") => game.players.find(p => p.position === pos);

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col overflow-hidden select-none">

      {/* ANIMATED BACKGROUND */}
      <GameBackground color={game.currentColor} />

      {/* Active color top accent bar */}
      <motion.div
        className="absolute top-0 left-0 right-0 h-[4px] z-10 pointer-events-none"
        animate={{ backgroundColor: theme.accent.replace("0.6)", "1)") }}
        transition={{ duration: 0.6 }}
        style={{ boxShadow: `0 0 20px ${theme.accent}` }}
      />

      {/* ── MENU BUTTON ─────────────────────────────────────────────── */}
      <div className="absolute top-4 left-4 z-30">
        <NeonButton color="red" variant="outline" size="sm" onClick={() => setLocation("/menu")}>
          ← Menu
        </NeonButton>
      </div>

      {/* ── Active player info top-right ─────────────────────────────── */}
      <div className="absolute top-4 right-4 z-30">
        <div className={cn(
          "px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-sm transition-all duration-500",
          humanIsActive && game.phase === "playing"
            ? "bg-yellow-400/20 border-yellow-400 text-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.6)]"
            : "bg-black/40 border-white/15 text-white/50"
        )}>
          {humanIsActive && game.phase === "playing" ? "⚡ Giliran Kamu!" : `${activePlayer?.name ?? "..."}`}
        </div>
      </div>

      {/* ── OPPONENTS ────────────────────────────────────────────────── */}
      {byPos("top") && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10">
          <OpponentHand player={byPos("top")!} isActive={activePlayer?.position === "top"} position="top" />
        </div>
      )}
      {byPos("left") && (
        <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
          <OpponentHand player={byPos("left")!} isActive={activePlayer?.position === "left"} position="left" />
        </div>
      )}
      {byPos("right") && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">
          <OpponentHand player={byPos("right")!} isActive={activePlayer?.position === "right"} position="right" />
        </div>
      )}

      {/* ── CENTER TABLE ─────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center z-10 px-4">
        {/* Felt-table circular backdrop */}
        <div
          className="relative flex items-center gap-6 md:gap-10 px-10 py-7 rounded-[50px]"
          style={{
            background: "radial-gradient(ellipse,rgba(0,0,0,0.45) 0%,rgba(0,0,0,0.2) 100%)",
            border: `1px solid ${theme.accent}`,
            boxShadow: `0 0 60px ${theme.accent.replace("0.6)", "0.15)")}`,
            backdropFilter: "blur(8px)",
          }}
        >
          {/* DRAW PILE */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-white/40 text-[10px] uppercase tracking-widest mb-1">Draw</span>
            <motion.div
              animate={drawBounce ? { y: [-10, 0], scale: [0.94, 1.06, 1] } : {}}
              whileHover={humanIsActive && game.phase === "playing" ? { y: -8, scale: 1.08 } : {}}
              whileTap={humanIsActive && game.phase === "playing" ? { scale: 0.93 } : {}}
              onClick={humanIsActive && game.phase === "playing" ? humanDraw : undefined}
              className={cn("relative", humanIsActive && game.phase === "playing" ? "cursor-pointer" : "cursor-default")}
            >
              {/* Stack layers */}
              <div className="absolute top-2 left-2 w-20 h-32 rounded-xl bg-slate-900/80 border-2 border-white/20" />
              <div className="absolute top-1 left-1 w-20 h-32 rounded-xl bg-slate-800/80 border-2 border-white/30" />
              <UnoCard color="red" value="0" isBack />
              {humanIsActive && game.phase === "playing" && (
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 1.4 }}
                  className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-yellow-400 text-[10px] font-bold whitespace-nowrap"
                >
                  Klik ambil
                </motion.div>
              )}
            </motion.div>
            <span className="text-white/30 text-[10px] font-mono mt-1">{game.drawPile.length}</span>
          </div>

          {/* CENTER INFO */}
          <div className="flex flex-col items-center gap-3 min-w-[54px]">
            <motion.div
              animate={{ rotate: game.direction === 1 ? 0 : 180 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              className="text-3xl select-none"
            >
              🔄
            </motion.div>
            <motion.div
              className="w-10 h-10 rounded-full border-4 border-white/80"
              animate={{
                backgroundColor: theme.accent.replace("0.6)", "1)"),
                boxShadow: `0 0 22px 4px ${theme.accent}`,
              }}
              transition={{ duration: 0.5 }}
            />
            <span className="text-white/35 text-[9px] uppercase tracking-widest">Warna</span>
          </div>

          {/* DISCARD PILE */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-white/40 text-[10px] uppercase tracking-widest mb-1">Discard</span>
            <AnimatePresence mode="popLayout">
              {topCard && (
                <motion.div
                  key={topCard.id}
                  initial={{ scale: 0.4, rotate: -25, y: -60, opacity: 0 }}
                  animate={{
                    scale: 1,
                    rotate: ((game.discardPile.length * 7) % 30) - 15,
                    y: 0,
                    opacity: 1,
                  }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                >
                  <UnoCard color={topCard.color} value={topCard.value} isPlayable={false} />
                </motion.div>
              )}
            </AnimatePresence>
            <span className="text-white/30 text-[10px] font-mono mt-1">{game.discardPile.length} played</span>
          </div>
        </div>
      </div>

      {/* ── HUMAN HAND ───────────────────────────────────────────────── */}
      <motion.div
        className={cn(
          "relative z-20 pt-2 pb-4 px-2 transition-all duration-400",
          humanIsActive && game.phase === "playing"
            ? "border-t-2"
            : "border-t border-white/8"
        )}
        animate={{
          borderColor: humanIsActive && game.phase === "playing"
            ? "rgba(250,204,21,0.5)" : "rgba(255,255,255,0.08)",
          backgroundColor: humanIsActive && game.phase === "playing"
            ? "rgba(250,204,21,0.06)" : "rgba(0,0,0,0)",
        }}
        transition={{ duration: 0.4 }}
      >
        {/* Status bar */}
        <div className="flex items-center justify-between px-4 mb-2">
          <div className="flex items-center gap-2">
            <motion.div
              animate={humanIsActive ? { scale: [1, 1.8, 1], opacity: [1, 0.6, 1] } : {}}
              transition={{ repeat: Infinity, duration: 0.65 }}
              className={cn("w-3 h-3 rounded-full", humanIsActive ? "bg-yellow-400" : "bg-white/20")}
              style={humanIsActive ? { boxShadow: "0 0 10px rgba(250,204,21,1)" } : {}}
            />
            <span className={cn("text-sm font-bold transition-colors", humanIsActive ? "text-yellow-200" : "text-white/40")}>
              {humanName}{humanIsActive && game.phase === "playing" && " — Giliran kamu!"}
            </span>
          </div>
          <span className="text-white/30 text-xs">{humanPlayer?.hand.length ?? 0} kartu</span>
        </div>

        {/* UNO! alert */}
        {humanPlayer && humanPlayer.hand.length === 1 && (
          <motion.div
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ repeat: Infinity, duration: 0.55 }}
            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-4 py-1 rounded-full bg-red-500 text-white text-sm font-display tracking-widest"
            style={{ boxShadow: "0 0 20px rgba(239,68,68,0.8)" }}
          >
            UNO!
          </motion.div>
        )}

        {/* Card fan */}
        <div className="flex justify-center overflow-x-auto py-2 px-2">
          <div className="flex items-end">
            <AnimatePresence mode="popLayout">
              {humanPlayer?.hand.map((card, i) => {
                const playable =
                  humanIsActive && game.phase === "playing" &&
                  isValidPlay(card, topCard, game.currentColor);
                const flying = flyCardId === card.id;
                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ y: 80, opacity: 0, scale: 0.7 }}
                    animate={flying
                      ? { y: -180, scale: 0.4, opacity: 0, rotate: 20 }
                      : { y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -120, opacity: 0, scale: 0.35, rotate: 18 }}
                    transition={flying
                      ? { duration: 0.38, ease: [0.2, 0, 0.8, 1] }
                      : { type: "spring", stiffness: 260, damping: 26, delay: i * 0.04 }}
                    className="-mx-2 first:ml-0 relative"
                    style={{ zIndex: i }}
                  >
                    <UnoCard
                      color={card.color}
                      value={card.value}
                      isPlayable={playable}
                      onClick={playable ? () => playCard(card) : undefined}
                      className={cn(
                        "transition-opacity duration-200",
                        !playable && humanIsActive && game.phase === "playing" && "opacity-45 grayscale-[60%]"
                      )}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {humanPlayer?.hand.length === 0 && (
              <div className="w-20 h-32 rounded-xl border-2 border-dashed border-white/20 flex items-center justify-center">
                <span className="text-white/30 text-xs">Kosong</span>
              </div>
            )}
          </div>
        </div>

        {/* No playable hint */}
        {humanIsActive && game.phase === "playing" && humanPlayer &&
          !humanPlayer.hand.some(c => isValidPlay(c, topCard, game.currentColor)) && (
          <motion.p
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-center text-white/50 text-[11px] mt-1"
          >
            Tidak ada kartu — klik deck untuk ambil
          </motion.p>
        )}
      </motion.div>

      {/* ── TOAST NOTIFICATION ───────────────────────────────────────── */}
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification}
            initial={{ y: -50, opacity: 0, scale: 0.85 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-black/85 border border-white/20 text-white px-6 py-2.5 rounded-full text-sm font-bold backdrop-blur-md shadow-xl whitespace-nowrap"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SPECIAL EFFECT OVERLAY ───────────────────────────────────── */}
      <AnimatePresence>
        {activeEffect && <EffectOverlay effect={activeEffect} />}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────
          COUNTDOWN OVERLAY
      ──────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "countdown" && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-md"
            style={{ background: "radial-gradient(ellipse at center,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0.7) 100%)" }}
          >
            {/* Colorful ring */}
            <motion.div
              animate={{ rotate: [0, 360], scale: [1, 1.05, 1] }}
              transition={{ rotate: { duration: 8, repeat: Infinity, ease: "linear" }, scale: { duration: 2, repeat: Infinity } }}
              className="absolute w-64 h-64 rounded-full border-4 border-dashed opacity-30"
              style={{ borderColor: theme.textAccent }}
            />

            <motion.p
              initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}
              className="font-display tracking-[0.25em] text-lg uppercase mb-8 z-10"
              style={{ color: theme.textAccent }}
            >
              Pertandingan dimulai dalam
            </motion.p>

            <AnimatePresence mode="popLayout">
              <motion.div
                key={countdown}
                initial={{ scale: 3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.1, opacity: 0 }}
                transition={{ duration: 0.45, type: "spring", stiffness: 220, damping: 22 }}
                className="font-display leading-none z-10"
                style={{
                  fontSize: "clamp(5rem,22vw,11rem)",
                  color: countdown === 0 ? "#00ff88" : "#fff",
                  textShadow: countdown === 0
                    ? "0 0 60px #00ff88,0 0 120px #00aa55"
                    : `0 0 40px ${theme.textAccent},0 0 80px ${theme.accent}`,
                  WebkitTextStroke: "3px rgba(0,0,0,0.5)",
                }}
              >
                {countdown === 0 ? "GO!" : countdown}
              </motion.div>
            </AnimatePresence>

            {/* Player list */}
            <div className="mt-10 flex flex-wrap gap-3 justify-center px-8 z-10">
              {game.players.map((p, idx) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + idx * 0.12 }}
                  className="flex items-center gap-2 rounded-full px-4 py-2 backdrop-blur-sm"
                  style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)" }}
                >
                  <div className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: p.isHuman ? "#facc15" : "#60a5fa", boxShadow: `0 0 6px ${p.isHuman ? "#facc15" : "#60a5fa"}` }} />
                  <span className="text-white text-sm font-bold">{p.name}</span>
                  {p.isHuman && <span className="text-yellow-400 text-xs">(Kamu)</span>}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────
          COLOR PICKER
      ──────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "colorPick" && <ColorPicker onPick={pickColor} />}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────
          WINNER OVERLAY
      ──────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "gameOver" && game.winner && (() => {
          const win = game.winner.isHuman;
          return (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="absolute inset-0 z-50 flex items-center justify-center px-4"
              style={{ background: "radial-gradient(ellipse,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0.75) 100%)", backdropFilter: "blur(12px)" }}
            >
              {/* Confetti-like floating UNO color circles */}
              {win && Array.from({ length: 12 }).map((_, i) => {
                const cols = ["#ef4444","#3b82f6","#22c55e","#facc15","#a78bfa","#f97316"];
                return (
                  <motion.div
                    key={i}
                    className="absolute w-4 h-4 rounded-full"
                    style={{ backgroundColor: cols[i % cols.length], left: `${(i * 8.5) % 92}%` }}
                    initial={{ y: "100vh", opacity: 0, scale: 0 }}
                    animate={{ y: "-20vh", opacity: [0, 1, 0], scale: [0, 1.5, 0], rotate: [0, 360] }}
                    transition={{ duration: 2.5 + (i % 4) * 0.5, delay: i * 0.15, repeat: Infinity, ease: "easeOut" }}
                  />
                );
              })}

              <motion.div
                initial={{ scale: 0.6, y: 80 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
                className="relative overflow-hidden rounded-3xl p-10 text-center max-w-sm w-full border z-10"
                style={{
                  background: win
                    ? "linear-gradient(145deg,rgba(20,15,0,0.98),rgba(8,5,0,0.98))"
                    : "linear-gradient(145deg,rgba(5,5,20,0.98),rgba(2,2,12,0.98))",
                  borderColor: win ? "rgba(250,204,21,0.7)" : "rgba(100,100,140,0.4)",
                  boxShadow: win
                    ? "0 0 100px rgba(250,204,21,0.3),0 0 200px rgba(250,100,0,0.1)"
                    : "0 0 50px rgba(30,30,60,0.4)",
                }}
              >
                {/* Ambient glow orbs */}
                <div className="absolute -top-24 -left-24 w-56 h-56 rounded-full blur-[80px] pointer-events-none"
                  style={{ background: win ? "rgba(250,204,21,0.2)" : "rgba(60,60,100,0.15)" }} />
                <div className="absolute -bottom-24 -right-24 w-56 h-56 rounded-full blur-[80px] pointer-events-none"
                  style={{ background: win ? "rgba(255,80,0,0.15)" : "rgba(30,30,60,0.1)" }} />

                {/* Animated trophy */}
                <motion.div
                  animate={win
                    ? { rotate: [0, 10, -10, 0], scale: [1, 1.18, 1] }
                    : { scale: [1, 0.93, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="text-8xl mb-4 relative z-10"
                >
                  {win ? "🏆" : "💔"}
                </motion.div>

                <h2
                  className="text-5xl font-display mb-2 relative z-10"
                  style={{
                    color: win ? "#facc15" : "#94a3b8",
                    textShadow: win ? "0 0 40px rgba(250,204,21,0.9)" : "none",
                    letterSpacing: "0.1em",
                  }}
                >
                  {win ? "MENANG!" : "KALAH!"}
                </h2>

                <p className="text-white/65 text-base mb-8 font-semibold relative z-10">
                  {win
                    ? "Luar biasa! Kamu habis kartu pertama! 🎉"
                    : `${game.winner.name} menang kali ini...`}
                </p>

                {/* Score-like info */}
                <div className="flex gap-4 justify-center mb-7 relative z-10">
                  {game.players.map(p => (
                    <div key={p.id} className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
                        style={{ background: p.id === game.winner?.id ? (win ? "#facc15" : "#ef4444") : "rgba(255,255,255,0.1)" }}>
                        {p.id === game.winner?.id ? (win ? "🥇" : "🎯") : "•"}
                      </div>
                      <span className="text-white/50 text-[10px] font-bold max-w-[60px] truncate">{p.name}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-3 relative z-10">
                  <NeonButton color="yellow" onClick={restart}>MAIN LAGI</NeonButton>
                  <NeonButton color="red" variant="outline" size="sm" onClick={() => setLocation("/menu")}>
                    KEMBALI KE MENU
                  </NeonButton>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
