import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers, rankScoresHeadline } from './partyUtils';

export function PartyDotsBoxesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const boxesPerSide = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 4 : 3;
  const dots = boxesPerSide + 1;
  const totalBoxes = boxesPerSide * boxesPerSide;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(2);
  const [started, setStarted] = useState(false);
  const [turn, setTurn] = useState(0);
  const [scores, setScores] = useState<number[]>(() => Array(4).fill(0));
  const [hEdges, setHEdges] = useState<Record<string, number>>({});
  const [vEdges, setVEdges] = useState<Record<string, number>>({});
  const [owners, setOwners] = useState<Record<string, number>>({});

  const players = makePartyPlayers(playerCount);
  const claimedCount = Object.keys(owners).length;

  useEffect(() => {
    onHudChange({
      score: claimedCount,
      streak: 0,
      progressLabel: started
        ? `${players[turn].name}'s Turn · ${claimedCount}/${totalBoxes} boxes`
        : `${playerCount} Players Ready`,
      progressPercent: (claimedCount / totalBoxes) * 100,
      partyStatus: `${claimedCount}/${totalBoxes} boxes`,
    });
  }, [claimedCount, totalBoxes, started, turn, players, playerCount, onHudChange]);

  const handleEdgeClick = (kind: 'h' | 'v', r: number, c: number) => {
    if (finishedRef.current) return;
    const key = `${r}-${c}`;
    if (kind === 'h' && hEdges[key] !== undefined) return;
    if (kind === 'v' && vEdges[key] !== undefined) return;

    const nextH = kind === 'h' ? { ...hEdges, [key]: turn } : hEdges;
    const nextV = kind === 'v' ? { ...vEdges, [key]: turn } : vEdges;
    const nextOwners = { ...owners };
    let gained = 0;

    // Check every box to see if newly enclosed
    for (let br = 0; br < boxesPerSide; br += 1) {
      for (let bc = 0; bc < boxesPerSide; bc += 1) {
        const bKey = `${br}-${bc}`;
        if (nextOwners[bKey] !== undefined) continue;
        const closed =
          nextH[`${br}-${bc}`] !== undefined &&
          nextH[`${br + 1}-${bc}`] !== undefined &&
          nextV[`${br}-${bc}`] !== undefined &&
          nextV[`${br}-${bc + 1}`] !== undefined;
        if (closed) {
          nextOwners[bKey] = turn;
          gained += 1;
        }
      }
    }

    setHEdges(nextH);
    setVEdges(nextV);
    setOwners(nextOwners);

    const nextScores = [...scores];
    if (gained > 0) {
      nextScores[turn] += gained;
      setScores(nextScores);
      sound.correct(gained + 1);
    } else {
      sound.tap();
      setTurn((t) => (t + 1) % playerCount);
    }

    if (Object.keys(nextOwners).length >= totalBoxes) {
      finishedRef.current = true;
      window.setTimeout(() => {
        sound.complete();
        const { headline, standings } = rankScoresHeadline(
          players,
          nextScores.slice(0, playerCount),
          'boxes',
        );
        onComplete(
          buildPartyResult({
            headline,
            standings,
            roundsCompleted: totalBoxes,
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Total Boxes',
            summaryStatValue: `${totalBoxes}`,
          }),
        );
      }, 650);
    }
  };

  if (!started) {
    return (
      <div className="game-stage">
        <div className="game-banner">Select 2–4 local players for Dots &amp; Boxes</div>
        <div className="prompt-card party-setup-card">
          <span className="party-setup-label">Players</span>
          <div className="party-count-picker">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                className={`choice-btn mono-num ${playerCount === n ? 'party-count-active' : ''}`}
                onClick={() => {
                  sound.tap();
                  setPlayerCount(n);
                }}
              >
                {n}P
              </button>
            ))}
          </div>
          <p className="intro-hint">
            Tap dashed segments between dots. Completing a box claims it and gives you another turn!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              setStarted(true);
            }}
          >
            Start Board
          </button>
        </div>
      </div>
    );
  }

  const gap = 58;
  const pad = 26;
  const size = pad * 2 + boxesPerSide * gap;
  const activePlayer = players[turn];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`party-score-pill ${i === turn ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.short}</span>
            <strong className="mono-num">{scores[i]}</strong>
          </div>
        ))}
      </div>

      <div className="game-banner">
        <strong style={{ color: activePlayer.color }}>{activePlayer.name}&apos;s turn</strong> — tap any dashed edge
      </div>

      <div className="prompt-card">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: '100%', maxWidth: '280px', height: 'auto' }}
          role="group"
          aria-label="Dots and Boxes board"
        >
          {/* Claimed boxes */}
          {Array.from({ length: boxesPerSide }, (_, r) =>
            Array.from({ length: boxesPerSide }, (_, c) => {
              const owner = owners[`${r}-${c}`];
              if (owner === undefined) return null;
              const p = players[owner];
              return (
                <g key={`box-${r}-${c}`}>
                  <rect
                    x={pad + c * gap + 6}
                    y={pad + r * gap + 6}
                    width={gap - 12}
                    height={gap - 12}
                    rx="7"
                    fill={p.color}
                    fillOpacity="0.22"
                  />
                  <text
                    x={pad + c * gap + gap / 2}
                    y={pad + r * gap + gap / 2 + 5}
                    textAnchor="middle"
                    fill={p.color}
                    fontSize="13"
                    fontWeight="800"
                  >
                    {p.short}
                  </text>
                </g>
              );
            }),
          )}

          {/* Horizontal edges */}
          {Array.from({ length: dots }, (_, r) =>
            Array.from({ length: boxesPerSide }, (_, c) => {
              const owner = hEdges[`${r}-${c}`];
              const x1 = pad + c * gap;
              const y = pad + r * gap;
              return (
                <g
                  key={`h-${r}-${c}`}
                  onClick={() => handleEdgeClick('h', r, c)}
                  style={{ cursor: owner === undefined ? 'pointer' : 'default' }}
                >
                  <line
                    x1={x1 + 8}
                    y1={y}
                    x2={x1 + gap - 8}
                    y2={y}
                    stroke={owner !== undefined ? players[owner].color : 'var(--border-strong)'}
                    strokeWidth={owner !== undefined ? 6 : 3}
                    strokeDasharray={owner !== undefined ? undefined : '5 5'}
                    strokeLinecap="round"
                  />
                  <rect x={x1 + 6} y={y - 12} width={gap - 12} height={24} fill="transparent" />
                </g>
              );
            }),
          )}

          {/* Vertical edges */}
          {Array.from({ length: boxesPerSide }, (_, r) =>
            Array.from({ length: dots }, (_, c) => {
              const owner = vEdges[`${r}-${c}`];
              const x = pad + c * gap;
              const y1 = pad + r * gap;
              return (
                <g
                  key={`v-${r}-${c}`}
                  onClick={() => handleEdgeClick('v', r, c)}
                  style={{ cursor: owner === undefined ? 'pointer' : 'default' }}
                >
                  <line
                    x1={x}
                    y1={y1 + 8}
                    x2={x}
                    y2={y1 + gap - 8}
                    stroke={owner !== undefined ? players[owner].color : 'var(--border-strong)'}
                    strokeWidth={owner !== undefined ? 6 : 3}
                    strokeDasharray={owner !== undefined ? undefined : '5 5'}
                    strokeLinecap="round"
                  />
                  <rect x={x - 12} y={y1 + 6} width={24} height={gap - 12} fill="transparent" />
                </g>
              );
            }),
          )}

          {/* Corner dots */}
          {Array.from({ length: dots }, (_, r) =>
            Array.from({ length: dots }, (_, c) => (
              <circle
                key={`d-${r}-${c}`}
                cx={pad + c * gap}
                cy={pad + r * gap}
                r="5.5"
                fill="var(--text-primary)"
              />
            )),
          )}
        </svg>
      </div>
    </div>
  );
}
