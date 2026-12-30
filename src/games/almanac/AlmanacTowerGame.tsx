import { useEffect, useRef, useState } from 'react';
import { Check, Delete } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const PIGMENTS = [
  { id: 0, name: 'Indigo', color: '#3F51B5', symbol: '●' },
  { id: 1, name: 'Rose', color: '#DB2777', symbol: '◆' },
  { id: 2, name: 'Emerald', color: '#15803D', symbol: '▲' },
  { id: 3, name: 'Amber', color: '#D97706', symbol: '■' },
  { id: 4, name: 'Ocean', color: '#0369A1', symbol: '★' },
  { id: 5, name: 'Violet', color: '#7E22CE', symbol: '✚' },
];

interface GuessRow {
  guess: number[];
  exact: number;
  misplaced: number;
}

function generateSecret(allowRepeats: boolean): number[] {
  if (allowRepeats) {
    return Array.from({ length: 4 }, () => Math.floor(Math.random() * PIGMENTS.length));
  }
  const pool = PIGMENTS.map((p) => p.id).sort(() => Math.random() - 0.5);
  return pool.slice(0, 4);
}

function scoreMastermind(secret: number[], guess: number[]): { exact: number; misplaced: number } {
  let exact = 0;
  const secRem: number[] = [];
  const guessRem: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    if (secret[i] === guess[i]) {
      exact += 1;
    } else {
      secRem.push(secret[i]);
      guessRem.push(guess[i]);
    }
  }

  let misplaced = 0;
  for (const g of guessRem) {
    const idx = secRem.indexOf(g);
    if (idx !== -1) {
      misplaced += 1;
      secRem.splice(idx, 1);
    }
  }
  return { exact, misplaced };
}

