import { useCallback, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Heart,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CATEGORIES, GAMES_BY_ID } from '../data/categories';
import { GameRunner } from '../games/GameRunner';
import type { GameHudState } from '../games/types';
import { sound } from '../lib/sound';
import type { Difficulty, GameId, GameResultPayload } from '../types/brain';
import { CategoryIcon } from './CategoryIcon';

interface GameModalProps {
  gameId: GameId;
  isDaily: boolean;
  personalBest: number;
  categoryScoreBefore: number;
  soundEnabled: boolean;
  nextDailyGameId: GameId | null;
  onToggleSound: () => void;
  onFinishSession: (
    gameId: GameId,
    difficulty: Difficulty,
    isDaily: boolean,
    result: GameResultPayload,
  ) => void;
  onNextDailyGame: (nextId: GameId) => void;
  onClose: () => void;
}

type ModalStage = 'intro' | 'playing' | 'summary';

export function GameModal({
  gameId,
  isDaily,
  personalBest,
  categoryScoreBefore,
  soundEnabled,
  nextDailyGameId,
  onToggleSound,
  onFinishSession,
  onNextDailyGame,
  onClose,
}: GameModalProps) {
  const game = GAMES_BY_ID[gameId];
  const category = CATEGORIES[game.category];

  const [stage, setStage] = useState<ModalStage>('intro');
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');
  const [runKey, setRunKey] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);
  const [result, setResult] = useState<GameResultPayload | null>(null);
  const [hud, setHud] = useState<GameHudState>({
    score: 0,
    streak: 0,
    progressLabel: 'Ready',
    progressPercent: 0,
  });

  const handleHudChange = useCallback((nextHud: GameHudState) => {
    setHud(nextHud);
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

  const handleExitAttempt = () => {
    if (stage === 'playing') {
      setConfirmExit(true);
    } else {
      onClose();
    }
  };

  const isNewBest = result !== null && result.normalizedScore > personalBest;
  const nextDailyMeta = nextDailyGameId ? GAMES_BY_ID[nextDailyGameId] : null;

  return (
    <div className="game-modal-backdrop" role="dialog" aria-modal="true" aria-label={game.title}>
      <div className="game-modal-shell">
        {/* Top Bar */}
        <header className="game-modal-header">
          <div className="game-modal-title-group">
            <span
              className="cat-badge"
              style={{
                backgroundColor: `${category.color}22`,
                color: category.colorLight,
                borderColor: `${category.color}55`,
              }}
            >
              <CategoryIcon category={game.category} size={14} />
              {category.name}
            </span>
            <h2>{game.title}</h2>
            {isDaily && <span className="daily-tag">Daily</span>}
          </div>

          <div className="game-modal-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={handleExitAttempt}
              aria-label="Close game"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* Live HUD during play */}
        {stage === 'playing' && (
          <div className="game-hud">
            <div className="hud-stats">
              <div className="hud-item">
                <span className="hud-label">Score</span>
                <strong className="hud-value">{hud.score}</strong>
              </div>
              <div className="hud-item">
                <span className="hud-label">Streak</span>
                <strong className="hud-value hud-streak">
                  <Flame size={15} />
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
                      />
                    ))}
                  </span>
                </div>
              )}
              <div className="hud-item hud-item-right">
                <span className="hud-label">Progress</span>
                <strong className="hud-value">{hud.progressLabel}</strong>
              </div>
            </div>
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
                className="game-intro-emblem"
                style={{ background: category.gradient }}
              >
                <CategoryIcon category={game.category} size={36} color="#FFFFFF" />
              </div>
              <p className="game-intro-tagline">{game.tagline}</p>

              <div className="intro-meta-strip">
                <div className="intro-meta-pill">
                  <span>Personal Best</span>
                  <strong>{personalBest > 0 ? `${personalBest} pts` : '—'}</strong>
                </div>
                <div className="intro-meta-pill">
                  <span>Duration</span>
                  <strong>~{game.estimatedSec}s</strong>
                </div>
                <div className="intro-meta-pill">
                  <span>{category.name} Rating</span>
                  <strong>{categoryScoreBefore}</strong>
                </div>
              </div>

              <ul className="intro-rules">
                {game.instructions.map((line, i) => (
                  <li key={i}>
                    <CheckCircle2 size={16} color={category.colorLight} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="difficulty-picker">
                <span className="difficulty-label">Intensity</span>
                <div className="segmented-control">
                  {(['casual', 'standard', 'intense'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`seg-btn ${difficulty === level ? 'seg-btn-active' : ''}`}
                      onClick={() => setDifficulty(level)}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <p className="intro-hint">{game.scoringHint}</p>

              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                style={{ background: category.gradient }}
                onClick={handleStart}
              >
                <Play size={18} />
                Start {game.title}
              </button>
            </div>
          )}

          {stage === 'playing' && (
            <GameRunner
              key={`${gameId}-${runKey}`}
              gameId={gameId}
              difficulty={difficulty}
              onComplete={handleComplete}
              onHudChange={handleHudChange}
            />
          )}

          {stage === 'summary' && result && (
            <div className="game-summary">
              <div className="summary-trophy-wrap" style={{ background: `${category.color}22` }}>
                {isNewBest ? (
                  <Trophy size={38} color="#FBBF24" />
                ) : (
                  <Award size={38} color={category.colorLight} />
                )}
              </div>

              {isNewBest && <span className="new-best-badge">New Personal Best!</span>}
              <h3 className="summary-heading">Session Complete</h3>

              <div className="summary-score-hero">
                <span className="summary-score-label">{category.name} Brain Score</span>
                <strong className="summary-score-num" style={{ color: category.colorLight }}>
                  {result.normalizedScore}
                </strong>
                <span className="summary-score-scale">out of 1000</span>
              </div>

              <div className="summary-stats-grid">
                <div className="summary-stat-box">
                  <span>Accuracy</span>
                  <strong>{result.accuracy}%</strong>
                </div>
                <div className="summary-stat-box">
                  <span>Best Streak</span>
                  <strong>{result.bestStreak}</strong>
                </div>
                <div className="summary-stat-box">
                  <span>{result.summaryStatLabel}</span>
                  <strong>{result.summaryStatValue}</strong>
                </div>
                <div className="summary-stat-box">
                  <span>Raw Points</span>
                  <strong>{result.rawScore}</strong>
                </div>
              </div>

              <div className="summary-actions">
                {isDaily && nextDailyMeta && (
                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-block"
                    onClick={() => onNextDailyGame(nextDailyMeta.id)}
                  >
                    Next Daily Game: {nextDailyMeta.title}
                    <ArrowRight size={18} />
                  </button>
                )}

                <div className="summary-actions-row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleStart}
                  >
                    <RotateCcw size={16} />
                    Play Again
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={onClose}>
                    Back to Hub
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Custom in-app quit confirmation (never window.confirm) */}
        {confirmExit && (
          <div className="confirm-overlay" role="alertdialog" aria-modal="true">
            <div className="confirm-box">
              <h4>Leave current session?</h4>
              <p>Your progress in this round will not be saved to today&apos;s score.</p>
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
