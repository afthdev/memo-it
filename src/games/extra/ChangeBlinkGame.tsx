import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const GLYPHS = ['●', '▲', '■', '◆', '★'];
const COLORS = ['#15803D', '#3F51B5', '#D97706', '#DC2626', '#7E22CE'];

interface FlickerTile {
  glyph: string;
  color: string;
}

interface FlickerBoard {
  size: number;
  frameA: FlickerTile[];
  frameB: FlickerTile[];
  changedIdx: number;
}

function generateFlickerBoard(round: number): FlickerBoard {
  const size = round <= 4 ? 3 : 4;
  const total = size * size;
  const frameA: FlickerTile[] = Array.from({ length: total }, () => ({
    glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const changedIdx = Math.floor(Math.random() * total);
  const frameB = frameA.map((t, i) => {
    if (i !== changedIdx) return t;
    const altGlyph = GLYPHS.filter((g) => g !== t.glyph)[Math.floor(Math.random() * (GLYPHS.length - 1))];
    const altColor = COLORS.filter((c) => c !== t.color)[Math.floor(Math.random() * (COLORS.length - 1))];
    return Math.random() < 0.5 ? { glyph: altGlyph, color: t.color } : { glyph: t.glyph, color: altColor };
  });

  return { size, frameA, frameB, changedIdx };
}

export function ChangeBlinkGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [board, setBoard] = useState<FlickerBoard>(() => generateFlickerBoard(1));
  const [flickerPhase, setFlickerPhase] = useState<'A' | 'blank1' | 'B' | 'blank2'>('A');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [taps, setTaps] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const frameMs = difficulty === 'intense' ? 460 : difficulty === 'casual' ? 620 : 540;
  const blankMs = 150;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Scene ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  useEffect(() => {
    const dur = flickerPhase === 'A' || flickerPhase === 'B' ? frameMs : blankMs;
    const id = window.setTimeout(() => {
      setFlickerPhase((p) =>
        p === 'A' ? 'blank1' : p === 'blank1' ? 'B' : p === 'B' ? 'blank2' : 'A',
      );
    }, dur);
    return () => window.clearTimeout(id);
  }, [flickerPhase, frameMs]);

  const handleTileTap = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const nextTaps = taps + 1;
    setTaps(nextTaps);

    if (idx === board.changedIdx) {
      const elapsed = (Date.now() - roundStartRef.current) / 1000;
      const nextCorrect = correct + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextScore = score + 115 + Math.max(0, Math.round((9 - elapsed) * 10)) + nextStreak * 10;

      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);

      window.setTimeout(() => {
        if (round >= totalRounds) {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const accuracy = Math.round((nextCorrect / nextTaps) * 100);
          const normalized = clampScore(
            (nextScore / 1550) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy,
            durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: nextBest,
            roundsCompleted: nextCorrect,
            summaryStatLabel: 'Changes Spotted',
            summaryStatValue: `${nextCorrect}/${totalRounds}`,
          });
        } else {
          const nextR = round + 1;
          setRound(nextR);
          setBoard(generateFlickerBoard(nextR));
          roundStartRef.current = Date.now();
          setFeedback('idle');
        }
      }, 360);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
      window.setTimeout(() => setFeedback('idle'), 260);
    }
  };

  const isBlank = flickerPhase === 'blank1' || flickerPhase === 'blank2';
  const tiles = flickerPhase === 'B' ? board.frameB : board.frameA;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap the ONE tile changing between Frame A and Frame B!
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          className="matrix-grid"
          style={{
            gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))`,
            maxWidth: '300px',
            opacity: isBlank ? 0.08 : 1,
            transition: 'opacity 60ms linear',
          }}
        >
          {tiles.map((t, idx) => (
            <button
              key={idx}
              type="button"
              className={`matrix-tile ${feedback === 'good' && idx === board.changedIdx ? 'tile-recalled' : ''}`}
              onClick={() => handleTileTap(idx)}
              aria-label={`Mosaic tile ${idx + 1}`}
            >
              <span style={{ fontSize: '1.5rem', color: t.color }}>{t.glyph}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
