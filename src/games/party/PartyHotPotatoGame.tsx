import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers } from './partyUtils';

const BOMB_PROMPTS = [
  'Name a fruit or vegetable',
  'Something found in a kitchen',
  'A country anywhere in the world',
  'An animal with four legs',
  'A movie or TV show title',
  'Something you pack for vacation',
  'A musical instrument',
  'A sport played with a ball',
  'A word starting with the letter S',
  'Something that uses electricity',
  'A famous city',
  'A breakfast food or drink',
  'Something red',
  'A job or profession',
  'An item in a backpack',
  'Something found at the beach',
  'A word starting with the letter M',
  'A type of vehicle or transport',
];

export function PartyHotPotatoGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 5 : 4;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(4);
  const [phase, setPhase] = useState<'setup' | 'ticking' | 'boom'>('setup');
  const [round, setRound] = useState(1);
  const [holderIdx, setHolderIdx] = useState(0);
  const [strikes, setStrikes] = useState<number[]>(() => Array(6).fill(0));
  const [prompt, setPrompt] = useState(BOMB_PROMPTS[0]);
  const [passes, setPasses] = useState(0);
  const [fusePulse, setFusePulse] = useState(0);

  const players = makePartyPlayers(playerCount);
  const holderRef = useRef(holderIdx);
  holderRef.current = holderIdx;
  const strikesRef = useRef(strikes);
  strikesRef.current = strikes;
  const playerCountRef = useRef(playerCount);
  playerCountRef.current = playerCount;

  useEffect(() => {
    onHudChange({
      score: passes,
      streak: 0,
      progressLabel:
        phase === 'setup'
          ? `${playerCount} Players Ready`
          : `Round ${round}/${totalRounds} · ${players[holderIdx]?.name ?? 'P1'}`,
      progressPercent: phase === 'setup' ? 0 : ((round - 1) / totalRounds) * 100,
      partyStatus: `${playerCount}P Hot Potato`,
    });
  }, [passes, phase, playerCount, round, totalRounds, holderIdx, players, onHudChange]);

  useEffect(() => {
    if (phase !== 'ticking') return;
    const minMs = difficulty === 'intense' ? 6000 : 8500;
    const spanMs = difficulty === 'casual' ? 9000 : 7500;
    const fuseMs = minMs + Math.floor(Math.random() * spanMs);

    const pulseId = window.setInterval(() => {
      setFusePulse((p) => (p + 1) % 2);
      sound.tap();
    }, 620);

    const boomId = window.setTimeout(() => {
      window.clearInterval(pulseId);
      sound.wrong();
      const victim = holderRef.current;
      const nextStrikes = [...strikesRef.current];
      nextStrikes[victim] += 1;
      setStrikes(nextStrikes);
      setPhase('boom');
    }, fuseMs);

    return () => {
      window.clearInterval(pulseId);
      window.clearTimeout(boomId);
    };
  }, [phase, round, difficulty]);

  const startRound = (nextRound: number) => {
    const nextPrompt = BOMB_PROMPTS[Math.floor(Math.random() * BOMB_PROMPTS.length)];
    setPrompt(nextPrompt);
    setRound(nextRound);
    setHolderIdx((h) => h % playerCountRef.current);
    setPhase('ticking');
    sound.pad(1);
  };

  const handlePass = () => {
    if (phase !== 'ticking') return;
    sound.correct(2);
    setPasses((p) => p + 1);
    setHolderIdx((h) => (h + 1) % playerCount);
  };

  const handleNextAfterBoom = () => {
    if (round >= totalRounds) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      sound.complete();
      const activeStrikes = strikes.slice(0, playerCount);
      const minStrikes = Math.min(...activeStrikes);
      const winners = players.filter((_, i) => activeStrikes[i] === minStrikes);
      const headline =
        winners.length > 1
          ? `Survivors: ${winners.map((w) => w.name).join(' & ')}!`
          : `${winners[0].name} Survives!`;
      const standings = players
        .map((p, idx) => ({
          name: p.name,
          value: `${activeStrikes[idx]} boom${activeStrikes[idx] === 1 ? '' : 's'}`,
          color: p.color,
          isWinner: activeStrikes[idx] === minStrikes,
          _s: activeStrikes[idx],
        }))
        .sort((a, b) => a._s - b._s)
        .map(({ name, value, color, isWinner }) => ({ name, value, color, isWinner }));

      onComplete(
        buildPartyResult({
          headline,
          standings,
          roundsCompleted: totalRounds,
          durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
          summaryStatLabel: 'Total Passes',
          summaryStatValue: `${passes} passes`,
        }),
      );
    } else {
      startRound(round + 1);
    }
  };

  if (phase === 'setup') {
    return (
      <div className="game-stage">
        <div className="game-banner">Choose how many players are sitting in the circle</div>
        <div className="prompt-card party-setup-card">
          <span className="party-setup-label">Players Around Device</span>
          <div className="party-count-picker">
            {[2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`choice-btn mono-num ${playerCount === n ? 'party-count-active' : ''}`}
                onClick={() => {
                  sound.tap();
                  setPlayerCount(n);
                }}
              >
                {n}P
              </button>
            ))}
          </div>
          <p className="intro-hint">
            Read the category aloud, shout an answer, and tap PASS before the secret timer explodes!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => startRound(1)}
          >
            Light the Fuse!
          </button>
        </div>
      </div>
    );
  }

  const activePlayer = players[holderIdx];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`party-score-pill ${i === holderIdx && phase === 'ticking' ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.short}</span>
            <strong className="mono-num">💥{strikes[i]}</strong>
          </div>
        ))}
      </div>

      {phase === 'ticking' ? (
        <div className="prompt-card party-bomb-card" style={{ borderColor: activePlayer.color }}>
          <span className="party-turn-badge" style={{ backgroundColor: activePlayer.color }}>
            HOLDING BOMB: {activePlayer.name}
          </span>
          <svg viewBox="0 0 110 90" width="96" height="78" aria-hidden="true">
            <circle cx="55" cy="54" r="28" fill="#181715" />
            <rect x="49" y="21" width="12" height="9" rx="2" fill="#534F49" />
            <path d="M55 21 Q68 8 79 16" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
            <circle
              cx="81"
              cy="17"
              r={fusePulse === 0 ? 7 : 4.5}
              fill={fusePulse === 0 ? '#EF4444' : '#FBBF24'}
            />
            <circle cx="44" cy="45" r="5" fill="#FFFFFF" fillOpacity="0.22" />
          </svg>
          <p className="party-prompt-big">{prompt}</p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            style={{ backgroundColor: activePlayer.color }}
            onClick={handlePass}
          >
            Shout Answer &amp; PASS → {players[(holderIdx + 1) % playerCount].name}
          </button>
        </div>
      ) : (
        <div className="prompt-card prompt-card-bad party-bomb-card">
          <strong style={{ fontSize: '1.8rem', color: 'var(--danger-text)' }}>BOOM! 💥</strong>
          <p className="party-prompt-big">
            {activePlayer.name} was caught holding the bomb!
          </p>
          <button type="button" className="btn btn-primary btn-block" onClick={handleNextAfterBoom}>
            {round >= totalRounds ? 'See Final Survivors' : `Start Round ${round + 1}`}
          </button>
        </div>
      )}
    </div>
  );
}
