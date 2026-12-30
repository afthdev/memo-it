import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const LETTERS = ['C', 'H', 'K', 'M', 'R', 'T'];

interface DualStep {
  cell: number; // 0..8
  letter: string;
}

function buildDualStream(nBack: number, totalSteps: number): DualStep[] {
  const steps: DualStep[] = [];
  for (let i = 0; i < totalSteps; i += 1) {
    if (i < nBack) {
      steps.push({
        cell: Math.floor(Math.random() * 9),
        letter: LETTERS[Math.floor(Math.random() * LETTERS.length)],
      });
    } else {
      const ref = steps[i - nBack];
      const matchPos = Math.random() < 0.42;
      const matchLet = Math.random() < 0.42;
      const cell = matchPos
        ? ref.cell
        : (ref.cell + 1 + Math.floor(Math.random() * 8)) % 9;
      const letter = matchLet
        ? ref.letter
        : LETTERS.filter((l) => l !== ref.letter)[
            Math.floor(Math.random() * (LETTERS.length - 1))
          ];
      steps.push({ cell, letter });
    }
  }
  return steps;
}

export function DualPositionGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const nBack = difficulty === 'intense' ? 2 : 1;
  const scoredSteps = 14;
  const totalSteps = nBack + scoredSteps;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [stream] = useState<DualStep[]>(() => buildDualStream(nBack, totalSteps));
  const [stepIdx, setStepIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const isWarmup = stepIdx < nBack;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: isWarmup
        ? `Warm-up ${stepIdx + 1}/${nBack}`
        : `Pulse ${answered + 1}/${scoredSteps} (${nBack}-Back)`,
      progressPercent: (answered / scoredSteps) * 100,
    });
  }, [score, streak, isWarmup, stepIdx, nBack, answered, scoredSteps, onHudChange]);

  useEffect(() => {
    if (!isWarmup) return;
    sound.pad(stepIdx % 4);
    const id = window.setTimeout(() => setStepIdx((i) => i + 1), 1300);
    return () => window.clearTimeout(id);
  }, [isWarmup, stepIdx]);

  const handleChoice = (choice: 'pos' | 'let' | 'both' | 'none') => {
    if (isWarmup || finishedRef.current) return;
    const cur = stream[stepIdx];
    const prev = stream[stepIdx - nBack];
    const posMatch = cur.cell === prev.cell;
    const letMatch = cur.letter === prev.letter;
    const actual: 'pos' | 'let' | 'both' | 'none' =
      posMatch && letMatch ? 'both' : posMatch ? 'pos' : letMatch ? 'let' : 'none';

    const nextAnswered = answered + 1;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;
    let nextScore = score;

    if (choice === actual) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 85 + Math.min(nextStreak, 10) * 10;
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setFeedback('bad');
      sound.wrong();
    }

    setAnswered(nextAnswered);
    setCorrect(nextCorrect);
    setStreak(nextStreak);
    setBestStreak(nextBest);
    setScore(nextScore);

    window.setTimeout(() => setFeedback('idle'), 200);

    if (stepIdx + 1 >= totalSteps) {
      finishedRef.current = true;
      sound.complete();
      const accuracy = Math.round((nextCorrect / scoredSteps) * 100);
      const normalized = clampScore(
        (nextScore / 1800) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
      );
      onComplete({
        rawScore: nextScore,
        normalizedScore: normalized,
        accuracy,
        durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
        bestStreak: nextBest,
        roundsCompleted: nextCorrect,
        summaryStatLabel: `${nBack}-Back Hits`,
        summaryStatValue: `${nextCorrect}/${scoredSteps}`,
      });
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  const current = stream[Math.min(stepIdx, stream.length - 1)];

  return (
    <div className="game-stage">
      <div className="game-banner">
        {isWarmup
          ? `Memorize initial pulse (${nBack}-Back Dual Stream)...`
          : `Compared to ${nBack} step${nBack > 1 ? 's' : ''} ago — what matched?`}
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          key={stepIdx}
          className="matrix-grid card-deal-in"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', maxWidth: '240px' }}
        >
          {Array.from({ length: 9 }, (_, i) => {
            const active = i === current.cell;
            return (
              <div key={i} className={`matrix-tile ${active ? 'tile-active' : ''}`}>
                {active && (
                  <strong style={{ color: '#FFFFFF', fontSize: '1.5rem' }}>{current.letter}</strong>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="choice-grid-2x2">
        <button type="button" className="choice-btn" disabled={isWarmup} onClick={() => handleChoice('pos')}>
          Position Only
        </button>
        <button type="button" className="choice-btn" disabled={isWarmup} onClick={() => handleChoice('let')}>
          Letter Only
        </button>
        <button type="button" className="choice-btn choice-btn-yes" disabled={isWarmup} onClick={() => handleChoice('both')}>
          BOTH Match
        </button>
        <button type="button" className="choice-btn choice-btn-no" disabled={isWarmup} onClick={() => handleChoice('none')}>
          Neither
        </button>
      </div>
    </div>
  );
}
