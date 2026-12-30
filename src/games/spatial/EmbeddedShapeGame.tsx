import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type Edge = [number, number]; // indices on a 3x3 lattice (0..8)

const COORDS: [number, number][] = [
  [18, 18], [50, 18], [82, 18],
  [18, 50], [50, 50], [82, 50],
  [18, 82], [50, 82], [82, 82],
];

const TARGET_FIGURES: { name: string; edges: Edge[] }[] = [
  { name: 'Right Kite', edges: [[1, 2], [2, 5], [5, 4], [4, 1]] },
  { name: 'Diagonal Triangle', edges: [[0, 2], [2, 6], [6, 0]] },
  { name: 'Z-Bolt', edges: [[0, 1], [1, 4], [4, 5]] },
  { name: 'Steeple', edges: [[3, 1], [1, 5], [5, 7], [7, 3]] },
  { name: 'Bow Tie', edges: [[0, 4], [4, 2], [2, 8], [8, 4]] },
  { name: 'Arrow Peak', edges: [[6, 4], [4, 2], [2, 5], [5, 8]] },
  { name: 'Hourglass Notch', edges: [[0, 1], [1, 7], [7, 8]] },
  { name: 'Crown V', edges: [[0, 3], [3, 4], [4, 1], [1, 5]] },
];

const ALL_LATTICE_EDGES: Edge[] = [
  [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8],
  [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8],
  [0, 4], [4, 8], [2, 4], [4, 6], [1, 3], [1, 5], [3, 7], [5, 7],
  [0, 2], [2, 6], [0, 8], [6, 8],
];

function edgeKey([a, b]: Edge): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

interface EmbeddedRound {
  target: { name: string; edges: Edge[] };
  options: Edge[][];
  answerIdx: number;
}

function generateEmbeddedRound(): EmbeddedRound {
  const target = TARGET_FIGURES[Math.floor(Math.random() * TARGET_FIGURES.length)];
  const targetKeys = new Set(target.edges.map(edgeKey));

  const extraPool = ALL_LATTICE_EDGES.filter((e) => !targetKeys.has(edgeKey(e)));

  // Correct card: ALL target edges + 6 random camouflage lattice chords
  const correctEdges = [
    ...target.edges,
    ...[...extraPool].sort(() => Math.random() - 0.5).slice(0, 6),
  ];

  // 3 distractor cards: missing at least 1 edge of target, plus dense camouflage
  const distractors: Edge[][] = [];
  for (let i = 0; i < 3; i += 1) {
    const omitIdx = i % target.edges.length;
    const partial = target.edges.filter((_, idx) => idx !== omitIdx);
    const cam = [...extraPool].sort(() => Math.random() - 0.5).slice(0, 7);
    distractors.push([...partial, ...cam]);
  }

  const all = [
    { edges: correctEdges, isAnswer: true },
    ...distractors.map((edges) => ({ edges, isAnswer: false })),
  ].sort(() => Math.random() - 0.5);

  return {
    target,
    options: all.map((o) => o.edges),
    answerIdx: all.findIndex((o) => o.isAnswer),
  };
}

function WireframeSvg({
  edges,
  highlightEdges,
  size = 84,
}: {
  edges: Edge[];
  highlightEdges?: Edge[];
  size?: number;
}) {
  const highlightSet = new Set((highlightEdges ?? []).map(edgeKey));
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {edges.map((e, idx) => {
        const [x1, y1] = COORDS[e[0]];
        const [x2, y2] = COORDS[e[1]];
        const isHi = highlightSet.has(edgeKey(e));
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={isHi ? '#0F766E' : 'var(--text-primary)'}
            strokeWidth={isHi ? 4.4 : 2.3}
            strokeOpacity={isHi ? 1 : 0.72}
            strokeLinecap="round"
          />
        );
      })}
      {COORDS.map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="2.2" fill="var(--text-muted)" opacity="0.4" />
      ))}
    </svg>
  );
}

export function EmbeddedShapeGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<EmbeddedRound>(() => generateEmbeddedRound());

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Figure ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = idx === puzzle.answerIdx;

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
          summaryStatLabel: 'Figures Found',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generateEmbeddedRound());
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 520);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Which diagram contains this EXACT unrotated teal figure hidden inside?
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="card-deal-in">
          <WireframeSvg
            edges={puzzle.target.edges}
            highlightEdges={puzzle.target.edges}
            size={104}
          />
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.options.map((edges, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handlePick(idx)}
            aria-label={`Diagram option ${idx + 1}`}
          >
            <WireframeSvg
              edges={edges}
              highlightEdges={feedback !== 'idle' && idx === puzzle.answerIdx ? puzzle.target.edges : undefined}
              size={84}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
