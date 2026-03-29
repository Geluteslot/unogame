import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type CardColor = "red" | "blue" | "green" | "yellow" | "black";
export type CardValue = "0"|"1"|"2"|"3"|"4"|"5"|"6"|"7"|"8"|"9"|"+2"|"+4"|"Skip"|"Rev"|"Wild";

interface UnoCardProps {
  color: CardColor;
  value: CardValue;
  isPlayable?: boolean;
  onClick?: () => void;
  className?: string;
  isBack?: boolean;
}

export function UnoCard({ color, value, isPlayable = false, onClick, className, isBack = false }: UnoCardProps) {
  const colorMap = {
    red: "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]",
    blue: "bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)]",
    green: "bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]",
    yellow: "bg-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.4)]",
    black: "bg-gray-900 shadow-[0_0_15px_rgba(0,0,0,0.6)]",
  };

  if (isBack) {
    return (
      <div className={cn("w-20 h-32 md:w-24 md:h-36 rounded-xl border-4 border-white bg-gray-900 flex items-center justify-center shadow-xl flex-shrink-0", className)}>
        <div className="w-16 h-24 md:w-20 md:h-28 rounded-full border-2 border-white flex items-center justify-center transform -rotate-12 bg-primary">
          <span className="text-2xl md:text-3xl font-display text-white drop-shadow-md">UNO</span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={isPlayable ? { y: -15, scale: 1.05 } : {}}
      whileTap={isPlayable ? { scale: 0.95 } : {}}
      onClick={isPlayable ? onClick : undefined}
      className={cn(
        "w-20 h-32 md:w-28 md:h-40 rounded-xl border-[4px] border-white flex items-center justify-center relative shadow-xl flex-shrink-0 transition-colors",
        colorMap[color],
        isPlayable ? "cursor-pointer hover:border-accent" : "opacity-80 cursor-not-allowed grayscale-[30%]",
        className
      )}
    >
      {/* Center Oval */}
      <div className="w-16 h-24 md:w-20 md:h-28 rounded-[40%] border-[3px] border-white flex items-center justify-center transform -rotate-12 bg-white/20 backdrop-blur-sm">
        <span 
          className="text-4xl md:text-5xl font-display text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)]"
          style={{ textShadow: "2px 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000" }}
        >
          {value}
        </span>
      </div>
      
      {/* Corner indicators */}
      <span className="absolute top-1 left-2 text-sm md:text-lg font-display text-white drop-shadow-md">{value}</span>
      <span className="absolute bottom-1 right-2 text-sm md:text-lg font-display text-white drop-shadow-md rotate-180">{value}</span>
    </motion.div>
  );
}
