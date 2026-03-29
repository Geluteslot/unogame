import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { NeonButton } from "@/components/NeonElements";
import { UnoBg } from "@/components/UnoBg";
import { usePlayer } from "@/hooks/use-player";

const FAKE_NAMES = ["ShadowAce", "CardShark99", "WildJoker", "UnoKing", "DealMaster", "FlipLord", "ChaosCard", "RumbleBoss"];

function randomName() {
  return FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)] + "_" + Math.floor(Math.random() * 999);
}

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("") + "-" +
    Array.from({ length: 2 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default function WaitingRoom() {
  const [, setLocation] = useLocation();
  const { player } = usePlayer();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [roomCode] = useState(randomCode);

  // Read player count from URL query
  const params = new URLSearchParams(window.location.search);
  const maxPlayers = Math.min(4, Math.max(2, Number(params.get("players") || 4)));

  // Build initial slots: slot 1 = the user, rest = waiting
  const [players, setPlayers] = useState(() => [
    {
      id: 1,
      name: player?.displayName || "Kamu",
      avatar: `${import.meta.env.BASE_URL}images/avatar-default.png`,
      ready: true,
    },
    ...Array.from({ length: maxPlayers - 1 }, (_, i) => ({
      id: i + 2,
      name: "Menunggu...",
      avatar: null as string | null,
      ready: false,
    })),
  ]);

  // Simulate players joining one by one
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    for (let idx = 0; idx < maxPlayers - 1; idx++) {
      const slotId = idx + 2;
      timers.push(
        setTimeout(() => {
          setPlayers((prev) =>
            prev.map((p) =>
              p.id === slotId
                ? { ...p, name: randomName(), avatar: `${import.meta.env.BASE_URL}images/avatar-default.png`, ready: true }
                : p
            )
          );
          // Last player joined → start countdown
          if (slotId === maxPlayers) {
            setTimeout(() => setCountdown(5), 400);
          }
        }, (idx + 1) * 1800)
      );
    }

    return () => timers.forEach(clearTimeout);
  }, [maxPlayers]);

  // Countdown
  useEffect(() => {
    if (countdown === null || countdown <= 0) {
      if (countdown === 0) setLocation(`/gameplay?players=${maxPlayers}`);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown, setLocation]);

  const gridCols = maxPlayers === 2 ? "grid-cols-2" : maxPlayers === 3 ? "grid-cols-3" : "grid-cols-2 md:grid-cols-4";

  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col items-center justify-center p-4 overflow-hidden">
      <UnoBg />

      {/* Room code */}
      <div className="text-center mb-10 relative z-10">
        <h2 className="text-base text-yellow-300 font-display tracking-[0.35em] mb-3 uppercase">Kode Room</h2>
        <motion.div
          animate={{ boxShadow: ["0 0 15px rgba(255,180,0,0.4)", "0 0 35px rgba(255,60,0,0.7)", "0 0 15px rgba(255,180,0,0.4)"] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-4xl md:text-6xl font-display text-white tracking-[0.3em] px-8 py-4 rounded-2xl inline-block"
          style={{ background: "rgba(0,0,0,0.55)", border: "3px solid rgba(255,180,0,0.6)" }}
        >
          {roomCode}
        </motion.div>
        <p className="text-white/40 text-xs mt-3 tracking-wider">{maxPlayers}P • Menunggu pemain...</p>
      </div>

      {/* Player slots */}
      <div className={`grid ${gridCols} gap-6 md:gap-10 max-w-3xl w-full relative z-10`}>
        {players.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.08, type: "spring", stiffness: 200 }}
            className="flex flex-col items-center gap-3"
          >
            <motion.div
              animate={p.ready ? { scale: [1, 1.06, 1], boxShadow: ["0 0 15px rgba(255,200,0,0.4)", "0 0 25px rgba(255,200,0,0.7)", "0 0 15px rgba(255,200,0,0.4)"] } : {}}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className={`w-20 h-20 md:w-28 md:h-28 rounded-full border-4 flex items-center justify-center overflow-hidden transition-all duration-500 ${
                p.ready ? "border-yellow-400" : "border-white/20 border-dashed animate-pulse"
              }`}
            >
              {p.avatar ? (
                <motion.img
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  src={p.avatar}
                  alt={p.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white/30 text-3xl font-display">?</span>
              )}
            </motion.div>
            <div className={`font-bold tracking-wider text-center text-xs md:text-sm truncate max-w-[90px] md:max-w-[120px] ${p.ready ? "text-white" : "text-white/30"}`}>
              {p.name}
            </div>
            {p.ready && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="text-[10px] font-bold px-2 py-0.5 rounded-full text-black"
                style={{ background: "linear-gradient(90deg,#ffcc00,#ff6600)" }}>
                SIAP
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Countdown overlay */}
      <AnimatePresence>
        {countdown !== null && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center"
            style={{ background: "rgba(0,0,0,0.87)", backdropFilter: "blur(8px)" }}
          >
            <motion.p
              initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              className="text-yellow-300 font-display tracking-[0.3em] text-2xl mb-6 uppercase"
            >
              Pertandingan dimulai dalam
            </motion.p>
            <AnimatePresence mode="popLayout">
              <motion.div
                key={countdown}
                initial={{ scale: 2.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.3, opacity: 0 }}
                transition={{ duration: 0.4, type: "spring" }}
                className="font-display text-white select-none"
                style={{
                  fontSize: "clamp(8rem,25vw,14rem)",
                  lineHeight: 1,
                  textShadow: "0 0 40px #ffcc00, 0 0 80px #ff4e00",
                  WebkitTextStroke: "4px #c00000",
                }}
              >
                {countdown === 0 ? "GO!" : countdown}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-5 left-5 z-20">
        <NeonButton color="red" variant="outline" size="sm" onClick={() => setLocation("/menu")}>
          ← Keluar
        </NeonButton>
      </div>
    </div>
  );
}
