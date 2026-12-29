import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface ClozePrompt {
  before: string;
  after: string;
  answer: string;
  distractors: [string, string, string];
}

const CLOZE_BANK: ClozePrompt[] = [
  {
    before: 'Her ',
    after: ' explanation turned a tangled policy into three simple steps.',
    answer: 'LUCID',
    distractors: ['OPAQUE', 'ERRATIC', 'TIMID'],
  },
  {
    before: 'Because rainfall was ',
    after: ', the valley reservoir dropped to historic lows.',
    answer: 'SCARCE',
    distractors: ['ABUNDANT', 'CANDID', 'NIMBLE'],
  },
  {
    before: 'A ',
    after: ' memo fits on half a page without losing any vital detail.',
    answer: 'CONCISE',
    distractors: ['VERBOSE', 'FRAGILE', 'STAGNANT'],
  },
  {
    before: 'The climber stayed ',
    after: ' even as wind rattled the ridge camp.',
    answer: 'SERENE',
    distractors: ['FRANTIC', 'HOLLOW', 'BRITTLE'],
  },
  {
    before: 'Their ',
    after: ' design solved an issue no rival team had noticed.',
    answer: 'NOVEL',
    distractors: ['OBSOLETE', 'MUNDANE', 'BLUNT'],
  },
  {
    before: 'After weeks of debate, the committee reached a ',
    after: ' decision.',
    answer: 'UNANIMOUS',
    distractors: ['AMBIGUOUS', 'TURBULENT', 'PETTY'],
  },
  {
    before: 'The ',
    after: ' negotiator calmed both sides with quiet diplomacy.',
    answer: 'TACTFUL',
    distractors: ['RECKLESS', 'HARSH', 'SLOPPY'],
  },
  {
    before: 'Only a ',
    after: ' observer noticed the tiny watermark on the forged note.',
    answer: 'KEEN',
    distractors: ['DROWSY', 'TRIVIAL', 'DULL'],
  },
  {
    before: 'Wildflowers ',
    after: ' across the meadow right after spring showers.',
    answer: 'THRIVE',
    distractors: ['WITHER', 'FALTER', 'SHRINK'],
  },
  {
    before: 'Living ',
    after: ' allowed the founders to stretch their seed budget for two years.',
    answer: 'FRUGALLY',
    distractors: ['LAVISHLY', 'VAGUELY', 'LOUDLY'],
  },
  {
    before: 'The scientist offered ',
    after: ' evidence that immediately settled the dispute.',
    answer: 'COMPELLING',
    distractors: ['FLIMSY', 'TRIVIAL', 'HAZY'],
  },
  {
    before: 'Instead of rushing, she took a ',
    after: ' approach to each chess move.',
    answer: 'DELIBERATE',
    distractors: ['HASTY', 'RANDOM', 'CARELESS'],
  },
  {
    before: 'The bridge was engineered to remain ',
    after: ' through coastal gales.',
    answer: 'ROBUST',
    distractors: ['FEEBLE', 'TAME', 'SHALLOW'],
  },
  {
    before: 'His ',
    after: ' critique was honest yet respectful.',
    answer: 'CANDID',
    distractors: ['EVASIVE', 'CRYPTIC', 'STALE'],
  },
  {
    before: 'One bold discovery became the ',
    after: ' for an entire field of research.',
    answer: 'CATALYST',
    distractors: ['OBSTACLE', 'REMNANT', 'DETOUR'],
  },
  {
    before: 'The orchestra played in seamless ',
    after: ' from the opening bar.',
    answer: 'HARMONY',
    distractors: ['DISCORD', 'CLUTTER', 'STATIC'],
  },
  {
    before: 'Thick fog made the harbor entrance almost completely ',
    after: '.',
    answer: 'OPAQUE',
    distractors: ['CRYSTAL', 'BRISK', 'ARID'],
  },
  {
    before: 'A ',
    after: ' mind adapts effortlessly when priorities shift.',
    answer: 'FLEXIBLE',
    distractors: ['RIGID', 'BRITTLE', 'STUBBORN'],
  },
];

interface ActiveCloze extends ClozePrompt {
  choices: string[];
}

function pickCloze(used: Set<string>): ActiveCloze {
  const pool = CLOZE_BANK.filter((item) => !used.has(item.answer));
  const list = pool.length > 0 ? pool : CLOZE_BANK;
  const chosen = list[Math.floor(Math.random() * list.length)];
  used.add(chosen.answer);
  return {
    ...chosen,
    choices: [chosen.answer, ...chosen.distractors].sort(() => Math.random() - 0.5),
  };
}

export function ContextFillGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);
  const usedRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [prompt, setPrompt] = useState<ActiveCloze>(() => pickCloze(usedRef.current));
  const [nonce, setNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [filledWord, setFilledWord] = useState<string | null>(null);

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
              (stats.score / 1950) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Completed',
              summaryStatValue: `${stats.correct} lines`,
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
    if (finishedRef.current || filledWord !== null) return;
    setAttempts((a) => a + 1);
    setFilledWord(prompt.answer);

    if (word === prompt.answer) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 75 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    timerRef.current = window.setTimeout(() => {
      setFilledWord(null);
      setFeedback('idle');
      setNonce((n) => n + 1);
      setPrompt(pickCloze(usedRef.current));
    }, 380);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Choose the exact word that completes the sentence</div>

      <div key={nonce} className={`prompt-card cloze-card card-deal-in prompt-card-${feedback}`}>
        <p className="cloze-sentence">
          {prompt.before}
          <span className={`cloze-blank ${filledWord ? 'cloze-blank-filled' : ''}`}>
            {filledWord ?? '______'}
          </span>
          {prompt.after}
        </p>
      </div>

      <div className="choice-grid-2x2">
        {prompt.choices.map((word) => (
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
