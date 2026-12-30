import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makePartyPlayers, rankScoresHeadline } from './partyUtils';

const CARD_SYMBOLS = ['★', '◆', '●', '▲', '✚', '❖', '✦', '⬢', '☀', '☾'];
const CARD_COLORS = [
  '#3F51B5',
  '#DB2777',
  '#15803D',
  '#D97706',
  '#0369A1',
  '#7E22CE',
  '#0F766E',
  '#DC2626',
  '#EA580C',
  '#4F46E5',
];

interface DeckCard {
  uid: number;
  pairId: number;
  symbol: string;
  color: string;
  owner: number | null;
}

function createDeck(pairs: number): DeckCard[] {
  const cards: DeckCard[] = [];
  for (let i = 0; i < pairs; i += 1) {
    const base = {
      pairId: i,
      symbol: CARD_SYMBOLS[i % CARD_SYMBOLS.length],
      color: CARD_COLORS[i % CARD_COLORS.length],
      owner: null,
    };
    cards.push({ ...base, uid: i * 2 });
    cards.push({ ...base, uid: i * 2 + 1 });
  }
  return cards.sort(() => Math.random() - 0.5);
}

export function PartyMemoryDuelGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const pairCount = difficulty === 'casual' ? 6 : difficulty === 'intense' ? 10 : 8;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [playerCount, setPlayerCount] = useState(2);
  const [started, setStarted] = useState(false);
  const [deck, setDeck] = useState<DeckCard[]>(() => createDeck(pairCount));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [turn, setTurn] = useState(0);
  const [scores, setScores] = useState<number[]>(() => Array(4).fill(0));
  const [status, setStatus] = useState('Flip two cards to claim a pair!');

  const players = makePartyPlayers(playerCount);
  const claimedPairs = deck.filter((c) => c.owner !== null).length / 2;

  useEffect(() => {
    onHudChange({
      score: claimedPairs,
      streak: 0,
      progressLabel: started
        ? `${players[turn].name}'s Turn · ${claimedPairs}/${pairCount} pairs`
        : `${playerCount} Players Ready`,
      progressPercent: (claimedPairs / pairCount) * 100,
      partyStatus: `${claimedPairs}/${pairCount} pairs`,
    });
  }, [claimedPairs, pairCount, started, turn, players, playerCount, onHudChange]);

  const handleCardTap = (idx: number) => {
    if (locked || finishedRef.current) return;
    if (deck[idx].owner !== null || flipped.includes(idx)) return;

    sound.tap();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length < 2) return;

    const [aIdx, bIdx] = nextFlipped;
    const cardA = deck[aIdx];
    const cardB = deck[bIdx];

    if (cardA.pairId === cardB.pairId) {
      sound.correct(3);
      const nextDeck = deck.map((c, i) =>
        i === aIdx || i === bIdx ? { ...c, owner: turn } : c,
      );
      const nextScores = [...scores];
      nextScores[turn] += 1;
      setDeck(nextDeck);
      setScores(nextScores);
      setFlipped([]);
      setStatus(`${players[turn].name} matched a pair — goes again!`);

      if (nextDeck.every((c) => c.owner !== null)) {
        finishedRef.current = true;
        window.setTimeout(() => {
          sound.complete();
          const { headline, standings } = rankScoresHeadline(
            players,
            nextScores.slice(0, playerCount),
            'pairs',
          );
          onComplete(
            buildPartyResult({
              headline,
              standings,
              roundsCompleted: pairCount,
              durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
              summaryStatLabel: 'Pairs Cleared',
              summaryStatValue: `${pairCount} pairs`,
            }),
          );
        }, 700);
      }
    } else {
      setLocked(true);
      sound.wrong();
      setStatus(`No match — next up: ${players[(turn + 1) % playerCount].name}`);
      window.setTimeout(() => {
        setFlipped([]);
        setTurn((t) => (t + 1) % playerCount);
        setLocked(false);
      }, 820);
    }
  };

  if (!started) {
    return (
      <div className="game-stage">
        <div className="game-banner">Select 2–4 local players for Pair Battle</div>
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
            Flip 2 cards on your turn. Matching a pair scores +1 and grants an instant bonus turn!
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              sound.tap();
              setStarted(true);
            }}
          >
            Deal Board
          </button>
        </div>
      </div>
    );
  }

  const activePlayer = players[turn];
  const cols = pairCount === 10 ? 5 : 4;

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
            <strong className="mono-num">{scores[i]}</strong>
          </div>
        ))}
      </div>

      <div className="game-banner">
        <strong style={{ color: activePlayer.color }}>{activePlayer.name}</strong> · {status}
      </div>

      <div
        className="matrix-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: '340px' }}
      >
        {deck.map((card, idx) => {
          const faceUp = card.owner !== null || flipped.includes(idx);
          const ownerColor = card.owner !== null ? players[card.owner].color : undefined;
          return (
            <button
              key={card.uid}
              type="button"
              className={`matrix-tile ${faceUp ? 'party-mem-open' : ''}`}
              style={
                ownerColor
                  ? { borderColor: ownerColor, backgroundColor: `${ownerColor}22` }
                  : undefined
              }
              onClick={() => handleCardTap(idx)}
              disabled={faceUp || locked}
              aria-label={faceUp ? `Card ${card.symbol}` : `Hidden card ${idx + 1}`}
            >
              {faceUp ? (
                <span style={{ fontSize: '1.45rem', color: card.color, fontWeight: 800 }}>
                  {card.symbol}
                </span>
              ) : (
                <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
