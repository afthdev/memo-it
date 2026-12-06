import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface WordEntry {
  word: string;
  clue: string;
}

const WORD_BANK: WordEntry[] = [
  { word: 'BRAIN', clue: 'Organ of thought' },
  { word: 'FOCUS', clue: 'Sharp concentration' },
  { word: 'LOGIC', clue: 'Structured reasoning' },
  { word: 'SPARK', clue: 'Sudden flash of insight' },
  { word: 'QUICK', clue: 'Moving with speed' },
  { word: 'VIVID', clue: 'Bright and crystal clear' },
  { word: 'PULSE', clue: 'Rhythmic beat' },
  { word: 'PRISM', clue: 'Splits light into colors' },
  { word: 'SOLVE', clue: 'Find the answer' },
  { word: 'CRAFT', clue: 'Skilled creation' },
  { word: 'MEMORY', clue: 'Stored recollection' },
  { word: 'PUZZLE', clue: 'Challenge to piece together' },
  { word: 'NEURON', clue: 'Nerve cell in the mind' },
  { word: 'VECTOR', clue: 'Direction and magnitude' },
  { word: 'SIGNAL', clue: 'Transmitted message' },
  { word: 'REFLEX', clue: 'Instant reaction' },
  { word: 'CIPHER', clue: 'Secret coded text' },
  { word: 'RHYTHM', clue: 'Repeated beat pattern' },
  { word: 'ZENITH', clue: 'Highest peak' },
  { word: 'CLARITY', clue: 'State of being clear' },
  { word: 'INSIGHT', clue: 'Deep understanding' },
  { word: 'PATTERN', clue: 'Repeating design' },
  { word: 'BALANCE', clue: 'Even stability' },
  { word: 'SYNAPSE', clue: 'Bridge between neurons' },
  { word: 'AGILITY', clue: 'Quick mental flexibility' },
  { word: 'HARMONY', clue: 'Pleasing agreement' },
  { word: 'SPECTRUM', clue: 'Full range of colors' },
  { word: 'CATALYST', clue: 'Triggers rapid change' },
];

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
        }, 320);
      } else {
        setStreak(0);
        setFeedback('bad');
        sound.wrong();
        window.setTimeout(() => {
          setFeedback('idle');
          setSelectedIds([]);
        }, 350);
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
      <div className="game-banner">Clue: {entry.clue}</div>

      <div className={`scramble-slots prompt-card-${feedback}`}>
        {entry.word.split('').map((_, idx) => {
          const id = selectedIds[idx];
          const tile = id !== undefined ? tiles.find((t) => t.id === id) : null;
          return (
            <button
              key={idx}
              type="button"
              className={`scramble-slot ${tile ? 'scramble-slot-filled' : ''}`}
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
              key={tile.id}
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
