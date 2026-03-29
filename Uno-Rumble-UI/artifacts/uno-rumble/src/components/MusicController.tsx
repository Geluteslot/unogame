/**
 * MusicController.tsx
 *
 * Floating music toggle button.
 * • Auto-starts music on first user interaction (required by browser policy)
 * • Reacts to route changes to switch tracks (menu ↔ game)
 * • Persists mute preference in localStorage
 */

import React, { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { music } from "@/lib/music";

const STORAGE_KEY = "uno_music_muted";

export function MusicController() {
  const [location]  = useLocation();
  const [started,   setStarted]  = useState(false);
  const [muted,     setMuted]    = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; }
  });
  const [showHint,  setShowHint] = useState(false);

  // ── Start music on first interaction ──────────────────────────────────────
  useEffect(() => {
    if (started) return;
    const start = () => {
      setStarted(true);
      music.setTrackForPath(location);
      // Show a brief "Music on" hint
      setShowHint(true);
      setTimeout(() => setShowHint(false), 2500);
    };
    document.addEventListener("click",      start, { once: true });
    document.addEventListener("touchstart", start, { once: true });
    document.addEventListener("keydown",    start, { once: true });
    return () => {
      document.removeEventListener("click",      start);
      document.removeEventListener("touchstart", start);
      document.removeEventListener("keydown",    start);
    };
  }, [started, location]);

  // ── Switch track when route changes ──────────────────────────────────────
  useEffect(() => {
    if (!started) return;
    music.setTrackForPath(location);
  }, [location, started]);

  // ── Restore mute state on mount ──────────────────────────────────────────
  useEffect(() => {
    if (muted && music.isMuted() !== muted) {
      music.toggleMute();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Toggle handler ────────────────────────────────────────────────────────
  const toggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation(); // don't count this click as the "first interaction" twice
    if (!started) {
      // First interaction via the button itself
      setStarted(true);
      music.setTrackForPath(location);
      setShowHint(true);
      setTimeout(() => setShowHint(false), 2500);
      return;
    }
    const nowMuted = music.toggleMute();
    setMuted(nowMuted);
    try { localStorage.setItem(STORAGE_KEY, nowMuted ? "1" : "0"); } catch {}
  }, [started, location]);

  const icon = !started ? "🎵" : muted ? "🔇" : "🎶";
  const label = !started ? "Tap untuk nyalakan musik"
    : muted ? "Musik mati — tap untuk nyalakan"
    : "Musik hidup — tap untuk matikan";

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={toggle}
        aria-label={label}
        title={label}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.88 }}
        className="fixed bottom-4 right-4 z-[200] w-11 h-11 rounded-full flex items-center justify-center text-xl select-none"
        style={{
          background: "rgba(0,0,0,0.65)",
          border: "1.5px solid rgba(255,255,255,0.2)",
          backdropFilter: "blur(12px)",
          boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
        }}
        animate={
          !started
            ? { boxShadow: ["0 4px 20px rgba(0,0,0,0.5)", "0 0 20px rgba(250,204,21,0.6)", "0 4px 20px rgba(0,0,0,0.5)"] }
            : {}
        }
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <motion.span
          key={icon}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          {icon}
        </motion.span>
      </motion.button>

      {/* Hint toast */}
      <AnimatePresence>
        {showHint && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-[60px] right-4 z-[200] px-3 py-2 rounded-xl text-xs text-white font-semibold whitespace-nowrap"
            style={{
              background: "rgba(0,0,0,0.75)",
              border: "1px solid rgba(255,255,255,0.15)",
              backdropFilter: "blur(10px)",
            }}
          >
            🎵 Musik latar aktif!
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
