import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Dir = 'left' | 'right' | 'up' | 'down';

interface FlankerTrial {
  center: Dir;
  flanker: Dir;
  congruent: boolean;
}

const ROTATION: Record<Dir, number> = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
};

function makeFlankerTrial(fourWay: boolean): FlankerTrial {
  const dirs: Dir[] = fourWay ? ['left', 'right', 'up', 'down'] : ['left', 'right'];
  const center = dirs[Math.floor(Math.random() * dirs.length)];
  const congruent = Math.random() < 0.34;
  if (congruent) return { center, flanker: center, congruent: true };
  const others = dirs.filter((d) => d !== center);
  const flanker = others[Math.floor(Math.random() * others.length)];
  return { center, flanker, congruent: false };
}

function ChevronSvg({ dir, highlight }: { dir: Dir; highlight: boolean }) {
  return (
    <svg
      viewBox="0 0 36 36"
      width={highlight ? 42 : 34}
      height={highlight ? 42 : 34}
      style={{ transform: `rotate(${ROTATION[dir]}deg)` }}
      aria-hidden="true"
    >
      <path
        d="M8 18H27M19 10L28 18L19 26"
        fill="none"
        stroke={highlight ? '#15803D' : 'var(--text-secondary)'}
        strokeWidth={highlight ? '4' : '3'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlankerArrowsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const fourWay = difficulty === 'intense';
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [trial, setTrial] = useState<FlankerTrial>(() => makeFlankerTrial(fourWay));

  const latestRef = useRef({ score, correct, attempts, bestStreak, streak, trial });
  latestRef.current = { score, correct, attempts, bestStreak, streak, trial };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2500) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Locked',
              summaryStatValue: `${stats.correct} arrows`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleDir = useCallback(
    (dir: Dir) => {
      if (finishedRef.current) return;
      const curr = latestRef.current;
      setAttempts((a) => a + 1);

      if (dir === curr.trial.center) {
        const nextStreak = curr.streak + 1;
        setCorrect((c) => c + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        const bonus = curr.trial.congruent ? 0 : 12;
        setScore((s) => s + 52 + bonus + Math.min(nextStreak, 12) * 7);
        setFeedback('good');
        sound.correct(nextStreak);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
      }

      setNonce((n) => n + 1);
      setTrial(makeFlankerTrial(fourWay));
      window.setTimeout(() => setFeedback('idle'), 170);
    },
    [fourWay],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleDir('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleDir('right');
      } else if (fourWay && e.key === 'ArrowUp') {
        e.preventDefault();
        handleDir('up');
      } else if (fourWay && e.key === 'ArrowDown') {
        e.preventDefault();
        handleDir('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fourWay, handleDir]);

  return (
    <div className="game-stage">
      <div className="game-banner">Tap the direction of the CENTER arrow only — ignore flankers</div>

      <div className={`prompt-card flanker-card prompt-card-${feedback}`}>
        <div
          key={nonce}
          className="flanker-row card-deal-in"
          role="img"
          aria-label={`Five arrows; center points ${trial.center}`}
        >
          <ChevronSvg dir={trial.flanker} highlight={false} />
          <ChevronSvg dir={trial.flanker} highlight={false} />
          <span className="flanker-center-box">
            <ChevronSvg dir={trial.center} highlight={true} />
          </span>
          <ChevronSvg dir={trial.flanker} highlight={false} />
          <ChevronSvg dir={trial.flanker} highlight={false} />
        </div>
      </div>

      {fourWay ? (
        <div className="dpad-grid" role="group" aria-label="Direction controls">
          <button type="button" className="choice-btn dpad-up" onClick={() => handleDir('up')}>
            ↑ UP
          </button>
          <button type="button" className="choice-btn dpad-left" onClick={() => handleDir('left')}>
            ← LEFT
          </button>
          <button type="button" className="choice-btn dpad-right" onClick={() => handleDir('right')}>
            RIGHT →
          </button>
          <button type="button" className="choice-btn dpad-down" onClick={() => handleDir('down')}>
            ↓ DOWN
          </button>
        </div>
      ) : (
        <div className="choice-grid-2">
          <button type="button" className="choice-btn choice-btn-lg" onClick={() => handleDir('left')}>
            ← LEFT
          </button>
          <button type="button" className="choice-btn choice-btn-lg" onClick={() => handleDir('right')}>
            RIGHT →
          </button>
        </div>
      )}
    </div>
  );
}
