import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface CancelToken {
  letter: 'd' | 'p' | 'b';
  dots: 1 | 2 | 3;
  isTarget: boolean;
}

interface CancelSheet {
  targetLetter: 'd' | 'p';
  targetDots: 2;
  tokens: CancelToken[];
  totalTargets: number;
}

function generateSheet(): CancelSheet {
  const targetLetter: 'd' | 'p' = Math.random() < 0.5 ? 'd' : 'p';
  const targetDots = 2 as const;
  const totalTargets = 5 + Math.floor(Math.random() * 3);
  const tokens: CancelToken[] = [];

  for (let i = 0; i < totalTargets; i += 1) {
    tokens.push({ letter: targetLetter, dots: targetDots, isTarget: true });
  }
  const letters: ('d' | 'p' | 'b')[] = ['d', 'p', 'b'];
  const dotChoices: (1 | 2 | 3)[] = [1, 2, 3];
  while (tokens.length < 20) {
    const l = letters[Math.floor(Math.random() * letters.length)];
    const d = dotChoices[Math.floor(Math.random() * dotChoices.length)];
    if (l === targetLetter && d === targetDots) continue;
    tokens.push({ letter: l, dots: d, isTarget: false });
  }
  return {
    targetLetter,
    targetDots,
    tokens: tokens.sort(() => Math.random() - 0.5),
    totalTargets,
  };
}

export function NumberCancelGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [sheet, setSheet] = useState<CancelSheet>(() => generateSheet());
  const [cleared, setCleared] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [taps, setTaps] = useState(0);

  const latestRef = useRef({ score, hits, taps, bestStreak });
  latestRef.current = { score, hits, taps, bestStreak };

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
            const accuracy = s.taps > 0 ? Math.round((s.hits / s.taps) * 100) : 0;
            const normalized = clampScore(
              (s.score / 2100) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.hits,
              summaryStatLabel: 'Targets Cleared',
              summaryStatValue: `${s.hits} tokens`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handleTap = (idx: number) => {
    if (finishedRef.current || cleared.includes(idx)) return;
    setTaps((t) => t + 1);
    const tok = sheet.tokens[idx];

    if (tok.isTarget) {
      const nextCleared = [...cleared, idx];
      const nextStreak = streak + 1;
      setCleared(nextCleared);
      setHits((h) => h + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 10) * 6);
      sound.correct(nextStreak);

      if (nextCleared.length === sheet.totalTargets) {
        setScore((s) => s + 120);
        setSheet(generateSheet());
        setCleared([]);
      }
    } else {
      setStreak(0);
      setWrongIdx(idx);
      sound.wrong();
      window.setTimeout(() => setWrongIdx(null), 260);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap every <strong className="mono-num">&ldquo;{sheet.targetLetter}&rdquo;</strong> with{' '}
        <strong>2 dots (••)</strong> · Found {cleared.length}/{sheet.totalTargets}
      </div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', maxWidth: '330px' }}
        >
          {sheet.tokens.map((tok, idx) => {
            const done = cleared.includes(idx);
            const isWrong = wrongIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                className={`matrix-tile cancel-token-btn ${done ? 'tile-recalled' : ''} ${isWrong ? 'tile-wrong' : ''}`}
                onClick={() => handleTap(idx)}
                disabled={done}
                aria-label={`${tok.letter} with ${tok.dots} dots`}
              >
                <span className="cancel-dots">{'•'.repeat(tok.dots)}</span>
                <strong className="mono-num" style={{ fontSize: '1.15rem' }}>
                  {tok.letter}
                </strong>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
