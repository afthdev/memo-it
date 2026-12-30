import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

const W = 300;
const H = 430;
const GOAL_W = 114;
const PADDLE_R = 22;
const PUCK_R = 13;

export function PartyAirHockeyGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const targetGoals = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 7 : 5;
  const aiSpeed = difficulty === 'casual' ? 2.8 : difficulty === 'intense' ? 5.6 : 4.2;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [banner, setBanner] = useState<string>(
    isAi ? 'Drag bottom striker (or WASD) to score vs AI Bot!' : 'Drag strikers on your half (or WASD vs Arrows)!',
  );

  // Transient 60fps physics state lives strictly in refs (zero per-frame React re-renders)
  const stateRef = useRef({
    // Index 0 = P1 (Bottom, Indigo), Index 1 = P2 / AI (Top, Rose)
    p0: { x: W / 2, y: H - 56, vx: 0, vy: 0 },
    p1: { x: W / 2, y: 56, vx: 0, vy: 0 },
    puck: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    scores: [0, 0] as [number, number],
    pauseUntil: performance.now() + 500,
    keys: new Set<string>(),
    pointers: new Map<number, { side: 0 | 1; x: number; y: number }>(),
  });

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `First to ${targetGoals} · ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
      progressPercent: (leader / targetGoals) * 100,
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, targetGoals, players, onHudChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => stateRef.current.keys.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;

    const resetRound = (servedToBottom: boolean) => {
      const s = stateRef.current;
      s.p0 = { x: W / 2, y: H - 56, vx: 0, vy: 0 };
      s.p1 = { x: W / 2, y: 56, vx: 0, vy: 0 };
      s.puck = {
        x: W / 2,
        y: servedToBottom ? H / 2 + 28 : H / 2 - 28,
        vx: (Math.random() - 0.5) * 2.2,
        vy: servedToBottom ? 1.8 : -1.8,
      };
      s.pauseUntil = performance.now() + 650;
    };

    const clampPaddle = (p: { x: number; y: number }, isBottom: boolean) => {
      p.x = Math.max(PADDLE_R + 4, Math.min(W - PADDLE_R - 4, p.x));
      if (isBottom) {
        p.y = Math.max(H / 2 + PADDLE_R + 2, Math.min(H - PADDLE_R - 4, p.y));
      } else {
        p.y = Math.max(PADDLE_R + 4, Math.min(H / 2 - PADDLE_R - 2, p.y));
      }
    };

    const collidePaddle = (
      p: { x: number; y: number; vx: number; vy: number },
      puck: { x: number; y: number; vx: number; vy: number },
    ) => {
      const dx = puck.x - p.x;
      const dy = puck.y - p.y;
      const dist = Math.hypot(dx, dy);
      const minDist = PADDLE_R + PUCK_R;
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        puck.x = p.x + nx * (minDist + 0.5);
        puck.y = p.y + ny * (minDist + 0.5);

        const relVx = puck.vx - p.vx;
        const relVy = puck.vy - p.vy;
        const sep = relVx * nx + relVy * ny;
        if (sep < 0) {
          puck.vx = (puck.vx - 1.85 * sep * nx) + p.vx * 0.45;
          puck.vy = (puck.vy - 1.85 * sep * ny) + p.vy * 0.45;
        } else {
          puck.vx += nx * 3.8 + p.vx * 0.4;
          puck.vy += ny * 3.8 + p.vy * 0.4;
        }
        const spd = Math.hypot(puck.vx, puck.vy);
        if (spd > 11.5) {
          puck.vx = (puck.vx / spd) * 11.5;
          puck.vy = (puck.vy / spd) * 11.5;
        }
        sound.tap();
      }
    };

    const step = (now: number) => {
      const s = stateRef.current;
      if (!finishedRef.current) {
        const prev0x = s.p0.x;
        const prev0y = s.p0.y;
        const prev1x = s.p1.x;
        const prev1y = s.p1.y;

        // Keyboard movement P1 (WASD; or Arrows too if solo vs AI)
        const kbSpeed = 5.4;
        if (s.keys.has('a') || (isAi && s.keys.has('arrowleft'))) s.p0.x -= kbSpeed;
        if (s.keys.has('d') || (isAi && s.keys.has('arrowright'))) s.p0.x += kbSpeed;
        if (s.keys.has('w') || (isAi && s.keys.has('arrowup'))) s.p0.y -= kbSpeed;
        if (s.keys.has('s') || (isAi && s.keys.has('arrowdown'))) s.p0.y += kbSpeed;

        if (!isAi) {
          if (s.keys.has('arrowleft')) s.p1.x -= kbSpeed;
          if (s.keys.has('arrowright')) s.p1.x += kbSpeed;
          if (s.keys.has('arrowup')) s.p1.y -= kbSpeed;
          if (s.keys.has('arrowdown')) s.p1.y += kbSpeed;
        }

        // Pointer drag override (multi-touch ready)
        for (const pt of s.pointers.values()) {
          if (pt.side === 0) {
            s.p0.x += (pt.x - s.p0.x) * 0.55;
            s.p0.y += (pt.y - s.p0.y) * 0.55;
          } else if (!isAi) {
            s.p1.x += (pt.x - s.p1.x) * 0.55;
            s.p1.y += (pt.y - s.p1.y) * 0.55;
          }
        }

        // Smart AI striker on Top half
        if (isAi && now >= s.pauseUntil) {
          const targetX = s.puck.y < H * 0.58 ? s.puck.x : W / 2 + (s.puck.x - W / 2) * 0.35;
          const targetY =
            s.puck.y < H * 0.48
              ? Math.max(36, Math.min(H / 2 - PADDLE_R - 6, s.puck.y - 10))
              : 54;
          const dx = targetX - s.p1.x;
          const dy = targetY - s.p1.y;
          const d = Math.hypot(dx, dy);
          if (d > 1) {
            const mv = Math.min(d, aiSpeed);
            s.p1.x += (dx / d) * mv;
            s.p1.y += (dy / d) * mv;
          }
        }

        clampPaddle(s.p0, true);
        clampPaddle(s.p1, false);
        s.p0.vx = s.p0.x - prev0x;
        s.p0.vy = s.p0.y - prev0y;
        s.p1.vx = s.p1.x - prev1x;
        s.p1.vy = s.p1.y - prev1y;

        if (now >= s.pauseUntil) {
          s.puck.x += s.puck.vx;
          s.puck.y += s.puck.vy;
          s.puck.vx *= 0.994;
          s.puck.vy *= 0.994;

          // Wall bounces
          if (s.puck.x < PUCK_R + 4) {
            s.puck.x = PUCK_R + 4;
            s.puck.vx = Math.abs(s.puck.vx) * 0.95;
          } else if (s.puck.x > W - PUCK_R - 4) {
            s.puck.x = W - PUCK_R - 4;
            s.puck.vx = -Math.abs(s.puck.vx) * 0.95;
          }

          const inGoalX = s.puck.x > (W - GOAL_W) / 2 && s.puck.x < (W + GOAL_W) / 2;

          // Top wall / Top goal (P1 scores!)
          if (s.puck.y < PUCK_R + 4) {
            if (inGoalX) {
              s.scores = [s.scores[0] + 1, s.scores[1]];
              setScores([...s.scores] as [number, number]);
              setBanner(`${players[0].name} scores!`);
              sound.correct(3);
              if (s.scores[0] >= targetGoals) {
                finishedRef.current = true;
                sound.complete();
                const { headline, standings, winnerIndex } = rankScoresHeadline(
                  players,
                  s.scores,
                  'goals',
                );
                onComplete(
                  buildPartyResult({
                    headline,
                    standings,
                    roundsCompleted: s.scores[0] + s.scores[1],
                    durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                    summaryStatLabel: 'Final Score',
                    summaryStatValue: `${s.scores[0]} – ${s.scores[1]}`,
                    winnerIndex,
                  }),
                );
              } else {
                resetRound(false);
              }
            } else {
              s.puck.y = PUCK_R + 4;
              s.puck.vy = Math.abs(s.puck.vy) * 0.95;
            }
          }

          // Bottom wall / Bottom goal (P2 / AI scores!)
          if (s.puck.y > H - PUCK_R - 4) {
            if (inGoalX) {
              s.scores = [s.scores[0], s.scores[1] + 1];
              setScores([...s.scores] as [number, number]);
              setBanner(`${players[1].name} scores!`);
              sound.wrong();
              if (s.scores[1] >= targetGoals) {
                finishedRef.current = true;
                sound.complete();
                const { headline, standings, winnerIndex } = rankScoresHeadline(
                  players,
                  s.scores,
                  'goals',
                );
                onComplete(
                  buildPartyResult({
                    headline,
                    standings,
                    roundsCompleted: s.scores[0] + s.scores[1],
                    durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                    summaryStatLabel: 'Final Score',
                    summaryStatValue: `${s.scores[0]} – ${s.scores[1]}`,
                    winnerIndex,
                  }),
                );
              } else {
                resetRound(true);
              }
            } else {
              s.puck.y = H - PUCK_R - 4;
              s.puck.vy = -Math.abs(s.puck.vy) * 0.95;
            }
          }

          collidePaddle(s.p0, s.puck);
          collidePaddle(s.p1, s.puck);
        }
      }

      // Render canvas
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        // Ice surface
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, W, H);

        // Center line & circle
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, H / 2);
        ctx.lineTo(W, H / 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
        ctx.stroke();

        // Goal creases
        const gx = (W - GOAL_W) / 2;
        ctx.fillStyle = 'rgba(219, 39, 119, 0.24)';
        ctx.fillRect(gx, 0, GOAL_W, 10);
        ctx.fillStyle = 'rgba(63, 81, 181, 0.28)';
        ctx.fillRect(gx, H - 10, GOAL_W, 10);

        // Side borders
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, W - 6, H - 6);

        // Strikers
        const drawStriker = (x: number, y: number, color: string) => {
          ctx.beginPath();
          ctx.arc(x, y, PADDLE_R, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fill();
        };

        drawStriker(s.p1.x, s.p1.y, players[1].color);
        drawStriker(s.p0.x, s.p0.y, players[0].color);

        // Puck
        ctx.beginPath();
        ctx.arc(s.puck.x, s.puck.y, PUCK_R, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FEF3C7';
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [aiSpeed, isAi, onComplete, players, targetGoals]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    return { x, y };
  };

  return (
    <div className="game-stage">
      <div className={`party-scoreboard ${faceToFace && !isAi ? 'party-scoreboard-f2f' : ''}`}>
        <div
          className={`party-score-pill ${faceToFace && !isAi ? 'flip-180' : ''}`}
          style={{ borderColor: players[1].color }}
        >
          <span className="legend-dot" style={{ backgroundColor: players[1].color }} />
          <span>{players[1].name} (Top)</span>
          <strong className="mono-num">{scores[1]}</strong>
        </div>
        <div className="party-score-pill" style={{ borderColor: players[0].color }}>
          <span className="legend-dot" style={{ backgroundColor: players[0].color }} />
          <span>{players[0].name} (Bottom)</span>
          <strong className="mono-num">{scores[0]}</strong>
        </div>
      </div>

      <div className="game-banner">{banner}</div>

      <div className="arcade-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="arcade-canvas"
          onPointerDown={(e) => {
            const { x, y } = toCanvasCoords(e);
            const side: 0 | 1 = isAi ? 0 : y >= H / 2 ? 0 : 1;
            stateRef.current.pointers.set(e.pointerId, { side, x, y });
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const existing = stateRef.current.pointers.get(e.pointerId);
            if (!existing) return;
            const { x, y } = toCanvasCoords(e);
            stateRef.current.pointers.set(e.pointerId, { side: existing.side, x, y });
          }}
          onPointerUp={(e) => {
            stateRef.current.pointers.delete(e.pointerId);
          }}
          onPointerCancel={(e) => {
            stateRef.current.pointers.delete(e.pointerId);
          }}
          aria-label="Air Hockey arena"
        />
      </div>
    </div>
  );
}
