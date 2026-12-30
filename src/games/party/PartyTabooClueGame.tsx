import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult } from './partyUtils';

interface TabooCard {
  word: string;
  forbidden: [string, string, string];
}

const TABOO_DECK: TabooCard[] = [
  { word: 'VOLCANO', forbidden: ['LAVA', 'ERUPT', 'MOUNTAIN'] },
  { word: 'ASTRONAUT', forbidden: ['SPACE', 'ROCKET', 'MOON'] },
  { word: 'PIZZA', forbidden: ['CHEESE', 'SLICE', 'ITALY'] },
  { word: 'SUBMARINE', forbidden: ['OCEAN', 'UNDERWATER', 'SHIP'] },
  { word: 'COMPASS', forbidden: ['NORTH', 'DIRECTION', 'MAP'] },
  { word: 'CHOCOLATE', forbidden: ['COCOA', 'SWEET', 'CANDY'] },
  { word: 'PYRAMID', forbidden: ['EGYPT', 'PHARAOH', 'TRIANGLE'] },
  { word: 'UMBRELLA', forbidden: ['RAIN', 'WET', 'SHADE'] },
  { word: 'GUITAR', forbidden: ['STRINGS', 'MUSIC', 'PLAY'] },
  { word: 'PENGUIN', forbidden: ['ICE', 'BIRD', 'ANTARCTICA'] },
  { word: 'RAINBOW', forbidden: ['COLORS', 'RAIN', 'SKY'] },
  { word: 'DETECTIVE', forbidden: ['CLUE', 'MYSTERY', 'SOLVE'] },
  { word: 'TELESCOPE', forbidden: ['STARS', 'LENS', 'LOOK'] },
  { word: 'BACKPACK', forbidden: ['SCHOOL', 'BAG', 'CARRY'] },
  { word: 'LIGHTHOUSE', forbidden: ['BEAM', 'SHIP', 'COAST'] },
  { word: 'SANDCASTLE', forbidden: ['BEACH', 'BUCKET', 'WAVE'] },
  { word: 'CALENDAR', forbidden: ['DATE', 'MONTH', 'YEAR'] },
  { word: 'BICYCLE', forbidden: ['WHEELS', 'PEDAL', 'RIDE'] },
  { word: 'FIREWORKS', forbidden: ['EXPLODE', 'SKY', 'NEW YEAR'] },
  { word: 'DINOSAUR', forbidden: ['FOSSIL', 'EXTINCT', 'JURASSIC'] },
];

