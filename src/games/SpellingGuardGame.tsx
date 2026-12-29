import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface SpellingItem {
  shown: string;
  correct: string;
  isValid: boolean;
}

const SPELLING_BANK: SpellingItem[] = [
  { shown: 'ACCOMMODATE', correct: 'ACCOMMODATE', isValid: true },
  { shown: 'ACCOMODATE', correct: 'ACCOMMODATE', isValid: false },
  { shown: 'DEFINITELY', correct: 'DEFINITELY', isValid: true },
  { shown: 'DEFINATELY', correct: 'DEFINITELY', isValid: false },
  { shown: 'PERSEVERANCE', correct: 'PERSEVERANCE', isValid: true },
  { shown: 'PERSEVERENCE', correct: 'PERSEVERANCE', isValid: false },
  { shown: 'NECESSARY', correct: 'NECESSARY', isValid: true },
  { shown: 'NECCESSARY', correct: 'NECESSARY', isValid: false },
  { shown: 'MILLENNIUM', correct: 'MILLENNIUM', isValid: true },
  { shown: 'MILLENIUM', correct: 'MILLENNIUM', isValid: false },
  { shown: 'SEPARATE', correct: 'SEPARATE', isValid: true },
  { shown: 'SEPERATE', correct: 'SEPARATE', isValid: false },
  { shown: 'RHYTHM', correct: 'RHYTHM', isValid: true },
  { shown: 'RYTHM', correct: 'RHYTHM', isValid: false },
  { shown: 'OCCURRENCE', correct: 'OCCURRENCE', isValid: true },
  { shown: 'OCURRENCE', correct: 'OCCURRENCE', isValid: false },
  { shown: 'PRIVILEGE', correct: 'PRIVILEGE', isValid: true },
  { shown: 'PRIVILEDGE', correct: 'PRIVILEGE', isValid: false },
  { shown: 'CONSCIENCE', correct: 'CONSCIENCE', isValid: true },
  { shown: 'CONSCENCE', correct: 'CONSCIENCE', isValid: false },
  { shown: 'RECOMMEND', correct: 'RECOMMEND', isValid: true },
  { shown: 'RECCOMEND', correct: 'RECOMMEND', isValid: false },
  { shown: 'CONSCIOUS', correct: 'CONSCIOUS', isValid: true },
  { shown: 'CONCIOUS', correct: 'CONSCIOUS', isValid: false },
  { shown: 'FLUORESCENT', correct: 'FLUORESCENT', isValid: true },
  { shown: 'FLOURESCENT', correct: 'FLUORESCENT', isValid: false },
  { shown: 'QUESTIONNAIRE', correct: 'QUESTIONNAIRE', isValid: true },
  { shown: 'QUESTIONAIRE', correct: 'QUESTIONNAIRE', isValid: false },
  { shown: 'EMBARRASS', correct: 'EMBARRASS', isValid: true },
  { shown: 'EMBARASS', correct: 'EMBARRASS', isValid: false },
  { shown: 'MAINTENANCE', correct: 'MAINTENANCE', isValid: true },
  { shown: 'MAINTAINANCE', correct: 'MAINTENANCE', isValid: false },
  { shown: 'INDISPENSABLE', correct: 'INDISPENSABLE', isValid: true },
  { shown: 'INDISPENSIBLE', correct: 'INDISPENSABLE', isValid: false },
  { shown: 'THRESHOLD', correct: 'THRESHOLD', isValid: true },
  { shown: 'THRESHHOLD', correct: 'THRESHOLD', isValid: false },
  { shown: 'BUREAUCRACY', correct: 'BUREAUCRACY', isValid: true },
  { shown: 'BEAUROCRACY', correct: 'BUREAUCRACY', isValid: false },
  { shown: 'DISCIPLINE', correct: 'DISCIPLINE', isValid: true },
  { shown: 'DISIPLINE', correct: 'DISCIPLINE', isValid: false },
];

function pickSpelling(used: Set<string>): SpellingItem {
  const pool = SPELLING_BANK.filter((item) => !used.has(item.shown));
  const list = pool.length > 0 ? pool : SPELLING_BANK;
  const chosen = list[Math.floor(Math.random() * list.length)];
  used.add(chosen.shown);
  return chosen;
}

export function SpellingGuardGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);
  const usedRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<number | null>(null);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [item, setItem] = useState<SpellingItem>(() => pickSpelling(usedRef.current));
  const [nonce, setNonce] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [correctionMsg, setCorrectionMsg] = useState<string | null>(null);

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
              (stats.score / 2250) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Proofread',
              summaryStatValue: `${stats.correct} words`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleJudge = (claimsValid: boolean) => {
    if (finishedRef.current || correctionMsg !== null) return;
    setAttempts((a) => a + 1);

    if (claimsValid === item.isValid) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 58 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    if (!item.isValid) {
      setCorrectionMsg(`Correct spelling: ${item.correct}`);
    } else {
      setCorrectionMsg('Valid English spelling');
    }

    timerRef.current = window.setTimeout(() => {
      setCorrectionMsg(null);
      setFeedback('idle');
      setNonce((n) => n + 1);
      setItem(pickSpelling(usedRef.current));
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {correctionMsg ?? 'Audit the editorial proof card — is it spelled correctly?'}
      </div>

      <div className={`prompt-card spelling-card prompt-card-${feedback}`}>
        <span className="percent-kicker">PROOFREAD ENTRY</span>
        <strong key={nonce} className="spelling-word card-deal-in">
          {item.shown}
        </strong>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleJudge(false)}
        >
          MISSPELLED
          <span className="choice-sub">Contains a typo</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleJudge(true)}
        >
          CORRECT
          <span className="choice-sub">Spelled properly</span>
        </button>
      </div>
    </div>
  );
}
