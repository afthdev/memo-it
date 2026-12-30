import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type SnapRule = 'exact' | 'rotate90' | 'mirror' | 'invert';

interface SnapCard {
  id: number;
  cells: number[]; // length 9 (3x3) values 0 | 1 | 2
  isMatch: boolean;
}

interface SnapRound {
  rule: SnapRule;
  ruleLabel: string;
  target: number[];
  cards: SnapCard[];
  totalMatches: number;
}

const SNAP_COLORS = ['var(--bg-subtle)', '#15803D', '#D97706'];

const RULE_LABELS: Record<SnapRule, string> = {
  exact: 'EXACT MATCH — tap identical tiles',
  rotate90: 'ROTATED 90° CW — tap tiles rotated one quarter turn clockwise',
  mirror: 'MIRROR FLIP — tap left-to-right mirrored tiles',
  invert: 'COLOR SWAP — tap tiles where Green and Gold swapped places',
};

function rotate90(cells: number[]): number[] {
  const out = Array<number>(9).fill(0);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      out[c * 3 + (2 - r)] = cells[r * 3 + c];
    }
  }
  return out;
}

function mirrorH(cells: number[]): number[] {
  const out = Array<number>(9).fill(0);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      out[r * 3 + (2 - c)] = cells[r * 3 + c];
    }
  }
  return out;
}

function swapColors(cells: number[]): number[] {
  return cells.map((v) => (v === 1 ? 2 : v === 2 ? 1 : 0));
}

function sameArr(a: number[], b: number[]): boolean {
  return a.every((v, i) => v === b[i]);
}

function generateSnapRound(roundIdx: number): SnapRound {
  const rules: SnapRule[] = ['exact', 'rotate90', 'mirror', 'invert'];
  const rule = rules[(roundIdx - 1 + Math.floor(Math.random() * 2)) % rules.length];

  // Build an asymmetric 3x3 motif with 2 green + 2 gold tiles so transforms are unmistakable
  const motifs: number[][] = [
    [1, 1, 0, 0, 2, 0, 0, 2, 1],
    [2, 1, 0, 0, 1, 2, 0, 0, 1],
    [1, 0, 2, 1, 2, 0, 0, 0, 1],
    [0, 1, 1, 2, 0, 0, 2, 1, 0],
    [2, 0, 1, 2, 1, 0, 0, 1, 2],
  ];
  const target = motifs[(roundIdx + Math.floor(Math.random() * motifs.length)) % motifs.length];

  const expected =
    rule === 'exact'
      ? target
      : rule === 'rotate90'
        ? rotate90(target)
        : rule === 'mirror'
          ? mirrorH(target)
          : swapColors(target);

  const matchCount = 2;
  const rawCards: Omit<SnapCard, 'id'>[] = [];
  for (let i = 0; i < matchCount; i += 1) {
    rawCards.push({ cells: [...expected], isMatch: true });
  }

  // Generate 4 close distractors that are guaranteed NOT equal to expected
  const candidateDistractors = [
    rotate90(rotate90(target)),
    rotate90(rotate90(rotate90(target))),
    mirrorH(rotate90(target)),
    swapColors(mirrorH(target)),
    target,
    swapColors(target),
    mirrorH(target),
  ].filter((d) => !sameArr(d, expected));

  while (rawCards.length < 6) {
    const pick = candidateDistractors[rawCards.length % candidateDistractors.length];
    if (pick && !sameArr(pick, expected)) {
      rawCards.push({ cells: [...pick], isMatch: false });
    } else {
      const mutated = [...expected];
      mutated[0] = (mutated[0] + 1) % 3;
      rawCards.push({ cells: mutated, isMatch: false });
    }
  }

  const cards = rawCards
    .sort(() => Math.random() - 0.5)
    .map((item, id) => ({ ...item, id }));

  return {
    rule,
    ruleLabel: RULE_LABELS[rule],
    target,
    cards,
    totalMatches: matchCount,
  };
}

function MiniMotif({ cells, size = 56 }: { cells: number[]; size?: number }) {
  return (
    <div
      className="snap-motif-grid"
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-hidden="true"
    >
      {cells.map((v, i) => (
        <span
          key={i}
          className="snap-motif-cell"
          style={{ backgroundColor: SNAP_COLORS[v] }}
        />
      ))}
    </div>
  );
}

export function AlmanacSnapGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 6;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [roundNum, setRoundNum] = useState(1);
  const [round, setRound] = useState<SnapRound>(() => generateSnapRound(1));
  const [snappedIds, setSnappedIds] = useState<number[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Snap ${roundNum}/${totalRounds} · ${snappedIds.length}/${round.totalMatches}`,
      progressPercent:
        ((roundNum - 1 + snappedIds.length / round.totalMatches) / totalRounds) * 100,
    });
  }, [score, streak, roundNum, snappedIds.length, round.totalMatches, onHudChange]);

  const handleCardTap = (card: SnapCard) => {
    if (finishedRef.current || snappedIds.includes(card.id)) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (card.isMatch) {
      const nextSnapped = [...snappedIds, card.id];
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextScore = score + 115 + Math.min(nextStreak, 10) * 12;

      setSnappedIds(nextSnapped);
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      sound.correct(nextStreak);

      if (nextSnapped.length >= round.totalMatches) {
        window.setTimeout(() => {
          if (roundNum >= totalRounds) {
            if (finishedRef.current) return;
            finishedRef.current = true;
            sound.complete();
            const accuracy = Math.round((nextHits / nextAttempts) * 100);
            const normalized = clampScore(
              (nextScore / 1850) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
            );
            onComplete({
              rawScore: nextScore,
              normalizedScore: normalized,
              accuracy,
              durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
              bestStreak: nextBest,
              roundsCompleted: totalRounds,
              summaryStatLabel: 'Snaps Locked',
              summaryStatValue: `${nextHits}/${totalRounds * 2}`,
            });
          } else {
            const nextR = roundNum + 1;
            setRoundNum(nextR);
            setRound(generateSnapRound(nextR));
            setSnappedIds([]);
          }
        }, 420);
      }
    } else {
      setStreak(0);
      setWrongId(card.id);
      sound.wrong();
      window.setTimeout(() => setWrongId(null), 280);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">{round.ruleLabel}</div>

      <div className="snap-target-box">
        <span className="snap-target-label">TARGET</span>
        <MiniMotif cells={round.target} size={74} />
        <span className="snap-target-sub mono-num">
          Find {round.totalMatches - snappedIds.length} left
        </span>
      </div>

      <div className="snap-cards-grid">
        {round.cards.map((card) => {
          const matched = snappedIds.includes(card.id);
          const wrong = wrongId === card.id;
          return (
            <button
              key={`${roundNum}-${card.id}`}
              type="button"
              className={`snap-card-btn ${matched ? 'snap-card-matched' : ''} ${wrong ? 'tile-wrong' : ''}`}
              disabled={matched}
              onClick={() => handleCardTap(card)}
              aria-label={`Candidate pattern ${card.id + 1}`}
            >
              <MiniMotif cells={card.cells} size={58} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
