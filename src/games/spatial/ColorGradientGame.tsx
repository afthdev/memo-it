import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type RGB = [number, number, number];

const PALETTE_PAIRS: [RGB, RGB][] = [
  [[63, 81, 181], [20, 184, 166]], // Indigo -> Teal
  [[217, 119, 6], [220, 38, 38]], // Amber -> Crimson
  [[15, 118, 110], [234, 179, 8]], // Deep Teal -> Gold
  [[126, 34, 206], [236, 72, 153]], // Violet -> Rose
  [[3, 105, 161], [34, 197, 94]], // Ocean -> Emerald
  [[30, 41, 59], [56, 189, 248]], // Slate -> Sky
];

function lerpColor(a: RGB, b: RGB, t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

interface HueRound {
  colors: string[]; // correct order 0..n-1
  order: number[]; // current indices in slots 0..n-1 (0 and n-1 locked)
}

function generateHueRound(round: number, difficulty: ActiveGameProps['difficulty']): HueRound {
  const count = Math.min(8, 5 + Math.floor(round / 2) + (difficulty === 'intense' ? 1 : 0));
  const [start, end] = PALETTE_PAIRS[(round - 1 + Math.floor(Math.random() * PALETTE_PAIRS.length)) % PALETTE_PAIRS.length];
  const colors = Array.from({ length: count }, (_, i) => lerpColor(start, end, i / (count - 1)));

  const middle = Array.from({ length: count - 2 }, (_, i) => i + 1);
  // Guarantee shuffled middle is not already sorted
  for (let tries = 0; tries < 20; tries += 1) {
    for (let i = middle.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [middle[i], middle[j]] = [middle[j], middle[i]];
    }
    if (middle.some((v, idx) => v !== idx + 1)) break;
  }
  if (middle.every((v, idx) => v === idx + 1) && middle.length >= 2) {
    [middle[0], middle[1]] = [middle[1], middle[0]];
  }

  return { colors, order: [0, ...middle, count - 1] };
}

export function ColorGradientGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 5;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [board, setBoard] = useState<HueRound>(() => generateHueRound(1, difficulty));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [swaps, setSwaps] = useState(0);
  const [totalSwaps, setTotalSwaps] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Bridge ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleTileTap = (slotIdx: number) => {
    if (finishedRef.current || feedback === 'good') return;
    if (slotIdx === 0 || slotIdx === board.order.length - 1) return;

    if (selectedSlot === null) {
      sound.tap();
      setSelectedSlot(slotIdx);
      return;
    }

    if (selectedSlot === slotIdx) {
      sound.tap();
      setSelectedSlot(null);
      return;
    }

    const nextOrder = [...board.order];
    [nextOrder[selectedSlot], nextOrder[slotIdx]] = [nextOrder[slotIdx], nextOrder[selectedSlot]];
    const nextSwaps = swaps + 1;
    const nextTotalSwaps = totalSwaps + 1;
    setBoard({ ...board, order: nextOrder });
    setSelectedSlot(null);
    setSwaps(nextSwaps);
    setTotalSwaps(nextTotalSwaps);
    sound.tap();

    const isSolved = nextOrder.every((val, idx) => val === idx);
    if (isSolved) {
      const par = Math.max(2, board.order.length - 3);
      const eff = Math.min(1, par / Math.max(1, nextSwaps));
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const roundPts = Math.round(160 + eff * 90 + nextStreak * 12);
      const nextScore = score + roundPts;

      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setFeedback('good');
      sound.correct(nextStreak);

      window.setTimeout(() => {
        if (round >= totalRounds) {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const avgEff = Math.min(100, Math.round(((totalRounds * 3.2) / Math.max(1, nextTotalSwaps)) * 100));
          const normalized = clampScore(
            (nextScore / 1300) * 860 * difficultyMultiplier(difficulty) + avgEff * 1.4,
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy: Math.max(55, avgEff),
            durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: nextBest,
            roundsCompleted: totalRounds,
            summaryStatLabel: 'Total Swaps',
            summaryStatValue: `${nextTotalSwaps}`,
          });
        } else {
          const nextR = round + 1;
          setRound(nextR);
          setBoard(generateHueRound(nextR, difficulty));
          setSwaps(0);
          setFeedback('idle');
        }
      }, 520);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap two unlocked swatches to swap them into a smooth color bridge · Swaps:{' '}
        <strong className="mono-num">{swaps}</strong>
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div
          className="hue-bridge-row"
          style={{ gridTemplateColumns: `repeat(${board.order.length}, minmax(0, 1fr))` }}
        >
          {board.order.map((colorIdx, slotIdx) => {
            const locked = slotIdx === 0 || slotIdx === board.order.length - 1;
            const isSelected = selectedSlot === slotIdx;
            return (
              <button
                key={slotIdx}
                type="button"
                className={`hue-swatch ${locked ? 'hue-swatch-locked' : ''} ${isSelected ? 'hue-swatch-selected' : ''}`}
                style={{ backgroundColor: board.colors[colorIdx] }}
                onClick={() => handleTileTap(slotIdx)}
                disabled={locked}
                aria-label={locked ? 'Locked anchor hue' : `Unlocked swatch ${slotIdx}`}
                aria-pressed={isSelected}
              >
                {locked && <span className="hue-anchor-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <p className="intro-hint">
        Leftmost and rightmost dots mark the fixed anchor shades.
      </p>
    </div>
  );
}
