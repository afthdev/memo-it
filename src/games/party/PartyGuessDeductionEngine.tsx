import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Eye, EyeOff, HelpCircle, ShieldCheck, Target } from 'lucide-react';
import { sound } from '../../lib/sound';
import type { ActiveGameProps } from '../types';
import { buildPartyResult, makeTwoPlayerRoster } from './partyUtils';

export interface DeductionTrait {
  key: string;
  label: string;
  question: string;
}

export interface DeductionCandidate {
  id: string;
  name: string;
  traits: Record<string, boolean>;
}

interface PartyGuessDeductionEngineProps extends ActiveGameProps {
  entityNoun: string;
  candidates: DeductionCandidate[];
  traits: DeductionTrait[];
  renderPortrait: (candidate: DeductionCandidate) => ReactElement;
}

interface PlayerBoardState {
  secretId: string;
  eliminated: Set<string>;
  askedTraits: Record<string, boolean>; // traitKey -> true/false answer about OPPONENT'S secret
}

function pickTwoDistinctIds(candidates: DeductionCandidate[]): [string, string] {
  const idx0 = Math.floor(Math.random() * candidates.length);
  let idx1 = Math.floor(Math.random() * (candidates.length - 1));
  if (idx1 >= idx0) idx1 += 1;
  return [candidates[idx0].id, candidates[idx1].id];
}

