import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type PairEmblem =
  | 'prism'
  | 'moon'
  | 'anchor'
  | 'leaf'
  | 'bolt'
  | 'compass'
  | 'crown'
  | 'wave'
  | 'hex'
  | 'star';

interface PairCard {
  uid: number;
  emblem: PairEmblem;
  color: string;
}

const EMBLEM_SPECS: { emblem: PairEmblem; color: string; label: string }[] = [
  { emblem: 'prism', color: '#3F51B5', label: 'Prism' },
  { emblem: 'moon', color: '#7E22CE', label: 'Crescent' },
  { emblem: 'anchor', color: '#0369A1', label: 'Anchor' },
  { emblem: 'leaf', color: '#15803D', label: 'Leaf' },
  { emblem: 'bolt', color: '#D97706', label: 'Bolt' },
  { emblem: 'compass', color: '#DC2626', label: 'Compass' },
  { emblem: 'crown', color: '#B45309', label: 'Crown' },
  { emblem: 'wave', color: '#0E7490', label: 'Wave' },
  { emblem: 'hex', color: '#4338CA', label: 'Hex' },
  { emblem: 'star', color: '#BE185D', label: 'Star' },
];

function EmblemSvg({ emblem, color }: { emblem: PairEmblem; color: string }) {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
      {emblem === 'prism' && <polygon points="20,6 33,20 20,34 7,20" fill={color} />}
      {emblem === 'moon' && (
        <path d="M25 8A12.5 12.5 0 1 0 32 28A9.5 9.5 0 1 1 25 8Z" fill={color} />
      )}
      {emblem === 'anchor' && (
        <path
          d="M20 9V31M14 15H26M11 24A9 9 0 0 0 29 24"
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}
      {emblem === 'leaf' && (
        <path d="M10 30C10 16 18 10 31 9C30 22 24 30 10 30ZM10 30L22 18" fill={color} stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {emblem === 'bolt' && (
        <path d="M22 6L11 22H19L17 34L29 18H21L22 6Z" fill={color} />
      )}
      {emblem === 'compass' && (
        <>
          <circle cx="20" cy="20" r="12" fill="none" stroke={color} strokeWidth="2.6" />
          <polygon points="20,10 24,20 20,30 16,20" fill={color} />
        </>
      )}
      {emblem === 'crown' && (
        <path d="M8 28L10 14L16 20L20 11L24 20L30 14L32 28H8Z" fill={color} />
      )}
      {emblem === 'wave' && (
        <path d="M7 22C12 13 16 13 20 22C24 31 28 31 33 22" fill="none" stroke={color} strokeWidth="3.8" strokeLinecap="round" />
      )}
      {emblem === 'hex' && (
        <polygon points="20,7 31,13.5 31,26.5 20,33 9,26.5 9,13.5" fill="none" stroke={color} strokeWidth="3.2" strokeLinejoin="round" />
      )}
      {emblem === 'star' && (
        <path d="M20 6L23.5 16.5L34 20L23.5 23.5L20 34L16.5 23.5L6 20L16.5 16.5Z" fill={color} />
      )}
    </svg>
  );
}

function buildDeck(pairCount: number, seedOffset: number): PairCard[] {
  const chosen = [...EMBLEM_SPECS]
    .sort(() => Math.random() - 0.5)
    .slice(0, pairCount);
  const cards: PairCard[] = [];
  chosen.forEach((spec, idx) => {
    cards.push({ uid: seedOffset + idx * 2, emblem: spec.emblem, color: spec.color });
    cards.push({ uid: seedOffset + idx * 2 + 1, emblem: spec.emblem, color: spec.color });
  });
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function MemoryPairsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 60;
  const pairCount = difficulty === 'intense' ? 8 : difficulty === 'casual' ? 6 : 8;
  const cols = 4;
  const peekMs = difficulty === 'intense' ? 1600 : difficulty === 'casual' ? 2600 : 2100;

  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const boardCounterRef = useRef(1);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [peeking, setPeeking] = useState(true);
  const [deck, setDeck] = useState<PairCard[]>(() => buildDeck(pairCount, 0));
  const [matchedUids, setMatchedUids] = useState<number[]>([]);
  const [flippedUids, setFlippedUids] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [matchesFound, setMatchesFound] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [boardsCleared, setBoardsCleared] = useState(0);

  const latestRef = useRef({ score, matchesFound, attempts, bestStreak, boardsCleared });
  latestRef.current = { score, matchesFound, attempts, bestStreak, boardsCleared };

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    setPeeking(true);
    const t = window.setTimeout(() => setPeeking(false), peekMs);
    timersRef.current.push(t);
    return () => window.clearTimeout(t);
  }, [deck, peekMs]);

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
            clearTimers();
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0
                ? Math.round((stats.matchesFound / stats.attempts) * 100)
                : 0;
            const normalized = clampScore(
              (stats.score / 1950) * 880 * difficultyMultiplier(difficulty) +
                accuracy * 1.2,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.matchesFound,
              summaryStatLabel: 'Pairs Found',
              summaryStatValue: `${stats.matchesFound} (${stats.boardsCleared} clr)`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [clearTimers, difficulty, onComplete]);

  const handleFlip = (card: PairCard) => {
    if (
      finishedRef.current ||
      peeking ||
      flippedUids.length >= 2 ||
      flippedUids.includes(card.uid) ||
      matchedUids.includes(card.uid)
    ) {
      return;
    }

    sound.tap();
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setAttempts((a) => a + 1);
      const [firstUid, secondUid] = nextFlipped;
      const first = deck.find((c) => c.uid === firstUid);
      const second = deck.find((c) => c.uid === secondUid);

      if (first && second && first.emblem === second.emblem) {
        const nextStreak = streak + 1;
        const nextMatched = [...matchedUids, firstUid, secondUid];
        setMatchedUids(nextMatched);
        setFlippedUids([]);
        setMatchesFound((m) => m + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        const bonus = nextMatched.length === deck.length ? 160 : 0;
        setScore((s) => s + 90 + Math.min(nextStreak, 8) * 14 + bonus);
        sound.correct(nextStreak);

        if (nextMatched.length === deck.length) {
          setBoardsCleared((b) => b + 1);
          const t = window.setTimeout(() => {
            boardCounterRef.current += 1;
            setMatchedUids([]);
            setFlippedUids([]);
            setDeck(buildDeck(pairCount, boardCounterRef.current * 100));
          }, 520);
          timersRef.current.push(t);
        }
      } else {
        setStreak(0);
        sound.wrong();
        const t = window.setTimeout(() => {
          setFlippedUids([]);
        }, 560);
        timersRef.current.push(t);
      }
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {peeking
          ? 'Snapshot emblem positions before cards flip...'
          : `Match all ${pairCount} geometric pairs (${matchedUids.length / 2}/${pairCount})`}
      </div>

      <div
        className="pairs-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {deck.map((card, idx) => {
          const isMatched = matchedUids.includes(card.uid);
          const isFaceUp = peeking || isMatched || flippedUids.includes(card.uid);

          return (
            <button
              key={card.uid}
              type="button"
              className={`pair-card ${isFaceUp ? 'pair-card-open' : ''} ${isMatched ? 'pair-card-matched' : ''}`}
              onClick={() => handleFlip(card)}
              disabled={peeking || isMatched}
              aria-label={isFaceUp ? `Emblem ${card.emblem}` : `Hidden card ${idx + 1}`}
            >
              {isFaceUp ? (
                <EmblemSvg emblem={card.emblem} color={card.color} />
              ) : (
                <span className="pair-card-back-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
