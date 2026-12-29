import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface Orb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

type Phase = 'highlight' | 'moving' | 'pick' | 'feedback';

const ARENA_W = 340;
const ARENA_H = 240;
const ORB_R = 17;

function spawnOrbs(total: number, targetCount: number, speed: number): Orb[] {
  const orbs: Orb[] = [];
  for (let i = 0; i < total; i += 1) {
    let x = 40 + Math.random() * (ARENA_W - 80);
    let y = 40 + Math.random() * (ARENA_H - 80);
    for (let tries = 0; tries < 25; tries += 1) {
      const tooClose = orbs.some((o) => Math.hypot(o.x - x, o.y - y) < ORB_R * 2.7);
      if (!tooClose) break;
      x = 36 + Math.random() * (ARENA_W - 72);
      y = 36 + Math.random() * (ARENA_H - 72);
    }
    const angle = Math.random() * Math.PI * 2;
    orbs.push({
      id: i,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      isTarget: i < targetCount,
    });
  }
  return orbs;
}

export function OrbitTrackGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxRounds = 6;
  const maxLives = 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const getRoundSpec = useCallback(
    (roundNum: number) => {
      const bonus = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
      const targets = Math.max(2, Math.min(4, 2 + Math.floor((roundNum - 1) / 2) + (bonus > 0 ? 1 : 0)));
      const total = Math.max(6, Math.min(10, targets + 4 + Math.floor(roundNum / 2)));
      const speed = 1.45 + roundNum * 0.25 + (difficulty === 'intense' ? 0.45 : difficulty === 'casual' ? -0.3 : 0);
      return { total, targets, speed };
    },
    [difficulty],
  );

  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctPicks, setCorrectPicks] = useState(0);
  const [totalPicks, setTotalPicks] = useState(0);
  const [cleared, setCleared] = useState(0);

  const [phase, setPhase] = useState<Phase>('highlight');
  const [orbs, setOrbs] = useState<Orb[]>(() => {
    const spec = getRoundSpec(1);
    return spawnOrbs(spec.total, spec.targets, spec.speed);
  });
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);

  const targetCount = orbs.filter((o) => o.isTarget).length;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Orbit ${round}/${maxRounds}`,
      progressPercent: ((round - 1) / maxRounds) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, round, lives, onHudChange]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Phase 1: Highlight -> Phase 2: Moving -> Phase 3: Pick
  useEffect(() => {
    if (phase === 'highlight') {
      timerRef.current = window.setTimeout(() => {
        setPhase('moving');
      }, 1700);
      return () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }

    if (phase === 'moving') {
      const moveStart = performance.now();
      const moveDuration = 3100;

      const step = (now: number) => {
        setOrbs((prev) => {
          const next = prev.map((o) => ({ ...o }));
          for (const o of next) {
            o.x += o.vx;
            o.y += o.vy;
            if (o.x < ORB_R + 6) {
              o.x = ORB_R + 6;
              o.vx = Math.abs(o.vx);
            } else if (o.x > ARENA_W - ORB_R - 6) {
              o.x = ARENA_W - ORB_R - 6;
              o.vx = -Math.abs(o.vx);
            }
            if (o.y < ORB_R + 6) {
              o.y = ORB_R + 6;
              o.vy = Math.abs(o.vy);
            } else if (o.y > ARENA_H - ORB_R - 6) {
              o.y = ARENA_H - ORB_R - 6;
              o.vy = -Math.abs(o.vy);
            }
          }
          // Soft elastic separation so orbs stay readable
          for (let i = 0; i < next.length; i += 1) {
            for (let j = i + 1; j < next.length; j += 1) {
              const dx = next[j].x - next[i].x;
              const dy = next[j].y - next[i].y;
              const dist = Math.hypot(dx, dy);
              const minDist = ORB_R * 2.15;
              if (dist > 0 && dist < minDist) {
                const nx = dx / dist;
                const ny = dy / dist;
                const push = (minDist - dist) * 0.5;
                next[i].x -= nx * push;
                next[i].y -= ny * push;
                next[j].x += nx * push;
                next[j].y += ny * push;
                [next[i].vx, next[j].vx] = [next[j].vx, next[i].vx];
                [next[i].vy, next[j].vy] = [next[j].vy, next[i].vy];
              }
            }
          }
          return next;
        });

        if (now - moveStart < moveDuration) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          setPhase('pick');
          sound.tap();
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
      return () => {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      };
    }
    return undefined;
  }, [phase]);

  const finishGame = (
    finalScore: number,
    finalCorrect: number,
    finalTotal: number,
    finalBest: number,
    finalCleared: number,
  ) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sound.complete();
    const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
    const normalized = clampScore(
      (finalScore / 1200) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
    );
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBest,
      roundsCompleted: finalCleared,
      summaryStatLabel: 'Orbits Cleared',
      summaryStatValue: `${finalCleared}/${maxRounds}`,
    });
  };

  const launchRound = (nextRound: number) => {
    const spec = getRoundSpec(nextRound);
    setRound(nextRound);
    setOrbs(spawnOrbs(spec.total, spec.targets, spec.speed));
    setPickedIds([]);
    setWrongId(null);
    setPhase('highlight');
  };

  const handleOrbTap = (orb: Orb) => {
    if (phase !== 'pick' || pickedIds.includes(orb.id) || finishedRef.current) return;
    const nextTotal = totalPicks + 1;
    setTotalPicks(nextTotal);

    if (orb.isTarget) {
      const nextPicked = [...pickedIds, orb.id];
      const nextCorrect = correctPicks + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setPickedIds(nextPicked);
      setCorrectPicks(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextPicked.length === targetCount) {
        const nextScore = score + 140 + round * 30;
        const nextCleared = cleared + 1;
        setScore(nextScore);
        setCleared(nextCleared);
        setPhase('feedback');

        timerRef.current = window.setTimeout(() => {
          if (round >= maxRounds) {
            finishGame(nextScore, nextCorrect, nextTotal, nextBest, nextCleared);
          } else {
            launchRound(round + 1);
          }
        }, 650);
      }
    } else {
      sound.wrong();
      setWrongId(orb.id);
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('feedback');

      timerRef.current = window.setTimeout(() => {
        if (nextLives <= 0) {
          finishGame(score, correctPicks, nextTotal, bestStreak, cleared);
        } else {
          launchRound(round);
        }
      }, 900);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'highlight'
          ? `Lock onto the ${targetCount} emerald target orbs...`
          : phase === 'moving'
            ? 'Track the targets as they glide...'
            : phase === 'pick'
              ? `Tap all ${targetCount - pickedIds.length} remaining target orbs`
              : wrongId !== null
                ? 'Missed target — revealing true positions'
                : 'Perfect tracking! Next orbit'}
      </div>

      <div className="orbit-arena-wrap">
        <svg viewBox={`0 0 ${ARENA_W} ${ARENA_H}`} className="orbit-arena-svg" role="group" aria-label="Moving target tracking arena">
          {/* Subtle coordinate lines */}
          <line x1={ARENA_W / 2} y1="10" x2={ARENA_W / 2} y2={ARENA_H - 10} stroke="var(--border-subtle)" strokeDasharray="4 4" />
          <line x1="10" y1={ARENA_H / 2} x2={ARENA_W - 10} y2={ARENA_H / 2} stroke="var(--border-subtle)" strokeDasharray="4 4" />

          {orbs.map((orb) => {
            const isPicked = pickedIds.includes(orb.id);
            const isWrong = wrongId === orb.id;
            const showTarget =
              (phase === 'highlight' && orb.isTarget) ||
              isPicked ||
              (phase === 'feedback' && orb.isTarget);

            const fill = isWrong
              ? '#DC2626'
              : showTarget
                ? '#15803D'
                : 'var(--text-secondary)';

            return (
              <g
                key={orb.id}
                transform={`translate(${orb.x.toFixed(1)}, ${orb.y.toFixed(1)})`}
                onClick={() => handleOrbTap(orb)}
                className={phase === 'pick' ? 'orbit-orb-clickable' : ''}
                role="button"
                tabIndex={phase === 'pick' ? 0 : -1}
                aria-label={`Orb ${orb.id + 1}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOrbTap(orb);
                  }
                }}
              >
                {showTarget && (
                  <circle r={ORB_R + 5} fill="none" stroke="#15803D" strokeOpacity="0.35" strokeWidth="2.5" />
                )}
                <circle r={ORB_R} fill={fill} stroke="var(--bg-card)" strokeWidth="2.2" />
                <circle cx="-4" cy="-4" r="4" fill="#FFFFFF" fillOpacity="0.32" />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
