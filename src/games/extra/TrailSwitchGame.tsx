import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const TARGET_ORDER = [
  '1', 'A', '2', 'B', '3', 'C', '4', 'D',
  '5', 'E', '6', 'F', '7', 'G', '8', 'H',
];

function makeTrailBoard(len: number): string[] {
  return TARGET_ORDER.slice(0, len).sort(() => Math.random() - 0.5);
}

export function TrailSwitchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const boardLen = difficulty === 'casual' ? 12 : 16;
  const totalBoards = 2;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [tiles, setTiles] = useState<string[]>(() => makeTrailBoard(boardLen));
  const [nextIdx, setNextIdx] = useState(0);
  const [wrongTile, setWrongTile] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [taps, setTaps] = useState(0);

  const expected = TARGET_ORDER[nextIdx];

  useEffect(() => {
    const totalDone = (boardNum - 1) * boardLen + nextIdx;
    onHudChange({
      score,
      streak,
      progressLabel: `Board ${boardNum}/${totalBoards} · Next: ${expected ?? 'Done'}`,
      progressPercent: (totalDone / (boardLen * totalBoards)) * 100,
    });
  }, [score, streak, boardNum, totalBoards, boardLen, nextIdx, expected, onHudChange]);

  const handleTap = (token: string) => {
    if (finishedRef.current) return;
    const nextTaps = taps + 1;
    setTaps(nextTaps);

    if (token === expected) {
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextScore = score + 45 + Math.min(nextStreak, 12) * 5;
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      sound.correct(Math.min(nextStreak, 8));

      if (nextIdx + 1 >= boardLen) {
        if (boardNum >= totalBoards) {
          finishedRef.current = true;
          sound.complete();
          const durationSec = Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000));
          const speedBonus = Math.max(0, Math.round((55 - durationSec) * 9));
          const accuracy = Math.round((nextHits / nextTaps) * 100);
          const normalized = clampScore(
            ((nextScore + speedBonus) / 2300) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
          );
          onComplete({
            rawScore: nextScore + speedBonus,
            normalizedScore: normalized,
            accuracy,
            durationSec,
            bestStreak: nextBest,
            roundsCompleted: totalBoards,
            summaryStatLabel: 'Time',
            summaryStatValue: `${durationSec}s`,
          });
        } else {
          setBoardNum((b) => b + 1);
          setTiles(makeTrailBoard(boardLen));
          setNextIdx(0);
        }
      } else {
        setNextIdx((i) => i + 1);
      }
    } else {
      setStreak(0);
      setWrongTile(token);
      sound.wrong();
      window.setTimeout(() => setWrongTile(null), 240);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Alternate 1 → A → 2 → B... Tap next: <strong className="mono-num">{expected}</strong>
      </div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', maxWidth: '304px' }}
        >
          {tiles.map((tok) => {
            const pos = TARGET_ORDER.indexOf(tok);
            const done = pos < nextIdx;
            const isWrong = wrongTile === tok;
            const isLetter = Number.isNaN(Number(tok));
            return (
              <button
                key={`${boardNum}-${tok}`}
                type="button"
                className={`matrix-tile ${done ? 'tile-recalled' : ''} ${isWrong ? 'tile-wrong' : ''}`}
                disabled={done}
                onClick={() => handleTap(tok)}
              >
                <strong
                  className="mono-num"
                  style={{
                    fontSize: '1.25rem',
                    color: done || isWrong ? '#FFFFFF' : isLetter ? '#15803D' : '#3F51B5',
                  }}
                >
                  {tok}
                </strong>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
