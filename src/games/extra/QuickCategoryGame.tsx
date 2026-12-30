import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface CategoryPair {
  leftLabel: string;
  rightLabel: string;
  leftItems: string[];
  rightItems: string[];
}

const PAIR_SETS: CategoryPair[] = [
  {
    leftLabel: 'LIVING',
    rightLabel: 'OBJECT',
    leftItems: ['Falcon', 'Cactus', 'Dolphin', 'Orchid', 'Otter', 'Maple', 'Beetle', 'Coral'],
    rightItems: ['Hammer', 'Lantern', 'Compass', 'Kettle', 'Anchor', 'Mirror', 'Violin', 'Wrench'],
  },
  {
    leftLabel: 'COLD',
    rightLabel: 'HOT',
    leftItems: ['Glacier', 'Icicle', 'Blizzard', 'Sorbet', 'Frost', 'Igloo', 'Hail', 'Tundra'],
    rightItems: ['Volcano', 'Ember', 'Sauna', 'Desert', 'Furnace', 'Lava', 'Bonfire', 'Espresso'],
  },
  {
    leftLabel: 'INDOOR',
    rightLabel: 'OUTDOOR',
    leftItems: ['Sofa', 'Bookshelf', 'Toaster', 'Wardrobe', 'Lamp', 'Carpet', 'Pantry', 'Cushion'],
    rightItems: ['Canyon', 'Lighthouse', 'Waterfall', 'Meadow', 'Harbor', 'Glacier', 'Trail', 'Reef'],
  },
];

interface SortCard {
  pairIdx: number;
  word: string;
  side: 'left' | 'right';
}

function nextSortCard(count: number): SortCard {
  const pairIdx = Math.floor(count / 8) % PAIR_SETS.length;
  const set = PAIR_SETS[pairIdx];
  const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
  const pool = side === 'left' ? set.leftItems : set.rightItems;
  const word = pool[Math.floor(Math.random() * pool.length)];
  return { pairIdx, word, side };
}

export function QuickCategoryGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [card, setCard] = useState<SortCard>(() => nextSortCard(0));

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
              summaryStatLabel: 'Dispatched',
              summaryStatValue: `${s.correct} items`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handleDispatch = useCallback((side: 'left' | 'right') => {
    if (finishedRef.current) return;
    const cur = latestRef.current;
    const nextAttempts = cur.attempts + 1;
    setAttempts(nextAttempts);

    if (side === cur.card.side) {
      const nextStreak = cur.streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 60 + Math.min(nextStreak, 12) * 7);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setCard(nextSortCard(nextAttempts));
    window.setTimeout(() => setFeedback('idle'), 170);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleDispatch('left');
      else if (e.key === 'ArrowRight') handleDispatch('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleDispatch]);

  const pair = PAIR_SETS[card.pairIdx];

  return (
    <div className="game-stage">
      <div className="game-banner">
        Dispatch each item into <strong>{pair.leftLabel}</strong> or <strong>{pair.rightLabel}</strong>
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong key={nonce} className="card-deal-in" style={{ fontSize: '2.25rem' }}>
          {card.word}
        </strong>
      </div>

      <div className="choice-grid-2">
        <button type="button" className="choice-btn" onClick={() => handleDispatch('left')}>
          ← {pair.leftLabel}
        </button>
        <button type="button" className="choice-btn" onClick={() => handleDispatch('right')}>
          {pair.rightLabel} →
        </button>
      </div>
    </div>
  );
}
