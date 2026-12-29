import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface BalancePair {
  leftText: string;
  rightText: string;
  leftVal: number;
  rightVal: number;
  relation: 'left' | 'equal' | 'right';
}

function makeExpr(tier: number): { text: string; val: number } {
  const mode = Math.random();
  if (mode < 0.42) {
    const a = Math.floor(Math.random() * (10 + tier * 5)) + 4;
    const b = Math.floor(Math.random() * (8 + tier * 4)) + 3;
    return { text: `${a} + ${b}`, val: a + b };
  }
  if (mode < 0.74) {
    const a = Math.floor(Math.random() * (14 + tier * 6)) + 12;
    const b = Math.floor(Math.random() * (a - 3)) + 2;
    return { text: `${a} − ${b}`, val: a - b };
  }
  const a = Math.floor(Math.random() * Math.min(11, 3 + tier)) + 2;
  const b = Math.floor(Math.random() * Math.min(9, 3 + tier)) + 2;
  return { text: `${a} × ${b}`, val: a * b };
}

function generatePair(tier: number): BalancePair {
  const left = makeExpr(tier);
  if (Math.random() < 0.22 && left.val > 6) {
    const split = Math.floor(Math.random() * (left.val - 3)) + 2;
    const rightText = `${split} + ${left.val - split}`;
    return {
      leftText: left.text,
      rightText,
      leftVal: left.val,
      rightVal: left.val,
      relation: 'equal',
    };
  }

  let right = makeExpr(tier);
  let guard = 0;
  while (Math.abs(left.val - right.val) > 16 && guard < 12) {
    right = makeExpr(tier);
    guard += 1;
  }

  const relation: BalancePair['relation'] =
    left.val > right.val ? 'left' : left.val < right.val ? 'right' : 'equal';
  return {
    leftText: left.text,
    rightText: right.text,
    leftVal: left.val,
    rightVal: right.val,
    relation,
  };
}

