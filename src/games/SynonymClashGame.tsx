import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface LexicalPair {
  a: string;
  b: string;
  relation: 'synonym' | 'antonym';
}

const PAIRS: LexicalPair[] = [
  { a: 'SWIFT', b: 'RAPID', relation: 'synonym' },
  { a: 'LUCID', b: 'CLEAR', relation: 'synonym' },
  { a: 'VAST', b: 'IMMENSE', relation: 'synonym' },
  { a: 'BRIEF', b: 'CONCISE', relation: 'synonym' },
  { a: 'CANDID', b: 'FRANK', relation: 'synonym' },
  { a: 'SERENE', b: 'CALM', relation: 'synonym' },
  { a: 'ASTUTE', b: 'SHREWD', relation: 'synonym' },
  { a: 'ARDENT', b: 'EAGER', relation: 'synonym' },
  { a: 'ROBUST', b: 'STURDY', relation: 'synonym' },
  { a: 'NIMBLE', b: 'AGILE', relation: 'synonym' },
  { a: 'NOVEL', b: 'FRESH', relation: 'synonym' },
  { a: 'TACTFUL', b: 'DIPLOMATIC', relation: 'synonym' },
  { a: 'FRUGAL', b: 'THRIFTY', relation: 'synonym' },
  { a: 'ZEAL', b: 'PASSION', relation: 'synonym' },
  { a: 'EMINENT', b: 'RENOWNED', relation: 'synonym' },
  { a: 'EXPAND', b: 'CONTRACT', relation: 'antonym' },
  { a: 'SCARCE', b: 'ABUNDANT', relation: 'antonym' },
  { a: 'TIMID', b: 'BOLD', relation: 'antonym' },
  { a: 'ASCEND', b: 'DESCEND', relation: 'antonym' },
  { a: 'RIGID', b: 'FLEXIBLE', relation: 'antonym' },
  { a: 'OPAQUE', b: 'TRANSPARENT', relation: 'antonym' },
  { a: 'HASTY', b: 'DELIBERATE', relation: 'antonym' },
  { a: 'GENUINE', b: 'COUNTERFEIT', relation: 'antonym' },
  { a: 'THRIVE', b: 'WITHER', relation: 'antonym' },
  { a: 'VERBOSE', b: 'TERSE', relation: 'antonym' },
  { a: 'BENIGN', b: 'HOSTILE', relation: 'antonym' },
  { a: 'CLARIFY', b: 'OBSCURE', relation: 'antonym' },
  { a: 'PRUDENT', b: 'RECKLESS', relation: 'antonym' },
  { a: 'TRANQUIL', b: 'TURBULENT', relation: 'antonym' },
  { a: 'HARMONY', b: 'DISCORD', relation: 'antonym' },
];

function nextPair(last?: LexicalPair): LexicalPair {
  const pool = last ? PAIRS.filter((p) => p.a !== last.a) : PAIRS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function SynonymClashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [pair, setPair] = useState<LexicalPair>(() => nextPair());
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
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2300) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Classified',
              summaryStatValue: `${stats.correct} pairs`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleSelect = (choice: LexicalPair['relation']) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (choice === pair.relation) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setPair((prev) => nextPair(prev));
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Are these two words Synonyms (same) or Antonyms (opposite)?</div>

      <div className={`prompt-card lexical-card prompt-card-${feedback}`}>
        <span className="lexical-word">{pair.a}</span>
        <span className="lexical-divider">↔</span>
        <span className="lexical-word">{pair.b}</span>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleSelect('synonym')}
        >
          SYNONYM
          <span className="choice-sub">Same meaning</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleSelect('antonym')}
        >
          ANTONYM
          <span className="choice-sub">Opposite meaning</span>
        </button>
      </div>
    </div>
  );
}
