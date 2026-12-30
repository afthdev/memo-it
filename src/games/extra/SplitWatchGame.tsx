import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const SHAPES = ['★', '●', '▲', '■'];

interface WatchPulse {
  leftShape: string;
  rightNum: number;
  expected: 'left' | 'right' | 'both' | 'pass';
}

function generatePulse(): WatchPulse {
  const leftHit = Math.random() < 0.45;
  const rightHit = Math.random() < 0.45;
  const leftShape = leftHit ? '★' : SHAPES[1 + Math.floor(Math.random() * 3)];
  const evens = [2, 4, 6, 8, 12, 14];
  const odds = [3, 5, 7, 9, 11, 13];
  const rightNum = rightHit
    ? evens[Math.floor(Math.random() * evens.length)]
    : odds[Math.floor(Math.random() * odds.length)];
  const expected =
    leftHit && rightHit ? 'both' : leftHit ? 'left' : rightHit ? 'right' : 'pass';
  return { leftShape, rightNum, expected };
}

export function SplitWatchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalPulses = 18;
  const startTimeRef = useRef(Date.now());
  const pulseStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [step, setStep] = useState(1);
  const [pulse, setPulse] = useState<WatchPulse>(() => generatePulse());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Pulse ${step}/${totalPulses}`,
      progressPercent: ((step - 1) / totalPulses) * 100,
    });
  }, [score, streak, step, onHudChange]);

  const handleAction = (pick: 'left' | 'right' | 'both' | 'pass') => {
    if (finishedRef.current) return;
    const elapsed = (Date.now() - pulseStartRef.current) / 1000;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (pick === pulse.expected) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      const speedBonus = Math.max(0, Math.round((3.5 - elapsed) * 15));
      nextScore += 75 + speedBonus + Math.min(nextStreak, 10) * 7;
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

    window.setTimeout(() => setFeedback('idle'), 180);

    if (step >= totalPulses) {
      finishedRef.current = true;
      sound.complete();
      const accuracy = Math.round((nextCorrect / totalPulses) * 100);
      const normalized = clampScore(
        (nextScore / 2250) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
      );
      onComplete({
        rawScore: nextScore,
        normalizedScore: normalized,
        accuracy,
        durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
        bestStreak: nextBest,
        roundsCompleted: nextCorrect,
        summaryStatLabel: 'Dual Hits',
        summaryStatValue: `${nextCorrect}/${totalPulses}`,
      });
    } else {
      setStep((s) => s + 1);
      setPulse(generatePulse());
      pulseStartRef.current = Date.now();
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Left Rule: <strong>STAR (★)</strong> · Right Rule: <strong>EVEN NUMBER</strong>
      </div>

      <div className={`prompt-card rotation-stage prompt-card-${feedback}`}>
        <div key={step} className="rotation-pair card-deal-in">
          <div className="rotation-plate">
            <span className="rotation-caption">LEFT LANE (★?)</span>
            <strong style={{ fontSize: '2.6rem', color: '#15803D' }}>{pulse.leftShape}</strong>
          </div>
          <span className="rotation-divider" aria-hidden="true">|</span>
          <div className="rotation-plate">
            <span className="rotation-caption">RIGHT LANE (EVEN?)</span>
            <strong className="mono-num" style={{ fontSize: '2.4rem', color: '#3F51B5' }}>
              {pulse.rightNum}
            </strong>
          </div>
        </div>
      </div>

      <div className="choice-grid-2x2">
        <button type="button" className="choice-btn" onClick={() => handleAction('left')}>
          LEFT ONLY (★)
        </button>
        <button type="button" className="choice-btn" onClick={() => handleAction('right')}>
          RIGHT ONLY (EVEN)
        </button>
        <button type="button" className="choice-btn choice-btn-yes" onClick={() => handleAction('both')}>
          BOTH!
        </button>
        <button type="button" className="choice-btn choice-btn-no" onClick={() => handleAction('pass')}>
          NEITHER
        </button>
      </div>
    </div>
  );
}
