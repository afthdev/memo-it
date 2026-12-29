import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type Verdict = 'true' | 'false' | 'uncertain';

interface DeductionPuzzle {
  premise1: string;
  premise2: string;
  conclusion: string;
  verdict: Verdict;
}

const NAMES = ['Aria', 'Bram', 'Ciel', 'Dax', 'Elin', 'Finn', 'Gale', 'Hana', 'Ivan', 'Juno'];
const GROUPS = ['Orbs', 'Prisms', 'Vexes', 'Lumas', 'Sparks', 'Koras', 'Runes', 'Glyphs'];
const RELATIONS = [
  { cmp: 'taller than', inv: 'shorter than' },
  { cmp: 'faster than', inv: 'slower than' },
  { cmp: 'older than', inv: 'younger than' },
  { cmp: 'heavier than', inv: 'lighter than' },
];

function generateDeduction(): DeductionPuzzle {
  const names = [...NAMES].sort(() => Math.random() - 0.5).slice(0, 3);
  const groups = [...GROUPS].sort(() => Math.random() - 0.5).slice(0, 3);
  const rel = RELATIONS[Math.floor(Math.random() * RELATIONS.length)];
  const [A, B, C] = names;
  const [X, Y, Z] = groups;

  const template = Math.floor(Math.random() * 6);
  switch (template) {
    // 1. Transitive chain -> TRUE
    case 0:
      return {
        premise1: `${A} is ${rel.cmp} ${B}.`,
        premise2: `${B} is ${rel.cmp} ${C}.`,
        conclusion: `${A} is ${rel.cmp} ${C}.`,
        verdict: 'true',
      };
    // 2. Transitive chain reversed -> FALSE
    case 1:
      return {
        premise1: `${A} is ${rel.cmp} ${B}.`,
        premise2: `${B} is ${rel.cmp} ${C}.`,
        conclusion: `${C} is ${rel.cmp} ${A}.`,
        verdict: 'false',
      };
    // 3. Common upper bound -> UNCERTAIN
    case 2:
      return {
        premise1: `${A} is ${rel.cmp} ${B}.`,
        premise2: `${A} is ${rel.cmp} ${C}.`,
        conclusion: `${B} is ${rel.cmp} ${C}.`,
        verdict: 'uncertain',
      };
    // 4. Universal inclusion -> TRUE
    case 3:
      return {
        premise1: `All ${X} are ${Y}.`,
        premise2: `All ${Y} are ${Z}.`,
        conclusion: `Every ${X.slice(0, -1)} is in ${Z}.`,
        verdict: 'true',
      };
    // 5. Disjoint set -> FALSE
    case 4:
      return {
        premise1: `All ${X} are ${Y}.`,
        premise2: `No ${Y} are ${Z}.`,
        conclusion: `Some ${X} are ${Z}.`,
        verdict: 'false',
      };
    // 6. Converse fallacy -> UNCERTAIN
    default:
      return {
        premise1: `All ${X} are ${Y}.`,
        premise2: `Some ${Y} are ${Z}.`,
        conclusion: `Some ${X} are ${Z}.`,
        verdict: 'uncertain',
      };
  }
}

export function SyllogismCheckGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [puzzle, setPuzzle] = useState<DeductionPuzzle>(() => generateDeduction());

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Case ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleVerdict = (verdict: Verdict) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
    const isRight = verdict === puzzle.verdict;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      const speedBonus = Math.max(0, Math.round((8 - elapsedSec) * 9));
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 85 + speedBonus + nextStreak * 8;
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
          summaryStatLabel: 'Verified',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generateDeduction());
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 310);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Does the conclusion logically follow from the two premises?</div>

      <div key={round} className={`prompt-card deduction-card card-deal-in prompt-card-${feedback}`}>
        <div className="premise-stack">
          <div className="premise-row">
            <span className="premise-tag mono-num">P1</span>
            <p>{puzzle.premise1}</p>
          </div>
          <div className="premise-row">
            <span className="premise-tag mono-num">P2</span>
            <p>{puzzle.premise2}</p>
          </div>
        </div>

        <div className="conclusion-box">
          <span className="conclusion-kicker">CONCLUSION</span>
          <strong>{puzzle.conclusion}</strong>
        </div>
      </div>

      <div className="choice-grid-3">
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleVerdict('true')}
        >
          TRUE
          <span className="choice-sub">Must hold</span>
        </button>
        <button
          type="button"
          className="choice-btn"
          onClick={() => handleVerdict('uncertain')}
        >
          UNCERTAIN
          <span className="choice-sub">Cannot tell</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleVerdict('false')}
        >
          FALSE
          <span className="choice-sub">Contradicts</span>
        </button>
      </div>
    </div>
  );
}
