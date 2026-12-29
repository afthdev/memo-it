import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

function buildNBackStream(totalSteps: number, nBack: number): number[] {
  const stream: number[] = [];
  for (let i = 0; i < totalSteps; i += 1) {
    if (i >= nBack && Math.random() < 0.38) {
      stream.push(stream[i - nBack]);
    } else {
      let cell = Math.floor(Math.random() * 9);
      if (i >= nBack && cell === stream[i - nBack]) {
        cell = (cell + 1 + Math.floor(Math.random() * 8)) % 9;
      }
      stream.push(cell);
    }
  }
  return stream;
}

export function NBackPulseGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const nBack = difficulty === 'casual' ? 1 : difficulty === 'intense' ? 3 : 2;
  const scoredTrials = 18;
  const totalSteps = nBack + scoredTrials;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [stream] = useState<number[]>(() => buildNBackStream(totalSteps, nBack));
  const [stepIdx, setStepIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [stepNonce, setStepNonce] = useState(0);

  const isWarmup = stepIdx < nBack;
  const activeCell = stream[stepIdx];

  useEffect(() => {
    const scoredDone = Math.max(0, stepIdx - nBack);
    onHudChange({
      score,
      streak,
      progressLabel: isWarmup ? `Prep ${stepIdx + 1}/${nBack}` : `${scoredDone}/${scoredTrials}`,
      progressPercent: (scoredDone / scoredTrials) * 100,
    });
  }, [score, streak, stepIdx, nBack, isWarmup, onHudChange]);

  // Auto-advance warmup steps cleanly
  useEffect(() => {
    if (!isWarmup) return;
    const t = window.setTimeout(() => {
      sound.tap();
      setStepIdx((i) => i + 1);
      setStepNonce((n) => n + 1);
    }, 1150);
    return () => window.clearTimeout(t);
  }, [isWarmup, stepIdx]);

  const handleDecision = (claimsMatch: boolean) => {
    if (finishedRef.current || isWarmup || feedback !== 'idle') return;
    const isMatch = stream[stepIdx] === stream[stepIdx - nBack];
    const isRight = claimsMatch === isMatch;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 70 + Math.min(nextStreak, 10) * 9 + (nBack - 1) * 15;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    window.setTimeout(() => {
      setFeedback('idle');
      if (stepIdx + 1 >= totalSteps) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / scoredTrials) * 100);
        const normalized = clampScore(
          (nextScore / 2050) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: `${nBack}-Back Acc`,
          summaryStatValue: `${accuracy}%`,
        });
      } else {
        setStepIdx((i) => i + 1);
        setStepNonce((n) => n + 1);
      }
    }, 220);
  };

  return (
    <div className="game-stage">
      <div className="rule-pill">
        {nBack}-BACK SPATIAL MEMORY ·{' '}
        {isWarmup
          ? `MEMORIZING STEP ${stepIdx + 1}/${nBack}`
          : `COMPARE TO ${nBack} STEP${nBack > 1 ? 'S' : ''} AGO`}
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', maxWidth: '272px' }}
        >
          {Array.from({ length: 9 }, (_, idx) => {
            const lit = idx === activeCell;
            return (
              <div
                key={`${stepNonce}-${idx}`}
                className={`matrix-tile nback-cell ${lit ? 'tile-active glyph-pop' : ''}`}
                aria-label={lit ? `Active beacon at cell ${idx + 1}` : `Empty cell ${idx + 1}`}
              >
                {lit && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg" aria-hidden="true">
                    <circle cx="18" cy="18" r="10" fill="#FFFFFF" fillOpacity="0.28" />
                    <circle cx="18" cy="18" r="6" fill="#FFFFFF" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleDecision(false)}
          disabled={isWarmup}
        >
          NEW POSITION
          <span className="choice-sub">Different from {nBack} ago</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleDecision(true)}
          disabled={isWarmup}
        >
          MATCH
          <span className="choice-sub">Same as {nBack} ago</span>
        </button>
      </div>
    </div>
  );
}
