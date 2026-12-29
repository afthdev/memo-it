import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface FractionPair {
  ln: number;
  ld: number;
  rn: number;
  rd: number;
  relation: 'left' | 'equal' | 'right';
}

function makeFractionPair(tier: number): FractionPair {
  const maxDen = Math.min(12, 5 + tier * 2);

  if (Math.random() < 0.24) {
    const baseD = Math.floor(Math.random() * 5) + 2;
    const baseN = Math.floor(Math.random() * (baseD - 1)) + 1;
    const mult = Math.floor(Math.random() * 2) + 2;
    const flip = Math.random() < 0.5;
    return flip
      ? { ln: baseN * mult, ld: baseD * mult, rn: baseN, rd: baseD, relation: 'equal' }
      : { ln: baseN, ld: baseD, rn: baseN * mult, rd: baseD * mult, relation: 'equal' };
  }

  for (let guard = 0; guard < 30; guard += 1) {
    const ld = Math.floor(Math.random() * (maxDen - 1)) + 2;
    const rd = Math.floor(Math.random() * (maxDen - 1)) + 2;
    const ln = Math.floor(Math.random() * (ld - 1)) + 1;
    const rn = Math.floor(Math.random() * (rd - 1)) + 1;
    if (ln === rn && ld === rd) continue;
    const lv = ln / ld;
    const rv = rn / rd;
    if (Math.abs(lv - rv) >= 0.04 && Math.abs(lv - rv) <= 0.42) {
      return {
        ln,
        ld,
        rn,
        rd,
        relation: lv > rv ? 'left' : 'right',
      };
    }
  }
  return { ln: 3, ld: 5, rn: 5, rd: 8, relation: 'right' };
}

export function FractionSprintGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;
  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [pair, setPair] = useState<FractionPair>(() => makeFractionPair(baseTier));
  const [nonce, setNonce] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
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
              (stats.score / 2050) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Compared',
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

  const handleChoice = (choice: FractionPair['relation']) => {
    if (finishedRef.current || revealed) return;
    setAttempts((a) => a + 1);
    setRevealed(true);
    let nextCorrect = correct;

    if (choice === pair.relation) {
      const nextStreak = streak + 1;
      nextCorrect = correct + 1;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 65 + Math.min(nextStreak, 10) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    timerRef.current = window.setTimeout(() => {
      setRevealed(false);
      setFeedback('idle');
      setNonce((n) => n + 1);
      setPair(makeFractionPair(baseTier + Math.floor(nextCorrect / 5)));
    }, 360);
  };

  const leftPct = Math.round((pair.ln / pair.ld) * 100);
  const rightPct = Math.round((pair.rn / pair.rd) * 100);

  return (
    <div className="game-stage">
      <div className="game-banner">Which fraction represents the greater share?</div>

      <div className={`prompt-card fraction-stage prompt-card-${feedback}`}>
        <div key={nonce} className="fraction-duo card-deal-in">
          <div className="fraction-card">
            <span className="fraction-num mono-num">{pair.ln}</span>
            <span className="fraction-bar" aria-hidden="true" />
            <span className="fraction-den mono-num">{pair.ld}</span>
            <div className="fraction-meter" aria-hidden="true">
              <div
                className="fraction-meter-fill"
                style={{ width: revealed ? `${leftPct}%` : '0%' }}
              />
            </div>
            {revealed && <span className="fraction-pct mono-num">{leftPct}%</span>}
          </div>

          <span className="fraction-vs" aria-hidden="true">
            {revealed
              ? pair.relation === 'left'
                ? '>'
                : pair.relation === 'right'
                  ? '<'
                  : '='
              : 'vs'}
          </span>

          <div className="fraction-card">
            <span className="fraction-num mono-num">{pair.rn}</span>
            <span className="fraction-bar" aria-hidden="true" />
            <span className="fraction-den mono-num">{pair.rd}</span>
            <div className="fraction-meter" aria-hidden="true">
              <div
                className="fraction-meter-fill"
                style={{ width: revealed ? `${rightPct}%` : '0%' }}
              />
            </div>
            {revealed && <span className="fraction-pct mono-num">{rightPct}%</span>}
          </div>
        </div>
      </div>

      <div className="choice-grid-3">
        <button type="button" className="choice-btn" onClick={() => handleChoice('left')}>
          <span className="mono-num">&gt;</span>
          <span className="choice-sub">Left Bigger</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handleChoice('equal')}>
          <span className="mono-num">=</span>
          <span className="choice-sub">Equal</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handleChoice('right')}>
          <span className="mono-num">&lt;</span>
          <span className="choice-sub">Right Bigger</span>
        </button>
      </div>
    </div>
  );
}
