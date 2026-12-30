import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

const SIZE = 300;
const CX = SIZE / 2;
const CY = SIZE / 2;
const RING_R = 124;
const WRESTLER_R = 24;

export function PartySumoGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const targetWins = difficulty === 'casual' ? 2 : difficulty === 'intense' ? 4 : 3;
  const aiPace = difficulty === 'casual' ? 0.045 : difficulty === 'intense' ? 0.095 : 0.068;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [banner, setBanner] = useState('Steer & tap PUSH! to shove your rival out of the dohyo!');

  const stateRef = useRef({
    // w0 = Bottom (P1), w1 = Top (P2/AI)
    w0: { x: CX, y: CY + 48, vx: 0, vy: 0, angle: -Math.PI / 2, boostUntil: 0, cdUntil: 0 },
    w1: { x: CX, y: CY - 48, vx: 0, vy: 0, angle: Math.PI / 2, boostUntil: 0, cdUntil: 0 },
    scores: [0, 0] as [number, number],
    pauseUntil: performance.now() + 450,
    turnLeft0: false,
    turnRight0: false,
    turnLeft1: false,
    turnRight1: false,
  });

  const triggerPush = useCallback((idx: 0 | 1) => {
    const s = stateRef.current;
    const now = performance.now();
    const w = idx === 0 ? s.w0 : s.w1;
    if (now < w.cdUntil || now < s.pauseUntil) return;
    w.vx += Math.cos(w.angle) * 5.2;
    w.vy += Math.sin(w.angle) * 5.2;
    w.boostUntil = now + 260;
    w.cdUntil = now + 520;
    sound.pad(idx + 1);
  }, []);

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `Sumo ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short} (First to ${targetWins})`,
      progressPercent: (leader / targetWins) * 100,
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, targetWins, players, onHudChange]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const s = stateRef.current;
      if (k === 'a' || (isAi && k === 'arrowleft')) s.turnLeft0 = true;
      if (k === 'd' || (isAi && k === 'arrowright')) s.turnRight0 = true;
      if (k === 'w' || (isAi && k === 'arrowup') || k === ' ') triggerPush(0);
      if (!isAi) {
        if (k === 'arrowleft') s.turnLeft1 = true;
        if (k === 'arrowright') s.turnRight1 = true;
        if (k === 'arrowup') triggerPush(1);
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const s = stateRef.current;
      if (k === 'a' || (isAi && k === 'arrowleft')) s.turnLeft0 = false;
      if (k === 'd' || (isAi && k === 'arrowright')) s.turnRight0 = false;
      if (!isAi) {
        if (k === 'arrowleft') s.turnLeft1 = false;
        if (k === 'arrowright') s.turnRight1 = false;
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [isAi, triggerPush]);

  useEffect(() => {
    let rafId = 0;

    const resetMatch = () => {
      const s = stateRef.current;
      s.w0 = { x: CX, y: CY + 48, vx: 0, vy: 0, angle: -Math.PI / 2, boostUntil: 0, cdUntil: 0 };
      s.w1 = { x: CX, y: CY - 48, vx: 0, vy: 0, angle: Math.PI / 2, boostUntil: 0, cdUntil: 0 };
      s.pauseUntil = performance.now() + 650;
    };

    const tick = (now: number) => {
      const s = stateRef.current;
      if (!finishedRef.current && now >= s.pauseUntil) {
        const turnSpeed = 0.08;
        if (s.turnLeft0) s.w0.angle -= turnSpeed;
        if (s.turnRight0) s.w0.angle += turnSpeed;
        if (!isAi) {
          if (s.turnLeft1) s.w1.angle -= turnSpeed;
          if (s.turnRight1) s.w1.angle += turnSpeed;
        } else {
          // AI turns toward P1 (or center if near ring edge) and pushes when lined up
          const dEdge = Math.hypot(s.w1.x - CX, s.w1.y - CY);
          const tx = dEdge > RING_R * 0.68 ? CX : s.w0.x;
          const ty = dEdge > RING_R * 0.68 ? CY : s.w0.y;
          const desired = Math.atan2(ty - s.w1.y, tx - s.w1.x);
          let diff = desired - s.w1.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          s.w1.angle += Math.sign(diff) * Math.min(Math.abs(diff), aiPace);
          if (Math.abs(diff) < 0.35 && now >= s.w1.cdUntil) {
            triggerPush(1);
          }
        }

        // Gentle forward crawl + drag
        for (const w of [s.w0, s.w1]) {
          w.vx += Math.cos(w.angle) * 0.12;
          w.vy += Math.sin(w.angle) * 0.12;
          w.vx *= 0.91;
          w.vy *= 0.91;
          w.x += w.vx;
          w.y += w.vy;
        }

        // Body collision & sumo shove knockback
        const dx = s.w1.x - s.w0.x;
        const dy = s.w1.y - s.w0.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < WRESTLER_R * 2) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = WRESTLER_R * 2 - dist;
          s.w0.x -= nx * overlap * 0.5;
          s.w0.y -= ny * overlap * 0.5;
          s.w1.x += nx * overlap * 0.5;
          s.w1.y += ny * overlap * 0.5;

          const b0 = now < s.w0.boostUntil ? 4.4 : 1.4;
          const b1 = now < s.w1.boostUntil ? 4.4 : 1.4;
          s.w1.vx += nx * b0;
          s.w1.vy += ny * b0;
          s.w0.vx -= nx * b1;
          s.w0.vy -= ny * b1;
          sound.tap();
        }

        // Check ring out
        const r0 = Math.hypot(s.w0.x - CX, s.w0.y - CY);
        const r1 = Math.hypot(s.w1.x - CX, s.w1.y - CY);
        if (r0 > RING_R || r1 > RING_R) {
          const winner: 0 | 1 = r1 >= r0 ? 0 : 1;
          s.scores = [
            s.scores[0] + (winner === 0 ? 1 : 0),
            s.scores[1] + (winner === 1 ? 1 : 0),
          ];
          setScores([...s.scores] as [number, number]);
          setBanner(`${players[winner].name} shoved rival out!`);
          if (winner === 0) sound.correct(3);
          else sound.wrong();

          if (s.scores[winner] >= targetWins) {
            finishedRef.current = true;
            sound.complete();
            const { headline, standings, winnerIndex } = rankScoresHeadline(
              players,
              s.scores,
              'bouts',
            );
            onComplete(
              buildPartyResult({
                headline,
                standings,
                roundsCompleted: s.scores[0] + s.scores[1],
                durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                summaryStatLabel: 'Bouts Won',
                summaryStatValue: `${s.scores[0]} – ${s.scores[1]}`,
                winnerIndex,
              }),
            );
          } else {
            resetMatch();
          }
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.fillStyle = '#F5EFE6';
        ctx.fillRect(0, 0, SIZE, SIZE);

        // Dohyo sand circle
        ctx.beginPath();
        ctx.arc(CX, CY, RING_R, 0, Math.PI * 2);
        ctx.fillStyle = '#E7D8C3';
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#92400E';
        ctx.stroke();

        // Starting shikiri lines
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(CX - 22, CY - 20);
        ctx.lineTo(CX + 22, CY - 20);
        ctx.moveTo(CX - 22, CY + 20);
        ctx.lineTo(CX + 22, CY + 20);
        ctx.stroke();

        const drawSumo = (
          w: { x: number; y: number; angle: number; boostUntil: number },
          color: string,
        ) => {
          ctx.save();
          ctx.translate(w.x, w.y);
          ctx.rotate(w.angle);
          if (now < w.boostUntil) {
            ctx.beginPath();
            ctx.arc(0, 0, WRESTLER_R + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(0, 0, WRESTLER_R, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          // Forward facing hands/eyes indicator
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.arc(14, -9, 5, 0, Math.PI * 2);
          ctx.arc(14, 9, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };

        drawSumo(s.w1, players[1].color);
        drawSumo(s.w0, players[0].color);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [aiPace, isAi, onComplete, players, targetWins, triggerPush]);

  return (
    <div className="game-stage">
      {!isAi && (
        <div className={`sumo-controls ${faceToFace ? 'flip-180' : ''}`}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onPointerDown={() => (stateRef.current.turnLeft1 = true)}
            onPointerUp={() => (stateRef.current.turnLeft1 = false)}
            onPointerLeave={() => (stateRef.current.turnLeft1 = false)}
          >
            ◀ P2
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ backgroundColor: players[1].color }}
            onClick={() => triggerPush(1)}
          >
            PUSH! (↑)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onPointerDown={() => (stateRef.current.turnRight1 = true)}
            onPointerUp={() => (stateRef.current.turnRight1 = false)}
            onPointerLeave={() => (stateRef.current.turnRight1 = false)}
          >
            P2 ▶
          </button>
        </div>
      )}

      <div className="game-banner">
        {banner} · <strong className="mono-num">{players[0].short} {scores[0]} – {scores[1]} {players[1].short}</strong>
      </div>

      <div className="arcade-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="arcade-canvas arcade-canvas-square"
          aria-label="Sumo Clash dohyo arena"
        />
      </div>

      <div className="sumo-controls">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onPointerDown={() => (stateRef.current.turnLeft0 = true)}
          onPointerUp={() => (stateRef.current.turnLeft0 = false)}
          onPointerLeave={() => (stateRef.current.turnLeft0 = false)}
        >
          ◀ P1 (A)
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ backgroundColor: players[0].color }}
          onClick={() => triggerPush(0)}
        >
          PUSH! (W)
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onPointerDown={() => (stateRef.current.turnRight0 = true)}
          onPointerUp={() => (stateRef.current.turnRight0 = false)}
          onPointerLeave={() => (stateRef.current.turnRight0 = false)}
        >
          P1 (D) ▶
        </button>
      </div>
    </div>
  );
}
