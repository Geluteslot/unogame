/**
 * uno-engine.ts
 * Pure game logic for Uno Rumble - no UI dependencies
 * Supports 2, 3, or 4 players (1 human + bots)
 */

import type { CardColor, CardValue } from "@/components/UnoCard";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface Card {
  id: string;
  color: CardColor;
  value: CardValue;
}

export type PlayerPosition = "bottom" | "top" | "left" | "right";

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  isHuman: boolean;
  position: PlayerPosition;
}

export type GamePhase = "countdown" | "playing" | "colorPick" | "gameOver";

/** Visual effect triggered when a special card is played */
export interface ActiveEffect {
  type: "skip" | "reverse" | "draw2" | "draw4" | "wild";
  targetName?: string;  // the player affected
  color?: CardColor;    // chosen color for Wild/+4
}

export interface GameState {
  players: Player[];
  drawPile: Card[];
  discardPile: Card[];         // top card = last element
  currentPlayerIndex: number;
  direction: 1 | -1;           // 1 = clockwise, -1 = counter-clockwise
  currentColor: CardColor;     // active color (matters for Wild cards)
  phase: GamePhase;
  winner: Player | null;
  pendingWild: Card | null;    // card waiting for color selection
  lastEffect: string;          // notification text for last effect
  pendingEffect: ActiveEffect | null; // visual-only effect to show in UI
}

// ─────────────────────────────────────────────────────────────────────────────
// DECK BUILDER
// ─────────────────────────────────────────────────────────────────────────────

/** Build the standard 108-card Uno deck */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  const colors: CardColor[] = ["red", "blue", "green", "yellow"];
  let uid = 0;

  for (const color of colors) {
    // One "0" per color
    deck.push({ id: `c${uid++}`, color, value: "0" });

    // Two of each: 1-9, Skip, Rev, +2
    for (const v of ["1","2","3","4","5","6","7","8","9","Skip","Rev","+2"] as CardValue[]) {
      deck.push({ id: `c${uid++}`, color, value: v });
      deck.push({ id: `c${uid++}`, color, value: v });
    }
  }

  // 4 Wild + 4 Wild Draw Four = 8 black cards
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c${uid++}`, color: "black", value: "Wild" });
    deck.push({ id: `c${uid++}`, color: "black", value: "+4" });
  }

  return deck; // exactly 108 cards
}

/** Fisher-Yates shuffle (returns new array) */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─────────────────────────────────────────────────────────────────────────────
// GAME RULES
// ─────────────────────────────────────────────────────────────────────────────

/** Returns true if card can legally be played on topCard with currentColor active */
export function isValidPlay(card: Card, topCard: Card, currentColor: CardColor): boolean {
  if (card.color === "black") return true;           // Wild always playable
  if (card.color === currentColor) return true;      // Matches active color
  if (card.value === topCard.value) return true;     // Matches type/number
  return false;
}

/** Circular next-player index */
export function nextIdx(current: number, direction: 1 | -1, count: number): number {
  return ((current + direction) % count + count) % count;
}

/** Draw N cards from pile, refilling from discard if needed */
export function drawCards(
  n: number,
  drawPile: Card[],
  discardPile: Card[]
): { drawn: Card[]; drawPile: Card[]; discardPile: Card[] } {
  let pile = [...drawPile];
  let discard = [...discardPile];

  // Refill draw pile from discard pile (keep top card)
  if (pile.length < n && discard.length > 1) {
    const top = discard[discard.length - 1];
    pile = [...pile, ...shuffle(discard.slice(0, -1))];
    discard = [top];
  }

  const count = Math.min(n, pile.length);
  const drawn = pile.slice(-count);
  const newPile = pile.slice(0, pile.length - count);
  return { drawn, drawPile: newPile, discardPile: discard };
}

// ─────────────────────────────────────────────────────────────────────────────
// BOT AI
// ─────────────────────────────────────────────────────────────────────────────

/** Bot selects the best card to play, or null if none */
export function chooseBotPlay(
  hand: Card[],
  topCard: Card,
  currentColor: CardColor
): Card | null {
  const playable = hand.filter(c => isValidPlay(c, topCard, currentColor));
  if (!playable.length) return null;

  const nonWild = playable.filter(c => c.color !== "black");
  const wilds = playable.filter(c => c.color === "black");

  // Priority: color match > value match > other non-wild > wild
  const colorMatch = nonWild.filter(c => c.color === currentColor);
  const valMatch = nonWild.filter(c => c.value === topCard.value);
  const other = nonWild.filter(c => c.color !== currentColor && c.value !== topCard.value);

  const pool = colorMatch.length ? colorMatch
    : valMatch.length ? valMatch
    : other.length ? other
    : wilds;

  return pool[Math.floor(Math.random() * pool.length)];
}

/** Bot chooses the color with the most cards in hand */
export function chooseBotColor(hand: Card[]): CardColor {
  const tally: Record<string, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  hand.forEach(c => { if (c.color !== "black") tally[c.color]++; });
  const sorted = (Object.keys(tally) as CardColor[]).sort((a, b) => tally[b] - tally[a]);
  return sorted[0] ?? "red";
}

// ─────────────────────────────────────────────────────────────────────────────
// GAME INITIALIZATION
// ─────────────────────────────────────────────────────────────────────────────

/** Player positions indexed by player count (turn order: 0→1→2→3→0...) */
export const POSITIONS_BY_COUNT: Record<number, PlayerPosition[]> = {
  2: ["bottom", "top"],
  3: ["bottom", "right", "top"],
  4: ["bottom", "right", "top", "left"],
};

const BOT_NAMES = [
  "ShadowAce", "CardShark", "WildJoker", "UnoKing",
  "DealMaster", "FlipLord", "ChaosCard", "RumbleBoss",
];

/** Initialize a complete game state */
export function initGame(playerCount: number, humanName: string): GameState {
  const deckShuffled = shuffle(createDeck());
  const positions = POSITIONS_BY_COUNT[playerCount] ?? POSITIONS_BY_COUNT[2];
  const botNames = shuffle(BOT_NAMES);

  // Deal 7 cards to each player
  const players: Player[] = [];
  for (let i = 0; i < playerCount; i++) {
    players.push({
      id: `player-${i}`,
      name: i === 0 ? humanName : botNames[i - 1],
      hand: deckShuffled.slice(i * 7, (i + 1) * 7),
      isHuman: i === 0,
      position: positions[i],
    });
  }

  let remaining = deckShuffled.slice(playerCount * 7);

  // Flip a starting card - skip Wild/+4 as the first card
  let startCard: Card | undefined;
  let attempts = 0;
  while (attempts < remaining.length) {
    const candidate = remaining[remaining.length - 1 - attempts];
    if (candidate.color !== "black") {
      startCard = candidate;
      remaining = [...remaining.slice(0, remaining.length - 1 - attempts), ...remaining.slice(remaining.length - attempts)];
      break;
    }
    attempts++;
  }

  // Fallback if somehow all remaining are wild (very unlikely)
  if (!startCard) {
    startCard = { id: "start-fallback", color: "red", value: "0" };
  }

  return {
    players,
    drawPile: remaining,
    discardPile: [startCard],
    currentPlayerIndex: 0,
    direction: 1,
    currentColor: startCard.color,
    phase: "countdown",
    winner: null,
    pendingWild: null,
    lastEffect: "",
    pendingEffect: null,
  };
}
