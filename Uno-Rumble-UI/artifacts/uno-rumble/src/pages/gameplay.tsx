/**
 * gameplay.tsx
 * Complete Uno PvP Gameplay - supports 2, 3, or 4 players (1 human + bots)
 *
 * Structure:
 *  - playSound()         → Web Audio sound effects
 *  - OpponentHand        → Shows face-down cards for bot players
 *  - ColorPicker         → Modal for Wild/+4 color selection
 *  - Gameplay (default)  → Main game component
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
  isValidPlay,
  nextIdx,
  drawCards,
  chooseBotPlay,
  chooseBotColor,
  initGame,
} from "@/lib/uno-engine";

// ─────────────────────────────────────────────────────────────────────────────
// SOUND EFFECTS (Web Audio API - no external files needed)
// ─────────────────────────────────────────────────────────────────────────────

function playSound(type: "play" | "draw" | "special" | "win") {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    type OscConfig = { freq: number; shape: OscillatorType; dur: number; vol: number };
    const cfg: Record<string, OscConfig> = {
      play:    { freq: 440, shape: "sine",     dur: 0.12, vol: 0.25 },
      draw:    { freq: 260, shape: "triangle", dur: 0.10, vol: 0.18 },
      special: { freq: 620, shape: "square",   dur: 0.22, vol: 0.20 },
      win:     { freq: 880, shape: "sine",     dur: 0.45, vol: 0.30 },
    };

    const c = cfg[type];
    osc.type = c.shape;
    osc.frequency.setValueAtTime(c.freq, ctx.currentTime);
    if (type === "win") {
      osc.frequency.linearRampToValueAtTime(c.freq * 1.5, ctx.currentTime + 0.2);
    }
    gain.gain.setValueAtTime(c.vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + c.dur);
    osc.start();
    osc.stop(ctx.currentTime + c.dur);
  } catch {
    // Silent fallback for environments without Web Audio
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OPPONENT HAND COMPONENT
// Shows stacked face-down cards with player name + card count
// ─────────────────────────────────────────────────────────────────────────────

function OpponentHand({
  player,
  isActive,
  position,
}: {
  player: Player;
  isActive: boolean;
  position: "top" | "left" | "right";
}) {
  const count = player.hand.length;
  const visible = Math.min(count, 9);
  const isHoriz = position === "top";

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Player name badge */}
      <motion.div
        animate={isActive ? { scale: [1, 1.1, 1] } : { scale: 1 }}
        transition={{ repeat: Infinity, duration: 0.75 }}
        className={cn(
          "px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap",
          isActive
            ? "bg-yellow-400/15 border-yellow-400 text-yellow-300 shadow-[0_0_10px_rgba(250,204,21,0.5)]"
            : "bg-black/50 border-white/15 text-white/60"
        )}
      >
        {isActive && "⚡ "}
        {player.name} ({count})
      </motion.div>

      {/* Card backs stacked */}
      <div className={cn("flex", isHoriz ? "flex-row" : "flex-col")}>
        {Array.from({ length: visible }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-9 h-14 rounded-lg border-2 border-white/80 bg-gray-900 flex items-center justify-center flex-shrink-0",
              isHoriz ? "-mx-2.5 first:ml-0" : "-my-3 first:mt-0",
              position === "left"  && "rotate-90",
              position === "right" && "-rotate-90",
              isActive && i === visible - 1 && "border-yellow-300/80"
            )}
            style={{ zIndex: i }}
          >
            <div className="w-6 h-10 rounded-full border border-white/50 flex items-center justify-center -rotate-12 bg-primary/70">
              <span className="text-[7px] font-display text-white leading-none">UNO</span>
            </div>
          </div>
        ))}
        {count === 0 && (
          <div className="w-9 h-14 rounded-lg border-2 border-dashed border-white/20" />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COLOR PICKER MODAL
// ─────────────────────────────────────────────────────────────────────────────

function ColorPicker({ onPick }: { onPick: (c: CardColor) => void }) {
  const options: { color: CardColor; label: string; tw: string; glow: string }[] = [
    { color: "red",    label: "MERAH",  tw: "bg-red-500",    glow: "0 0 25px rgba(239,68,68,0.9)" },
    { color: "blue",   label: "BIRU",   tw: "bg-blue-500",   glow: "0 0 25px rgba(59,130,246,0.9)" },
    { color: "green",  label: "HIJAU",  tw: "bg-green-500",  glow: "0 0 25px rgba(34,197,94,0.9)" },
    { color: "yellow", label: "KUNING", tw: "bg-yellow-400", glow: "0 0 25px rgba(250,204,21,0.9)" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.78, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="bg-gray-950/95 border border-white/20 rounded-3xl p-8 text-center shadow-2xl"
      >
        <p className="text-white/50 text-xs uppercase tracking-widest mb-1">Wild Card!</p>
        <h3 className="text-2xl font-display text-white mb-6 tracking-widest">PILIH WARNA</h3>
        <div className="grid grid-cols-2 gap-4">
          {options.map(({ color, label, tw, glow }) => (
            <motion.button
              key={color}
              whileHover={{ scale: 1.1, y: -4 }}
              whileTap={{ scale: 0.93 }}
              onClick={() => onPick(color)}
              className={cn(
                "w-28 h-28 rounded-2xl border-4 border-white font-display text-white text-sm tracking-widest",
                tw
              )}
              style={{ boxShadow: glow }}
            >
              {label}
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

  // Read URL params: ?players=2|3|4
  const params = new URLSearchParams(window.location.search);
  const playerCount = Math.min(4, Math.max(2, Number(params.get("players") || 2)));

  // Human display name from localStorage
  const humanName = (() => {
    try {
      return JSON.parse(localStorage.getItem("uno_player") || "{}").displayName || "You";
    } catch {
      return "You";
    }
  })();

  // ── Core game state ──────────────────────────────────────────────────────
  const [game, setGame] = useState<GameState>(() => initGame(playerCount, humanName));
  const [countdown, setCountdown] = useState(5);
  const [notification, setNotification] = useState("");
  const [flyingCardId, setFlyingCardId] = useState<string | null>(null);
  const [drawBounce, setDrawBounce] = useState(false);

  const notifyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const botRef    = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Notification helper ──────────────────────────────────────────────────
  const notify = useCallback((msg: string) => {
    if (notifyRef.current) clearTimeout(notifyRef.current);
    setNotification(msg);
    notifyRef.current = setTimeout(() => setNotification(""), 2600);
  }, []);

  // ── Countdown 5 → 0 then start game ─────────────────────────────────────
  useEffect(() => {
    if (game.phase !== "countdown") return;
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
    // Linger on "GO!" for 0.8s before starting
    const t = setTimeout(() => setGame(g => ({ ...g, phase: "playing" })), 800);
    return () => clearTimeout(t);
  }, [countdown, game.phase]);

  // ── Core: play a card (human or bot, with optional pre-chosen Wild color) ─
  const playCard = useCallback(
    (card: Card, chosenColor?: CardColor) => {
      // Trigger fly-away animation for this card
      setFlyingCardId(card.id);
      setTimeout(() => setFlyingCardId(null), 460);

      setGame(prev => {
        if (prev.phase !== "playing" && prev.phase !== "colorPick") return prev;

        const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
        const count   = players.length;
        const current = players[currentPlayerIndex];

        // 1. Remove played card from current player's hand
        const newHand = current.hand.filter(c => c.id !== card.id);
        let newPlayers = players.map(p =>
          p.id === current.id ? { ...p, hand: newHand } : p
        );

        // 2. Add to discard pile
        const newDiscard = [...discardPile, card];

        // 3. Check win condition
        if (newHand.length === 0) {
          setTimeout(() => {
            playSound("win");
            confetti({ particleCount: 220, spread: 90, origin: { y: 0.5 } });
            setTimeout(() => confetti({ particleCount: 160, spread: 130, origin: { x: 0.15, y: 0.4 } }), 360);
            setTimeout(() => confetti({ particleCount: 160, spread: 130, origin: { x: 0.85, y: 0.4 } }), 720);
          }, 260);
          return {
            ...prev,
            players: newPlayers,
            discardPile: newDiscard,
            phase: "gameOver",
            winner: { ...current, hand: [] },
            pendingWild: null,
          };
        }

        // 4. Wild/+4 without a chosen color → enter color pick phase
        if ((card.value === "Wild" || card.value === "+4") && !chosenColor) {
          playSound("special");
          return {
            ...prev,
            players: newPlayers,
            discardPile: newDiscard,
            phase: "colorPick",
            pendingWild: card,
          };
        }

        // 5. Determine resulting active color
        const newColor: CardColor = chosenColor ?? card.color;
        let newDirection = direction;
        let newDrawPile  = [...drawPile];
        let finalDiscard = [...newDiscard];

        // Default next player (may be adjusted below)
        let nextPlayer = nextIdx(currentPlayerIndex, newDirection, count);
        let effectMsg  = "";

        // 6. Apply special card effects
        switch (card.value) {
          case "Rev": {
            // Flip turn direction
            newDirection = (direction === 1 ? -1 : 1) as 1 | -1;
            effectMsg = "🔄 Arah dibalik!";
            if (count === 2) {
              // In 2-player, Reverse = Skip (current player goes again)
              nextPlayer = currentPlayerIndex;
            } else {
              // Re-calculate next with new direction
              nextPlayer = nextIdx(currentPlayerIndex, newDirection, count);
            }
            playSound("special");
            break;
          }
          case "Skip": {
            // Skip the next player
            const skippedName = newPlayers[nextPlayer].name;
            effectMsg = `⛔ ${skippedName} dilewati!`;
            nextPlayer = nextIdx(nextPlayer, newDirection, count);
            playSound("special");
            break;
          }
          case "+2": {
            // Give 2 cards to next player, then skip them
            const target = newPlayers[nextPlayer];
            const { drawn, drawPile: dp, discardPile: dd } = drawCards(2, newDrawPile, finalDiscard);
            newDrawPile  = dp;
            finalDiscard = dd;
            newPlayers = newPlayers.map(p =>
              p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p
            );
            effectMsg  = `+2! ${target.name} ambil 2 kartu!`;
            nextPlayer = nextIdx(nextPlayer, newDirection, count);
            playSound("special");
            break;
          }
          case "+4": {
            // Give 4 cards to next player, then skip them (color already chosen here)
            const target = newPlayers[nextPlayer];
            const { drawn, drawPile: dp, discardPile: dd } = drawCards(4, newDrawPile, finalDiscard);
            newDrawPile  = dp;
            finalDiscard = dd;
            newPlayers = newPlayers.map(p =>
              p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p
            );
            effectMsg  = `+4! ${target.name} ambil 4 kartu!`;
            nextPlayer = nextIdx(nextPlayer, newDirection, count);
            playSound("special");
            break;
          }
          case "Wild": {
            effectMsg = `🎨 Warna → ${newColor.toUpperCase()}!`;
            playSound("special");
            break;
          }
          default: {
            playSound("play");
            break;
          }
        }

        if (effectMsg) setTimeout(() => notify(effectMsg), 70);

        return {
          ...prev,
          players: newPlayers,
          drawPile: newDrawPile,
          discardPile: finalDiscard,
          currentPlayerIndex: nextPlayer,
          direction: newDirection,
          currentColor: newColor,
          phase: "playing",
          pendingWild: null,
          lastEffect: effectMsg,
        };
      });
    },
    [notify]
  );

  // ── Human draws a card ───────────────────────────────────────────────────
  const humanDraw = useCallback(() => {
    setGame(prev => {
      if (prev.phase !== "playing") return prev;
      const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
      const current = players[currentPlayerIndex];
      if (!current.isHuman) return prev; // safety guard

      setDrawBounce(true);
      setTimeout(() => setDrawBounce(false), 500);
      playSound("draw");

      const { drawn, drawPile: dp, discardPile: dd } = drawCards(1, drawPile, discardPile);
      if (!drawn.length) return prev; // empty deck edge case

      const newPlayers = players.map(p =>
        p.id === current.id ? { ...p, hand: [...p.hand, ...drawn] } : p
      );

      setTimeout(() => notify("Kamu ambil 1 kartu"), 70);

      return {
        ...prev,
        players: newPlayers,
        drawPile: dp,
        discardPile: dd,
        // Drawing ends the human's turn
        currentPlayerIndex: nextIdx(currentPlayerIndex, direction, players.length),
      };
    });
  }, [notify]);

  // ── Human picks color after Wild/+4 ─────────────────────────────────────
  const pickColor = useCallback(
    (color: CardColor) => {
      setGame(prev => {
        if (prev.phase !== "colorPick" || !prev.pendingWild) return prev;

        const wildCard = prev.pendingWild;
        const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
        const count = players.length;

        let nextPlayer   = nextIdx(currentPlayerIndex, direction, count);
        let newPlayers   = [...players];
        let newDrawPile  = [...drawPile];
        let finalDiscard = [...discardPile];
        let effectMsg    = "";

        if (wildCard.value === "+4") {
          // Give 4 cards to next player and skip them
          const target = newPlayers[nextPlayer];
          const { drawn, drawPile: dp, discardPile: dd } = drawCards(4, newDrawPile, finalDiscard);
          newDrawPile  = dp;
          finalDiscard = dd;
          newPlayers = newPlayers.map(p =>
            p.id === target.id ? { ...p, hand: [...p.hand, ...drawn] } : p
          );
          effectMsg  = `+4! ${target.name} ambil 4 kartu!`;
          nextPlayer = nextIdx(nextPlayer, direction, count);
        } else {
          effectMsg = `🎨 Warna → ${color.toUpperCase()}!`;
        }

        if (effectMsg) setTimeout(() => notify(effectMsg), 70);
        playSound("special");

        return {
          ...prev,
          players: newPlayers,
          drawPile: newDrawPile,
          discardPile: finalDiscard,
          currentPlayerIndex: nextPlayer,
          currentColor: color,
          phase: "playing",
          pendingWild: null,
        };
      });
    },
    [notify]
  );

  // ── Bot turn automation ──────────────────────────────────────────────────
  useEffect(() => {
    if (game.phase !== "playing") return;
    const current = game.players[game.currentPlayerIndex];
    if (current.isHuman) return; // wait for human input

    if (botRef.current) clearTimeout(botRef.current);

    // Bot "thinks" for 1.2–1.9 seconds for a natural feel
    botRef.current = setTimeout(
      () => {
        const topCard    = game.discardPile[game.discardPile.length - 1];
        const cardToPlay = chooseBotPlay(current.hand, topCard, game.currentColor);

        if (cardToPlay) {
          // If it's a wild, bot picks best color before calling playCard
          const chosenColor =
            cardToPlay.value === "Wild" || cardToPlay.value === "+4"
              ? chooseBotColor(current.hand.filter(c => c.id !== cardToPlay.id))
              : undefined;
          playCard(cardToPlay, chosenColor);
        } else {
          // No playable card → bot draws 1 and passes turn
          playSound("draw");
          setGame(prev => {
            const { players, drawPile, discardPile, currentPlayerIndex, direction } = prev;
            const bot = players[currentPlayerIndex];
            const { drawn, drawPile: dp, discardPile: dd } = drawCards(1, drawPile, discardPile);
            const newPlayers = players.map(p =>
              p.id === bot.id ? { ...p, hand: [...p.hand, ...drawn] } : p
            );
            setTimeout(() => notify(`${bot.name} ambil 1 kartu`), 70);
            return {
              ...prev,
              players: newPlayers,
              drawPile: dp,
              discardPile: dd,
              currentPlayerIndex: nextIdx(currentPlayerIndex, direction, players.length),
            };
          });
        }
      },
      1200 + Math.random() * 700
    );

    return () => { if (botRef.current) clearTimeout(botRef.current); };
  }, [game.phase, game.currentPlayerIndex, game.currentColor, playCard, notify]);

  // ── Restart game ─────────────────────────────────────────────────────────
  const restartGame = useCallback(() => {
    setCountdown(5);
    setNotification("");
    setGame(initGame(playerCount, humanName));
  }, [playerCount, humanName]);

  // ── Derived values ───────────────────────────────────────────────────────
  const topCard      = game.discardPile[game.discardPile.length - 1];
  const humanPlayer  = game.players.find(p => p.isHuman);
  const activePlayer = game.players[game.currentPlayerIndex];
  const humanIsActive = humanPlayer?.id === activePlayer?.id;

  const byPos = (pos: "top" | "left" | "right") =>
    game.players.find(p => p.position === pos);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col bg-[#06061a] overflow-hidden select-none">

      {/* Animated radial background */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        animate={{
          background: [
            "radial-gradient(ellipse at 20% 50%, rgba(30,0,60,0.5) 0%, transparent 60%)",
            "radial-gradient(ellipse at 80% 50%, rgba(0,20,60,0.5) 0%, transparent 60%)",
          ],
        }}
        transition={{ duration: 5, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
      />
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)," +
            "linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
        }}
      />

      {/* Active color accent bar across top */}
      <motion.div
        className="absolute top-0 left-0 right-0 h-[3px] pointer-events-none z-10"
        animate={{
          backgroundColor:
            game.currentColor === "red"    ? "#ef4444" :
            game.currentColor === "blue"   ? "#3b82f6" :
            game.currentColor === "green"  ? "#22c55e" :
            game.currentColor === "yellow" ? "#facc15" : "#4b5563",
        }}
        transition={{ duration: 0.5 }}
      />

      {/* Back to Menu button */}
      <div className="absolute top-4 left-4 z-30">
        <NeonButton color="red" variant="outline" size="sm" onClick={() => setLocation("/menu")}>
          ← Menu
        </NeonButton>
      </div>

      {/* ── TOP OPPONENT ─────────────────────────────────────────────────── */}
      {byPos("top") && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10">
          <OpponentHand
            player={byPos("top")!}
            isActive={activePlayer?.position === "top"}
            position="top"
          />
        </div>
      )}

      {/* ── LEFT OPPONENT ────────────────────────────────────────────────── */}
      {byPos("left") && (
        <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
          <OpponentHand
            player={byPos("left")!}
            isActive={activePlayer?.position === "left"}
            position="left"
          />
        </div>
      )}

      {/* ── RIGHT OPPONENT ───────────────────────────────────────────────── */}
      {byPos("right") && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">
          <OpponentHand
            player={byPos("right")!}
            isActive={activePlayer?.position === "right"}
            position="right"
          />
        </div>
      )}

      {/* ── CENTER TABLE ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center z-10 px-4">
        <div className="flex items-center gap-6 md:gap-10 bg-black/25 border border-white/10 rounded-3xl px-8 py-6 backdrop-blur-sm shadow-2xl">

          {/* DRAW PILE */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-white/35 text-[10px] uppercase tracking-widest mb-1">Draw</span>
            <motion.div
              animate={drawBounce ? { y: [-8, 0], scale: [0.95, 1.05, 1] } : {}}
              transition={{ duration: 0.38 }}
              whileHover={humanIsActive && game.phase === "playing" ? { y: -7, scale: 1.07 } : {}}
              whileTap={humanIsActive && game.phase === "playing" ? { scale: 0.94 } : {}}
              onClick={humanIsActive && game.phase === "playing" ? humanDraw : undefined}
              className={cn(
                "relative",
                humanIsActive && game.phase === "playing" ? "cursor-pointer" : "cursor-default"
              )}
            >
              {/* Stack depth layers */}
              <div className="absolute top-1 left-1 w-20 h-32 rounded-xl bg-gray-800/80 border-4 border-white/20" />
              <div className="absolute top-2 left-2 w-20 h-32 rounded-xl bg-gray-800/50 border-4 border-white/10" />
              <UnoCard color="red" value="0" isBack />
            </motion.div>
            <span className="text-white/30 text-[10px] font-mono">{game.drawPile.length} kartu</span>
            {humanIsActive && game.phase === "playing" && (
              <motion.span
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ repeat: Infinity, duration: 1.3 }}
                className="text-yellow-400 text-[10px] font-bold"
              >
                Klik untuk ambil
              </motion.span>
            )}
          </div>

          {/* CENTER INFO (direction + active color) */}
          <div className="flex flex-col items-center gap-3 min-w-[54px]">
            <motion.div
              animate={{ rotate: game.direction === 1 ? 0 : 180 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              className="text-2xl select-none"
              title={game.direction === 1 ? "Clockwise" : "Counter-clockwise"}
            >
              🔄
            </motion.div>

            {/* Active color indicator dot */}
            <motion.div
              className="w-9 h-9 rounded-full border-[3px] border-white/80"
              animate={{
                backgroundColor:
                  game.currentColor === "red"    ? "#ef4444" :
                  game.currentColor === "blue"   ? "#3b82f6" :
                  game.currentColor === "green"  ? "#22c55e" :
                  game.currentColor === "yellow" ? "#facc15" : "#374151",
                boxShadow:
                  game.currentColor === "red"    ? "0 0 18px rgba(239,68,68,0.9)" :
                  game.currentColor === "blue"   ? "0 0 18px rgba(59,130,246,0.9)" :
                  game.currentColor === "green"  ? "0 0 18px rgba(34,197,94,0.9)" :
                  game.currentColor === "yellow" ? "0 0 18px rgba(250,204,21,0.9)" : "none",
              }}
              transition={{ duration: 0.4 }}
            />
            <span className="text-white/30 text-[9px] uppercase tracking-widest">Warna</span>
          </div>

          {/* DISCARD PILE */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-white/35 text-[10px] uppercase tracking-widest mb-1">Discard</span>
            <AnimatePresence mode="popLayout">
              {topCard && (
                <motion.div
                  key={topCard.id}
                  initial={{ scale: 0.5, rotate: -20, y: -50, opacity: 0 }}
                  animate={{
                    scale: 1,
                    rotate: ((game.discardPile.length * 7) % 28) - 14,
                    y: 0,
                    opacity: 1,
                  }}
                  transition={{ type: "spring", stiffness: 320, damping: 26 }}
                >
                  <UnoCard
                    color={topCard.color}
                    value={topCard.value}
                    isPlayable={false}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <span className="text-white/30 text-[10px] font-mono">{game.discardPile.length} played</span>
          </div>
        </div>
      </div>

      {/* ── HUMAN PLAYER HAND ────────────────────────────────────────────── */}
      <div
        className={cn(
          "relative z-20 pt-2 pb-4 px-2 transition-colors duration-300",
          humanIsActive && game.phase === "playing"
            ? "bg-yellow-400/5 border-t border-yellow-400/30"
            : "border-t border-white/5"
        )}
      >
        {/* Status row */}
        <div className="flex items-center justify-between px-4 mb-1">
          <div className="flex items-center gap-2">
            <motion.div
              animate={humanIsActive ? { scale: [1, 1.7, 1], opacity: [1, 0.7, 1] } : {}}
              transition={{ repeat: Infinity, duration: 0.65 }}
              className={cn(
                "w-2.5 h-2.5 rounded-full transition-colors",
                humanIsActive
                  ? "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,1)]"
                  : "bg-white/20"
              )}
            />
            <span
              className={cn(
                "text-sm font-bold transition-colors",
                humanIsActive ? "text-yellow-300" : "text-white/40"
              )}
            >
              {humanName}
              {humanIsActive && game.phase === "playing" && " — Giliran kamu!"}
            </span>
          </div>
          <span className="text-white/30 text-xs">
            {humanPlayer?.hand.length ?? 0} kartu
          </span>
        </div>

        {/* Card fan */}
        <div className="flex justify-center overflow-x-auto py-2 px-2">
          <div className="flex items-end">
            <AnimatePresence mode="popLayout">
              {humanPlayer?.hand.map((card, i) => {
                const playable =
                  humanIsActive &&
                  game.phase === "playing" &&
                  isValidPlay(card, topCard, game.currentColor);
                const isFlying = flyingCardId === card.id;

                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ y: 75, opacity: 0, scale: 0.8 }}
                    animate={
                      isFlying
                        ? { y: -160, x: 0, scale: 0.45, opacity: 0, rotate: 18 }
                        : { y: 0, opacity: 1, scale: 1 }
                    }
                    exit={{ y: -110, opacity: 0, scale: 0.4, rotate: 15 }}
                    transition={
                      isFlying
                        ? { duration: 0.38, ease: [0.2, 0, 0.8, 1] }
                        : { type: "spring", stiffness: 280, damping: 28, delay: i * 0.035 }
                    }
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
                        !playable && humanIsActive && game.phase === "playing"
                          ? "opacity-50 grayscale-[55%]"
                          : ""
                      )}
                    />
                    {/* Pulsing dot above playable cards */}
                    {playable && (
                      <motion.div
                        animate={{ scale: [1, 1.55, 1], opacity: [0.8, 1, 0.8] }}
                        transition={{ repeat: Infinity, duration: 0.85 }}
                        className="absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,1)] pointer-events-none"
                      />
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Empty hand slot */}
            {humanPlayer?.hand.length === 0 && (
              <div className="w-20 h-32 rounded-xl border-2 border-dashed border-white/20 flex items-center justify-center">
                <span className="text-white/30 text-xs text-center px-2">Kartu kosong</span>
              </div>
            )}
          </div>
        </div>

        {/* "No playable card" hint */}
        {humanIsActive &&
          game.phase === "playing" &&
          humanPlayer &&
          !humanPlayer.hand.some(c => isValidPlay(c, topCard, game.currentColor)) && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-center text-white/50 text-[11px] mt-1"
            >
              Tidak ada kartu yang bisa dimainkan — klik deck untuk ambil kartu
            </motion.p>
          )}
      </div>

      {/* ── NOTIFICATION TOAST ───────────────────────────────────────────── */}
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification}
            initial={{ y: -50, opacity: 0, scale: 0.85 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-black/88 border border-white/25 text-white px-6 py-2.5 rounded-full text-sm font-bold backdrop-blur-md shadow-xl whitespace-nowrap"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────────
          COUNTDOWN OVERLAY
      ──────────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "countdown" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/88 backdrop-blur-md"
          >
            <motion.p
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-yellow-300 font-display tracking-[0.25em] text-lg uppercase mb-8"
            >
              Pertandingan dimulai dalam
            </motion.p>

            <AnimatePresence mode="popLayout">
              <motion.div
                key={countdown}
                initial={{ scale: 2.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.12, opacity: 0 }}
                transition={{ duration: 0.44, type: "spring", stiffness: 220, damping: 22 }}
                className="font-display leading-none"
                style={{
                  fontSize: "clamp(5rem, 22vw, 11rem)",
                  color: countdown === 0 ? "#00ff88" : "#ffffff",
                  textShadow:
                    countdown === 0
                      ? "0 0 60px #00ff88, 0 0 120px #00aa55"
                      : "0 0 40px #ffcc00, 0 0 80px #ff4400",
                  WebkitTextStroke: "3px rgba(0,0,0,0.5)",
                }}
              >
                {countdown === 0 ? "GO!" : countdown}
              </motion.div>
            </AnimatePresence>

            {/* Player preview cards */}
            <div className="mt-10 flex flex-wrap gap-3 justify-center px-8">
              {game.players.map((p, idx) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + idx * 0.1 }}
                  className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2"
                >
                  <div
                    className={cn(
                      "w-2 h-2 rounded-full",
                      p.isHuman
                        ? "bg-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.8)]"
                        : "bg-blue-400"
                    )}
                  />
                  <span className="text-white text-sm font-bold">{p.name}</span>
                  {p.isHuman && <span className="text-yellow-400 text-xs">(Kamu)</span>}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────────
          COLOR PICKER OVERLAY
      ──────────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "colorPick" && <ColorPicker onPick={pickColor} />}
      </AnimatePresence>

      {/* ────────────────────────────────────────────────────────────────────
          WINNER OVERLAY
      ──────────────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {game.phase === "gameOver" && game.winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/84 backdrop-blur-md px-4"
          >
            <motion.div
              initial={{ scale: 0.65, y: 70 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
              className="relative overflow-hidden rounded-3xl p-10 text-center max-w-sm w-full border"
              style={{
                background: "linear-gradient(145deg, rgba(8,8,25,0.98), rgba(3,3,15,0.98))",
                borderColor: game.winner.isHuman
                  ? "rgba(250,204,21,0.55)"
                  : "rgba(100,116,139,0.35)",
                boxShadow: game.winner.isHuman
                  ? "0 0 80px rgba(250,204,21,0.25), 0 0 160px rgba(250,100,0,0.1)"
                  : "0 0 40px rgba(30,30,60,0.5)",
              }}
            >
              {/* Decorative glow orbs */}
              <div
                className="absolute -top-20 -left-20 w-48 h-48 rounded-full blur-[70px] pointer-events-none"
                style={{
                  background: game.winner.isHuman
                    ? "rgba(250,204,21,0.18)"
                    : "rgba(60,60,100,0.15)",
                }}
              />
              <div
                className="absolute -bottom-20 -right-20 w-48 h-48 rounded-full blur-[70px] pointer-events-none"
                style={{
                  background: game.winner.isHuman
                    ? "rgba(255,80,0,0.15)"
                    : "rgba(30,30,60,0.1)",
                }}
              />

              {/* Animated icon */}
              <motion.div
                animate={
                  game.winner.isHuman
                    ? { rotate: [0, 8, -8, 0], scale: [1, 1.15, 1] }
                    : { scale: [1, 0.94, 1] }
                }
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="text-7xl mb-4"
              >
                {game.winner.isHuman ? "🏆" : "💔"}
              </motion.div>

              <h2
                className="text-5xl font-display mb-2"
                style={{
                  color: game.winner.isHuman ? "#facc15" : "#94a3b8",
                  textShadow: game.winner.isHuman
                    ? "0 0 30px rgba(250,204,21,0.9)"
                    : "none",
                }}
              >
                {game.winner.isHuman ? "MENANG!" : "KALAH!"}
              </h2>

              <p className="text-white/65 text-base mb-8 font-semibold">
                {game.winner.isHuman
                  ? "Kamu berhasil habiskan kartu pertama! 🎉"
                  : `${game.winner.name} menang kali ini...`}
              </p>

              <div className="flex flex-col gap-3">
                <NeonButton color="yellow" onClick={restartGame}>
                  MAIN LAGI
                </NeonButton>
                <NeonButton
                  color="red"
                  variant="outline"
                  size="sm"
                  onClick={() => setLocation("/menu")}
                >
                  KEMBALI KE MENU
                </NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
