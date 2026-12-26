"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type GameId = "genshin" | "hsr" | "zzz";

export const GAMES: {
  id: GameId;
  name: string;
  description: string;
}[] = [
  {
    id: "genshin",
    name: "Genshin Impact",
    description: "Track characters, weapons & artifacts",
  },
  { id: "hsr", name: "Honkai: Star Rail", description: "Coming soon" },
  { id: "zzz", name: "Zenless Zone Zero", description: "Coming soon" },
];

const STORAGE_KEY = "gachasavior-selected-game";

interface GameContextType {
  selectedGameId: GameId;
  setSelectedGameId: (id: GameId) => void;
  selectedGame: (typeof GAMES)[number];
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [selectedGameId, setSelectedGameIdState] = useState<GameId>("genshin");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as GameId | null;
      if (stored && GAMES.some((g) => g.id === stored)) {
        setSelectedGameIdState(stored);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setSelectedGameId = useCallback((id: GameId) => {
    setSelectedGameIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const selectedGame =
    GAMES.find((g) => g.id === selectedGameId) ?? GAMES[0];

  return (
    <GameContext.Provider
      value={{ selectedGameId, setSelectedGameId, selectedGame }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return ctx;
}
