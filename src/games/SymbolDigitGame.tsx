import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type CipherSymbol = 'diamond' | 'triangle' | 'ring' | 'cross' | 'hex' | 'star';

const ALL_SYMBOLS: { id: CipherSymbol; label: string; color: string }[] = [
  { id: 'diamond', label: 'Diamond', color: '#DC2626' },
  { id: 'triangle', label: 'Triangle', color: '#D97706' },
  { id: 'ring', label: 'Ring', color: '#15803D' },
  { id: 'cross', label: 'Cross', color: '#0369A1' },
  { id: 'hex', label: 'Hexagon', color: '#3F51B5' },
  { id: 'star', label: 'Star', color: '#7E22CE' },
];

function CipherGlyphSvg({ id, color, size = 28 }: { id: CipherSymbol; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      {id === 'diamond' && <polygon points="18,4 32,18 18,32 4,18" fill={color} />}
      {id === 'triangle' && <polygon points="18,5 32,30 4,30" fill={color} />}
      {id === 'ring' && <circle cx="18" cy="18" r="11" fill="none" stroke={color} strokeWidth="4.5" />}
      {id === 'cross' && (
        <path d="M18 6V30M6 18H30" stroke={color} strokeWidth="5" strokeLinecap="round" />
      )}
      {id === 'hex' && <polygon points="18,5 30,11.5 30,24.5 18,31 6,24.5 6,11.5" fill={color} />}
      {id === 'star' && (
        <path d="M18 4L21.5 14.5L32 18L21.5 21.5L18 32L14.5 21.5L4 18L14.5 14.5Z" fill={color} />
      )}
    </svg>
  );
}

function shuffledKey(count: number) {
  return [...ALL_SYMBOLS].slice(0, count).sort(() => Math.random() - 0.5);
}

export function SymbolDigitGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const keySize = difficulty === 'casual' ? 4 : 6;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [cipherKey, setCipherKey] = useState(() => shuffledKey(keySize));
  const [targetDigit, setTargetDigit] = useState(() => Math.floor(Math.random() * keySize) + 1);
  const [nonce, setNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [shuffledNotice, setShuffledNotice] = useState(false);

  const latestRef = useRef({ score, correct, attempts, bestStreak, streak, targetDigit });
  latestRef.current = { score, correct, attempts, bestStreak, streak, targetDigit };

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
              (stats.score / 2550) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Decoded',
              summaryStatValue: `${stats.correct} keys`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleDigit = useCallback(
    (digit: number) => {
      if (finishedRef.current) return;
      const curr = latestRef.current;
      const nextAttempts = curr.attempts + 1;
      setAttempts(nextAttempts);

      if (digit === curr.targetDigit) {
        const nextStreak = curr.streak + 1;
        setCorrect((c) => c + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setScore((s) => s + 52 + Math.min(nextStreak, 14) * 7);
        setFeedback('good');
        sound.correct(nextStreak);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
      }

      // On Intense, shuffle key every 14 attempts for extra adaptation
      if (difficulty === 'intense' && nextAttempts > 0 && nextAttempts % 14 === 0) {
        setCipherKey(shuffledKey(keySize));
        setShuffledNotice(true);
        window.setTimeout(() => setShuffledNotice(false), 900);
      }

      let nextTarget = Math.floor(Math.random() * keySize) + 1;
      if (nextTarget === curr.targetDigit) {
        nextTarget = (nextTarget % keySize) + 1;
      }
      setTargetDigit(nextTarget);
      setNonce((n) => n + 1);
      window.setTimeout(() => setFeedback('idle'), 170);
    },
    [difficulty, keySize],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= keySize) {
        e.preventDefault();
        handleDigit(n);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keySize, handleDigit]);

  const currentSymbol = cipherKey[targetDigit - 1];

  return (
    <div className="game-stage">
      <div className={`cipher-key-bar ${shuffledNotice ? 'rule-pill-flash' : ''}`} aria-label="Symbol to digit cipher key">
        {cipherKey.map((item, idx) => (
          <div key={item.id} className="cipher-key-cell">
            <CipherGlyphSvg id={item.id} color={item.color} size={22} />
            <strong className="mono-num">{idx + 1}</strong>
          </div>
        ))}
      </div>

      <div className={`prompt-card cipher-target-card prompt-card-${feedback}`}>
        <div key={nonce} className="cipher-target-inner card-deal-in">
          <CipherGlyphSvg id={currentSymbol.id} color={currentSymbol.color} size={62} />
          <span className="choice-sub">{currentSymbol.label}</span>
        </div>
      </div>

      <div className={keySize === 4 ? 'choice-grid-2x2' : 'choice-grid-3'}>
        {Array.from({ length: keySize }, (_, i) => i + 1).map((digit) => (
          <button
            key={digit}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleDigit(digit)}
          >
            {digit}
          </button>
        ))}
      </div>
    </div>
  );
}
