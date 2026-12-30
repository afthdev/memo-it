import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface SliceItem {
  name: string;
  leftPath: string;
  rightPath: string;
  wholePath: string;
}

// Curated geometric shapes split cleanly along distinct seams on a 100x80 coordinate box
const SLICE_BANK: SliceItem[] = [
  {
    name: 'Hexagon',
    leftPath: 'M50,10 L20,25 L20,55 L50,70 Z',
    rightPath: 'M50,10 L80,25 L80,55 L50,70 Z',
    wholePath: 'M50,10 L80,25 L80,55 L50,70 L20,55 L20,25 Z',
  },
  {
    name: 'Trapezoid',
    leftPath: 'M32,16 L50,16 L50,64 L14,64 Z',
    rightPath: 'M50,16 L68,16 L86,64 L50,64 Z',
    wholePath: 'M32,16 L68,16 L86,64 L14,64 Z',
  },
  {
    name: 'Diamond',
    leftPath: 'M50,8 L18,40 L50,72 Z',
    rightPath: 'M50,8 L82,40 L50,72 Z',
    wholePath: 'M50,8 L82,40 L50,72 L18,40 Z',
  },
  {
    name: 'Arrowhead',
    leftPath: 'M14,24 L52,24 L52,56 L14,56 Z',
    rightPath: 'M52,12 L88,40 L52,68 Z',
    wholePath: 'M14,24 L52,24 L52,12 L88,40 L52,68 L52,56 L14,56 Z',
  },
  {
    name: 'Pentagon House',
    leftPath: 'M50,10 L20,34 L20,68 L50,68 Z',
    rightPath: 'M50,10 L80,34 L80,68 L50,68 Z',
    wholePath: 'M50,10 L80,34 L80,68 L20,68 L20,34 Z',
  },
  {
    name: 'Parallelogram',
    leftPath: 'M32,16 L58,16 L42,64 L16,64 Z',
    rightPath: 'M58,16 L84,16 L68,64 L42,64 Z',
    wholePath: 'M32,16 L84,16 L68,64 L16,64 Z',
  },
  {
    name: 'Chevron Shield',
    leftPath: 'M20,16 L50,28 L50,66 L20,52 Z',
    rightPath: 'M50,28 L80,16 L80,52 L50,66 Z',
    wholePath: 'M20,16 L50,28 L80,16 L80,52 L50,66 L20,52 Z',
  },
  {
    name: 'Hourglass',
    leftPath: 'M18,14 L50,40 L18,66 Z',
    rightPath: 'M82,14 L50,40 L82,66 Z',
    wholePath: 'M18,14 L50,40 L82,14 L82,66 L50,40 L18,66 Z',
  },
  {
    name: 'T-Block',
    leftPath: 'M16,16 L50,16 L50,66 L38,66 L38,34 L16,34 Z',
    rightPath: 'M50,16 L84,16 L84,34 L62,34 L62,66 L50,66 Z',
    wholePath: 'M16,16 L84,16 L84,34 L62,34 L62,66 L38,66 L38,34 L16,34 Z',
  },
  {
    name: 'Octagon',
    leftPath: 'M34,12 L50,12 L50,68 L34,68 L18,52 L18,28 Z',
    rightPath: 'M50,12 L66,12 L82,28 L82,52 L66,68 L50,68 Z',
    wholePath: 'M34,12 L66,12 L82,28 L82,52 L66,68 L34,68 L18,52 L18,28 Z',
  },
  {
    name: 'Crown',
    leftPath: 'M18,64 L18,22 L38,42 L50,18 L50,64 Z',
    rightPath: 'M50,18 L62,42 L82,22 L82,64 L50,64 Z',
    wholePath: 'M18,64 L18,22 L38,42 L50,18 L62,42 L82,22 L82,64 Z',
  },
  {
    name: 'Notched Arch',
    leftPath: 'M18,18 L50,18 L50,44 L36,44 L36,66 L18,66 Z',
    rightPath: 'M50,18 L82,18 L82,66 L64,66 L64,44 L50,44 Z',
    wholePath: 'M18,18 L82,18 L82,66 L64,66 L64,44 L36,44 L36,66 L18,66 Z',
  },
];

interface SliceRound {
  target: SliceItem;
  options: SliceItem[];
}

function buildRounds(total: number): SliceRound[] {
  const picked = [...SLICE_BANK].sort(() => Math.random() - 0.5).slice(0, total);
  return picked.map((target) => {
    const distractors = SLICE_BANK.filter((s) => s.name !== target.name)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  });
}

export function ShapeSliceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [rounds] = useState<SliceRound[]>(() => buildRounds(totalRounds));
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const current = rounds[round - 1];

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Slice ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (item: SliceItem) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = item.name === current.target.name;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 95 + Math.max(0, Math.round((7 - elapsed) * 10)) + nextStreak * 8;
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
          summaryStatLabel: 'Shapes Assembled',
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
      <div className="game-banner">
        Slide both fragments together along their seam — which whole shape forms?
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox="0 0 180 86"
          style={{ width: '100%', maxWidth: '240px', height: 'auto' }}
          className="card-deal-in"
          role="img"
          aria-label="Two separated geometric polygon fragments"
        >
          <g transform="translate(14 3)">
            <path d={current.target.leftPath} fill="#0F766E" stroke="var(--bg-card)" strokeWidth="1.5" />
          </g>
          <text x="90" y="47" textAnchor="middle" fill="var(--text-muted)" fontSize="16" fontWeight="800">
            +
          </text>
          <g transform="translate(66 3)">
            <path d={current.target.rightPath} fill="#D97706" stroke="var(--bg-card)" strokeWidth="1.5" />
          </g>
        </svg>
      </div>

      <div className="choice-grid-2x2">
        {current.options.map((opt) => (
          <button
            key={opt.name}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handlePick(opt)}
            aria-label={opt.name}
          >
            <svg viewBox="0 0 100 80" width="76" height="60" aria-hidden="true">
              <path d={opt.wholePath} fill="var(--text-primary)" opacity="0.86" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
