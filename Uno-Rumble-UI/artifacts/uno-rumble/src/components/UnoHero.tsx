import React from "react";
import { motion } from "framer-motion";

/* ─── Starburst SVG rays ─── */
function Starburst({ size = 280 }: { size?: number }) {
  const rays = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * 360) / 24;
    const rad = (angle * Math.PI) / 180;
    const inner = size * 0.38;
    const outer = size * 0.5;
    const x1 = size / 2 + Math.cos(rad) * inner;
    const y1 = size / 2 + Math.sin(rad) * inner;
    const x2 = size / 2 + Math.cos(rad) * outer;
    const y2 = size / 2 + Math.sin(rad) * outer;
    const w1 = 5;
    const w2 = 1.5;
    const perp = rad + Math.PI / 2;
    return (
      <polygon
        key={i}
        points={`
          ${x1 + Math.cos(perp) * w1},${y1 + Math.sin(perp) * w1}
          ${x1 - Math.cos(perp) * w1},${y1 - Math.sin(perp) * w1}
          ${x2 - Math.cos(perp) * w2},${y2 - Math.sin(perp) * w2}
          ${x2 + Math.cos(perp) * w2},${y2 + Math.sin(perp) * w2}
        `}
        fill={i % 2 === 0 ? "rgba(255,200,0,0.85)" : "rgba(255,120,0,0.55)"}
      />
    );
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
    >
      {rays}
    </svg>
  );
}

/* ─── Main hero branding ─── */
export function UnoHero({ compact = false }: { compact?: boolean }) {
  const logoSize  = compact ? 100 : 130;
  const badgeSize = compact ? 160 : 210;

  return (
    <div className="flex flex-col items-center select-none">
      {/* ── Badge + Starburst + Logo ── */}
      <div className="relative flex items-center justify-center" style={{ width: badgeSize, height: badgeSize }}>
        {/* Spinning starburst */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0"
        >
          <Starburst size={badgeSize} />
        </motion.div>

        {/* Outer glow ring */}
        <motion.div
          animate={{ boxShadow: [
            "0 0 30px 8px rgba(255,180,0,0.55), 0 0 60px 15px rgba(200,0,0,0.4)",
            "0 0 50px 14px rgba(255,220,0,0.75), 0 0 90px 25px rgba(255,80,0,0.5)",
            "0 0 30px 8px rgba(255,180,0,0.55), 0 0 60px 15px rgba(200,0,0,0.4)",
          ]}}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute rounded-full"
          style={{ width: badgeSize * 0.78, height: badgeSize * 0.78, background: "transparent" }}
        />

        {/* Badge oval (UNO-style dark red oval) */}
        <div
          className="relative flex items-center justify-center rounded-full z-10 overflow-hidden"
          style={{
            width: badgeSize * 0.74,
            height: badgeSize * 0.74,
            background: "radial-gradient(ellipse at 40% 35%, #c0392b 0%, #7b0e0e 55%, #3d0505 100%)",
            border: "4px solid rgba(255,200,0,0.85)",
            boxShadow: "inset 0 2px 10px rgba(255,200,0,0.3), inset 0 -2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {/* Inner shimmer sweep */}
          <motion.div
            animate={{ x: ["-160%", "200%"] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
            className="absolute inset-0 pointer-events-none z-20"
            style={{ background: "linear-gradient(105deg,transparent 30%,rgba(255,255,255,0.45) 50%,transparent 70%)" }}
          />

          {/* UNO logo image – transparent PNG, no white bg */}
          <motion.img
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            src={`${import.meta.env.BASE_URL}images/uno-logo-nobg.png`}
            alt="UNO"
            style={{
              width: logoSize,
              height: "auto",
              filter: "drop-shadow(0 0 14px #ffdd00) drop-shadow(0 0 6px #ff4400) drop-shadow(0 3px 6px rgba(0,0,0,0.95))",
              position: "relative",
              zIndex: 10,
            }}
          />
        </div>
      </div>

      {/* ── "SLOTS" Title ── */}
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="relative mt-1"
      >
        <motion.h1
          animate={{
            textShadow: [
              "0 1px 0 #cc2200, 0 2px 0 #aa1a00, 0 3px 0 #881300, 0 4px 0 #660d00, 0 6px 0 #440800, 0 10px 25px rgba(0,0,0,0.7), 0 0 35px rgba(255,180,0,0.5)",
              "0 1px 0 #cc2200, 0 2px 0 #aa1a00, 0 3px 0 #881300, 0 4px 0 #660d00, 0 6px 0 #440800, 0 10px 25px rgba(0,0,0,0.7), 0 0 60px rgba(255,220,0,0.8)",
              "0 1px 0 #cc2200, 0 2px 0 #aa1a00, 0 3px 0 #881300, 0 4px 0 #660d00, 0 6px 0 #440800, 0 10px 25px rgba(0,0,0,0.7), 0 0 35px rgba(255,180,0,0.5)",
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="font-display tracking-widest italic"
          style={{
            fontSize: compact ? "3.8rem" : "5.5rem",
            lineHeight: 1,
            color: "#FFE566",
            WebkitTextStroke: compact ? "2px #b80000" : "3px #aa0000",
            letterSpacing: "0.12em",
            transform: "skewX(-4deg)",
          }}
        >
          SLOTS
        </motion.h1>

        {/* Decorative underline bar */}
        <motion.div
          animate={{ scaleX: [0.7, 1, 0.7], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="h-1.5 rounded-full mt-1 mx-auto"
          style={{
            width: "85%",
            background: "linear-gradient(90deg, transparent, #ffcc00, #ff6600, #ffcc00, transparent)",
            boxShadow: "0 0 10px rgba(255,180,0,0.7)",
          }}
        />
      </motion.div>

      {/* ── Tagline ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mt-3 px-4 text-center"
      >
        {/* Decorative side lines */}
        <div className="flex items-center gap-2 justify-center mb-1">
          <div className="h-px flex-1 max-w-[60px]" style={{ background: "linear-gradient(90deg,transparent,rgba(255,200,0,0.7))" }} />
          <span className="text-yellow-400 text-xs font-bold tracking-widest">✦</span>
          <div className="h-px flex-1 max-w-[60px]" style={{ background: "linear-gradient(270deg,transparent,rgba(255,200,0,0.7))" }} />
        </div>

        <p
          className="font-sans font-extrabold uppercase"
          style={{
            fontSize: compact ? "0.6rem" : "0.72rem",
            letterSpacing: "0.18em",
            color: "#FFD166",
            textShadow: "0 1px 6px rgba(0,0,0,0.8), 0 0 12px rgba(255,180,0,0.5)",
            lineHeight: 1.5,
          }}
        >
          Fight Friends or Random Rivals
          <br />
          <span style={{ color: "#FF9F1C", letterSpacing: "0.25em" }}>in Chaos Cards!</span>
        </p>
      </motion.div>
    </div>
  );
}
