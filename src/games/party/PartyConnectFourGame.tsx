import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, TWO_PLAYERS } from './partyUtils';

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

export function PartyConnectFourGame({ onComplete, onHudChange }: ActiveGameProps) {
  const players = TWO_PLAYERS;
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

  const dropInColumn = (col: number) => {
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
          }),
        );
      }, 650);
      return;
    }

    setTurn(turn === 0 ? 1 : 0);
  };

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
              disabled={full || Boolean(winCells)}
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
