import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { UnoCard, CardColor, CardValue } from "@/components/UnoCard";
import { NeonButton, ParticlesBg } from "@/components/NeonElements";
import { usePlayer } from "@/hooks/use-player";
import { cn } from "@/lib/utils";

type CardData = { id: string; color: CardColor; value: CardValue };

const COLORS: CardColor[] = ["red", "blue", "green", "yellow"];
const VALUES: CardValue[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "+2", "Skip", "Rev"];

const generateRandomCard = (): CardData => ({
  id: Math.random().toString(36).substr(2, 9),
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
  value: VALUES[Math.floor(Math.random() * VALUES.length)],
});

export default function Gameplay() {
  const [, setLocation] = useLocation();
  const { player } = usePlayer();
  
  // Game State
  const [hand, setHand] = useState<CardData[]>([]);
  const [discardPile, setDiscardPile] = useState<CardData>(generateRandomCard());
  const [isMyTurn, setIsMyTurn] = useState(true);
  const [winner, setWinner] = useState<string | null>(null);
  const [unoClaimed, setUnoClaimed] = useState(false);

  // Initialize hand
  useEffect(() => {
    setHand(Array.from({ length: 7 }).map(generateRandomCard));
  }, []);

  const isValidPlay = (card: CardData) => {
    return card.color === discardPile.color || card.value === discardPile.value || card.color === "black";
  };

  const playCard = (card: CardData) => {
    if (!isMyTurn || !isValidPlay(card)) return;

    setHand(prev => prev.filter(c => c.id !== card.id));
    setDiscardPile(card);
    setIsMyTurn(false);
    setUnoClaimed(false);

    // Win condition check will happen after render
  };

  const drawCard = () => {
    if (!isMyTurn) return;
    setHand(prev => [...prev, generateRandomCard()]);
    setIsMyTurn(false);
  };

  // Bot Turn Simulation & Win Check
  useEffect(() => {
    if (hand.length === 0 && !winner) {
      setWinner(player?.displayName || "You");
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      return;
    }

    if (!isMyTurn && !winner) {
      const timer = setTimeout(() => {
        // Bot plays a random card
        setDiscardPile(generateRandomCard());
        setIsMyTurn(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isMyTurn, hand.length, winner, player]);

  return (
    <div className="min-h-[100dvh] w-full relative flex flex-col bg-[#0b0b1a] overflow-hidden">
      <ParticlesBg />
      
      {/* Opponents (Top, Left, Right) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-[-20px]">
        {Array.from({ length: 5 }).map((_, i) => (
          <UnoCard key={`t-${i}`} color="red" value="0" isBack className="scale-50 -ml-10 shadow-none border-2" />
        ))}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/50 px-3 py-1 rounded text-white text-xs font-bold border border-white/20 whitespace-nowrap">
          Player_Bot_1
        </div>
      </div>

      <div className="absolute left-[-40px] top-1/2 -translate-y-1/2 rotate-90 flex gap-[-20px] hidden md:flex">
        {Array.from({ length: 4 }).map((_, i) => (
          <UnoCard key={`l-${i}`} color="red" value="0" isBack className="scale-50 -ml-10 shadow-none border-2" />
        ))}
      </div>

      <div className="absolute right-[-40px] top-1/2 -translate-y-1/2 -rotate-90 flex gap-[-20px] hidden md:flex">
        {Array.from({ length: 6 }).map((_, i) => (
          <UnoCard key={`r-${i}`} color="red" value="0" isBack className="scale-50 -ml-10 shadow-none border-2" />
        ))}
      </div>

      {/* Center Table */}
      <div className="flex-1 flex items-center justify-center gap-10">
        <div className="relative">
          <UnoCard color="red" value="0" isBack onClick={drawCard} isPlayable={isMyTurn} />
          {isMyTurn && (
            <motion.div 
              animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.5, repeat: Infinity }}
              className="absolute -inset-4 border-4 border-dashed border-secondary rounded-2xl pointer-events-none"
            />
          )}
        </div>
        
        <AnimatePresence mode="popLayout">
          <motion.div
            key={discardPile.id}
            initial={{ scale: 1.5, opacity: 0, rotate: Math.random() * 40 - 20 }}
            animate={{ scale: 1, opacity: 1, rotate: Math.random() * 20 - 10 }}
            className="relative"
          >
            <UnoCard color={discardPile.color} value={discardPile.value} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action Buttons */}
      <div className="absolute bottom-[220px] md:bottom-[280px] w-full flex justify-center gap-4 px-4 z-20">
        <AnimatePresence>
          {hand.length === 2 && isMyTurn && !unoClaimed && (
             <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                <NeonButton color="red" onClick={() => setUnoClaimed(true)} className="animate-pulse shadow-[0_0_30px_red]">
                  SAY UNO!
                </NeonButton>
             </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Player Hand */}
      <div className="h-[200px] md:h-[250px] w-full flex items-end justify-center pb-8 px-4 overflow-x-auto no-scrollbar relative z-30 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex gap-[-20px] md:gap-[-10px]">
          <AnimatePresence>
            {hand.map((card, i) => {
              const playable = isMyTurn && isValidPlay(card);
              return (
                <motion.div
                  key={card.id}
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -200, opacity: 0, scale: 0.5 }}
                  className={cn("-ml-8 md:-ml-4 first:ml-0 relative group", playable ? "z-10 hover:z-50" : "")}
                  style={{ zIndex: i }}
                >
                  <UnoCard 
                    color={card.color} 
                    value={card.value} 
                    isPlayable={playable}
                    onClick={() => playCard(card)}
                  />
                  {playable && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-secondary shadow-neon-blue hidden group-hover:block" />
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Winner Modal */}
      <AnimatePresence>
        {winner && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.8, y: 50 }} animate={{ scale: 1, y: 0 }}
              className="glass-panel p-10 rounded-3xl text-center max-w-md w-full border-primary/50 shadow-[0_0_50px_rgba(255,0,127,0.3)] relative overflow-hidden"
            >
              <div className="absolute -top-20 -left-20 w-40 h-40 bg-secondary/30 blur-[50px] rounded-full" />
              <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-primary/30 blur-[50px] rounded-full" />
              
              <h2 className="text-6xl font-display text-white mb-2 text-gradient-neon tracking-widest">VICTORY!</h2>
              <p className="text-xl text-white/80 font-bold mb-8">{winner} takes the crown!</p>
              
              <div className="flex flex-col gap-4">
                <NeonButton color="pink" onClick={() => setLocation("/menu")}>RETURN TO MENU</NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
