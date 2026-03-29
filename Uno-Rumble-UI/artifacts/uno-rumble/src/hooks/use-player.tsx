import React, { createContext, useContext, useEffect, useState } from "react";

export type TransactionType = "deposit" | "withdraw";
export type TransactionStatus = "pending" | "success" | "failed";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  date: string;
}

export interface PlayerData {
  username: string;
  displayName: string;
  bank: string;
  accountName: string;
  accountNumber: string;
  balance: number;
  transactions: Transaction[];
}

interface PlayerContextType {
  player: PlayerData | null;
  updatePlayer: (data: Partial<PlayerData>) => void;
  logout: () => void;
  addTransaction: (tx: Omit<Transaction, "id" | "date" | "status">) => void;
  refreshBalance: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<PlayerData | null>(() => {
    try {
      const stored = localStorage.getItem("uno_player");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (player) {
      localStorage.setItem("uno_player", JSON.stringify(player));
    } else {
      localStorage.removeItem("uno_player");
    }
  }, [player]);

  const updatePlayer = (data: Partial<PlayerData>) => {
    setPlayer((prev) => {
      if (!prev) {
        return {
          username: "",
          displayName: "",
          bank: "",
          accountName: "",
          accountNumber: "",
          balance: 0,
          transactions: [],
          ...data,
        };
      }
      return { ...prev, ...data };
    });
  };

  const logout = () => setPlayer(null);

  const addTransaction = (tx: Omit<Transaction, "id" | "date" | "status">) => {
    const newTx: Transaction = {
      ...tx,
      id: Math.random().toString(36).substring(2, 9),
      date: new Date().toISOString(),
      status: "pending",
    };
    
    setPlayer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        transactions: [newTx, ...prev.transactions],
      };
    });
  };

  const refreshBalance = () => {
    // Simulate finding a small random bonus or processing a transaction
    setPlayer((prev) => {
      if (!prev) return null;
      
      // Update pending deposits to success randomly for fake data
      const updatedTxs = prev.transactions.map(t => {
        if (t.status === 'pending' && Math.random() > 0.3) {
          if (t.type === 'deposit') prev.balance += t.amount;
          if (t.type === 'withdraw') prev.balance -= t.amount;
          return { ...t, status: 'success' as TransactionStatus };
        }
        return t;
      });

      // Small random change just for interaction feel
      const randomBonus = Math.random() > 0.8 ? Math.floor(Math.random() * 5000) : 0;
      
      return {
        ...prev,
        balance: prev.balance + randomBonus,
        transactions: updatedTxs
      };
    });
  };

  return (
    <PlayerContext.Provider value={{ player, updatePlayer, logout, addTransaction, refreshBalance }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return context;
}
