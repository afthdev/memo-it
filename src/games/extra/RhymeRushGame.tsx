import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface RhymeItem {
  anchor: string;
  answer: string;
  decoys: [string, string, string];
}

const RHYME_BANK: RhymeItem[] = [
  { anchor: 'DOUGH', answer: 'GLOW', decoys: ['ROUGH', 'COUGH', 'THROUGH'] },
  { anchor: 'CHOIR', answer: 'WIRE', decoys: ['CHAIR', 'CHORE', 'CHEER'] },
  { anchor: 'GAUGE', answer: 'STAGE', decoys: ['GOUGE', 'HUGE', 'BADGE'] },
  { anchor: 'WEIGHT', answer: 'SLATE', decoys: ['HEIGHT', 'NIGHT', 'WHEAT'] },
  { anchor: 'BREAD', answer: 'SHED', decoys: ['BEAD', 'PLEAD', 'FREED'] },
  { anchor: 'COUGH', answer: 'SCOFF', decoys: ['BOUGH', 'TOUGH', 'THOUGH'] },
  { anchor: 'PLAID', answer: 'GLAD', decoys: ['PAID', 'RAID', 'MAID'] },
  { anchor: 'SWORD', answer: 'BOARD', decoys: ['WORD', 'CURD', 'HERD'] },
  { anchor: 'AISLE', answer: 'SMILE', decoys: ['SAIL', 'RAIL', 'BAIL'] },
  { anchor: 'LOOSE', answer: 'JUICE', decoys: ['CHOOSE', 'NOSE', 'ROSE'] },
  { anchor: 'STEAK', answer: 'BRAKE', decoys: ['SPEAK', 'BEAK', 'STREAK'] },
  { anchor: 'FLOOD', answer: 'MUD', decoys: ['WOOD', 'MOOD', 'STOOD'] },
  { anchor: 'QUAY', answer: 'FREE', decoys: ['PLAY', 'SWAY', 'GRAY'] },
  { anchor: 'SUITE', answer: 'FLEET', decoys: ['SUIT', 'FLUTE', 'MUTE'] },
  { anchor: 'WREATH', answer: 'TEETH', decoys: ['BREATH', 'DEATH', 'WEALTH'] },
  { anchor: 'TOUGH', answer: 'BLUFF', decoys: ['THOUGH', 'TROUGH', 'BOUGH'] },
];

export function RhymeRushGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [deck] = useState(() => [...RHYME_BANK].sort(() => Math.random() - 0.5));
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
              (s.score / 1850) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Rhymes Found',
              summaryStatValue: `${s.correct} rhymes`,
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
  const choices = [item.answer, ...item.decoys].sort((a, b) => a.localeCompare(b));

  const handlePick = (word: string) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    if (word === item.answer) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 80 + Math.min(nextStreak, 12) * 9);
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
      <div className="game-banner">
        Tap the TRUE spoken rhyme — don&apos;t get tricked by spelling!
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <span className="intro-hint">RHYMES WITH</span>
        <strong key={idx} className="card-deal-in" style={{ fontSize: '2.4rem', letterSpacing: '0.07em' }}>
          {item.anchor}
        </strong>
      </div>

      <div className="choice-grid-2x2">
        {choices.map((opt) => (
          <button
            key={opt}
            type="button"
            className="choice-btn"
            onClick={() => handlePick(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
