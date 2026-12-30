import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const STORY_EVENTS = [
  { id: 'compass', icon: '🧭', label: 'Compass' },
  { id: 'anchor', icon: '⚓', label: 'Anchor' },
  { id: 'island', icon: '🏝️', label: 'Island' },
  { id: 'lantern', icon: '🏮', label: 'Lantern' },
  { id: 'key', icon: '🗝️', label: 'Key' },
  { id: 'telescope', icon: '🔭', label: 'Telescope' },
  { id: 'hourglass', icon: '⏳', label: 'Hourglass' },
  { id: 'feather', icon: '🪶', label: 'Feather' },
  { id: 'crown', icon: '👑', label: 'Crown' },
  { id: 'mountain', icon: '⛰️', label: 'Summit' },
];

export function StoryOrderGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const maxLives = 3;
  const totalRounds = 5;
  const stepMs = difficulty === 'casual' ? 1050 : difficulty === 'intense' ? 680 : 850;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(maxLives);
  const [sequence, setSequence] = useState(() =>
    [...STORY_EVENTS].sort(() => Math.random() - 0.5).slice(0, 4),
  );
  const [shuffled, setShuffled] = useState<typeof STORY_EVENTS>([]);
  const [phase, setPhase] = useState<'play' | 'recall'>('play');
  const [playIdx, setPlayIdx] = useState(0);
  const [recalled, setRecalled] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Timeline ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
      lives,
      maxLives,
    });
  }, [score, streak, round, lives, onHudChange]);

  useEffect(() => {
    if (phase !== 'play') return;
    if (playIdx >= sequence.length) {
      setShuffled([...sequence].sort(() => Math.random() - 0.5));
      setPhase('recall');
      return;
    }
    sound.pad(playIdx % 4);
    const id = window.setTimeout(() => setPlayIdx((i) => i + 1), stepMs);
    return () => window.clearTimeout(id);
  }, [phase, playIdx, sequence, stepMs]);

  const startRound = (nextR: number) => {
    const len = Math.min(7, 3 + nextR);
    const nextSeq = [...STORY_EVENTS].sort(() => Math.random() - 0.5).slice(0, len);
    setRound(nextR);
    setSequence(nextSeq);
    setRecalled([]);
    setPlayIdx(0);
    setPhase('play');
  };

  const finishGame = (finalScore: number, finalHits: number, finalTaps: number, finalBest: number, cleared: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sound.complete();
    const accuracy = finalTaps > 0 ? Math.round((finalHits / finalTaps) * 100) : 0;
    const normalized = clampScore(
      (finalScore / 1100) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
    );
    onComplete({
      rawScore: finalScore,
      normalizedScore: normalized,
      accuracy,
      durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
      bestStreak: finalBest,
      roundsCompleted: cleared,
      summaryStatLabel: 'Timelines Built',
      summaryStatValue: `${cleared}/${totalRounds}`,
    });
  };

  const handleTapEvent = (id: string) => {
    if (phase !== 'recall' || recalled.includes(id) || finishedRef.current) return;
    const expected = sequence[recalled.length].id;
    const nextTaps = taps + 1;
    setTaps(nextTaps);

    if (id === expected) {
      const nextRecalled = [...recalled, id];
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setRecalled(nextRecalled);
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      sound.correct(nextStreak);

      if (nextRecalled.length === sequence.length) {
        const nextScore = score + 160 + round * 30 + nextStreak * 6;
        setScore(nextScore);
        window.setTimeout(() => {
          if (round >= totalRounds) {
            finishGame(nextScore, nextHits, nextTaps, nextBest, totalRounds);
          } else {
            startRound(round + 1);
          }
        }, 460);
      }
    } else {
      sound.wrong();
      setStreak(0);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        finishGame(score, hits, nextTaps, bestStreak, round - 1);
      } else {
        setRecalled([]);
        setPlayIdx(0);
        setPhase('play');
      }
    }
  };

  const activeItem = sequence[Math.min(playIdx, sequence.length - 1)];

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'play'
          ? `Watch the sequence (${Math.min(playIdx + 1, sequence.length)}/${sequence.length})...`
          : `Tap emblems in exact order (${recalled.length}/${sequence.length})`}
      </div>

      {phase === 'play' ? (
        <div className="prompt-card" style={{ minHeight: '150px' }}>
          <div key={playIdx} className="card-deal-in" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', lineHeight: 1.1 }}>{activeItem.icon}</div>
            <strong style={{ display: 'block', marginTop: 8, fontSize: '1.15rem' }}>
              {activeItem.label}
            </strong>
          </div>
        </div>
      ) : (
        <div className="choice-grid-2">
          {shuffled.map((item) => {
            const doneOrder = recalled.indexOf(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`choice-btn ${doneOrder >= 0 ? 'choice-btn-yes' : ''}`}
                disabled={doneOrder >= 0}
                onClick={() => handleTapEvent(item.id)}
              >
                <span>
                  {item.icon} {item.label}
                </span>
                {doneOrder >= 0 && <span className="choice-sub">#{doneOrder + 1}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
