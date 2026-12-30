import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers } from './partyUtils';

const SECRET_LOCATIONS = [
  { place: 'Space Station', hint: 'Zero gravity & orbital science' },
  { place: 'Submarine', hint: 'Deep underwater vessel' },
  { place: 'Movie Theater', hint: 'Popcorn & big screen' },
  { place: 'Airport Terminal', hint: 'Boarding gates & luggage' },
  { place: 'Pirate Ship', hint: 'Sails, compass & treasure' },
  { place: 'Coffee Roastery', hint: 'Espresso & morning crowd' },
  { place: 'Art Museum', hint: 'Galleries & sculptures' },
  { place: 'Ski Resort', hint: 'Chairlifts & snowy slopes' },
  { place: 'Botanical Garden', hint: 'Glasshouses & rare flora' },
  { place: 'Night Market', hint: 'Street food & lanterns' },
  { place: 'Amusement Park', hint: 'Coasters & carnival games' },
  { place: 'Lighthouse', hint: 'Coastal tower & beacon' },
];

type SpyPhase = 'setup' | 'curtain' | 'reveal' | 'discuss' | 'vote' | 'verdict';

export function PartyImpostorGame({ onComplete, onHudChange }: ActiveGameProps) {
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(4);
  const [phase, setPhase] = useState<SpyPhase>('setup');
  const [peekIdx, setPeekIdx] = useState(0);
  const [impostorIdx, setImpostorIdx] = useState(0);
  const [location, setLocation] = useState(SECRET_LOCATIONS[0]);
  const [accusedIdx, setAccusedIdx] = useState<number | null>(null);

  const players = makePartyPlayers(playerCount);

  useEffect(() => {
    const stepMap: Record<SpyPhase, number> = {
      setup: 0,
      curtain: ((peekIdx + 0.5) / playerCount) * 60,
      reveal: ((peekIdx + 1) / playerCount) * 60,
      discuss: 75,
      vote: 90,
      verdict: 100,
    };
    onHudChange({
      score: 0,
      streak: 0,
      progressLabel:
        phase === 'setup'
          ? `${playerCount} Players`
          : phase === 'curtain' || phase === 'reveal'
            ? `Secret Peek ${peekIdx + 1}/${playerCount}`
            : phase === 'discuss'
              ? 'Discuss & Question'
              : 'Group Vote',
      progressPercent: stepMap[phase],
      partyStatus: 'Spy Signal',
    });
  }, [phase, peekIdx, playerCount, onHudChange]);

  const startDeal = () => {
    sound.tap();
    const loc = SECRET_LOCATIONS[Math.floor(Math.random() * SECRET_LOCATIONS.length)];
    const spy = Math.floor(Math.random() * playerCount);
    setLocation(loc);
    setImpostorIdx(spy);
    setPeekIdx(0);
    setAccusedIdx(null);
    setPhase('curtain');
  };

  const handleNextPeek = () => {
    sound.tap();
    if (peekIdx + 1 < playerCount) {
      setPeekIdx(peekIdx + 1);
      setPhase('curtain');
    } else {
      setPhase('discuss');
    }
  };

  const handleAccuse = (idx: number) => {
    setAccusedIdx(idx);
    const caught = idx === impostorIdx;
    if (caught) sound.correct(4);
    else sound.wrong();
    setPhase('verdict');
  };

  const handleFinish = () => {
    if (finishedRef.current || accusedIdx === null) return;
    finishedRef.current = true;
    sound.complete();
    const caught = accusedIdx === impostorIdx;
    const standings = players.map((p, i) => ({
      name: p.name,
      value: i === impostorIdx ? 'IMPOSTOR' : 'CREW',
      color: p.color,
      isWinner: caught ? i !== impostorIdx : i === impostorIdx,
    }));

    onComplete(
      buildPartyResult({
        headline: caught
          ? `Crew Wins! ${players[impostorIdx].name} Caught!`
          : `Impostor Wins! (${players[impostorIdx].name})`,
        standings,
        roundsCompleted: 1,
        durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
        summaryStatLabel: 'Secret Place',
        summaryStatValue: location.place,
      }),
    );
  };

  if (phase === 'setup') {
    return (
      <div className="game-stage">
        <div className="game-banner">Select 3–6 players for secret-role pass &amp; play</div>
        <div className="prompt-card party-setup-card">
          <span className="party-setup-label">Squad Size</span>
          <div className="party-count-picker">
            {[3, 4, 5, 6].map((n) => (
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
            Everyone except ONE player learns the Secret Location. Pass the phone privately, ask
            clever questions, and vote out the spy!
          </p>
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startDeal}>
            Deal Secret Roles
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'curtain') {
    const p = players[peekIdx];
    return (
      <div className="game-stage">
        <div className="prompt-card party-curtain-card" style={{ borderColor: p.color }}>
          <span className="party-turn-badge" style={{ backgroundColor: p.color }}>
            PASS DEVICE TO {p.name.toUpperCase()}
          </span>
          <p className="party-prompt-big">Make sure nobody else is peeking!</p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              setPhase('reveal');
            }}
          >
            Tap to Reveal {p.name}&apos;s Secret
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'reveal') {
    const isSpy = peekIdx === impostorIdx;
    return (
      <div className="game-stage">
        <div
          className="prompt-card party-curtain-card"
          style={{ borderColor: isSpy ? '#DC2626' : '#15803D' }}
        >
          <span
            className="party-turn-badge"
            style={{ backgroundColor: isSpy ? '#DC2626' : '#15803D' }}
          >
            {isSpy ? 'YOU ARE THE IMPOSTOR' : 'CREW SECRET LOCATION'}
          </span>
          <p className="party-prompt-big">
            {isSpy ? 'Blend in! Figure out the secret place.' : location.place}
          </p>
          <p className="intro-hint">
            {isSpy
              ? 'Listen closely to other answers without giving yourself away.'
              : `Clue theme: ${location.hint}`}
          </p>
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={handleNextPeek}>
            Hide &amp; Pass to Next Player
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'discuss') {
    return (
      <div className="game-stage">
        <div className="prompt-card party-curtain-card">
          <span className="party-turn-badge" style={{ backgroundColor: '#DB2777' }}>
            TABLE DISCUSSION
          </span>
          <p className="party-prompt-big">Everyone ask 1 quick question around the circle!</p>
          <p className="intro-hint">
            Example: &ldquo;Would you bring a jacket here?&rdquo; or &ldquo;What does it smell like?&rdquo;
            Don&apos;t make it too obvious for the Impostor!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              setPhase('vote');
            }}
          >
            Ready to Vote Out Suspect
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'vote') {
    return (
      <div className="game-stage">
        <div className="game-banner">Group Vote: Tap the player you accuse of being the Impostor</div>
        <div className="choice-grid-2">
          {players.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className="choice-btn"
              style={{ borderColor: p.color }}
              onClick={() => handleAccuse(idx)}
            >
              <span style={{ color: p.color }}>{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const caught = accusedIdx === impostorIdx;
  return (
    <div className="game-stage">
      <div className={`prompt-card party-curtain-card ${caught ? 'prompt-card-good' : 'prompt-card-bad'}`}>
        <span
          className="party-turn-badge"
          style={{ backgroundColor: caught ? '#15803D' : '#DC2626' }}
        >
          {caught ? 'IMPOSTOR UNMASKED!' : 'IMPOSTOR ESCAPED!'}
        </span>
        <p className="party-prompt-big">
          The Impostor was <strong>{players[impostorIdx].name}</strong>
        </p>
        <p className="intro-hint">Secret Location: {location.place}</p>
        <button type="button" className="btn btn-primary btn-block" onClick={handleFinish}>
          See Match Summary
        </button>
      </div>
    </div>
  );
}
