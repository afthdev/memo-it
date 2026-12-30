import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

const SIZE = 320;
const CX = SIZE / 2;
const CY = SIZE / 2;
const ARENA_R = 136;
const TOP_R = 22;

export function PartySpinnerWarGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const targetWins = difficulty === 'casual' ? 2 : difficulty === 'intense' ? 4 : 3;
  const aiForce = difficulty === 'casual' ? 0.19 : difficulty === 'intense' ? 0.34 : 0.26;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [banner, setBanner] = useState(
    isAi
      ? 'Drag toward a direction (or WASD) to smash AI Bot off the dish!'
      : 'Steer tops (WASD vs Arrows, or drag on your side) — knock rival off the rim!',
  );

  const stateRef = useRef({
    t0: { x: CX, y: CY + 62, vx: 0, vy: 0, spin: 0 }, // Bottom P1
    t1: { x: CX, y: CY - 62, vx: 0, vy: 0, spin: 0 }, // Top P2 / AI
    scores: [0, 0] as [number, number],
    pauseUntil: performance.now() + 450,
    keys: new Set<string>(),
    pointers: new Map<number, { side: 0 | 1; x: number; y: number }>(),
  });

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `First to ${targetWins} · ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
      progressPercent: (leader / targetWins) * 100,
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, targetWins, players, onHudChange]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => stateRef.current.keys.add(e.key.toLowerCase());
    const up = (e: KeyboardEvent) => stateRef.current.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;

    const resetDish = () => {
      const s = stateRef.current;
      s.t0 = { x: CX, y: CY + 62, vx: 0, vy: 0, spin: 0 };
      s.t1 = { x: CX, y: CY - 62, vx: 0, vy: 0, spin: 0 };
      s.pauseUntil = performance.now() + 650;
    };

    const tick = (now: number) => {
      const s = stateRef.current;
      s.t0.spin += 0.28;
      s.t1.spin -= 0.28;

      if (!finishedRef.current && now >= s.pauseUntil) {
        const accel = 0.31;
        if (s.keys.has('a') || (isAi && s.keys.has('arrowleft'))) s.t0.vx -= accel;
        if (s.keys.has('d') || (isAi && s.keys.has('arrowright'))) s.t0.vx += accel;
        if (s.keys.has('w') || (isAi && s.keys.has('arrowup'))) s.t0.vy -= accel;
        if (s.keys.has('s') || (isAi && s.keys.has('arrowdown'))) s.t0.vy += accel;

        if (!isAi) {
          if (s.keys.has('arrowleft')) s.t1.vx -= accel;
          if (s.keys.has('arrowright')) s.t1.vx += accel;
          if (s.keys.has('arrowup')) s.t1.vy -= accel;
          if (s.keys.has('arrowdown')) s.t1.vy += accel;
        }

        for (const pt of s.pointers.values()) {
          const target = pt.side === 0 ? s.t0 : s.t1;
          if (pt.side === 1 && isAi) continue;
          const dx = pt.x - target.x;
          const dy = pt.y - target.y;
          const d = Math.hypot(dx, dy);
          if (d > 6) {
            target.vx += (dx / d) * accel * 1.1;
            target.vy += (dy / d) * accel * 1.1;
          }
        }

        if (isAi) {
          const distFromCenter = Math.hypot(s.t1.x - CX, s.t1.y - CY);
          // If near edge, steer back inward; otherwise ram P1!
          const tx = distFromCenter > ARENA_R * 0.65 ? CX : s.t0.x;
          const ty = distFromCenter > ARENA_R * 0.65 ? CY : s.t0.y;
          const dx = tx - s.t1.x;
          const dy = ty - s.t1.y;
          const d = Math.hypot(dx, dy) || 1;
          s.t1.vx += (dx / d) * aiForce;
          s.t1.vy += (dy / d) * aiForce;
        }

        // Gentle bowl gravity toward center
        for (const t of [s.t0, s.t1]) {
          t.vx += (CX - t.x) * 0.0007;
          t.vy += (CY - t.y) * 0.0007;
          t.vx *= 0.965;
          t.vy *= 0.965;
          t.x += t.vx;
          t.y += t.vy;
        }

        // Spinner-to-spinner elastic clash
        const dx = s.t1.x - s.t0.x;
        const dy = s.t1.y - s.t0.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < TOP_R * 2) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = TOP_R * 2 - dist;
          s.t0.x -= nx * (overlap * 0.5 + 0.5);
          s.t0.y -= ny * (overlap * 0.5 + 0.5);
          s.t1.x += nx * (overlap * 0.5 + 0.5);
          s.t1.y += ny * (overlap * 0.5 + 0.5);

          const rvx = s.t1.vx - s.t0.vx;
          const rvy = s.t1.vy - s.t0.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const impulse = -1.75 * vn + 1.8;
            s.t0.vx -= nx * impulse * 0.55;
            s.t0.vy -= ny * impulse * 0.55;
            s.t1.vx += nx * impulse * 0.55;
            s.t1.vy += ny * impulse * 0.55;
            sound.pad(0);
          }
        }

        // Ring-out check
        const d0 = Math.hypot(s.t0.x - CX, s.t0.y - CY);
        const d1 = Math.hypot(s.t1.x - CX, s.t1.y - CY);
        if (d0 > ARENA_R || d1 > ARENA_R) {
          const winner: 0 | 1 = d1 >= d0 ? 0 : 1;
          s.scores = [
            s.scores[0] + (winner === 0 ? 1 : 0),
            s.scores[1] + (winner === 1 ? 1 : 0),
          ];
          setScores([...s.scores] as [number, number]);
          setBanner(`RING OUT! ${players[winner].name} wins the clash!`);
          if (winner === 0) sound.correct(3);
          else sound.wrong();

          if (s.scores[winner] >= targetWins) {
            finishedRef.current = true;
            sound.complete();
            const { headline, standings, winnerIndex } = rankScoresHeadline(
              players,
              s.scores,
              'KOs',
            );
            onComplete(
              buildPartyResult({
                headline,
                standings,
                roundsCompleted: s.scores[0] + s.scores[1],
                durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                summaryStatLabel: 'Ring-Outs',
                summaryStatValue: `${s.scores[0]} – ${s.scores[1]}`,
                winnerIndex,
              }),
            );
          } else {
            resetDish();
          }
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, SIZE, SIZE);

        // Battle dish rings
        ctx.beginPath();
        ctx.arc(CX, CY, ARENA_R, 0, Math.PI * 2);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#F59E0B';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(CX, CY, ARENA_R * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const drawSpinner = (t: { x: number; y: number; spin: number }, color: string) => {
          ctx.save();
          ctx.translate(t.x, t.y);
          ctx.rotate(t.spin);
          ctx.beginPath();
          ctx.arc(0, 0, TOP_R, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // 3 spinning blades
          for (let i = 0; i < 3; i += 1) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.moveTo(6, 0);
            ctx.lineTo(TOP_R - 2, 0);
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 3.5;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.restore();
        };

        drawSpinner(s.t1, players[1].color);
        drawSpinner(s.t0, players[0].color);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [aiForce, isAi, onComplete, players, targetWins]);

  const mapPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * SIZE,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * SIZE,
    };
  };

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        <div
          className={`party-score-pill ${faceToFace && !isAi ? 'flip-180' : ''}`}
          style={{ borderColor: players[1].color }}
        >
          <span className="legend-dot" style={{ backgroundColor: players[1].color }} />
          <span>{players[1].name}</span>
          <strong className="mono-num">{scores[1]}</strong>
        </div>
        <div className="party-score-pill" style={{ borderColor: players[0].color }}>
          <span className="legend-dot" style={{ backgroundColor: players[0].color }} />
          <span>{players[0].name}</span>
          <strong className="mono-num">{scores[0]}</strong>
        </div>
      </div>

      <div className="game-banner">{banner}</div>

      <div className="arcade-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="arcade-canvas arcade-canvas-square"
          onPointerDown={(e) => {
            const { x, y } = mapPt(e);
            const side: 0 | 1 = isAi ? 0 : y >= CY ? 0 : 1;
            stateRef.current.pointers.set(e.pointerId, { side, x, y });
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const ex = stateRef.current.pointers.get(e.pointerId);
            if (!ex) return;
            const { x, y } = mapPt(e);
            stateRef.current.pointers.set(e.pointerId, { side: ex.side, x, y });
          }}
          onPointerUp={(e) => stateRef.current.pointers.delete(e.pointerId)}
          onPointerCancel={(e) => stateRef.current.pointers.delete(e.pointerId)}
          aria-label="Spinner War battle dish"
        />
      </div>
    </div>
  );
}
