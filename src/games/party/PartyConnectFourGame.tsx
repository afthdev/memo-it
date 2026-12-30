import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster } from './partyUtils';

const ROWS = 6;
const COLS = 7;

function findFour(board: (number | null)[][]): [number, number][] | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const p = board[r][c];
      if (p === null) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < 4; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== p) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

export function PartyConnectFourGame({
  difficulty,
  opponentMode = '2p',
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [board, setBoard] = useState<(number | null)[][]>(() =>
    Array.from({ length: ROWS }, () => Array<number | null>(COLS).fill(null)),
  );
  const [turn, setTurn] = useState<0 | 1>(0);
  const [moves, setMoves] = useState(0);
  const [winCells, setWinCells] = useState<[number, number][] | null>(null);

  useEffect(() => {
    onHudChange({
      score: moves,
      streak: 0,
      progressLabel: `${players[turn].name}'s Turn · Move ${moves + 1}`,
      progressPercent: Math.min(100, (moves / 28) * 100),
      partyStatus: `${players[turn].name}'s Turn`,
    });
  }, [moves, turn, players, onHudChange]);

  const dropInColumn = useCallback((col: number) => {
    if (finishedRef.current || winCells) return;
    let targetRow = -1;
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (board[r][col] === null) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return;

    const nextBoard = board.map((row) => [...row]);
    nextBoard[targetRow][col] = turn;
    const nextMoves = moves + 1;
    setBoard(nextBoard);
    setMoves(nextMoves);
    sound.tap();

    const four = findFour(nextBoard);
    if (four) {
      setWinCells(four);
      finishedRef.current = true;
      sound.correct(5);
      window.setTimeout(() => {
        sound.complete();
        onComplete(
          buildPartyResult({
            headline: `${players[turn].name} Connects Four!`,
            standings: [
              { name: players[turn].name, value: 'Winner', color: players[turn].color, isWinner: true },
              { name: players[turn === 0 ? 1 : 0].name, value: 'Runner-up', color: players[turn === 0 ? 1 : 0].color },
            ],
            roundsCompleted: nextMoves,
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Moves Played',
            summaryStatValue: `${nextMoves}`,
            winnerIndex: turn,
          }),
        );
      }, 900);
      return;
    }

    if (nextMoves >= ROWS * COLS) {
      finishedRef.current = true;
      window.setTimeout(() => {
        sound.complete();
        onComplete(
          buildPartyResult({
            headline: "It's a Draw!",
            standings: players.map((p) => ({ name: p.name, value: 'Draw', color: p.color, isWinner: true })),
            roundsCompleted: nextMoves,
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Board Full',
            summaryStatValue: `${nextMoves} discs`,
            winnerIndex: 'draw',
          }),
        );
      }, 650);
      return;
    }

    setTurn(turn === 0 ? 1 : 0);
  }, [board, moves, onComplete, players, turn, winCells]);

  // Smart Connect-4 AI Bot (wins immediately, blocks 3-in-a-row, favors center columns)
  useEffect(() => {
    if (!isAi || turn !== 1 || winCells || finishedRef.current) return;
    const timer = window.setTimeout(() => {
      const openCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => board[0][c] === null);
      if (openCols.length === 0) return;

      const tryDrop = (col: number, p: 0 | 1) => {
        const copy = board.map((r) => [...r]);
        for (let r = ROWS - 1; r >= 0; r -= 1) {
          if (copy[r][col] === null) {
            copy[r][col] = p;
            return copy;
          }
        }
        return null;
      };

      // 1. Take winning drop
      for (const c of openCols) {
        const sim = tryDrop(c, 1);
        if (sim && findFour(sim)) {
          dropInColumn(c);
          return;
        }
      }
      // 2. Block player's immediate winning drop
      if (difficulty !== 'casual' || Math.random() < 0.65) {
        for (const c of openCols) {
          const sim = tryDrop(c, 0);
          if (sim && findFour(sim)) {
            dropInColumn(c);
            return;
          }
        }
      }
      // 3. Center preference with slight randomness
      const ranked = [...openCols].sort(
        (a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - 0.5) * 1.4,
      );
      dropInColumn(ranked[0]);
    }, 440);
    return () => window.clearTimeout(timer);
  }, [board, difficulty, dropInColumn, isAi, turn, winCells]);

  const winSet = new Set((winCells ?? []).map(([r, c]) => `${r}-${c}`));
  const activePlayer = players[turn];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`party-score-pill ${i === turn && !winCells ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.name}</span>
          </div>
        ))}
      </div>

      <div className="game-banner">
        {winCells ? (
          <strong style={{ color: activePlayer.color }}>{activePlayer.name} connected 4!</strong>
        ) : (
          <>
            <strong style={{ color: activePlayer.color }}>{activePlayer.name}&apos;s turn</strong> — tap a column to drop
          </>
        )}
      </div>

      <div className="connect4-rack" role="grid" aria-label="Connect Four 7 by 6 board">
        {Array.from({ length: COLS }, (_, c) => {
          const full = board[0][c] !== null;
          return (
            <button
              key={c}
              type="button"
              className="connect4-col"
              onClick={() => dropInColumn(c)}
              disabled={full || Boolean(winCells) || (isAi && turn === 1)}
              aria-label={`Drop disc in column ${c + 1}`}
            >
              {Array.from({ length: ROWS }, (_, r) => {
                const owner = board[r][c];
                const isWin = winSet.has(`${r}-${c}`);
                return (
                  <span
                    key={r}
                    className={`connect4-slot ${isWin ? 'connect4-slot-win' : ''}`}
                    style={
                      owner !== null
                        ? { backgroundColor: players[owner].color }
                        : undefined
                    }
                  />
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
}