export function NumberBalanceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [tiltState, setTiltState] = useState<'neutral' | 'left' | 'equal' | 'right'>('neutral');
  const [pair, setPair] = useState<BalancePair>(() => generatePair(baseTier));
  const [pairNonce, setPairNonce] = useState(0);
  const nextTimerRef = useRef<number | null>(null);

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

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
              (stats.score / 2200) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Judged',
              summaryStatValue: `${stats.correct} pairs`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handlePick = (choice: BalancePair['relation']) => {
    if (finishedRef.current) return;
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }

    setAttempts((a) => a + 1);
    // Physically tilt the scale toward the true heavier side!
    setTiltState(pair.relation);

    let nextCorrectVal = correct;
    if (choice === pair.relation) {
      const nextStreak = streak + 1;
      nextCorrectVal = correct + 1;
      setCorrect(nextCorrectVal);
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

    nextTimerRef.current = window.setTimeout(() => {
      setFeedback('idle');
      setTiltState('neutral');
      setPairNonce((n) => n + 1);
      setPair(generatePair(baseTier + Math.floor(nextCorrectVal / 6)));
    }, 290);
  };

  const beamAngle = tiltState === 'left' ? -11 : tiltState === 'right' ? 11 : 0;
  const counterAngle = -beamAngle;

  return (
    <div className="game-stage">
      <div className="game-banner">Tip the scale — which side holds the heavier value?</div>

      {/* Animated Physical SVG Balance Scale */}
      <div className={`balance-svg-arena prompt-card-${feedback}`}>
        <svg
          viewBox="0 0 380 186"
          className="balance-scale-svg"
          role="img"
          aria-label={`Balance scale comparing left ${pair.leftText} against right ${pair.rightText}`}
        >
          {/* Base pedestal */}
          <path d="M144 176 H236 L216 158 H164 Z" fill="var(--border-strong)" />
          <rect x="184" y="48" width="12" height="114" rx="5" fill="var(--text-muted)" />
          <circle cx="190" cy="48" r="10" fill="#D97706" />

          {/* Animated rotating crossbar & pans */}
          <g
            className={`scale-beam-group ${tiltState === 'neutral' ? 'scale-beam-idle' : ''}`}
            style={{
              transformOrigin: '190px 48px',
              transform: `rotate(${beamAngle}deg)`,
            }}
          >
            {/* Crossbar */}
            <line
              x1="68"
              y1="48"
              x2="312"
              y2="48"
              stroke="var(--text-primary)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="190" cy="48" r="5" fill="var(--bg-card)" />

            {/* Left Hanging Pan */}
            <g
              className="scale-pan-group"
              style={{
                transformOrigin: '78px 48px',
                transform: `rotate(${counterAngle}deg)`,
              }}
            >
              <line x1="78" y1="50" x2="40" y2="114" stroke="var(--text-muted)" strokeWidth="2" />
              <line x1="78" y1="50" x2="116" y2="114" stroke="var(--text-muted)" strokeWidth="2" />
              <rect
                key={`l-${pairNonce}`}
                x="24"
                y="74"
                width="108"
                height="42"
                rx="10"
                fill="var(--bg-card)"
                stroke={tiltState === 'left' ? '#D97706' : 'var(--border-strong)'}
                strokeWidth="2.4"
              />
              <text
                x="78"
                y="101"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="18"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {pair.leftText}
              </text>
              <path d="M22 116 H134 Q128 132 78 132 Q28 132 22 116 Z" fill="#D97706" />
              {tiltState !== 'neutral' && (
                <text
                  x="78"
                  y="148"
                  textAnchor="middle"
                  fill="var(--cat-math-text)"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  = {pair.leftVal}
                </text>
              )}
            </g>

            {/* Right Hanging Pan */}
            <g
              className="scale-pan-group"
              style={{
                transformOrigin: '302px 48px',
                transform: `rotate(${counterAngle}deg)`,
              }}
            >
              <line x1="302" y1="50" x2="264" y2="114" stroke="var(--text-muted)" strokeWidth="2" />
              <line x1="302" y1="50" x2="340" y2="114" stroke="var(--text-muted)" strokeWidth="2" />
              <rect
                key={`r-${pairNonce}`}
                x="248"
                y="74"
                width="108"
                height="42"
                rx="10"
                fill="var(--bg-card)"
                stroke={tiltState === 'right' ? '#D97706' : 'var(--border-strong)'}
                strokeWidth="2.4"
              />
              <text
                x="302"
                y="101"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="18"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {pair.rightText}
              </text>
              <path d="M246 116 H358 Q352 132 302 132 Q252 132 246 116 Z" fill="#D97706" />
              {tiltState !== 'neutral' && (
                <text
                  x="302"
                  y="148"
                  textAnchor="middle"
                  fill="var(--cat-math-text)"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  = {pair.rightVal}
                </text>
              )}
            </g>
          </g>
        </svg>
      </div>

      <div className="choice-grid-3">
        <button type="button" className="choice-btn" onClick={() => handlePick('left')}>
          <svg viewBox="0 0 32 22" width="28" height="20" aria-hidden="true">
            <line x1="4" y1="15" x2="28" y2="7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="8" cy="17" r="3" fill="#D97706" />
            <polygon points="16,12 20,20 12,20" fill="currentColor" opacity="0.45" />
          </svg>
          <span className="choice-sub">Left Bigger</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handlePick('equal')}>
          <svg viewBox="0 0 32 22" width="28" height="20" aria-hidden="true">
            <line x1="4" y1="11" x2="28" y2="11" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="8" cy="11" r="2.6" fill="#15803D" />
            <circle cx="24" cy="11" r="2.6" fill="#15803D" />
            <polygon points="16,12 20,20 12,20" fill="currentColor" opacity="0.45" />
          </svg>
          <span className="choice-sub">Equal</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handlePick('right')}>
          <svg viewBox="0 0 32 22" width="28" height="20" aria-hidden="true">
            <line x1="4" y1="7" x2="28" y2="15" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="24" cy="17" r="3" fill="#D97706" />
            <polygon points="16,12 20,20 12,20" fill="currentColor" opacity="0.45" />
          </svg>
          <span className="choice-sub">Right Bigger</span>
        </button>
      </div>
    </div>
  );
}
