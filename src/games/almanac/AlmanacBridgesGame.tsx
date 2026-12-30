import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface Island {
  id: number;
  r: number;
  c: number;
  target: number;
}

interface BridgeEdge {
  id: string;
  a: number;
  b: number;
  solutionCount: 0 | 1 | 2;
}

interface BridgeLevel {
  islands: Island[];
  edges: BridgeEdge[];
}

const LEVELS: BridgeLevel[] = [
  {
    islands: [
      { id: 0, r: 0, c: 0, target: 3 },
      { id: 1, r: 0, c: 4, target: 4 },
      { id: 2, r: 4, c: 0, target: 3 },
      { id: 3, r: 4, c: 2, target: 3 },
      { id: 4, r: 4, c: 4, target: 3 },
    ],
    edges: [
      { id: '0-1', a: 0, b: 1, solutionCount: 2 },
      { id: '0-2', a: 0, b: 2, solutionCount: 1 },
      { id: '1-4', a: 1, b: 4, solutionCount: 2 },
      { id: '2-3', a: 2, b: 3, solutionCount: 2 },
      { id: '3-4', a: 3, b: 4, solutionCount: 1 },
    ],
  },
  {
    islands: [
      { id: 0, r: 0, c: 0, target: 3 },
      { id: 1, r: 0, c: 2, target: 4 },
      { id: 2, r: 0, c: 4, target: 3 },
      { id: 3, r: 2, c: 0, target: 3 },
      { id: 4, r: 2, c: 2, target: 3 },
      { id: 5, r: 2, c: 4, target: 4 },
      { id: 6, r: 4, c: 0, target: 2 },
    ],
    edges: [
      { id: '0-1', a: 0, b: 1, solutionCount: 2 },
      { id: '1-2', a: 1, b: 2, solutionCount: 1 },
      { id: '0-3', a: 0, b: 3, solutionCount: 1 },
      { id: '1-4', a: 1, b: 4, solutionCount: 1 },
      { id: '2-5', a: 2, b: 5, solutionCount: 2 },
      { id: '3-4', a: 3, b: 4, solutionCount: 0 },
      { id: '4-5', a: 4, b: 5, solutionCount: 2 },
      { id: '3-6', a: 3, b: 6, solutionCount: 2 },
    ],
  },
  {
    islands: [
      { id: 0, r: 0, c: 0, target: 3 },
      { id: 1, r: 0, c: 2, target: 4 },
      { id: 2, r: 0, c: 4, target: 3 },
      { id: 3, r: 2, c: 0, target: 4 },
      { id: 4, r: 2, c: 2, target: 4 },
      { id: 5, r: 4, c: 0, target: 3 },
      { id: 6, r: 4, c: 2, target: 5 },
      { id: 7, r: 4, c: 4, target: 2 },
    ],
    edges: [
      { id: '0-1', a: 0, b: 1, solutionCount: 1 },
      { id: '1-2', a: 1, b: 2, solutionCount: 2 },
      { id: '0-3', a: 0, b: 3, solutionCount: 2 },
      { id: '1-4', a: 1, b: 4, solutionCount: 1 },
      { id: '2-7', a: 2, b: 7, solutionCount: 1 },
      { id: '3-4', a: 3, b: 4, solutionCount: 1 },
      { id: '3-5', a: 3, b: 5, solutionCount: 1 },
      { id: '4-6', a: 4, b: 6, solutionCount: 2 },
      { id: '5-6', a: 5, b: 6, solutionCount: 2 },
      { id: '6-7', a: 6, b: 7, solutionCount: 1 },
    ],
  },
];

function coord(v: number): number {
  return 38 + v * 56;
}

