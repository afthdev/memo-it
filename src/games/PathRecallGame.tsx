import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Phase = 'showing' | 'recall' | 'feedback';

function generatePath(length: number): number[] {
  const path: number[] = [Math.floor(Math.random() * 16)];
  while (path.length < length) {
    const last = path[path.length - 1];
    const r = Math.floor(last / 4);
    const c = last % 4;
    const neighbors: number[] = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
          const idx = nr * 4 + nc;
          if (!path.includes(idx)) neighbors.push(idx);
        }
      }
    }
    if (neighbors.length === 0) {
      const remaining = Array.from({ length: 16 }, (_, i) => i).filter((i) => !path.includes(i));
      path.push(remaining[Math.floor(Math.random() * remaining.length)]);
    } else {
      path.push(neighbors[Math.floor(Math.random() * neighbors.length)]);
    }
  }
  return path;
}

function cellCenter(idx: number): { x: number; y: number } {
  const r = Math.floor(idx / 4);
  const c = idx % 4;
  return { x: c * 25 + 12.5, y: r * 25 + 12.5 };
}

export function PathRecallGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxLevels = 8;
  const maxLives = 3;
  const baseLen = difficulty === 'intense' ? 4 : difficulty === 'casual' ? 3 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctTaps, setCorrectTaps] = useState(0);
  const [totalTaps, setTotalTaps] = useState(0);
  const [cleared, setCleared] = useState(0);

  const [path, setPath] = useState<number[]>(() => generatePath(baseLen));
  const [phase, setPhase] = useState<Phase>('showing');
  const [shownCount, setShownCount] = useState(0);
  const [recalled, setRecalled] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Trail ${level}/${maxLevels}`,
      progressPercent: ((level - 1) / maxLevels) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, level, lives, onHudChange]);

  const animatePath = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('showing');
      setShownCount(0);
      setRecalled([]);
      setWrongIdx(null);

      const stepMs = difficulty === 'intense' ? 430 : difficulty === 'casual' ? 660 : 530;
      seq.forEach((_, idx) => {
        const t = window.setTimeout(() => {
          setShownCount(idx + 1);
          sound.pad(idx % 4);
        }, 350 + idx * stepMs);
        timersRef.current.push(t);
      });

      const done = window.setTimeout(() => {
        setShownCount(0);
        setPhase('recall');
      }, 350 + seq.length * stepMs + 520);
      timersRef.current.push(done);
    },
    [clearTimers, difficulty],
  );

  useEffect(() => {
    animatePath(path);
  }, [path, animatePath]);

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    finalTotal: number,
    finalBest: number,
    finalCleared: number,
    peakTrail: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    sound.complete();
    const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    const normalized = clampScore(
      (finalScore / 1300) * 940 * difficultyMultiplier(difficulty) + accuracy * 0.65,
    );
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBest,
      roundsCompleted: finalCleared,
      summaryStatLabel: 'Peak Trail',
      summaryStatValue: `${peakTrail} nodes`,
    });
  };

  const handleNodeTap = (idx: number) => {
    if (phase !== 'recall' || finishedRef.current) return;
    const nextTotal = totalTaps + 1;
    setTotalTaps(nextTotal);
    const expected = path[recalled.length];

    if (idx === expected) {
      const nextRecalled = [...recalled, idx];
      const nextCorrect = correctTaps + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setRecalled(nextRecalled);
      setCorrectTaps(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextRecalled.length === path.length) {
        const nextScore = score + 100 + path.length * 24;
        const nextCleared = cleared + 1;
        setScore(nextScore);
        setCleared(nextCleared);
        setPhase('feedback');

        const t = window.setTimeout(() => {
          if (level >= maxLevels) {
            finishGame(nextScore, nextCorrect, nextTotal, nextBest, nextCleared, path.length);
          } else {
            const nextLevel = level + 1;
            setLevel(nextLevel);
            setPath(generatePath(Math.min(9, baseLen + nextLevel - 1)));
          }
        }, 560);
        timersRef.current.push(t);
      }
    } else {
      sound.wrong();
      setWrongIdx(idx);
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('feedback');

      const t = window.setTimeout(() => {
        if (nextLives <= 0) {
          finishGame(score, correctTaps, nextTotal, bestStreak, cleared, Math.max(baseLen, path.length - 1));
        } else {
          setPath(generatePath(path.length));
        }
      }, 820);
      timersRef.current.push(t);
    }
  };

  const drawnSeq = phase === 'showing' ? path.slice(0, shownCount) : recalled;
  const polylinePts = drawnSeq
    .map((node) => {
      const c = cellCenter(node);
      return `${c.x},${c.y}`;
    })
    .join(' ');

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'showing'
          ? `Watch the ${path.length}-step path unfold...`
          : phase === 'recall'
            ? `Trace node ${recalled.length + 1} of ${path.length} in exact order`
            : wrongIdx !== null
              ? 'Off the trail — generating fresh path'
              : 'Trail locked! Advancing level'}
      </div>

      <div className="matrix-board-frame">
        <div className="path-board-wrap">
          <svg viewBox="0 0 100 100" className="path-lines-svg" aria-hidden="true">
            {drawnSeq.length > 1 && (
              <polyline
                points={polylinePts}
                fill="none"
                stroke={phase === 'showing' ? '#3F51B5' : '#15803D'}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.6"
              />
            )}
          </svg>
          <div className="matrix-grid path-grid">
            {Array.from({ length: 16 }, (_, idx) => {
              const showPos = phase === 'showing' ? path.slice(0, shownCount).indexOf(idx) : -1;
              const recPos = recalled.indexOf(idx);
              const isWrong = wrongIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`matrix-tile path-node ${
                    isWrong
                      ? 'tile-wrong'
                      : recPos >= 0
                        ? 'tile-recalled'
                        : showPos >= 0
                          ? 'tile-active'
                          : ''
                  }`}
                  onClick={() => handleNodeTap(idx)}
                  disabled={phase !== 'recall' || recPos >= 0}
                  aria-label={`Path node ${idx + 1}`}
                >
                  {showPos >= 0 && (
                    <span className="path-step-num mono-num glyph-pop">{showPos + 1}</span>
                  )}
                  {recPos >= 0 && (
                    <span className="path-step-num mono-num glyph-pop">{recPos + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
