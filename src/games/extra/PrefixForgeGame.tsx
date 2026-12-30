import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface AffixItem {
  template: string;
  hint: string;
  answer: string;
  choices: [string, string, string, string];
}

const AFFIX_BANK: AffixItem[] = [
  { template: '___ + VISIBLE', hint: 'Impossible to see', answer: 'IN-', choices: ['IN-', 'UN-', 'DIS-', 'MIS-'] },
  { template: '___ + POSSIBLE', hint: 'Cannot happen', answer: 'IM-', choices: ['IM-', 'IN-', 'UN-', 'DE-'] },
  { template: '___ + REGULAR', hint: 'Not following a pattern', answer: 'IR-', choices: ['IR-', 'IL-', 'UN-', 'DIS-'] },
  { template: '___ + LOGICAL', hint: 'Lacking reason', answer: 'IL-', choices: ['IL-', 'IR-', 'IN-', 'MIS-'] },
  { template: '___ + HONEST', hint: 'Untruthful', answer: 'DIS-', choices: ['DIS-', 'IN-', 'IM-', 'NON-'] },
  { template: '___ + UNDERSTAND', hint: 'Interpret wrongly', answer: 'MIS-', choices: ['MIS-', 'UN-', 'RE-', 'DE-'] },
  { template: 'CRED + ___', hint: 'Believable & trustworthy', answer: '-IBLE', choices: ['-IBLE', '-ABLE', '-OUS', '-IVE'] },
  { template: 'RELI + ___', hint: 'Consistently dependable', answer: '-ABLE', choices: ['-ABLE', '-IBLE', '-MENT', '-TION'] },
  { template: '___ + COMPLETE', hint: 'Missing parts', answer: 'IN-', choices: ['IN-', 'IM-', 'DIS-', 'IR-'] },
  { template: '___ + RESPONSIBLE', hint: 'Careless of consequences', answer: 'IR-', choices: ['IR-', 'IN-', 'UN-', 'IM-'] },
  { template: '___ + PATIENT', hint: 'Eager, unwilling to wait', answer: 'IM-', choices: ['IM-', 'IN-', 'UN-', 'DIS-'] },
  { template: '___ + LEGAL', hint: 'Forbidden by law', answer: 'IL-', choices: ['IL-', 'IN-', 'UN-', 'DIS-'] },
  { template: 'COURAGE + ___', hint: 'Brave and fearless', answer: '-OUS', choices: ['-OUS', '-FUL', '-ABLE', '-ITY'] },
  { template: '___ + ACTIVATE', hint: 'Shut down a system', answer: 'DE-', choices: ['DE-', 'UN-', 'IM-', 'MIS-'] },
  { template: '___ + APPEAR', hint: 'Vanish from sight', answer: 'DIS-', choices: ['DIS-', 'UN-', 'IN-', 'DE-'] },
  { template: 'HARMON + ___', hint: 'In pleasant agreement', answer: '-IOUS', choices: ['-IOUS', '-ABLE', '-MENT', '-LESS'] },
];

export function PrefixForgeGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [deck] = useState(() => [...AFFIX_BANK].sort(() => Math.random() - 0.5));
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const s = latestRef.current;
            const accuracy = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 1950) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Words Forged',
              summaryStatValue: `${s.correct} words`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const item = deck[idx % deck.length];
  const shuffledOpts = [...item.choices].sort((a, b) => a.localeCompare(b));

  const handlePick = (affix: string) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    if (affix === item.answer) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 75 + Math.min(nextStreak, 12) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setIdx((i) => i + 1);
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Select the authentic English prefix or suffix</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong key={idx} className="mono-num card-deal-in" style={{ fontSize: '1.85rem' }}>
          {item.template}
        </strong>
        <span className="intro-hint" style={{ marginTop: 8 }}>
          Meaning: {item.hint}
        </span>
      </div>

      <div className="choice-grid-2x2">
        {shuffledOpts.map((opt) => (
          <button
            key={opt}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
