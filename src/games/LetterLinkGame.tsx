import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface ChainPuzzle {
  left: string;
  right: string;
  answer: string;
  distractors: [string, string, string];
}

const CHAINS: ChainPuzzle[] = [
  { left: 'SUN', right: 'BOX', answer: 'LIGHT', distractors: ['FLOWER', 'RISE', 'GLASS'] },
  { left: 'SNOW', right: 'PARK', answer: 'BALL', distractors: ['STORM', 'DRIFT', 'FLAKE'] },
  { left: 'BOOK', right: 'UP', answer: 'MARK', distractors: ['SHELF', 'CASE', 'WORM'] },
  { left: 'RAIN', right: 'TIE', answer: 'BOW', distractors: ['DROP', 'COAT', 'FALL'] },
  { left: 'FIRE', right: 'BENCH', answer: 'WORK', distractors: ['PLACE', 'SIDE', 'TRUCK'] },
  { left: 'FOOT', right: 'HOUSE', answer: 'WARE', distractors: ['STEP', 'PRINT', 'BALL'] },
  { left: 'STAR', right: 'BOWL', answer: 'FISH', distractors: ['DUST', 'LIGHT', 'SHIP'] },
  { left: 'KEY', right: 'WALK', answer: 'BOARD', distractors: ['HOLE', 'NOTE', 'RING'] },
  { left: 'WATER', right: 'OUT', answer: 'FALL', distractors: ['MARK', 'PROOF', 'SHED'] },
  { left: 'HAND', right: 'SHOP', answer: 'BOOK', distractors: ['SHAKE', 'MADE', 'CRAFT'] },
  { left: 'BACK', right: 'STICK', answer: 'YARD', distractors: ['PACK', 'BONE', 'DROP'] },
  { left: 'MOON', right: 'HOUSE', answer: 'LIGHT', distractors: ['BEAM', 'WALK', 'STONE'] },
  { left: 'SEA', right: 'LINE', answer: 'SHORE', distractors: ['SHELL', 'HORSE', 'PORT'] },
  { left: 'GOLD', right: 'NET', answer: 'FISH', distractors: ['MINE', 'SMITH', 'RUSH'] },
  { left: 'AIR', right: 'HOLE', answer: 'PORT', distractors: ['CRAFT', 'FIELD', 'PLANE'] },
  { left: 'TIME', right: 'CLOTH', answer: 'TABLE', distractors: ['PIECE', 'LINE', 'KEEPER'] },
  { left: 'HEAD', right: 'UP', answer: 'LINE', distractors: ['PHONE', 'BAND', 'WIND'] },
  { left: 'CAMP', right: 'FLY', answer: 'FIRE', distractors: ['SITE', 'GROUND', 'STOVE'] },
  { left: 'DAY', right: 'FAST', answer: 'BREAK', distractors: ['DREAM', 'LIGHT', 'TIME'] },
  { left: 'TREE', right: 'BOAT', answer: 'HOUSE', distractors: ['LINE', 'TOP', 'BARK'] },
];

interface ActiveChain extends ChainPuzzle {
  choices: string[];
}

function makeChainDeck(count: number): ActiveChain[] {
  return [...CHAINS]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .map((c) => ({
      ...c,
      choices: [c.answer, ...c.distractors].sort(() => Math.random() - 0.5),
    }));
}

export function LetterLinkGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [deck] = useState<ActiveChain[]>(() => makeChainDeck(totalRounds));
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
      progressLabel: `Chain ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleSelect = (choice: string) => {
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
          summaryStatLabel: 'Chains Linked',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setRevealed(null);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 360);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Find the bridge word that forms two real compounds</div>

      <div key={round} className={`prompt-card chain-stage card-deal-in prompt-card-${feedback}`}>
        <div className="chain-bridge-row">
          <span className="chain-anchor">{puzzle.left}</span>
          <span className="chain-plus" aria-hidden="true">+</span>
          <span className={`chain-slot ${revealed ? 'chain-slot-filled glyph-pop' : ''}`}>
            {revealed ?? '?'}
          </span>
          <span className="chain-plus" aria-hidden="true">+</span>
          <span className="chain-anchor">{puzzle.right}</span>
        </div>
        {revealed && (
          <span className="chain-preview mono-num">
            {puzzle.left}{revealed} · {revealed}{puzzle.right}
          </span>
        )}
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((word) => (
          <button
            key={word}
            type="button"
            className="choice-btn"
            onClick={() => handleSelect(word)}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
