import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface GapWord {
  word: string;
  missing: string;
  clue: string;
  decoys: [string, string, string];
}

const GAP_BANK: GapWord[] = [
  { word: 'LANTERN', missing: 'N', clue: 'Portable glowing lamp', decoys: ['M', 'R', 'S'] },
  { word: 'HORIZON', missing: 'Z', clue: 'Where sky meets earth', decoys: ['S', 'X', 'N'] },
  { word: 'COMPASS', missing: 'S', clue: 'North-finding dial', decoys: ['T', 'C', 'Z'] },
  { word: 'ORCHARD', missing: 'R', clue: 'Grove of fruit trees', decoys: ['L', 'N', 'T'] },
  { word: 'GLACIER', missing: 'C', clue: 'Slow river of ice', decoys: ['S', 'K', 'G'] },
  { word: 'QUARTZ', missing: 'Q', clue: 'Crystalline mineral', decoys: ['K', 'C', 'G'] },
  { word: 'MEADOW', missing: 'W', clue: 'Open grassy field', decoys: ['N', 'V', 'R'] },
  { word: 'VELVET', missing: 'V', clue: 'Plush woven fabric', decoys: ['W', 'F', 'B'] },
  { word: 'ARCHIVE', missing: 'V', clue: 'Historical record vault', decoys: ['F', 'B', 'P'] },
  { word: 'SUMMIT', missing: 'M', clue: 'Highest mountain peak', decoys: ['N', 'T', 'L'] },
  { word: 'PENDULUM', missing: 'U', clue: 'Swinging clock weight', decoys: ['O', 'A', 'I'] },
  { word: 'CANYON', missing: 'Y', clue: 'Deep carved gorge', decoys: ['I', 'E', 'J'] },
  { word: 'FOUNDRY', missing: 'D', clue: 'Metal casting workshop', decoys: ['T', 'B', 'L'] },
  { word: 'CANOPY', missing: 'P', clue: 'Forest treetop roof', decoys: ['B', 'T', 'K'] },
  { word: 'TURBINE', missing: 'B', clue: 'Spinning power rotor', decoys: ['P', 'D', 'V'] },
  { word: 'SOLSTICE', missing: 'C', clue: 'Longest or shortest day', decoys: ['S', 'T', 'K'] },
];

export function LetterDropGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [deck] = useState(() => [...GAP_BANK].sort(() => Math.random() - 0.5));
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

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
            const accuracy = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 2100) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Words Completed',
              summaryStatValue: `${s.correct} words`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const item = deck[idx % deck.length];
  const letters = [item.missing, ...item.decoys].sort();

  const handlePick = (ch: string) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    if (ch === item.missing) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 75 + Math.min(nextStreak, 12) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setIdx((i) => i + 1);
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Pick the single missing letter that fills every blank</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={idx} className="gap-word-tiles card-deal-in">
          {item.word.split('').map((ch, i) => {
            const isBlank = ch === item.missing;
            return (
              <span
                key={i}
                className={`gap-letter-tile mono-num ${isBlank ? 'gap-letter-blank' : ''}`}
              >
                {isBlank ? '_' : ch}
              </span>
            );
          })}
        </div>
        <span className="intro-hint" style={{ marginTop: 10 }}>
          Clue: {item.clue}
        </span>
      </div>

      <div className="choice-grid-4">
        {letters.map((ch) => (
          <button
            key={ch}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(ch)}
          >
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
}
