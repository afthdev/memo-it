import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

const PADS = [
  { id: 0, label: 'Alpha', color: '#6366F1', glow: 'rgba(99, 102, 241, 0.55)' },
  { id: 1, label: 'Beta', color: '#10B981', glow: 'rgba(16, 185, 129, 0.55)' },
  { id: 2, label: 'Gamma', color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.55)' },
  { id: 3, label: 'Delta', color: '#F43F5E', glow: 'rgba(244, 63, 94, 0.55)' },
];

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
  const [inputIndex, setInputIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctInputs, setCorrectInputs] = useState(0);
  const [totalInputs, setTotalInputs] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Watch the sequence...');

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
      setStatusMsg('Watch & listen closely...');

      const baseStepMs =
        difficulty === 'intense' ? 440 : difficulty === 'casual' ? 660 : 540;
      const stepMs = Math.max(290, baseStepMs - seq.length * 16);

      seq.forEach((padId, i) => {
        const startDelay = 450 + i * stepMs;
        const t1 = window.setTimeout(() => {
          setLitPad(padId);
          sound.pad(padId);
        }, startDelay);
        const t2 = window.setTimeout(() => {
          setLitPad(null);
        }, startDelay + stepMs * 0.62);
        timersRef.current.push(t1, t2);
      });

      const doneTimer = window.setTimeout(() => {
        setLitPad(null);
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
    const t = window.setTimeout(() => setLitPad(null), 180);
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
          finishGame(score, correctInputs, nextTotal, bestStreak, Math.max(0, sequence.length - 1), round - 1);
        } else {
          playSequence(sequence);
        }
      }, 850);
      timersRef.current.push(retryTimer);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">{statusMsg}</div>

      <div className="echo-progress-dots" aria-label="Sequence progress">
        {sequence.map((_, idx) => (
          <span
            key={idx}
            className={`echo-dot ${
              phase === 'input' && idx < inputIndex
                ? 'echo-dot-done'
                : phase === 'input' && idx === inputIndex
                  ? 'echo-dot-next'
                  : ''
            }`}
          />
        ))}
      </div>

      <div className="echo-pad-grid">
        {PADS.map((pad) => {
          const active = litPad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              className={`echo-pad ${active ? 'echo-pad-lit' : ''}`}
              style={{
                ['--pad-color' as string]: pad.color,
                ['--pad-glow' as string]: pad.glow,
              }}
              onClick={() => handlePadPress(pad.id)}
              disabled={phase !== 'input'}
              aria-label={`Echo pad ${pad.label}`}
            >
              <span className="echo-pad-label">{pad.id + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
