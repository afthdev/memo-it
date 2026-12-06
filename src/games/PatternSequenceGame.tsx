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
    // Arithmetic progression
    const start = Math.floor(Math.random() * 12) + 2;
    const step = Math.floor(Math.random() * 8) + 2;
    const terms = [0, 1, 2, 3].map((i) => start + i * step);
    const answer = start + 4 * step;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Constant step' };
  }

  if (level <= 4) {
    // Increasing differences (+d, +(d+k), ...)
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
    // Alternating two-step (+a, -b) or (+a, +b)
    const start = Math.floor(Math.random() * 14) + 6;
    const a = Math.floor(Math.random() * 7) + 3;
    const b = Math.floor(Math.random() * 4) + 1;
    const terms = [start, start + a, start + a - b, start + 2 * a - b];
    const answer = start + 2 * a - 2 * b;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Alternating rule' };
  }

  if (level <= 8) {
    // Geometric or x2 + c
    const start = Math.floor(Math.random() * 4) + 2;
    const add = Math.floor(Math.random() * 3) + 1;
    const terms = [start];
    for (let i = 0; i < 4; i += 1) {
      terms.push(terms[terms.length - 1] * 2 + add);
    }
    const answer = terms.pop()!;
    return { terms, answer, choices: buildOptions(answer), hintLabel: 'Doubling & shift' };
  }

  // Fibonacci-like sum of previous two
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
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 320);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Find the next number in the logical progression</div>

      <div className={`prompt-card sequence-card prompt-card-${feedback}`}>
        <div className="sequence-row">
          {puzzle.terms.map((num, idx) => (
            <span key={idx} className="sequence-chip">
              {num}
            </span>
          ))}
          <span className="sequence-chip sequence-chip-missing">?</span>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="choice-btn choice-btn-lg"
            onClick={() => handleChoice(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}