export function PartyTabooClueGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const roundSec = difficulty === 'casual' ? 40 : difficulty === 'intense' ? 28 : 35;
  const totalTurns = 4; // 2 turns per team
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [deck] = useState<TabooCard[]>(() => [...TABOO_DECK].sort(() => Math.random() - 0.5));
  const [cardIdx, setCardIdx] = useState(0);
  const [turnNum, setTurnNum] = useState(1);
  const [phase, setPhase] = useState<'ready' | 'live' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(roundSec);
  const [teamScores, setTeamScores] = useState<[number, number]>([0, 0]);
  const [turnPoints, setTurnPoints] = useState(0);

  const teamIdx: 0 | 1 = (turnNum - 1) % 2 === 0 ? 0 : 1;
  const teamNames = ['Team Indigo', 'Team Rose'];
  const teamColors = ['#3F51B5', '#DB2777'];

  useEffect(() => {
    onHudChange({
      score: teamScores[0] + teamScores[1],
      streak: 0,
      progressLabel:
        phase === 'live'
          ? `${teamNames[teamIdx]} · ${timeLeft}s`
          : `Turn ${turnNum}/${totalTurns} · ${teamNames[teamIdx]}`,
      progressPercent: ((turnNum - 1) / totalTurns) * 100,
      partyStatus: `A ${teamScores[0]} – ${teamScores[1]} B`,
    });
  }, [teamScores, phase, teamIdx, timeLeft, turnNum, totalTurns, onHudChange]);

  useEffect(() => {
    if (phase !== 'live') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          sound.complete();
          setPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const startTurn = () => {
    sound.pad(1);
    setTurnPoints(0);
    setTimeLeft(roundSec);
    setPhase('live');
  };

  const handleCardAction = (gotIt: boolean) => {
    if (phase !== 'live') return;
    if (gotIt) {
      sound.correct(3);
      setTurnPoints((p) => p + 1);
      setTeamScores((prev) => {
        const next: [number, number] = [...prev] as [number, number];
        next[teamIdx] += 1;
        return next;
      });
    } else {
      sound.wrong();
    }
    setCardIdx((i) => (i + 1) % deck.length);
  };

  const handleNextTurn = () => {
    if (turnNum >= totalTurns) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      sound.complete();
      const headline =
        teamScores[0] === teamScores[1]
          ? 'Dead Heat Tie!'
          : teamScores[0] > teamScores[1]
            ? `${teamNames[0]} Wins!`
            : `${teamNames[1]} Wins!`;
      const maxS = Math.max(teamScores[0], teamScores[1]);
      const standings = [0, 1]
        .map((i) => ({
          name: teamNames[i],
          value: `${teamScores[i]} words`,
          color: teamColors[i],
          isWinner: teamScores[i] === maxS,
          _s: teamScores[i],
        }))
        .sort((a, b) => b._s - a._s)
        .map(({ name, value, color, isWinner }) => ({ name, value, color, isWinner }));

      onComplete(
        buildPartyResult({
          headline,
          standings,
          roundsCompleted: totalTurns,
          durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
          summaryStatLabel: 'Final Score',
          summaryStatValue: `${teamScores[0]} – ${teamScores[1]}`,
        }),
      );
    } else {
      setTurnNum((t) => t + 1);
      setCardIdx((i) => (i + 1) % deck.length);
      setPhase('ready');
    }
  };

  const card = deck[cardIdx];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {[0, 1].map((i) => (
          <div
            key={i}
            className={`party-score-pill ${i === teamIdx ? 'party-score-active' : ''}`}
            style={{ borderColor: teamColors[i] }}
          >
            <span className="legend-dot" style={{ backgroundColor: teamColors[i] }} />
            <span>{teamNames[i]}</span>
            <strong className="mono-num">{teamScores[i]}</strong>
          </div>
        ))}
      </div>

      {phase === 'ready' && (
        <div className="prompt-card party-curtain-card" style={{ borderColor: teamColors[teamIdx] }}>
          <span className="party-turn-badge" style={{ backgroundColor: teamColors[teamIdx] }}>
            TURN {turnNum}/{totalTurns} · {teamNames[teamIdx].toUpperCase()}
          </span>
          <p className="party-prompt-big">Hand the device to {teamNames[teamIdx]}&apos;s Clue Giver!</p>
          <p className="intro-hint">
            Describe the bold word aloud without saying any of the 3 forbidden words ({roundSec}s).
          </p>
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startTurn}>
            Start {roundSec}s Timer
          </button>
        </div>
      )}

      {phase === 'live' && (
        <>
          <div className="prompt-card taboo-card" style={{ borderColor: teamColors[teamIdx] }}>
            <span className="taboo-timer mono-num">{timeLeft}s</span>
            <strong className="taboo-target-word">{card.word}</strong>
            <div className="taboo-forbidden-list">
              <span className="taboo-forbidden-label">FORBIDDEN WORDS</span>
              {card.forbidden.map((f) => (
                <span key={f} className="taboo-forbidden-chip">
                  ✕ {f}
                </span>
              ))}
            </div>
          </div>

          <div className="choice-grid-2">
            <button
              type="button"
              className="choice-btn choice-btn-no"
              onClick={() => handleCardAction(false)}
            >
              SKIP / BUZZ
              <span className="choice-sub">0 points</span>
            </button>
            <button
              type="button"
              className="choice-btn choice-btn-yes"
              onClick={() => handleCardAction(true)}
            >
              GOT IT! (+1)
              <span className="choice-sub">Next word</span>
            </button>
          </div>
        </>
      )}

      {phase === 'done' && (
        <div className="prompt-card party-curtain-card">
          <span className="party-turn-badge" style={{ backgroundColor: teamColors[teamIdx] }}>
            TIME&apos;S UP!
          </span>
          <p className="party-prompt-big">
            {teamNames[teamIdx]} scored +{turnPoints} word{turnPoints === 1 ? '' : 's'}!
          </p>
          <button type="button" className="btn btn-primary btn-block" onClick={handleNextTurn}>
            {turnNum >= totalTurns ? 'Reveal Winning Team' : `Pass to ${teamNames[teamIdx === 0 ? 1 : 0]}`}
          </button>
        </div>
      )}
    </div>
  );
}
