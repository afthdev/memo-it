import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const TARGETS = [
  { shape: 'circle', label: 'EMERALD CIRCLES', color: '#15803D' },
  { shape: 'triangle', label: 'AMBER TRIANGLES', color: '#D97706' },
  { shape: 'square', label: 'INDIGO SQUARES', color: '#3F51B5' },
] as const;

interface ScatterDot {
  x: number;
  y: number;
  shape: 'circle' | 'triangle' | 'square';
  color: string;
}

interface GlimpseRound {
  target: (typeof TARGETS)[number];
  items: ScatterDot[];
  count: number;
  choices: number[];
}

function generateGlimpseRound(round: number): GlimpseRound {
  const target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
  const count = 3 + Math.floor(Math.random() * Math.min(6, 3 + Math.floor(round / 2)));
  const distractors = 6 + Math.floor(round * 0.8);

  const items: ScatterDot[] = [];
  const usedSlots = new Set<number>();

  const nextPos = (): [number, number] => {
    for (let i = 0; i < 40; i += 1) {
      const slot = Math.floor(Math.random() * 35); // 7x5 jittered grid
      if (!usedSlots.has(slot)) {
        usedSlots.add(slot);
        const col = slot % 7;
        const row = Math.floor(slot / 7);
        return [
          26 + col * 36 + (Math.random() - 0.5) * 10,
          24 + row * 28 + (Math.random() - 0.5) * 8,
        ];
      }
    }
    return [40 + Math.random() * 200, 30 + Math.random() * 110];
  };

  for (let i = 0; i < count; i += 1) {
    const [x, y] = nextPos();
    items.push({ x, y, shape: target.shape, color: target.color });
  }

  const shapes: ('circle' | 'triangle' | 'square')[] = ['circle', 'triangle', 'square'];
  const colors = ['#15803D', '#D97706', '#3F51B5', '#DC2626'];
  for (let i = 0; i < distractors; i += 1) {
    const [x, y] = nextPos();
    let s = shapes[Math.floor(Math.random() * shapes.length)];
    let c = colors[Math.floor(Math.random() * colors.length)];
    if (s === target.shape && c === target.color) {
      c = colors.find((col) => col !== target.color)!;
    }
    items.push({ x, y, shape: s, color: c });
  }

  const opts = new Set<number>([count]);
  for (const d of [-2, -1, 1, 2, 3]) {
    if (opts.size < 4 && count + d >= 1) opts.add(count + d);
  }
  return { target, items, count, choices: Array.from(opts).sort((a, b) => a - b) };
}

export function CountGlimpseGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const flashMs = difficulty === 'casual' ? 1650 : difficulty === 'intense' ? 950 : 1250;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'flash' | 'answer'>('flash');
  const [puzzle, setPuzzle] = useState<GlimpseRound>(() => generateGlimpseRound(1));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Flash ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  useEffect(() => {
    if (phase !== 'flash') return;
    const id = window.setTimeout(() => setPhase('answer'), flashMs);
    return () => window.clearTimeout(id);
  }, [phase, round, flashMs]);

  const handlePick = (val: number) => {
    if (phase !== 'answer' || feedback !== 'idle' || finishedRef.current) return;
    const isRight = val === puzzle.count;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 105 + nextStreak * 10;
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
          (nextScore / 1500) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Exact Counts',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateGlimpseRound(nextR));
        setPhase('flash');
        setFeedback('idle');
      }
    }, 360);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Count ONLY the{' '}
        <strong style={{ color: puzzle.target.color }}>{puzzle.target.label}</strong>!
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <svg viewBox="0 0 280 160" style={{ width: '100%', maxWidth: '290px', height: 'auto' }} aria-label="Shape flash field">
          <rect x="4" y="4" width="272" height="152" rx="10" fill="var(--bg-page)" stroke="var(--border-subtle)" />
          {phase === 'flash' ? (
            puzzle.items.map((it, idx) => {
              if (it.shape === 'circle') {
                return <circle key={idx} cx={it.x} cy={it.y} r="9" fill={it.color} />;
              }
              if (it.shape === 'square') {
                return <rect key={idx} x={it.x - 8} y={it.y - 8} width="16" height="16" rx="2.5" fill={it.color} />;
              }
              return (
                <polygon
                  key={idx}
                  points={`${it.x},${it.y - 9.5} ${it.x + 9.5},${it.y + 8} ${it.x - 9.5},${it.y + 8}`}
                  fill={it.color}
                />
              );
            })
          ) : (
            <text x="140" y="86" textAnchor="middle" fill="var(--text-muted)" fontSize="14" fontWeight="700">
              How many {puzzle.target.label.toLowerCase()}?
            </text>
          )}
        </svg>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((val) => (
          <button
            key={val}
            type="button"
            className="choice-btn mono-num"
            disabled={phase !== 'answer'}
            onClick={() => handlePick(val)}
          >
            {val}
          </button>
        ))}
      </div>
    </div>
  );
}
