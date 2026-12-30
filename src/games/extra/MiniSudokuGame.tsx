import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

// Base valid 4x4 Sudoku solution templates
const SOLUTIONS: number[][][] = [
  [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ],
  [
    [2, 3, 4, 1],
    [4, 1, 2, 3],
    [1, 4, 3, 2],
    [3, 2, 1, 4],
  ],
  [
    [3, 1, 2, 4],
    [4, 2, 3, 1],
    [1, 4, 2, 3],
    [2, 3, 4, 1],
  ],
];

// Verified valid template 3 corrected so every col/box has 1..4
const VALID_SOLUTIONS: number[][][] = [
  SOLUTIONS[0],
  SOLUTIONS[1],
  [
    [3, 4, 1, 2],
    [1, 2, 3, 4],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ],
];

interface SudokuBoard {
  solution: number[];
  given: boolean[];
  values: (number | null)[];
}

function generateSudoku(round: number, difficulty: ActiveGameProps['difficulty']): SudokuBoard {
  const base = VALID_SOLUTIONS[(round - 1 + Math.floor(Math.random() * VALID_SOLUTIONS.length)) % VALID_SOLUTIONS.length];
  // Permute digits 1..4 cleanly so every board feels brand new while staying 100% valid
  const perm = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
  const solution = base.flat().map((d) => perm[d - 1]);

  const blanksCount = Math.min(9, 5 + round + (difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0));
  const indices = Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5);
  const blankSet = new Set(indices.slice(0, blanksCount));

  const given = solution.map((_, i) => !blankSet.has(i));
  const values = solution.map((val, i) => (blankSet.has(i) ? null : val));
  return { solution, given, values };
}

export function MiniSudokuGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [board, setBoard] = useState<SudokuBoard>(() => generateSudoku(1, difficulty));
  const [selectedCell, setSelectedCell] = useState<number | null>(() => {
    return null;
  });
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [wrongCell, setWrongCell] = useState<number | null>(null);

  useEffect(() => {
    const firstEmpty = board.values.findIndex((v) => v === null);
    setSelectedCell(firstEmpty >= 0 ? firstEmpty : null);
  }, [boardNum]);

  const filledBlanks = board.values.filter((v, i) => !board.given[i] && v !== null).length;
  const totalBlanks = board.given.filter((g) => !g).length;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Grid ${boardNum}/${totalBoards} · ${filledBlanks}/${totalBlanks}`,
      progressPercent: ((boardNum - 1 + filledBlanks / Math.max(1, totalBlanks)) / totalBoards) * 100,
    });
  }, [score, streak, boardNum, filledBlanks, totalBlanks, onHudChange]);

  const handleDigit = (digit: number) => {
    if (finishedRef.current || selectedCell === null || board.given[selectedCell]) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (digit === board.solution[selectedCell]) {
      const nextVals = [...board.values];
      nextVals[selectedCell] = digit;
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextScore = score + 65 + Math.min(nextStreak, 10) * 8;

      setBoard({ ...board, values: nextVals });
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      sound.correct(nextStreak);

      const nextEmpty = nextVals.findIndex((v) => v === null);
      if (nextEmpty === -1) {
        window.setTimeout(() => {
          if (boardNum >= totalBoards) {
            if (finishedRef.current) return;
            finishedRef.current = true;
            sound.complete();
            const accuracy = Math.round((nextHits / nextAttempts) * 100);
            const normalized = clampScore(
              (nextScore / 1800) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
            );
            onComplete({
              rawScore: nextScore,
              normalizedScore: normalized,
              accuracy,
              durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
              bestStreak: nextBest,
              roundsCompleted: totalBoards,
              summaryStatLabel: 'Grids Solved',
              summaryStatValue: `${totalBoards}/${totalBoards}`,
            });
          } else {
            const nextB = boardNum + 1;
            setBoardNum(nextB);
            setBoard(generateSudoku(nextB, difficulty));
          }
        }, 420);
      } else {
        setSelectedCell(nextEmpty);
      }
    } else {
      setStreak(0);
      setWrongCell(selectedCell);
      sound.wrong();
      window.setTimeout(() => setWrongCell(null), 260);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Every row, column, and 2×2 box must contain 1, 2, 3, and 4 once
      </div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', maxWidth: '286px' }}
        >
          {board.values.map((val, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const shadedBox = (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 1;
            const isSel = selectedCell === idx;
            const isWrong = wrongCell === idx;
            const isGiven = board.given[idx];

            return (
              <button
                key={idx}
                type="button"
                className={`matrix-tile sudoku-cell ${shadedBox ? 'sudoku-shaded' : ''} ${isSel ? 'sudoku-selected' : ''} ${isWrong ? 'tile-wrong' : ''}`}
                disabled={isGiven}
                onClick={() => {
                  sound.tap();
                  setSelectedCell(idx);
                }}
                aria-label={`Row ${r + 1} Col ${c + 1}: ${val ?? 'empty'}`}
              >
                <strong
                  className="mono-num"
                  style={{
                    fontSize: '1.35rem',
                    color: isWrong
                      ? '#FFFFFF'
                      : isGiven
                        ? 'var(--text-primary)'
                        : 'var(--cat-logic-text)',
                  }}
                >
                  {val ?? ''}
                </strong>
              </button>
            );
          })}
        </div>
      </div>

      <div className="choice-grid-4">
        {[1, 2, 3, 4].map((d) => (
          <button
            key={d}
            type="button"
            className="choice-btn mono-num"
            disabled={selectedCell === null}
            onClick={() => handleDigit(d)}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
