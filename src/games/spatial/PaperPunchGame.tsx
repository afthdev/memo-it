import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type FoldKind = 'vertical' | 'horizontal' | 'both';
type Hole = [number, number]; // [col 0..3, row 0..3]

interface PaperPuzzle {
  fold: FoldKind;
  punches: Hole[]; // punches made on the folded region
  unfolded: Hole[];
  options: Hole[][];
  answerIdx: number;
}

function holesKey(holes: Hole[]): string {
  return [...holes]
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([x, y]) => `${x},${y}`)
    .join('|');
}

function unfoldHoles(fold: FoldKind, punches: Hole[]): Hole[] {
  const map = new Map<string, Hole>();
  const add = (x: number, y: number) => map.set(`${x},${y}`, [x, y]);

  for (const [x, y] of punches) {
    add(x, y);
    if (fold === 'vertical' || fold === 'both') {
      add(3 - x, y);
    }
    if (fold === 'horizontal' || fold === 'both') {
      add(x, 3 - y);
    }
    if (fold === 'both') {
      add(3 - x, 3 - y);
    }
  }
  return Array.from(map.values());
}

function generatePaperPuzzle(round: number): PaperPuzzle {
  const fold: FoldKind =
    round <= 2 ? 'vertical' : round <= 4 ? 'horizontal' : 'both';

  const pool: Hole[] = [];
  if (fold === 'vertical') {
    for (let x = 2; x <= 3; x += 1) {
      for (let y = 0; y <= 3; y += 1) pool.push([x, y]);
    }
  } else if (fold === 'horizontal') {
    for (let x = 0; x <= 3; x += 1) {
      for (let y = 0; y <= 1; y += 1) pool.push([x, y]);
    }
  } else {
    for (let x = 2; x <= 3; x += 1) {
      for (let y = 0; y <= 1; y += 1) pool.push([x, y]);
    }
  }

  pool.sort(() => Math.random() - 0.5);
  const punchCount = fold === 'both' ? (round >= 7 ? 2 : 1) : 2;
  const punches = pool.slice(0, punchCount);
  const unfolded = unfoldHoles(fold, punches);

  const options: Hole[][] = [unfolded];
  const seen = new Set<string>([holesKey(unfolded)]);

  // Build plausible symmetric & asymmetric distractors
  const candidates: Hole[][] = [
    unfoldHoles(fold === 'vertical' ? 'horizontal' : 'vertical', punches),
    unfoldHoles('both', [punches[0]]),
    unfolded.map(([x, y]): Hole => [y, x]),
    unfolded.map(([x, y]): Hole => [(x + 1) % 4, y]),
    unfolded.map(([x, y]): Hole => [x, (y + 1) % 4]),
    unfolded.map(([x, y]): Hole => [3 - y, x]),
  ];

  for (const cand of candidates) {
    if (options.length >= 4) break;
    const dedup = Array.from(new Map(cand.map((h) => [`${h[0]},${h[1]}`, h])).values());
    const key = holesKey(dedup);
    if (!seen.has(key)) {
      seen.add(key);
      options.push(dedup);
    }
  }

  let guard = 0;
  while (options.length < 4 && guard < 40) {
    guard += 1;
    const randHoles: Hole[] = [];
    for (let i = 0; i < unfolded.length; i += 1) {
      randHoles.push([Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]);
    }
    const dedup = Array.from(new Map(randHoles.map((h) => [`${h[0]},${h[1]}`, h])).values());
    const key = holesKey(dedup);
    if (!seen.has(key)) {
      seen.add(key);
      options.push(dedup);
    }
  }

  const shuffled = options
    .map((holes, idx) => ({ holes, isAnswer: idx === 0 }))
    .sort(() => Math.random() - 0.5);

  return {
    fold,
    punches,
    unfolded,
    options: shuffled.map((o) => o.holes),
    answerIdx: shuffled.findIndex((o) => o.isAnswer),
  };
}

function SheetSvg({
  holes,
  size = 76,
  fold,
}: {
  holes: Hole[];
  size?: number;
  fold?: FoldKind;
}) {
  const holeSet = new Set(holes.map(([x, y]) => `${x},${y}`));
  const cell = 18;
  return (
    <svg viewBox="0 0 88 88" width={size} height={size} aria-hidden="true">
      {/* Unfolded paper sheet */}
      <rect
        x="8"
        y="8"
        width="72"
        height="72"
        rx="7"
        fill="var(--bg-card)"
        stroke="var(--border-strong)"
        strokeWidth="1.8"
      />
      {/* If showing folded state, shade the folded-away area */}
      {fold === 'vertical' && (
        <rect x="8" y="8" width="36" height="72" rx="4" fill="var(--bg-subtle)" opacity="0.88" />
      )}
      {fold === 'horizontal' && (
        <rect x="8" y="44" width="72" height="36" rx="4" fill="var(--bg-subtle)" opacity="0.88" />
      )}
      {fold === 'both' && (
        <>
          <rect x="8" y="8" width="36" height="72" rx="4" fill="var(--bg-subtle)" opacity="0.88" />
          <rect x="44" y="44" width="36" height="36" rx="4" fill="var(--bg-subtle)" opacity="0.88" />
        </>
      )}

      {/* Crease lines */}
      {(fold === 'vertical' || fold === 'both' || !fold) && (
        <line
          x1="44"
          y1="8"
          x2="44"
          y2="80"
          stroke="#0F766E"
          strokeWidth={fold ? 2.2 : 1}
          strokeDasharray="4 3"
          opacity={fold ? 0.9 : 0.3}
        />
      )}
      {(fold === 'horizontal' || fold === 'both' || !fold) && (
        <line
          x1="8"
          y1="44"
          x2="80"
          y2="44"
          stroke="#0F766E"
          strokeWidth={fold ? 2.2 : 1}
          strokeDasharray="4 3"
          opacity={fold ? 0.9 : 0.3}
        />
      )}

      {/* Holes */}
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => {
          if (!holeSet.has(`${c},${r}`)) return null;
          return (
            <circle
              key={`${c}-${r}`}
              cx={17 + c * cell}
              cy={17 + r * cell}
              r="5.2"
              fill="#0F766E"
            />
          );
        }),
      )}
    </svg>
  );
}

export function PaperPunchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [puzzle, setPuzzle] = useState<PaperPuzzle>(() => generatePaperPuzzle(1));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Fold ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (optIdx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = optIdx === puzzle.answerIdx;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 110 + Math.max(0, Math.round((8 - elapsed) * 10)) + nextStreak * 10;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / totalRounds) * 100);
        const normalized = clampScore(
          (nextScore / 1450) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Folds Solved',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generatePaperPuzzle(nextR));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 380);
  };

  const foldLabel =
    puzzle.fold === 'vertical'
      ? 'Folded in half VERTICALLY → Punched'
      : puzzle.fold === 'horizontal'
        ? 'Folded in half HORIZONTALLY → Punched'
        : 'Folded TWICE into Quarters → Punched';

  return (
    <div className="game-stage">
      <div className="game-banner">{foldLabel} — pick the unfolded sheet!</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="paper-fold-stage card-deal-in">
          <SheetSvg holes={puzzle.punches} size={124} fold={puzzle.fold} />
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.options.map((holes, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handlePick(idx)}
            aria-label={`Unfolded pattern option ${idx + 1}`}
          >
            <SheetSvg holes={holes} size={74} />
          </button>
        ))}
      </div>
    </div>
  );
}
