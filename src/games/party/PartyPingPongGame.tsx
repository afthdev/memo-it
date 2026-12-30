import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

const W = 300;
const H = 410;
const PADDLE_W = 72;
const PADDLE_H = 12;
const BALL_R = 8;

export function PartyPingPongGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const targetPts = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 7 : 5;
  const aiSpeed = difficulty === 'casual' ? 3.0 : difficulty === 'intense' ? 5.6 : 4.3;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [rallies, setRallies] = useState(0);

  const stateRef = useRef({
    p0x: W / 2, // Bottom (P1)
    p1x: W / 2, // Top (P2 / AI)
    ball: { x: W / 2, y: H / 2, vx: 2.6, vy: 3.4 },
    scores: [0, 0] as [number, number],
    rally: 0,
    pauseUntil: performance.now() + 500,
    keys: new Set<string>(),
    pointers: new Map<number, { side: 0 | 1; x: number }>(),
  });

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: rallies,
      progressLabel: `First to ${targetPts} · ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
      progressPercent: (leader / targetPts) * 100,
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, rallies, targetPts, players, onHudChange]);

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

    const serve = (towardBottom: boolean) => {
      const s = stateRef.current;
      s.ball = {
        x: W / 2,
        y: H / 2,
        vx: (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 1.4),
        vy: towardBottom ? 3.5 : -3.5,
      };
      s.rally = 0;
      setRallies(0);
      s.pauseUntil = performance.now() + 550;
    };

    const tick = (now: number) => {
      const s = stateRef.current;
      if (!finishedRef.current) {
        const spd = 6;
        if (s.keys.has('a') || (isAi && s.keys.has('arrowleft'))) s.p0x -= spd;
        if (s.keys.has('d') || (isAi && s.keys.has('arrowright'))) s.p0x += spd;
        if (!isAi) {
          if (s.keys.has('arrowleft')) s.p1x -= spd;
          if (s.keys.has('arrowright')) s.p1x += spd;
        }

        for (const pt of s.pointers.values()) {
          if (pt.side === 0) s.p0x += (pt.x - s.p0x) * 0.6;
          else if (!isAi) s.p1x += (pt.x - s.p1x) * 0.6;
        }

        if (isAi) {
          const target = s.ball.vy < 0 ? s.ball.x : W / 2;
          const dx = target - s.p1x;
          s.p1x += Math.sign(dx) * Math.min(Math.abs(dx), aiSpeed);
        }

        s.p0x = Math.max(PADDLE_W / 2 + 6, Math.min(W - PADDLE_W / 2 - 6, s.p0x));
        s.p1x = Math.max(PADDLE_W / 2 + 6, Math.min(W - PADDLE_W / 2 - 6, s.p1x));

        if (now >= s.pauseUntil) {
          s.ball.x += s.ball.vx;
          s.ball.y += s.ball.vy;

          if (s.ball.x < BALL_R + 4) {
            s.ball.x = BALL_R + 4;
            s.ball.vx = Math.abs(s.ball.vx);
            sound.tap();
          } else if (s.ball.x > W - BALL_R - 4) {
            s.ball.x = W - BALL_R - 4;
            s.ball.vx = -Math.abs(s.ball.vx);
            sound.tap();
          }

          // Bottom paddle collision (P1)
          const p0Y = H - 28;
          if (
            s.ball.vy > 0 &&
            s.ball.y + BALL_R >= p0Y - PADDLE_H / 2 &&
            s.ball.y - BALL_R <= p0Y + PADDLE_H / 2 &&
            Math.abs(s.ball.x - s.p0x) <= PADDLE_W / 2 + BALL_R
          ) {
            const rel = (s.ball.x - s.p0x) / (PADDLE_W / 2);
            const nextVy = -Math.min(8.4, Math.abs(s.ball.vy) * 1.055 + 0.12);
            s.ball.vy = nextVy;
            s.ball.vx = Math.max(-7, Math.min(7, rel * 5.6 + s.ball.vx * 0.25));
            s.ball.y = p0Y - PADDLE_H / 2 - BALL_R - 0.5;
            s.rally += 1;
            setRallies(s.rally);
            sound.pad(1);
          }

          // Top paddle collision (P2 / AI)
          const p1Y = 28;
          if (
            s.ball.vy < 0 &&
            s.ball.y - BALL_R <= p1Y + PADDLE_H / 2 &&
            s.ball.y + BALL_R >= p1Y - PADDLE_H / 2 &&
            Math.abs(s.ball.x - s.p1x) <= PADDLE_W / 2 + BALL_R
          ) {
            const rel = (s.ball.x - s.p1x) / (PADDLE_W / 2);
            const nextVy = Math.min(8.4, Math.abs(s.ball.vy) * 1.055 + 0.12);
            s.ball.vy = nextVy;
            s.ball.vx = Math.max(-7, Math.min(7, rel * 5.6 + s.ball.vx * 0.25));
            s.ball.y = p1Y + PADDLE_H / 2 + BALL_R + 0.5;
            s.rally += 1;
            setRallies(s.rally);
            sound.pad(2);
          }

          // Scoring
          if (s.ball.y < -BALL_R || s.ball.y > H + BALL_R) {
            const scorer: 0 | 1 = s.ball.y < 0 ? 0 : 1;
            s.scores = [
              s.scores[0] + (scorer === 0 ? 1 : 0),
              s.scores[1] + (scorer === 1 ? 1 : 0),
            ];
            setScores([...s.scores] as [number, number]);
            if (scorer === 0) sound.correct(2);
            else sound.wrong();

            if (s.scores[scorer] >= targetPts) {
              finishedRef.current = true;
              sound.complete();
              const { headline, standings, winnerIndex } = rankScoresHeadline(
                players,
                s.scores,
                'pts',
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
              serve(scorer === 1);
            }
          }
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        // Table tennis court green
        ctx.fillStyle = '#0B3B2E';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 3;
        ctx.strokeRect(6, 6, W - 12, H - 12);

        // Center divider & net
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(6, H / 2);
        ctx.lineTo(W - 6, H / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Top paddle (P2/AI)
        ctx.fillStyle = players[1].color;
        ctx.fillRect(s.p1x - PADDLE_W / 2, 28 - PADDLE_H / 2, PADDLE_W, PADDLE_H);

        // Bottom paddle (P1)
        ctx.fillStyle = players[0].color;
        ctx.fillRect(s.p0x - PADDLE_W / 2, H - 28 - PADDLE_H / 2, PADDLE_W, PADDLE_H);

        // Ball
        ctx.beginPath();
        ctx.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [aiSpeed, isAi, onComplete, players, targetPts]);

  const mapPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * H,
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

      <div className="game-banner">
        {isAi
          ? `Slide bottom paddle (or A/D / Arrows) · Rally: ${rallies}`
          : `Slide on your half (A/D vs Left/Right) · Rally: ${rallies}`}
      </div>

      <div className="arcade-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="arcade-canvas"
          onPointerDown={(e) => {
            const { x, y } = mapPointer(e);
            const side: 0 | 1 = isAi ? 0 : y >= H / 2 ? 0 : 1;
            stateRef.current.pointers.set(e.pointerId, { side, x });
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const ex = stateRef.current.pointers.get(e.pointerId);
            if (!ex) return;
            const { x } = mapPointer(e);
            stateRef.current.pointers.set(e.pointerId, { side: ex.side, x });
          }}
          onPointerUp={(e) => stateRef.current.pointers.delete(e.pointerId)}
          onPointerCancel={(e) => stateRef.current.pointers.delete(e.pointerId)}
          aria-label="Ping Pong court"
        />
      </div>
    </div>
  );
}
