import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface VaultItem {
  id: string;
  label: string;
  color: string;
  code: string;
}

const VAULT_EMBLEMS = [
  { id: 'diamond', label: 'Prism', color: '#3F51B5' },
  { id: 'triangle', label: 'Peak', color: '#15803D' },
  { id: 'circle', label: 'Sun', color: '#D97706' },
  { id: 'hex', label: 'Hex', color: '#0369A1' },
  { id: 'star', label: 'Nova', color: '#DC2626' },
  { id: 'moon', label: 'Orbit', color: '#7E22CE' },
];

function VaultEmblemSvg({ id, color, size = 34 }: { id: string; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {id === 'diamond' && <polygon points="20,6 34,20 20,34 6,20" fill={color} />}
      {id === 'triangle' && <polygon points="20,7 34,32 6,32" fill={color} />}
      {id === 'circle' && (
        <>
          <circle cx="20" cy="20" r="13" fill={color} />
          <circle cx="20" cy="20" r="5" fill="#FFFFFF" />
        </>
      )}
      {id === 'hex' && (
        <polygon points="20,6 32,13 32,27 20,34 8,27 8,13" fill={color} />
      )}
      {id === 'star' && (
        <path d="M20 5L24 16L35 20L24 24L20 35L16 24L5 20L16 16Z" fill={color} />
      )}
      {id === 'moon' && (
        <path d="M25 8A12.5 12.5 0 1 0 32 28A9.5 9.5 0 1 1 25 8Z" fill={color} />
      )}
    </svg>
  );
}

function createWave(count: number): VaultItem[] {
  const chosen = [...VAULT_EMBLEMS].sort(() => Math.random() - 0.5).slice(0, count);
  const usedCodes = new Set<string>();
  return chosen.map((e) => {
    let code = String(Math.floor(Math.random() * 88) + 11);
    while (usedCodes.has(code)) {
      code = String(Math.floor(Math.random() * 88) + 11);
    }
    usedCodes.add(code);
    return { ...e, code };
  });
}

export function IconVaultGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const waveSizes = difficulty === 'casual' ? [3, 4, 5] : difficulty === 'intense' ? [4, 5, 6] : [4, 5, 6];
  const studyMs = difficulty === 'intense' ? 4800 : difficulty === 'casual' ? 7000 : 5800;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [waveIdx, setWaveIdx] = useState(0);
  const [phase, setPhase] = useState<'study' | 'quiz'>('study');
  const [items, setItems] = useState<VaultItem[]>(() => createWave(waveSizes[0]));
  const [quizOrder, setQuizOrder] = useState<VaultItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const totalQuestions = waveSizes.reduce((s, n) => s + n, 0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Wave ${waveIdx + 1}/${waveSizes.length}`,
      progressPercent: (attempts / totalQuestions) * 100,
    });
  }, [score, streak, waveIdx, waveSizes.length, attempts, totalQuestions, onHudChange]);

  useEffect(() => {
    if (phase !== 'study') return;
    const t = window.setTimeout(() => {
      setQuizOrder([...items].sort(() => Math.random() - 0.5));
      setQuizIdx(0);
      setPhase('quiz');
    }, studyMs);
    return () => window.clearTimeout(t);
  }, [phase, items, studyMs]);

  const currentTarget = quizOrder[quizIdx];

  const handleAnswer = (pickedId: string) => {
    if (finishedRef.current || phase !== 'quiz' || !currentTarget || feedback !== 'idle') return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (pickedId === currentTarget.id) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 95 + waveIdx * 25 + nextStreak * 10;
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
      setFeedback('idle');
      if (quizIdx + 1 < quizOrder.length) {
        setQuizIdx((q) => q + 1);
      } else if (waveIdx + 1 < waveSizes.length) {
        const nextW = waveIdx + 1;
        setWaveIdx(nextW);
        setItems(createWave(waveSizes[nextW]));
        setPhase('study');
      } else {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / totalQuestions) * 100);
        const normalized = clampScore(
          (nextScore / 2250) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Pairs Recalled',
          summaryStatValue: `${nextCorrect}/${totalQuestions}`,
        });
      }
    }, 280);
  };

  if (phase === 'study') {
    return (
      <div className="game-stage">
        <div className="game-banner">
          Wave {waveIdx + 1}: Memorize each emblem &amp; its 2-digit vault code
        </div>

        <div className="matrix-meta-bar">
          <div className="matrix-preview-track" aria-hidden="true">
            <div
              key={`study-${waveIdx}`}
              className="matrix-preview-fill"
              style={{ animationDuration: `${studyMs}ms` }}
            />
          </div>
        </div>

        <div className="vault-study-grid">
          {items.map((item) => (
            <div key={item.id} className="vault-pair-card card-deal-in">
              <VaultEmblemSvg id={item.id} color={item.color} />
              <span className="vault-pair-name">{item.label}</span>
              <strong className="vault-pair-code mono-num">{item.code}</strong>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setQuizOrder([...items].sort(() => Math.random() - 0.5));
            setQuizIdx(0);
            setPhase('quiz');
          }}
        >
          I&apos;m Ready — Quiz Me Now
        </button>
      </div>
    );
  }

  return (
    <div className="game-stage">
      <div className="game-banner">
        Which emblem was paired with vault code #{currentTarget?.code}?
      </div>

      <div className={`prompt-card vault-prompt-card prompt-card-${feedback}`}>
        <span className="vault-prompt-label">VAULT CODE</span>
        <strong className="vault-prompt-code mono-num">{currentTarget?.code}</strong>
      </div>

      <div className="vault-choice-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="choice-btn vault-choice-btn"
            onClick={() => handleAnswer(item.id)}
          >
            <VaultEmblemSvg id={item.id} color={item.color} size={30} />
            <span className="choice-sub">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
