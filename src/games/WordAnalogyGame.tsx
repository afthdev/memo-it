import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface AnalogyItem {
  a: string;
  b: string;
  c: string;
  answer: string;
  distractors: [string, string, string];
}

const ANALOGIES: AnalogyItem[] = [
  { a: 'ARCHITECT', b: 'BLUEPRINT', c: 'COMPOSER', answer: 'SCORE', distractors: ['VIOLIN', 'STAGE', 'TEMPO'] },
  { a: 'COMPASS', b: 'DIRECTION', c: 'BAROMETER', answer: 'PRESSURE', distractors: ['ALTITUDE', 'HUMIDITY', 'VOLTAGE'] },
  { a: 'SCALPEL', b: 'SURGEON', c: 'CHISEL', answer: 'SCULPTOR', distractors: ['PAINTER', 'WEAVER', 'TAILOR'] },
  { a: 'CHAPTER', b: 'NOVEL', c: 'STANZA', answer: 'POEM', distractors: ['ESSAY', 'INDEX', 'SCRIPT'] },
  { a: 'ACORN', b: 'OAK', c: 'CATERPILLAR', answer: 'BUTTERFLY', distractors: ['SPIDER', 'BEETLE', 'CRICKET'] },
  { a: 'DROUGHT', b: 'RAIN', c: 'FAMINE', answer: 'HARVEST', distractors: ['STORM', 'WINTER', 'DESERT'] },
  { a: 'ORBIT', b: 'PLANET', c: 'CURRENT', answer: 'RIVER', distractors: ['GLACIER', 'CANYON', 'VALLEY'] },
  { a: 'PROLOGUE', b: 'BEGINNING', c: 'EPILOGUE', answer: 'ENDING', distractors: ['CLIMAX', 'SUMMARY', 'PREFACE'] },
  { a: 'TELESCOPE', b: 'STARS', c: 'MICROSCOPE', answer: 'CELLS', distractors: ['CLOUDS', 'ROCKS', 'FOSSILS'] },
  { a: 'SPARK', b: 'WILDFIRE', c: 'TREMOR', answer: 'EARTHQUAKE', distractors: ['GLACIER', 'MONSOON', 'ECLIPSE'] },
  { a: 'ANVIL', b: 'BLACKSMITH', c: 'LOOM', answer: 'WEAVER', distractors: ['POTTER', 'BAKER', 'MASON'] },
  { a: 'OASIS', b: 'DESERT', c: 'ISLAND', answer: 'OCEAN', distractors: ['FOREST', 'SUMMIT', 'MEADOW'] },
  { a: 'GLOVE', b: 'HAND', c: 'HELMET', answer: 'HEAD', distractors: ['SHIELD', 'ARMOR', 'SHOULDER'] },
  { a: 'LENS', b: 'CAMERA', c: 'PRISM', answer: 'SPECTRUM', distractors: ['MIRROR', 'SHUTTER', 'TRIPOD'] },
  { a: 'CONDUCTOR', b: 'ORCHESTRA', c: 'CAPTAIN', answer: 'CREW', distractors: ['HARBOR', 'ANCHOR', 'VOYAGE'] },
  { a: 'NOCTURNAL', b: 'NIGHT', c: 'DIURNAL', answer: 'DAY', distractors: ['DAWN', 'AUTUMN', 'SEASON'] },
  { a: 'BARK', b: 'TREE', c: 'SHELL', answer: 'TURTLE', distractors: ['FEATHER', 'CORAL', 'PEBBLE'] },
  { a: 'SOLO', b: 'ONE', c: 'QUARTET', answer: 'FOUR', distractors: ['THREE', 'FIVE', 'EIGHT'] },
  { a: 'CURATOR', b: 'MUSEUM', c: 'LIBRARIAN', answer: 'ARCHIVE', distractors: ['THEATER', 'MARKET', 'QUARRY'] },
  { a: 'ANCHOR', b: 'HOLD', c: 'RUDDER', answer: 'STEER', distractors: ['FLOAT', 'SINK', 'SIGNAL'] },
  { a: 'BRISK', b: 'SLUGGISH', c: 'LUCID', answer: 'MURKY', distractors: ['BRIGHT', 'HONEST', 'SHARP'] },
  { a: 'FOUNDRY', b: 'METAL', c: 'KILN', answer: 'CLAY', distractors: ['TIMBER', 'MARBLE', 'COTTON'] },
];

interface ShuffledAnalogy extends AnalogyItem {
  choices: string[];
}

function buildDeck(count: number): ShuffledAnalogy[] {
  return [...ANALOGIES]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .map((item) => ({
      ...item,
      choices: [item.answer, ...item.distractors].sort(() => Math.random() - 0.5),
    }));
}

export function WordAnalogyGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [deck] = useState<ShuffledAnalogy[]>(() => buildDeck(totalRounds));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [revealed, setRevealed] = useState<string | null>(null);

  const puzzle = deck[round - 1];

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Bridge ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleChoice = (choice: string) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
    const isRight = choice === puzzle.answer;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;
    setRevealed(puzzle.answer);

    if (isRight) {
      const speedBonus = Math.max(0, Math.round((8 - elapsedSec) * 9));
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 90 + speedBonus + nextStreak * 8;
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
          (nextScore / 1550) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Analogies',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setRevealed(null);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Complete the proportional word relationship</div>

      <div key={round} className={`prompt-card analogy-card card-deal-in prompt-card-${feedback}`}>
        <div className="analogy-pair">
          <span className="analogy-pill">{puzzle.a}</span>
          <span className="analogy-arrow" aria-hidden="true">→</span>
          <span className="analogy-pill">{puzzle.b}</span>
        </div>
        <span className="analogy-as">AS</span>
        <div className="analogy-pair">
          <span className="analogy-pill">{puzzle.c}</span>
          <span className="analogy-arrow" aria-hidden="true">→</span>
          <span className={`analogy-pill analogy-slot ${revealed ? 'analogy-slot-done' : ''}`}>
            {revealed ?? '?'}
          </span>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((word) => (
          <button
            key={word}
            type="button"
            className="choice-btn"
            onClick={() => handleChoice(word)}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
