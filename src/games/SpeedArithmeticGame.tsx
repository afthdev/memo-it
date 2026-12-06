import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface MathQuestion {
  prompt: string;
  answer: number;
  choices: number[];
}

function makeChoices(answer: number): number[] {
  const set = new Set<number>([answer]);
  const offsets = [-12, -10, -7, -5, -3, -2, -1, 1, 2, 3, 5, 7, 10, 12];
  while (set.size < 4) {
    const delta = offsets[Math.floor(Math.random() * offsets.length)];
    const candidate = answer + delta;
    if (candidate !== answer && candidate >= -20) {
      set.add(candidate);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

function generateQuestion(level: number, difficulty: ActiveGameProps['difficulty']): MathQuestion {
  const boost = difficulty === 'intense' ? 2 : difficulty === 'casual' ? -1 : 0;
  const tier = Math.max(1, level + boost);
  const opRoll = Math.random();

  if (tier <= 2 || opRoll < 0.34) {
    const maxVal = Math.min(85, 14 + tier * 7);
    const a = Math.floor(Math.random() * maxVal) + 4;
    const b = Math.floor(Math.random() * maxVal) + 3;
    const answer = a + b;
    return { prompt: `${a} + ${b}`, answer, choices: makeChoices(answer) };
  }

  if (opRoll < 0.64) {
    const maxVal = Math.min(95, 18 + tier * 8);
    const a = Math.floor(Math.random() * maxVal) + 12;
    const b = Math.floor(Math.random() * (a - 2)) + 2;
    const answer = a - b;
    return { prompt: `${a} − ${b}`, answer, choices: makeChoices(answer) };
  }

  if (opRoll < 0.86) {
    const a = Math.floor(Math.random() * Math.min(14, 5 + tier)) + 3;
    const b = Math.floor(Math.random() * Math.min(12, 4 + tier)) + 2;
    const answer = a * b;
    return { prompt: `${a} × ${b}`, answer, choices: makeChoices(answer) };
  }

  const divisor = Math.floor(Math.random() * Math.min(11, 3 + tier)) + 2;
  const quotient = Math.floor(Math.random() * Math.min(14, 4 + tier)) + 2;
  const dividend = divisor * quotient;
  return { prompt: `${dividend} ÷ ${divisor}`, answer: quotient, choices: makeChoices(quotient) };
}

export function SpeedArithmeticGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion(1, difficulty));

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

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
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2100) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Solved',
              summaryStatValue: `${stats.correct} eq`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleAnswer = (choice: number) => {
    if (finishedRef.current) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (choice === question.answer) {
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = correct + 1;
      const gained = 60 + Math.min(nextStreak, 12) * 10;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore((s) => s + gained);
      setFeedback('good');
      sound.correct(nextStreak);
      const level = 1 + Math.floor(nextCorrect / 4);
      setQuestion(generateQuestion(level, difficulty));
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
      setQuestion(generateQuestion(Math.max(1, Math.floor(correct / 5)), difficulty));
    }

    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Solve quickly — streaks boost difficulty & points</div>
      <div className={`prompt-card prompt-card-${feedback}`}>
        <span className="prompt-expression">{question.prompt} = ?</span>
      </div>
      <div className="choice-grid-2x2">
        {question.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="choice-btn choice-btn-lg"
            onClick={() => handleAnswer(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}
