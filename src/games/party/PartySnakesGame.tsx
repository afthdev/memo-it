import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

const GRID = 20;
const CELL = 15;
const SIZE = GRID * CELL;

type Dir = 0 | 1 | 2 | 3; // 0 Up, 1 Right, 2 Down, 3 Left
const DIRS: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function PartySnakesGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const targetWins = difficulty === 'casual' ? 2 : difficulty === 'intense' ? 4 : 3;
  const stepMs = difficulty === 'casual' ? 145 : difficulty === 'intense' ? 95 : 120;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [banner, setBanner] = useState(
    isAi
      ? 'Steer with A/D (or buttons below) — eat orbs & trap AI Bot!'
      : 'A/D turns P1 · Left/Right turns P2 — avoid walls & trails!',
  );

  const makeInitialRound = () => ({
    s0: [
      { x: 5, y: 15 },
      { x: 5, y: 16 },
      { x: 5, y: 17 },
    ],
    d0: 0 as Dir,
    pendingTurn0: 0 as -1 | 0 | 1,
    s1: [
      { x: 14, y: 4 },
      { x: 14, y: 3 },
      { x: 14, y: 2 },
    ],
    d1: 2 as Dir,
    pendingTurn1: 0 as -1 | 0 | 1,
    food: { x: 10, y: 10 },
  });

  const stateRef = useRef({
    ...makeInitialRound(),
    scores: [0, 0] as [number, number],
    pausedUntil: performance.now() + 500,
  });

  const queueTurn = useCallback((playerIdx: 0 | 1, delta: -1 | 1) => {
    sound.tap();
    if (playerIdx === 0) stateRef.current.pendingTurn0 = delta;
    else if (!isAi) stateRef.current.pendingTurn1 = delta;
  }, [isAi]);

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `Snakes ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short} (First to ${targetWins})`,
      progressPercent: (leader / targetWins) * 100,
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, targetWins, players, onHudChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'a' || (isAi && k === 'arrowleft')) queueTurn(0, -1);
      else if (k === 'd' || (isAi && k === 'arrowright')) queueTurn(0, 1);
      else if (!isAi && k === 'arrowleft') queueTurn(1, -1);
      else if (!isAi && k === 'arrowright') queueTurn(1, 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAi, queueTurn]);

  useEffect(() => {
    const render = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx) return;
      const s = stateRef.current;

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, SIZE, SIZE);

      // Subtle arena grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, SIZE);
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(SIZE, i * CELL);
        ctx.stroke();
      }

      // Food orb
      ctx.beginPath();
      ctx.arc(s.food.x * CELL + CELL / 2, s.food.y * CELL + CELL / 2, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();

      const drawSnake = (body: { x: number; y: number }[], color: string) => {
        body.forEach((seg, i) => {
          ctx.fillStyle = i === 0 ? '#FFFFFF' : color;
          ctx.fillRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3);
          if (i === 0) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.strokeRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3);
          }
        });
      };

      drawSnake(s.s0, players[0].color);
      drawSnake(s.s1, players[1].color);
    };

    render();

    const interval = window.setInterval(() => {
      const s = stateRef.current;
      if (finishedRef.current || performance.now() < s.pausedUntil) {
        render();
        return;
      }

      // Apply pending turns
      if (s.pendingTurn0 !== 0) {
        s.d0 = ((s.d0 + s.pendingTurn0 + 4) % 4) as Dir;
        s.pendingTurn0 = 0;
      }
      if (!isAi && s.pendingTurn1 !== 0) {
        s.d1 = ((s.d1 + s.pendingTurn1 + 4) % 4) as Dir;
        s.pendingTurn1 = 0;
      }

      const occupied = new Set<string>([
        ...s.s0.map((p) => `${p.x}-${p.y}`),
        ...s.s1.map((p) => `${p.x}-${p.y}`),
      ]);

      // Smart lookahead AI steering
      if (isAi) {
        const head = s.s1[0];
        const candidates: Dir[] = [
          s.d1,
          ((s.d1 + 1) % 4) as Dir,
          ((s.d1 + 3) % 4) as Dir,
        ];
        let bestDir = s.d1;
        let bestScore = -9999;
        for (const cand of candidates) {
          const nx = head.x + DIRS[cand][0];
          const ny = head.y + DIRS[cand][1];
          if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID || occupied.has(`${nx}-${ny}`)) {
            continue;
          }
          // Prefer safe open neighbors + moving toward food
          let openAdj = 0;
          for (const [dx, dy] of DIRS) {
            const ax = nx + dx;
            const ay = ny + dy;
            if (ax >= 0 && ax < GRID && ay >= 0 && ay < GRID && !occupied.has(`${ax}-${ay}`)) {
              openAdj += 1;
            }
          }
          const distFood = Math.abs(nx - s.food.x) + Math.abs(ny - s.food.y);
          const sc = openAdj * 14 - distFood * 1.6 + (cand === s.d1 ? 2 : 0);
          if (sc > bestScore) {
            bestScore = sc;
            bestDir = cand;
          }
        }
        s.d1 = bestDir;
      }

      const n0 = { x: s.s0[0].x + DIRS[s.d0][0], y: s.s0[0].y + DIRS[s.d0][1] };
      const n1 = { x: s.s1[0].x + DIRS[s.d1][0], y: s.s1[0].y + DIRS[s.d1][1] };

      const hit0 =
        n0.x < 0 || n0.x >= GRID || n0.y < 0 || n0.y >= GRID || occupied.has(`${n0.x}-${n0.y}`);
      const hit1 =
        n1.x < 0 || n1.x >= GRID || n1.y < 0 || n1.y >= GRID || occupied.has(`${n1.x}-${n1.y}`);
      const headOn = n0.x === n1.x && n0.y === n1.y;

      if (hit0 || hit1 || headOn) {
        if ((hit0 && hit1) || headOn) {
          setBanner('Double Crash! Round restarts.');
          sound.tap();
        } else {
          const winner: 0 | 1 = hit1 ? 0 : 1;
          s.scores = [
            s.scores[0] + (winner === 0 ? 1 : 0),
            s.scores[1] + (winner === 1 ? 1 : 0),
          ];
          setScores([...s.scores] as [number, number]);
          setBanner(`${players[winner].name} survives the clash!`);
          if (winner === 0) sound.correct(3);
          else sound.wrong();

          if (s.scores[winner] >= targetWins) {
            finishedRef.current = true;
            sound.complete();
            const { headline, standings, winnerIndex } = rankScoresHeadline(
              players,
              s.scores,
              'rounds',
            );
            onComplete(
              buildPartyResult({
                headline,
                standings,
                roundsCompleted: s.scores[0] + s.scores[1],
                durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                summaryStatLabel: 'Rounds Won',
                summaryStatValue: `${s.scores[0]} – ${s.scores[1]}`,
                winnerIndex,
              }),
            );
            render();
            return;
          }
        }
        Object.assign(s, makeInitialRound());
        s.pausedUntil = performance.now() + 700;
        render();
        return;
      }

      s.s0.unshift(n0);
      if (n0.x === s.food.x && n0.y === s.food.y) {
        sound.pad(1);
        s.food = { x: 2 + Math.floor(Math.random() * (GRID - 4)), y: 2 + Math.floor(Math.random() * (GRID - 4)) };
      } else {
        s.s0.pop();
      }

      s.s1.unshift(n1);
      if (n1.x === s.food.x && n1.y === s.food.y) {
        sound.pad(2);
        s.food = { x: 2 + Math.floor(Math.random() * (GRID - 4)), y: 2 + Math.floor(Math.random() * (GRID - 4)) };
      } else {
        s.s1.pop();
      }

      render();
    }, stepMs);

    return () => window.clearInterval(interval);
  }, [isAi, onComplete, players, stepMs, targetWins]);

  return (
    <div className="game-stage">
      {!isAi && (
        <div className={`sumo-controls ${faceToFace ? 'flip-180' : ''}`}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => queueTurn(1, -1)}>
            ↺ P2 Left
          </button>
          <span className="mono-num" style={{ fontWeight: 800, color: players[1].color }}>
            {players[1].short}: {scores[1]}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => queueTurn(1, 1)}>
            P2 Right ↻
          </button>
        </div>
      )}

      <div className="game-banner">{banner}</div>

      <div className="arcade-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="arcade-canvas arcade-canvas-square"
          aria-label="Snakes Arena"
        />
      </div>

      <div className="sumo-controls">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => queueTurn(0, -1)}>
          ↺ P1 Left (A)
        </button>
        <span className="mono-num" style={{ fontWeight: 800, color: players[0].color }}>
          {players[0].short}: {scores[0]}
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => queueTurn(0, 1)}>
          P1 Right (D) ↻
        </button>
      </div>
    </div>
  );
}
