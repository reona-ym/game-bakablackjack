export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface Card {
  id: string;
  suit: Suit;
  rank: number; // 1 (Ace) to 13 (King)
  owner?: 'player' | 'cpu';
}

export type RoundWinner = 'PLAYER' | 'CPU' | 'DRAW';

export type TurnPhase = 'PLAYER_TURN' | 'CPU_TURN' | 'ROUND_END';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type PaceMode = 'normal' | 'fast';

export interface RoundRecord {
  roundNumber: number;
  playerCards: Card[];
  cpuCards: Card[];
  playerTotal: number;
  cpuTotal: number;
  winner: RoundWinner;
  endedByDeckEmpty: boolean;
}

export interface CareerStats {
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  matchesDrawn: number;
  highestHand: number;
  currentStreak: number;
  bestStreak: number;
}
