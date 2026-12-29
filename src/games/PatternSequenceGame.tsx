import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface SequencePuzzle {
  terms: number[];
  answer: number;
  choices: number[];
  hintLabel: string;
}

function buildOptions(answer: number): number[] {
  const set = new Set<number>([answer]);
  const deltas = [-8, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8, 10, -10];
  while (set.size < 4) {
    const d = deltas[Math.floor(Math.random() * deltas.length)];
    const candidate = answer + d;
    if (candidate >= 0 && candidate !== answer) {
      set.add(candidate);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

function generatePuzzle(index: number, difficulty: ActiveGameProps['difficulty']): SequencePuzzle {
  const boost = difficulty === 'intense' ? 2 : difficulty === 'casual' ? -1 : 0;
  const level = Math.max(0, index + boost);

  if (level <= 2) {
    const start = Math.floor(Math.random() * 12) + 2;
    const step = Math.floor(Math.random() * 8) + 2;
    const terms = [0, 1, 2, 3].map((i) => start + i * step);
    const answer = start + 4 * step;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Constant step' };
  }

  if (level <= 4) {
    const start = Math.floor(Math.random() * 8) + 2;
    const d0 = Math.floor(Math.random() * 4) + 2;
    const inc = Math.floor(Math.random() * 3) + 1;
    const terms = [start];
    let diff = d0;
    for (let i = 0; i < 4; i += 1) {
      terms.push(terms[terms.length - 1] + diff);
      diff += inc;
    }
    const answer = terms.pop()!;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Growing step' };
  }

  if (level <= 6) {
    const start = Math.floor(Math.random() * 14) + 6;
    const a = Math.floor(Math.random() * 7) + 3;
    const b = Math.floor(Math.random() * 4) + 1;
    const terms = [start, start + a, start + a - b, start + 2 * a - b];
    const answer = start + 2 * a - 2 * b;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Alternating rule' };
  }

  if (level <= 8) {
    const start = Math.floor(Math.random() * 4) + 2;
    const add = Math.floor(Math.random() * 3) + 1;
    const terms = [start];
    for (let i = 0; i < 4; i += 1) {
      terms.push(terms[terms.length - 1] * 2 + add);
    }
    const answer = terms.pop()!;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Doubling & shift' };
  }

  const a = Math.floor(Math.random() * 5) + 2;
  const b = Math.floor(Math.random() * 6) + 3;
  const c = a + b;
  const d = b + c;
  const answer = c + d;
  return { terms: [a, b, c, d], answer, choices: buildOptions(answer), hintLabel: 'Sum of previous two' };
}

export function PatternSequenceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [revealedVal, setRevealedVal] = useState<number | null>(null);
  const [puzzle, setPuzzle] = useState<SequencePuzzle>(() => generatePuzzle(0, difficulty));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Puzzle ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleChoice = (val: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
    const isRight = val === puzzle.answer;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      const speedBonus = Math.max(0, Math.round((8 - elapsedSec) * 10));
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 85 + speedBonus + nextStreak * 8;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setRevealedVal(puzzle.answer);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setRevealedVal(puzzle.answer);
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
          (nextScore / 1550) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Cracked',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generatePuzzle(round, difficulty));
        setRevealedVal(null);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 380);
  };

  const maxTerm = Math.max(1, ...puzzle.terms, puzzle.answer);
  const nodeXs = [44, 118, 192, 266, 340];

  return (
    <div className="game-stage">
      <div className="game-banner">Deduce the visual pattern and unlock the final node</div>

      {/* Animated SVG Node Track & Proportional Curve */}
      <div className={`prompt-card sequence-svg-card prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox="0 0 384 152"
          className="sequence-track-svg card-deal-in"
          role="img"
          aria-label={`Number sequence: ${puzzle.terms.join(', ')}, question mark`}
        >
          {/* Baseline */}
          <line x1="20" y1="138" x2="364" y2="138" stroke="var(--border-subtle)" strokeWidth="1.5" />

          {/* Curved jump arcs linking consecutive nodes */}
          {[0, 1, 2, 3].map((i) => {
            const x1 = nodeXs[i];
            const x2 = nodeXs[i + 1];
            const midX = (x1 + x2) / 2;
            const isFinalArc = i === 3;
            return (
              <g key={`arc-${i}`}>
                <path
                  d={`M ${x1} 52 Q ${midX} ${isFinalArc ? 10 : 18} ${x2} 52`}
                  fill="none"
                  stroke={isFinalArc ? 'var(--cat-logic-text)' : 'var(--border-strong)'}
                  strokeWidth={isFinalArc ? 2.4 : 1.8}
                  strokeDasharray={isFinalArc ? 'none' : '4 3'}
                />
                {/* Little directional chevron at arc apex */}
                <path
                  d={`M ${midX - 3} ${isFinalArc ? 27 : 31} L ${midX + 3} ${isFinalArc ? 31 : 35} L ${midX - 3} ${isFinalArc ? 35 : 39}`}
                  fill="none"
                  stroke={isFinalArc ? 'var(--cat-logic-text)' : 'var(--text-muted)'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Term nodes & proportional height bars */}
          {puzzle.terms.map((num, idx) => {
            const cx = nodeXs[idx];
            const barH = Math.max(10, Math.round((num / maxTerm) * 44));
            return (
              <g key={`term-${idx}`}>
                <rect
                  x={cx - 10}
                  y={138 - barH}
                  width="20"
                  height={barH}
                  rx="4"
                  fill="#0369A1"
                  fillOpacity="0.18"
                />
                <circle
                  cx={cx}
                  cy="68"
                  r="23"
                  fill="var(--bg-elevated)"
                  stroke="#0369A1"
                  strokeWidth="2.4"
                />
                <text
                  x={cx}
                  y="74"
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="17"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  {num}
                </text>
              </g>
            );
          })}

          {/* Mystery Vault Node */}
          <g className={revealedVal === null ? 'art-pulse-core' : ''} style={{ transformOrigin: '340px 68px' }}>
            <rect
              x={340 - 10}
              y={138 - (revealedVal !== null ? Math.max(10, Math.round((revealedVal / maxTerm) * 44)) : 32)}
              width="20"
              height={revealedVal !== null ? Math.max(10, Math.round((revealedVal / maxTerm) * 44)) : 32}
              rx="4"
              fill={feedback === 'good' ? '#15803D' : feedback === 'bad' ? '#DC2626' : '#0369A1'}
              fillOpacity={revealedVal !== null ? 0.3 : 0.1}
              stroke={revealedVal === null ? '#0369A1' : 'none'}
              strokeDasharray="3 3"
            />
            <circle
              cx="340"
              cy="68"
              r="25"
              fill={feedback === 'good' ? '#15803D' : feedback === 'bad' ? '#DC2626' : '#0369A1'}
            />
            <text
              x="340"
              y="75"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="19"
              fontWeight="900"
              fontFamily="ui-monospace, monospace"
            >
              {revealedVal !== null ? revealedVal : '?'}
            </text>
          </g>
        </svg>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleChoice(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}
