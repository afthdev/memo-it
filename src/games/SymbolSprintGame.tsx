import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface SymbolCard {
  glyph: string;
  label: string;
  color: string;
}

const SYMBOLS: SymbolCard[] = [
  { glyph: '◆', label: 'Diamond', color: '#6366F1' },
  { glyph: '▲', label: 'Triangle', color: '#10B981' },
  { glyph: '●', label: 'Orbit', color: '#F59E0B' },
  { glyph: '★', label: 'Star', color: '#F43F5E' },
  { glyph: '⬢', label: 'Hex', color: '#0EA5E9' },
  { glyph: '❖', label: 'Prism', color: '#A855F7' },
];

function pickNextCard(previous: SymbolCard, poolSize: number): SymbolCard {
  const pool = SYMBOLS.slice(0, poolSize);
  // 46% chance of exact match for balanced binary decisions
  if (Math.random() < 0.46) return previous;
  const others = pool.filter((s) => s.glyph !== previous.glyph);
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
    setStarted(true);
  };

  const handleDecide = (claimsMatch: boolean) => {
    if (finishedRef.current) return;
    const isMatch = currCard.glyph === prevCard.glyph;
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
    window.setTimeout(() => setFeedback('idle'), 170);
  };

  if (!started) {
    return (
      <div className="game-stage">
        <div className="game-banner">Memorize this starting symbol, then compare every next card!</div>
        <div className="prompt-card symbol-card">
          <span className="symbol-glyph" style={{ color: prevCard.color }}>
            {prevCard.glyph}
          </span>
          <span className="symbol-name">{prevCard.label}</span>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={handleMemorizeFirst}>
          Ready — Start Sprint
        </button>
      </div>
    );
  }

  return (
    <div className="game-stage">
      <div className="game-banner">Does this card match the PREVIOUS symbol?</div>
      <div className={`prompt-card symbol-card prompt-card-${feedback}`}>
        <span className="symbol-glyph" style={{ color: currCard.color }}>
          {currCard.glyph}
        </span>
        <span className="symbol-name">{currCard.label}</span>
      </div>
      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleDecide(false)}
        >
          DIFFERENT
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleDecide(true)}
        >
          MATCH
        </button>
      </div>
    </div>
  );
}
