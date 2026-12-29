import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface ColorOption {
  id: string;
  label: string;
  hex: string;
  softHex: string;
}

const COLORS: ColorOption[] = [
  { id: 'red', label: 'RED', hex: '#DC2626', softHex: 'rgba(220, 38, 38, 0.14)' },
  { id: 'blue', label: 'BLUE', hex: '#2563EB', softHex: 'rgba(37, 99, 235, 0.14)' },
  { id: 'green', label: 'GREEN', hex: '#15803D', softHex: 'rgba(21, 128, 61, 0.14)' },
  { id: 'amber', label: 'GOLD', hex: '#D97706', softHex: 'rgba(217, 119, 6, 0.14)' },
  { id: 'purple', label: 'PURPLE', hex: '#7E22CE', softHex: 'rgba(126, 34, 206, 0.14)' },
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
  let ink = pool[Math.floor(Math.random() * pool.length)];
  if (Math.random() < 0.82) {
    const others = pool.filter((c) => c.id !== word.id);
    ink = others[Math.floor(Math.random() * others.length)];
  }
  const allowWordFlip = difficulty !== 'casual' && roundIdx >= 5;
  const rule: RuleMode = allowWordFlip && Math.floor(roundIdx / 5) % 2 === 1 ? 'word' : 'ink';

  const expected = rule === 'ink' ? ink : word;
  const options = pool.slice(0, 4).includes(expected)
    ? pool.slice(0, 4)
    : [expected, ...pool.filter((c) => c.id !== expected.id).slice(0, 3)].sort(
        () => Math.random() - 0.5,
      );

  return { word, ink, rule, options };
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
  const [trialNonce, setTrialNonce] = useState(0);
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
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setTrialNonce((n) => n + 1);
    setTrial(makeTrial(nextAttempts, difficulty));
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      {/* Visual SVG Rule Mode Medallion */}
      <div
        key={trial.rule}
        className={`rule-pill rule-pill-visual ${trial.rule === 'word' ? 'rule-pill-alt' : ''}`}
      >
        {trial.rule === 'ink' ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 3.5C12 3.5 6 10.2 6 14.5A6 6 0 0 0 18 14.5C18 10.2 12 3.5 12 3.5Z"
              fill="currentColor"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M5 6H19M12 6V19M9 19H15"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        )}
        <span>
          {trial.rule === 'ink' ? 'MATCH THE INK COLOR' : 'RULE FLIP: MATCH THE WORD'}
        </span>
      </div>

      {/* Illustrated Ink Prism Card */}
      <div className={`prompt-card stroop-card prompt-card-${feedback}`}>
        <svg viewBox="0 0 260 124" className="stroop-ink-bg" aria-hidden="true">
          <circle cx="130" cy="62" r="52" fill={trial.ink.softHex} />
          <circle
            cx="130"
            cy="62"
            r="42"
            fill="none"
            stroke={trial.ink.hex}
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          <circle cx="62" cy="36" r="8" fill={trial.ink.softHex} />
          <circle cx="204" cy="86" r="11" fill={trial.ink.softHex} />
        </svg>

        <span
          key={trialNonce}
          className="stroop-word card-deal-in"
          style={{ color: trial.ink.hex }}
        >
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
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                d="M12 3C12 3 6.5 9.2 6.5 13.8A5.5 5.5 0 0 0 17.5 13.8C17.5 9.2 12 3 12 3Z"
                fill={opt.hex}
              />
              <circle cx="10.2" cy="13.5" r="1.4" fill="#FFFFFF" opacity="0.65" />
            </svg>
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
