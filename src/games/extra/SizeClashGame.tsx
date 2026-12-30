import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface ClashCard {
  rule: 'VALUE' | 'FONT';
  leftVal: number;
  rightVal: number;
  leftBig: boolean;
  answer: 'left' | 'right';
}

function nextClashCard(count: number): ClashCard {
  const rule: 'VALUE' | 'FONT' = Math.floor(count / 5) % 2 === 0 ? 'VALUE' : 'FONT';
  const leftVal = 2 + Math.floor(Math.random() * 9);
  let rightVal = 2 + Math.floor(Math.random() * 9);
  if (rightVal === leftVal) rightVal = leftVal === 9 ? 4 : leftVal + 1;

  // 70% incongruent (smaller number drawn huge!) to create rich Stroop size interference
  const valBiggerLeft = leftVal > rightVal;
  const incongruent = Math.random() < 0.7;
  const leftBig = incongruent ? !valBiggerLeft : valBiggerLeft;

  const answer =
    rule === 'VALUE' ? (valBiggerLeft ? 'left' : 'right') : leftBig ? 'left' : 'right';
  return { rule, leftVal, rightVal, leftBig, answer };
}

export function SizeClashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [card, setCard] = useState<ClashCard>(() => nextClashCard(0));

  const latestRef = useRef({ score, correct, attempts, bestStreak, streak, card });
  latestRef.current = { score, correct, attempts, bestStreak, streak, card };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const s = latestRef.current;
            const accuracy = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 2500) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Clashes Beat',
              summaryStatValue: `${s.correct} cards`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handlePick = useCallback((side: 'left' | 'right') => {
    if (finishedRef.current) return;
    const cur = latestRef.current;
    const nextAttempts = cur.attempts + 1;
    setAttempts(nextAttempts);

    if (side === cur.card.answer) {
      const nextStreak = cur.streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 60 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setCard(nextClashCard(nextAttempts));
    window.setTimeout(() => setFeedback('idle'), 170);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePick('left');
      else if (e.key === 'ArrowRight') handlePick('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePick]);

  return (
    <div className="game-stage">
      <div
        className="game-banner"
        style={{
          borderColor: card.rule === 'VALUE' ? '#0369A1' : '#DC2626',
          fontWeight: 700,
        }}
      >
        ACTIVE RULE: Tap the{' '}
        <strong style={{ color: card.rule === 'VALUE' ? '#0369A1' : '#DC2626' }}>
          {card.rule === 'VALUE' ? 'BIGGER NUMBER VALUE' : 'BIGGER PHYSICAL FONT'}
        </strong>
      </div>

      <div className={`prompt-card rotation-stage prompt-card-${feedback}`}>
        <div key={nonce} className="rotation-pair card-deal-in">
          <button
            type="button"
            className="size-clash-tile"
            onClick={() => handlePick('left')}
            aria-label={`Left number ${card.leftVal}`}
          >
            <strong
              className="mono-num"
              style={{ fontSize: card.leftBig ? '3.7rem' : '1.45rem', lineHeight: 1 }}
            >
              {card.leftVal}
            </strong>
          </button>
          <span className="rotation-divider" aria-hidden="true">vs</span>
          <button
            type="button"
            className="size-clash-tile"
            onClick={() => handlePick('right')}
            aria-label={`Right number ${card.rightVal}`}
          >
            <strong
              className="mono-num"
              style={{ fontSize: card.leftBig ? '1.45rem' : '3.7rem', lineHeight: 1 }}
            >
              {card.rightVal}
            </strong>
          </button>
        </div>
      </div>

      <div className="choice-grid-2">
        <button type="button" className="choice-btn" onClick={() => handlePick('left')}>
          ← LEFT
        </button>
        <button type="button" className="choice-btn" onClick={() => handlePick('right')}>
          RIGHT →
        </button>
      </div>
    </div>
  );
}