export function PartyGuessDeductionEngine({
  difficulty,
  opponentMode = '2p',
  entityNoun,
  candidates,
  traits,
  renderPortrait,
  onComplete,
  onHudChange,
}: PartyGuessDeductionEngineProps) {
  const isAi = opponentMode === 'ai';
  const players = makeTwoPlayerRoster(isAi);
  const forgivingGuess = difficulty === 'casual';
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const byId = useMemo(() => {
    const map = new Map<string, DeductionCandidate>();
    candidates.forEach((c) => map.set(c.id, c));
    return map;
  }, [candidates]);

  const [boards, setBoards] = useState<[PlayerBoardState, PlayerBoardState]>(() => {
    const [s0, s1] = pickTwoDistinctIds(candidates);
    return [
      { secretId: s0, eliminated: new Set<string>(), askedTraits: {} },
      { secretId: s1, eliminated: new Set<string>(), askedTraits: {} },
    ];
  });

  const [turn, setTurn] = useState<0 | 1>(0);
  const [turnsPlayed, setTurnsPlayed] = useState(0);
  const [accuseMode, setAccuseMode] = useState(false);
  const [privacyShield, setPrivacyShield] = useState(false);
  const [showSecret, setShowSecret] = useState(true);
  const [lastLog, setLastLog] = useState<string>(
    `Ask a Yes/No trait question to narrow down ${isAi ? "AI Bot's" : "Player 2's"} secret ${entityNoun}!`,
  );
  const [outcome, setOutcome] = useState<{
    winner: 0 | 1;
    headline: string;
    detail: string;
  } | null>(null);

  const p0Left = candidates.length - boards[0].eliminated.size;
  const p1Left = candidates.length - boards[1].eliminated.size;

  useEffect(() => {
    onHudChange({
      score: turnsPlayed,
      streak: 0,
      progressLabel: `${players[0].short} ${p0Left} left · ${players[1].short} ${p1Left} left`,
      progressPercent: Math.min(
        100,
        ((candidates.length - Math.min(p0Left, p1Left)) / Math.max(1, candidates.length - 1)) * 100,
      ),
      partyStatus: `${players[turn].name}'s Turn`,
    });
  }, [turnsPlayed, players, p0Left, p1Left, candidates.length, turn, onHudChange]);

  const finishMatch = useCallback(
    (winnerIdx: 0 | 1, headline: string, detail: string, totalTurns: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setOutcome({ winner: winnerIdx, headline, detail });
      setAccuseMode(false);
      setPrivacyShield(false);
      const loserIdx: 0 | 1 = winnerIdx === 0 ? 1 : 0;
      const secret0 = byId.get(boards[0].secretId)?.name ?? '';
      const secret1 = byId.get(boards[1].secretId)?.name ?? '';

      window.setTimeout(() => {
        sound.complete();
        onComplete(
          buildPartyResult({
            headline,
            standings: [
              {
                name: players[winnerIdx].name,
                value: `Secret: ${winnerIdx === 0 ? secret0 : secret1}`,
                color: players[winnerIdx].color,
                isWinner: true,
              },
              {
                name: players[loserIdx].name,
                value: `Secret: ${loserIdx === 0 ? secret0 : secret1}`,
                color: players[loserIdx].color,
              },
            ],
            roundsCompleted: totalTurns,
            durationSec: Math.round((Date.now() - startTimeRef.current) / 1000),
            summaryStatLabel: 'Turns Played',
            summaryStatValue: `${totalTurns}`,
            winnerIndex: winnerIdx,
          }),
        );
      }, 1350);
    },
    [boards, byId, onComplete, players],
  );

  const advanceTurn = useCallback(
    (nextTurn: 0 | 1) => {
      setTurn(nextTurn);
      setAccuseMode(false);
      if (!isAi) {
        setPrivacyShield(true);
        setShowSecret(false);
      }
    },
    [isAi],
  );

  const handleAskTrait = (trait: DeductionTrait) => {
    if (finishedRef.current || outcome || privacyShield || (isAi && turn === 1)) return;
    const active = boards[turn];
    if (Object.prototype.hasOwnProperty.call(active.askedTraits, trait.key)) return;

    const opponentIdx: 0 | 1 = turn === 0 ? 1 : 0;
    const targetCandidate = byId.get(boards[opponentIdx].secretId)!;
    const answer = Boolean(targetCandidate.traits[trait.key]);

    const nextElim = new Set(active.eliminated);
    let newlyFlipped = 0;
    for (const c of candidates) {
      if (Boolean(c.traits[trait.key]) !== answer && !nextElim.has(c.id)) {
        nextElim.add(c.id);
        newlyFlipped += 1;
      }
    }

    const nextBoards: [PlayerBoardState, PlayerBoardState] = [boards[0], boards[1]];
    nextBoards[turn] = {
      ...active,
      eliminated: nextElim,
      askedTraits: { ...active.askedTraits, [trait.key]: answer },
    };

    const nextTurns = turnsPlayed + 1;
    setBoards(nextBoards);
    setTurnsPlayed(nextTurns);
    if (answer) sound.correct(2);
    else sound.pad(0);

    setLastLog(
      `${players[turn].name} asked "${trait.question}" → ${answer ? 'YES!' : 'NO!'} (${newlyFlipped} flipped down)`,
    );

    advanceTurn(opponentIdx);
  };

  const handleCardTap = (cand: DeductionCandidate) => {
    if (finishedRef.current || outcome || privacyShield || (isAi && turn === 1)) return;
    const active = boards[turn];
    const opponentIdx: 0 | 1 = turn === 0 ? 1 : 0;

    if (accuseMode) {
      const nextTurns = turnsPlayed + 1;
      setTurnsPlayed(nextTurns);
      const target = byId.get(boards[opponentIdx].secretId)!;

      if (cand.id === target.id) {
        sound.correct(5);
        finishMatch(
          turn,
          `${players[turn].name} Unmasked ${target.name}!`,
          `${players[turn].name} guessed ${target.name} correctly!`,
          nextTurns,
        );
      } else if (forgivingGuess) {
        sound.wrong();
        const nextElim = new Set(active.eliminated);
        nextElim.add(cand.id);
        const nextBoards: [PlayerBoardState, PlayerBoardState] = [boards[0], boards[1]];
        nextBoards[turn] = { ...active, eliminated: nextElim };
        setBoards(nextBoards);
        setLastLog(`Not ${cand.name}! Crossed off — turn passes to ${players[opponentIdx].name}.`);
        advanceTurn(opponentIdx);
      } else {
        sound.wrong();
        finishMatch(
          opponentIdx,
          `${players[opponentIdx].name} Wins!`,
          `${players[turn].name} guessed ${cand.name}, but the secret ${entityNoun} was ${target.name}!`,
          nextTurns,
        );
      }
      return;
    }

    // Manual flip toggle during normal exploration
    sound.tap();
    const nextElim = new Set(active.eliminated);
    if (nextElim.has(cand.id)) nextElim.delete(cand.id);
    else nextElim.add(cand.id);

    const nextBoards: [PlayerBoardState, PlayerBoardState] = [boards[0], boards[1]];
    nextBoards[turn] = { ...active, eliminated: nextElim };
    setBoards(nextBoards);
  };

  // Honest Entropy-Splitting AI Bot Turn
  useEffect(() => {
    if (!isAi || turn !== 1 || outcome || finishedRef.current) return;

    const timer = window.setTimeout(() => {
      if (finishedRef.current) return;
      const aiBoard = boards[1];
      const humanSecret = byId.get(boards[0].secretId)!;
      const remaining = candidates.filter((c) => !aiBoard.eliminated.has(c.id));
      const humanRemainingCount = candidates.length - boards[0].eliminated.size;
      const nextTurns = turnsPlayed + 1;

      // Decide whether AI should make a final guess
      const shouldAccuse =
        remaining.length === 1 ||
        (remaining.length === 2 && difficulty === 'intense' && humanRemainingCount <= 2);

      if (shouldAccuse && remaining.length > 0) {
        const pick = remaining[Math.floor(Math.random() * remaining.length)];
        setTurnsPlayed(nextTurns);
        if (pick.id === humanSecret.id) {
          sound.wrong();
          finishMatch(
            1,
            `AI Bot Found ${humanSecret.name}!`,
            `AI Bot narrowed it down and unmasked your secret ${entityNoun}: ${humanSecret.name}!`,
            nextTurns,
          );
        } else if (forgivingGuess) {
          sound.correct(2);
          const nextElim = new Set(aiBoard.eliminated);
          nextElim.add(pick.id);
          setBoards([boards[0], { ...aiBoard, eliminated: nextElim }]);
          setLastLog(`AI Bot guessed ${pick.name} and missed! Your turn!`);
          setTurn(0);
        } else {
          sound.correct(4);
          finishMatch(
            0,
            'Player 1 Wins!',
            `AI Bot gambled on ${pick.name} and missed your secret ${entityNoun} (${humanSecret.name})!`,
            nextTurns,
          );
        }
        return;
      }

      // Otherwise choose an unasked trait using honest information gain (50/50 binary split)
      const unasked = traits.filter(
        (t) => !Object.prototype.hasOwnProperty.call(aiBoard.askedTraits, t.key),
      );
      const useful = unasked.filter((t) => {
        const yesCount = remaining.filter((c) => Boolean(c.traits[t.key])).length;
        return yesCount > 0 && yesCount < remaining.length;
      });
      const pool = useful.length > 0 ? useful : unasked;

      if (pool.length === 0) {
        const pick = remaining[0] ?? candidates[0];
        setTurnsPlayed(nextTurns);
        if (pick.id === humanSecret.id) {
          finishMatch(1, `AI Bot Found ${humanSecret.name}!`, `AI Bot guessed ${pick.name}!`, nextTurns);
        } else {
          finishMatch(0, 'Player 1 Wins!', `AI Bot guessed ${pick.name} and missed!`, nextTurns);
        }
        return;
      }

      let chosenTrait = pool[Math.floor(Math.random() * pool.length)];
      if (difficulty !== 'casual') {
        const half = remaining.length / 2;
        chosenTrait = [...pool].sort((a, b) => {
          const splitA = Math.abs(remaining.filter((c) => c.traits[a.key]).length - half);
          const splitB = Math.abs(remaining.filter((c) => c.traits[b.key]).length - half);
          const jitter = difficulty === 'standard' ? (Math.random() - 0.5) * 1.4 : 0;
          return splitA - splitB + jitter;
        })[0];
      }

      const answer = Boolean(humanSecret.traits[chosenTrait.key]);
      const nextElim = new Set(aiBoard.eliminated);
      for (const c of candidates) {
        if (Boolean(c.traits[chosenTrait.key]) !== answer) {
          nextElim.add(c.id);
        }
      }

      const aiLeftAfter = candidates.length - nextElim.size;
      setBoards([
        boards[0],
        {
          ...aiBoard,
          eliminated: nextElim,
          askedTraits: { ...aiBoard.askedTraits, [chosenTrait.key]: answer },
        },
      ]);
      setTurnsPlayed(nextTurns);
      sound.tap();
      setLastLog(
        `AI Bot asked "${chosenTrait.question}" → ${answer ? 'YES' : 'NO'} (AI has ${aiLeftAfter} left) · Your turn!`,
      );
      setTurn(0);
    }, 820);

    return () => window.clearTimeout(timer);
  }, [
    boards,
    byId,
    candidates,
    difficulty,
    entityNoun,
    finishMatch,
    forgivingGuess,
    isAi,
    outcome,
    traits,
    turn,
    turnsPlayed,
  ]);

  // In 1P vs AI mode always display Player 1's board; in 2P show active player's board
  const viewedPlayerIdx: 0 | 1 = isAi ? 0 : turn;
  const viewedBoard = boards[viewedPlayerIdx];
  const mySecret = byId.get(viewedBoard.secretId)!;
  const opponentSecret = byId.get(boards[viewedPlayerIdx === 0 ? 1 : 0].secretId)!;
  const activePlayer = players[viewedPlayerIdx];

  return (
    <div className="game-stage">
      {/* Live Suspects Remaining Race Scoreboard */}
      <div className="party-scoreboard">
        {players.map((p, idx) => {
          const left = idx === 0 ? p0Left : p1Left;
          return (
            <div
              key={p.id}
              className={`party-score-pill ${idx === turn && !outcome ? 'party-score-active' : ''}`}
              style={{ borderColor: p.color }}
            >
              <span className="legend-dot" style={{ backgroundColor: p.color }} />
              <span>{p.name}</span>
              <strong className="mono-num">{left} left</strong>
            </div>
          );
        })}
      </div>

      {/* Reveal / Outcome Banner */}
      <div className={`game-banner ${accuseMode ? 'guess-accuse-banner' : ''}`}>
        {outcome ? (
          <strong>{outcome.detail}</strong>
        ) : accuseMode ? (
          <strong>
            FINAL GUESS MODE: Tap the exact {entityNoun} you accuse!{' '}
            {forgivingGuess ? '(Casual: miss passes turn)' : '(Wrong guess loses!)'}
          </strong>
        ) : (
          lastLog
        )}
      </div>

      {/* 2P Pass-and-Play Privacy Shield */}
      {privacyShield && !outcome ? (
        <div className="guess-privacy-curtain">
          <ShieldCheck size={34} color={players[turn].color} aria-hidden="true" />
          <h3>Pass device to {players[turn].name}</h3>
          <p>
            Hide the screen from {players[turn === 0 ? 1 : 0].name}, then tap below to view your
            board and secret {entityNoun}.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ backgroundColor: players[turn].color }}
            onClick={() => {
              sound.tap();
              setPrivacyShield(false);
            }}
          >
            I&apos;m {players[turn].name} — Reveal My Board
          </button>
        </div>
      ) : (
        <>
          {/* Secret Target Bar + Accuse Toggle */}
          <div className="guess-secret-bar">
            <div className="guess-secret-info">
              <span className="guess-secret-label">
                {activePlayer.name}&apos;s Secret {entityNoun}:
              </span>
              {showSecret || outcome ? (
                <strong style={{ color: activePlayer.color }}>{mySecret.name}</strong>
              ) : (
                <span className="guess-secret-hidden">Hidden</span>
              )}
              {!isAi && !outcome && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowSecret((v) => !v)}
                  aria-label={showSecret ? 'Hide secret card' : 'Peek secret card'}
                >
                  {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              )}
            </div>

            {!outcome && (
              <button
                type="button"
                className={`btn btn-sm ${accuseMode ? 'btn-danger' : 'btn-primary'}`}
                disabled={isAi && turn === 1}
                onClick={() => {
                  sound.tap();
                  setAccuseMode((v) => !v);
                }}
              >
                <Target size={14} aria-hidden="true" />
                {accuseMode ? 'Cancel Guess' : 'Final Guess'}
              </button>
            )}
          </div>

          {/* 4x4 Character / Animal Roster Grid */}
          <div
            className={`guess-roster-grid ${accuseMode ? 'guess-roster-accusing' : ''}`}
            role="grid"
            aria-label={`16 ${entityNoun} candidates`}
          >
            {candidates.map((cand) => {
              const isElim = viewedBoard.eliminated.has(cand.id);
              const isOpponentTarget = Boolean(outcome) && cand.id === opponentSecret.id;
              return (
                <button
                  key={cand.id}
                  type="button"
                  className={`guess-card ${isElim && !isOpponentTarget ? 'guess-card-flipped' : ''} ${isOpponentTarget ? 'guess-card-reveal' : ''}`}
                  disabled={Boolean(outcome) || (isAi && turn === 1)}
                  onClick={() => handleCardTap(cand)}
                  aria-pressed={isElim}
                  aria-label={`${cand.name}${isElim ? ' (eliminated)' : ''}`}
                >
                  <div className="guess-card-art">{renderPortrait(cand)}</div>
                  <span className="guess-card-name">{cand.name}</span>
                </button>
              );
            })}
          </div>

          {/* Structured Yes/No Trait Question Tray */}
          {!outcome && (
            <div className="guess-traits-panel">
              <span className="guess-traits-heading">
                <HelpCircle size={13} aria-hidden="true" /> Ask a Yes/No Trait Question (auto-flips
                ruled-out cards):
              </span>
              <div className="guess-traits-grid">
                {traits.map((t) => {
                  const answered = Object.prototype.hasOwnProperty.call(
                    viewedBoard.askedTraits,
                    t.key,
                  );
                  const ansVal = viewedBoard.askedTraits[t.key];
                  return (
                    <button
                      key={t.key}
                      type="button"
                      className={`guess-trait-btn ${answered ? (ansVal ? 'guess-trait-yes' : 'guess-trait-no') : ''}`}
                      disabled={answered || accuseMode || (isAi && turn === 1)}
                      onClick={() => handleAskTrait(t)}
                    >
                      <span>{t.label}</span>
                      {answered && <strong>{ansVal ? 'YES' : 'NO'}</strong>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
