/**
 * UNO-authentic full-screen background:
 * – Deep crimson base
 * – Tiled diamond/oval card-back pattern (SVG data URI)
 * – Radial spotlight + vignette
 * – Animated glow orbs in the four UNO card colours
 * – Rising coloured particles
 */
import React from "react";
import { motion } from "framer-motion";

/* SVG tile – one UNO "card back" oval cell, 80×80 px */
const TILE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'>
  <rect width='80' height='80' fill='none'/>
  <ellipse cx='40' cy='40' rx='22' ry='30' fill='none' stroke='rgba(255,255,255,0.07)' stroke-width='2'/>
  <ellipse cx='40' cy='40' rx='12' ry='16' fill='none' stroke='rgba(255,255,255,0.05)' stroke-width='1'/>
  <line x1='18' y1='40' x2='62' y2='40' stroke='rgba(255,255,255,0.04)' stroke-width='1'/>
  <line x1='40' y1='10' x2='40' y2='70' stroke='rgba(255,255,255,0.04)' stroke-width='1'/>
</svg>`;
const TILE_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(TILE_SVG)}")`;

const ORBS = [
  { color: "#cc0000", x: "10%",  y: "15%", size: 260, delay: 0 },
  { color: "#ffbb00", x: "85%",  y: "10%", size: 200, delay: 0.8 },
  { color: "#0044cc", x: "90%",  y: "75%", size: 230, delay: 1.6 },
  { color: "#007700", x: "8%",   y: "78%", size: 190, delay: 2.4 },
  { color: "#ff6600", x: "50%",  y: "50%", size: 320, delay: 1.2 },
];

const PARTICLE_COLORS = ["#ff2222","#ffcc00","#2255ff","#00bb00","#ff8800","#ff44cc"];

export function UnoBg() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {/* Deep crimson base */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(160deg,#1a0000 0%,#4a0000 40%,#2a0000 100%)" }} />

      {/* Card-back tile pattern */}
      <div
        className="absolute inset-0 opacity-100"
        style={{ backgroundImage: TILE_URL, backgroundSize: "80px 80px" }}
      />

      {/* Radial spotlight in centre */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 65% 55% at 50% 48%, rgba(180,30,0,0.55) 0%, transparent 75%)" }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 45%, rgba(0,0,0,0.7) 100%)" }}
      />

      {/* UNO-colour glow orbs */}
      {ORBS.map((o, i) => (
        <motion.div
          key={i}
          animate={{ opacity: [0.18, 0.32, 0.18], scale: [1, 1.18, 1] }}
          transition={{ duration: 4.5 + i * 0.6, repeat: Infinity, ease: "easeInOut", delay: o.delay }}
          style={{
            position: "absolute",
            left: o.x, top: o.y,
            width: o.size, height: o.size,
            borderRadius: "50%",
            background: o.color,
            filter: "blur(70px)",
            transform: "translate(-50%,-50%)",
          }}
        />
      ))}

      {/* Rising particles */}
      {Array.from({ length: 36 }).map((_, i) => {
        const col = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
        return (
          <motion.div
            key={`p${i}`}
            style={{
              position: "absolute",
              width: i % 4 === 0 ? 7 : 4,
              height: i % 4 === 0 ? 7 : 4,
              borderRadius: "50%",
              background: col,
              boxShadow: `0 0 8px ${col}`,
              left: `${(i * 2.8 + 1.4) % 100}%`,
              bottom: `-${Math.random() * 10}%`,
            }}
            animate={{
              y: [0, -(500 + (i % 5) * 100)],
              x: [0, (i % 2 === 0 ? 1 : -1) * (15 + (i % 6) * 12)],
              opacity: [0, 0.9, 0.5, 0],
              scale: [1, 1.3, 0.8, 0],
            }}
            transition={{
              duration: 7 + (i % 6) * 1.6,
              repeat: Infinity,
              ease: "easeOut",
              delay: (i * 0.31) % 10,
            }}
          />
        );
      })}

      {/* Shimmer sweep */}
      <motion.div
        animate={{ x: ["-130%", "230%"] }}
        transition={{ duration: 5.5, repeat: Infinity, repeatDelay: 5, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(105deg,transparent 38%,rgba(255,200,80,0.06) 50%,transparent 62%)",
        }}
      />
    </div>
  );
}
