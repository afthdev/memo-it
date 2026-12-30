import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface ParityCard {
  label: string;
  isEven: boolean;
}

function nextParityCard(streak: number): ParityCard {
  if (streak >= 5 && Math.random() < 0.45) {
    const a = 3 + Math.floor(Math.random() * 19);
    const b = 2 + Math.floor(Math.random() * 15);
    return { label: `${a} + ${b}`, isEven: (a + b) % 2 === 0 };
  }
  const n = 11 + Math.floor(Math.random() * 980);
  return { label: String(n), isEven: n % 2 === 0 };
}

export function ParityDashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [card, setCard] = useState<ParityCard>(() => nextParityCard(0));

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
              (s.score / 2700) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Sorted',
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

  const handleSort = useCallback((claimsEven: boolean) => {
    if (finishedRef.current) return;
    const cur = latestRef.current;
    setAttempts((a) => a + 1);
    let nextStreak = cur.streak;
    if (claimsEven === cur.card.isEven) {
      nextStreak = cur.streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 14) * 7);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setNonce((n) => n + 1);
    setCard(nextParityCard(nextStreak));
    window.setTimeout(() => setFeedback('idle'), 160);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleSort(false);
      else if (e.key === 'ArrowRight') handleSort(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSort]);

  return (
    <div className="game-stage">
      <div className="game-banner">Sort as fast as possible — ODD (←) or EVEN (→)</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong key={nonce} className="mono-num card-deal-in" style={{ fontSize: '3rem' }}>
          {card.label}
        </strong>
      </div>

      <div className="choice-grid-2">
        <button type="button" className="choice-btn" onClick={() => handleSort(false)}>
          ← ODD
          <span className="choice-sub">Ends in 1, 3, 5, 7, 9</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handleSort(true)}>
          EVEN →
          <span className="choice-sub">Ends in 0, 2, 4, 6, 8</span>
        </button>
      </div>
    </div>
  );
}
