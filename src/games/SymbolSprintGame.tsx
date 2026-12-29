import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type EmblemId = 'prism' | 'peak' | 'orbit' | 'nova' | 'hex' | 'wave';

interface SymbolCard {
  id: EmblemId;
  label: string;
  color: string;
  tint: string;
}

const SYMBOLS: SymbolCard[] = [
  { id: 'prism', label: 'Prism Gem', color: '#3F51B5', tint: 'rgba(63, 81, 181, 0.14)' },
  { id: 'peak', label: 'Alpine Peak', color: '#15803D', tint: 'rgba(21, 128, 61, 0.14)' },
  { id: 'orbit', label: 'Solar Orbit', color: '#D97706', tint: 'rgba(217, 119, 6, 0.14)' },
  { id: 'nova', label: 'Nova Star', color: '#DC2626', tint: 'rgba(220, 38, 38, 0.14)' },
  { id: 'hex', label: 'Hex Core', color: '#0369A1', tint: 'rgba(3, 105, 161, 0.14)' },
  { id: 'wave', label: 'Twin Crest', color: '#7E22CE', tint: 'rgba(126, 34, 206, 0.14)' },
];

function VectorEmblem({ card }: { card: SymbolCard }) {
  return (
    <svg viewBox="0 0 88 88" width="84" height="84" aria-hidden="true">
      <circle cx="44" cy="44" r="38" fill={card.tint} />
      {card.id === 'prism' && (
        <>
          <polygon points="44,12 72,44 44,76 16,44" fill={card.color} />
          <polygon points="44,12 72,44 44,44" fill="#FFFFFF" fillOpacity="0.22" />
          <polygon points="44,27 57,44 44,61 31,44" fill="#FFFFFF" fillOpacity="0.88" />
        </>
      )}
      {card.id === 'peak' && (
        <>
          <polygon points="44,15 74,68 14,68" fill={card.color} strokeLinejoin="round" />
          <polygon points="44,15 56,37 44,32 32,37" fill="#FFFFFF" fillOpacity="0.9" />
          <polygon points="44,44 59,68 29,68" fill="#FFFFFF" fillOpacity="0.25" />
        </>
      )}
      {card.id === 'orbit' && (
        <>
          <ellipse
            cx="44"
            cy="44"
            rx="32"
            ry="14"
            transform="rotate(-26 44 44)"
            fill="none"
            stroke={card.color}
            strokeWidth="3.5"
          />
          <circle cx="44" cy="44" r="15" fill={card.color} />
          <circle cx="40" cy="40" r="4.5" fill="#FFFFFF" fillOpacity="0.7" />
          <circle cx="67" cy="31" r="6" fill={card.color} stroke="var(--bg-card)" strokeWidth="2.5" />
        </>
      )}
      {card.id === 'nova' && (
        <>
          <path
            d="M44 10L51.5 34.5L76 44L51.5 53.5L44 78L36.5 53.5L12 44L36.5 34.5Z"
            fill={card.color}
          />
          <circle cx="44" cy="44" r="9" fill="#FFFFFF" />
        </>
      )}
      {card.id === 'hex' && (
        <>
          <polygon
            points="44,12 71,28 71,60 44,76 17,60 17,28"
            fill="none"
            stroke={card.color}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <polygon
            points="44,24 60,34 60,54 44,64 28,54 28,34"
            fill={card.color}
          />
          <circle cx="44" cy="44" r="7" fill="#FFFFFF" />
        </>
      )}
      {card.id === 'wave' && (
        <>
          <path
            d="M16 44 C26 24 34 24 44 44 C54 64 62 64 72 44"
            fill="none"
            stroke={card.color}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M16 44 C26 64 34 64 44 44 C54 24 62 24 72 44"
            fill="none"
            stroke={card.color}
            strokeOpacity="0.35"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="44" cy="44" r="6" fill={card.color} />
        </>
      )}
    </svg>
  );
}

function pickNextCard(previous: SymbolCard, poolSize: number): SymbolCard {
  const pool = SYMBOLS.slice(0, poolSize);
  if (Math.random() < 0.46) return previous;
  const others = pool.filter((s) => s.id !== previous.id);
  return others[Math.floor(Math.random() * others.length)];
}

export function SymbolSprintGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const poolSize = difficulty === 'intense' ? 6 : difficulty === 'casual' ? 4 : 5;
  const finishedRef = useRef(false);

  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [prevCard, setPrevCard] = useState<SymbolCard>(() => SYMBOLS[Math.floor(Math.random() * poolSize)]);
  const [currCard, setCurrCard] = useState<SymbolCard>(() => SYMBOLS[Math.floor(Math.random() * poolSize)]);
  const [cardNonce, setCardNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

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
    if (!started) return;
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
              (stats.score / 2600) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Throughput',
              summaryStatValue: `${stats.correct} matches`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, difficulty, onComplete]);

  const handleMemorizeFirst = () => {
    sound.tap();
    const next = pickNextCard(prevCard, poolSize);
    setCurrCard(next);
    setCardNonce(1);
    setStarted(true);
  };

  const handleDecide = (claimsMatch: boolean) => {
    if (finishedRef.current) return;
    const isMatch = currCard.id === prevCard.id;
    setAttempts((a) => a + 1);

    if (claimsMatch === isMatch) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 50 + Math.min(nextStreak, 14) * 7);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    const next = pickNextCard(currCard, poolSize);
    setPrevCard(currCard);
    setCurrCard(next);
    setCardNonce((n) => n + 1);
    window.setTimeout(() => setFeedback('idle'), 170);
  };

  if (!started) {
    return (
      <div className="game-stage">
        <div className="game-banner">Memorize this opening emblem, then compare every next card</div>
        <div className="prompt-card symbol-deck-stage">
          <div className="emblem-card" style={{ borderColor: prevCard.color }}>
            <VectorEmblem card={prevCard} />
            <span className="symbol-name" style={{ color: prevCard.color }}>
              {prevCard.label}
            </span>
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={handleMemorizeFirst}>
          Ready — Start Sprint
        </button>
      </div>
    );
  }

  return (
    <div className="game-stage">
      <div className="game-banner">Does this emblem match the card right before it?</div>

      <div className={`prompt-card symbol-deck-stage prompt-card-${feedback}`}>
        <div className="emblem-deck-wrap">
          <div className="emblem-card-ghost" aria-hidden="true">
            <span className="emblem-ghost-label">PREVIOUS</span>
          </div>
          <div
            key={cardNonce}
            className="emblem-card card-swipe-in"
            style={{ borderColor: currCard.color }}
          >
            <VectorEmblem card={currCard} />
            <span className="symbol-name" style={{ color: currCard.color }}>
              {currCard.label}
            </span>
          </div>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleDecide(false)}
        >
          DIFFERENT
          <span className="choice-sub">New emblem</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleDecide(true)}
        >
          MATCH
          <span className="choice-sub">Same as previous</span>
        </button>
      </div>
    </div>
  );
}
