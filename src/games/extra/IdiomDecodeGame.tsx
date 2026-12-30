import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface IdiomItem {
  phrase: string;
  meaning: string;
  decoys: [string, string, string];
}

const IDIOM_BANK: IdiomItem[] = [
  {
    phrase: 'Burn the midnight oil',
    meaning: 'Work or study late into the night',
    decoys: ['Waste valuable fuel', 'Cancel plans abruptly', 'Start a heated argument'],
  },
  {
    phrase: 'Bite the bullet',
    meaning: 'Endure a tough task with courage',
    decoys: ['Speak without thinking', 'Give up under pressure', 'Celebrate too early'],
  },
  {
    phrase: 'Cut corners',
    meaning: 'Do something cheaply by skipping quality steps',
    decoys: ['Take the scenic route', 'Design sharp geometry', 'Trim unnecessary budget cleanly'],
  },
  {
    phrase: 'Break the ice',
    meaning: 'Ease social tension and start conversation',
    decoys: ['Destroy a fragile friendship', 'Solve a math paradox', 'Cool down a conflict'],
  },
  {
    phrase: 'Hit the nail on the head',
    meaning: 'Describe a point with exact accuracy',
    decoys: ['Make a clumsy mistake', 'Build something from scratch', 'Repeat an obvious cliché'],
  },
  {
    phrase: 'Once in a blue moon',
    meaning: 'Happening extremely rarely',
    decoys: ['Only during winter storms', 'Every single month', 'When feeling nostalgic'],
  },
  {
    phrase: 'Spill the beans',
    meaning: 'Reveal secret information unintentionally',
    decoys: ['Cook an elaborate meal', 'Lose track of finances', 'Drop an important project'],
  },
  {
    phrase: 'Under the weather',
    meaning: 'Feeling slightly ill or unwell',
    decoys: ['Caught outdoors in rain', 'Unaware of current events', 'Overwhelmed by paperwork'],
  },
  {
    phrase: 'Barking up the wrong tree',
    meaning: 'Pursuing a mistaken clue or false assumption',
    decoys: ['Arguing loudly with neighbors', 'Searching in a dense forest', 'Repeating a winning tactic'],
  },
  {
    phrase: 'Cost an arm and a leg',
    meaning: 'Be extraordinarily expensive',
    decoys: ['Require intense athletic training', 'Involve extreme physical risk', 'Take years to construct'],
  },
  {
    phrase: 'A blessing in disguise',
    meaning: 'A setback that turns out to bring good fortune',
    decoys: ['A compliment hiding an insult', 'A surprise birthday celebration', 'An undercover detective'],
  },
  {
    phrase: 'Read between the lines',
    meaning: 'Infer an unstated hidden meaning',
    decoys: ['Skim a book very rapidly', 'Proofread spacing errors', 'Memorize every quotation'],
  },
];

interface ShuffledIdiom {
  phrase: string;
  options: string[];
  answerIdx: number;
}

function buildIdioms(count: number): ShuffledIdiom[] {
  return [...IDIOM_BANK]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .map((item) => {
      const tagged = [
        { text: item.meaning, ok: true },
        ...item.decoys.map((text) => ({ text, ok: false })),
      ].sort(() => Math.random() - 0.5);
      return {
        phrase: item.phrase,
        options: tagged.map((t) => t.text),
        answerIdx: tagged.findIndex((t) => t.ok),
      };
    });
}

export function IdiomDecodeGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [items] = useState<ShuffledIdiom[]>(() => buildIdioms(totalRounds));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const current = items[round - 1];

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Idiom ${round}/${totalRounds}`,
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
      nextScore += 100 + Math.max(0, Math.round((8 - elapsed) * 10)) + nextStreak * 8;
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
          summaryStatLabel: 'Idioms Decoded',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Choose the true meaning of this figurative expression</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong
          key={round}
          className="card-deal-in"
          style={{ fontSize: '1.5rem', fontFamily: 'var(--font-serif)', textAlign: 'center' }}
        >
          &ldquo;{current.phrase}&rdquo;
        </strong>
      </div>

      <div className="riddle-options-stack">
        {current.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn"
            style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '11px 15px' }}
            onClick={() => handlePick(idx)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
