import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface SwitchCard {
  shape: 'circle' | 'triangle' | 'square';
  color: 'sky' | 'rose' | 'emerald';
  number: number;
}

interface SwitchRule {
  id: string;
  label: string;
  test: (card: SwitchCard) => boolean;
}

const RULES: SwitchRule[] = [
  { id: 'even', label: 'NUMBER IS EVEN?', test: (c) => c.number % 2 === 0 },
  { id: 'gt5', label: 'NUMBER > 5?', test: (c) => c.number > 5 },
  { id: 'sky', label: 'COLOR IS BLUE?', test: (c) => c.color === 'sky' },
  { id: 'rose', label: 'COLOR IS RED?', test: (c) => c.color === 'rose' },
  { id: 'triangle', label: 'SHAPE IS TRIANGLE?', test: (c) => c.shape === 'triangle' },
  { id: 'circle', label: 'SHAPE IS CIRCLE?', test: (c) => c.shape === 'circle' },
];

const COLOR_HEX: Record<SwitchCard['color'], string> = {
  sky: '#0EA5E9',
  rose: '#F43F5E',
  emerald: '#10B981',
};

const SHAPE_GLYPH: Record<SwitchCard['shape'], string> = {
  circle: '●',
  triangle: '▲',
  square: '■',
};

function randomCard(): SwitchCard {
  const shapes: SwitchCard['shape'][] = ['circle', 'triangle', 'square'];
  const colors: SwitchCard['color'][] = ['sky', 'rose', 'emerald'];
  return {
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    number: Math.floor(Math.random() * 9) + 1,
  };
}

export function RuleSwitchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const switchEvery = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 5 : 4;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [ruleIdx, setRuleIdx] = useState(0);
  const [card, setCard] = useState<SwitchCard>(() => randomCard());
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [ruleSwitchedFlash, setRuleSwitchedFlash] = useState(false);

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
              summaryStatLabel: 'Sorted',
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

  const activeRule = RULES[ruleIdx % RULES.length];

  const handleAnswer = (answerYes: boolean) => {
    if (finishedRef.current) return;
    const expected = activeRule.test(card);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (answerYes === expected) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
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

    if (nextAttempts % switchEvery === 0) {
      setRuleIdx((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % RULES.length);
      setRuleSwitchedFlash(true);
      window.setTimeout(() => setRuleSwitchedFlash(false), 600);
    }

    setCard(randomCard());
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div className={`rule-pill ${ruleSwitchedFlash ? 'rule-pill-flash' : ''}`}>
        {activeRule.label}
      </div>

      <div className={`prompt-card switch-card prompt-card-${feedback}`}>
        <div
          className="switch-card-badge"
          style={{
            borderColor: COLOR_HEX[card.color],
            color: COLOR_HEX[card.color],
          }}
        >
          <span className="switch-shape">{SHAPE_GLYPH[card.shape]}</span>
          <span className="switch-number">{card.number}</span>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleAnswer(false)}
        >
          NO
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleAnswer(true)}
        >
          YES
        </button>
      </div>
    </div>
  );
}
