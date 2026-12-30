import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const RUNNERS = [
  { id: 'fox', label: 'Fox', icon: '🦊' },
  { id: 'owl', label: 'Owl', icon: '🦉' },
  { id: 'bear', label: 'Bear', icon: '🐻' },
  { id: 'hawk', label: 'Hawk', icon: '🦅' },
];

interface RankPuzzle {
  order: (typeof RUNNERS)[number][]; // index 0 = 1st, index 3 = 4th
  clues: string[];
}

function generateRankPuzzle(): RankPuzzle {
  const order = [...RUNNERS].sort(() => Math.random() - 0.5);
  const [r1, r2, r3, r4] = order;

  // Deterministic uniquely-solvable 3-clue set!
  const clueVariants: string[][] = [
    [
      `${r2.label} finished directly behind ${r1.label}.`,
      `${r4.label} finished in last place (4th).`,
      `${r3.label} finished ahead of ${r4.label} and behind ${r2.label}.`,
    ],
    [
      `${r1.label} finished in 1st place.`,
      `${r3.label} finished directly ahead of ${r4.label}.`,
      `${r2.label} finished ahead of ${r3.label}.`,
    ],
    [
      `${r3.label} finished directly behind ${r2.label}.`,
      `${r1.label} finished ahead of ${r2.label}.`,
      `${r4.label} did not finish in the top 3.`,
    ],
  ];

  const clues = clueVariants[Math.floor(Math.random() * clueVariants.length)].sort(
    () => Math.random() - 0.5,
  );
  return { order, clues };
}

export function OrderCluesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 5;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [puzzle, setPuzzle] = useState<RankPuzzle>(() => generateRankPuzzle());
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null]);
  const [activeRunner, setActiveRunner] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [submits, setSubmits] = useState(0);
  const [cleanWins, setCleanWins] = useState(0);
  const [missedRound, setMissedRound] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Podium ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleAssignSlot = (slotIdx: number) => {
    if (finishedRef.current || feedback === 'good') return;
    if (activeRunner) {
      sound.tap();
      const next = slots.map((id) => (id === activeRunner ? null : id));
      next[slotIdx] = activeRunner;
      setSlots(next);
      setActiveRunner(null);
    } else if (slots[slotIdx]) {
      sound.tap();
      const next = [...slots];
      next[slotIdx] = null;
      setSlots(next);
    }
  };

  const handleSubmit = () => {
    if (finishedRef.current || slots.some((s) => s === null)) return;
    const nextSubmits = submits + 1;
    setSubmits(nextSubmits);

    const isExact = slots.every((id, idx) => id === puzzle.order[idx].id);
    if (isExact) {
      const nextStreak = missedRound ? 1 : streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextClean = missedRound ? cleanWins : cleanWins + 1;
      const nextScore = score + (missedRound ? 140 : 210) + nextStreak * 15;

      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCleanWins(nextClean);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak + 1);

      window.setTimeout(() => {
        if (round >= totalRounds) {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const accuracy = Math.min(100, Math.round((totalRounds / nextSubmits) * 100));
          const normalized = clampScore(
            (nextScore / 1150) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy,
            durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: nextBest,
            roundsCompleted: totalRounds,
            summaryStatLabel: 'First-Try Podiums',
            summaryStatValue: `${nextClean}/${totalRounds}`,
          });
        } else {
          setRound((r) => r + 1);
          setPuzzle(generateRankPuzzle());
          setSlots([null, null, null, null]);
          setActiveRunner(null);
          setMissedRound(false);
          setFeedback('idle');
        }
      }, 450);
    } else {
      setMissedRound(true);
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
      window.setTimeout(() => setFeedback('idle'), 320);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap a runner, then tap a podium slot (1st–4th) to match all 3 clues
      </div>

      <div className={`prompt-card prompt-card-${feedback}`} style={{ textAlign: 'left', gap: 6 }}>
        {puzzle.clues.map((c, i) => (
          <p key={i} style={{ fontSize: '0.88rem', lineHeight: 1.4 }}>
            • {c}
          </p>
        ))}
      </div>

      {/* Runner bank */}
      <div className="choice-grid-4">
        {RUNNERS.map((r) => {
          const placed = slots.includes(r.id);
          const isActive = activeRunner === r.id;
          return (
            <button
              key={r.id}
              type="button"
              className={`choice-btn ${isActive ? 'party-count-active' : ''}`}
              style={{ opacity: placed ? 0.45 : 1, padding: '10px 6px' }}
              onClick={() => {
                sound.tap();
                setActiveRunner(isActive ? null : r.id);
              }}
            >
              <span>{r.icon}</span>
              <span className="choice-sub">{r.label}</span>
            </button>
          );
        })}
      </div>

      {/* Podium slots */}
      <div className="choice-grid-4">
        {['1st', '2nd', '3rd', '4th'].map((rank, idx) => {
          const assigned = RUNNERS.find((r) => r.id === slots[idx]);
          return (
            <button
              key={rank}
              type="button"
              className="choice-btn"
              style={{ padding: '10px 6px' }}
              onClick={() => handleAssignSlot(idx)}
            >
              <span className="mono-num" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {rank}
              </span>
              <strong>{assigned ? `${assigned.icon} ${assigned.label}` : '—'}</strong>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-primary btn-block"
        disabled={slots.some((s) => s === null)}
        onClick={handleSubmit}
      >
        Verify Ranking
      </button>
    </div>
  );
}
