import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { NeonButton, NeonInput } from "@/components/NeonElements";
import { UnoBg } from "@/components/UnoBg";
import { UnoHero } from "@/components/UnoHero";
import { usePlayer } from "@/hooks/use-player";

export default function Splash() {
  const [, setLocation] = useLocation();
  const { updatePlayer } = usePlayer();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError(true);
      setTimeout(() => setError(false), 500);
      return;
    }
    setIsLoggingIn(true);
    setTimeout(() => {
      updatePlayer({ username });
      setLocation("/loading");
    }, 1500);
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center relative px-4 overflow-hidden">
      <UnoBg />

      {/* Floating card corner decorations */}
      {[
        { top: "6%",  left: "3%",  rotate: -22, color: "#cc0000" },
        { top: "8%",  right: "4%", rotate:  18, color: "#0044cc" },
        { bottom: "8%", left: "4%",  rotate:  12, color: "#ffbb00" },
        { bottom: "6%", right: "3%", rotate: -16, color: "#007700" },
      ].map((c, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 0.6, y: [0, -14, 0] }}
          transition={{ delay: i * 0.25, duration: 4 + i * 0.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ position: "absolute", top: (c as any).top, left: (c as any).left, right: (c as any).right, bottom: (c as any).bottom }}
        >
          <div
            className="w-14 h-20 md:w-18 md:h-28 rounded-xl shadow-2xl"
            style={{
              background: `linear-gradient(145deg, ${c.color}ee 0%, ${c.color}55 60%, #00000044 100%)`,
              border: "3px solid rgba(255,255,255,0.2)",
              transform: `rotate(${c.rotate}deg)`,
              boxShadow: `0 0 20px ${c.color}66`,
            }}
          />
        </motion.div>
      ))}

      <motion.div
        initial={{ scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.55, type: "spring", stiffness: 180 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-6">
          <UnoHero />
        </div>

        <form
          onSubmit={handleLogin}
          className="rounded-3xl shadow-2xl relative overflow-hidden"
          style={{ background: "linear-gradient(160deg,rgba(20,5,5,0.92) 0%,rgba(60,10,0,0.92) 100%)", border: "2px solid rgba(255,80,0,0.4)" }}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-red-500 to-orange-400" />
          <div className="p-7">
            <motion.div animate={error ? { x: [-10, 10, -10, 10, 0] } : {}} transition={{ duration: 0.4 }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Nama Pengguna</label>
                  <NeonInput
                    placeholder="Masukkan nama pengguna"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Kata Sandi</label>
                  <NeonInput
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <div className="text-right mt-2">
                    <button
                      type="button"
                      onClick={() => setShowForgot(true)}
                      className="text-xs text-orange-300 hover:text-yellow-300 transition-colors underline underline-offset-2"
                    >
                      Lupa Password?
                    </button>
                  </div>
                </div>

                <div className="pt-3 flex flex-col gap-3">
                  <NeonButton type="submit" color="yellow" size="lg" disabled={isLoggingIn}>
                    {isLoggingIn ? "MASUK..." : "LOGIN"}
                  </NeonButton>
                  <NeonButton type="button" color="red" variant="outline" onClick={() => setLocation("/register")}>
                    DAFTAR AKUN
                  </NeonButton>
                </div>
              </div>
            </motion.div>
          </div>
        </form>
      </motion.div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              className="w-full max-w-sm rounded-2xl p-7 shadow-2xl"
              style={{ background: "linear-gradient(160deg,rgba(20,5,5,0.98),rgba(60,10,0,0.98))", border: "2px solid rgba(255,80,0,0.5)" }}
            >
              <h3 className="text-xl font-display text-yellow-300 mb-4 tracking-widest">RESET PASSWORD</h3>
              {resetSent ? (
                <p className="text-green-400 font-bold text-center py-4">✓ Link reset dikirim!</p>
              ) : (
                <>
                  <p className="text-white/70 text-sm mb-4">Masukkan username kamu untuk reset password.</p>
                  <NeonInput
                    placeholder="Nama Pengguna"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="mb-4"
                  />
                  <div className="flex gap-3">
                    <NeonButton color="yellow" size="sm" className="flex-1" onClick={() => { if (resetEmail) setResetSent(true); }}>
                      KIRIM
                    </NeonButton>
                    <NeonButton color="red" size="sm" variant="outline" className="flex-1" onClick={() => setShowForgot(false)}>
                      BATAL
                    </NeonButton>
                  </div>
                </>
              )}
              {resetSent && (
                <NeonButton color="red" size="sm" className="w-full mt-4" onClick={() => { setShowForgot(false); setResetSent(false); setResetEmail(""); }}>
                  TUTUP
                </NeonButton>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
