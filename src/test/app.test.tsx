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

  it('shows all 120 games in All Games tab and filters by Almanac, Spatial & Visual, and Party genres', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    expect(screen.getByText('Brain Games Library')).toBeInTheDocument();
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Reflex Duel')).toBeInTheDocument();
    expect(screen.getByText('Air Hockey')).toBeInTheDocument();

    // Filter to The Almanac Collection (all 13 Almanac puzzles)
    const almanacTab = screen.getByRole('tab', { name: /Almanac/i });
    fireEvent.click(almanacTab);
    expect(screen.getByText('The Almanac Collection')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(13);
    expect(screen.getByText('Kings')).toBeInTheDocument();
    expect(screen.getByText('Mambo')).toBeInTheDocument();
    expect(screen.getByText('Tower')).toBeInTheDocument();
    expect(screen.getByText('Shikaku')).toBeInTheDocument();
    expect(screen.getByText('LITS')).toBeInTheDocument();
    expect(screen.getByText('Mosaic')).toBeInTheDocument();
    expect(screen.getByText('Pipes')).toBeInTheDocument();
    expect(screen.getByText('Kami')).toBeInTheDocument();
    expect(screen.getByText('Plates')).toBeInTheDocument();
    expect(screen.getByText('Bridges')).toBeInTheDocument();
    expect(screen.getByText('Atoms')).toBeInTheDocument();
    expect(screen.getByText('Snap')).toBeInTheDocument();

    // Filter to Spatial & Visual (17 games)
    const spatialTab = screen.getByRole('tab', { name: /Spatial & Visual/i });
    fireEvent.click(spatialTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(17);
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Shikaku')).toBeInTheDocument();
    expect(screen.getByText('Hue Bridge')).toBeInTheDocument();
    expect(screen.queryByText('Word Scramble')).not.toBeInTheDocument();

    // Filter to Party (20 local multiplayer unscored games + 2-Player Cup launcher)
    const partyTab = screen.getByRole('tab', { name: /Party/i });
    fireEvent.click(partyTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(20);
    expect(screen.getByText('Not in Brain Score')).toBeInTheDocument();
    expect(screen.getByText('2-Player Cup Tournament')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Air Hockey' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ping Pong' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spinner War' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sumo Clash' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Penalty Kicks' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Snakes Arena' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ultimate Tic-Tac-Toe' })).toBeInTheDocument();
  });

  it('launches a 2-Player Cup tournament in 1P vs AI mode without affecting Brain Score', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    fireEvent.click(screen.getByRole('tab', { name: /Party/i }));
    fireEvent.click(screen.getByRole('button', { name: /1P vs AI/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start 3-Game Cup/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/2-Player Cup · Match 1\/3/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/P1 0 – 0 AI/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /^Start /i }));
    expect(dialog.querySelector('.game-stage')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: /Close game/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Quit Game/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Total Brain Score: 0/i })).toBeInTheDocument();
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

  it('renders every single one of the 120 visual vector games without runtime errors', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    expect(playButtons).toHaveLength(120);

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
  }, 45000);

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
