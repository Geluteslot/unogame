import React, { useEffect, useRef } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface NeonButtonProps extends HTMLMotionProps<"button"> {
  color?: "pink" | "blue" | "yellow" | "green" | "red";
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "solid" | "outline";
}

export function NeonButton({
  color = "pink",
  size = "md",
  variant = "solid",
  className,
  children,
  ...props
}: NeonButtonProps) {
  const baseClasses =
    "relative font-display tracking-widest uppercase transition-all duration-300 rounded-xl overflow-hidden group";

  const sizeClasses = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-xl",
    lg: "px-8 py-4 text-2xl",
    xl: "px-12 py-6 text-3xl w-full",
  };

  const colorConfig = {
    pink: {
      solid: "bg-primary text-white shadow-neon-pink border border-pink-400 hover:bg-pink-400",
      outline:
        "bg-transparent text-primary border-2 border-primary shadow-[0_0_10px_rgba(255,0,127,0.3)] hover:shadow-neon-pink hover:bg-primary/20",
    },
    blue: {
      solid: "bg-secondary text-black shadow-neon-blue border border-cyan-300 hover:bg-cyan-300",
      outline:
        "bg-transparent text-secondary border-2 border-secondary shadow-[0_0_10px_rgba(0,240,255,0.3)] hover:shadow-neon-blue hover:bg-secondary/20",
    },
    yellow: {
      solid: "bg-accent text-black shadow-neon-yellow border border-yellow-300 hover:bg-yellow-300",
      outline:
        "bg-transparent text-accent border-2 border-accent shadow-[0_0_10px_rgba(255,230,0,0.3)] hover:shadow-neon-yellow hover:bg-accent/20",
    },
    green: {
      solid:
        "bg-green-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.6)] border border-green-400 hover:bg-green-400",
      outline:
        "bg-transparent text-green-400 border-2 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)] hover:shadow-[0_0_15px_rgba(34,197,94,0.6)] hover:bg-green-500/20",
    },
    red: {
      solid:
        "bg-destructive text-white shadow-[0_0_15px_rgba(239,68,68,0.6)] border border-red-400 hover:bg-red-400",
      outline:
        "bg-transparent text-red-400 border-2 border-destructive shadow-[0_0_10px_rgba(239,68,68,0.3)] hover:shadow-[0_0_15px_rgba(239,68,68,0.6)] hover:bg-destructive/20",
    },
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={cn(baseClasses, sizeClasses[size], colorConfig[color][variant], className)}
      {...props}
    >
      <span className="relative z-10">{children}</span>
      <div className="absolute inset-0 h-full w-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0" />
    </motion.button>
  );
}

export function NeonInput({
  className,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  return (
    <div className="w-full flex flex-col gap-1">
      <input
        className={cn(
          "w-full bg-black/40 border-2 border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:border-secondary focus:shadow-neon-blue transition-all duration-300",
          error &&
            "border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] focus:border-red-500 focus:shadow-[0_0_15px_rgba(239,68,68,0.5)]",
          className
        )}
        {...props}
      />
      {error && <span className="text-red-400 text-sm font-medium px-1">{error}</span>}
    </div>
  );
}

/* UNO-themed particle colors */
const PARTICLE_COLORS = [
  "#ff0000", // UNO red
  "#0055ff", // UNO blue
  "#00aa00", // UNO green
  "#ffcc00", // UNO yellow
  "#ff6600", // orange accent
  "#ff00aa", // hot pink
];

const CARD_GLOWS = [
  { color: "#ff0000", x: "12%", y: "18%", size: 180 },
  { color: "#ffcc00", x: "78%", y: "12%", size: 140 },
  { color: "#0055ff", x: "88%", y: "70%", size: 160 },
  { color: "#00aa00", x: "8%", y: "75%", size: 130 },
  { color: "#ff6600", x: "50%", y: "50%", size: 220 },
];

/* Floating mini UNO card shapes */
function FloatingCard({ color, x, y, rotate, delay, size = 1 }: {
  color: string; x: string; y: string; rotate: number; delay: number; size?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: [0, 0.45, 0.3, 0.45, 0], y: [60, -20, -40, -20, -80] }}
      transition={{ delay, duration: 8 + delay * 0.5, repeat: Infinity, ease: "easeInOut" }}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: `${44 * size}px`,
        height: `${64 * size}px`,
        borderRadius: "8px",
        background: `linear-gradient(135deg, ${color}cc 0%, #00000088 100%)`,
        border: "2px solid rgba(255,255,255,0.25)",
        transform: `rotate(${rotate}deg)`,
        boxShadow: `0 0 18px ${color}66`,
        pointerEvents: "none",
      }}
    />
  );
}

