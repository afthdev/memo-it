import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type ClueArt =
  | 'mind'
  | 'lens'
  | 'gears'
  | 'spark'
  | 'wind'
  | 'sun'
  | 'wave'
  | 'prism'
  | 'key'
  | 'compass'
  | 'nodes'
  | 'puzzle'
  | 'arrow'
  | 'radar'
  | 'lock'
  | 'bars'
  | 'peak'
  | 'bulb'
  | 'scale'
  | 'flask';

interface WordEntry {
  word: string;
  clue: string;
  art: ClueArt;
}

const WORD_BANK: WordEntry[] = [
  { word: 'BRAIN', clue: 'Organ of thought', art: 'mind' },
  { word: 'FOCUS', clue: 'Sharp concentration', art: 'lens' },
  { word: 'LOGIC', clue: 'Structured reasoning', art: 'gears' },
  { word: 'SPARK', clue: 'Sudden flash of insight', art: 'spark' },
  { word: 'QUICK', clue: 'Moving with speed', art: 'wind' },
  { word: 'VIVID', clue: 'Bright and crystal clear', art: 'sun' },
  { word: 'PULSE', clue: 'Rhythmic beat', art: 'wave' },
  { word: 'PRISM', clue: 'Splits light into colors', art: 'prism' },
  { word: 'SOLVE', clue: 'Unlock the answer', art: 'key' },
  { word: 'CRAFT', clue: 'Skilled creation', art: 'compass' },
  { word: 'MEMORY', clue: 'Stored recollection', art: 'nodes' },
  { word: 'PUZZLE', clue: 'Challenge to piece together', art: 'puzzle' },
  { word: 'NEURON', clue: 'Nerve cell in the mind', art: 'nodes' },
  { word: 'VECTOR', clue: 'Direction and magnitude', art: 'arrow' },
  { word: 'SIGNAL', clue: 'Transmitted message', art: 'radar' },
  { word: 'REFLEX', clue: 'Instant reaction', art: 'spark' },
  { word: 'CIPHER', clue: 'Secret coded text', art: 'lock' },
  { word: 'RHYTHM', clue: 'Repeated beat pattern', art: 'bars' },
  { word: 'ZENITH', clue: 'Highest peak', art: 'peak' },
  { word: 'CLARITY', clue: 'State of being clear', art: 'prism' },
  { word: 'INSIGHT', clue: 'Deep understanding', art: 'bulb' },
  { word: 'PATTERN', clue: 'Repeating design', art: 'puzzle' },
  { word: 'BALANCE', clue: 'Even stability', art: 'scale' },
  { word: 'SYNAPSE', clue: 'Bridge between neurons', art: 'nodes' },
  { word: 'AGILITY', clue: 'Quick mental flexibility', art: 'wind' },
  { word: 'HARMONY', clue: 'Pleasing agreement', art: 'wave' },
  { word: 'SPECTRUM', clue: 'Full range of colors', art: 'sun' },
  { word: 'CATALYST', clue: 'Triggers rapid change', art: 'flask' },
];

