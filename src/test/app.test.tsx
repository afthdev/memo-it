import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('Memo-It PWA App UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Daily Brain Training hub with 7-category circuit and daily graph', () => {
    render(<App />);
    expect(screen.getByText(/Daily Brain Training/i)).toBeInTheDocument();
    expect(screen.getByText(/Today's 7-Category Circuit/i)).toBeInTheDocument();
    expect(screen.getByText(/Daily Score by Category/i)).toBeInTheDocument();
  });

  it('shows all 100 games in All Games tab and filters by Spatial & Visual and Party genres', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    expect(screen.getByText('Brain Games Library')).toBeInTheDocument();
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Reflex Duel')).toBeInTheDocument();

    // Filter to Spatial & Visual (13 games)
    const spatialTab = screen.getByRole('tab', { name: /Spatial & Visual/i });
    fireEvent.click(spatialTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(13);
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Block Counter')).toBeInTheDocument();
    expect(screen.getByText('Hue Bridge')).toBeInTheDocument();
    expect(screen.queryByText('Word Scramble')).not.toBeInTheDocument();

    // Filter to Party (13 local multiplayer unscored games)
    const partyTab = screen.getByRole('tab', { name: /Party/i });
    fireEvent.click(partyTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(13);
    expect(screen.getByText('Not in Brain Score')).toBeInTheDocument();
    expect(screen.getByText('Reflex Duel')).toBeInTheDocument();
    expect(screen.getByText('Spy Signal')).toBeInTheDocument();
    expect(screen.getByText('Four in a Row')).toBeInTheDocument();
    expect(screen.getByText('Dice Greed')).toBeInTheDocument();
  });

  it('renders Profile Summary with Total Brain Score, 7-domain Radar, Trend Graph, and Sample Data loader', () => {
    render(<App />);
    const profileTab = screen.getAllByRole('button', { name: /Profile/i })[0];
    fireEvent.click(profileTab);

    expect(screen.getByText('Total Brain Score')).toBeInTheDocument();
    expect(screen.getByText('Cognitive Skill Radar')).toBeInTheDocument();
    expect(screen.getByText(/Balance across all 7 brain domains/i)).toBeInTheDocument();
    expect(screen.getByText('Total Brain Score Trend')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Load 14-Day Sample Graph/i }));
    expect(screen.getByText(/Loaded 14-day sample training history/i)).toBeInTheDocument();
  });

  it('opens a Party local multiplayer game with Just for Fun unscored banner and does not affect Brain Score', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    fireEvent.click(screen.getByRole('tab', { name: /Party/i }));
    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    fireEvent.click(playButtons[0]); // Reflex Duel

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Just for Fun/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Not Counted/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /^Start /i }));
    expect(within(dialog).getByText(/PLAYER 1 · KEY \[A\]/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/PLAYER 2 · KEY \[L\]/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /Close game/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Quit Game/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Brain Score stays 0
    expect(screen.getByRole('button', { name: /Total Brain Score: 0/i })).toBeInTheDocument();
  });

  it('renders every single one of the 100 visual vector games without runtime errors', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    expect(playButtons).toHaveLength(100);

    for (let i = 0; i < playButtons.length; i += 1) {
      const currentButtons = screen.getAllByRole('button', { name: /Play Now/i });
      fireEvent.click(currentButtons[i]);
      const dialog = screen.getByRole('dialog');
      expect(dialog.querySelector('svg.game-art-svg')).toBeTruthy();

      fireEvent.click(within(dialog).getByRole('button', { name: /^Start /i }));
      expect(dialog.querySelector('.game-stage')).toBeTruthy();

      fireEvent.click(within(dialog).getByRole('button', { name: /Close game/i }));
      fireEvent.click(within(dialog).getByRole('button', { name: /Quit Game/i }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  }, 30000);

  it('supports keyboard accessibility: skip link, Escape modal dismissal, theme toggle, and filter reset', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    // Toggle to dark theme
    fireEvent.click(screen.getByRole('button', { name: /Switch to dark theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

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
