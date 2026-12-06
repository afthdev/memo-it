import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface ColorOption {
  id: string;
  label: string;
  hex: string;
}

const COLORS: ColorOption[] = [
  { id: 'red', label: 'RED', hex: '#EF4444' },
  { id: 'blue', label: 'BLUE', hex: '#3B82F6' },
  { id: 'green', label: 'GREEN', hex: '#10B981' },
  { id: 'amber', label: 'GOLD', hex: '#F59E0B' },
  { id: 'purple', label: 'PURPLE', hex: '#A855F7' },
];

type RuleMode = 'ink' | 'word';

interface StroopTrial {
  word: ColorOption;
  ink: ColorOption;
  rule: RuleMode;
  options: ColorOption[];
}

function makeTrial(roundIdx: number, difficulty: ActiveGameProps['difficulty']): StroopTrial {
  const pool = difficulty === 'casual' ? COLORS.slice(0, 4) : COLORS;
  const word = pool[Math.floor(Math.random() * pool.length)];
  // 80% incongruent to maximize Stroop interference
  let ink = pool[Math.floor(Math.random() * pool.length)];
  if (Math.random() < 0.82) {
    const others = pool.filter((c) => c.id !== word.id);
    ink = others[Math.floor(Math.random() * others.length)];
  }
  const allowWordFlip = difficulty !== 'casual' && roundIdx >= 5;
  const rule: RuleMode = allowWordFlip && Math.floor(roundIdx / 5) % 2 === 1 ? 'word' : 'ink';

  return {
    word,
    ink,
    rule,
    options: pool.slice(0, 4).includes(rule === 'ink' ? ink : word)
      ? pool.slice(0, 4)
      : [rule === 'ink' ? ink : word, ...pool.filter((c) => c.id !== (rule === 'ink' ? ink.id : word.id)).slice(0, 3)].sort(
          () => Math.random() - 0.5,
        ),
  };
}

export function StroopClashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [trial, setTrial] = useState<StroopTrial>(() => makeTrial(0, difficulty));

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
              (stats.score / 2300) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Matched',
              summaryStatValue: `${stats.correct} cards`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleSelect = (colorId: string) => {
    if (finishedRef.current) return;
    const expectedId = trial.rule === 'ink' ? trial.ink.id : trial.word.id;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (colorId === expectedId) {
      const nextStreak = streak + 1;
      const nextCorrect = correct + 1;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
      setTrial(makeTrial(nextAttempts, difficulty));
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
      setTrial(makeTrial(nextAttempts, difficulty));
    }

    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div className={`rule-pill ${trial.rule === 'word' ? 'rule-pill-alt' : ''}`}>
        {trial.rule === 'ink' ? 'RULE: TAP THE INK COLOR' : 'RULE FLIP: TAP THE WRITTEN WORD'}
      </div>

      <div className={`prompt-card stroop-card prompt-card-${feedback}`}>
        <span className="stroop-word" style={{ color: trial.ink.hex }}>
          {trial.word.label}
        </span>
      </div>

      <div className="choice-grid-2x2">
        {trial.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="choice-btn stroop-choice"
            onClick={() => handleSelect(opt.id)}
          >
            <span className="stroop-swatch" style={{ backgroundColor: opt.hex }} />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
