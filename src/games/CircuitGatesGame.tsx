import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type GateType = 'AND' | 'OR' | 'XOR' | 'NAND';

interface CircuitPuzzle {
  chained: boolean;
  a: 0 | 1;
  b: 0 | 1;
  c?: 0 | 1;
  gate1: GateType;
  gate2?: GateType;
  invertOut: boolean;
  answer: 0 | 1;
}

function evalGate(type: GateType, x: 0 | 1, y: 0 | 1): 0 | 1 {
  if (type === 'AND') return x && y ? 1 : 0;
  if (type === 'OR') return x || y ? 1 : 0;
  if (type === 'XOR') return x !== y ? 1 : 0;
  return x && y ? 0 : 1;
}

function generateCircuit(roundIdx: number, difficulty: ActiveGameProps['difficulty']): CircuitPuzzle {
  const gates: GateType[] = difficulty === 'casual' ? ['AND', 'OR', 'XOR'] : ['AND', 'OR', 'XOR', 'NAND'];
  const chained = roundIdx >= 4 || (difficulty === 'intense' && roundIdx >= 2);
  const a: 0 | 1 = Math.random() < 0.5 ? 1 : 0;
  const b: 0 | 1 = Math.random() < 0.5 ? 1 : 0;
  const gate1 = gates[Math.floor(Math.random() * gates.length)];
  const mid = evalGate(gate1, a, b);

  if (!chained) {
    const invertOut = roundIdx >= 2 && Math.random() < 0.35;
    const answer: 0 | 1 = invertOut ? (mid ? 0 : 1) : mid;
    return { chained: false, a, b, gate1, invertOut, answer };
  }

  const c: 0 | 1 = Math.random() < 0.5 ? 1 : 0;
  const gate2 = gates[Math.floor(Math.random() * gates.length)];
  const answer = evalGate(gate2, mid, c);
  return { chained: true, a, b, c, gate1, gate2, invertOut: false, answer };
}

