import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Phase = 'showing' | 'input' | 'feedback';

function generateDigits(length: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < length; i += 1) {
    let d = Math.floor(Math.random() * 10);
    // Avoid immediate triple repeat so sequence stays engaging
    if (i >= 2 && out[i - 1] === d && out[i - 2] === d) {
      d = (d + 3) % 10;
    }
    out.push(d);
  }
  return out;
}

export function NumberSpanGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxRounds = 8;
  const maxLives = 3;
  const startLength = difficulty === 'intense' ? 5 : difficulty === 'casual' ? 3 : 4;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctDigits, setCorrectDigits] = useState(0);
  const [totalDigits, setTotalDigits] = useState(0);
  const [cleared, setCleared] = useState(0);

  const [digits, setDigits] = useState<number[]>(() => generateDigits(startLength));
  const [reverseMode, setReverseMode] = useState(false);
  const [phase, setPhase] = useState<Phase>('showing');
  const [visibleIdx, setVisibleIdx] = useState(-1);
  const [typed, setTyped] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Span ${digits.length}`,
      progressPercent: ((round - 1) / maxRounds) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, digits.length, round, lives, onHudChange]);

  const playStream = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('showing');
      setVisibleIdx(-1);
      setTyped([]);
      setFeedback('idle');

      const stepMs = difficulty === 'intense' ? 620 : difficulty === 'casual' ? 900 : 760;
      seq.forEach((_, idx) => {
        const t1 = window.setTimeout(() => {
          setVisibleIdx(idx);
          sound.tap();
        }, 380 + idx * stepMs);
        const t2 = window.setTimeout(() => {
          setVisibleIdx(-1);
        }, 380 + idx * stepMs + stepMs * 0.72);
        timersRef.current.push(t1, t2);
      });

      const done = window.setTimeout(() => {
        setVisibleIdx(-1);
        setPhase('input');
      }, 380 + seq.length * stepMs + 140);
      timersRef.current.push(done);
    },
    [clearTimers, difficulty],
  );

  useEffect(() => {
    playStream(digits);
  }, [digits, playStream]);

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    finalTotal: number,
    finalBest: number,
    finalCleared: number,
    maxSpan: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    sound.complete();
    const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    const normalized = clampScore(
      (finalScore / 1350) * 940 * difficultyMultiplier(difficulty) + accuracy * 0.65,
    );
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBest,
      roundsCompleted: finalCleared,
      summaryStatLabel: 'Peak Span',
      summaryStatValue: `${maxSpan} digits`,
    });
  };

  const startNextRound = (nextRound: number, nextLen: number) => {
    const isRev =
      difficulty !== 'casual' && (nextRound === 3 || nextRound === 5 || nextRound >= 7);
    setRound(nextRound);
    setReverseMode(isRev);
    setDigits(generateDigits(nextLen));
  };

  const handleDigit = (d: number) => {
    if (phase !== 'input' || finishedRef.current) return;
    const expectedSeq = reverseMode ? [...digits].reverse() : digits;
    const pos = typed.length;
    const nextTotal = totalDigits + 1;
    setTotalDigits(nextTotal);

    if (expectedSeq[pos] === d) {
      const nextTyped = [...typed, d];
      const nextCorrect = correctDigits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setTyped(nextTyped);
      setCorrectDigits(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextTyped.length === expectedSeq.length) {
        const gained = 100 + digits.length * 24 + (reverseMode ? 40 : 0);
        const nextScore = score + gained;
        const nextCleared = cleared + 1;
        setScore(nextScore);
        setCleared(nextCleared);
        setFeedback('good');
        setPhase('feedback');

        const t = window.setTimeout(() => {
          if (round >= maxRounds) {
            finishGame(nextScore, nextCorrect, nextTotal, nextBest, nextCleared, digits.length);
          } else {
            const nextLen = Math.min(10, startLength + Math.floor(nextCleared / 1));
            startNextRound(round + 1, nextLen);
          }
        }, 620);
        timersRef.current.push(t);
      }
    } else {
      sound.wrong();
      setStreak(0);
      setFeedback('bad');
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('feedback');

      const t = window.setTimeout(() => {
        if (nextLives <= 0) {
          finishGame(
            score,
            correctDigits,
            nextTotal,
            bestStreak,
            cleared,
            Math.max(startLength, digits.length - 1),
          );
        } else {
          setDigits(generateDigits(digits.length));
        }
      }, 800);
      timersRef.current.push(t);
    }
  };

  return (
    <div className="game-stage">
      <div className={`rule-pill ${reverseMode ? 'rule-pill-alt' : ''}`}>
        {reverseMode ? 'REVERSE ORDER · ENTER BACKWARDS' : 'FORWARD ORDER · MATCH SEQUENCE'}
      </div>

      <div className={`prompt-card span-vault-card prompt-card-${feedback}`}>
        {phase === 'showing' ? (
          <div className="span-flash-wrap">
            <span
              key={`digit-${visibleIdx}`}
              className={`span-big-digit mono-num ${visibleIdx >= 0 ? 'glyph-pop' : ''}`}
            >
              {visibleIdx >= 0 ? digits[visibleIdx] : '·'}
            </span>
            <div className="echo-progress-dots" aria-hidden="true">
              {digits.map((_, idx) => (
                <span
                  key={idx}
                  className={`echo-dot ${
                    idx === visibleIdx
                      ? 'echo-dot-next'
                      : idx < visibleIdx
                        ? 'echo-dot-done'
                        : ''
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="span-slots-row" aria-label="Entered digits">
            {digits.map((_, idx) => {
              const val = typed[idx];
              return (
                <span
                  key={idx}
                  className={`span-slot mono-num ${val !== undefined ? 'span-slot-filled glyph-pop' : ''}`}
                >
                  {val !== undefined ? val : ''}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="numpad-grid" role="group" aria-label="Numeric keypad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
          <button
            key={num}
            type="button"
            className={`choice-btn numpad-btn mono-num ${num === 0 ? 'numpad-zero' : ''}`}
            onClick={() => handleDigit(num)}
            disabled={phase !== 'input'}
          >
            {num}
          </button>
        ))}
      </div>
    </div>
  );
}
