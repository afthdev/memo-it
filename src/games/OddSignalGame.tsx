import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type SpecimenKind =
  | 'compass'
  | 'notched-ring'
  | 'diamond'
  | 'half-disc'
  | 'hex-core'
  | 'star-crest'
  | 'prism-tri'
  | 'quad-dot';

interface OddBoard {
  gridSize: number;
  oddIndex: number;
  specimen: SpecimenKind;
  variantMode: 'shape' | 'shade' | 'angle';
  baseHue: number;
  oddHue: number;
  oddRotation: number;
  modeLabel: string;
}

const SPECIMENS: SpecimenKind[] = [
  'compass',
  'notched-ring',
  'diamond',
  'half-disc',
  'hex-core',
  'star-crest',
  'prism-tri',
  'quad-dot',
];

function SignalSpecimenSvg({
  kind,
  altVariant,
  color,
  rotation,
}: {
  kind: SpecimenKind;
  altVariant: boolean;
  color: string;
  rotation: number;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className="odd-specimen-svg"
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden="true"
    >
      {kind === 'compass' && (
        <>
          <polygon
            points={altVariant ? '20,6 31,32 20,24 9,32' : '20,7 31,20 20,33 14,20'}
            fill={color}
          />
          <circle cx="20" cy="20" r="3" fill="var(--bg-card)" />
        </>
      )}
      {kind === 'notched-ring' && (
        <>
          <path
            d={altVariant ? 'M20 7 A13 13 0 1 1 7 20' : 'M20 7 A13 13 0 1 1 19.9 7 Z'}
            fill="none"
            stroke={color}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="20" r="4" fill={color} />
        </>
      )}
      {kind === 'diamond' && (
        <>
          <polygon points="20,6 34,20 20,34 6,20" fill="none" stroke={color} strokeWidth="3.2" strokeLinejoin="round" />
          {altVariant ? (
            <rect x="15.5" y="15.5" width="9" height="9" rx="2" fill={color} />
          ) : (
            <polygon points="20,13 27,20 20,27 13,20" fill={color} />
          )}
        </>
      )}
      {kind === 'half-disc' && (
        <>
          <circle cx="20" cy="20" r="12.5" fill="none" stroke={color} strokeWidth="2.8" />
          <path
            d={altVariant ? 'M20 7.5 A12.5 12.5 0 0 0 20 32.5 Z' : 'M20 7.5 A12.5 12.5 0 0 1 20 32.5 Z'}
            fill={color}
          />
        </>
      )}
      {kind === 'hex-core' && (
        <>
          <polygon
            points="20,6 32,13 32,27 20,34 8,27 8,13"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {altVariant ? (
            <polygon points="20,14 26,25 14,25" fill={color} />
          ) : (
            <circle cx="20" cy="20" r="4.8" fill={color} />
          )}
        </>
      )}
      {kind === 'star-crest' &&
        (altVariant ? (
          <path
            d="M20 6L22.8 14.5L31.5 11.5L25.5 18.5L34 20L25.5 21.5L31.5 28.5L22.8 25.5L20 34L17.2 25.5L8.5 28.5L14.5 21.5L6 20L14.5 18.5L8.5 11.5L17.2 14.5Z"
            fill={color}
          />
        ) : (
          <path
            d="M20 6L24.2 15.8L34 20L24.2 24.2L20 34L15.8 24.2L6 20L15.8 15.8Z"
            fill={color}
          />
        ))}
      {kind === 'prism-tri' && (
        <>
          <polygon
            points={altVariant ? '20,33 33,10 7,10' : '20,7 33,30 7,30'}
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy={altVariant ? 18 : 22} r="3.2" fill={color} />
        </>
      )}
      {kind === 'quad-dot' && (
        <>
          <circle cx="13.5" cy="13.5" r="4.2" fill={color} />
          <circle cx="26.5" cy="13.5" r="4.2" fill={color} />
          <circle cx="13.5" cy="26.5" r="4.2" fill={color} />
          {altVariant ? (
            <rect x="22.5" y="22.5" width="8" height="8" rx="1.8" fill={color} />
          ) : (
            <circle cx="26.5" cy="26.5" r="4.2" fill={color} />
          )}
        </>
      )}
    </svg>
  );
}

