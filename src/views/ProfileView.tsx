import { useState } from 'react';
import {
  Activity,
  Award,
  Clock,
  Database,
  Download,
  Edit3,
  Flame,
  Moon,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrainRadarChart } from '../components/charts/BrainRadarChart';
import { DailyCategoryGraph } from '../components/charts/DailyCategoryGraph';
import { TotalBrainScoreGraph } from '../components/charts/TotalBrainScoreGraph';
import { CATEGORIES, CATEGORY_IDS, GAMES_BY_ID } from '../data/categories';
import { ALLOWED_AVATARS, sanitizeDisplayName } from '../lib/storage';
import type {
  BrainStoreData,
  BrainTier,
  CategoryId,
  DailyGraphPoint,
  GameSession,
  TotalTrendPoint,
} from '../types/brain';

interface ProfileViewProps {
  store: BrainStoreData;
  summary: {
    categoryScores: Record<CategoryId, number>;
    totalBrainScore: number;
    tier: BrainTier;
    currentStreak: number;
    longestStreak: number;
    activeDays: number;
    totalSessions: number;
    totalMinutes: number;
    avgAccuracy: number;
    strongestCategory: (typeof CATEGORIES)[CategoryId] | null;
    weakestCategory: (typeof CATEGORIES)[CategoryId] | null;
  };
  totalTrendPoints: TotalTrendPoint[];
  dailyGraphPoints: DailyGraphPoint[];
  rangeDays: 7 | 14 | 30;
  onRangeChange: (days: 7 | 14 | 30) => void;
  onUpdateProfile: (patch: Partial<BrainStoreData['profile']>) => void;
  onLoadSampleData: () => void;
  onResetAllData: () => void;
}

