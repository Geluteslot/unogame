import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { NeonButton, NeonInput } from "@/components/NeonElements";
import { UnoBg } from "@/components/UnoBg";
import { usePlayer } from "@/hooks/use-player";

export default function Loading() {
  const [, setLocation] = useLocation();
  const { player, updatePlayer } = usePlayer();
  const [progress, setProgress] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          if (player && !player.displayName) {
            setShowModal(true);
          } else {
            setLocation("/menu");
          }
          return 100;
        }
        return p + 2;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [player, setLocation]);

  const handleSaveName = () => {
    if (!displayName.trim()) return;
    updatePlayer({ displayName });
    setLocation("/menu");
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center relative px-4 overflow-hidden">
      <UnoBg />

      {!showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full max-w-md text-center space-y-8 relative z-10"
        >
          <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1, repeat: Infinity }}>
            <img
              src={`${import.meta.env.BASE_URL}images/uno-logo-nobg.png`}
              alt="UNO"
              className="w-28 h-auto mx-auto mb-4"
              style={{ filter: "drop-shadow(0 0 14px #ffdd00) drop-shadow(0 0 6px #ff4400) drop-shadow(0 3px 6px rgba(0,0,0,0.9))" }}
            />
            <h2
              className="text-4xl md:text-6xl font-display text-white tracking-widest drop-shadow-2xl"
              style={{ textShadow: "0 0 20px #ffcc00, 0 4px 0 #8b000088", WebkitTextStroke: "2px #c00000" }}
            >
              SIAP TEMPUR!
            </h2>
          </motion.div>

          <div
            className="w-full h-6 rounded-full overflow-hidden p-1"
            style={{ background: "rgba(0,0,0,0.4)", border: "2px solid rgba(255,180,0,0.4)", boxShadow: "0 0 15px rgba(255,100,0,0.3)" }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, #ff4e00, #ec9f05, #ffe000)",
                boxShadow: "0 0 10px rgba(255,180,0,0.6)",
              }}
              initial={{ width: 0 }}
            />
          </div>
          <p className="text-yellow-300 font-bold tracking-widest text-lg">{progress}%</p>
        </motion.div>
      )}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-3xl p-8 shadow-2xl relative text-center z-10"
            style={{ background: "linear-gradient(160deg,rgba(20,3,3,0.97),rgba(80,10,0,0.97))", border: "2px solid rgba(255,180,0,0.5)" }}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-red-500 to-orange-400 rounded-t-3xl" />
            <img
              src={`${import.meta.env.BASE_URL}images/uno-logo-nobg.png`}
              alt="UNO"
              className="w-16 h-auto mx-auto mb-4"
              style={{ filter: "drop-shadow(0 0 10px #ffdd00) drop-shadow(0 0 4px #ff4400)" }}
            />
            <h3 className="text-2xl font-display text-yellow-300 tracking-widest mb-2">NAMA PEMAIN</h3>
            <p className="text-sm text-orange-200/70 mb-5">
              Nama ini akan terlihat oleh pemain lain di arena.
            </p>

            <NeonInput
              placeholder="cth. KartuMaster99"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="text-center text-xl font-bold tracking-wider mb-5"
              maxLength={15}
            />

            <NeonButton color="yellow" size="lg" className="w-full text-black" onClick={handleSaveName}>
              KONFIRMASI NAMA
            </NeonButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
