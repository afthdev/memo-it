import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

export function StopZoneGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalPulses = 12;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const posRef = useRef(10);
  const dirRef = useRef(1);

  const [round, setRound] = useState(1);
  const [pos, setPos] = useState(10);
  const [zoneCenter, setZoneCenter] = useState(50);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [lastMsg, setLastMsg] = useState('Tap STOP inside the emerald target band!');

  const zoneHalf = Math.max(
    6,
    (difficulty === 'casual' ? 16 : difficulty === 'intense' ? 10 : 13) - Math.floor(round * 0.55),
  );
  const speedPerTick = (difficulty === 'casual' ? 1.7 : difficulty === 'intense' ? 2.7 : 2.2) + round * 0.16;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Pulse ${round}/${totalPulses}`,
      progressPercent: ((round - 1) / totalPulses) * 100,
    });
  }, [score, streak, round, onHudChange]);

  useEffect(() => {
    if (finishedRef.current) return;
    const id = window.setInterval(() => {
      let next = posRef.current + dirRef.current * speedPerTick;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
    }, 24);
    return () => window.clearInterval(id);
  }, [speedPerTick]);

  const stateRef = useRef({ round, zoneCenter, zoneHalf, score, streak, bestStreak, hits });
  stateRef.current = { round, zoneCenter, zoneHalf, score, streak, bestStreak, hits };

  const handleStop = useCallback(() => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const dist = Math.abs(posRef.current - s.zoneCenter);
    const inZone = dist <= s.zoneHalf;

    let nextScore = s.score;
    let nextHits = s.hits;
    let nextStreak = s.streak;
    let nextBest = s.bestStreak;

    if (inZone) {
      const bullseye = dist <= s.zoneHalf * 0.4;
      nextHits += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += (bullseye ? 120 : 85) + nextStreak * 10;
      setLastMsg(bullseye ? 'BULLSEYE LOCK! (+120)' : 'Clean Zone Hit! (+85)');
      setFeedback('good');
      sound.correct(nextStreak + (bullseye ? 2 : 0));
    } else {
      nextStreak = 0;
      setLastMsg('Missed the target zone!');
      setFeedback('bad');
      sound.wrong();
    }

    setScore(nextScore);
    setHits(nextHits);
    setStreak(nextStreak);
    setBestStreak(nextBest);

    window.setTimeout(() => setFeedback('idle'), 240);

    if (s.round >= totalPulses) {
      finishedRef.current = true;
      sound.complete();
      const accuracy = Math.round((nextHits / totalPulses) * 100);
      const normalized = clampScore(
        (nextScore / 1850) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
      );
      onComplete({
        rawScore: nextScore,
        normalizedScore: normalized,
        accuracy,
        durationSec: Math.max(5, Math.round((Date.now() - startTimeRef.current) / 1000)),
        bestStreak: nextBest,
        roundsCompleted: nextHits,
        summaryStatLabel: 'Zone Locks',
        summaryStatValue: `${nextHits}/${totalPulses}`,
      });
    } else {
      setRound(s.round + 1);
      setZoneCenter(22 + Math.floor(Math.random() * 56));
    }
  }, [difficulty, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleStop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleStop]);

  return (
    <div className="game-stage">
      <div className="game-banner">{lastMsg}</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div className="stop-zone-track" aria-label="Oscillating precision bar">
          <div
            className="stop-zone-target"
            style={{ left: `${zoneCenter - zoneHalf}%`, width: `${zoneHalf * 2}%` }}
          />
          <div className="stop-zone-needle" style={{ left: `${pos}%` }} />
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={handleStop}>
        STOP NEEDLE [SPACE]
      </button>
    </div>
  );
}
