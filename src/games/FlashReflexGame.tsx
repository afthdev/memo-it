import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type ReflexPhase = 'waiting' | 'decoy' | 'go' | 'result';

export function FlashReflexGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalTrials = 8;
  const startTimeRef = useRef(Date.now());
  const goTimeRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const [trial, setTrial] = useState(1);
  const [phase, setPhase] = useState<ReflexPhase>('waiting');
  const [timesMs, setTimesMs] = useState<number[]>([]);
  const [falseStarts, setFalseStarts] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastRt, setLastRt] = useState<number | null>(null);
  const [lastMsg, setLastMsg] = useState('Hold steady — wait for GREEN');

  const clearPending = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleTrial = useCallback(() => {
    clearPending();
    setPhase('waiting');
    setLastRt(null);
    setLastMsg('Hold steady — wait for the emerald beacon');

    const decoyChance = difficulty === 'intense' ? 0.45 : difficulty === 'casual' ? 0.18 : 0.32;
    const waitMs = 1000 + Math.floor(Math.random() * 1700);

    if (Math.random() < decoyChance) {
      timerRef.current = window.setTimeout(() => {
        setPhase('decoy');
        setLastMsg('DECOY SIGNAL — DO NOT TAP!');
        sound.tap();
        timerRef.current = window.setTimeout(() => {
          setPhase('waiting');
          setLastMsg('Sharp restraint! Keep waiting for GREEN...');
          const secondWait = 650 + Math.floor(Math.random() * 1100);
          timerRef.current = window.setTimeout(() => {
            goTimeRef.current = performance.now();
            setPhase('go');
            setLastMsg('STRIKE NOW!');
            sound.tone(740, 90, 'triangle', 0.08);
          }, secondWait);
        }, 720);
      }, waitMs);
    } else {
      timerRef.current = window.setTimeout(() => {
        goTimeRef.current = performance.now();
        setPhase('go');
        setLastMsg('STRIKE NOW!');
        sound.tone(740, 90, 'triangle', 0.08);
      }, waitMs);
    }
  }, [clearPending, difficulty]);

  useEffect(() => {
    scheduleTrial();
    return clearPending;
  }, [scheduleTrial, clearPending]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Trial ${trial}/${totalTrials}`,
      progressPercent: ((trial - 1) / totalTrials) * 100,
    });
  }, [score, streak, trial, onHudChange]);

  const conclude = (
    allTimes: number[],
    totalFalse: number,
    finalScore: number,
    finalBest: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearPending();
    sound.complete();

    const avgMs =
      allTimes.length > 0
        ? Math.round(allTimes.reduce((s, v) => s + v, 0) / allTimes.length)
        : 650;
    const accuracy = Math.max(
      0,
      Math.round((allTimes.length / Math.max(1, allTimes.length + totalFalse)) * 100),
    );
    const speedScore = Math.max(120, Math.min(1000, Math.round(1260 - avgMs * 1.7)));
    const penalty = totalFalse * 65;
    const normalized = clampScore((speedScore - penalty) * difficultyMultiplier(difficulty));

    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBest,
      roundsCompleted: allTimes.length,
      summaryStatLabel: 'Avg Reflex',
      summaryStatValue: `${avgMs} ms`,
    });
  };

  const handlePadTap = () => {
    if (finishedRef.current || phase === 'result') return;

    if (phase === 'waiting' || phase === 'decoy') {
      clearPending();
      sound.wrong();
      const nextFalse = falseStarts + 1;
      setFalseStarts(nextFalse);
      setStreak(0);
      setLastRt(null);
      setPhase('result');
      setLastMsg(
        phase === 'decoy' ? 'Fell for the decoy! Resetting...' : 'Too early! Wait for green.',
      );
      timerRef.current = window.setTimeout(() => {
        scheduleTrial();
      }, 850);
      return;
    }

    if (phase === 'go') {
      const rt = Math.max(110, Math.round(performance.now() - goTimeRef.current));
      const gained = Math.max(40, Math.round(240 - rt * 0.35));
      const nextTimes = [...timesMs, rt];
      const nextScore = score + gained;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);

      setTimesMs(nextTimes);
      setLastRt(rt);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setPhase('result');
      setLastMsg(`${rt} ms! ${rt < 260 ? 'Lightning fast!' : rt < 360 ? 'Sharp!' : 'Solid!'}`);
      sound.correct(nextStreak);

      timerRef.current = window.setTimeout(() => {
        if (trial >= totalTrials) {
          conclude(nextTimes, falseStarts, nextScore, nextBest);
        } else {
          setTrial((t) => t + 1);
          scheduleTrial();
        }
      }, 720);
    }
  };

  // Reaction gauge ratio for result arc (150ms = full speed, 550ms = low)
  const speedRatio = lastRt ? Math.max(0.12, Math.min(1, 1 - (lastRt - 150) / 450)) : 0;
  const gaugeCirc = 2 * Math.PI * 56;

  return (
    <div className="game-stage">
      <div className="game-banner">{lastMsg}</div>

      {/* Interactive SVG Optical Sonar & Chronometer Target */}
      <button
        type="button"
        className={`reflex-pad reflex-pad-${phase}`}
        onPointerDown={handlePadTap}
        aria-label="Reflex reaction target"
      >
        <svg viewBox="0 0 180 180" className="reflex-radar-svg" aria-hidden="true">
          {/* Outer chronometer bezel */}
          <circle
            cx="90"
            cy="90"
            r="78"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="2"
            strokeDasharray="4 6"
          />

          {/* Compass crosshairs */}
          <line x1="90" y1="10" x2="90" y2="24" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
          <line x1="90" y1="156" x2="90" y2="170" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="90" x2="24" y2="90" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
          <line x1="156" y1="90" x2="170" y2="90" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />

          {phase === 'waiting' && (
            <>
              <circle cx="90" cy="90" r="54" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" className="reflex-sonar-idle" />
              <circle cx="90" cy="90" r="34" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
              <circle cx="90" cy="90" r="7" fill="currentColor" fillOpacity="0.7" />
            </>
          )}

          {phase === 'decoy' && (
            <>
              <polygon
                points="90,26 148,132 32,132"
                fill="#FFFFFF"
                fillOpacity="0.16"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <line x1="90" y1="62" x2="90" y2="96" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <circle cx="90" cy="113" r="4.5" fill="#FFFFFF" />
            </>
          )}

          {phase === 'go' && (
            <>
              <circle cx="90" cy="90" r="68" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="3" className="reflex-shockwave" />
              <circle cx="90" cy="90" r="48" fill="#FFFFFF" fillOpacity="0.22" />
              <circle cx="90" cy="90" r="32" fill="#FFFFFF" />
              <path d="M93 70 L78 93 H90 L87 110 L102 87 H90 Z" fill="#15803D" />
            </>
          )}

          {phase === 'result' && (
            <>
              <circle cx="90" cy="90" r="56" fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="6" />
              {lastRt !== null && (
                <circle
                  cx="90"
                  cy="90"
                  r="56"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  strokeDashoffset={gaugeCirc * (1 - speedRatio)}
                  transform="rotate(-90 90 90)"
                />
              )}
              <text
                x="90"
                y="97"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={lastRt !== null ? '24' : '22'}
                fontWeight="900"
                fontFamily="ui-monospace, monospace"
              >
                {lastRt !== null ? `${lastRt}ms` : 'MISS'}
              </text>
            </>
          )}
        </svg>

        <span className="reflex-main">
          {phase === 'go'
            ? 'TAP!'
            : phase === 'decoy'
              ? 'WAIT — DECOY!'
              : phase === 'result'
                ? lastRt !== null
                  ? 'Recorded'
                  : 'False Start'
                : 'READY...'}
        </span>
        <span className="reflex-sub mono-num">
          {timesMs.length > 0
            ? `Last: ${timesMs[timesMs.length - 1]} ms · Avg: ${Math.round(timesMs.reduce((a, b) => a + b, 0) / timesMs.length)} ms`
            : 'Strike only when the emerald iris opens'}
        </span>
      </button>

      {/* Trial History Dots */}
      <div className="echo-progress-dots" aria-label={`Completed ${timesMs.length} of ${totalTrials} reflex trials`}>
        {Array.from({ length: totalTrials }, (_, idx) => (
          <span
            key={idx}
            className={`echo-dot ${
              idx < timesMs.length
                ? 'echo-dot-done'
                : idx === timesMs.length
                  ? 'echo-dot-next'
                  : ''
            }`}
          />
        ))}
      </div>
    </div>
  );
}
