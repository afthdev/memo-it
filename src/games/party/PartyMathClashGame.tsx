import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, rankScoresHeadline, TWO_PLAYERS } from './partyUtils';

interface MathDuelPrompt {
  expr: string;
  answer: number;
  choices: number[];
}

function generateDuelPrompt(difficulty: ActiveGameProps['difficulty']): MathDuelPrompt {
  const ops = difficulty === 'casual' ? ['+', '−'] : ['+', '−', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let answer = 0;

  if (op === '+') {
    a = 6 + Math.floor(Math.random() * (difficulty === 'intense' ? 42 : 24));
    b = 5 + Math.floor(Math.random() * (difficulty === 'intense' ? 38 : 20));
    answer = a + b;
  } else if (op === '−') {
    a = 15 + Math.floor(Math.random() * (difficulty === 'intense' ? 45 : 26));
    b = 4 + Math.floor(Math.random() * Math.min(a - 2, 22));
    answer = a - b;
  } else {
    a = 3 + Math.floor(Math.random() * (difficulty === 'intense' ? 10 : 7));
    b = 3 + Math.floor(Math.random() * 8);
    answer = a * b;
  }

  const opts = new Set<number>([answer]);
  while (opts.size < 3) {
    const delta = [-4, -3, -2, -1, 1, 2, 3, 4][Math.floor(Math.random() * 8)];
    if (answer + delta > 0) opts.add(answer + delta);
  }

  return {
    expr: `${a} ${op} ${b}`,
    answer,
    choices: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

export function PartyMathClashGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const targetWins = difficulty === 'casual' ? 5 : difficulty === 'intense' ? 9 : 7;
  const players = TWO_PLAYERS;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [prompt, setPrompt] = useState<MathDuelPrompt>(() => generateDuelPrompt(difficulty));
  const [lockedOut, setLockedOut] = useState<[boolean, boolean]>([false, false]);
  const [banner, setBanner] = useState('First player to tap the right answer scores +1!');
  const [roundNum, setRoundNum] = useState(1);

  const stateRef = useRef({ scores, prompt, lockedOut, roundNum });
  stateRef.current = { scores, prompt, lockedOut, roundNum };

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `First to ${targetWins} · P1 ${scores[0]} – ${scores[1]} P2`,
      progressPercent: (leader / targetWins) * 100,
      partyStatus: `P1 ${scores[0]} – ${scores[1]} P2`,
    });
  }, [scores, targetWins, onHudChange]);

  const handlePick = useCallback(
    (playerIdx: 0 | 1, choiceVal: number) => {
      if (finishedRef.current) return;
      const cur = stateRef.current;
      if (cur.lockedOut[playerIdx]) return;

      if (choiceVal === cur.prompt.answer) {
        sound.correct(3);
        const nextScores: [number, number] = [...cur.scores] as [number, number];
        nextScores[playerIdx] += 1;
        setScores(nextScores);
        setBanner(`${players[playerIdx].name} nailed ${cur.prompt.expr} = ${cur.prompt.answer}!`);

        if (nextScores[playerIdx] >= targetWins) {
          finishedRef.current = true;
          window.setTimeout(() => {
            sound.complete();
            const { headline, standings, winnerIndex } = rankScoresHeadline(players, nextScores, 'pts');
            onComplete(
              buildPartyResult({
                headline,
                standings,
                roundsCompleted: cur.roundNum,
                durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                summaryStatLabel: 'Final Score',
                summaryStatValue: `${nextScores[0]} – ${nextScores[1]}`,
                winnerIndex,
              }),
            );
          }, 680);
        } else {
          setRoundNum((r) => r + 1);
          setLockedOut([false, false]);
          setPrompt(generateDuelPrompt(difficulty));
        }
      } else {
        sound.wrong();
        const nextLocked: [boolean, boolean] = [...cur.lockedOut] as [boolean, boolean];
        nextLocked[playerIdx] = true;
        if (nextLocked[0] && nextLocked[1]) {
          setBanner('Both missed! Dealing a fresh equation...');
          setLockedOut([false, false]);
          setPrompt(generateDuelPrompt(difficulty));
        } else {
          setLockedOut(nextLocked);
          setBanner(`${players[playerIdx].name} locked out — ${players[playerIdx === 0 ? 1 : 0].name} can steal!`);
        }
      }
    },
    [difficulty, onComplete, players, targetWins],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const choices = stateRef.current.prompt.choices;
      if (k === 'q') handlePick(0, choices[0]);
      else if (k === 'w') handlePick(0, choices[1]);
      else if (k === 'e') handlePick(0, choices[2]);
      else if (k === 'i') handlePick(1, choices[0]);
      else if (k === 'o') handlePick(1, choices[1]);
      else if (k === 'p') handlePick(1, choices[2]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePick]);

  return (
    <div className="game-stage">
      <div className="party-scoreboard">
        {players.map((p, i) => (
          <div key={p.id} className="party-score-pill" style={{ borderColor: p.color }}>
            <span className="legend-dot" style={{ backgroundColor: p.color }} />
            <span>{p.name}</span>
            <strong className="mono-num">{scores[i]}</strong>
          </div>
        ))}
      </div>

      {/* P1 Choice Strip */}
      <div className="party-math-lane" style={{ borderColor: players[0].color }}>
        <span className="party-pad-tag" style={{ color: players[0].color }}>
          PLAYER 1 · KEYS [Q / W / E] {lockedOut[0] ? '· LOCKED' : ''}
        </span>
        <div className="choice-grid-3">
          {prompt.choices.map((val, idx) => (
            <button
              key={`p1-${idx}`}
              type="button"
              className="choice-btn mono-num"
              disabled={lockedOut[0]}
              onClick={() => handlePick(0, val)}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      {/* Center Shared Equation */}
      <div className="prompt-card party-math-center">
        <span className="intro-hint">{banner}</span>
        <strong className="mono-num" style={{ fontSize: '2.2rem' }}>
          {prompt.expr} = ?
        </strong>
      </div>

      {/* P2 Choice Strip */}
      <div className="party-math-lane" style={{ borderColor: players[1].color }}>
        <span className="party-pad-tag" style={{ color: players[1].color }}>
          PLAYER 2 · KEYS [I / O / P] {lockedOut[1] ? '· LOCKED' : ''}
        </span>
        <div className="choice-grid-3">
          {prompt.choices.map((val, idx) => (
            <button
              key={`p2-${idx}`}
              type="button"
              className="choice-btn mono-num"
              disabled={lockedOut[1]}
              onClick={() => handlePick(1, val)}
            >
              {val}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
