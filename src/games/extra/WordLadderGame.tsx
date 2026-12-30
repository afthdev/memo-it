import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface LadderBridge {
  start: string;
  answer: string;
  end: string;
  decoys: [string, string, string];
}

// Every bridge strictly requires changing exactly ONE letter from start -> answer AND answer -> end.
const BRIDGES: LadderBridge[] = [
  { start: 'COLD', answer: 'CORD', end: 'CARD', decoys: ['BOLD', 'COIL', 'CART'] },
  { start: 'CARD', answer: 'WARD', end: 'WARM', decoys: ['WORM', 'HARD', 'WARE'] },
  { start: 'LEAD', answer: 'LOAD', end: 'GOAD', decoys: ['LOAF', 'GLAD', 'TOAD'] },
  { start: 'GOAD', answer: 'GOLD', end: 'GOLF', decoys: ['GOAL', 'GOOD', 'BOLD'] },
  { start: 'HATE', answer: 'HAVE', end: 'HOVE', decoys: ['HIVE', 'LATE', 'HOME'] },
  { start: 'HOVE', answer: 'LOVE', end: 'LONE', decoys: ['LOSE', 'DOVE', 'LIVE'] },
  { start: 'FISH', answer: 'FIST', end: 'FAST', decoys: ['LIST', 'MIST', 'DISH'] },
  { start: 'SHIP', answer: 'SHOP', end: 'CHOP', decoys: ['SLIP', 'SHOT', 'CHIP'] },
  { start: 'DARK', answer: 'DART', end: 'PART', decoys: ['BARK', 'DIRT', 'PAST'] },
  { start: 'MIND', answer: 'MILD', end: 'MOLD', decoys: ['MINT', 'MILE', 'WILD'] },
  { start: 'MOLD', answer: 'SOLD', end: 'SOLE', decoys: ['BOLD', 'GOLD', 'SOIL'] },
  { start: 'WORK', answer: 'PORK', end: 'PARK', decoys: ['WORD', 'PORT', 'BARK'] },
];

export function WordLadderGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [rungs] = useState(() =>
    [...BRIDGES].sort(() => Math.random() - 0.5).slice(0, totalRounds),
  );
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const current = rungs[round - 1];
  const options = [current.answer, ...current.decoys].sort();

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Rung ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (word: string) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (word === current.answer) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 100 + Math.max(0, Math.round((8 - elapsed) * 10)) + nextStreak * 9;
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
          (nextScore / 1550) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Rungs Climbed',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 320);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Find the middle word that differs by <strong>1 letter</strong> from BOTH anchors
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="ladder-bridge-visual card-deal-in">
          <span className="ladder-word-pill mono-num">{current.start}</span>
          <span aria-hidden="true">→</span>
          <span className="ladder-word-pill ladder-word-slot mono-num">? ? ? ?</span>
          <span aria-hidden="true">→</span>
          <span className="ladder-word-pill ladder-word-goal mono-num">{current.end}</span>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {options.map((w) => (
          <button
            key={w}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(w)}
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}
