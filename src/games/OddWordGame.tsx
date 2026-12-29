import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface OddWordSet {
  bond: string;
  group: [string, string, string];
  odd: string;
}

const WORD_SETS: OddWordSet[] = [
  { bond: 'Pigments & Colors', group: ['COBALT', 'CRIMSON', 'OCHRE'], odd: 'GRANITE' },
  { bond: 'Poetic Forms', group: ['SONNET', 'HAIKU', 'BALLAD'], odd: 'FRESCO' },
  { bond: 'String Instruments', group: ['VIOLA', 'HARP', 'CELLO'], odd: 'OBOE' },
  { bond: 'Weather Phenomena', group: ['MONSOON', 'SQUALL', 'CYCLONE'], odd: 'PLATEAU' },
  { bond: 'Noble Gases', group: ['HELIUM', 'ARGON', 'NEON'], odd: 'COPPER' },
  { bond: 'Architectural Arches & Parts', group: ['DOME', 'CORNICE', 'PILLAR'], odd: 'SONATA' },
  { bond: 'Navigation Tools', group: ['SEXTANT', 'COMPASS', 'ASTROLABE'], odd: 'CALIPER' },
  { bond: 'Culinary Spices', group: ['SAFFRON', 'CARDAMOM', 'TURMERIC'], odd: 'QUARTZ' },
  { bond: 'Geometric Solids', group: ['PRISM', 'PYRAMID', 'CYLINDER'], odd: 'POLYGON' },
  { bond: 'Natural Landforms', group: ['FJORD', 'CANYON', 'ESTUARY'], odd: 'MERIDIAN' },
  { bond: 'Precious Gems', group: ['EMERALD', 'SAPPHIRE', 'TOPAZ'], odd: 'OBSIDIAN' },
  { bond: 'Trees', group: ['CEDAR', 'BIRCH', 'SEQUOIA'], odd: 'FERN' },
  { bond: 'Units of Time', group: ['EPOCH', 'DECADE', 'FORTNIGHT'], odd: 'FATHOM' },
  { bond: 'Celestial Bodies', group: ['COMET', 'NEBULA', 'QUASAR'], odd: 'ISOBAR' },
  { bond: 'Literary Devices', group: ['METAPHOR', 'IRONY', 'ALLUSION'], odd: 'INDEX' },
  { bond: 'Fabrics & Textiles', group: ['LINEN', 'VELVET', 'CASHMERE'], odd: 'PORCELAIN' },
  { bond: 'Marine Mammals', group: ['DOLPHIN', 'ORCA', 'MANATEE'], odd: 'MARLIN' },
  { bond: 'Units of Mass', group: ['GRAM', 'OUNCE', 'CARAT'], odd: 'KELVIN' },
  { bond: 'Synonyms for Quick', group: ['NIMBLE', 'BRISK', 'FLEET'], odd: 'STOLID' },
  { bond: 'Parts of a Ship', group: ['KEEL', 'STERN', 'MAST'], odd: 'TURRET' },
  { bond: 'Musical Tempo Terms', group: ['ALLEGRO', 'ADAGIO', 'PRESTO'], odd: 'ALTO' },
  { bond: 'Ancient Civilizations', group: ['MINOAN', 'SUMERIAN', 'INCAN'], odd: 'BAROQUE' },
  { bond: 'Birds of Prey', group: ['FALCON', 'OSPREY', 'KESTREL'], odd: 'HERON' },
  { bond: 'Branches of Math', group: ['ALGEBRA', 'TOPOLOGY', 'CALCULUS'], odd: 'SYNTAX' },
];

interface ActiveSet {
  bond: string;
  odd: string;
  words: string[];
}

function pickSet(used: Set<string>): ActiveSet {
  const pool = WORD_SETS.filter((s) => !used.has(s.odd));
  const chosen = (pool.length > 0 ? pool : WORD_SETS)[
    Math.floor(Math.random() * (pool.length > 0 ? pool.length : WORD_SETS.length))
  ];
  used.add(chosen.odd);
  return {
    bond: chosen.bond,
    odd: chosen.odd,
    words: [...chosen.group, chosen.odd].sort(() => Math.random() - 0.5),
  };
}

export function OddWordGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);
  const usedRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [active, setActive] = useState<ActiveSet>(() => pickSet(usedRef.current));
  const [nonce, setNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [revealedBond, setRevealedBond] = useState<string | null>(null);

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
              (stats.score / 2050) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Outliers',
              summaryStatValue: `${stats.correct} sets`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleSelect = (word: string) => {
    if (finishedRef.current || revealedBond !== null) return;
    setAttempts((a) => a + 1);
    setRevealedBond(`Shared group: ${active.bond}`);

    if (word === active.odd) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 70 + Math.min(nextStreak, 10) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    timerRef.current = window.setTimeout(() => {
      setRevealedBond(null);
      setFeedback('idle');
      setNonce((n) => n + 1);
      setActive(pickSet(usedRef.current));
    }, 420);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {revealedBond ?? 'Three words share a hidden category — tap the ONE outlier'}
      </div>

      <div key={nonce} className={`odd-word-stage card-deal-in prompt-card-${feedback}`}>
        <div className="choice-grid-2x2">
          {active.words.map((word) => {
            const isOddReveal = revealedBond !== null && word === active.odd;
            return (
              <button
                key={word}
                type="button"
                className={`choice-btn odd-word-btn ${isOddReveal ? 'choice-btn-yes' : ''}`}
                onClick={() => handleSelect(word)}
              >
                <span className="odd-word-text">{word}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