function ClueIllustrationSvg({ art }: { art: ClueArt }) {
  const ink = 'var(--cat-language-text)';
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" className="clue-art-svg" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="var(--cat-language-stage)" />
      {art === 'mind' && (
        <>
          <circle cx="19" cy="24" r="9" fill="none" stroke={ink} strokeWidth="2.6" />
          <circle cx="29" cy="24" r="9" fill="none" stroke={ink} strokeWidth="2.6" />
          <circle cx="24" cy="24" r="3.2" fill={ink} />
        </>
      )}
      {art === 'lens' && (
        <>
          <circle cx="24" cy="24" r="11" fill="none" stroke={ink} strokeWidth="2.5" />
          <circle cx="24" cy="24" r="4.5" fill={ink} />
          <path d="M24 9V13M24 35V39M9 24H13M35 24H39" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {art === 'gears' && (
        <>
          <circle cx="20" cy="21" r="7" fill="none" stroke={ink} strokeWidth="2.8" strokeDasharray="4 2" />
          <circle cx="30" cy="29" r="6" fill="none" stroke={ink} strokeWidth="2.6" strokeDasharray="3.5 2" />
        </>
      )}
      {art === 'spark' && (
        <path d="M26 10L16 25H24L22 38L32 23H24L26 10Z" fill={ink} />
      )}
      {art === 'wind' && (
        <path d="M10 18H31A4 4 0 1 0 28 11M10 25H36A3.5 3.5 0 1 1 33 32M13 32H25" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
      )}
      {art === 'sun' && (
        <>
          <circle cx="24" cy="24" r="7" fill={ink} />
          <path d="M24 10V13M24 35V38M10 24H13M35 24H38M14 14L16.5 16.5M31.5 31.5L34 34M34 14L31.5 16.5M16.5 31.5L14 34" stroke={ink} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
      {art === 'wave' && (
        <path d="M9 26H15L19 14L25 34L29 22L33 26H39" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {art === 'prism' && (
        <>
          <polygon points="24,11 36,34 12,34" fill="none" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="9" y1="25" x2="18" y2="25" stroke={ink} strokeWidth="2.2" />
          <line x1="30" y1="22" x2="39" y2="18" stroke="#D97706" strokeWidth="2" />
          <line x1="31" y1="26" x2="39" y2="27" stroke="#0EA5E9" strokeWidth="2" />
        </>
      )}
      {art === 'key' && (
        <>
          <circle cx="17" cy="24" r="6" fill="none" stroke={ink} strokeWidth="2.6" />
          <path d="M23 24H37M32 24V29M36 24V28" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {art === 'compass' && (
        <>
          <circle cx="24" cy="24" r="12" fill="none" stroke={ink} strokeWidth="2.3" />
          <polygon points="24,15 28,24 24,33 20,24" fill={ink} />
        </>
      )}
      {art === 'nodes' && (
        <>
          <line x1="15" y1="16" x2="32" y2="20" stroke={ink} strokeWidth="2" />
          <line x1="15" y1="16" x2="21" y2="33" stroke={ink} strokeWidth="2" />
          <line x1="32" y1="20" x2="21" y2="33" stroke={ink} strokeWidth="2" />
          <circle cx="15" cy="16" r="4" fill={ink} />
          <circle cx="32" cy="20" r="4" fill={ink} />
          <circle cx="21" cy="33" r="4" fill={ink} />
        </>
      )}
      {art === 'puzzle' && (
        <>
          <rect x="12" y="12" width="10.5" height="10.5" rx="2.5" fill={ink} />
          <rect x="25.5" y="12" width="10.5" height="10.5" rx="2.5" fill={ink} fillOpacity="0.35" />
          <rect x="12" y="25.5" width="10.5" height="10.5" rx="2.5" fill={ink} fillOpacity="0.35" />
          <rect x="25.5" y="25.5" width="10.5" height="10.5" rx="2.5" fill={ink} />
        </>
      )}
      {art === 'arrow' && (
        <path d="M13 35L34 14M22 14H34V26" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {art === 'radar' && (
        <>
          <circle cx="24" cy="31" r="3.5" fill={ink} />
          <path d="M17 25 A10 10 0 0 1 31 25" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 20 A17 17 0 0 1 36 20" fill="none" stroke={ink} strokeOpacity="0.5" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {art === 'lock' && (
        <>
          <path d="M17 22V17A7 7 0 0 1 31 17V22" fill="none" stroke={ink} strokeWidth="2.6" />
          <rect x="14" y="22" width="20" height="15" rx="4" fill={ink} />
          <circle cx="24" cy="29.5" r="2.2" fill="var(--bg-card)" />
        </>
      )}
      {art === 'bars' && (
        <>
          <rect x="12" y="24" width="4.5" height="12" rx="2" fill={ink} />
          <rect x="19" y="16" width="4.5" height="20" rx="2" fill={ink} />
          <rect x="26" y="21" width="4.5" height="15" rx="2" fill={ink} />
          <rect x="33" y="13" width="4.5" height="23" rx="2" fill={ink} />
        </>
      )}
      {art === 'peak' && (
        <>
          <polygon points="10,35 22,14 34,35" fill={ink} />
          <polygon points="24,35 32,21 39,35" fill={ink} fillOpacity="0.45" />
        </>
      )}
      {art === 'bulb' && (
        <>
          <path d="M18 28C15.5 25.5 14.5 22.5 15.5 19A9 9 0 1 1 32.5 19C33.5 22.5 32.5 25.5 30 28V31H18V28Z" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="20" y1="35" x2="28" y2="35" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {art === 'scale' && (
        <>
          <line x1="12" y1="20" x2="36" y2="20" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="24" y1="15" x2="24" y2="35" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="26" r="3.5" fill={ink} />
          <circle cx="34" cy="26" r="3.5" fill={ink} />
        </>
      )}
      {art === 'flask' && (
        <>
          <path d="M20 12H28M22 12V20L14 34H34L26 20V12" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="22" cy="29" r="2" fill={ink} />
          <circle cx="27" cy="30" r="1.5" fill={ink} />
        </>
      )}
    </svg>
  );
}

interface Tile {
  id: number;
  char: string;
}

function scrambleWord(word: string): Tile[] {
  const chars = word.split('');
  let shuffled = [...chars];
  let guard = 0;
  while (shuffled.join('') === word && guard < 12) {
    shuffled = [...chars].sort(() => Math.random() - 0.5);
    guard += 1;
  }
  return shuffled.map((char, idx) => ({ id: idx, char }));
}

function pickWord(used: Set<string>, difficulty: ActiveGameProps['difficulty']): WordEntry {
  const filtered = WORD_BANK.filter((entry) => {
    if (used.has(entry.word)) return false;
    if (difficulty === 'casual') return entry.word.length <= 6;
    if (difficulty === 'intense') return entry.word.length >= 6;
    return true;
  });
  const pool = filtered.length > 0 ? filtered : WORD_BANK;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function WordScrambleGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 60;
  const finishedRef = useRef(false);
  const usedWordsRef = useRef<Set<string>>(new Set());

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [entry, setEntry] = useState<WordEntry>(() => {
    const first = pickWord(usedWordsRef.current, difficulty);
    usedWordsRef.current.add(first.word);
    return first;
  });
  const [tiles, setTiles] = useState<Tile[]>(() => scrambleWord(entry.word));
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, solved, attempts, bestStreak });
  latestRef.current = { score, solved, attempts, bestStreak };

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
              stats.attempts > 0 ? Math.round((stats.solved / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 1200) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.solved,
              summaryStatLabel: 'Words Solved',
              summaryStatValue: `${stats.solved}`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const loadNextWord = () => {
    const next = pickWord(usedWordsRef.current, difficulty);
    usedWordsRef.current.add(next.word);
    setEntry(next);
    setTiles(scrambleWord(next.word));
    setSelectedIds([]);
  };

  const handleTilePick = (tileId: number) => {
    if (finishedRef.current || selectedIds.includes(tileId)) return;
    sound.tap();
    const nextIds = [...selectedIds, tileId];
    setSelectedIds(nextIds);

    if (nextIds.length === entry.word.length) {
      const guess = nextIds
        .map((id) => tiles.find((t) => t.id === id)?.char ?? '')
        .join('');
      setAttempts((a) => a + 1);

      if (guess === entry.word) {
        const nextStreak = streak + 1;
        setSolved((c) => c + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setScore((s) => s + 110 + entry.word.length * 14 + nextStreak * 12);
        setFeedback('good');
        sound.correct(nextStreak);
        window.setTimeout(() => {
          setFeedback('idle');
          loadNextWord();
        }, 340);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
        window.setTimeout(() => {
          setFeedback('idle');
          setSelectedIds([]);
        }, 360);
      }
    }
  };

  const handleRemoveSlot = (slotIdx: number) => {
    sound.tap();
    setSelectedIds((prev) => prev.filter((_, idx) => idx !== slotIdx));
  };

  const handleSkip = () => {
    sound.wrong();
    setAttempts((a) => a + 1);
    setStreak(0);
    loadNextWord();
  };

  return (
    <div className="game-stage">
      {/* Illustrated Visual Clue Plaque */}
      <div key={entry.word} className="scramble-clue-card card-deal-in">
        <ClueIllustrationSvg art={entry.art} />
        <div className="scramble-clue-text">
          <span className="scramble-clue-kicker">VISUAL CLUE · {entry.word.length} LETTERS</span>
          <strong>{entry.clue}</strong>
        </div>
      </div>

      <div className={`scramble-slots prompt-card-${feedback}`}>
        {entry.word.split('').map((_, idx) => {
          const id = selectedIds[idx];
          const tile = id !== undefined ? tiles.find((t) => t.id === id) : null;
          return (
            <button
              key={idx}
              type="button"
              className={`scramble-slot ${tile ? 'scramble-slot-filled glyph-pop' : ''}`}
              onClick={() => tile && handleRemoveSlot(idx)}
              disabled={!tile}
              aria-label={tile ? `Remove letter ${tile.char}` : `Empty letter slot ${idx + 1}`}
            >
              {tile ? tile.char : ''}
            </button>
          );
        })}
      </div>

      <div className="scramble-rack">
        {tiles.map((tile) => {
          const used = selectedIds.includes(tile.id);
          return (
            <button
              key={`${entry.word}-${tile.id}`}
              type="button"
              className={`scramble-tile ${used ? 'scramble-tile-used' : ''}`}
              onClick={() => handleTilePick(tile.id)}
              disabled={used}
            >
              {tile.char}
            </button>
          );
        })}
      </div>

      <div className="scramble-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setSelectedIds([])}
          disabled={selectedIds.length === 0}
        >
          Clear
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleSkip}>
          Skip Word
        </button>
      </div>
    </div>
  );
}
