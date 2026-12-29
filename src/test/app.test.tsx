import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('Memo-It PWA App UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Daily Brain Training hub with 6-category circuit and daily graph', () => {
    render(<App />);
    expect(screen.getByText(/Daily Brain Training/i)).toBeInTheDocument();
    expect(screen.getByText(/Today's 6-Category Circuit/i)).toBeInTheDocument();
    expect(screen.getByText(/Daily Score by Category/i)).toBeInTheDocument();
  });

  it('shows all 12 games in All Games tab and filters by category', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    expect(screen.getByText('Brain Games Library')).toBeInTheDocument();
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
    expect(screen.getByText('Speed Arithmetic')).toBeInTheDocument();
    expect(screen.getByText('Stroop Clash')).toBeInTheDocument();
    expect(screen.getByText('Pattern Sequence')).toBeInTheDocument();
    expect(screen.getByText('Flash Reflex')).toBeInTheDocument();
    expect(screen.getByText('Word Scramble')).toBeInTheDocument();

    // Filter to Math only (2 games)
    const mathTab = screen.getByRole('tab', { name: /Math/i });
    fireEvent.click(mathTab);
    expect(screen.getByText('Speed Arithmetic')).toBeInTheDocument();
    expect(screen.getByText('Number Balance')).toBeInTheDocument();
    expect(screen.queryByText('Word Scramble')).not.toBeInTheDocument();
  });

  it('renders Profile Summary with Total Brain Score, Radar, Trend Graph, and Sample Data loader', () => {
    render(<App />);
    const profileTab = screen.getAllByRole('button', { name: /Profile/i })[0];
    fireEvent.click(profileTab);

    expect(screen.getByText('Total Brain Score')).toBeInTheDocument();
    expect(screen.getByText('Cognitive Skill Radar')).toBeInTheDocument();
    expect(screen.getByText('Total Brain Score Trend')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Load 14-Day Sample Graph/i }));
    expect(screen.getByText(/Loaded 14-day sample training history/i)).toBeInTheDocument();
  });

  it('opens a game modal and starts playable session cleanly', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    fireEvent.click(playButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    const startBtn = within(dialog).getByRole('button', { name: /^Start /i });
    fireEvent.click(startBtn);

    expect(within(dialog).getByText(/Memorize \d+ glowing tiles/i)).toBeInTheDocument();
  });

  it('supports keyboard accessibility: skip link, Escape modal dismissal, and filter reset', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();

    // Open game modal and dismiss with Escape key from intro stage
    const startDaily = screen.getByRole('button', { name: /Start Daily Training/i });
    fireEvent.click(startDaily);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Switch to Games tab, search non-existent query, and recover with Reset Filters
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);
    const searchInput = screen.getByRole('searchbox', { name: /Search brain training games/i });
    fireEvent.change(searchInput, { target: { value: 'zzzzz' } });
    expect(screen.getByRole('button', { name: /Reset Filters/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
  });
});