export function AlmanacBridgesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [counts, setCounts] = useState<Record<string, 0 | 1 | 2>>({});
  const [selectedIsland, setSelectedIsland] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const level = LEVELS[(boardNum - 1) % LEVELS.length];

  const degreeStats = useMemo(() => {
    const deg = new Map<number, number>();
    level.islands.forEach((isl) => deg.set(isl.id, 0));
    level.edges.forEach((e) => {
      const c = counts[e.id] ?? 0;
      deg.set(e.a, (deg.get(e.a) ?? 0) + c);
      deg.set(e.b, (deg.get(e.b) ?? 0) + c);
    });
    const satisfied = level.islands.filter((i) => (deg.get(i.id) ?? 0) === i.target).length;
    return { deg, satisfied };
  }, [counts, level]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Bridges ${boardNum}/${totalBoards} · ${degreeStats.satisfied}/${level.islands.length}`,
      progressPercent:
        ((boardNum - 1 + degreeStats.satisfied / level.islands.length) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, degreeStats.satisfied, level.islands.length, onHudChange]);

  const checkSolved = (nextCounts: Record<string, 0 | 1 | 2>) => {
    // 1. Check all island degrees match target
    const deg = new Map<number, number>();
    const adj = new Map<number, number[]>();
    level.islands.forEach((i) => {
      deg.set(i.id, 0);
      adj.set(i.id, []);
    });
    for (const e of level.edges) {
      const c = nextCounts[e.id] ?? 0;
      if (c > 0) {
        deg.set(e.a, (deg.get(e.a) ?? 0) + c);
        deg.set(e.b, (deg.get(e.b) ?? 0) + c);
        adj.get(e.a)!.push(e.b);
        adj.get(e.b)!.push(e.a);
      }
    }
    if (!level.islands.every((i) => deg.get(i.id) === i.target)) return;

    // 2. Check single connected archipelago
    const vis = new Set<number>([level.islands[0].id]);
    const q = [level.islands[0].id];
    while (q.length > 0) {
      const u = q.shift()!;
      for (const v of adj.get(u) ?? []) {
        if (!vis.has(v)) {
          vis.add(v);
          q.push(v);
        }
      }
    }
    if (vis.size !== level.islands.length) return;

    setSolvedBanner(true);
    const nextScore = score + Math.max(200, 380 - hintsUsed * 40);
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(60, 100 - hintsUsed * 10);
        const normalized = clampScore(
          (nextScore / (totalBoards * 380)) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'Archipelagos Linked',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        setBoardNum(boardNum + 1);
        setCounts({});
        setSelectedIsland(null);
        setSolvedBanner(false);
      }
    }, 650);
  };

  const cycleEdge = (edgeId: string) => {
    if (finishedRef.current || solvedBanner) return;
    const cur = counts[edgeId] ?? 0;
    const next = { ...counts, [edgeId]: ((cur + 1) % 3) as 0 | 1 | 2 };
    setCounts(next);
    sound.tap();
    checkSolved(next);
  };

  const handleIslandTap = (id: number) => {
    if (finishedRef.current || solvedBanner) return;
    if (selectedIsland === null) {
      sound.tap();
      setSelectedIsland(id);
      return;
    }
    if (selectedIsland === id) {
      setSelectedIsland(null);
      return;
    }
    const edge = level.edges.find(
      (e) =>
        (e.a === selectedIsland && e.b === id) || (e.b === selectedIsland && e.a === id),
    );
    if (edge) {
      cycleEdge(edge.id);
      setSelectedIsland(null);
    } else {
      sound.tap();
      setSelectedIsland(id);
    }
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    const wrong = level.edges.find((e) => (counts[e.id] ?? 0) !== e.solutionCount);
    if (!wrong) return;
    const next = { ...counts, [wrong.id]: wrong.solutionCount };
    setHintsUsed((h) => h + 1);
    setCounts(next);
    sound.pad(2);
    checkSolved(next);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>Archipelago Connected!</strong>
        ) : (
          <>Tap any dashed bridge lane (or 2 aligned islands) to cycle 0 → 1 → 2 bridges</>
        )}
      </div>

      <div className="almanac-board-card">
        <svg viewBox="0 0 300 300" className="almanac-network-svg" role="img" aria-label="Bridges island network">
          {/* Interactive bridge corridors */}
          {level.edges.map((e) => {
            const ia = level.islands[e.a];
            const ib = level.islands[e.b];
            const x1 = coord(ia.c);
            const y1 = coord(ia.r);
            const x2 = coord(ib.c);
            const y2 = coord(ib.r);
            const c = counts[e.id] ?? 0;
            const horiz = ia.r === ib.r;
            const dx = horiz ? 0 : 4.5;
            const dy = horiz ? 4.5 : 0;

            return (
              <g
                key={e.id}
                onClick={() => cycleEdge(e.id)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`Bridge between island ${e.a + 1} and ${e.b + 1}: ${c}`}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    cycleEdge(e.id);
                  }
                }}
              >
                {/* Wide invisible hit corridor */}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="24" />
                {c === 0 && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="var(--border-strong)"
                    strokeWidth="2"
                    strokeDasharray="4 6"
                  />
                )}
                {c === 1 && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#0369A1"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                )}
                {c === 2 && (
                  <>
                    <line
                      x1={x1 - dx}
                      y1={y1 - dy}
                      x2={x2 - dx}
                      y2={y2 - dy}
                      stroke="#0369A1"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    <line
                      x1={x1 + dx}
                      y1={y1 + dy}
                      x2={x2 + dx}
                      y2={y2 + dy}
                      stroke="#0369A1"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Island nodes */}
          {level.islands.map((isl) => {
            const x = coord(isl.c);
            const y = coord(isl.r);
            const cur = degreeStats.deg.get(isl.id) ?? 0;
            const ok = cur === isl.target;
            const over = cur > isl.target;
            const sel = selectedIsland === isl.id;

            return (
              <g
                key={isl.id}
                onClick={() => handleIslandTap(isl.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r="20"
                  fill={ok ? '#15803D' : over ? '#DC2626' : 'var(--bg-card)'}
                  stroke={sel ? '#D97706' : ok ? '#15803D' : over ? '#DC2626' : '#0369A1'}
                  strokeWidth={sel ? '3.5' : '2.4'}
                />
                <text
                  x={x}
                  y={y + 6}
                  textAnchor="middle"
                  fill={ok || over ? '#FFFFFF' : 'var(--text-primary)'}
                  fontSize="16"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  {isl.target}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setCounts({});
            setSelectedIsland(null);
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Clear
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint ({hintsUsed})
        </button>
      </div>
    </div>
  );
}