function generateBoard(round: number, difficulty: ActiveGameProps['difficulty']): OddBoard {
  const boost = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
  const effective = Math.max(0, round + boost);
  const gridSize = effective < 2 ? 3 : effective < 6 ? 4 : effective < 11 ? 5 : 6;
  const total = gridSize * gridSize;
  const oddIndex = Math.floor(Math.random() * total);
  const baseHue = Math.floor(Math.random() * 360);
  const specimen = SPECIMENS[Math.floor(Math.random() * SPECIMENS.length)];
  const modeRoll = Math.random();

  if (modeRoll < 0.45) {
    return {
      gridSize,
      oddIndex,
      specimen,
      variantMode: 'shape',
      baseHue,
      oddHue: baseHue,
      oddRotation: 0,
      modeLabel: 'Spot the mutated geometric specimen',
    };
  }

  if (modeRoll < 0.74) {
    const shift = Math.max(22, 58 - effective * 3);
    return {
      gridSize,
      oddIndex,
      specimen,
      variantMode: 'shade',
      baseHue,
      oddHue: (baseHue + shift) % 360,
      oddRotation: 0,
      modeLabel: 'Spot the subtle color shift',
    };
  }

  return {
    gridSize,
    oddIndex,
    specimen: Math.random() < 0.5 ? 'compass' : 'prism-tri',
    variantMode: 'angle',
    baseHue,
    oddHue: baseHue,
    oddRotation: 90,
    modeLabel: 'Spot the rotated vector',
  };
}

export function OddSignalGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [found, setFound] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [board, setBoard] = useState<OddBoard>(() => generateBoard(0, difficulty));

  const latestRef = useRef({ score, found, attempts, bestStreak });
  latestRef.current = { score, found, attempts, bestStreak };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.found / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2000) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.found,
              summaryStatLabel: 'Outliers Found',
              summaryStatValue: `${stats.found}`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleTileTap = (index: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (index === board.oddIndex) {
      const nextStreak = streak + 1;
      const nextFound = found + 1;
      setFound(nextFound);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 65 + board.gridSize * 10 + Math.min(nextStreak, 10) * 8);
      setWrongIdx(null);
      sound.correct(nextStreak);
      setBoard(generateBoard(nextFound, difficulty));
    } else {
      setStreak(0);
      setWrongIdx(index);
      sound.wrong();
      window.setTimeout(() => setWrongIdx(null), 260);
    }
  };

  const totalCells = board.gridSize * board.gridSize;

  return (
    <div className="game-stage">
      <div className="game-banner">{board.modeLabel}</div>

      <div
        key={`board-${found}`}
        className="odd-grid card-deal-in"
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
          maxWidth: board.gridSize >= 6 ? '356px' : '326px',
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isOdd = idx === board.oddIndex;
          const hue = isOdd ? board.oddHue : board.baseHue;
          const rot = isOdd ? board.oddRotation : 0;
          const altVariant = isOdd && board.variantMode === 'shape';
          const specimenColor = `hsl(${hue}, 72%, 52%)`;

          return (
            <button
              key={`${found}-${idx}`}
              type="button"
              className={`odd-tile ${wrongIdx === idx ? 'tile-wrong' : ''}`}
              style={{
                backgroundColor: `hsla(${hue}, 65%, 52%, 0.12)`,
                borderColor: `hsla(${hue}, 64%, 52%, 0.42)`,
              }}
              onClick={() => handleTileTap(idx)}
              aria-label={`Signal tile ${idx + 1}`}
            >
              <SignalSpecimenSvg
                kind={board.specimen}
                altVariant={altVariant}
                color={specimenColor}
                rotation={rot}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
