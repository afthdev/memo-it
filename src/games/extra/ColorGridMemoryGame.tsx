import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const PALETTE = [
  { id: 'indigo', label: 'INDIGO', hex: '#3F51B5' },
  { id: 'amber', label: 'AMBER', hex: '#D97706' },
  { id: 'emerald', label: 'EMERALD', hex: '#15803D' },
  { id: 'crimson', label: 'CRIMSON', hex: '#DC2626' },
];

interface ChromaBoard {
  gridSize: number;
  cells: (number | null)[]; // color index or null
  targetColorIdx: number;
  targetCells: number[];
}

function generateChromaBoard(round: number): ChromaBoard {
  const gridSize = round <= 3 ? 3 : 4;
  const total = gridSize * gridSize;
  const colorCount = round <= 2 ? 2 : round <= 4 ? 3 : 4;
  const perColor = gridSize === 3 ? 3 : 3;

  const indices = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);
  const cells: (number | null)[] = Array(total).fill(null);

  let cursor = 0;
  for (let c = 0; c < colorCount; c += 1) {
    for (let k = 0; k < perColor && cursor < total; k += 1) {
      cells[indices[cursor]] = c;
      cursor += 1;
    }
  }

  const targetColorIdx = Math.floor(Math.random() * colorCount);
  const targetCells = cells
    .map((v, i) => (v === targetColorIdx ? i : -1))
    .filter((i) => i >= 0);

  return { gridSize, cells, targetColorIdx, targetCells };
}

export function ColorGridMemoryGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 6;
  const previewMs = difficulty === 'casual' ? 2800 : difficulty === 'intense' ? 1850 : 2300;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'preview' | 'recall' | 'feedback'>('preview');
  const [board, setBoard] = useState<ChromaBoard>(() => generateChromaBoard(1));
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Board ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  useEffect(() => {
    if (phase !== 'preview') return;
    const id = window.setTimeout(() => setPhase('recall'), previewMs);
    return () => window.clearTimeout(id);
  }, [phase, round, previewMs]);

  const finishOrNext = (
    nextScore: number,
    nextHits: number,
    nextTaps: number,
    nextBest: number,
  ) => {
    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = nextTaps > 0 ? Math.round((nextHits / nextTaps) * 100) : 0;
        const normalized = clampScore(
          (nextScore / 1050) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: totalRounds,
          summaryStatLabel: 'Tiles Matched',
          summaryStatValue: `${nextHits}/${nextTaps}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setBoard(generateChromaBoard(nextR));
        setPicked([]);
        setWrongIdx(null);
        setPhase('preview');
      }
    }, 640);
  };

  const handleTileTap = (idx: number) => {
    if (phase !== 'recall' || picked.includes(idx) || finishedRef.current) return;
    const nextTaps = taps + 1;
    setTaps(nextTaps);

    if (board.targetCells.includes(idx)) {
      const nextPicked = [...picked, idx];
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setPicked(nextPicked);
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextPicked.length === board.targetCells.length) {
        const nextScore = score + 145 + round * 15 + nextStreak * 6;
        setScore(nextScore);
        setPhase('feedback');
        finishOrNext(nextScore, nextHits, nextTaps, nextBest);
      }
    } else {
      setWrongIdx(idx);
      setStreak(0);
      sound.wrong();
      setPhase('feedback');
      finishOrNext(score + picked.length * 30, hits, nextTaps, bestStreak);
    }
  };

  const targetMeta = PALETTE[board.targetColorIdx];

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'preview' ? (
          'Memorize every tile color and position...'
        ) : (
          <>
            Tap all <strong style={{ color: targetMeta.hex }}>{targetMeta.label}</strong> tiles (
            {picked.length}/{board.targetCells.length})
          </>
        )}
      </div>

      {phase === 'preview' && (
        <div className="matrix-preview-track" aria-hidden="true">
          <div
            key={`chroma-${round}`}
            className="matrix-preview-fill"
            style={{ animationDuration: `${previewMs}ms` }}
          />
        </div>
      )}

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{
            gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
            maxWidth: '300px',
          }}
        >
          {board.cells.map((colorIdx, idx) => {
            const isPicked = picked.includes(idx);
            const isWrong = wrongIdx === idx;
            const showColor =
              phase === 'preview' ||
              isPicked ||
              (phase === 'feedback' && board.targetCells.includes(idx));
            const bg =
              isWrong
                ? '#DC2626'
                : showColor && colorIdx !== null
                  ? PALETTE[colorIdx].hex
                  : undefined;

            return (
              <button
                key={`${round}-${idx}`}
                type="button"
                className={`matrix-tile ${isWrong ? 'tile-wrong' : ''}`}
                style={bg ? { backgroundColor: bg, borderColor: bg } : undefined}
                disabled={phase !== 'recall' || isPicked}
                onClick={() => handleTileTap(idx)}
                aria-label={`Chroma tile ${idx + 1}`}
              >
                {isPicked && <span style={{ color: '#FFFFFF', fontWeight: 900 }}>✓</span>}
                {isWrong && <span style={{ color: '#FFFFFF', fontWeight: 900 }}>✕</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
