import type { Difficulty, GameResultPayload } from '../types/brain';

export interface GameHudState {
  score: number;
  streak: number;
  progressLabel: string;
  progressPercent: number;
  lives?: number;
  maxLives?: number;
  partyStatus?: string;
}

export interface ActiveGameProps {
  difficulty: Difficulty;
  onComplete: (result: GameResultPayload) => void;
  onHudChange: (hud: GameHudState) => void;
}

export function difficultyMultiplier(difficulty: Difficulty): number {
  if (difficulty === 'casual') return 0.9;
  if (difficulty === 'intense') return 1.15;
  return 1;
}
