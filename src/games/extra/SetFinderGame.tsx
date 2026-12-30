import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface TriadCard {
  id: number;
  shape: 0 | 1 | 2; // circle, diamond, triangle
  color: 0 | 1 | 2; // ocean, amber, emerald
  count: 1 | 2 | 3;
}

const COLORS = ['#0369A1', '#D97706', '#15803D'];
const SHAPES = ['●', '◆', '▲'];

function isTriad(a: TriadCard, b: TriadCard, c: TriadCard): boolean {
  const ok = (x: number, y: number, z: number) =>
    (x === y && y === z) || (x !== y && y !== z && x !== z);
  return (
    ok(a.shape, b.shape, c.shape) &&
    ok(a.color, b.color, c.color) &&
    ok(a.count, b.count, c.count)
  );
}

function generateTriadBoard(): TriadCard[] {
  // Build all 27 cards and sample 9 guaranteed to contain at least 1 valid triad
  const all: Omit<TriadCard, 'id'>[] = [];
  for (let s = 0; s < 3; s += 1) {
    for (let c = 0; c < 3; c += 1) {
      for (let n = 1; n <= 3; n += 1) {
        all.push({ shape: s as 0 | 1 | 2, color: c as 0 | 1 | 2, count: n as 1 | 2 | 3 });
      }
    }
  }

  for (let tries = 0; tries < 50; tries += 1) {
    const sample = [...all]
      .sort(() => Math.random() - 0.5)
      .slice(0, 9)
      .map((card, id) => ({ ...card, id }));

    let hasSet = false;
    for (let i = 0; i < 7 && !hasSet; i += 1) {
      for (let j = i + 1; j < 8 && !hasSet; j += 1) {
        for (let k = j + 1; k < 9 && !hasSet; k += 1) {
          if (isTriad(sample[i], sample[j], sample[k])) hasSet = true;
        }
      }
    }
    if (hasSet) return sample;
  }

  // Deterministic fallback with guaranteed triad at indices 0,1,2
  return [
    { id: 0, shape: 0, color: 0, count: 1 },
    { id: 1, shape: 1, color: 1, count: 2 },
    { id: 2, shape: 2, color: 2, count: 3 },
    { id: 3, shape: 0, color: 1, count: 1 },
    { id: 4, shape: 1, color: 2, count: 1 },
    { id: 5, shape: 2, color: 0, count: 2 },
    { id: 6, shape: 0, color: 2, count: 3 },
    { id: 7, shape: 1, color: 0, count: 3 },
    { id: 8, shape: 2, color: 1, count: 2 },
  ];
}

export function SetFinderGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 6;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [cards, setCards] = useState<TriadCard[]>(() => generateTriadBoard());
  const [selected, setSelected] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Triad ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleCardTap = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    if (selected.includes(idx)) {
      sound.tap();
      setSelected(selected.filter((i) => i !== idx));
      return;
    }
    const next = [...selected, idx];
    setSelected(next);
    sound.tap();

    if (next.length === 3) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const valid = isTriad(cards[next[0]], cards[next[1]], cards[next[2]]);

      if (valid) {
        const elapsed = (Date.now() - roundStartRef.current) / 1000;
        const nextStreak = streak + 1;
        const nextBest = Math.max(bestStreak, nextStreak);
        const nextScore = score + 150 + Math.max(0, Math.round((12 - elapsed) * 10)) + nextStreak * 12;

        setStreak(nextStreak);
        setBestStreak(nextBest);
        setScore(nextScore);
        setFeedback('good');
        sound.correct(nextStreak + 1);

        window.setTimeout(() => {
          if (round >= totalRounds) {
            if (finishedRef.current) return;
            finishedRef.current = true;
            sound.complete();
            const accuracy = Math.min(100, Math.round((totalRounds / nextAttempts) * 100));
            const normalized = clampScore(
              (nextScore / 1400) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
            );
            onComplete({
              rawScore: nextScore,
              normalizedScore: normalized,
              accuracy,
              durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
              bestStreak: nextBest,
              roundsCompleted: totalRounds,
              summaryStatLabel: 'Triads Found',
              summaryStatValue: `${totalRounds}/${totalRounds}`,
            });
          } else {
            setRound((r) => r + 1);
            setCards(generateTriadBoard());
            setSelected([]);
            roundStartRef.current = Date.now();
            setFeedback('idle');
          }
        }, 420);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
        window.setTimeout(() => {
          setSelected([]);
          setFeedback('idle');
        }, 360);
      }
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap 3 cards where Shape, Color, and Count are each ALL SAME or ALL DIFFERENT
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', maxWidth: '310px' }}
        >
          {cards.map((card, idx) => {
            const picked = selected.includes(idx);
            return (
              <button
                key={`${round}-${card.id}`}
                type="button"
                className={`matrix-tile triad-card-tile ${picked ? 'sudoku-selected' : ''}`}
                onClick={() => handleCardTap(idx)}
                aria-pressed={picked}
                aria-label={`${card.count} ${SHAPES[card.shape]}`}
              >
                <span style={{ color: COLORS[card.color], fontSize: '1.15rem', letterSpacing: '0.08em' }}>
                  {SHAPES[card.shape].repeat(card.count)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
