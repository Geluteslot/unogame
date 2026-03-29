import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { NeonButton, NeonInput } from "@/components/NeonElements";
import { UnoBg } from "@/components/UnoBg";
import { UnoHero } from "@/components/UnoHero";
import { ProfilePanel } from "@/components/ProfilePanel";
import { usePlayer } from "@/hooks/use-player";
import { formatRupiah } from "@/lib/utils";

export default function MainMenu() {
  const [, setLocation] = useLocation();
  const { player } = usePlayer();
  const [profileOpen, setProfileOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  const [showPlayerCount, setShowPlayerCount] = useState(false);
  const [selectedCount, setSelectedCount] = useState<2 | 3 | 4 | null>(null);
  const [randomMode, setRandomMode] = useState<"random" | "create" | null>(null);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinInput, setJoinInput] = useState("");

  const displayPlayer = player || {
    displayName: "Pemain",
    balance: 0,
    username: "",
    bank: "",
    accountName: "",
    accountNumber: "",
    transactions: [],
  };

  const handleSelectMode = (mode: "random" | "create") => {
    setRandomMode(mode);
    setShowPlayerCount(true);
  };

  const handleConfirmCount = (count: 2 | 3 | 4) => {
    setSelectedCount(count);
    setShowPlayerCount(false);
    if (randomMode === "random") {
      setLocation(`/waiting-room?type=random&players=${count}`);
    } else {
      setLocation(`/waiting-room?type=create&players=${count}`);
    }
  };

  const handleJoinSubmit = () => {
    if (joinInput.length >= 4) {
      setShowJoinModal(false);
      setLocation(`/waiting-room?code=${joinInput.toUpperCase()}`);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full relative overflow-hidden flex items-center justify-center p-4">
      <UnoBg />

      {/* Top Left Profile Trigger */}
      <motion.button
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setProfileOpen(true)}
        className="absolute top-5 left-5 flex items-center gap-3 pr-4 rounded-full shadow-xl hover:shadow-2xl transition-all z-20"
        style={{ background: "rgba(0,0,0,0.6)", border: "2px solid rgba(255,180,0,0.4)", backdropFilter: "blur(12px)" }}
      >
        <img
          src={`${import.meta.env.BASE_URL}images/avatar-default.png`}
          className="w-12 h-12 rounded-full border-2 border-yellow-400 shadow-[0_0_12px_rgba(255,200,0,0.6)]"
          alt="Profile"
        />
        <div className="text-left py-1">
          <div className="text-white font-bold text-sm">{displayPlayer.displayName}</div>
          <div className="text-yellow-300 text-xs font-bold">{formatRupiah(displayPlayer.balance)}</div>
        </div>
      </motion.button>

      {/* Center Content */}
      <div className="w-full max-w-md space-y-6 text-center mt-16 md:mt-0 relative z-10">
        <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
          <UnoHero compact />
        </motion.div>

        <div className="space-y-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }}>
            <NeonButton color="yellow" size="xl" onClick={() => handleSelectMode("random")}>
              🎲 RANDOM MATCH
            </NeonButton>
          </motion.div>

          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-2 gap-4"
          >
            <NeonButton color="pink" size="lg" onClick={() => handleSelectMode("create")}>
              BUAT ROOM
            </NeonButton>
            <NeonButton color="blue" size="lg" onClick={() => setShowJoinModal(true)}>
              JOIN ROOM
            </NeonButton>
          </motion.div>
        </div>
      </div>

      <ProfilePanel isOpen={profileOpen} onClose={() => setProfileOpen(false)} />

      {/* Player Count Modal */}
      <AnimatePresence>
        {showPlayerCount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              className="w-full max-w-sm rounded-2xl p-8 shadow-2xl text-center"
              style={{ background: "linear-gradient(160deg,rgba(20,3,3,0.97),rgba(80,10,0,0.97))", border: "2px solid rgba(255,180,0,0.5)" }}
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-red-500 to-orange-400 rounded-t-2xl" />
              <h3 className="text-2xl font-display text-yellow-300 mb-2 tracking-widest">PILIH JUMLAH PEMAIN</h3>
              <p className="text-white/60 text-sm mb-6">
                {randomMode === "random" ? "Random Match" : "Buat Room"}
              </p>
              <div className="flex gap-4 justify-center">
                {([2, 3, 4] as const).map((n) => (
                  <motion.button
                    key={n}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleConfirmCount(n)}
                    className="w-20 h-20 rounded-2xl font-display text-3xl text-white font-bold shadow-xl transition-all"
                    style={{
                      background: n === 2 ? "linear-gradient(135deg,#ff4e00,#ec9f05)" : n === 3 ? "linear-gradient(135deg,#e40032,#d9009c)" : "linear-gradient(135deg,#0099e5,#00b4a0)",
                      border: "3px solid rgba(255,255,255,0.25)",
                      boxShadow: "0 0 15px rgba(255,180,0,0.3)"
                    }}
                  >
                    {n}P
                  </motion.button>
                ))}
              </div>
              <button
                onClick={() => setShowPlayerCount(false)}
                className="mt-6 text-white/40 hover:text-white/70 text-sm transition-colors"
              >
                Batal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join Room Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              className="w-full max-w-sm rounded-2xl p-8 shadow-2xl text-center"
              style={{ background: "linear-gradient(160deg,rgba(0,10,30,0.97),rgba(0,20,60,0.97))", border: "2px solid rgba(0,200,255,0.4)" }}
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-400 rounded-t-2xl" />
              <h3 className="text-2xl font-display text-cyan-300 mb-2 tracking-widest">JOIN ROOM</h3>
              <p className="text-white/50 text-sm mb-5">Masukkan kode room untuk bergabung</p>
              <NeonInput
                placeholder="KODE ROOM (contoh: XT9-4P)"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                maxLength={8}
                className="text-center tracking-widest text-xl font-display mb-5"
              />
              <div className="flex gap-3">
                <NeonButton color="blue" size="md" className="flex-1" onClick={handleJoinSubmit}>
                  MASUK
                </NeonButton>
                <NeonButton color="red" size="md" variant="outline" className="flex-1" onClick={() => { setShowJoinModal(false); setJoinInput(""); }}>
                  BATAL
                </NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
