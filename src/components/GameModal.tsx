import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Flame,
  FlipVertical2,
  Heart,
  PartyPopper,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CATEGORIES, GAMES_BY_ID } from '../data/categories';
import { GameRunner } from '../games/GameRunner';
import type { GameHudState } from '../games/types';
import { sound } from '../lib/sound';
import type { Difficulty, GameId, GameResultPayload, OpponentMode } from '../types/brain';
import { CategoryIcon } from './CategoryIcon';
import { GameArtwork } from './GameArtwork';

export interface CupSessionState {
  gameIds: GameId[];
  currentIndex: number;
  scores: [number, number];
  opponentMode: OpponentMode;
  faceToFace: boolean;
  matchHistory: { gameId: GameId; winner: 0 | 1 | 'draw' }[];
}

interface GameModalProps {
  gameId: GameId;
  isDaily: boolean;
  personalBest: number;
  categoryScoreBefore: number;
  soundEnabled: boolean;
  nextDailyGameId: GameId | null;
  cupSession?: CupSessionState | null;
  onToggleSound: () => void;
  onFinishSession: (
    gameId: GameId,
    difficulty: Difficulty,
    isDaily: boolean,
    result: GameResultPayload,
  ) => void;
  onNextDailyGame: (nextId: GameId) => void;
  onNextCupMatch?: () => void;
  onClose: () => void;
}

type ModalStage = 'intro' | 'playing' | 'summary';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PLAY_MODE_LABELS = {
  'split-screen': 'Split Screen',
  'shared-board': 'Shared Board',
  'pass-and-play': 'Pass & Play',
} as const;

