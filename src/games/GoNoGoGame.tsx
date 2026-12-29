import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type SignalKind = 'go' | 'nogo' | 'gap';

export function GoNoGoGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalTrials = 24;
  const stimulusMs = difficulty === 'intense' ? 860 : difficulty === 'casual' ? 1280 : 1040;
  const gapMs = 340;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [trialIdx, setTrialIdx] = useState(0);
  const [signal, setSignal] = useState<SignalKind>('gap');
  const [responded, setResponded] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [correctInhibits, setCorrectInhibits] = useState(0);
  const [errors, setErrors] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Get ready — tap ONLY on emerald GO signals');
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const trialRef = useRef<{ kind: SignalKind; responded: boolean; shownAt: number }>({
    kind: 'gap',
    responded: false,
    shownAt: 0,
  });
  const statsRef = useRef({ score, streak, bestStreak, hits, correctInhibits, errors });
  statsRef.current = { score, streak, bestStreak, hits, correctInhibits, errors };

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Signal ${Math.min(trialIdx, totalTrials)}/${totalTrials}`,
      progressPercent: (Math.min(trialIdx, totalTrials) / totalTrials) * 100,
    });
  }, [score, streak, trialIdx, onHudChange]);

  const conclude = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    sound.complete();
    const st = statsRef.current;
    const totalCorrect = st.hits + st.correctInhibits;
    const accuracy = Math.round((totalCorrect / totalTrials) * 100);
    const normalized = clampScore(
      (st.score / 2250) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
    );
    onComplete({
      rawScore: st.score,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: st.bestStreak,
      roundsCompleted: totalCorrect,
      summaryStatLabel: 'Control',
      summaryStatValue: `${totalCorrect}/${totalTrials}`,
    });
  }, [clearTimers, difficulty, onComplete]);

  useEffect(() => {
    if (trialIdx >= totalTrials) {
      conclude();
      return;
    }

    const tGap = window.setTimeout(() => {
      const isNoGo = trialIdx > 1 && Math.random() < 0.3;
      const nextKind: SignalKind = isNoGo ? 'nogo' : 'go';
      trialRef.current = { kind: nextKind, responded: false, shownAt: performance.now() };
      setSignal(nextKind);
      setResponded(false);
      setFeedback('idle');
      setStatusMsg(isNoGo ? 'HOLD — RED HAZARD!' : 'GO SIGNAL — TAP NOW!');

      const tEnd = window.setTimeout(() => {
        const cur = trialRef.current;
        if (!cur.responded) {
          if (cur.kind === 'nogo') {
            const nextStreak = statsRef.current.streak + 1;
            setCorrectInhibits((c) => c + 1);
            setStreak(nextStreak);
            setBestStreak((b) => Math.max(b, nextStreak));
            setScore((s) => s + 85 + Math.min(nextStreak, 10) * 7);
            setFeedback('good');
            setStatusMsg('Clean hold! Restraint rewarded');
            sound.tap();
          } else if (cur.kind === 'go') {
            setErrors((e) => e + 1);
            setStreak(0);
            setFeedback('bad');
            setStatusMsg('Missed a GO beacon!');
            sound.wrong();
          }
        }
        setSignal('gap');
        setTrialIdx((i) => i + 1);
      }, stimulusMs);
      timersRef.current.push(tEnd);
    }, gapMs);

    timersRef.current.push(tGap);
    return () => clearTimers();
  }, [trialIdx, stimulusMs, conclude, clearTimers]);

  const handleTap = () => {
    if (finishedRef.current || signal === 'gap' || responded) return;
    trialRef.current.responded = true;
    setResponded(true);

    if (signal === 'go') {
      const rt = Math.round(performance.now() - trialRef.current.shownAt);
      const speedBonus = Math.max(0, Math.round((700 - rt) * 0.08));
      const nextStreak = streak + 1;
      setHits((h) => h + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 75 + speedBonus + Math.min(nextStreak, 10) * 7);
      setFeedback('good');
      setStatusMsg(`Hit in ${rt} ms!`);
      sound.correct(nextStreak);
    } else {
      setErrors((e) => e + 1);
      setStreak(0);
      setFeedback('bad');
      setStatusMsg('False alarm — hold on red hazard!');
      sound.wrong();
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">{statusMsg}</div>

      <button
        type="button"
        className={`gonogo-pad gonogo-${signal} prompt-card-${feedback}`}
        onPointerDown={handleTap}
        aria-label="Go or No-Go signal pad"
      >
        <svg viewBox="0 0 140 140" width="124" height="124" aria-hidden="true">
          <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" strokeDasharray="4 5" />
          {signal === 'go' && (
            <g className="glyph-pop" style={{ transformOrigin: '70px 70px' }}>
              <circle cx="70" cy="70" r="44" fill="#15803D" />
              <path d="M52 71L64 83L89 57" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {signal === 'nogo' && (
            <g className="glyph-pop" style={{ transformOrigin: '70px 70px' }}>
              <polygon points="70,22 118,108 22,108" fill="#DC2626" fillOpacity="0.16" stroke="#DC2626" strokeWidth="5" strokeLinejoin="round" />
              <line x1="70" y1="52" x2="70" y2="79" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
              <circle cx="70" cy="94" r="4.5" fill="#DC2626" />
            </g>
          )}
          {signal === 'gap' && (
            <circle cx="70" cy="70" r="10" fill="var(--border-strong)" />
          )}
        </svg>

        <span className="gonogo-label">
          {signal === 'go'
            ? responded
              ? 'LOCKED!'
              : 'TAP NOW!'
            : signal === 'nogo'
              ? 'DO NOT TAP'
              : 'STANDBY...'}
        </span>
      </button>
    </div>
  );
}
