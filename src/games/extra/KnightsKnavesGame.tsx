import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface Riddle {
  clues: string[];
  question: string;
  options: [string, string, string];
  answerIdx: number;
}

const RIDDLE_BANK: Riddle[] = [
  {
    clues: [
      'Aria says: "Both Ben and I are Knaves (liars)."',
      'Remember: Knights always tell truth; Knaves always lie.',
    ],
    question: 'What are Aria and Ben?',
    options: ['Aria is a Knave, Ben is a Knight', 'Both are Knaves', 'Aria is a Knight, Ben is a Knave'],
    answerIdx: 0,
  },
  {
    clues: [
      'Kai says: "At least one of us is a Knave."',
      'Mina stays silent.',
    ],
    question: 'What is true about Kai and Mina?',
    options: ['Kai is a Knight, Mina is a Knave', 'Both are Knights', 'Kai is a Knave, Mina is a Knight'],
    answerIdx: 0,
  },
  {
    clues: [
      'Leo says: "Nora is a Knave."',
      'Nora says: "Leo and I are the same type."',
    ],
    question: 'Who is the Knight (truth-teller)?',
    options: ['Leo is the Knight', 'Nora is the Knight', 'Both are Knaves'],
    answerIdx: 0,
  },
  {
    clues: [
      'Only ONE chest holds gold. Both labels are FALSE:',
      'Chest A: "Gold is inside Chest A." · Chest B: "Gold is in Chest A."',
    ],
    question: 'Where is the gold?',
    options: ['Chest B', 'Chest A', 'Neither chest'],
    answerIdx: 0,
  },
  {
    clues: [
      'Omar says: "Zoe always tells the truth."',
      'Zoe says: "Omar always lies."',
    ],
    question: 'Which pair is logically possible?',
    options: ['Omar is a Knave, Zoe is a Knight', 'Both are Knights', 'Omar is a Knight, Zoe is a Knave'],
    answerIdx: 0,
  },
  {
    clues: [
      'Exactly ONE of the 3 is a Knight:',
      'A says: "B is a Knave." · B says: "C is a Knave." · C says: "A and B are Knaves."',
    ],
    question: 'Who is the single Knight?',
    options: ['B is the Knight', 'A is the Knight', 'C is the Knight'],
    answerIdx: 0,
  },
  {
    clues: [
      'A sign reads: "If I am a Knight, then this bridge is safe."',
      'The sign was written by a Knight.',
    ],
    question: 'Is the bridge safe?',
    options: ['Yes, the bridge is safe', 'No, the bridge is unsafe', 'Impossible to deduce'],
    answerIdx: 0,
  },
  {
    clues: [
      'Finn says: "Exactly one of us is a Knight."',
      'Eli says: "Finn is lying."',
    ],
    question: 'What is Eli?',
    options: ['Eli is a Knave (and Finn is a Knight)', 'Eli is a Knight (and Finn is a Knave)', 'Both are Knights'],
    answerIdx: 0,
  },
  {
    clues: [
      'Box 1 says: "Gold is in Box 2."',
      'Box 2 says: "Both boxes lie." · Exactly ONE box tells the truth.',
    ],
    question: 'Which box has the gold?',
    options: ['Box 2 (Box 1 tells truth)', 'Box 1 (Box 2 tells truth)', 'Neither box'],
    answerIdx: 0,
  },
  {
    clues: [
      'Sam says: "Either I am a Knave or Pat is a Knight."',
    ],
    question: 'What must Sam and Pat be?',
    options: ['Both Sam and Pat are Knights', 'Both are Knaves', 'Sam is a Knave, Pat is a Knight'],
    answerIdx: 0,
  },
];

interface ShuffledRiddle {
  clues: string[];
  question: string;
  options: string[];
  answerIdx: number;
}

function buildRiddles(count: number): ShuffledRiddle[] {
  return [...RIDDLE_BANK]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .map((r) => {
      const tagged = r.options.map((text, idx) => ({ text, ok: idx === r.answerIdx }));
      tagged.sort(() => Math.random() - 0.5);
      return {
        clues: r.clues,
        question: r.question,
        options: tagged.map((t) => t.text),
        answerIdx: tagged.findIndex((t) => t.ok),
      };
    });
}

export function KnightsKnavesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [riddles] = useState<ShuffledRiddle[]>(() => buildRiddles(totalRounds));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const current = riddles[round - 1];

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Riddle ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (idx === current.answerIdx) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 120 + Math.max(0, Math.round((12 - elapsed) * 8)) + nextStreak * 10;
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
          (nextScore / 1500) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Riddles Cracked',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 420);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">{current.question}</div>

      <div className={`prompt-card prompt-card-${feedback}`} style={{ textAlign: 'left', gap: 10 }}>
        {current.clues.map((line, i) => (
          <p key={i} style={{ fontSize: '0.96rem', lineHeight: 1.48 }}>
            {line}
          </p>
        ))}
      </div>

      <div className="riddle-options-stack">
        {current.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn"
            style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '12px 16px' }}
            onClick={() => handlePick(idx)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
