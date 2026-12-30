import { useCallback, useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const GLYPHS = [
  { id: 0, sym: '●', label: 'Circle', color: '#DC2626', key: '1' },
  { id: 1, sym: '▲', label: 'Triangle', color: '#D97706', key: '2' },
  { id: 2, sym: '■', label: 'Square', color: '#3F51B5', key: '3' },
  { id: 3, sym: '◆', label: 'Diamond', color: '#15803D', key: '4' },
];

function randGlyph(): number {
  return Math.floor(Math.random() * 4);
}

export function KeySprintGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [queue, setQueue] = useState<number[]>(() => [
    randGlyph(),
    randGlyph(),
    randGlyph(),
    randGlyph(),
    randGlyph(),
  ]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, hits, attempts, bestStreak, streak, queue });
  latestRef.current = { score, hits, attempts, bestStreak, streak, queue };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const s = latestRef.current;
            const accuracy = s.attempts > 0 ? Math.round((s.hits / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 3200) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.hits,
              summaryStatLabel: 'Belt Cleared',
              summaryStatValue: `${s.hits} glyphs`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handlePress = useCallback((glyphId: number) => {
    if (finishedRef.current) return;
    const cur = latestRef.current;
    setAttempts((a) => a + 1);

    if (glyphId === cur.queue[0]) {
      const nextStreak = cur.streak + 1;
      setHits((h) => h + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 42 + Math.min(nextStreak, 15) * 5);
      setQueue([...cur.queue.slice(1), randGlyph()]);
      setFeedback('good');
      sound.correct(Math.min(nextStreak, 10));
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    window.setTimeout(() => setFeedback('idle'), 140);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') handlePress(0);
      else if (e.key === '2') handlePress(1);
      else if (e.key === '3') handlePress(2);
      else if (e.key === '4') handlePress(3);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePress]);

  return (
    <div className="game-stage">
      <div className="game-banner">
        Hit the pad matching the highlighted FRONT glyph (keys 1–4 supported)
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div className="conveyor-belt">
          {queue.map((gId, idx) => {
            const g = GLYPHS[gId];
            const isFront = idx === 0;
            return (
              <div
                key={`${idx}-${gId}`}
                className={`conveyor-slot ${isFront ? 'conveyor-slot-front' : ''}`}
                style={{ borderColor: isFront ? g.color : undefined }}
              >
                <span style={{ color: g.color, fontSize: isFront ? '2rem' : '1.25rem' }}>
                  {g.sym}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="choice-grid-4">
        {GLYPHS.map((g) => (
          <button
            key={g.id}
            type="button"
            className="choice-btn"
            style={{ borderColor: `${g.color}66` }}
            onClick={() => handlePress(g.id)}
            aria-label={`${g.label} (key ${g.key})`}
          >
            <span style={{ color: g.color, fontSize: '1.6rem' }}>{g.sym}</span>
            <span className="choice-sub mono-num">[{g.key}]</span>
          </button>
        ))}
      </div>
    </div>
  );
}