const FLOAT_CARDS = [
  { color: "#ff0000", x: "5%",  y: "10%", rotate: -18, delay: 0,   size: 0.9 },
  { color: "#ffcc00",x: "85%", y: "5%",  rotate: 14,  delay: 1.2, size: 0.8 },
  { color: "#0055ff",x: "92%", y: "55%", rotate: -10, delay: 0.6, size: 1.0 },
  { color: "#00aa00",x: "2%",  y: "62%", rotate: 20,  delay: 2.0, size: 0.85},
  { color: "#ff6600",x: "70%", y: "82%", rotate: -22, delay: 0.8, size: 0.75},
  { color: "#ff00aa",x: "25%", y: "88%", rotate: 8,   delay: 1.6, size: 0.8 },
  { color: "#ffcc00",x: "55%", y: "3%",  rotate: -6,  delay: 2.5, size: 0.7 },
  { color: "#0055ff",x: "15%", y: "35%", rotate: 25,  delay: 3.0, size: 0.65},
];

export function ParticlesBg() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {/* Radial glow orbs */}
      {CARD_GLOWS.map((g, i) => (
        <motion.div
          key={`glow-${i}`}
          animate={{ opacity: [0.18, 0.32, 0.18], scale: [1, 1.15, 1] }}
          transition={{ duration: 4 + i * 0.7, repeat: Infinity, ease: "easeInOut", delay: i * 0.5 }}
          style={{
            position: "absolute",
            left: g.x,
            top: g.y,
            width: g.size,
            height: g.size,
            borderRadius: "50%",
            background: g.color,
            filter: "blur(60px)",
            transform: "translate(-50%,-50%)",
          }}
        />
      ))}

      {/* Floating card silhouettes */}
      {FLOAT_CARDS.map((c, i) => (
        <FloatingCard key={`card-${i}`} {...c} />
      ))}

      {/* Rising particles */}
      {Array.from({ length: 40 }).map((_, i) => {
        const col = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
        return (
          <motion.div
            key={`pt-${i}`}
            className="absolute rounded-full"
            style={{
              background: col,
              boxShadow: `0 0 8px ${col}`,
              width: i % 5 === 0 ? "6px" : "4px",
              height: i % 5 === 0 ? "6px" : "4px",
              left: `${(i * 2.5 + 1) % 100}%`,
              top: `${90 + Math.random() * 10}%`,
            }}
            animate={{
              y: [0, -(600 + (i % 4) * 120)],
              x: [0, (i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 15)],
              opacity: [0, 0.9, 0.6, 0],
              scale: [1, 1.4, 0.8, 0],
            }}
            transition={{
              duration: 7 + (i % 6) * 1.5,
              repeat: Infinity,
              ease: "easeOut",
              delay: (i * 0.27) % 9,
            }}
          />
        );
      })}

      {/* Shimmer sweep */}
      <motion.div
        animate={{ x: ["-120%", "220%"] }}
        transition={{ duration: 5, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(105deg, transparent 40%, rgba(255,220,100,0.07) 50%, transparent 60%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