export function CircuitGatesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [revealed, setRevealed] = useState<0 | 1 | null>(null);
  const [puzzle, setPuzzle] = useState<CircuitPuzzle>(() => generateCircuit(0, difficulty));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Circuit ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleAnswer = (val: 0 | 1) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
    const isRight = val === puzzle.answer;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;
    setRevealed(puzzle.answer);

    if (isRight) {
      const speedBonus = Math.max(0, Math.round((8 - elapsedSec) * 9));
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 85 + (puzzle.chained ? 25 : 0) + speedBonus + nextStreak * 8;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / totalRounds) * 100);
        const normalized = clampScore(
          (nextScore / 1650) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Solved',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generateCircuit(round, difficulty));
        setRevealed(null);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  const wireColor = (v: 0 | 1) => (v === 1 ? '#15803D' : 'var(--border-strong)');

  return (
    <div className="game-stage">
      <div className="game-banner">Trace the binary inputs through the gates — what is the output?</div>

      <div className={`prompt-card circuit-stage prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox="0 0 360 156"
          className="circuit-svg card-deal-in"
          role="img"
          aria-label={`Logic circuit with inputs A=${puzzle.a}, B=${puzzle.b}${puzzle.chained ? `, C=${puzzle.c}` : ''} through ${puzzle.gate1}${puzzle.gate2 ? ` then ${puzzle.gate2}` : ''}`}
        >
          {/* Input A */}
          <line x1="50" y1="42" x2="112" y2="42" stroke={wireColor(puzzle.a)} strokeWidth="3.2" />
          <circle cx="38" cy="42" r="15" fill={puzzle.a === 1 ? '#15803D' : 'var(--bg-subtle)'} stroke={wireColor(puzzle.a)} strokeWidth="2" />
          <text x="38" y="47.5" textAnchor="middle" fill={puzzle.a === 1 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="14" fontWeight="900" fontFamily="ui-monospace, monospace">
            {puzzle.a}
          </text>

          {/* Input B */}
          <line x1="50" y1="86" x2="112" y2="86" stroke={wireColor(puzzle.b)} strokeWidth="3.2" />
          <circle cx="38" cy="86" r="15" fill={puzzle.b === 1 ? '#15803D' : 'var(--bg-subtle)'} stroke={wireColor(puzzle.b)} strokeWidth="2" />
          <text x="38" y="91.5" textAnchor="middle" fill={puzzle.b === 1 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="14" fontWeight="900" fontFamily="ui-monospace, monospace">
            {puzzle.b}
          </text>

          {/* Gate 1 */}
          <rect x="112" y="28" width="66" height="72" rx="14" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2.4" />
          <text x="145" y="69" textAnchor="middle" fill="var(--cat-logic-text)" fontSize="14" fontWeight="900" fontFamily="ui-monospace, monospace">
            {puzzle.gate1}
          </text>

          {puzzle.chained && puzzle.gate2 && puzzle.c !== undefined ? (
            <>
              {/* Wire from Gate 1 -> Gate 2 */}
              <path d="M178 64 H202 V80 H218" fill="none" stroke="#0369A1" strokeWidth="2.8" strokeDasharray="4 3" />
              {/* Input C */}
              <line x1="50" y1="128" x2="218" y2="128" stroke={wireColor(puzzle.c)} strokeWidth="3.2" />
              <circle cx="38" cy="128" r="15" fill={puzzle.c === 1 ? '#15803D' : 'var(--bg-subtle)'} stroke={wireColor(puzzle.c)} strokeWidth="2" />
              <text x="38" y="133.5" textAnchor="middle" fill={puzzle.c === 1 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="14" fontWeight="900" fontFamily="ui-monospace, monospace">
                {puzzle.c}
              </text>

              {/* Gate 2 */}
              <rect x="218" y="68" width="64" height="72" rx="14" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2.4" />
              <text x="250" y="109" textAnchor="middle" fill="var(--cat-logic-text)" fontSize="14" fontWeight="900" fontFamily="ui-monospace, monospace">
                {puzzle.gate2}
              </text>

              {/* Final output wire + bulb */}
              <line x1="282" y1="104" x2="310" y2="104" stroke="#D97706" strokeWidth="3.2" />
              <circle cx="326" cy="104" r="18" fill={revealed === 1 ? '#15803D' : revealed === 0 ? 'var(--text-muted)' : '#D97706'} />
              <text x="326" y="110" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900" fontFamily="ui-monospace, monospace">
                {revealed !== null ? revealed : '?'}
              </text>
            </>
          ) : (
            <>
              <line x1="178" y1="64" x2={puzzle.invertOut ? 222 : 292} y2="64" stroke="#0369A1" strokeWidth="3" />
              {puzzle.invertOut && (
                <>
                  <rect x="222" y="44" width="46" height="40" rx="10" fill="var(--warning-soft)" stroke="#D97706" strokeWidth="2.2" />
                  <text x="245" y="69" textAnchor="middle" fill="var(--warning-text)" fontSize="12" fontWeight="900" fontFamily="ui-monospace, monospace">
                    NOT
                  </text>
                  <line x1="268" y1="64" x2="296" y2="64" stroke="#D97706" strokeWidth="3" />
                </>
              )}
              <circle cx="314" cy="64" r="20" fill={revealed === 1 ? '#15803D' : revealed === 0 ? 'var(--text-muted)' : '#D97706'} />
              <text x="314" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" fontFamily="ui-monospace, monospace">
                {revealed !== null ? revealed : '?'}
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleAnswer(0)}
        >
          <span className="mono-num">0 · OFF</span>
          <span className="choice-sub">Output is low</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleAnswer(1)}
        >
          <span className="mono-num">1 · ON</span>
          <span className="choice-sub">Output is high</span>
        </button>
      </div>
    </div>
  );
}
