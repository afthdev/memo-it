import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface SetCard {
  id: number;
  shape: 0 | 1 | 2; // 0 diamond, 1 pill, 2 hex
  color: 0 | 1 | 2; // 0 indigo, 1 rose, 2 emerald
  fill: 0 | 1 | 2; // 0 solid, 1 striped, 2 outline
  count: 1 | 2 | 3;
}

const SET_COLORS = ['#3F51B5', '#DB2777', '#15803D'];

function traitOk(a: number, b: number, c: number): boolean {
  return (a === b && b === c) || (a !== b && b !== c && a !== c);
}

function isValidSet(a: SetCard, b: SetCard, c: SetCard): boolean {
  return (
    traitOk(a.shape, b.shape, c.shape) &&
    traitOk(a.color, b.color, c.color) &&
    traitOk(a.fill, b.fill, c.fill) &&
    traitOk(a.count, b.count, c.count)
  );
}

function findFirstSet(cards: SetCard[]): [number, number, number] | null {
  for (let i = 0; i < cards.length - 2; i += 1) {
    for (let j = i + 1; j < cards.length - 1; j += 1) {
      for (let k = j + 1; k < cards.length; k += 1) {
        if (isValidSet(cards[i], cards[j], cards[k])) return [i, j, k];
      }
    }
  }
  return null;
}

function dealSetBoard(cardCount: number): SetCard[] {
  const deck: Omit<SetCard, 'id'>[] = [];
  for (let s = 0; s < 3; s += 1) {
    for (let c = 0; c < 3; c += 1) {
      for (let f = 0; f < 3; f += 1) {
        for (let n = 1; n <= 3; n += 1) {
          deck.push({
            shape: s as 0 | 1 | 2,
            color: c as 0 | 1 | 2,
            fill: f as 0 | 1 | 2,
            count: n as 1 | 2 | 3,
          });
        }
      }
    }
  }

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const sample = [...deck]
      .sort(() => Math.random() - 0.5)
      .slice(0, cardCount)
      .map((item, idx) => ({ ...item, id: idx }));
    if (findFirstSet(sample)) return sample;
  }

  // Deterministic fallback with guaranteed 4-trait set at indices 0,1,2
  const fallback = deck.slice(0, cardCount).map((item, idx) => ({ ...item, id: idx }));
  fallback[0] = { id: 0, shape: 0, color: 0, fill: 0, count: 1 };
  fallback[1] = { id: 1, shape: 1, color: 1, fill: 1, count: 2 };
  fallback[2] = { id: 2, shape: 2, color: 2, fill: 2, count: 3 };
  return fallback;
}

export function AlmanacSetsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 5;
  const boardSize = difficulty === 'intense' ? 12 : 9;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const uid = useId().replace(/:/g, '');

  const [round, setRound] = useState(1);
  const [cards, setCards] = useState<SetCard[]>(() => dealSetBoard(boardSize));
  const [selected, setSelected] = useState<number[]>([]);
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const validTriple = useMemo(() => findFirstSet(cards), [cards]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Set ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleTap = (idx: number) => {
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

      if (isValidSet(cards[next[0]], cards[next[1]], cards[next[2]])) {
        const nextStreak = streak + 1;
        const nextBest = Math.max(bestStreak, nextStreak);
        const nextScore = score + Math.max(120, 220 - hintsUsed * 15) + nextStreak * 18;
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
              (nextScore / 1350) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
            );
            onComplete({
              rawScore: nextScore,
              normalizedScore: normalized,
              accuracy,
              durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
              bestStreak: nextBest,
              roundsCompleted: totalRounds,
              summaryStatLabel: '4-Trait Sets',
              summaryStatValue: `${totalRounds}/${totalRounds}`,
            });
          } else {
            setRound((r) => r + 1);
            setCards(dealSetBoard(boardSize));
            setSelected([]);
            setHintIdx(null);
            setFeedback('idle');
          }
        }, 480);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
        window.setTimeout(() => {
          setSelected([]);
          setFeedback('idle');
        }, 380);
      }
    }
  };

  const renderGlyph = (card: SetCard, glyphKey: number) => {
    const col = SET_COLORS[card.color];
    const patId = `stripe-${uid}-${card.color}`;
    const fill = card.fill === 0 ? col : card.fill === 1 ? `url(#${patId})` : 'none';

    return (
      <svg key={glyphKey} viewBox="0 0 28 28" className="almanac-set-glyph" aria-hidden="true">
        {card.shape === 0 && (
          <polygon points="14,3 25,14 14,25 3,14" fill={fill} stroke={col} strokeWidth="2.4" />
        )}
        {card.shape === 1 && (
          <rect x="4" y="6" width="20" height="16" rx="8" fill={fill} stroke={col} strokeWidth="2.4" />
        )}
        {card.shape === 2 && (
          <polygon
            points="14,3 24,8.5 24,19.5 14,25 4,19.5 4,8.5"
            fill={fill}
            stroke={col}
            strokeWidth="2.4"
          />
        )}
      </svg>
    );
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Match 3 cards where <strong>Shape, Color, Fill, and Count</strong> are each ALL SAME or ALL DIFFERENT
      </div>

      {/* Shared SVG hatch definitions for striped fill cards */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {SET_COLORS.map((col, idx) => (
            <pattern
              key={col}
              id={`stripe-${uid}-${idx}`}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="5" stroke={col} strokeWidth="2.4" />
            </pattern>
          ))}
        </defs>
      </svg>

      <div className={`almanac-board-card prompt-card-${feedback}`}>
        <div
          className="almanac-set-grid"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          {cards.map((card, idx) => {
            const picked = selected.includes(idx);
            const hinted = hintIdx === idx;
            return (
              <button
                key={`${round}-${card.id}`}
                type="button"
                className={`almanac-set-card ${picked ? 'sudoku-selected' : ''} ${hinted ? 'almanac-hint-ring' : ''}`}
                onClick={() => handleTap(idx)}
                aria-pressed={picked}
                aria-label={`Card ${idx + 1}: ${card.count} shapes`}
              >
                {Array.from({ length: card.count }, (_, gIdx) => renderGlyph(card, gIdx))}
              </button>
            );
          })}
        </div>
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!validTriple || hintIdx !== null}
          onClick={() => {
            if (!validTriple) return;
            sound.pad(1);
            setHintsUsed((h) => h + 1);
            setHintIdx(validTriple[0]);
          }}
        >
          <Lightbulb size={14} aria-hidden="true" /> Highlight 1 Card ({hintsUsed})
        </button>
      </div>
    </div>
  );
}
