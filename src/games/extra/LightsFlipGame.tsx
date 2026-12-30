import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

function toggleAt(grid: boolean[], size: number, idx: number): boolean[] {
  const next = [...grid];
  const r = Math.floor(idx / size);
  const c = idx % size;
  const coords = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      next[nr * size + nc] = !next[nr * size + nc];
    }
  }
  return next;
}

function generateLightsPuzzle(stage: number): { size: number; grid: boolean[]; par: number } {
  const size = stage <= 3 ? 3 : 4;
  const par = stage === 1 ? 2 : stage === 2 ? 3 : stage === 3 ? 4 : 3;
  let grid = Array(size * size).fill(false);

  const chosen = Array.from({ length: size * size }, (_, i) => i)
    .sort(() => Math.random() - 0.5)
    .slice(0, par);

  for (const idx of chosen) {
    grid = toggleAt(grid, size, idx);
  }
  if (grid.every((v) => !v)) {
    grid = toggleAt(grid, size, 0);
  }
  return { size, grid, par };
}

export function LightsFlipGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalStages = 4;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [stage, setStage] = useState(1);
  const [puzzle, setPuzzle] = useState(() => generateLightsPuzzle(1));
  const [stageMoves, setStageMoves] = useState(0);
  const [totalMoves, setTotalMoves] = useState(0);
  const [totalPar, setTotalPar] = useState(2);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Stage ${stage}/${totalStages} · Par ${puzzle.par}`,
      progressPercent: ((stage - 1) / totalStages) * 100,
    });
  }, [score, streak, stage, puzzle.par, onHudChange]);

  const handleTileTap = (idx: number) => {
    if (finishedRef.current) return;
    const nextGrid = toggleAt(puzzle.grid, puzzle.size, idx);
    const nextStageMoves = stageMoves + 1;
    const nextTotalMoves = totalMoves + 1;

    setPuzzle({ ...puzzle, grid: nextGrid });
    setStageMoves(nextStageMoves);
    setTotalMoves(nextTotalMoves);
    sound.tap();

    if (nextGrid.every((v) => !v)) {
      const eff = Math.min(1, puzzle.par / Math.max(1, nextStageMoves));
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const pts = Math.round(180 + eff * 140 + nextStreak * 15);
      const nextScore = score + pts;

      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak + 1);

      window.setTimeout(() => {
        if (stage >= totalStages) {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const overallEff = Math.min(100, Math.round((totalPar / Math.max(1, nextTotalMoves)) * 100));
          const normalized = clampScore(
            (nextScore / 1320) * 860 * difficultyMultiplier(difficulty) + overallEff * 1.4,
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy: Math.max(50, overallEff),
            durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: nextBest,
            roundsCompleted: totalStages,
            summaryStatLabel: 'Moves / Par',
            summaryStatValue: `${nextTotalMoves} / ${totalPar}`,
          });
        } else {
          const nextS = stage + 1;
          const nextP = generateLightsPuzzle(nextS);
          setStage(nextS);
          setPuzzle(nextP);
          setStageMoves(0);
          setTotalPar((p) => p + nextP.par);
        }
      }, 480);
    }
  };

  const litCount = puzzle.grid.filter(Boolean).length;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Turn every glowing lamp OFF · Lit: <strong className="mono-num">{litCount}</strong> · Moves:{' '}
        <strong className="mono-num">{stageMoves}</strong> (Par {puzzle.par})
      </div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{
            gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            maxWidth: '296px',
          }}
        >
          {puzzle.grid.map((isOn, idx) => (
            <button
              key={`${stage}-${idx}`}
              type="button"
              className={`matrix-tile ${isOn ? 'tile-active' : ''}`}
              onClick={() => handleTileTap(idx)}
              aria-pressed={isOn}
              aria-label={`Lamp ${idx + 1}: ${isOn ? 'on' : 'off'}`}
            >
              {isOn && <span style={{ color: '#FFFFFF', fontSize: '1.2rem' }}>☀</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
