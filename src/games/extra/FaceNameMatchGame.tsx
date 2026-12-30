import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface ProfileCard {
  id: string;
  name: string;
  role: string;
  accent: string;
  shape: 'circle' | 'hex' | 'diamond' | 'rounded';
  emblem: string;
}

const ROSTER_BANK: ProfileCard[] = [
  { id: 'mina', name: 'Mina', role: 'Pilot', accent: '#3F51B5', shape: 'circle', emblem: '✈' },
  { id: 'leo', name: 'Leo', role: 'Baker', accent: '#D97706', shape: 'rounded', emblem: '🥐' },
  { id: 'aria', name: 'Aria', role: 'Botanist', accent: '#15803D', shape: 'hex', emblem: '🌿' },
  { id: 'kai', name: 'Kai', role: 'Architect', accent: '#0369A1', shape: 'diamond', emblem: '📐' },
  { id: 'nora', name: 'Nora', role: 'Violinist', accent: '#7E22CE', shape: 'circle', emblem: '🎻' },
  { id: 'omar', name: 'Omar', role: 'Astronomer', accent: '#0F766E', shape: 'hex', emblem: '🔭' },
  { id: 'zoe', name: 'Zoe', role: 'Chef', accent: '#DC2626', shape: 'rounded', emblem: '🍳' },
  { id: 'finn', name: 'Finn', role: 'Diver', accent: '#0284C7', shape: 'diamond', emblem: '🤿' },
];

function PortraitBadge({ card }: { card: ProfileCard }) {
  return (
    <div
      className="roster-avatar-badge"
      style={{ backgroundColor: `${card.accent}1F`, borderColor: card.accent }}
    >
      <span style={{ fontSize: '1.7rem' }} aria-hidden="true">
        {card.emblem}
      </span>
    </div>
  );
}

export function FaceNameMatchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const waveSizes = difficulty === 'casual' ? [4, 4] : difficulty === 'intense' ? [5, 6] : [4, 5];
  const studyMs = difficulty === 'casual' ? 7500 : difficulty === 'intense' ? 5200 : 6200;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [waveIdx, setWaveIdx] = useState(0);
  const [phase, setPhase] = useState<'study' | 'quiz'>('study');
  const [cards, setCards] = useState<ProfileCard[]>(() =>
    [...ROSTER_BANK].sort(() => Math.random() - 0.5).slice(0, waveSizes[0]),
  );
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const totalQs = waveSizes.reduce((s, n) => s + n, 0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Wave ${waveIdx + 1}/${waveSizes.length}`,
      progressPercent: (attempts / totalQs) * 100,
    });
  }, [score, streak, waveIdx, waveSizes.length, attempts, totalQs, onHudChange]);

  useEffect(() => {
    if (phase !== 'study') return;
    const id = window.setTimeout(() => setPhase('quiz'), studyMs);
    return () => window.clearTimeout(id);
  }, [phase, waveIdx, studyMs]);

  const currentCard = cards[qIdx];
  const options = [...cards]
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, Math.min(4, cards.length));
  if (currentCard && !options.some((o) => o.id === currentCard.id)) {
    options[0] = currentCard;
  }

  const handlePick = (picked: ProfileCard) => {
    if (phase !== 'quiz' || feedback !== 'idle' || finishedRef.current) return;
    const nextAttempts = attempts + 1;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;
    let nextScore = score;

    if (picked.id === currentCard.id) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 110 + nextStreak * 10;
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

    window.setTimeout(() => {
      setFeedback('idle');
      if (qIdx + 1 < cards.length) {
        setQIdx(qIdx + 1);
      } else if (waveIdx + 1 < waveSizes.length) {
        const nextW = waveIdx + 1;
        setWaveIdx(nextW);
        setCards([...ROSTER_BANK].sort(() => Math.random() - 0.5).slice(0, waveSizes[nextW]));
        setQIdx(0);
        setPhase('study');
      } else if (!finishedRef.current) {
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / nextAttempts) * 100);
        const normalized = clampScore(
          (nextScore / 1350) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Names Recalled',
          summaryStatValue: `${nextCorrect}/${nextAttempts}`,
        });
      }
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {phase === 'study'
          ? `Memorize each member's emblem, name, and role`
          : 'Who belongs to this emblem badge?'}
      </div>

      {phase === 'study' ? (
        <div className="prompt-card">
          <div className="matrix-preview-track" style={{ width: '100%', marginBottom: 12 }} aria-hidden="true">
            <div
              key={`roster-${waveIdx}`}
              className="matrix-preview-fill"
              style={{ animationDuration: `${studyMs}ms` }}
            />
          </div>
          <div className="roster-study-grid">
            {cards.map((c) => (
              <div key={c.id} className="roster-study-card">
                <PortraitBadge card={c} />
                <strong>{c.name}</strong>
                <small>{c.role}</small>
              </div>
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
            Start Roster Quiz
          </button>
        </div>
      ) : (
        <>
          <div className={`prompt-card prompt-card-${feedback}`}>
            <PortraitBadge card={currentCard} />
            <span className="intro-hint" style={{ marginTop: 6 }}>
              Match the name &amp; role
            </span>
          </div>
          <div className="choice-grid-2x2">
            {options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="choice-btn"
                onClick={() => handlePick(opt)}
              >
                {opt.name}
                <span className="choice-sub">{opt.role}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
