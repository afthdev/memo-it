import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const KAMI_COLORS = [
  { id: 0, name: 'Indigo', hex: '#3F51B5' },
  { id: 1, name: 'Amber', hex: '#D97706' },
  { id: 2, name: 'Emerald', hex: '#15803D' },
  { id: 3, name: 'Rose', hex: '#DB2777' },
];

interface KamiLevel {
  grid: number[][];
  parMoves: number;
}

const LEVELS: KamiLevel[] = [
  {
    parMoves: 3,
    grid: [
      [0, 0, 1, 0, 0],
      [0, 2, 1, 2, 0],
      [3, 2, 1, 2, 3],
      [0, 2, 1, 2, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    parMoves: 4,
    grid: [
      [0, 0, 0, 1, 1, 2],
      [0, 3, 0, 1, 2, 2],
      [0, 3, 3, 1, 2, 0],
      [1, 1, 3, 2, 2, 0],
      [1, 2, 3, 3, 0, 0],
      [2, 2, 2, 0, 0, 0],
    ],
  },
  {
    parMoves: 5,
    grid: [
      [2, 2, 1, 1, 3, 3],
      [2, 0, 0, 1, 3, 0],
      [1, 0, 2, 2, 3, 0],
      [1, 0, 2, 1, 1, 0],
      [3, 0, 0, 1, 2, 2],
      [3, 3, 1, 1, 2, 2],
    ],
  },
];

function cloneGrid(g: number[][]): number[][] {
  return g.map((row) => [...row]);
}

function floodFill(grid: number[][], startR: number, startC: number, newColor: number): number[][] {
  const orig = grid[startR][startC];
  if (orig === newColor) return grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const next = cloneGrid(grid);
  const stack: [number, number][] = [[startR, startC]];
  next[startR][startC] = newColor;

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc] === orig) {
        next[nr][nc] = newColor;
        stack.push([nr, nc]);
      }
    }
  }
  return next;
}

function isUniform(grid: number[][]): boolean {
  const first = grid[0][0];
  return grid.every((row) => row.every((cell) => cell === first));
}

export function AlmanacKamiGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = 3;
  const moveSlack = difficulty === 'casual' ? 2 : difficulty === 'intense' ? 0 : 1;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [grid, setGrid] = useState<number[][]>(() => cloneGrid(LEVELS[0].grid));
  const [history, setHistory] = useState<number[][][]>([]);
  const [selectedColor, setSelectedColor] = useState(2);
  const [score, setScore] = useState(0);
  const [resets, setResets] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const level = LEVELS[(boardNum - 1) % LEVELS.length];
  const maxMoves = level.parMoves + moveSlack;
  const movesUsed = history.length;

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Kami ${boardNum}/${totalBoards} · Moves ${movesUsed}/${maxMoves}`,
      progressPercent: ((boardNum - 1 + (solvedBanner ? 1 : 0)) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, movesUsed, maxMoves, solvedBanner, onHudChange]);

  const handleTileTap = (r: number, c: number) => {
    if (finishedRef.current || solvedBanner) return;
    if (grid[r][c] === selectedColor) return;
    if (movesUsed >= maxMoves) {
      sound.wrong();
      return;
    }

    const nextGrid = floodFill(grid, r, c, selectedColor);
    const nextHistory = [...history, grid];
    setHistory(nextHistory);
    setGrid(nextGrid);

    if (isUniform(nextGrid)) {
      setSolvedBanner(true);
      const parBonus = nextHistory.length <= level.parMoves ? 120 : 40;
      const nextScore = score + 240 + parBonus;
      setScore(nextScore);
      sound.correct(boardNum + 2);

      window.setTimeout(() => {
        if (boardNum >= totalBoards) {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const accuracy = Math.max(60, 100 - resets * 10);
          const normalized = clampScore(
            (nextScore / (totalBoards * 360)) * 860 * difficultyMultiplier(difficulty) +
              accuracy * 1.4,
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy,
            durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: totalBoards,
            roundsCompleted: totalBoards,
            summaryStatLabel: 'Boards Folded',
            summaryStatValue: `${totalBoards}/${totalBoards}`,
          });
        } else {
          const nextLvl = LEVELS[boardNum % LEVELS.length];
          setBoardNum(boardNum + 1);
          setGrid(cloneGrid(nextLvl.grid));
          setHistory([]);
          setSolvedBanner(false);
        }
      }, 650);
    } else if (nextHistory.length >= maxMoves) {
      sound.wrong();
    } else {
      sound.tap();
    }
  };

  const outOfMoves = !solvedBanner && movesUsed >= maxMoves;

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>
            Unified in {movesUsed} moves! (Par {level.parMoves})
          </strong>
        ) : outOfMoves ? (
          <strong style={{ color: '#DC2626' }}>
            Out of moves — tap Undo or Reset to try a cleaner fold!
          </strong>
        ) : (
          <>
            Pick a pigment below, then tap any region to flood-fill · Par: {level.parMoves} moves
          </>
        )}
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid kami-grid"
          style={{
            gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))`,
            maxWidth: grid[0].length >= 6 ? '316px' : '290px',
          }}
        >
          {grid.map((row, r) =>
            row.map((cid, c) => (
              <button
                key={`${boardNum}-${r}-${c}`}
                type="button"
                className="kami-tile"
                style={{ backgroundColor: KAMI_COLORS[cid].hex }}
                onClick={() => handleTileTap(r, c)}
                aria-label={`Row ${r + 1} Col ${c + 1} ${KAMI_COLORS[cid].name}`}
              />
            )),
          )}
        </div>
      </div>

      {/* Pigment Palette */}
      <div className="kami-palette" role="group" aria-label="Choose flood-fill pigment">
        {KAMI_COLORS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`kami-swatch ${selectedColor === p.id ? 'kami-swatch-active' : ''}`}
            style={{ backgroundColor: p.hex }}
            aria-pressed={selectedColor === p.id}
            onClick={() => {
              sound.tap();
              setSelectedColor(p.id);
            }}
          >
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={history.length === 0}
          onClick={() => {
            sound.tap();
            setGrid(history[history.length - 1]);
            setHistory((h) => h.slice(0, -1));
          }}
        >
          <Undo2 size={14} aria-hidden="true" /> Undo
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setResets((r) => r + 1);
            setGrid(cloneGrid(level.grid));
            setHistory([]);
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>
    </div>
  );
}
