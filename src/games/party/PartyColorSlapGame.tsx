import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, rankScoresHeadline, TWO_PLAYERS } from './partyUtils';

const SLAP_COLORS = [
  { name: 'CRIMSON', hex: '#DC2626' },
  { name: 'EMERALD', hex: '#15803D' },
  { name: 'INDIGO', hex: '#3F51B5' },
  { name: 'AMBER', hex: '#D97706' },
  { name: 'VIOLET', hex: '#7E22CE' },
];

interface SlapCard {
  id: number;
  word: string;
  inkName: string;
  inkHex: string;
  isMatch: boolean;
}

function nextSlapCard(id: number): SlapCard {
  const wordItem = SLAP_COLORS[Math.floor(Math.random() * SLAP_COLORS.length)];
  const isMatch = Math.random() < 0.36;
  const inkItem = isMatch
    ? wordItem
    : SLAP_COLORS.filter((c) => c.name !== wordItem.name)[
        Math.floor(Math.random() * (SLAP_COLORS.length - 1))
      ];
  return { id, word: wordItem.name, inkName: inkItem.name, inkHex: inkItem.hex, isMatch };
}

export function PartyColorSlapGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const targetScore = difficulty === 'casual' ? 4 : difficulty === 'intense' ? 8 : 6;
  const cycleMs = difficulty === 'casual' ? 1650 : difficulty === 'intense' ? 1050 : 1320;
  const players = TWO_PLAYERS;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [card, setCard] = useState<SlapCard>(() => nextSlapCard(1));
  const [claimed, setClaimed] = useState(false);
  const [banner, setBanner] = useState('SLAP ONLY when the word MATCHES its ink color!');

  const stateRef = useRef({ scores, card, claimed });
  stateRef.current = { scores, card, claimed };

  useEffect(() => {
    const leader = Math.max(scores[0], scores[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `First to ${targetScore} · P1 ${scores[0]} – ${scores[1]} P2`,
      progressPercent: (Math.max(0, leader) / targetScore) * 100,
      partyStatus: `P1 ${scores[0]} – ${scores[1]} P2`,
    });
  }, [scores, targetScore, onHudChange]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (finishedRef.current) return;
      setCard((prev) => nextSlapCard(prev.id + 1));
      setClaimed(false);
    }, cycleMs);
    return () => window.clearInterval(id);
  }, [cycleMs]);

  const handleSlap = useCallback(
    (playerIdx: 0 | 1) => {
      if (finishedRef.current) return;
      const cur = stateRef.current;
      if (cur.claimed) return;

      const nextScores: [number, number] = [...cur.scores] as [number, number];
      if (cur.card.isMatch) {
        setClaimed(true);
        nextScores[playerIdx] += 1;
        setScores(nextScores);
        setBanner(`${players[playerIdx].name} slapped the TRUE MATCH! (+1)`);
        sound.correct(3);

        if (nextScores[playerIdx] >= targetScore) {
          finishedRef.current = true;
          window.setTimeout(() => {
            sound.complete();
            const { headline, standings } = rankScoresHeadline(players, nextScores, 'slaps');
            onComplete(
              buildPartyResult({
                headline,
                standings,
                roundsCompleted: cur.card.id,
                durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
                summaryStatLabel: 'Final Score',
                summaryStatValue: `${nextScores[0]} – ${nextScores[1]}`,
              }),
            );
          }, 680);
        }
      } else {
        nextScores[playerIdx] = Math.max(0, nextScores[playerIdx] - 1);
        setScores(nextScores);
        setBanner(`${players[playerIdx].name} slapped a clash! (−1)`);
        sound.wrong();
      }
    },
    [onComplete, players, targetScore],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'a') handleSlap(0);
      else if (k === 'l') handleSlap(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSlap]);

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

      <div className="party-split-arena">
        <button
          type="button"
          className="party-battle-pad"
          style={{ ['--pad-color' as string]: players[0].color }}
          onClick={() => handleSlap(0)}
        >
          <span className="party-pad-tag">PLAYER 1 · KEY [A]</span>
          <strong>SLAP!</strong>
        </button>

        <div className="prompt-card party-slap-center">
          <span className="intro-hint">{banner}</span>
          <strong
            key={card.id}
            className="card-deal-in"
            style={{ fontSize: '2.35rem', letterSpacing: '0.06em', color: card.inkHex }}
          >
            {card.word}
          </strong>
        </div>

        <button
          type="button"
          className="party-battle-pad"
          style={{ ['--pad-color' as string]: players[1].color }}
          onClick={() => handleSlap(1)}
        >
          <span className="party-pad-tag">PLAYER 2 · KEY [L]</span>
          <strong>SLAP!</strong>
        </button>
      </div>
    </div>
  );
}