export function ProfileView({
  store,
  summary,
  totalTrendPoints,
  dailyGraphPoints,
  rangeDays,
  onRangeChange,
  onUpdateProfile,
  onLoadSampleData,
  onResetAllData,
}: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(store.profile.name);
  const [draftAvatar, setDraftAvatar] = useState(store.profile.avatar);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const tierProgress =
    summary.tier.nextScore !== null
      ? Math.min(
          100,
          Math.max(
            0,
            ((summary.totalBrainScore - summary.tier.minScore) /
              (summary.tier.nextScore - summary.tier.minScore)) *
              100,
          ),
        )
      : 100;

  const recentSessions: GameSession[] = [...store.sessions]
    .sort((a, b) => b.playedAt.localeCompare(a.playedAt))
    .slice(0, 8);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: sanitizeDisplayName(draftName),
      avatar: draftAvatar,
    });
    setEditing(false);
    setStatusNotice('Profile updated.');
    window.setTimeout(() => setStatusNotice(null), 2600);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `memo-it-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusNotice('Backup exported as JSON.');
    window.setTimeout(() => setStatusNotice(null), 2600);
  };

  return (
    <div className="view-stack">
      {statusNotice && (
        <div className="toast-banner" role="status">
          {statusNotice}
        </div>
      )}

      {/* Profile Hero & Total Brain Score */}
      <section className="profile-hero-card">
        <div className="profile-identity">
          <div className="profile-avatar" aria-hidden="true">
            {store.profile.avatar}
          </div>
          <div className="profile-identity-text">
            <div className="profile-name-row">
              <h1>{store.profile.name}</h1>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setDraftName(store.profile.name);
                  setDraftAvatar(store.profile.avatar);
                  setEditing((v) => !v);
                }}
                aria-label="Edit profile"
              >
                <Edit3 size={16} />
              </button>
            </div>
            <div className="tier-badge" style={{ borderColor: `${summary.tier.color}66` }}>
              <Award size={14} color={summary.tier.color} />
              <span style={{ color: summary.tier.color }}>{summary.tier.name}</span>
            </div>
            <p className="profile-tier-desc">{summary.tier.description}</p>
          </div>
        </div>

        <div className="profile-score-panel">
          <span className="profile-score-label">Total Brain Score</span>
          <div className="profile-score-big-row">
            <strong className="profile-score-big">{summary.totalBrainScore}</strong>
            <span className="profile-score-max">/ 1000</span>
          </div>
          <div className="tier-progress-track">
            <div
              className="tier-progress-fill"
              style={{
                width: `${tierProgress}%`,
                backgroundColor: summary.tier.color,
              }}
            />
          </div>
          <span className="tier-progress-caption">
            {summary.tier.nextScore !== null
              ? `${Math.max(0, summary.tier.nextScore - summary.totalBrainScore)} pts to next tier`
              : 'Maximum Brain Tier reached!'}
          </span>
        </div>
      </section>

      {/* Inline Profile Editor */}
      {editing && (
        <form className="edit-profile-card" onSubmit={handleSaveProfile}>
          <h3>Customize Profile</h3>
          <div className="form-field">
            <label htmlFor="profile-name-input">Display Name</label>
            <input
              id="profile-name-input"
              type="text"
              maxLength={28}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="form-field">
            <span>Avatar Emblem</span>
            <div className="avatar-picker">
              {ALLOWED_AVATARS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  className={`avatar-opt ${draftAvatar === icon ? 'avatar-opt-active' : ''}`}
                  onClick={() => setDraftAvatar(icon)}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Profile
            </button>
          </div>
        </form>
      )}

      {/* Key Metrics Strip */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <Flame size={20} color="#F59E0B" />
          <div>
            <span>Current Streak</span>
            <strong>{summary.currentStreak} days</strong>
          </div>
        </div>
        <div className="kpi-card">
          <Activity size={20} color="#6366F1" />
          <div>
            <span>Sessions Played</span>
            <strong>{summary.totalSessions}</strong>
          </div>
        </div>
        <div className="kpi-card">
          <Target size={20} color="#10B981" />
          <div>
            <span>Avg Accuracy</span>
            <strong>{summary.avgAccuracy}%</strong>
          </div>
        </div>
        <div className="kpi-card">
          <Clock size={20} color="#0EA5E9" />
          <div>
            <span>Training Time</span>
            <strong>{summary.totalMinutes} min</strong>
          </div>
        </div>
      </section>

      {/* Cognitive Radar + 6 Category Mastery Breakdown */}
      <section className="profile-radar-grid">
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Cognitive Skill Radar</h3>
              <p className="chart-subtitle">Balance across all 6 brain domains</p>
            </div>
          </div>
          <BrainRadarChart
            categoryScores={summary.categoryScores}
            totalBrainScore={summary.totalBrainScore}
          />
          {summary.strongestCategory && (
            <div className="radar-insights">
              <div className="insight-pill">
                <span>Strongest:</span>
                <strong style={{ color: summary.strongestCategory.colorLight }}>
                  {summary.strongestCategory.name}
                </strong>
              </div>
              {summary.weakestCategory &&
                summary.weakestCategory.id !== summary.strongestCategory.id && (
                  <div className="insight-pill">
                    <span>Focus Next:</span>
                    <strong style={{ color: summary.weakestCategory.colorLight }}>
                      {summary.weakestCategory.name}
                    </strong>
                  </div>
                )}
            </div>
          )}
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Category Brain Scores</h3>
              <p className="chart-subtitle">Weighted recent mastery per domain (0–1000)</p>
            </div>
          </div>
          <div className="mastery-list">
            {CATEGORY_IDS.map((catId) => {
              const cat = CATEGORIES[catId];
              const score = summary.categoryScores[catId];
              const plays = store.sessions.filter((s) => s.category === catId).length;
              return (
                <div key={catId} className="mastery-row">
                  <div className="mastery-row-head">
                    <span className="mastery-cat-label">
                      <span
                        className="mastery-icon"
                        style={{ backgroundColor: `${cat.color}22`, color: cat.colorLight }}
                      >
                        <CategoryIcon category={catId} size={15} />
                      </span>
                      <span>
                        <strong>{cat.name}</strong>
                        <small>{cat.skillLabel} · {plays} plays</small>
                      </span>
                    </span>
                    <strong className="mastery-score" style={{ color: cat.colorLight }}>
                      {score}
                    </strong>
                  </div>
                  <div className="mastery-bar-track">
                    <div
                      className="mastery-bar-fill"
                      style={{
                        width: `${Math.min(100, (score / 1000) * 100)}%`,
                        background: cat.gradient,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Total Brain Score Graph */}
      <TotalBrainScoreGraph
        points={totalTrendPoints}
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
      />

      {/* Daily Category Breakdown Graph also accessible in Profile */}
      <DailyCategoryGraph
        points={dailyGraphPoints}
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
      />

      {/* Recent Activity Log */}
      <section className="chart-card">
        <div className="chart-header">
          <div>
            <h3 className="chart-title">Recent Training Sessions</h3>
            <p className="chart-subtitle">Your latest completed games and scores</p>
          </div>
        </div>

        {recentSessions.length > 0 ? (
          <div className="history-list">
            {recentSessions.map((session) => {
              const game = GAMES_BY_ID[session.gameId];
              const cat = CATEGORIES[session.category];
              return (
                <div key={session.id} className="history-row">
                  <div className="history-left">
                    <span
                      className="mastery-icon"
                      style={{ backgroundColor: `${cat.color}22`, color: cat.colorLight }}
                    >
                      <CategoryIcon category={session.category} size={15} />
                    </span>
                    <div>
                      <strong>{game?.title ?? session.gameId}</strong>
                      <small>
                        {cat.name} · {session.dateKey} · {session.accuracy}% accuracy
                      </small>
                    </div>
                  </div>
                  <div className="history-right">
                    <strong style={{ color: cat.colorLight }}>
                      {session.normalizedScore}
                    </strong>
                    <span>pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="day-inspector-empty">
            No sessions yet — play a game or load sample history below to inspect analytics!
          </p>
        )}
      </section>

      {/* Preferences & Data Controls */}
      <section className="chart-card">
        <div className="chart-header">
          <div>
            <h3 className="chart-title">Preferences &amp; Data</h3>
            <p className="chart-subtitle">All data is stored privately on your device</p>
          </div>
        </div>

        <div className="settings-grid">
          <button
            type="button"
            className="setting-btn"
            onClick={() =>
              onUpdateProfile({ theme: store.profile.theme === 'dark' ? 'light' : 'dark' })
            }
          >
            {store.profile.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            <span>
              Theme: <strong>{store.profile.theme === 'dark' ? 'Dark' : 'Light'}</strong>
            </span>
          </button>

          <button
            type="button"
            className="setting-btn"
            onClick={() => onUpdateProfile({ soundEnabled: !store.profile.soundEnabled })}
          >
            {store.profile.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>
              Sound: <strong>{store.profile.soundEnabled ? 'On' : 'Muted'}</strong>
            </span>
          </button>

          <button
            type="button"
            className="setting-btn"
            onClick={() => {
              onLoadSampleData();
              setStatusNotice('Loaded 14-day sample training history.');
              window.setTimeout(() => setStatusNotice(null), 2600);
            }}
          >
            <Sparkles size={17} />
            <span>Load 14-Day Sample Graph</span>
          </button>

          <button type="button" className="setting-btn" onClick={handleExportJson}>
            <Download size={17} />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            className="setting-btn setting-btn-danger"
            onClick={() => setConfirmReset(true)}
          >
            <Trash2 size={17} />
            <span>Reset All Progress</span>
          </button>
        </div>

        <p className="privacy-footnote">
          <Database size={13} /> Offline-ready PWA · Scores stay locally in your browser.
        </p>
      </section>

      {/* Safe In-App Reset Confirmation */}
      {confirmReset && (
        <div className="confirm-overlay" role="alertdialog" aria-modal="true">
          <div className="confirm-box">
            <h4>Reset all Memo-It progress?</h4>
            <p>
              This permanently clears all saved sessions, streaks, and daily score graphs on this
              device.
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  setStatusNotice('All progress cleared.');
                  window.setTimeout(() => setStatusNotice(null), 2600);
                }}
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
