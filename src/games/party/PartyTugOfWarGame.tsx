import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, rankScoresHeadline, TWO_PLAYERS } from './partyUtils';

export function PartyTugOfWarGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const roundsToWin = difficulty === 'casual' ? 1 : difficulty === 'intense' ? 3 : 2;
  const pullGoal = 12;
  const players = TWO_PLAYERS;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const [ropePos, setRopePos] = useState(0); // -pullGoal = P1 wins, +pullGoal = P2 wins
  const [frozen, setFrozen] = useState(false);
  const [betweenRounds, setBetweenRounds] = useState<string | null>(null);

  const winsRef = useRef(wins);
  winsRef.current = wins;
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const betweenRef = useRef(betweenRounds);
  betweenRef.current = betweenRounds;

  useEffect(() => {
    const leader = Math.max(wins[0], wins[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `Best of ${roundsToWin * 2 - 1} · P1 ${wins[0]} – ${wins[1]} P2`,
      progressPercent: (leader / roundsToWin) * 100,
      partyStatus: `P1 ${wins[0]} – ${wins[1]} P2`,
    });
  }, [wins, roundsToWin, onHudChange]);

  // Occasional surprise FREEZE twist during intense tug battles
  useEffect(() => {
    if (betweenRounds) return;
    const id = window.setInterval(() => {
      if (finishedRef.current || betweenRef.current) return;
      if (Math.random() < 0.35) {
        setFrozen(true);
        sound.wrong();
        window.setTimeout(() => setFrozen(false), 1200);
      }
    }, 3400);
    return () => window.clearInterval(id);
  }, [betweenRounds]);

  const handlePull = useCallback(
    (playerIdx: 0 | 1) => {
      if (finishedRef.current || betweenRef.current) return;
      sound.tap();

      // P1 pulls negative, P2 pulls positive; tapping during FREEZE knocks you backward by 2!
      const delta = frozenRef.current
        ? playerIdx === 0
          ? 2
          : -2
        : playerIdx === 0
          ? -1
          : 1;

      setRopePos((prev) => {
        const next = Math.max(-pullGoal, Math.min(pullGoal, prev + delta));
        if (next <= -pullGoal || next >= pullGoal) {
          const winner: 0 | 1 = next <= -pullGoal ? 0 : 1;
          const nextWins: [number, number] = [...winsRef.current] as [number, number];
          nextWins[winner] += 1;
          setWins(nextWins);
          setFrozen(false);
          sound.correct(4);

          if (nextWins[winner] >= roundsToWin) {
            finishedRef.current = true;
            setBetweenRounds(`${players[winner].name} takes the match!`);
            window.setTimeout(() => {
              sound.complete();
              const { headline, standings, winnerIndex } = rankScoresHeadline(players, nextWins, 'rounds');
              onComplete(
                buildPartyResult({
                  headline,
                  standings,
                  roundsCompleted: nextWins[0] + nextWins[1],
                  durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                  summaryStatLabel: 'Rounds Won',
                  summaryStatValue: `${nextWins[0]} – ${nextWins[1]}`,
                  winnerIndex,
                }),
              );
            }, 800);
          } else {
            setBetweenRounds(`${players[winner].name} wins the round! Get ready...`);
            window.setTimeout(() => {
              setRopePos(0);
              setBetweenRounds(null);
            }, 1250);
          }
        }
        return next;
      });
    },
    [onComplete, players, pullGoal, roundsToWin],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'a') handlePull(0);
      else if (k === 'l') handlePull(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePull]);

  const knotPct = ((ropePos + pullGoal) / (pullGoal * 2)) * 100;

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div key={p.id} className="party-score-pill" style={{ borderColor: p.color }}>
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.name}</span>
            <strong className="mono-num">{wins[i]}</strong>
          </div>
        ))}
      </div>

      <div className="party-split-arena">
        <button
          type="button"
          className="party-battle-pad"
          style={{ ['--pad-color' as string]: players[0].color }}
          onClick={() => handlePull(0)}
          disabled={Boolean(betweenRounds)}
        >
          <span className="party-pad-tag">PLAYER 1 · KEY [A]</span>
          <strong>{frozen ? 'FREEZE! STOP!' : 'PULL!'}</strong>
        </button>

        <div className={`party-rope-stage ${frozen ? 'party-rope-frozen' : ''}`}>
          <div className="party-rope-status">
            {betweenRounds
              ? betweenRounds
              : frozen
                ? 'FREEZE! Tapping knocks you back!'
                : 'Tap rapidly to pull the marker to your side!'}
          </div>
          <div className="party-rope-track" aria-label={`Rope position ${Math.round(knotPct)}%`}>
            <div className="party-rope-zone-p1" />
            <div className="party-rope-zone-p2" />
            <div className="party-rope-line" />
            <div className="party-rope-knot" style={{ left: `${knotPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="party-battle-pad"
          style={{ ['--pad-color' as string]: players[1].color }}
          onClick={() => handlePull(1)}
          disabled={Boolean(betweenRounds)}
        >
          <span className="party-pad-tag">PLAYER 2 · KEY [L]</span>
          <strong>{frozen ? 'FREEZE! STOP!' : 'PULL!'}</strong>
        </button>
      </div>
    </div>
  );
}
