import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const PRIMES = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const COMPOSITES: [number, string][] = [
  [9, '3 × 3'], [15, '3 × 5'], [21, '3 × 7'], [25, '5 × 5'], [27, '3 × 9'],
  [33, '3 × 11'], [35, '5 × 7'], [39, '3 × 13'], [45, '5 × 9'], [49, '7 × 7'],
  [51, '3 × 17'], [55, '5 × 11'], [57, '3 × 19'], [63, '7 × 9'], [65, '5 × 13'],
  [69, '3 × 23'], [75, '3 × 25'], [77, '7 × 11'], [81, '9 × 9'], [85, '5 × 17'],
  [87, '3 × 29'], [91, '7 × 13'], [93, '3 × 31'], [95, '5 × 19'], [99, '9 × 11'],
];

interface PrimeCard {
  num: number;
  isPrime: boolean;
  proof: string;
}

function nextPrimeCard(streak: number): PrimeCard {
  const pickPrime = Math.random() < 0.5;
  if (pickPrime) {
    const cap = streak < 4 ? 12 : PRIMES.length;
    const num = PRIMES[Math.floor(Math.random() * cap)];
    return { num, isPrime: true, proof: `${num} is Prime` };
  }
  const cap = streak < 4 ? 10 : COMPOSITES.length;
  const [num, proof] = COMPOSITES[Math.floor(Math.random() * cap)];
  return { num, isPrime: false, proof: `${num} = ${proof}` };
}

export function PrimeHunterGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [lastProof, setLastProof] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [card, setCard] = useState<PrimeCard>(() => nextPrimeCard(0));

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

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
              (s.score / 2200) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Classified',
              summaryStatValue: `${s.correct} numbers`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handleAnswer = (claimsPrime: boolean) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    setLastProof(card.proof);
    let nextStreak = streak;

    if (claimsPrime === card.isPrime) {
      nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 65 + Math.min(nextStreak, 12) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setCard(nextPrimeCard(nextStreak));
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Prime or Composite? {lastProof ? `· Last: ${lastProof}` : ''}
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong key={nonce} className="mono-num card-deal-in" style={{ fontSize: '3.2rem' }}>
          {card.num}
        </strong>
      </div>

      <div className="choice-grid-2">
        <button type="button" className="choice-btn choice-btn-yes" onClick={() => handleAnswer(true)}>
          PRIME
          <span className="choice-sub">No divisors</span>
        </button>
        <button type="button" className="choice-btn choice-btn-no" onClick={() => handleAnswer(false)}>
          COMPOSITE
          <span className="choice-sub">Has factors</span>
        </button>
      </div>
    </div>
  );
}
