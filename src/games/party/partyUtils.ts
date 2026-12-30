import type { GameResultPayload, PartyStandingItem } from '../../types/brain';

export interface PartyPlayer {
  id: number;
  name: string;
  short: string;
  color: string;
}

export const PARTY_PALETTE: PartyPlayer[] = [
  { id: 0, name: 'Player 1', short: 'P1', color: '#3F51B5' },
  { id: 1, name: 'Player 2', short: 'P2', color: '#DB2777' },
  { id: 2, name: 'Player 3', short: 'P3', color: '#15803D' },
  { id: 3, name: 'Player 4', short: 'P4', color: '#D97706' },
  { id: 4, name: 'Player 5', short: 'P5', color: '#0369A1' },
  { id: 5, name: 'Player 6', short: 'P6', color: '#7E22CE' },
];

// Referentially stable cached rosters so React hooks never re-run unnecessarily
const PARTY_ROSTERS: Record<number, PartyPlayer[]> = {
  2: PARTY_PALETTE.slice(0, 2),
  3: PARTY_PALETTE.slice(0, 3),
  4: PARTY_PALETTE.slice(0, 4),
  5: PARTY_PALETTE.slice(0, 5),
  6: PARTY_PALETTE.slice(0, 6),
};

export const TWO_PLAYERS: PartyPlayer[] = PARTY_ROSTERS[2];

export function makePartyPlayers(count: number): PartyPlayer[] {
  const clamped = Math.max(2, Math.min(6, Math.round(count)));
  return PARTY_ROSTERS[clamped];
}

const AI_ROSTER: PartyPlayer[] = [
  PARTY_PALETTE[0],
  { id: 1, name: 'AI Bot', short: 'AI', color: '#DB2777' },
];

export function makeTwoPlayerRoster(isAi: boolean): PartyPlayer[] {
  return isAi ? AI_ROSTER : TWO_PLAYERS;
}

export function buildPartyResult(params: {
  headline: string;
  standings: PartyStandingItem[];
  roundsCompleted: number;
  durationSec: number;
  summaryStatLabel: string;
  summaryStatValue: string;
  winnerIndex?: 0 | 1 | 'draw';
}): GameResultPayload {
  return {
    rawScore: 0,
    normalizedScore: 0,
    accuracy: 100,
    durationSec: Math.max(3, params.durationSec),
    bestStreak: 0,
    roundsCompleted: params.roundsCompleted,
    summaryStatLabel: params.summaryStatLabel,
    summaryStatValue: params.summaryStatValue,
    partyHeadline: params.headline,
    partyStandings: params.standings,
    partyWinnerIndex: params.winnerIndex,
  };
}

export function rankScoresHeadline(
  players: PartyPlayer[],
  scores: number[],
  unit = 'pts',
): { headline: string; standings: PartyStandingItem[]; winnerIndex: 0 | 1 | 'draw' } {
  const maxScore = Math.max(...scores);
  const winners = players.filter((_, i) => scores[i] === maxScore);
  const headline =
    winners.length > 1
      ? `Tie: ${winners.map((w) => w.name).join(' & ')}!`
      : `${winners[0].name} Wins!`;
  const winnerIndex: 0 | 1 | 'draw' =
    winners.length > 1 ? 'draw' : scores[0] >= scores[1] ? 0 : 1;

  const standings: PartyStandingItem[] = players
    .map((p, idx) => ({
      name: p.name,
      value: `${scores[idx]} ${unit}`,
      color: p.color,
      isWinner: scores[idx] === maxScore,
      _score: scores[idx],
    }))
    .sort((a, b) => b._score - a._score)
    .map(({ name, value, color, isWinner }) => ({ name, value, color, isWinner }));

  return { headline, standings, winnerIndex };
}
