import { useEffect, useRef, useState } from 'react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, rankScoresHeadline, TWO_PLAYERS } from './partyUtils';

const INITIAL_PILES = [3, 5, 7];

export function PartyNimStonesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const roundsToWin = difficulty === 'casual' ? 1 : difficulty === 'intense' ? 3 : 2;
  const players = TWO_PLAYERS;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const [piles, setPiles] = useState<number[]>(INITIAL_PILES);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [selectedPile, setSelectedPile] = useState<number | null>(null);
  const [banner, setBanner] = useState('Take 1, 2, or 3 stones from ONE row — avoid taking the LAST stone!');

  useEffect(() => {
    const leader = Math.max(wins[0], wins[1]);
    onHudChange({
      score: leader,
      streak: 0,
      progressLabel: `Best of ${roundsToWin * 2 - 1} · P1 ${wins[0]} – ${wins[1]} P2`,
      progressPercent: (leader / roundsToWin) * 100,
      partyStatus: `${players[turn].name}'s Turn`,
    });
  }, [wins, roundsToWin, turn, players, onHudChange]);

  const handleTake = (pileIdx: number, count: number) => {
    if (finishedRef.current) return;
    if (piles[pileIdx] < count) return;

    const nextPiles = piles.map((p, i) => (i === pileIdx ? p - count : p));
    const remaining = nextPiles.reduce((sum, n) => sum + n, 0);
    setPiles(nextPiles);
    setSelectedPile(null);
    sound.tap();

    if (remaining === 0) {
      // Misère rule: whoever took the very last stone LOSES the round!
      const winner: 0 | 1 = turn === 0 ? 1 : 0;
      const nextWins: [number, number] = [...wins] as [number, number];
      nextWins[winner] += 1;
      setWins(nextWins);
      sound.correct(4);

      if (nextWins[winner] >= roundsToWin) {
        finishedRef.current = true;
        setBanner(`${players[turn].name} took the last stone — ${players[winner].name} wins!`);
        window.setTimeout(() => {
          sound.complete();
          const { headline, standings } = rankScoresHeadline(players, nextWins, 'rounds');
          onComplete(
            buildPartyResult({
              headline,
              standings,
              roundsCompleted: nextWins[0] + nextWins[1],
              durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
              summaryStatLabel: 'Rounds Won',
              summaryStatValue: `${nextWins[0]} – ${nextWins[1]}`,
            }),
          );
        }, 850);
      } else {
        setBanner(`${players[turn].name} took the last stone! Point to ${players[winner].name}. Next round...`);
        window.setTimeout(() => {
          setPiles(INITIAL_PILES);
          setTurn(winner);
          setBanner(`New round! ${players[winner].name} goes first.`);
        }, 1250);
      }
      return;
    }

    const nextTurn: 0 | 1 = turn === 0 ? 1 : 0;
    setTurn(nextTurn);
    setBanner(`${players[turn].name} took ${count}. ${players[nextTurn].name}'s turn!`);
  };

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
            <span>{p.name}</span>
            <strong className="mono-num">{wins[i]}</strong>
          </div>
        ))}
      </div>

      <div className="game-banner">
        <strong style={{ color: activePlayer.color }}>{activePlayer.name}</strong> · {banner}
      </div>

      <div className="nim-piles-stack">
        {piles.map((count, idx) => {
          const isSelected = selectedPile === idx;
          return (
            <div
              key={idx}
              className={`nim-row ${isSelected ? 'nim-row-active' : ''}`}
              style={isSelected ? { borderColor: activePlayer.color } : undefined}
            >
              <button
                type="button"
                className="nim-row-select"
                disabled={count === 0}
                onClick={() => {
                  sound.tap();
                  setSelectedPile(idx);
                }}
              >
                <span className="nim-row-label mono-num">Row {idx + 1}</span>
                <span className="nim-stones-wrap">
                  {count > 0 ? (
                    Array.from({ length: count }, (_, s) => (
                      <span
                        key={s}
                        className="nim-stone"
                        style={{ backgroundColor: activePlayer.color }}
                      />
                    ))
                  ) : (
                    <span className="intro-hint">Empty</span>
                  )}
                </span>
              </button>

              {count > 0 && (
                <div className="nim-take-btns">
                  {[1, 2, 3].map((take) => (
                    <button
                      key={take}
                      type="button"
                      className="btn btn-secondary btn-sm mono-num"
                      disabled={count < take}
                      onClick={() => handleTake(idx, take)}
                    >
                      −{take}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
