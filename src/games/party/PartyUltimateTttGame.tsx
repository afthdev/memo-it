import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster } from './partyUtils';

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

type Mark = 0 | 1 | null;

function checkLineWinner(cells: (Mark | 'draw')[]): 0 | 1 | null {
  for (const [a, b, c] of WIN_LINES) {
    if ((cells[a] === 0 || cells[a] === 1) && cells[a] === cells[b] && cells[b] === cells[c]) {
      return cells[a];
    }
  }
  return null;
}

export function PartyUltimateTttGame({
  difficulty,
  opponentMode = '2p',
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  // 9 mini-boards, each 9 cells
  const [boards, setBoards] = useState<Mark[][]>(() =>
    Array.from({ length: 9 }, () => Array<Mark>(9).fill(null)),
  );
  const [sectorWinners, setSectorWinners] = useState<(Mark | 'draw')[]>(() =>
    Array(9).fill(null),
  );
  const [activeSector, setActiveSector] = useState<number | null>(null);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [moves, setMoves] = useState(0);
  const [winner, setWinner] = useState<0 | 1 | 'draw' | null>(null);

  const p0Sectors = sectorWinners.filter((w) => w === 0).length;
  const p1Sectors = sectorWinners.filter((w) => w === 1).length;

  useEffect(() => {
    onHudChange({
      score: moves,
      streak: 0,
      progressLabel: `Sectors ${players[0].short} ${p0Sectors} – ${p1Sectors} ${players[1].short}`,
      progressPercent: Math.min(100, (moves / 32) * 100),
      partyStatus: `${players[turn].name}'s Turn`,
    });
  }, [moves, p0Sectors, p1Sectors, players, turn, onHudChange]);

  const applyMove = useCallback(
    (sectorIdx: number, cellIdx: number) => {
      if (finishedRef.current || winner !== null) return;
      if (sectorWinners[sectorIdx] !== null) return;
      if (activeSector !== null && activeSector !== sectorIdx) return;
      if (boards[sectorIdx][cellIdx] !== null) return;

      const nextBoards = boards.map((b, i) =>
        i === sectorIdx ? b.map((c, j) => (j === cellIdx ? turn : c)) : b,
      );
      const nextSectors = [...sectorWinners];
      const miniWin = checkLineWinner(nextBoards[sectorIdx]);
      if (miniWin !== null) {
        nextSectors[sectorIdx] = miniWin;
        sound.correct(3);
      } else if (nextBoards[sectorIdx].every((c) => c !== null)) {
        nextSectors[sectorIdx] = 'draw';
        sound.tap();
      } else {
        sound.tap();
      }

      const nextMoves = moves + 1;
      setBoards(nextBoards);
      setSectorWinners(nextSectors);
      setMoves(nextMoves);

      const megaWin = checkLineWinner(nextSectors);
      const allDone = nextSectors.every((s) => s !== null);

      if (megaWin !== null || allDone) {
        const finalWinner: 0 | 1 | 'draw' =
          megaWin !== null
            ? megaWin
            : nextSectors.filter((s) => s === 0).length >
                nextSectors.filter((s) => s === 1).length
              ? 0
              : nextSectors.filter((s) => s === 1).length >
                  nextSectors.filter((s) => s === 0).length
                ? 1
                : 'draw';

        setWinner(finalWinner);
        finishedRef.current = true;
        window.setTimeout(() => {
          sound.complete();
          const c0 = nextSectors.filter((s) => s === 0).length;
          const c1 = nextSectors.filter((s) => s === 1).length;
          onComplete(
            buildPartyResult({
              headline:
                finalWinner === 'draw'
                  ? 'Ultimate Draw!'
                  : `${players[finalWinner].name} Wins Ultimate TTT!`,
              standings: [
                {
                  name: players[0].name,
                  value: `${c0} sectors`,
                  color: players[0].color,
                  isWinner: finalWinner === 0 || finalWinner === 'draw',
                },
                {
                  name: players[1].name,
                  value: `${c1} sectors`,
                  color: players[1].color,
                  isWinner: finalWinner === 1 || finalWinner === 'draw',
                },
              ],
              roundsCompleted: nextMoves,
              durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
              summaryStatLabel: 'Sectors Won',
              summaryStatValue: `${c0} – ${c1}`,
              winnerIndex: finalWinner,
            }),
          );
        }, 900);
        return;
      }

      // Send rival to matching sector unless it is already closed
      setActiveSector(nextSectors[cellIdx] === null ? cellIdx : null);
      setTurn(turn === 0 ? 1 : 0);
    },
    [activeSector, boards, moves, onComplete, players, sectorWinners, turn, winner],
  );

  // Smart AI Bot move
  useEffect(() => {
    if (!isAi || turn !== 1 || winner !== null || finishedRef.current) return;
    const timer = window.setTimeout(() => {
      const legal: [number, number][] = [];
      for (let s = 0; s < 9; s += 1) {
        if (sectorWinners[s] !== null) continue;
        if (activeSector !== null && activeSector !== s) continue;
        for (let c = 0; c < 9; c += 1) {
          if (boards[s][c] === null) legal.push([s, c]);
        }
      }
      if (legal.length === 0) return;

      let bestMove = legal[0];
      let bestScore = -999;
      for (const [s, c] of legal) {
        let sc = Math.random() * (difficulty === 'casual' ? 18 : 4);
        const test = [...boards[s]];
        test[c] = 1;
        if (checkLineWinner(test) === 1) sc += 80;
        const block = [...boards[s]];
        block[c] = 0;
        if (checkLineWinner(block) === 0) sc += 55;
        if (c === 4) sc += 12;
        if (s === 4) sc += 10;
        if (sectorWinners[c] !== null) sc -= 14; // Avoid gifting rival a free-choice move
        if (sc > bestScore) {
          bestScore = sc;
          bestMove = [s, c];
        }
      }
      applyMove(bestMove[0], bestMove[1]);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [activeSector, applyMove, boards, difficulty, isAi, sectorWinners, turn, winner]);

  const activePlayer = players[turn];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`party-score-pill ${i === turn && winner === null ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>
              {p.name} ({i === 0 ? 'X' : 'O'})
            </span>
            <strong className="mono-num">{i === 0 ? p0Sectors : p1Sectors}</strong>
          </div>
        ))}
      </div>

      <div className="game-banner">
        {winner !== null ? (
          <strong>{winner === 'draw' ? 'Ultimate Draw!' : `${players[winner].name} wins!`}</strong>
        ) : (
          <>
            <strong style={{ color: activePlayer.color }}>{activePlayer.name}&apos;s turn</strong> —{' '}
            {activeSector === null ? 'play in ANY open sector' : `play inside glowing Sector ${activeSector + 1}`}
          </>
        )}
      </div>

      <div className="uttt-mega-grid" role="grid" aria-label="Ultimate Tic-Tac-Toe board">
        {boards.map((mini, sIdx) => {
          const secWin = sectorWinners[sIdx];
          const isOpen = winner === null && secWin === null && (activeSector === null || activeSector === sIdx);
          return (
            <div
              key={sIdx}
              className={`uttt-sector ${isOpen ? 'uttt-sector-active' : ''} ${secWin !== null ? 'uttt-sector-closed' : ''}`}
              style={isOpen ? { borderColor: activePlayer.color } : undefined}
            >
              {secWin === 0 || secWin === 1 ? (
                <div
                  className="uttt-sector-stamp"
                  style={{ color: players[secWin].color }}
                >
                  {secWin === 0 ? 'X' : 'O'}
                </div>
              ) : (
                mini.map((cell, cIdx) => (
                  <button
                    key={cIdx}
                    type="button"
                    className="uttt-cell"
                    disabled={!isOpen || cell !== null || (isAi && turn === 1)}
                    onClick={() => applyMove(sIdx, cIdx)}
                    aria-label={`Sector ${sIdx + 1} Cell ${cIdx + 1}`}
                    style={cell !== null ? { color: players[cell].color } : undefined}
                  >
                    {cell === 0 ? 'X' : cell === 1 ? 'O' : ''}
                  </button>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
