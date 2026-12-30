import type { Difficulty, GameResultPayload, OpponentMode } from '../types/brain';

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
  opponentMode?: OpponentMode;
  faceToFace?: boolean;
  onComplete: (result: GameResultPayload) => void;
  onHudChange: (hud: GameHudState) => void;
}

export function difficultyMultiplier(difficulty: Difficulty): number {
  if (difficulty === 'casual') return 0.9;
  if (difficulty === 'intense') return 1.15;
  return 1;
}
