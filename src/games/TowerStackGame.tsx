import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

const DISC_COLORS = ['#0369A1', '#0EA5E9', '#15803D', '#D97706'];

function initialPegs(discCount: number): number[][] {
  // Larger number = wider disc, bottom is index 0, top is last element
  const startStack = Array.from({ length: discCount }, (_, i) => discCount - i);
  return [startStack, [], []];
}

export function TowerStackGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const stageDiscs = difficulty === 'casual' ? [3, 3] : [3, 4];
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [stageIdx, setStageIdx] = useState(0);
  const [pegs, setPegs] = useState<number[][]>(() => initialPegs(stageDiscs[0]));
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [stageMoves, setStageMoves] = useState(0);
  const [totalMoves, setTotalMoves] = useState(0);
  const [invalidMoves, setInvalidMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const currentDiscCount = stageDiscs[stageIdx];
  const currentPar = Math.pow(2, currentDiscCount) - 1;
  const totalPar = stageDiscs.reduce((sum, n) => sum + (Math.pow(2, n) - 1), 0);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Stage ${stageIdx + 1}/${stageDiscs.length} · Par ${currentPar}`,
      progressPercent: (stageIdx / stageDiscs.length) * 100,
    });
  }, [score, streak, stageIdx, stageDiscs.length, currentPar, onHudChange]);

  const handlePegTap = (pegIdx: number) => {
    if (finishedRef.current) return;

    if (selectedPeg === null) {
      if (pegs[pegIdx].length === 0) return;
      sound.tap();
      setSelectedPeg(pegIdx);
      return;
    }

    if (selectedPeg === pegIdx) {
      sound.tap();
      setSelectedPeg(null);
      return;
    }

    const fromStack = pegs[selectedPeg];
    const toStack = pegs[pegIdx];
    const movingDisc = fromStack[fromStack.length - 1];
    const topTarget = toStack[toStack.length - 1];

    if (topTarget !== undefined && movingDisc > topTarget) {
      // Illegal move: larger disc onto smaller disc
      sound.wrong();
      setInvalidMoves((e) => e + 1);
      setStreak(0);
      setSelectedPeg(null);
      setFeedback('bad');
      window.setTimeout(() => setFeedback('idle'), 260);
      return;
    }

    const nextPegs = pegs.map((stack, i) => {
      if (i === selectedPeg) return stack.slice(0, -1);
      if (i === pegIdx) return [...stack, movingDisc];
      return stack;
    });
    const nextStageMoves = stageMoves + 1;
    const nextTotalMoves = totalMoves + 1;
    const nextStreak = streak + 1;
    const nextBest = Math.max(bestStreak, nextStreak);

    setPegs(nextPegs);
    setSelectedPeg(null);
    setStageMoves(nextStageMoves);
    setTotalMoves(nextTotalMoves);
    setStreak(nextStreak);
    setBestStreak(nextBest);
    sound.correct(Math.min(nextStreak, 6));

    // Check stage completion: all discs stacked cleanly on rightmost peg (index 2)
    if (nextPegs[2].length === currentDiscCount) {
      const efficiency = Math.max(0.4, Math.min(1, currentPar / nextStageMoves));
      const stagePoints = Math.round((320 + currentDiscCount * 75) * efficiency);
      const nextScore = score + stagePoints;
      setScore(nextScore);
      setFeedback('good');

      window.setTimeout(() => {
        setFeedback('idle');
        if (stageIdx + 1 < stageDiscs.length) {
          const nextIdx = stageIdx + 1;
          setStageIdx(nextIdx);
          setPegs(initialPegs(stageDiscs[nextIdx]));
          setStageMoves(0);
        } else {
          if (finishedRef.current) return;
          finishedRef.current = true;
          sound.complete();
          const overallEff = Math.min(100, Math.round((totalPar / Math.max(1, nextTotalMoves)) * 100));
          const accuracy = Math.max(
            0,
            Math.round((nextTotalMoves / Math.max(1, nextTotalMoves + invalidMoves)) * 100),
          );
          const normalized = clampScore(
            (overallEff * 7.8 + accuracy * 2.1) * difficultyMultiplier(difficulty),
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy,
            durationSec: Math.max(8, Math.round((Date.now() - startTimeRef.current) / 1000)),
            bestStreak: nextBest,
            roundsCompleted: stageDiscs.length,
            summaryStatLabel: 'Moves / Par',
            summaryStatValue: `${nextTotalMoves} / ${totalPar}`,
          });
        }
      }, 480);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Move all {currentDiscCount} discs to Peg C · Moves:{' '}
        <strong className="mono-num">{stageMoves}</strong> (Par {currentPar})
      </div>

      <div className={`tower-arena prompt-card-${feedback}`}>
        {pegs.map((stack, pegIdx) => {
          const isSelected = selectedPeg === pegIdx;
          const labels = ['Peg A', 'Peg B', 'Goal C'];
          return (
            <button
              key={pegIdx}
              type="button"
              className={`tower-peg-col ${isSelected ? 'tower-peg-selected' : ''} ${pegIdx === 2 ? 'tower-peg-goal' : ''}`}
              onClick={() => handlePegTap(pegIdx)}
              aria-label={`${labels[pegIdx]} with ${stack.length} discs`}
            >
              <div className="tower-rod" aria-hidden="true" />
              <div className="tower-discs">
                {stack.map((discSize, idx) => {
                  const isTop = idx === stack.length - 1;
                  const widthPct = 36 + discSize * 15;
                  return (
                    <span
                      key={discSize}
                      className={`tower-disc ${isSelected && isTop ? 'tower-disc-lifted' : ''}`}
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: DISC_COLORS[(discSize - 1) % DISC_COLORS.length],
                      }}
                    >
                      <span className="mono-num">{discSize}</span>
                    </span>
                  );
                })}
              </div>
              <span className="tower-peg-label">{labels[pegIdx]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
