import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type OpKind = 'add' | 'sub' | 'mul' | 'div';

interface MathQuestion {
  left: number;
  right: number;
  op: OpKind;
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
    return { left: a, right: b, op: 'add', prompt: `${a} + ${b}`, answer, choices: makeChoices(answer) };
  }

  if (opRoll < 0.64) {
    const maxVal = Math.min(95, 18 + tier * 8);
    const a = Math.floor(Math.random() * maxVal) + 12;
    const b = Math.floor(Math.random() * (a - 2)) + 2;
    const answer = a - b;
    return { left: a, right: b, op: 'sub', prompt: `${a} − ${b}`, answer, choices: makeChoices(answer) };
  }

  if (opRoll < 0.86) {
    const a = Math.floor(Math.random() * Math.min(14, 5 + tier)) + 3;
    const b = Math.floor(Math.random() * Math.min(12, 4 + tier)) + 2;
    const answer = a * b;
    return { left: a, right: b, op: 'mul', prompt: `${a} × ${b}`, answer, choices: makeChoices(answer) };
  }

  const divisor = Math.floor(Math.random() * Math.min(11, 3 + tier)) + 2;
  const quotient = Math.floor(Math.random() * Math.min(14, 4 + tier)) + 2;
  const dividend = divisor * quotient;
  return {
    left: dividend,
    right: divisor,
    op: 'div',
    prompt: `${dividend} ÷ ${divisor}`,
    answer: quotient,
    choices: makeChoices(quotient),
  };
}

const OP_VISUAL: Record<OpKind, { bg: string; fg: string; label: string }> = {
  add: { bg: 'var(--cat-focus-stage)', fg: 'var(--cat-focus-text)', label: 'plus' },
  sub: { bg: 'var(--cat-speed-stage)', fg: 'var(--cat-speed-text)', label: 'minus' },
  mul: { bg: 'var(--cat-math-stage)', fg: 'var(--cat-math-text)', label: 'times' },
  div: { bg: 'var(--cat-logic-stage)', fg: 'var(--cat-logic-text)', label: 'divided by' },
};

function OperatorMedallion({ op }: { op: OpKind }) {
  const style = OP_VISUAL[op];
  return (
    <span
      className="arith-op-badge"
      style={{ backgroundColor: style.bg, borderColor: style.fg }}
      aria-label={style.label}
    >
      <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
        {op === 'add' && (
          <path d="M16 8V24M8 16H24" stroke={style.fg} strokeWidth="3.2" strokeLinecap="round" />
        )}
        {op === 'sub' && (
          <path d="M8 16H24" stroke={style.fg} strokeWidth="3.2" strokeLinecap="round" />
        )}
        {op === 'mul' && (
          <path d="M10 10L22 22M22 10L10 22" stroke={style.fg} strokeWidth="3.2" strokeLinecap="round" />
        )}
        {op === 'div' && (
          <>
            <path d="M8 16H24" stroke={style.fg} strokeWidth="3" strokeLinecap="round" />
            <circle cx="16" cy="9.5" r="2.2" fill={style.fg} />
            <circle cx="16" cy="22.5" r="2.2" fill={style.fg} />
          </>
        )}
      </svg>
    </span>
  );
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
  const [qNonce, setQNonce] = useState(0);
  const [lastGain, setLastGain] = useState<number | null>(null);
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
      setLastGain(gained);
      setFeedback('good');
      sound.correct(nextStreak);
      const level = 1 + Math.floor(nextCorrect / 4);
      setQNonce((n) => n + 1);
      setQuestion(generateQuestion(level, difficulty));
    } else {
      setStreak(0);
      setLastGain(null);
      setFeedback('bad');
      sound.wrong();
      setQNonce((n) => n + 1);
      setQuestion(generateQuestion(Math.max(1, Math.floor(correct / 5)), difficulty));
    }

    window.setTimeout(() => setFeedback('idle'), 220);
  };

  const chargeSegments = Math.min(5, streak);

  return (
    <div className="game-stage">
      <div className="game-banner">Solve the tactile blocks — streaks charge your multiplier</div>

      <div className={`prompt-card arith-stage prompt-card-${feedback}`}>
        {/* Floating score pop */}
        {lastGain !== null && (
          <span key={`gain-${qNonce}`} className="score-pop mono-num" aria-hidden="true">
            +{lastGain}
          </span>
        )}

        {/* Kinetic visual equation tiles */}
        <div key={qNonce} className="arith-equation-track card-deal-in" aria-label={`${question.prompt} equals question mark`}>
          <span className="arith-num-block mono-num">{question.left}</span>
          <OperatorMedallion op={question.op} />
          <span className="arith-num-block mono-num">{question.right}</span>
          <span className="arith-equals" aria-hidden="true">=</span>
          <span className="arith-vault-slot mono-num" aria-hidden="true">?</span>
        </div>

        {/* Combo charge bar */}
        <div className="arith-charge-row" aria-hidden="true">
          <span className="arith-charge-label mono-num">
            {streak >= 2 ? `COMBO ×${Math.min(12, streak)}` : 'STREAK CHARGE'}
          </span>
          <div className="arith-charge-bars">
            {[0, 1, 2, 3, 4].map((seg) => (
              <span
                key={seg}
                className={`arith-charge-seg ${seg < chargeSegments ? 'arith-charge-seg-on' : ''}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {question.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleAnswer(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}