export function GameModal({
  gameId,
  isDaily,
  personalBest,
  categoryScoreBefore,
  soundEnabled,
  nextDailyGameId,
  cupSession = null,
  onToggleSound,
  onFinishSession,
  onNextDailyGame,
  onNextCupMatch,
  onClose,
}: GameModalProps) {
  const game = GAMES_BY_ID[gameId];
  const category = CATEGORIES[game.category];
  const isParty = !category.countsForBrainScore;
  const isAlmanac = game.collection === 'almanac';
  const catTextColor = `var(--cat-${game.category}-text)`;

  const [stage, setStage] = useState<ModalStage>('intro');
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(
    cupSession ? cupSession.opponentMode : '2p',
  );
  const [faceToFace, setFaceToFace] = useState<boolean>(
    cupSession ? cupSession.faceToFace : false,
  );
  const [runKey, setRunKey] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);
  const [result, setResult] = useState<GameResultPayload | null>(null);
  const [hud, setHud] = useState<GameHudState>({
    score: 0,
    streak: 0,
    progressLabel: 'Ready',
    progressPercent: 0,
  });

  const isInCup = Boolean(cupSession);
  const cupHasMore =
    cupSession !== null && cupSession.currentIndex < cupSession.gameIds.length - 1;
  const nextCupMeta =
    cupSession && cupHasMore ? GAMES_BY_ID[cupSession.gameIds[cupSession.currentIndex + 1]] : null;
  const cupFinished =
    cupSession !== null &&
    stage === 'summary' &&
    cupSession.currentIndex >= cupSession.gameIds.length - 1;
  const p2Label = (cupSession ? cupSession.opponentMode : opponentMode) === 'ai' ? 'AI Bot' : 'Player 2';

  const modalShellRef = useRef<HTMLDivElement | null>(null);

  const handleExitAttempt = useCallback(() => {
    if (stage === 'playing') {
      setConfirmExit(true);
    } else {
      onClose();
    }
  }, [stage, onClose]);

  // Body scroll lock, initial focus, Escape dismissal, and Tab focus trap
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const shell = modalShellRef.current;
    if (shell) {
      const firstFocusable = shell.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmExit) {
          setConfirmExit(false);
        } else {
          handleExitAttempt();
        }
        return;
      }

      if (e.key === 'Tab' && shell) {
        const focusables = Array.from(shell.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmExit, handleExitAttempt]);

  const handleHudChange = useCallback((nextHud: GameHudState) => {
    setHud((prev) => {
      if (
        prev.score === nextHud.score &&
        prev.streak === nextHud.streak &&
        prev.progressLabel === nextHud.progressLabel &&
        prev.progressPercent === nextHud.progressPercent &&
        prev.lives === nextHud.lives &&
        prev.maxLives === nextHud.maxLives &&
        prev.partyStatus === nextHud.partyStatus
      ) {
        return prev;
      }
      return nextHud;
    });
  }, []);

  const handleComplete = useCallback(
    (payload: GameResultPayload) => {
      setResult(payload);
      setStage('summary');
      onFinishSession(gameId, difficulty, isDaily, payload);
    },
    [gameId, difficulty, isDaily, onFinishSession],
  );

  const handleStart = () => {
    sound.tap();
    setResult(null);
    setRunKey((k) => k + 1);
    setStage('playing');
  };

  const isNewBest = !isParty && result !== null && result.normalizedScore > personalBest;
  const nextDailyMeta = !isParty && nextDailyGameId ? GAMES_BY_ID[nextDailyGameId] : null;

  return (
    <div
      className="game-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={game.title}
    >
      <div ref={modalShellRef} className="game-modal-shell">
        {/* Top Bar */}
        <header className="game-modal-header">
          <div className="game-modal-title-group">
            <div className="game-modal-badges">
              <span
                className="cat-badge"
                style={{
                  backgroundColor: `${category.color}1E`,
                  color: catTextColor,
                  borderColor: `${category.color}55`,
                }}
              >
                <CategoryIcon category={game.category} size={14} aria-hidden="true" />
                {category.name}
              </span>
              {isDaily && !isParty && <span className="daily-tag">Daily</span>}
              {isAlmanac && (
                <span className="almanac-badge">
                  <BookOpen size={12} aria-hidden="true" /> Almanac · Zen
                </span>
              )}
              {isParty && (
                <span className="party-unscored-pill">
                  <Sparkles size={12} aria-hidden="true" /> Just for Fun
                </span>
              )}
            </div>
            <h2>{game.title}</h2>
          </div>

          <div className="game-modal-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSound}
              aria-pressed={!soundEnabled}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {soundEnabled ? (
                <Volume2 size={18} aria-hidden="true" />
              ) : (
                <VolumeX size={18} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={handleExitAttempt}
              aria-label="Close game"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Live 2-Player Cup Series Banner */}
        {cupSession && (
          <div className="cup-hud-strip" role="status">
            <span className="cup-hud-title">
              <Trophy size={14} color="#D97706" aria-hidden="true" />
              2-Player Cup · Match {cupSession.currentIndex + 1}/{cupSession.gameIds.length}
            </span>
            <span className="cup-hud-score mono-num">
              P1 {cupSession.scores[0]} – {cupSession.scores[1]}{' '}
              {cupSession.opponentMode === 'ai' ? 'AI' : 'P2'}
            </span>
          </div>
        )}

        {/* Live HUD during play */}
        {stage === 'playing' && (
          <div className="game-hud" aria-live="off">
            {isParty ? (
              <div className="hud-stats">
                <div className="hud-item">
                  <span className="hud-label">Mode</span>
                  <strong className="hud-value" style={{ color: catTextColor }}>
                    <Users size={14} aria-hidden="true" /> {game.playersLabel ?? 'Local Party'}
                  </strong>
                </div>
                <div className="hud-item hud-item-right">
                  <span className="hud-label">Match</span>
                  <strong className="hud-value mono-num">{hud.progressLabel}</strong>
                </div>
              </div>
            ) : (
              <div className="hud-stats">
                <div className="hud-item">
                  <span className="hud-label">Score</span>
                  <strong className="hud-value mono-num">{hud.score}</strong>
                </div>
                <div className="hud-item">
                  <span className="hud-label">Streak</span>
                  <strong className="hud-value hud-streak mono-num">
                    <Flame size={15} aria-hidden="true" />
                    {hud.streak}
                  </strong>
                </div>
                {hud.lives !== undefined && hud.maxLives !== undefined && (
                  <div className="hud-item">
                    <span className="hud-label">Lives</span>
                    <span className="hud-hearts" aria-label={`${hud.lives} lives remaining`}>
                      {Array.from({ length: hud.maxLives }, (_, i) => (
                        <Heart
                          key={i}
                          size={15}
                          fill={i < hud.lives! ? '#F43F5E' : 'transparent'}
                          color={i < hud.lives! ? '#F43F5E' : '#64748B'}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  </div>
                )}
                <div className="hud-item hud-item-right">
                  <span className="hud-label">Progress</span>
                  <strong className="hud-value mono-num">{hud.progressLabel}</strong>
                </div>
              </div>
            )}
            <div className="hud-progress-track">
              <div
                className="hud-progress-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, hud.progressPercent))}%`,
                  background: category.gradient,
                }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="game-modal-body">
          {stage === 'intro' && (
            <div className="game-intro">
              <div
                className="game-intro-stage"
                style={{ backgroundColor: `var(--cat-${game.category}-stage)` }}
              >
                <GameArtwork gameId={gameId} className="game-intro-artwork" />
              </div>
              <p className="game-intro-tagline">{game.tagline}</p>

              {isParty ? (
                <div className="intro-meta-strip">
                  <div className="intro-meta-pill">
                    <span>Players</span>
                    <strong>{game.playersLabel ?? '2+ Players'}</strong>
                  </div>
                  <div className="intro-meta-pill">
                    <span>Format</span>
                    <strong>
                      {game.playMode ? PLAY_MODE_LABELS[game.playMode] : 'Local Device'}
                    </strong>
                  </div>
                  <div className="intro-meta-pill">
                    <span>Brain Score</span>
                    <strong style={{ color: catTextColor }}>Not Counted</strong>
                  </div>
                </div>
              ) : (
                <div className="intro-meta-strip">
                  <div className="intro-meta-pill">
                    <span>Personal Best</span>
                    <strong className="mono-num">
                      {personalBest > 0 ? `${personalBest} pts` : '—'}
                    </strong>
                  </div>
                  <div className="intro-meta-pill">
                    <span>Duration</span>
                    <strong className="mono-num">~{game.estimatedSec}s</strong>
                  </div>
                  <div className="intro-meta-pill">
                    <span>{category.name} Rating</span>
                    <strong className="mono-num">{categoryScoreBefore}</strong>
                  </div>
                </div>
              )}

              <ul className="intro-rules">
                {game.instructions.map((line, i) => (
                  <li key={i}>
                    <CheckCircle2 size={16} color={catTextColor} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="difficulty-picker">
                <span className="difficulty-label">{isParty ? 'Match Pace' : 'Intensity'}</span>
                <div className="segmented-control" role="group" aria-label="Game intensity">
                  {(['casual', 'standard', 'intense'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`seg-btn ${difficulty === level ? 'seg-btn-active' : ''}`}
                      aria-pressed={difficulty === level}
                      onClick={() => setDifficulty(level)}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2 Player Games: 1P vs AI Bot + Face-to-Face 180° Split-Screen toggles */}
              {isParty && game.supportsAi && !isInCup && (
                <div className="difficulty-picker">
                  <span className="difficulty-label">Opponent</span>
                  <div className="segmented-control" role="group" aria-label="Opponent mode">
                    <button
                      type="button"
                      className={`seg-btn ${opponentMode === '2p' ? 'seg-btn-active' : ''}`}
                      aria-pressed={opponentMode === '2p'}
                      onClick={() => setOpponentMode('2p')}
                    >
                      <Users size={13} aria-hidden="true" /> 2 Players
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${opponentMode === 'ai' ? 'seg-btn-active' : ''}`}
                      aria-pressed={opponentMode === 'ai'}
                      onClick={() => setOpponentMode('ai')}
                    >
                      <Bot size={13} aria-hidden="true" /> 1P vs AI
                    </button>
                  </div>
                </div>
              )}

              {isParty && game.playMode === 'split-screen' && opponentMode === '2p' && !isInCup && (
                <button
                  type="button"
                  className={`f2f-toggle-btn ${faceToFace ? 'f2f-toggle-active' : ''}`}
                  aria-pressed={faceToFace}
                  onClick={() => setFaceToFace((v) => !v)}
                >
                  <FlipVertical2 size={15} aria-hidden="true" />
                  <span>
                    Face-to-Face Table Mode (Flip P1 180°):{' '}
                    <strong>{faceToFace ? 'On' : 'Off'}</strong>
                  </span>
                </button>
              )}

              <p className="intro-hint">{game.scoringHint}</p>

              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                onClick={handleStart}
              >
                <Play size={18} aria-hidden="true" />
                Start {game.title}
              </button>
            </div>
          )}

          {stage === 'playing' && (
            <GameRunner
              key={`${gameId}-${runKey}`}
              gameId={gameId}
              difficulty={difficulty}
              opponentMode={cupSession ? cupSession.opponentMode : opponentMode}
              faceToFace={cupSession ? cupSession.faceToFace : faceToFace}
              onComplete={handleComplete}
              onHudChange={handleHudChange}
            />
          )}

          {stage === 'summary' && result && (
            <div className="game-summary">
              {isParty ? (
                <>
                  <div
                    className="party-summary-crest"
                    style={{
                      backgroundColor: `var(--cat-${game.category}-stage)`,
                      color: catTextColor,
                    }}
                    aria-hidden="true"
                  >
                    <PartyPopper size={34} />
                  </div>

                  <span className="party-unscored-pill">
                    <Sparkles size={12} aria-hidden="true" /> For Fun Only · Brain Score Unchanged
                  </span>

                  <h3 className="summary-heading">
                    {result.partyHeadline ?? 'Party Match Complete!'}
                  </h3>

                  {result.partyStandings && result.partyStandings.length > 0 && (
                    <div className="party-standings-list">
                      {result.partyStandings.map((item, idx) => (
                        <div
                          key={`${item.name}-${idx}`}
                          className={`party-standing-row ${item.isWinner ? 'party-standing-winner' : ''}`}
                        >
                          <div className="party-standing-left">
                            {item.isWinner && (
                              <Trophy size={15} color="#D97706" aria-hidden="true" />
                            )}
                            <span
                              className="legend-dot"
                              style={{ backgroundColor: item.color ?? category.color }}
                              aria-hidden="true"
                            />
                            <strong>{item.name}</strong>
                          </div>
                          <span className="mono-num">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="summary-stats-grid">
                    <div className="summary-stat-box">
                      <span>{result.summaryStatLabel}</span>
                      <strong className="mono-num">{result.summaryStatValue}</strong>
                    </div>
                    <div className="summary-stat-box">
                      <span>Match Time</span>
                      <strong className="mono-num">{result.durationSec}s</strong>
                    </div>
                  </div>

                  {cupSession && (
                    <div className="cup-summary-box">
                      <span className="cup-summary-kicker">
                        <Trophy size={14} color="#D97706" aria-hidden="true" />{' '}
                        {cupFinished ? '2-Player Cup Final Trophy' : 'Cup Series Standings'}
                      </span>
                      <strong className="cup-summary-headline">
                        {cupFinished
                          ? cupSession.scores[0] > cupSession.scores[1]
                            ? 'Player 1 Wins the Cup!'
                            : cupSession.scores[1] > cupSession.scores[0]
                              ? `${p2Label} Wins the Cup!`
                              : 'Cup Ends in a Championship Draw!'
                          : `Player 1 ${cupSession.scores[0]} – ${cupSession.scores[1]} ${p2Label}`}
                      </strong>
                      <div className="cup-match-dots">
                        {cupSession.gameIds.map((gid, i) => {
                          const hist = cupSession.matchHistory[i];
                          return (
                            <span
                              key={`${gid}-${i}`}
                              className={`cup-match-chip ${hist ? 'cup-match-chip-done' : ''}`}
                            >
                              {i + 1}. {GAMES_BY_ID[gid].title}
                              {hist
                                ? hist.winner === 'draw'
                                  ? ' (Tie)'
                                  : hist.winner === 0
                                    ? ' (P1)'
                                    : ` (${cupSession.opponentMode === 'ai' ? 'AI' : 'P2'})`
                                : ''}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div
                    className="summary-crest-wrap"
                    style={{ ['--cat-color' as string]: category.color }}
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 96 96" className="summary-crest-svg">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke={category.color}
                        strokeOpacity="0.18"
                        strokeWidth="2"
                        strokeDasharray="4 5"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="30"
                        fill={`var(--cat-${game.category}-stage)`}
                        stroke={category.color}
                        strokeWidth="2.5"
                      />
                      {isNewBest ? (
                        <path
                          d="M48 27L52.8 40.2L66 45L52.8 49.8L48 63L43.2 49.8L30 45L43.2 40.2L48 27Z"
                          fill="#D97706"
                          className="crest-pop"
                        />
                      ) : (
                        <path
                          d="M36 48.5L44.5 57L61 39.5"
                          fill="none"
                          stroke={category.color}
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="crest-check"
                        />
                      )}
                    </svg>
                  </div>

                  {isNewBest && <span className="new-best-badge">New Personal Best</span>}
                  <h3 className="summary-heading">Session Complete</h3>

                  <div className="summary-score-hero">
                    <span className="summary-score-label">{category.name} Brain Score</span>
                    <strong className="summary-score-num mono-num" style={{ color: catTextColor }}>
                      {result.normalizedScore}
                    </strong>
                    <span className="summary-score-scale">out of 1000</span>
                  </div>

                  <div className="summary-stats-grid">
                    <div className="summary-stat-box">
                      <span>Accuracy</span>
                      <strong className="mono-num">{result.accuracy}%</strong>
                    </div>
                    <div className="summary-stat-box">
                      <span>Best Streak</span>
                      <strong className="mono-num">{result.bestStreak}</strong>
                    </div>
                    <div className="summary-stat-box">
                      <span>{result.summaryStatLabel}</span>
                      <strong className="mono-num">{result.summaryStatValue}</strong>
                    </div>
                    <div className="summary-stat-box">
                      <span>Raw Points</span>
                      <strong className="mono-num">{result.rawScore}</strong>
                    </div>
                  </div>
                </>
              )}

              <div className="summary-actions">
                {cupSession && nextCupMeta && onNextCupMatch && (
                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-block"
                    onClick={onNextCupMatch}
                  >
                    Next Cup Match: {nextCupMeta.title}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}

                {isDaily && nextDailyMeta && (
                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-block"
                    onClick={() => onNextDailyGame(nextDailyMeta.id)}
                  >
                    Next Daily Game: {nextDailyMeta.title}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}

                <div className="summary-actions-row">
                  {!cupSession && (
                    <button type="button" className="btn btn-secondary" onClick={handleStart}>
                      <RotateCcw size={16} aria-hidden="true" />
                      Play Again
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost" onClick={onClose}>
                    {cupFinished ? 'Finish Cup' : 'Back to Hub'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Custom in-app quit confirmation (never window.confirm) */}
        {confirmExit && (
          <div
            className="confirm-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="quit-dialog-title"
          >
            <div className="confirm-box">
              <h4 id="quit-dialog-title">
                {isParty ? 'Leave current party match?' : 'Leave current session?'}
              </h4>
              <p>
                {isParty
                  ? 'Current match progress will be reset.'
                  : "Your progress in this round will not be saved to today's score."}
              </p>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setConfirmExit(false)}
                >
                  Keep Playing
                </button>
                <button type="button" className="btn btn-danger" onClick={onClose}>
                  Quit Game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
