import type { Card, CareerStats, RoundRecord, RoundWinner, Suit } from './types';

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const TOTAL_DECK_SIZE = 52;
export const OVER_LIMIT = 21;

export function getCardPointValue(rank: number): number {
  if (rank === 1) return 11; // 1は絶対に11として扱う
  if (rank >= 11) return 10; // 11, 12, 13は10として扱う
  return rank;
}

export function getRankLabel(rank: number): string {
  switch (rank) {
    case 1:
      return 'A';
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    default:
      return String(rank);
  }
}

export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

export function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function createShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
      });
    }
  }
  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function calculateHandTotal(cards: Card[]): number {
  return cards.reduce((sum, card) => sum + getCardPointValue(card.rank), 0);
}

export function canDrawMore(cards: Card[], deckRemaining: number): boolean {
  return deckRemaining > 0 && calculateHandTotal(cards) <= OVER_LIMIT;
}

export function determineRoundWinner(playerTotal: number, cpuTotal: number): RoundWinner {
  if (playerTotal > cpuTotal) return 'PLAYER';
  if (cpuTotal > playerTotal) return 'CPU';
  return 'DRAW';
}

export function dealInitialRoundHands(deck: Card[]): {
  playerCards: Card[];
  cpuCards: Card[];
  remainingDeck: Card[];
} {
  const remaining = [...deck];
  const playerCards: Card[] = [];
  const cpuCards: Card[] = [];

  // Deal alternatingly up to 2 cards each
  for (let i = 0; i < 2; i++) {
    const pCard = remaining.shift();
    if (pCard) playerCards.push({ ...pCard, owner: 'player' });

    const cCard = remaining.shift();
    if (cCard) cpuCards.push({ ...cCard, owner: 'cpu' });
  }

  return { playerCards, cpuCards, remainingDeck: remaining };
}

export function countMatchResults(history: RoundRecord[]): {
  playerWins: number;
  cpuWins: number;
  draws: number;
} {
  let playerWins = 0;
  let cpuWins = 0;
  let draws = 0;
  for (const r of history) {
    if (r.winner === 'PLAYER') playerWins += 1;
    else if (r.winner === 'CPU') cpuWins += 1;
    else draws += 1;
  }
  return { playerWins, cpuWins, draws };
}

const STATS_STORAGE_KEY = 'baka_blackjack_career_stats_v1';

export const DEFAULT_CAREER_STATS: CareerStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  matchesLost: 0,
  matchesDrawn: 0,
  highestHand: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export function loadCareerStats(): CareerStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_CAREER_STATS;
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      matchesWon: Number(parsed.matchesWon) || 0,
      matchesLost: Number(parsed.matchesLost) || 0,
      matchesDrawn: Number(parsed.matchesDrawn) || 0,
      highestHand: Number(parsed.highestHand) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return DEFAULT_CAREER_STATS;
  }
}

export function saveCareerStats(stats: CareerStats): void {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function updateCareerStatsAfterMatch(
  prev: CareerStats,
  matchWinner: RoundWinner,
  maxPlayerHandInMatch: number
): CareerStats {
  const nextStreak =
    matchWinner === 'PLAYER'
      ? prev.currentStreak + 1
      : matchWinner === 'CPU'
        ? 0
        : prev.currentStreak;

  const updated: CareerStats = {
    matchesPlayed: prev.matchesPlayed + 1,
    matchesWon: prev.matchesWon + (matchWinner === 'PLAYER' ? 1 : 0),
    matchesLost: prev.matchesLost + (matchWinner === 'CPU' ? 1 : 0),
    matchesDrawn: prev.matchesDrawn + (matchWinner === 'DRAW' ? 1 : 0),
    highestHand: Math.max(prev.highestHand, maxPlayerHandInMatch),
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
  };

  saveCareerStats(updated);
  return updated;
}
