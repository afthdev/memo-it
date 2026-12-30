import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface AtomNode {
  id: number;
  x: number;
  y: number;
  valence: number;
  symbol: string;
}

interface AtomBond {
  id: string;
  a: number;
  b: number;
  solution: 0 | 1 | 2;
}

interface MoleculeLevel {
  name: string;
  nodes: AtomNode[];
  bonds: AtomBond[];
}

const MOLECULES: MoleculeLevel[] = [
  {
    name: 'Hexa Ring',
    nodes: [
      { id: 0, x: 95, y: 65, valence: 3, symbol: 'N' },
      { id: 1, x: 205, y: 65, valence: 3, symbol: 'N' },
      { id: 2, x: 255, y: 150, valence: 2, symbol: 'O' },
      { id: 3, x: 205, y: 235, valence: 3, symbol: 'N' },
      { id: 4, x: 95, y: 235, valence: 3, symbol: 'N' },
      { id: 5, x: 45, y: 150, valence: 2, symbol: 'O' },
    ],
    bonds: [
      { id: '0-1', a: 0, b: 1, solution: 2 },
      { id: '1-2', a: 1, b: 2, solution: 1 },
      { id: '2-3', a: 2, b: 3, solution: 1 },
      { id: '3-4', a: 3, b: 4, solution: 2 },
      { id: '4-5', a: 4, b: 5, solution: 1 },
      { id: '5-0', a: 5, b: 0, solution: 1 },
    ],
  },
  {
    name: 'Carbon Core',
    nodes: [
      { id: 0, x: 150, y: 150, valence: 4, symbol: 'C' },
      { id: 1, x: 150, y: 55, valence: 2, symbol: 'O' },
      { id: 2, x: 245, y: 150, valence: 3, symbol: 'N' },
      { id: 3, x: 150, y: 245, valence: 2, symbol: 'O' },
      { id: 4, x: 55, y: 150, valence: 3, symbol: 'N' },
      { id: 5, x: 245, y: 55, valence: 2, symbol: 'O' },
      { id: 6, x: 55, y: 245, valence: 2, symbol: 'O' },
    ],
    bonds: [
      { id: '0-1', a: 0, b: 1, solution: 1 },
      { id: '0-2', a: 0, b: 2, solution: 1 },
      { id: '0-3', a: 0, b: 3, solution: 1 },
      { id: '0-4', a: 0, b: 4, solution: 1 },
      { id: '1-5', a: 1, b: 5, solution: 1 },
      { id: '2-5', a: 2, b: 5, solution: 1 },
      { id: '2-3', a: 2, b: 3, solution: 1 },
      { id: '3-6', a: 3, b: 6, solution: 0 },
      { id: '4-6', a: 4, b: 6, solution: 2 },
    ],
  },
  {
    name: 'Prism Lattice',
    nodes: [
      { id: 0, x: 70, y: 70, valence: 3, symbol: 'N' },
      { id: 1, x: 150, y: 70, valence: 4, symbol: 'C' },
      { id: 2, x: 230, y: 70, valence: 2, symbol: 'O' },
      { id: 3, x: 70, y: 155, valence: 4, symbol: 'C' },
      { id: 4, x: 150, y: 155, valence: 4, symbol: 'C' },
      { id: 5, x: 230, y: 155, valence: 3, symbol: 'N' },
      { id: 6, x: 150, y: 240, valence: 2, symbol: 'O' },
    ],
    bonds: [
      { id: '0-1', a: 0, b: 1, solution: 2 },
      { id: '1-2', a: 1, b: 2, solution: 1 },
      { id: '0-3', a: 0, b: 3, solution: 1 },
      { id: '1-4', a: 1, b: 4, solution: 1 },
      { id: '2-5', a: 2, b: 5, solution: 1 },
      { id: '3-4', a: 3, b: 4, solution: 2 },
      { id: '4-5', a: 4, b: 5, solution: 1 },
      { id: '3-6', a: 3, b: 6, solution: 1 },
      { id: '5-6', a: 5, b: 6, solution: 1 },
    ],
  },
];

