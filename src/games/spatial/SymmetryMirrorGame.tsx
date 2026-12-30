import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface MirrorBoard {
  rows: number;
  halfCols: number;
  leftPattern: number[]; // indices in left half (row * halfCols + col)
}

function generateMirrorBoard(round: number, difficulty: ActiveGameProps['difficulty']): MirrorBoard {
  const rows = round <= 2 ? 4 : 5;
  const halfCols = round <= 4 ? 2 : 3;
  const total = rows * halfCols;
  const extra = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
  const count = Math.max(3, Math.min(total - 2, 3 + Math.floor(round * 0.9) + extra));

  const pool = Array.from({ length: total }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return { rows, halfCols, leftPattern: pool.slice(0, count) };
}

function expectedRightCell(leftIdx: number, halfCols: number): number {
  const r = Math.floor(leftIdx / halfCols);
  const c = leftIdx % halfCols;
  const mirroredCol = halfCols - 1 - c;
  return r * halfCols + mirroredCol;
}

export function SymmetryMirrorGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 6;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [board, setBoard] = useState<MirrorBoard>(() => generateMirrorBoard(1, difficulty));
  const [selected, setSelected] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [submits, setSubmits] = useState(0);
  const [cleanClears, setCleanClears] = useState(0);
  const [hadWrongOnRound, setHadWrongOnRound] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const expectedSet = new Set(
    board.leftPattern.map((idx) => expectedRightCell(idx, board.halfCols)),
  );

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Sketch ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const advanceRound = (
    nextScore: number,
    nextBest: number,
    nextClean: number,
    nextSubmits: number,
  ) => {
    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy =
          nextSubmits > 0 ? Math.min(100, Math.round((totalRounds / nextSubmits) * 100)) : 100;
        const normalized = clampScore(
          (nextScore / 1150) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: totalRounds,
          summaryStatLabel: 'First-Try Mirrors',
          summaryStatValue: `${nextClean}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setBoard(generateMirrorBoard(nextR, difficulty));
        setSelected([]);
        setHadWrongOnRound(false);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 420);
  };

  const toggleRightCell = (idx: number) => {
    if (finishedRef.current || feedback === 'good') return;
    sound.tap();
    const next = selected.includes(idx)
      ? selected.filter((v) => v !== idx)
      : [...selected, idx];
    setSelected(next);

    // Auto-complete immediately once the exact mirror reflection is painted
    if (next.length === expectedSet.size && next.every((v) => expectedSet.has(v))) {
      const elapsed = (Date.now() - roundStartRef.current) / 1000;
      const nextSubmits = submits + 1;
      const nextStreak = hadWrongOnRound ? 1 : streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextClean = hadWrongOnRound ? cleanClears : cleanClears + 1;
      const speedBonus = Math.max(0, Math.round((12 - elapsed) * 8));
      const roundPts = (hadWrongOnRound ? 110 : 165) + speedBonus + nextStreak * 10;
      const nextScore = score + roundPts;

      setSubmits(nextSubmits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCleanClears(nextClean);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
      advanceRound(nextScore, nextBest, nextClean, nextSubmits);
    }
  };

  const handleCheck = () => {
    if (finishedRef.current || feedback === 'good') return;
    setSubmits((s) => s + 1);
    setHadWrongOnRound(true);
    setStreak(0);
    setFeedback('bad');
    sound.wrong();
    window.setTimeout(() => setFeedback('idle'), 300);
  };

  const totalHalfCells = board.rows * board.halfCols;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Mirror the teal motif across the dashed axis ({selected.length}/{expectedSet.size} tiles)
      </div>

      <div className={`mirror-arena prompt-card-${feedback}`}>
        <div
          className="mirror-half-grid"
          style={{ gridTemplateColumns: `repeat(${board.halfCols}, minmax(0, 1fr))` }}
          aria-label="Reference motif on left side"
        >
          {Array.from({ length: totalHalfCells }, (_, idx) => {
            const lit = board.leftPattern.includes(idx);
            return (
              <div
                key={`l-${idx}`}
                className={`mirror-cell mirror-cell-ref ${lit ? 'mirror-cell-lit' : ''}`}
              />
            );
          })}
        </div>

        <div className="mirror-axis-line" aria-hidden="true" />

        <div
          className="mirror-half-grid"
          style={{ gridTemplateColumns: `repeat(${board.halfCols}, minmax(0, 1fr))` }}
          aria-label="Interactive mirrored canvas on right side"
        >
          {Array.from({ length: totalHalfCells }, (_, idx) => {
            const active = selected.includes(idx);
            return (
              <button
                key={`r-${idx}`}
                type="button"
                className={`mirror-cell mirror-cell-btn ${active ? 'mirror-cell-picked' : ''}`}
                onClick={() => toggleRightCell(idx)}
                aria-pressed={active}
                aria-label={`Mirror cell ${idx + 1}`}
              />
            );
          })}
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            sound.tap();
            setSelected([]);
          }}
        >
          Clear Canvas
        </button>
        <button type="button" className="btn btn-primary" onClick={handleCheck}>
          Check Mirror
        </button>
      </div>
    </div>
  );
}
