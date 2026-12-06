import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Phase = 'preview' | 'recall' | 'feedback';

function getGridSize(level: number): number {
  if (level <= 2) return 3;
  if (level <= 6) return 4;
  return 5;
}

function getTileCount(level: number, difficulty: ActiveGameProps['difficulty']): number {
  const bonus = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
  return Math.max(3, Math.min(12, 2 + level + bonus));
}

function pickRandomTiles(totalCells: number, count: number): number[] {
  const pool = Array.from({ length: totalCells }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, totalCells));
}

export function PatternMatrixGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxLives = 3;
  const maxLevel = 10;
  const startTimeRef = useRef<number>(Date.now());
  const finishedRef = useRef(false);

  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctTaps, setCorrectTaps] = useState(0);
  const [totalTaps, setTotalTaps] = useState(0);
  const [clearedLevels, setClearedLevels] = useState(0);

  const [phase, setPhase] = useState<Phase>('preview');
  const [targets, setTargets] = useState<number[]>(() =>
    pickRandomTiles(getGridSize(1) ** 2, getTileCount(1, difficulty)),
  );
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongTile, setWrongTile] = useState<number | null>(null);

  const gridSize = getGridSize(level);
  const totalCells = gridSize * gridSize;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Level ${level}/${maxLevel}`,
      progressPercent: ((level - 1) / maxLevel) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, level, lives, onHudChange]);

  useEffect(() => {
    if (phase !== 'preview') return;
    const previewMs =
      difficulty === 'intense' ? 1050 : difficulty === 'casual' ? 1700 : 1350;
    const timer = window.setTimeout(() => {
      setPhase('recall');
    }, previewMs);
    return () => window.clearTimeout(timer);
  }, [phase, level, targets, difficulty]);

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    finalTotal: number,
    finalBestStreak: number,
    finalCleared: number,
    reachedLevel: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sound.complete();
    const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    const mult = difficultyMultiplier(difficulty);
    const normalized = clampScore((finalScore / 1350) * 1000 * mult + accuracy * 0.6);
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(5, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBestStreak,
      roundsCompleted: finalCleared,
      summaryStatLabel: 'Peak Level',
      summaryStatValue: `Lv ${reachedLevel}`,
    });
  };

  const startRound = (nextLevel: number) => {
    const nextSize = getGridSize(nextLevel);
    const nextCount = getTileCount(nextLevel, difficulty);
    setLevel(nextLevel);
    setTargets(pickRandomTiles(nextSize * nextSize, nextCount));
    setPicked([]);
    setWrongTile(null);
    setPhase('preview');
  };

  const handleTileClick = (index: number) => {
    if (phase !== 'recall' || picked.includes(index)) return;

    const nextTotal = totalTaps + 1;
    setTotalTaps(nextTotal);

    if (targets.includes(index)) {
      const nextPicked = [...picked, index];
      const nextCorrect = correctTaps + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setPicked(nextPicked);
      setCorrectTaps(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextPicked.length === targets.length) {
        const roundPoints = 90 + level * 25 + nextStreak * 6;
        const nextScore = score + roundPoints;
        const nextCleared = clearedLevels + 1;
        setScore(nextScore);
        setClearedLevels(nextCleared);
        setPhase('feedback');

        window.setTimeout(() => {
          if (level >= maxLevel) {
            finishGame(nextScore, nextCorrect, nextTotal, nextBest, nextCleared, level);
          } else {
            startRound(level + 1);
          }
        }, 550);
      }
    } else {
      sound.wrong();
      setWrongTile(index);
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('feedback');

      window.setTimeout(() => {
        if (nextLives <= 0) {
          finishGame(score, correctTaps, nextTotal, bestStreak, clearedLevels, level);
        } else {
          startRound(level);
        }
      }, 850);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'preview'
          ? `Memorize ${targets.length} glowing tiles...`
          : phase === 'recall'
            ? `Tap the ${targets.length - picked.length} remaining tiles`
            : wrongTile !== null
              ? 'Missed tile — resetting board'
              : 'Perfect recall! Leveling up'}
      </div>

      <div
        className="matrix-grid"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          maxWidth: gridSize === 5 ? '340px' : '310px',
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isTarget = targets.includes(idx);
          const isPicked = picked.includes(idx);
          const isWrong = wrongTile === idx;
          const showTarget =
            (phase === 'preview' && isTarget) ||
            (phase === 'feedback' && isTarget) ||
            isPicked;

          let stateClass = '';
          if (isWrong) stateClass = 'tile-wrong';
          else if (showTarget) stateClass = 'tile-active';

          return (
            <button
              key={`${level}-${idx}`}
              type="button"
              className={`matrix-tile ${stateClass}`}
              onClick={() => handleTileClick(idx)}
              disabled={phase !== 'recall' || isPicked}
              aria-label={`Grid tile ${idx + 1}`}
            />
          );
        })}
      </div>
    </div>
  );
}