export function AlmanacAtomsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [bonds, setBonds] = useState<Record<string, 0 | 1 | 2>>({});
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const molecule = MOLECULES[(boardNum - 1) % MOLECULES.length];

  const valences = useMemo(() => {
    const cur = new Map<number, number>();
    molecule.nodes.forEach((n) => cur.set(n.id, 0));
    molecule.bonds.forEach((b) => {
      const c = bonds[b.id] ?? 0;
      cur.set(b.a, (cur.get(b.a) ?? 0) + c);
      cur.set(b.b, (cur.get(b.b) ?? 0) + c);
    });
    const matched = molecule.nodes.filter((n) => cur.get(n.id) === n.valence).length;
    return { cur, matched };
  }, [bonds, molecule]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Atoms ${boardNum}/${totalBoards} · ${valences.matched}/${molecule.nodes.length}`,
      progressPercent:
        ((boardNum - 1 + valences.matched / molecule.nodes.length) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, valences.matched, molecule.nodes.length, onHudChange]);

  const checkSolved = (nextBonds: Record<string, 0 | 1 | 2>) => {
    const cur = new Map<number, number>();
    const adj = new Map<number, number[]>();
    molecule.nodes.forEach((n) => {
      cur.set(n.id, 0);
      adj.set(n.id, []);
    });
    for (const b of molecule.bonds) {
      const c = nextBonds[b.id] ?? 0;
      if (c > 0) {
        cur.set(b.a, (cur.get(b.a) ?? 0) + c);
        cur.set(b.b, (cur.get(b.b) ?? 0) + c);
        adj.get(b.a)!.push(b.b);
        adj.get(b.b)!.push(b.a);
      }
    }
    if (!molecule.nodes.every((n) => cur.get(n.id) === n.valence)) return;

    // Must form 1 connected molecule
    const vis = new Set<number>([molecule.nodes[0].id]);
    const q = [molecule.nodes[0].id];
    while (q.length > 0) {
      const u = q.shift()!;
      for (const v of adj.get(u) ?? []) {
        if (!vis.has(v)) {
          vis.add(v);
          q.push(v);
        }
      }
    }
    if (vis.size !== molecule.nodes.length) return;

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
          summaryStatLabel: 'Molecules Balanced',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        setBoardNum(boardNum + 1);
        setBonds({});
        setSolvedBanner(false);
      }
    }, 650);
  };

  const toggleBond = (bondId: string) => {
    if (finishedRef.current || solvedBanner) return;
    const cur = bonds[bondId] ?? 0;
    const next = { ...bonds, [bondId]: ((cur + 1) % 3) as 0 | 1 | 2 };
    setBonds(next);
    sound.tap();
    checkSolved(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    const wrong = molecule.bonds.find((b) => (bonds[b.id] ?? 0) !== b.solution);
    if (!wrong) return;
    const next = { ...bonds, [wrong.id]: wrong.solution };
    setHintsUsed((h) => h + 1);
    setBonds(next);
    sound.pad(2);
    checkSolved(next);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>{molecule.name} Stabilized!</strong>
        ) : (
          <>
            <strong>{molecule.name}</strong> — tap dashed links to cycle 0 → 1 → 2 bonds until every atom balances
          </>
        )}
      </div>

      <div className="almanac-board-card">
        <svg viewBox="0 0 300 300" className="almanac-network-svg" role="img" aria-label={`Molecule ${molecule.name}`}>
          {molecule.bonds.map((b) => {
            const na = molecule.nodes[b.a];
            const nb = molecule.nodes[b.b];
            const c = bonds[b.id] ?? 0;
            const dx = nb.x - na.x;
            const dy = nb.y - na.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 4.5;
            const ny = (dx / len) * 4.5;

            return (
              <g
                key={b.id}
                onClick={() => toggleBond(b.id)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`Bond ${b.id}: ${c}`}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    toggleBond(b.id);
                  }
                }}
              >
                <line x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke="transparent" strokeWidth="24" />
                {c === 0 && (
                  <line
                    x1={na.x}
                    y1={na.y}
                    x2={nb.x}
                    y2={nb.y}
                    stroke="var(--border-strong)"
                    strokeWidth="2.2"
                    strokeDasharray="4 6"
                  />
                )}
                {c === 1 && (
                  <line
                    x1={na.x}
                    y1={na.y}
                    x2={nb.x}
                    y2={nb.y}
                    stroke="#7E22CE"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                  />
                )}
                {c === 2 && (
                  <>
                    <line
                      x1={na.x + nx}
                      y1={na.y + ny}
                      x2={nb.x + nx}
                      y2={nb.y + ny}
                      stroke="#7E22CE"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1={na.x - nx}
                      y1={na.y - ny}
                      x2={nb.x - nx}
                      y2={nb.y - ny}
                      stroke="#7E22CE"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>
            );
          })}

          {molecule.nodes.map((node) => {
            const cur = valences.cur.get(node.id) ?? 0;
            const ok = cur === node.valence;
            const over = cur > node.valence;
            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="23"
                  fill={ok ? '#15803D' : over ? '#DC2626' : 'var(--bg-card)'}
                  stroke={ok ? '#15803D' : over ? '#DC2626' : '#7E22CE'}
                  strokeWidth="2.6"
                />
                <text
                  x={node.x}
                  y={node.y + 1}
                  textAnchor="middle"
                  fill={ok || over ? '#FFFFFF' : 'var(--text-primary)'}
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.symbol}·{node.valence}
                </text>
                <text
                  x={node.x}
                  y={node.y + 14}
                  textAnchor="middle"
                  fill={ok || over ? 'rgba(255,255,255,0.85)' : 'var(--text-muted)'}
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {cur}/{node.valence}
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
            setBonds({});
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
