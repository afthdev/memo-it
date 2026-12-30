import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers, rankScoresHeadline } from './partyUtils';

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};

function DieSvg({ value, color }: { value: number; color: string }) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  const isOne = value === 1;
  return (
    <svg viewBox="0 0 100 100" width="74" height="74" aria-label={`Die showing ${value}`}>
      <rect
        x="8"
        y="8"
        width="84"
        height="84"
        rx="16"
        fill="var(--bg-card)"
        stroke={isOne ? '#DC2626' : color}
        strokeWidth="4"
      />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="8.5" fill={isOne ? '#DC2626' : color} />
      ))}
    </svg>
  );
}

export function PartyBluffDiceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const goalPoints = difficulty === 'casual' ? 35 : difficulty === 'intense' ? 65 : 50;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(2);
  const [started, setStarted] = useState(false);
  const [turn, setTurn] = useState(0);
  const [banked, setBanked] = useState<number[]>(() => Array(4).fill(0));
  const [pot, setPot] = useState(0);
  const [dice, setDice] = useState<[number, number]>([4, 3]);
  const [rolls, setRolls] = useState(0);
  const [message, setMessage] = useState('Roll the dice — bank before you roll a 1!');
  const [busted, setBusted] = useState(false);

  const players = makePartyPlayers(playerCount);
  const leader = Math.max(...banked.slice(0, playerCount));

  useEffect(() => {
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: started
        ? `${players[turn].name}'s Turn · Goal ${goalPoints}`
        : `${playerCount} Players Ready`,
      progressPercent: Math.min(100, (leader / goalPoints) * 100),
      partyStatus: `Goal ${goalPoints} pts`,
    });
  }, [leader, goalPoints, started, turn, players, playerCount, onHudChange]);

  const handleRoll = () => {
    if (finishedRef.current || busted) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    setDice([d1, d2]);
    setRolls((r) => r + 1);

    if (d1 === 1 && d2 === 1) {
      sound.wrong();
      setPot(0);
      setBusted(true);
      setMessage(`SNAKE EYES! ${players[turn].name} loses their pot and passes!`);
      window.setTimeout(() => {
        setBusted(false);
        setTurn((t) => (t + 1) % playerCount);
        setMessage(`${players[(turn + 1) % playerCount].name}'s turn to roll!`);
      }, 1100);
      return;
    }

    if (d1 === 1 || d2 === 1) {
      sound.wrong();
      setPot(0);
      setBusted(true);
      setMessage(`Rolled a 1! ${players[turn].name} busts their turn pot!`);
      window.setTimeout(() => {
        setBusted(false);
        setTurn((t) => (t + 1) % playerCount);
        setMessage(`${players[(turn + 1) % playerCount].name}'s turn to roll!`);
      }, 1000);
      return;
    }

    const bonus = d1 === d2 ? 5 : 0;
    const gain = d1 + d2 + bonus;
    const nextPot = pot + gain;
    setPot(nextPot);
    sound.correct(bonus ? 4 : 2);
    setMessage(
      bonus
        ? `DOUBLES! +${gain} pts (includes +5 bonus)! Roll again or Bank ${nextPot}?`
        : `+${gain} pts! Turn pot is ${nextPot}. Push your luck or BANK?`,
    );
  };

  const handleBank = () => {
    if (finishedRef.current || pot <= 0 || busted) return;
    const nextBanked = [...banked];
    nextBanked[turn] += pot;
    setBanked(nextBanked);
    setPot(0);
    sound.pad(3);

    if (nextBanked[turn] >= goalPoints) {
      finishedRef.current = true;
      setMessage(`${players[turn].name} banked ${nextBanked[turn]} and wins!`);
      window.setTimeout(() => {
        sound.complete();
        const { headline, standings } = rankScoresHeadline(
          players,
          nextBanked.slice(0, playerCount),
          'pts',
        );
        onComplete(
          buildPartyResult({
            headline,
            standings,
            roundsCompleted: rolls,
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Winning Bank',
            summaryStatValue: `${nextBanked[turn]} pts`,
          }),
        );
      }, 750);
    } else {
      const nextTurn = (turn + 1) % playerCount;
      setTurn(nextTurn);
      setMessage(`Banked! Now ${players[nextTurn].name} is up.`);
    }
  };

  if (!started) {
    return (
      <div className="game-stage">
        <div className="game-banner">Select 2–4 local players for Dice Greed</div>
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
            First to bank {goalPoints} points wins! Roll doubles for +5 bonus, but ANY 1 busts your turn pot!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              setStarted(true);
            }}
          >
            Start Dice Table
          </button>
        </div>
      </div>
    );
  }

  const activePlayer = players[turn];

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`party-score-pill ${i === turn ? 'party-score-active' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.short}</span>
            <strong className="mono-num">{banked[i]}</strong>
          </div>
        ))}
      </div>

      <div
        className={`prompt-card party-dice-stage ${busted ? 'prompt-card-bad' : ''}`}
        style={{ borderColor: busted ? undefined : activePlayer.color }}
      >
        <span className="party-turn-badge" style={{ backgroundColor: activePlayer.color }}>
          {activePlayer.name.toUpperCase()} · TURN POT: +{pot}
        </span>

        <div className="party-dice-tray">
          <DieSvg value={dice[0]} color={activePlayer.color} />
          <DieSvg value={dice[1]} color={activePlayer.color} />
        </div>

        <p className="intro-hint">{message}</p>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn"
          style={{ borderColor: activePlayer.color }}
          onClick={handleRoll}
          disabled={busted}
        >
          ROLL DICE
          <span className="choice-sub">Push your luck</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={handleBank}
          disabled={pot === 0 || busted}
        >
          BANK +{pot}
          <span className="choice-sub">Safe total: {banked[turn] + pot}</span>
        </button>
      </div>
    </div>
  );
}
