import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface WeightPuzzle {
  eq1Left: string;
  eq1Right: string;
  eq2Left: string;
  eq2Right: string;
  askLabel: string;
  answer: number;
  choices: number[];
}

function generateWeightPuzzle(): WeightPuzzle {
  const circle = 2 + Math.floor(Math.random() * 7);
  const square = 3 + Math.floor(Math.random() * 8);
  const kind = Math.floor(Math.random() * 3);

  let eq1Left = '';
  let eq1Right = '';
  let eq2Left = '';
  let eq2Right = '';
  let askLabel = '';
  let answer = 0;

  if (kind === 0) {
    // ● + ● = 2*circle, ● + ■ = circle + square -> ask ■
    eq1Left = '● + ●';
    eq1Right = String(circle * 2);
    eq2Left = '● + ■';
    eq2Right = String(circle + square);
    askLabel = '■';
    answer = square;
  } else if (kind === 1) {
    // ▲ = ● + ●, ▲ + ● = 3*circle -> ask ▲
    const tri = circle * 2;
    eq1Left = '▲';
    eq1Right = '● + ●';
    eq2Left = '▲ + ●';
    eq2Right = String(tri + circle);
    askLabel = '▲';
    answer = tri;
  } else {
    // ■ + ■ + ■ = 3*square, ■ + ◆ = square + circle -> ask ◆ + ◆
    eq1Left = '■ + ■ + ■';
    eq1Right = String(square * 3);
    eq2Left = '■ + ◆';
    eq2Right = String(square + circle);
    askLabel = '◆ + ◆';
    answer = circle * 2;
  }

  const opts = new Set<number>([answer]);
  for (const d of [-3, -2, -1, 1, 2, 3, 4]) {
    if (opts.size < 4 && answer + d > 0) opts.add(answer + d);
  }
  return {
    eq1Left,
    eq1Right,
    eq2Left,
    eq2Right,
    askLabel,
    answer,
    choices: Array.from(opts).sort((a, b) => a - b),
  };
}

export function ScaleDeduceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [puzzle, setPuzzle] = useState<WeightPuzzle>(() => generateWeightPuzzle());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Scale ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (val: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (val === puzzle.answer) {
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
          summaryStatLabel: 'Weights Solved',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generateWeightPuzzle());
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Both scales are balanced — deduce the weight of <strong>{puzzle.askLabel}</strong>
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="scale-deduce-stack card-deal-in">
          <div className="scale-eq-row mono-num">
            <span>{puzzle.eq1Left}</span>
            <span className="scale-eq-bar">=</span>
            <span>{puzzle.eq1Right}</span>
          </div>
          <div className="scale-eq-row mono-num">
            <span>{puzzle.eq2Left}</span>
            <span className="scale-eq-bar">=</span>
            <span>{puzzle.eq2Right}</span>
          </div>
          <div className="scale-eq-ask mono-num">
            {puzzle.askLabel} = ?
          </div>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((val) => (
          <button
            key={val}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(val)}
          >
            {val}
          </button>
        ))}
      </div>
    </div>
  );
}
