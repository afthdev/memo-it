import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Dir = 'up' | 'down' | 'left' | 'right';

interface DashTrial {
  arrow: Dir;
  invert: boolean;
}

const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const ROTATION: Record<Dir, number> = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
};

function makeDashTrial(invertChance: number): DashTrial {
  const dirs: Dir[] = ['up', 'down', 'left', 'right'];
  return {
    arrow: dirs[Math.floor(Math.random() * dirs.length)],
    invert: Math.random() < invertChance,
  };
}

export function DirectionDashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const invertChance = difficulty === 'intense' ? 0.55 : difficulty === 'casual' ? 0.25 : 0.42;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [trial, setTrial] = useState<DashTrial>(() => makeDashTrial(invertChance));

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
              (stats.score / 2350) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Dashes',
              summaryStatValue: `${stats.correct} hits`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleInput = useCallback(
    (dir: Dir) => {
      if (finishedRef.current) return;
      const curr = latestRef.current;
      const expected = curr.trial.invert ? OPPOSITE[curr.trial.arrow] : curr.trial.arrow;
      setAttempts((a) => a + 1);

      if (dir === expected) {
        const nextStreak = curr.streak + 1;
        setCorrect((c) => c + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setScore((s) => s + 55 + (curr.trial.invert ? 10 : 0) + Math.min(nextStreak, 12) * 7);
        setFeedback('good');
        sound.correct(nextStreak);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
      }

      setNonce((n) => n + 1);
      setTrial(makeDashTrial(invertChance));
      window.setTimeout(() => setFeedback('idle'), 170);
    },
    [invertChance],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleInput('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleInput('down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleInput('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleInput('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleInput]);

  return (
    <div className="game-stage">
      <div className={`rule-pill ${trial.invert ? 'rule-pill-invert' : ''}`}>
        {trial.invert ? '⇄ INVERT · TAP OPPOSITE DIRECTION' : '→ MATCH · FOLLOW THE ARROW'}
      </div>

      <div className={`prompt-card dash-stage prompt-card-${feedback}`}>
        <div
          key={nonce}
          className={`dash-arrow-badge card-deal-in ${trial.invert ? 'dash-arrow-invert' : 'dash-arrow-match'}`}
          role="img"
          aria-label={`${trial.invert ? 'Invert' : 'Match'} arrow pointing ${trial.arrow}`}
        >
          <svg
            viewBox="0 0 64 64"
            width="64"
            height="64"
            style={{ transform: `rotate(${ROTATION[trial.arrow]}deg)` }}
            aria-hidden="true"
          >
            <path
              d="M14 32H48M34 18L49 32L34 46"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div className="dpad-grid" role="group" aria-label="Direction controls">
        <button type="button" className="choice-btn dpad-up" onClick={() => handleInput('up')}>
          ↑ UP
        </button>
        <button type="button" className="choice-btn dpad-left" onClick={() => handleInput('left')}>
          ← LEFT
        </button>
        <button type="button" className="choice-btn dpad-right" onClick={() => handleInput('right')}>
          RIGHT →
        </button>
        <button type="button" className="choice-btn dpad-down" onClick={() => handleInput('down')}>
          ↓ DOWN
        </button>
      </div>
    </div>
  );
}
