import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const SHELF_ITEMS = [
  { id: 'star', sym: '★', name: 'Star', color: '#D97706' },
  { id: 'diamond', sym: '◆', name: 'Diamond', color: '#3F51B5' },
  { id: 'club', sym: '♣', name: 'Clover', color: '#15803D' },
  { id: 'heart', sym: '♥', name: 'Heart', color: '#DC2626' },
  { id: 'bolt', sym: '⚡', name: 'Bolt', color: '#EA580C' },
  { id: 'moon', sym: '☾', name: 'Crescent', color: '#7E22CE' },
  { id: 'sun', sym: '☀', name: 'Solar', color: '#CA8A04' },
  { id: 'hex', sym: '⬢', name: 'Hex', color: '#0F766E' },
  { id: 'delta', sym: '▲', name: 'Delta', color: '#0369A1' },
  { id: 'cross', sym: '✚', name: 'Cross', color: '#BE185D' },
  { id: 'ring', sym: '◎', name: 'Target', color: '#4F46E5' },
  { id: 'spade', sym: '♠', name: 'Spade', color: '#334155' },
];

type ShelfItem = (typeof SHELF_ITEMS)[number];

interface MissingRound {
  initial: ShelfItem[];
  remaining: ShelfItem[];
  missing: ShelfItem;
  choices: ShelfItem[];
}

function generateMissingRound(round: number): MissingRound {
  const count = Math.min(9, 5 + Math.floor(round / 2));
  const pool = [...SHELF_ITEMS].sort(() => Math.random() - 0.5);
  const initial = pool.slice(0, count);
  const missingIdx = Math.floor(Math.random() * count);
  const missing = initial[missingIdx];
  const remaining = initial
    .filter((_, i) => i !== missingIdx)
    .sort(() => Math.random() - 0.5);

  const unseen = pool.slice(count, count + 2);
  const seenDistractor = remaining[0];
  const choices = [missing, seenDistractor, ...unseen].sort(() => Math.random() - 0.5);
  return { initial, remaining, missing, choices };
}

export function MissingTileGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const studyMs = difficulty === 'casual' ? 3200 : difficulty === 'intense' ? 2000 : 2500;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'study' | 'guess'>('study');
  const [puzzle, setPuzzle] = useState<MissingRound>(() => generateMissingRound(1));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Shelf ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  useEffect(() => {
    if (phase !== 'study') return;
    const id = window.setTimeout(() => setPhase('guess'), studyMs);
    return () => window.clearTimeout(id);
  }, [phase, round, studyMs]);

  const handlePick = (item: ShelfItem) => {
    if (phase !== 'guess' || feedback !== 'idle' || finishedRef.current) return;
    const isRight = item.id === puzzle.missing.id;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 105 + nextStreak * 10;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / totalRounds) * 100);
        const normalized = clampScore(
          (nextScore / 1500) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Found Missing',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateMissingRound(nextR));
        setPhase('study');
        setFeedback('idle');
      }
    }, 400);
  };

  const displayed = phase === 'study' ? puzzle.initial : puzzle.remaining;

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'study'
          ? `Memorize all ${puzzle.initial.length} shelf emblems...`
          : 'One emblem vanished and the rest shuffled — which one is missing?'}
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        {phase === 'study' && (
          <div className="matrix-preview-track" style={{ width: '100%', marginBottom: 10 }} aria-hidden="true">
            <div
              key={`shelf-${round}`}
              className="matrix-preview-fill"
              style={{ animationDuration: `${studyMs}ms` }}
            />
          </div>
        )}
        <div className="shelf-emblem-grid">
          {displayed.map((it) => (
            <div key={it.id} className="shelf-emblem-tile" style={{ color: it.color }}>
              <span style={{ fontSize: '1.6rem' }}>{it.sym}</span>
              <small>{it.name}</small>
            </div>
          ))}
        </div>
      </div>

      {phase === 'guess' && (
        <div className="choice-grid-2x2">
          {puzzle.choices.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="choice-btn"
              onClick={() => handlePick(opt)}
            >
              <span style={{ color: opt.color, fontSize: '1.25rem' }}>{opt.sym}</span> {opt.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
