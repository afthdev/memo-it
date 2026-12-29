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
  id: 'even' | 'gt5' | 'sky' | 'rose' | 'triangle' | 'circle';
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

const COLOR_STYLE: Record<SwitchCard['color'], { main: string; soft: string; name: string }> = {
  sky: { main: '#0369A1', soft: 'rgba(3, 105, 161, 0.14)', name: 'Blue' },
  rose: { main: '#DC2626', soft: 'rgba(220, 38, 38, 0.14)', name: 'Red' },
  emerald: { main: '#15803D', soft: 'rgba(21, 128, 61, 0.14)', name: 'Green' },
};

function RuleBadgeIcon({ ruleId }: { ruleId: SwitchRule['id'] }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      {ruleId === 'even' && (
        <>
          <circle cx="8" cy="12" r="3" fill="currentColor" />
          <circle cx="16" cy="12" r="3" fill="currentColor" />
        </>
      )}
      {ruleId === 'gt5' && (
        <path
          d="M7 7L15 12L7 17M17 7V17"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {ruleId === 'sky' && (
        <path d="M12 3.5C12 3.5 6.5 9.8 6.5 14A5.5 5.5 0 0 0 17.5 14C17.5 9.8 12 3.5 12 3.5Z" fill="#0369A1" />
      )}
      {ruleId === 'rose' && (
        <path d="M12 3.5C12 3.5 6.5 9.8 6.5 14A5.5 5.5 0 0 0 17.5 14C17.5 9.8 12 3.5 12 3.5Z" fill="#DC2626" />
      )}
      {ruleId === 'triangle' && (
        <polygon points="12,4.5 20,18.5 4,18.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {ruleId === 'circle' && (
        <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      )}
    </svg>
  );
}

function CardShapeEmblem({ shape, color }: { shape: SwitchCard['shape']; color: SwitchCard['color'] }) {
  const palette = COLOR_STYLE[color];
  return (
    <svg viewBox="0 0 72 72" width="66" height="66" aria-hidden="true">
      {shape === 'circle' && (
        <>
          <circle cx="36" cy="36" r="24" fill={palette.soft} stroke={palette.main} strokeWidth="3.2" />
          <circle cx="36" cy="36" r="12" fill={palette.main} />
          <circle cx="36" cy="36" r="4.5" fill="#FFFFFF" />
        </>
      )}
      {shape === 'triangle' && (
        <>
          <polygon
            points="36,11 61,56 11,56"
            fill={palette.soft}
            stroke={palette.main}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon points="36,24 49,49 23,49" fill={palette.main} />
        </>
      )}
      {shape === 'square' && (
        <>
          <rect
            x="13"
            y="13"
            width="46"
            height="46"
            rx="10"
            fill={palette.soft}
            stroke={palette.main}
            strokeWidth="3.2"
          />
          <rect x="24" y="24" width="24" height="24" rx="5" fill={palette.main} />
          <rect x="31" y="31" width="10" height="10" rx="2.5" fill="#FFFFFF" />
        </>
      )}
    </svg>
  );
}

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
  const [cardNonce, setCardNonce] = useState(0);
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
  const palette = COLOR_STYLE[card.color];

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
      window.setTimeout(() => setRuleSwitchedFlash(false), 620);
    }

    setCardNonce((n) => n + 1);
    setCard(randomCard());
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div
        key={activeRule.id}
        className={`rule-pill rule-pill-visual ${ruleSwitchedFlash ? 'rule-pill-flash' : ''}`}
      >
        <RuleBadgeIcon ruleId={activeRule.id} />
        <span>{activeRule.label}</span>
      </div>

      {/* Tactile Illustrated Playing Card Deck */}
      <div className={`prompt-card switch-deck-stage prompt-card-${feedback}`}>
        <div className="playing-card-stack">
          <div className="playing-card-back" aria-hidden="true" />
          <div
            key={cardNonce}
            className="playing-card card-deal-in"
            style={{ borderColor: palette.main }}
            aria-label={`${palette.name} ${card.shape} number ${card.number}`}
          >
            <span className="playing-card-pip playing-card-pip-tl mono-num" style={{ color: palette.main }}>
              {card.number}
            </span>
            <CardShapeEmblem shape={card.shape} color={card.color} />
            <span className="playing-card-pip playing-card-pip-br mono-num" style={{ color: palette.main }}>
              {card.number}
            </span>
          </div>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleAnswer(false)}
        >
          NO
          <span className="choice-sub">Does not match rule</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleAnswer(true)}
        >
          YES
          <span className="choice-sub">Matches active rule</span>
        </button>
      </div>
    </div>
  );
}
