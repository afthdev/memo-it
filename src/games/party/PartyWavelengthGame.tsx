import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers, rankScoresHeadline } from './partyUtils';

const SPECTRUMS: [string, string][] = [
  ['Freezing Cold', 'Scorching Hot'],
  ['Totally Useless', 'Life-Saving'],
  ['Budget Snack', 'Five-Star Luxury'],
  ['Silent Whisper', 'Deafening Roar'],
  ['Ancient History', 'Far Future'],
  ['Villain Energy', 'Pure Hero'],
  ['Tiny Pocket Size', 'Colossal'],
  ['Guilty Pleasure', 'Critical Masterpiece'],
  ['Easy to Learn', 'Takes a Lifetime'],
  ['Cozy Nap', 'Extreme Adrenaline'],
];

type SyncPhase = 'setup' | 'curtain' | 'peek' | 'guess' | 'reveal';

export function PartyWavelengthGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = difficulty === 'casual' ? 3 : difficulty === 'intense' ? 6 : 4;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(2);
  const [phase, setPhase] = useState<SyncPhase>('setup');
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<number[]>(() => Array(4).fill(0));
  const [spectrum, setSpectrum] = useState<[string, string]>(SPECTRUMS[0]);
  const [targetPos, setTargetPos] = useState(50); // 12..88
  const [guessPos, setGuessPos] = useState(50); // 0..100
  const [lastPoints, setLastPoints] = useState(0);

  const players = makePartyPlayers(playerCount);
  const clueGiverIdx = (round - 1) % playerCount;
  const guesserIdx = round % playerCount;

  useEffect(() => {
    onHudChange({
      score: Math.max(...scores),
      streak: 0,
      progressLabel:
        phase === 'setup' ? `${playerCount} Players` : `Round ${round}/${totalRounds}`,
      progressPercent: phase === 'setup' ? 0 : ((round - 1) / totalRounds) * 100,
      partyStatus: `Mind Sync R${round}`,
    });
  }, [scores, phase, playerCount, round, totalRounds, onHudChange]);

  const startRound = (nextR: number) => {
    const spec = SPECTRUMS[(nextR - 1 + Math.floor(Math.random() * SPECTRUMS.length)) % SPECTRUMS.length];
    const target = 14 + Math.floor(Math.random() * 72);
    setRound(nextR);
    setSpectrum(spec);
    setTargetPos(target);
    setGuessPos(50);
    setPhase('curtain');
  };

  const handleLockGuess = () => {
    const dist = Math.abs(guessPos - targetPos);
    const pts = dist <= 5 ? 4 : dist <= 12 ? 3 : dist <= 20 ? 2 : 0;
    const nextScores = [...scores];
    nextScores[guesserIdx] += pts;
    nextScores[clueGiverIdx] += pts > 0 ? Math.ceil(pts / 2) : 0;
    setScores(nextScores);
    setLastPoints(pts);
    if (pts >= 3) sound.correct(4);
    else if (pts > 0) sound.correct(1);
    else sound.wrong();
    setPhase('reveal');
  };

  const handleNext = () => {
    if (round >= totalRounds) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      sound.complete();
      const { headline, standings } = rankScoresHeadline(players, scores.slice(0, playerCount));
      onComplete(
        buildPartyResult({
          headline,
          standings,
          roundsCompleted: totalRounds,
          durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
          summaryStatLabel: 'Rounds Played',
          summaryStatValue: `${totalRounds} dials`,
        }),
      );
    } else {
      startRound(round + 1);
    }
  };

  if (phase === 'setup') {
    return (
      <div className="game-stage">
        <div className="game-banner">Select 2–4 players for Mind Sync spectrum clues</div>
        <div className="prompt-card party-setup-card">
          <span className="party-setup-label">Players</span>
          <div className="party-count-picker">
            {[2, 3, 4].map((n) => (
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
            One player peeks secretly at the hidden target on a dial and speaks a 1-phrase clue.
            The guesser dials the needle to match!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              startRound(1);
            }}
          >
            Start Mind Sync
          </button>
        </div>
      </div>
    );
  }

  const cluePlayer = players[clueGiverIdx];
  const guessPlayer = players[guesserIdx];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div key={p.id} className="party-score-pill" style={{ borderColor: p.color }}>
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.short}</span>
            <strong className="mono-num">{scores[i]}</strong>
          </div>
        ))}
      </div>

      {phase === 'curtain' && (
        <div className="prompt-card party-curtain-card" style={{ borderColor: cluePlayer.color }}>
          <span className="party-turn-badge" style={{ backgroundColor: cluePlayer.color }}>
            CLUE GIVER: {cluePlayer.name.toUpperCase()}
          </span>
          <p className="party-prompt-big">
            {spectrum[0]} ←→ {spectrum[1]}
          </p>
          <p className="intro-hint">Hide the screen from {guessPlayer.name} before peeking!</p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              sound.tap();
              setPhase('peek');
            }}
          >
            Peek at Hidden Target
          </button>
        </div>
      )}

      {(phase === 'peek' || phase === 'guess' || phase === 'reveal') && (
        <div className="prompt-card party-curtain-card">
          <div className="wavelength-poles">
            <span>← {spectrum[0]}</span>
            <span>{spectrum[1]} →</span>
          </div>

          <div className="wavelength-bar-wrap">
            <div className="wavelength-bar">
              {(phase === 'peek' || phase === 'reveal') && (
                <>
                  <div
                    className="wavelength-zone-outer"
                    style={{ left: `${Math.max(0, targetPos - 20)}%`, width: '40%' }}
                  />
                  <div
                    className="wavelength-zone-mid"
                    style={{ left: `${Math.max(0, targetPos - 12)}%`, width: '24%' }}
                  />
                  <div
                    className="wavelength-zone-bull"
                    style={{ left: `${Math.max(0, targetPos - 5)}%`, width: '10%' }}
                  />
                </>
              )}
              {(phase === 'guess' || phase === 'reveal') && (
                <div className="wavelength-needle" style={{ left: `${guessPos}%` }} />
              )}
            </div>
          </div>

          {phase === 'peek' && (
            <>
              <p className="intro-hint">
                Memorize the emerald bullseye position, tap HIDE, then say your clue aloud to{' '}
                <strong>{guessPlayer.name}</strong>!
              </p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => {
                  sound.tap();
                  setPhase('guess');
                }}
              >
                Hide Target &amp; Hand to {guessPlayer.name}
              </button>
            </>
          )}

          {phase === 'guess' && (
            <>
              <label className="wavelength-slider-label">
                <span>
                  {guessPlayer.name}: Slide dial to match {cluePlayer.name}&apos;s clue
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={guessPos}
                  onChange={(e) => setGuessPos(Number(e.target.value))}
                  aria-label="Spectrum guess slider"
                />
              </label>
              <button type="button" className="btn btn-primary btn-block" onClick={handleLockGuess}>
                Lock In Guess
              </button>
            </>
          )}

          {phase === 'reveal' && (
            <>
              <p className="party-prompt-big">
                {lastPoints === 4
                  ? 'BULLSEYE! +4 pts!'
                  : lastPoints === 3
                    ? 'Super Close! +3 pts!'
                    : lastPoints === 2
                      ? 'On the Edge! +2 pts!'
                      : 'Missed the Zone! 0 pts'}
              </p>
              <button type="button" className="btn btn-primary btn-block" onClick={handleNext}>
                {round >= totalRounds ? 'Finish Match' : `Next Round (${round + 1}/${totalRounds})`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
