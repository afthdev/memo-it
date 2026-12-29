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
  const timerRef = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [pair, setPair] = useState<LexicalPair>(() => nextPair());
  const [pairNonce, setPairNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [polarityAnim, setPolarityAnim] = useState<'idle' | 'attract' | 'repel'>('idle');

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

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
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setAttempts((a) => a + 1);
    setPolarityAnim(pair.relation === 'synonym' ? 'attract' : 'repel');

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

    timerRef.current = window.setTimeout(() => {
      setFeedback('idle');
      setPolarityAnim('idle');
      setPairNonce((n) => n + 1);
      setPair((prev) => nextPair(prev));
    }, 240);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Do these two words attract (Synonyms) or repel (Antonyms)?</div>

      {/* Animated Magnetic Polarity Arena */}
      <div className={`prompt-card polarity-arena prompt-card-${feedback}`}>
        <div key={pairNonce} className={`polarity-track polarity-${polarityAnim}`}>
          <div className="lexical-plaque lexical-plaque-top">
            <span className="lexical-word">{pair.a}</span>
          </div>

          {/* Animated SVG Polarity Bridge */}
          <svg viewBox="0 0 120 44" width="120" height="44" className="polarity-bridge-svg" aria-hidden="true">
            <path
              d="M28 22 C44 10 76 10 92 22"
              fill="none"
              stroke={polarityAnim === 'attract' ? '#15803D' : polarityAnim === 'repel' ? '#DC2626' : '#7E22CE'}
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <path
              d="M28 22 C44 34 76 34 92 22"
              fill="none"
              stroke={polarityAnim === 'attract' ? '#15803D' : polarityAnim === 'repel' ? '#DC2626' : '#7E22CE'}
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle
              cx="60"
              cy="22"
              r="14"
              fill="var(--bg-elevated)"
              stroke={polarityAnim === 'attract' ? '#15803D' : polarityAnim === 'repel' ? '#DC2626' : '#7E22CE'}
              strokeWidth="2"
            />
            {polarityAnim === 'attract' ? (
              <path d="M54 19H66M54 25H66" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
            ) : polarityAnim === 'repel' ? (
              <path d="M54 22H66M56 18L52 22L56 26M64 18L68 22L64 26" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M60 15V29M56 19L60 15L64 19M56 25L60 29L64 25" fill="none" stroke="#7E22CE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>

          <div className="lexical-plaque lexical-plaque-bottom">
            <span className="lexical-word">{pair.b}</span>
          </div>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleSelect('synonym')}
        >
          <svg viewBox="0 0 28 18" width="24" height="16" aria-hidden="true">
            <path d="M3 9H11M8 5L12 9L8 13M25 9H17M20 5L16 9L20 13" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          SYNONYM
          <span className="choice-sub">Same meaning</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleSelect('antonym')}
        >
          <svg viewBox="0 0 28 18" width="24" height="16" aria-hidden="true">
            <path d="M12 9H4M7 5L3 9L7 13M16 9H24M21 5L25 9L21 13" fill="none" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          ANTONYM
          <span className="choice-sub">Opposite meaning</span>
        </button>
      </div>
    </div>
  );
}
