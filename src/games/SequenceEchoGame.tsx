import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface ResonancePad {
  id: number;
  label: string;
  color: string;
  tint: string;
  motif: 'circle' | 'triangle' | 'diamond' | 'square';
}

const PADS: ResonancePad[] = [
  { id: 0, label: 'Alpha', color: '#3F51B5', tint: 'rgba(63, 81, 181, 0.16)', motif: 'circle' },
  { id: 1, label: 'Beta', color: '#15803D', tint: 'rgba(21, 128, 61, 0.16)', motif: 'triangle' },
  { id: 2, label: 'Gamma', color: '#D97706', tint: 'rgba(217, 119, 6, 0.16)', motif: 'diamond' },
  { id: 3, label: 'Delta', color: '#DC2626', tint: 'rgba(220, 38, 38, 0.16)', motif: 'square' },
];

function PadMotifSvg({ motif, active }: { motif: ResonancePad['motif']; active: boolean }) {
  const stroke = active ? '#FFFFFF' : 'currentColor';
  return (
    <svg viewBox="0 0 48 48" className="echo-motif-svg" aria-hidden="true">
      {active && (
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="2"
          className="echo-ripple-ring"
        />
      )}
      {motif === 'circle' && (
        <>
          <circle cx="24" cy="24" r="12" fill="none" stroke={stroke} strokeWidth="3" />
          <circle cx="24" cy="24" r="4.5" fill={stroke} />
        </>
      )}
      {motif === 'triangle' && (
        <polygon
          points="24,11 36,34 12,34"
          fill={active ? '#FFFFFF' : 'none'}
          fillOpacity={active ? 0.25 : 0}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
      {motif === 'diamond' && (
        <polygon
          points="24,10 37,24 24,38 11,24"
          fill={active ? '#FFFFFF' : 'none'}
          fillOpacity={active ? 0.25 : 0}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
      {motif === 'square' && (
        <>
          <rect
            x="13"
            y="13"
            width="22"
            height="22"
            rx="4.5"
            fill="none"
            stroke={stroke}
            strokeWidth="3"
          />
          <rect x="20" y="20" width="8" height="8" rx="1.5" fill={stroke} />
        </>
      )}
    </svg>
  );
}

export function SequenceEchoGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxRounds = 10;
  const maxLives = 2;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [sequence, setSequence] = useState<number[]>(() => [
    Math.floor(Math.random() * 4),
    Math.floor(Math.random() * 4),
    Math.floor(Math.random() * 4),
  ]);
  const [phase, setPhase] = useState<'watching' | 'input' | 'feedback'>('watching');
  const [litPad, setLitPad] = useState<number | null>(null);
  const [playStepIdx, setPlayStepIdx] = useState<number>(-1);
  const [inputIndex, setInputIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctInputs, setCorrectInputs] = useState(0);
  const [totalInputs, setTotalInputs] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Watch & listen to the resonance...');

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Chain ${sequence.length}`,
      progressPercent: ((round - 1) / maxRounds) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, sequence.length, round, lives, onHudChange]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('watching');
      setInputIndex(0);
      setPlayStepIdx(-1);
      setStatusMsg('Watch & listen closely...');

      const baseStepMs =
        difficulty === 'intense' ? 440 : difficulty === 'casual' ? 660 : 540;
      const stepMs = Math.max(290, baseStepMs - seq.length * 16);

      seq.forEach((padId, i) => {
        const startDelay = 450 + i * stepMs;
        const t1 = window.setTimeout(() => {
          setLitPad(padId);
          setPlayStepIdx(i);
          sound.pad(padId);
        }, startDelay);
        const t2 = window.setTimeout(() => {
          setLitPad(null);
        }, startDelay + stepMs * 0.62);
        timersRef.current.push(t1, t2);
      });

      const doneTimer = window.setTimeout(() => {
        setLitPad(null);
        setPlayStepIdx(-1);
        setPhase('input');
        setStatusMsg(`Repeat all ${seq.length} pads in order`);
      }, 450 + seq.length * stepMs + 120);
      timersRef.current.push(doneTimer);
    },
    [clearTimers, difficulty],
  );

  useEffect(() => {
    playSequence(sequence);
  }, [sequence, playSequence]);

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    finalTotal: number,
    finalBestStreak: number,
    longestChain: number,
    roundsDone: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    sound.complete();
    const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    const normalized = clampScore(
      (finalScore / 1300) * 950 * difficultyMultiplier(difficulty) + accuracy * 0.5,
    );
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBestStreak,
      roundsCompleted: roundsDone,
      summaryStatLabel: 'Longest Chain',
      summaryStatValue: `${longestChain} steps`,
    });
  };

  const handlePadPress = (padId: number) => {
    if (phase !== 'input') return;

    setLitPad(padId);
    const t = window.setTimeout(() => setLitPad(null), 190);
    timersRef.current.push(t);

    const nextTotal = totalInputs + 1;
    setTotalInputs(nextTotal);

    if (sequence[inputIndex] === padId) {
      sound.pad(padId);
      const nextCorrect = correctInputs + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setCorrectInputs(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);

      if (inputIndex + 1 === sequence.length) {
        const roundBonus = 80 + sequence.length * 22;
        const nextScore = score + roundBonus;
        setScore(nextScore);
        setPhase('feedback');
        setStatusMsg('Sequence matched!');

        const nextTimer = window.setTimeout(() => {
          if (round >= maxRounds) {
            finishGame(nextScore, nextCorrect, nextTotal, nextBest, sequence.length, round);
          } else {
            setRound((r) => r + 1);
            setSequence((prev) => [...prev, Math.floor(Math.random() * 4)]);
          }
        }, 620);
        timersRef.current.push(nextTimer);
      } else {
        setInputIndex((i) => i + 1);
      }
    } else {
      sound.wrong();
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('feedback');
      setStatusMsg(nextLives > 0 ? 'Wrong pad — replaying sequence!' : 'Out of lives!');

      const retryTimer = window.setTimeout(() => {
        if (nextLives <= 0) {
          finishGame(
            score,
            correctInputs,
            nextTotal,
            bestStreak,
            Math.max(0, sequence.length - 1),
            round - 1,
          );
        } else {
          playSequence(sequence);
        }
      }, 850);
      timersRef.current.push(retryTimer);
    }
  };

  const activeColor = litPad !== null ? PADS[litPad].color : 'var(--border-strong)';

  return (
    <div className="game-stage">
      <div className="game-banner">{statusMsg}</div>

      <div className="echo-progress-dots" aria-label="Sequence progress">
        {sequence.map((_, idx) => {
          const isPlayingNow = phase === 'watching' && idx === playStepIdx;
          const isDone = phase === 'input' && idx < inputIndex;
          const isNext = phase === 'input' && idx === inputIndex;
          return (
            <span
              key={idx}
              className={`echo-dot ${
                isDone
                  ? 'echo-dot-done'
                  : isNext || isPlayingNow
                    ? 'echo-dot-next'
                    : ''
              }`}
              style={isPlayingNow && litPad !== null ? { backgroundColor: PADS[litPad].color } : undefined}
            />
          );
        })}
      </div>

      {/* Sculptural 4-pad resonance console with live acoustic core */}
      <div className="echo-console">
        <div className="echo-pad-grid">
          {PADS.map((pad) => {
            const active = litPad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                className={`echo-pad echo-pad-${pad.id} ${active ? 'echo-pad-lit' : ''}`}
                style={{
                  ['--pad-color' as string]: pad.color,
                  ['--pad-tint' as string]: pad.tint,
                }}
                onClick={() => handlePadPress(pad.id)}
                disabled={phase !== 'input'}
                aria-label={`Echo pad ${pad.label}`}
              >
                <PadMotifSvg motif={pad.motif} active={active} />
                <span className="echo-pad-key mono-num">{pad.id + 1}</span>
              </button>
            );
          })}
        </div>

        {/* Central acoustic status hub */}
        <div
          className={`echo-hub ${litPad !== null ? 'echo-hub-active' : ''}`}
          style={{ borderColor: activeColor }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 56 56" className="echo-hub-svg">
            <circle
              cx="28"
              cy="28"
              r="21"
              fill="none"
              stroke={activeColor}
              strokeOpacity="0.28"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            {litPad !== null ? (
              <circle cx="28" cy="28" r="11" fill={activeColor} className="art-pulse-core" />
            ) : (
              <text
                x="28"
                y="32"
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="10"
                fontWeight="800"
                letterSpacing="0.06em"
              >
                {phase === 'watching' ? 'WATCH' : phase === 'input' ? 'ECHO' : 'SYNC'}
              </text>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
