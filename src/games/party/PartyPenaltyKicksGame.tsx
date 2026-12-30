import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

interface GoalZone {
  id: number;
  label: string;
  x: number;
  y: number;
}

const ZONES: GoalZone[] = [
  { id: 0, label: 'Top Left', x: 66, y: 54 },
  { id: 1, label: 'Center', x: 150, y: 58 },
  { id: 2, label: 'Top Right', x: 234, y: 54 },
  { id: 3, label: 'Low Left', x: 74, y: 112 },
  { id: 4, label: 'Low Right', x: 226, y: 112 },
];

type KickPhase = 'strike' | 'keeper' | 'reveal';

export function PartyPenaltyKicksGame({
  difficulty,
  opponentMode = '2p',
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const kicksPerPlayer = difficulty === 'casual' ? 3 : 5;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [kicksTaken, setKicksTaken] = useState<[number, number]>([0, 0]);
  const [striker, setStriker] = useState<0 | 1>(0);
  const [phase, setPhase] = useState<KickPhase>('strike');
  const [chosenShot, setChosenShot] = useState<number | null>(null);
  const [chosenDive, setChosenDive] = useState<number | null>(null);
  const [lastOutcome, setLastOutcome] = useState<string>('Striker: pick your target corner!');

  const keeper: 0 | 1 = striker === 0 ? 1 : 0;

  useEffect(() => {
    const totalDone = kicksTaken[0] + kicksTaken[1];
    onHudChange({
      score: Math.max(scores[0], scores[1]),
      streak: 0,
      progressLabel: `Kicks ${totalDone}/${kicksPerPlayer * 2} · ${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
      progressPercent: Math.min(100, (totalDone / (kicksPerPlayer * 2)) * 100),
      partyStatus: `${players[0].short} ${scores[0]} – ${scores[1]} ${players[1].short}`,
    });
  }, [scores, kicksTaken, kicksPerPlayer, players, onHudChange]);

  const resolveShot = (shotZone: number, diveZone: number) => {
    const saved = shotZone === diveZone;
    const nextScores: [number, number] = [...scores] as [number, number];
    if (!saved) nextScores[striker] += 1;

    const nextTaken: [number, number] = [...kicksTaken] as [number, number];
    nextTaken[striker] += 1;

    setChosenShot(shotZone);
    setChosenDive(diveZone);
    setScores(nextScores);
    setKicksTaken(nextTaken);
    setPhase('reveal');

    if (saved) {
      sound.wrong();
      setLastOutcome(`SAVED! ${players[keeper].name} read ${ZONES[diveZone].label}!`);
    } else {
      sound.correct(3);
      setLastOutcome(`GOAL!! ${players[striker].name} buried it in ${ZONES[shotZone].label}!`);
    }

    // Check shootout end (after equal kicks >= kicksPerPlayer, or mathematically decided)
    const equalKicks = nextTaken[0] === nextTaken[1];
    const p0Rem = Math.max(0, kicksPerPlayer - nextTaken[0]);
    const p1Rem = Math.max(0, kicksPerPlayer - nextTaken[1]);
    const decidedEarly =
      nextTaken[0] <= kicksPerPlayer &&
      nextTaken[1] <= kicksPerPlayer &&
      (nextScores[0] > nextScores[1] + p1Rem || nextScores[1] > nextScores[0] + p0Rem);
    const decidedSuddenDeath = equalKicks && nextTaken[0] >= kicksPerPlayer && nextScores[0] !== nextScores[1];

    if (decidedEarly || decidedSuddenDeath) {
      finishedRef.current = true;
      window.setTimeout(() => {
        sound.complete();
        const { headline, standings, winnerIndex } = rankScoresHeadline(
          players,
          nextScores,
          'goals',
        );
        onComplete(
          buildPartyResult({
            headline,
            standings,
            roundsCompleted: nextTaken[0] + nextTaken[1],
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Shootout',
            summaryStatValue: `${nextScores[0]} – ${nextScores[1]}`,
            winnerIndex,
          }),
        );
      }, 1150);
      return;
    }

    window.setTimeout(() => {
      if (finishedRef.current) return;
      const nextStriker: 0 | 1 = striker === 0 ? 1 : 0;
      setStriker(nextStriker);
      setChosenShot(null);
      setChosenDive(null);

      if (isAi && nextStriker === 1) {
        // AI shoots immediately — human picks keeper dive!
        setPhase('keeper');
        setLastOutcome('AI Bot is kicking — choose where to DIVE!');
      } else {
        setPhase('strike');
        setLastOutcome(`${players[nextStriker].name} (Striker): pick your target corner!`);
      }
    }, 1150);
  };

  const handleZoneTap = (zoneId: number) => {
    if (finishedRef.current || phase === 'reveal') return;
    sound.tap();

    if (isAi) {
      if (striker === 0) {
        // Human strikes, AI dives (higher difficulty slightly sharper read)
        const smartReadChance = difficulty === 'intense' ? 0.34 : difficulty === 'casual' ? 0.14 : 0.22;
        const aiDive =
          Math.random() < smartReadChance
            ? zoneId
            : Math.floor(Math.random() * ZONES.length);
        resolveShot(zoneId, aiDive);
      } else {
        // AI strikes, human dives
        const aiShot = Math.floor(Math.random() * ZONES.length);
        resolveShot(aiShot, zoneId);
      }
      return;
    }

    // 2P Pass/Secret Lock flow
    if (phase === 'strike') {
      setChosenShot(zoneId);
      setPhase('keeper');
      setLastOutcome(`Shot locked! ${players[keeper].name} (Keeper): pick where to DIVE!`);
    } else if (phase === 'keeper' && chosenShot !== null) {
      resolveShot(chosenShot, zoneId);
    }
  };

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, idx) => (
          <div
            key={p.id}
            className={`party-score-pill ${idx === striker ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>
              {p.name} ({idx === striker ? 'Striker' : 'Keeper'})
            </span>
            <strong className="mono-num">{scores[idx]}</strong>
          </div>
        ))}
      </div>

      <div className="game-banner">{lastOutcome}</div>

      <div className="penalty-pitch-card">
        <svg viewBox="0 0 300 185" className="penalty-goal-svg" role="img" aria-label="Soccer goal target zones">
          {/* Pitch grass */}
          <rect x="0" y="132" width="300" height="53" fill="#15803D" rx="8" />
          {/* Goal net */}
          <rect x="30" y="24" width="240" height="114" fill="rgba(255,255,255,0.08)" stroke="#FFFFFF" strokeWidth="6" rx="4" />
          {[70, 110, 150, 190, 230].map((x) => (
            <line key={x} x1={x} y1="24" x2={x} y2="138" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          ))}
          {[56, 88, 120].map((y) => (
            <line key={y} x1="30" y1={y} x2="270" y2={y} stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          ))}

          {/* Keeper glove indicator on reveal */}
          {phase === 'reveal' && chosenDive !== null && (
            <g>
              <circle
                cx={ZONES[chosenDive].x}
                cy={ZONES[chosenDive].y}
                r="22"
                fill={players[keeper].color}
                fillOpacity="0.88"
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text
                x={ZONES[chosenDive].x}
                y={ZONES[chosenDive].y + 4}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="800"
              >
                KEEP
              </text>
            </g>
          )}

          {/* Ball indicator on reveal */}
          {phase === 'reveal' && chosenShot !== null ? (
            <circle
              cx={ZONES[chosenShot].x + (chosenShot === chosenDive ? 10 : 0)}
              cy={ZONES[chosenShot].y}
              r="11"
              fill="#FFFFFF"
              stroke="#181715"
              strokeWidth="2.5"
            />
          ) : (
            <circle cx="150" cy="164" r="10" fill="#FFFFFF" stroke="#181715" strokeWidth="2" />
          )}

          {/* Interactive target reticles during selection */}
          {phase !== 'reveal' &&
            ZONES.map((z) => (
              <g
                key={z.id}
                onClick={() => handleZoneTap(z.id)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`${phase === 'strike' ? 'Shoot' : 'Dive'} ${z.label}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleZoneTap(z.id);
                  }
                }}
              >
                <circle
                  cx={z.x}
                  cy={z.y}
                  r="20"
                  fill={phase === 'strike' ? 'rgba(63, 81, 181, 0.35)' : 'rgba(219, 39, 119, 0.35)'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <text
                  x={z.x}
                  y={z.y + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="9"
                  fontWeight="800"
                >
                  {z.label.replace('Top ', 'T-').replace('Low ', 'L-')}
                </text>
              </g>
            ))}
        </svg>
      </div>
    </div>
  );
}
