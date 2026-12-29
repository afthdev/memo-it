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
  const [roundNonce, setRoundNonce] = useState(0);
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
  const previewMs =
    difficulty === 'intense' ? 1050 : difficulty === 'casual' ? 1700 : 1350;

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
    const timer = window.setTimeout(() => {
      setPhase('recall');
    }, previewMs);
    return () => window.clearTimeout(timer);
  }, [phase, level, targets, previewMs]);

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
    setRoundNonce((n) => n + 1);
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
        }, 560);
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

      {/* Visual observation countdown & target pips */}
      <div className="matrix-meta-bar">
        {phase === 'preview' ? (
          <div className="matrix-preview-track" aria-hidden="true">
            <div
              key={`timer-${level}-${roundNonce}`}
              className="matrix-preview-fill"
              style={{ animationDuration: `${previewMs}ms` }}
            />
          </div>
        ) : (
          <div className="matrix-pip-row" aria-label={`${picked.length} of ${targets.length} tiles found`}>
            {targets.map((t, i) => (
              <span
                key={t}
                className={`matrix-pip ${i < picked.length ? 'matrix-pip-found' : ''}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            maxWidth: gridSize === 5 ? '340px' : '306px',
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isTarget = targets.includes(idx);
            const isPicked = picked.includes(idx);
            const isWrong = wrongTile === idx;
            const isPreviewLit = phase === 'preview' && isTarget;
            const isRevealMissed = phase === 'feedback' && isTarget && !isPicked;

            let stateClass = '';
            if (isWrong) stateClass = 'tile-wrong';
            else if (isPicked) stateClass = 'tile-recalled';
            else if (isPreviewLit) stateClass = 'tile-active';
            else if (isRevealMissed) stateClass = 'tile-missed';

            return (
              <button
                key={`${level}-${roundNonce}-${idx}`}
                type="button"
                className={`matrix-tile ${stateClass}`}
                onClick={() => handleTileClick(idx)}
                disabled={phase !== 'recall' || isPicked}
                aria-label={`Grid tile ${idx + 1}`}
              >
                {isPreviewLit && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg" aria-hidden="true">
                    <rect
                      x="11"
                      y="11"
                      width="14"
                      height="14"
                      rx="3"
                      transform="rotate(45 18 18)"
                      fill="#FFFFFF"
                    />
                  </svg>
                )}
                {isPicked && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg glyph-pop" aria-hidden="true">
                    <circle cx="18" cy="18" r="11" fill="#FFFFFF" fillOpacity="0.22" />
                    <path
                      d="M12.5 18.5L16.5 22.5L24 14.5"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {isRevealMissed && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg" aria-hidden="true">
                    <circle cx="18" cy="18" r="6" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="3 3" />
                  </svg>
                )}
                {isWrong && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg" aria-hidden="true">
                    <path
                      d="M13 13L23 23M23 13L13 23"
                      stroke="#FFFFFF"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
