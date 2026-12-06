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
  const [lastMsg, setLastMsg] = useState('Wait for GREEN...');

  const clearPending = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleTrial = useCallback(() => {
    clearPending();
    setPhase('waiting');
    setLastMsg('Hold steady — wait for GREEN');

    const decoyChance = difficulty === 'intense' ? 0.45 : difficulty === 'casual' ? 0.18 : 0.32;
    const waitMs = 1000 + Math.floor(Math.random() * 1700);

    if (Math.random() < decoyChance) {
      timerRef.current = window.setTimeout(() => {
        setPhase('decoy');
        setLastMsg('DECOY! Do NOT tap!');
        sound.tap();
        timerRef.current = window.setTimeout(() => {
          setPhase('waiting');
          setLastMsg('Good restraint! Wait for GREEN...');
          const secondWait = 650 + Math.floor(Math.random() * 1100);
          timerRef.current = window.setTimeout(() => {
            goTimeRef.current = performance.now();
            setPhase('go');
            setLastMsg('TAP NOW!');
            sound.tone(740, 90, 'triangle', 0.08);
          }, secondWait);
        }, 720);
      }, waitMs);
    } else {
      timerRef.current = window.setTimeout(() => {
        goTimeRef.current = performance.now();
        setPhase('go');
        setLastMsg('TAP NOW!');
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

  const conclude = (allTimes: number[], totalFalse: number, finalScore: number, finalBest: number) => {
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
    // 180ms -> ~980 pts, 320ms -> ~720 pts, 500ms -> ~400 pts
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
      setPhase('result');
      setLastMsg(phase === 'decoy' ? 'Fell for the decoy! Try again.' : 'Too early! Wait for green.');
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

  return (
    <div className="game-stage">
      <div className="game-banner">{lastMsg}</div>

      <button
        type="button"
        className={`reflex-pad reflex-pad-${phase}`}
        onPointerDown={handlePadTap}
        aria-label="Reflex reaction target"
      >
        <span className="reflex-main">
          {phase === 'go'
            ? 'TAP!'
            : phase === 'decoy'
              ? 'WAIT!'
              : phase === 'result'
                ? lastMsg.split('!')[0]
                : 'READY...'}
        </span>
        <span className="reflex-sub">
          {timesMs.length > 0
            ? `Last: ${timesMs[timesMs.length - 1]} ms`
            : 'Tap only on solid green'}
        </span>
      </button>
    </div>
  );
}
