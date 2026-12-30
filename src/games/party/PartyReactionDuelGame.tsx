import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster, rankScoresHeadline } from './partyUtils';

type SignalPhase = 'ready' | 'wait' | 'decoy' | 'go' | 'result';

export function PartyReactionDuelGame({
  difficulty,
  opponentMode = '2p',
  faceToFace = false,
  onComplete,
  onHudChange,
}: ActiveGameProps) {
  const isAi = opponentMode === 'ai';
  const targetWins = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 7 : 5;
  const players = makeTwoPlayerRoster(isAi);
  const startTimeRef = useRef(Date.now());
  const goTimeRef = useRef(0);
  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [phase, setPhase] = useState<SignalPhase>('wait');
  const [banner, setBanner] = useState('Wait for EMERALD GO — do NOT jump early!');
  const [roundNum, setRoundNum] = useState(1);

  const scoresRef = useRef(scores);
  scoresRef.current = scores;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const scheduleNextSignal = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setPhase('wait');
    setBanner('Hands ready... wait for EMERALD GO!');
    const delay = 1100 + Math.floor(Math.random() * 1900);
    const shouldDecoy = Math.random() < 0.32;

    timerRef.current = window.setTimeout(() => {
      if (finishedRef.current) return;
      if (shouldDecoy) {
        setPhase('decoy');
        setBanner('DECOY! Hold back!');
        sound.tap();
        timerRef.current = window.setTimeout(() => {
          if (finishedRef.current) return;
          setPhase('wait');
          setBanner('Good discipline... stay ready!');
          timerRef.current = window.setTimeout(() => {
            if (finishedRef.current) return;
            goTimeRef.current = performance.now();
            setPhase('go');
            setBanner('GO!! SLAM NOW!');
            sound.pad(2);
          }, 700 + Math.floor(Math.random() * 1100));
        }, 720);
      } else {
        goTimeRef.current = performance.now();
        setPhase('go');
        setBanner('GO!! SLAM NOW!');
        sound.pad(2);
      }
    }, delay);
  }, []);

  useEffect(() => {
    scheduleNextSignal();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [scheduleNextSignal]);

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `First to ${targetWins} · P1 ${scores[0]} – ${scores[1]} P2`,
      progressPercent: (leader / targetWins) * 100,
      partyStatus: `P1 ${scores[0]} – ${scores[1]} P2`,
    });
  }, [scores, targetWins, onHudChange]);

  const handleSlam = useCallback(
    (playerIdx: 0 | 1) => {
      if (finishedRef.current) return;
      const curPhase = phaseRef.current;
      if (curPhase === 'result' || curPhase === 'ready') return;

      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      const otherIdx: 0 | 1 = playerIdx === 0 ? 1 : 0;
      let winnerIdx: 0 | 1 = playerIdx;
      let msg = '';

      if (curPhase === 'go') {
        const ms = Math.max(1, Math.round(performance.now() - goTimeRef.current));
        winnerIdx = playerIdx;
        msg = `${players[playerIdx].name} struck first in ${ms}ms! (+1)`;
        sound.correct(3);
      } else {
        winnerIdx = otherIdx;
        msg = `${players[playerIdx].name} jumped early! Point to ${players[otherIdx].name}!`;
        sound.wrong();
      }

      const nextScores: [number, number] = [...scoresRef.current] as [number, number];
      nextScores[winnerIdx] += 1;
      setScores(nextScores);
      setPhase('result');
      setBanner(msg);

      if (nextScores[winnerIdx] >= targetWins) {
        finishedRef.current = true;
        window.setTimeout(() => {
          sound.complete();
          const { headline, standings, winnerIndex } = rankScoresHeadline(players, nextScores, 'wins');
          onComplete(
            buildPartyResult({
              headline,
              standings,
              roundsCompleted: roundNum,
              durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
              summaryStatLabel: 'Final Score',
              summaryStatValue: `${nextScores[0]} – ${nextScores[1]}`,
              winnerIndex,
            }),
          );
        }, 750);
      } else {
        setRoundNum((r) => r + 1);
        timerRef.current = window.setTimeout(scheduleNextSignal, 1150);
      }
    },
    [onComplete, players, roundNum, scheduleNextSignal, targetWins],
  );

  useEffect(() => {
    if (!isAi || phase !== 'go' || finishedRef.current) return;
    const baseMs = difficulty === 'casual' ? 420 : difficulty === 'intense' ? 235 : 315;
    const jitter = Math.floor(Math.random() * 140);
    aiTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current === 'go' && !finishedRef.current) {
        handleSlam(1);
      }
    }, baseMs + jitter);
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [difficulty, handleSlam, isAi, phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'a') handleSlam(0);
      else if (k === 'l' && !isAi) handleSlam(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSlam, isAi]);

  const beaconColor =
    phase === 'go' ? '#15803D' : phase === 'decoy' ? '#DC2626' : '#D97706';

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div key={p.id} className="party-score-pill" style={{ borderColor: p.color }}>
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.name}</span>
            <strong className="mono-num">{scores[i]}</strong>
          </div>
        ))}
      </div>

      <div className="party-split-arena">
        <button
          type="button"
          className={`party-battle-pad ${faceToFace && !isAi ? 'flip-180' : ''}`}
          style={{ ['--pad-color' as string]: players[0].color }}
          onClick={() => handleSlam(0)}
        >
          <span className="party-pad-tag">PLAYER 1 · KEY [A]</span>
          <strong>TAP TO SLAM</strong>
        </button>

        <div
          className="party-center-beacon"
          style={{
            borderColor: beaconColor,
            backgroundColor: phase === 'go' ? '#15803D' : phase === 'decoy' ? '#DC2626' : 'var(--bg-page)',
            color: phase === 'go' || phase === 'decoy' ? '#FFFFFF' : 'var(--text-primary)',
          }}
        >
          <strong>{phase === 'go' ? 'GO!' : phase === 'decoy' ? 'WAIT!' : 'READY'}</strong>
          <span>{banner}</span>
        </div>

        <button
          type="button"
          className="party-battle-pad"
          style={{ ['--pad-color' as string]: players[1].color, opacity: isAi ? 0.72 : 1 }}
          disabled={isAi}
          onClick={() => handleSlam(1)}
        >
          <span className="party-pad-tag">
            {isAi ? 'AI BOT · AUTO REFLEX' : 'PLAYER 2 · KEY [L]'}
          </span>
          <strong>{isAi ? 'AI READY' : 'TAP TO SLAM'}</strong>
        </button>
      </div>
    </div>
  );
}
