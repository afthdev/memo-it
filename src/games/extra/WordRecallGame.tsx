import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const WORD_POOL = [
  'LANTERN', 'HARBOR', 'QUARTZ', 'ORCHARD', 'COMPASS', 'VELVET', 'CANYON', 'ANCHOR',
  'MEADOW', 'GLACIER', 'TIMBER', 'FALCON', 'CITRUS', 'MARBLE', 'PRISM', 'VOYAGE',
  'BEACON', 'PARCHMENT', 'SUMMIT', 'COBALT', 'WILLOW', 'SATCHEL', 'COPPER', 'CEDAR',
  'HORIZON', 'THISTLE', 'GARNET', 'PEBBLE', 'BREEZE', 'FLANNEL', 'ARCHIVE', 'SPARROW',
  'FOUNDRY', 'ISLAND', 'PENDULUM', 'TURBINE', 'SAFFRON', 'SOLSTICE', 'VESSEL', 'CANOPY',
];

interface WordWave {
  targets: string[];
  quiz: { word: string; seen: boolean }[];
}

function buildWave(wordCount: number): WordWave {
  const shuffled = [...WORD_POOL].sort(() => Math.random() - 0.5);
  const targets = shuffled.slice(0, wordCount);
  const decoys = shuffled.slice(wordCount, wordCount * 2);
  const quiz = [
    ...targets.map((word) => ({ word, seen: true })),
    ...decoys.map((word) => ({ word, seen: false })),
  ].sort(() => Math.random() - 0.5);
  return { targets, quiz };
}

export function WordRecallGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const waveSizes = difficulty === 'casual' ? [4, 5, 6] : difficulty === 'intense' ? [6, 7, 8] : [5, 6, 7];
  const studyMs = difficulty === 'casual' ? 6200 : difficulty === 'intense' ? 4400 : 5200;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [waveIdx, setWaveIdx] = useState(0);
  const [phase, setPhase] = useState<'study' | 'quiz'>('study');
  const [wave, setWave] = useState<WordWave>(() => buildWave(waveSizes[0]));
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const totalQuizCount = waveSizes.reduce((s, n) => s + n * 2, 0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Wave ${waveIdx + 1}/${waveSizes.length} · ${phase === 'study' ? 'Memorize' : `${qIdx + 1}/${wave.quiz.length}`}`,
      progressPercent: (attempts / totalQuizCount) * 100,
    });
  }, [score, streak, waveIdx, waveSizes.length, phase, qIdx, wave.quiz.length, attempts, totalQuizCount, onHudChange]);

  useEffect(() => {
    if (phase !== 'study') return;
    const id = window.setTimeout(() => setPhase('quiz'), studyMs);
    return () => window.clearTimeout(id);
  }, [phase, waveIdx, studyMs]);

  const handleAnswer = (claimsSeen: boolean) => {
    if (finishedRef.current || phase !== 'quiz') return;
    const item = wave.quiz[qIdx];
    const nextAttempts = attempts + 1;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;
    let nextScore = score;

    if (claimsSeen === item.seen) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 60 + Math.min(nextStreak, 12) * 8;
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setFeedback('bad');
      sound.wrong();
    }

    setAttempts(nextAttempts);
    setCorrect(nextCorrect);
    setStreak(nextStreak);
    setBestStreak(nextBest);
    setScore(nextScore);

    window.setTimeout(() => setFeedback('idle'), 200);

    if (qIdx + 1 < wave.quiz.length) {
      setQIdx(qIdx + 1);
    } else if (waveIdx + 1 < waveSizes.length) {
      const nextW = waveIdx + 1;
      setWaveIdx(nextW);
      setWave(buildWave(waveSizes[nextW]));
      setQIdx(0);
      setPhase('study');
    } else if (!finishedRef.current) {
      finishedRef.current = true;
      sound.complete();
      const accuracy = Math.round((nextCorrect / nextAttempts) * 100);
      const normalized = clampScore(
        (nextScore / 2600) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
      );
      onComplete({
        rawScore: nextScore,
        normalizedScore: normalized,
        accuracy,
        durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
        bestStreak: nextBest,
        roundsCompleted: nextCorrect,
        summaryStatLabel: 'Words Recalled',
        summaryStatValue: `${nextCorrect}/${nextAttempts}`,
      });
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'study'
          ? `Memorize all ${wave.targets.length} words before the vault shuts!`
          : 'Was this word in the vault?'}
      </div>

      {phase === 'study' ? (
        <div className="prompt-card">
          <div className="matrix-preview-track" style={{ width: '100%', marginBottom: 12 }} aria-hidden="true">
            <div
              key={`study-${waveIdx}`}
              className="matrix-preview-fill"
              style={{ animationDuration: `${studyMs}ms` }}
            />
          </div>
          <div className="word-vault-grid">
            {wave.targets.map((w) => (
              <span key={w} className="word-vault-chip">
                {w}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => {
              sound.tap();
              setPhase('quiz');
            }}
          >
            I&apos;m Ready Now
          </button>
        </div>
      ) : (
        <>
          <div className={`prompt-card prompt-card-${feedback}`}>
            <strong key={`${waveIdx}-${qIdx}`} className="card-deal-in" style={{ fontSize: '2rem', letterSpacing: '0.06em' }}>
              {wave.quiz[qIdx].word}
            </strong>
          </div>
          <div className="choice-grid-2">
            <button type="button" className="choice-btn choice-btn-yes" onClick={() => handleAnswer(true)}>
              SEEN
              <span className="choice-sub">In the vault</span>
            </button>
            <button type="button" className="choice-btn choice-btn-no" onClick={() => handleAnswer(false)}>
              NEW
              <span className="choice-sub">Decoy word</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