export function AlmanacTowerGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalTowers = 2;
  const maxRows = difficulty === 'casual' ? 9 : difficulty === 'intense' ? 7 : 8;
  const allowRepeats = difficulty === 'intense';
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [towerNum, setTowerNum] = useState(1);
  const [secret, setSecret] = useState<number[]>(() => generateSecret(allowRepeats));
  const [history, setHistory] = useState<GuessRow[]>([]);
  const [draft, setDraft] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [solvedTowers, setSolvedTowers] = useState(0);
  const [status, setStatus] = useState<'playing' | 'cracked' | 'missed'>('playing');

  useEffect(() => {
    onHudChange({
      score,
      streak: solvedTowers,
      progressLabel: `Tower ${towerNum}/${totalTowers} · Floor ${history.length}/${maxRows}`,
      progressPercent: ((towerNum - 1 + history.length / maxRows) / totalTowers) * 100,
    });
  }, [score, solvedTowers, towerNum, totalTowers, history.length, maxRows, onHudChange]);

  const advanceOrFinish = (nextScore: number, nextSolved: number) => {
    window.setTimeout(() => {
      if (towerNum >= totalTowers) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextSolved / totalTowers) * 100);
        const normalized = clampScore(
          (nextScore / 1100) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextSolved,
          roundsCompleted: totalTowers,
          summaryStatLabel: 'Towers Cracked',
          summaryStatValue: `${nextSolved}/${totalTowers}`,
        });
      } else {
        setTowerNum((t) => t + 1);
        setSecret(generateSecret(allowRepeats));
        setHistory([]);
        setDraft([]);
        setStatus('playing');
      }
    }, 950);
  };

  const handlePickColor = (colorId: number) => {
    if (status !== 'playing' || draft.length >= 4) return;
    if (!allowRepeats && draft.includes(colorId)) return;
    sound.tap();
    setDraft((prev) => [...prev, colorId]);
  };

  const handleSubmit = () => {
    if (status !== 'playing' || draft.length !== 4) return;
    const { exact, misplaced } = scoreMastermind(secret, draft);
    const nextHistory = [...history, { guess: draft, exact, misplaced }];
    setHistory(nextHistory);
    setDraft([]);

    if (exact === 4) {
      const efficiencyBonus = Math.max(0, (maxRows - nextHistory.length) * 65);
      const nextScore = score + 320 + efficiencyBonus;
      const nextSolved = solvedTowers + 1;
      setScore(nextScore);
      setSolvedTowers(nextSolved);
      setStatus('cracked');
      sound.correct(nextSolved + 2);
      advanceOrFinish(nextScore, nextSolved);
    } else if (nextHistory.length >= maxRows) {
      const partial = exact * 35 + misplaced * 15;
      const nextScore = score + partial;
      setScore(nextScore);
      setStatus('missed');
      sound.wrong();
      advanceOrFinish(nextScore, solvedTowers);
    } else {
      sound.pad(exact);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {status === 'cracked' ? (
          <strong style={{ color: '#15803D' }}>Code Cracked in {history.length} floors!</strong>
        ) : status === 'missed' ? (
          <strong style={{ color: '#DC2626' }}>Tower capped — revealing secret code</strong>
        ) : (
          <>
            ● Dark pin = exact spot · ○ Hollow pin = right color, wrong spot
            {allowRepeats ? ' · Repeats allowed' : ' · All 4 colors unique'}
          </>
        )}
      </div>

      {/* Secret Roof Banner */}
      <div className="tower-secret-roof">
        <span className="tower-roof-label">SECRET CODE</span>
        <div className="tower-pegs-row">
          {secret.map((cid, idx) => {
            const revealed = status !== 'playing';
            const p = PIGMENTS[cid];
            return (
              <span
                key={idx}
                className="tower-peg"
                style={{
                  backgroundColor: revealed ? p.color : 'var(--bg-subtle)',
                  borderColor: revealed ? p.color : 'var(--border-strong)',
                  color: revealed ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                {revealed ? p.symbol : '?'}
              </span>
            );
          })}
        </div>
      </div>

      {/* Tower Floors */}
      <div className="tower-floors">
        {history.map((row, idx) => (
          <div key={idx} className="tower-row">
            <span className="tower-floor-num mono-num">#{idx + 1}</span>
            <div className="tower-pegs-row">
              {row.guess.map((cid, i) => (
                <span
                  key={i}
                  className="tower-peg"
                  style={{ backgroundColor: PIGMENTS[cid].color, borderColor: PIGMENTS[cid].color, color: '#FFFFFF' }}
                >
                  {PIGMENTS[cid].symbol}
                </span>
              ))}
            </div>
            <div className="tower-clue-pins" aria-label={`${row.exact} exact, ${row.misplaced} misplaced`}>
              {Array.from({ length: 4 }, (_, pinIdx) => {
                const isExact = pinIdx < row.exact;
                const isMisplaced = !isExact && pinIdx < row.exact + row.misplaced;
                return (
                  <span
                    key={pinIdx}
                    className={`tower-pin ${isExact ? 'tower-pin-exact' : isMisplaced ? 'tower-pin-near' : ''}`}
                  />
                );
              })}
            </div>
          </div>
        ))}

        {/* Active Draft Row */}
        {status === 'playing' && (
          <div className="tower-row tower-row-active">
            <span className="tower-floor-num mono-num">#{history.length + 1}</span>
            <div className="tower-pegs-row">
              {Array.from({ length: 4 }, (_, idx) => {
                const cid = draft[idx];
                const p = cid !== undefined ? PIGMENTS[cid] : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    className="tower-peg tower-peg-slot"
                    style={
                      p
                        ? { backgroundColor: p.color, borderColor: p.color, color: '#FFFFFF' }
                        : undefined
                    }
                    onClick={() => {
                      if (cid === undefined) return;
                      sound.tap();
                      setDraft((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    aria-label={p ? `Remove ${p.name}` : `Empty slot ${idx + 1}`}
                  >
                    {p ? p.symbol : ''}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={draft.length !== 4}
              onClick={handleSubmit}
            >
              <Check size={14} aria-hidden="true" /> Try
            </button>
          </div>
        )}
      </div>

      {/* Pigment Palette */}
      <div className="tower-palette">
        {PIGMENTS.map((p) => {
          const used = !allowRepeats && draft.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              className="tower-palette-btn"
              style={{ backgroundColor: p.color, opacity: used ? 0.35 : 1 }}
              disabled={status !== 'playing' || draft.length >= 4 || used}
              onClick={() => handlePickColor(p.id)}
              aria-label={`Pick ${p.name}`}
            >
              {p.symbol}
            </button>
          );
        })}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={draft.length === 0 || status !== 'playing'}
          onClick={() => {
            sound.tap();
            setDraft((prev) => prev.slice(0, -1));
          }}
          aria-label="Backspace peg"
        >
          <Delete size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
