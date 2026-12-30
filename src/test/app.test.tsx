import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('shows all 122 games distributed across only the 8 existing genres (no Almanac genre tab)', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    expect(screen.getByText('Brain Games Library')).toBeInTheDocument();
    const categoryFilters = screen.getByRole('group', { name: /Filter by game category/i });
    expect(within(categoryFilters).queryByRole('button', { name: /Almanac/i })).not.toBeInTheDocument();
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Reflex Duel')).toBeInTheDocument();
    expect(screen.getByText('Air Hockey')).toBeInTheDocument();

    // Filter to Math (15 games — includes Mosaic, Bridges, Atoms)
    fireEvent.click(within(categoryFilters).getByRole('button', { name: /Math/i }));
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(15);
    expect(screen.getByText('Mosaic')).toBeInTheDocument();
    expect(screen.getByText('Bridges')).toBeInTheDocument();
    expect(screen.getByText('Atoms')).toBeInTheDocument();

    // Filter to Focus (14 games — includes Snap, Sets)
    fireEvent.click(within(categoryFilters).getByRole('button', { name: /Focus/i }));
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(14);
    expect(screen.getByText('Snap')).toBeInTheDocument();
    expect(screen.getByText('Sets')).toBeInTheDocument();

    // Filter to Logic (17 games — includes Kings, Mambo, Tower, LITS)
    fireEvent.click(within(categoryFilters).getByRole('button', { name: /Logic/i }));
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(17);
    expect(screen.getByText('Kings')).toBeInTheDocument();
    expect(screen.getByText('Mambo')).toBeInTheDocument();
    expect(screen.getByText('Tower')).toBeInTheDocument();
    expect(screen.getByText('LITS')).toBeInTheDocument();

    // Filter to Spatial & Visual (17 games — includes Shikaku, Pipes, Kami, Plates)
    const spatialTab = within(categoryFilters).getByRole('button', { name: /Spatial & Visual/i });
    fireEvent.click(spatialTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(17);
    expect(screen.getByText('Cube Net Fold')).toBeInTheDocument();
    expect(screen.getByText('Shikaku')).toBeInTheDocument();
    expect(screen.getByText('Pipes')).toBeInTheDocument();
    expect(screen.getByText('Kami')).toBeInTheDocument();
    expect(screen.getByText('Plates')).toBeInTheDocument();
    expect(screen.queryByText('Word Scramble')).not.toBeInTheDocument();

    // Filter to Party (22 local multiplayer unscored games + 2-Player Cup launcher)
    const partyTab = within(categoryFilters).getByRole('button', { name: /Party/i });
    fireEvent.click(partyTab);
    expect(screen.getAllByRole('button', { name: /Play Now/i })).toHaveLength(22);
    expect(screen.getByText('Not in Brain Score')).toBeInTheDocument();
    expect(screen.getByText('2-Player Cup Tournament')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Air Hockey' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ping Pong' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spinner War' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sumo Clash' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Penalty Kicks' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Snakes Arena' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ultimate Tic-Tac-Toe' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Guess the Person' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Guess the Animal' })).toBeInTheDocument();
  });

  it('plays Guess the Person trait elimination with 2P privacy shield and Guess the Animal in 1P vs AI mode', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);
    fireEvent.click(
      within(screen.getByRole('group', { name: /Filter by game category/i })).getByRole('button', {
        name: /Party/i,
      }),
    );

    // Launch Guess the Person (2P Pass-and-Play default)
    const personCard = screen.getByRole('heading', { name: 'Guess the Person' }).closest('article')!;
    fireEvent.click(within(personCard).getByRole('button', { name: /Play Now/i }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /^Start /i }));

    // Ask "Glasses?" — halves the 16-card board to 8 left and triggers P2 privacy curtain
    fireEvent.click(within(dialog).getByRole('button', { name: /Glasses\?/i }));
    expect(within(dialog).getByText(/Pass device to Player 2/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/P1 8 left · P2 16 left/i)).toBeInTheDocument();

    // Close Guess the Person
    fireEvent.click(within(dialog).getByRole('button', { name: /Close game/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Quit Game/i }));

    // Launch Guess the Animal in 1P vs AI mode
    const animalCard = screen.getByRole('heading', { name: 'Guess the Animal' }).closest('article')!;
    fireEvent.click(within(animalCard).getByRole('button', { name: /Play Now/i }));
    const animalDialog = screen.getByRole('dialog');
    fireEvent.click(within(animalDialog).getByRole('button', { name: /1P vs AI/i }));
    fireEvent.click(within(animalDialog).getByRole('button', { name: /^Start /i }));
    expect(within(animalDialog).getByText(/P1 16 left · AI 16 left/i)).toBeInTheDocument();
    expect(within(animalDialog).getByRole('button', { name: /Has Wings\?/i })).toBeInTheDocument();

    fireEvent.click(within(animalDialog).getByRole('button', { name: /Close game/i }));
    fireEvent.click(within(animalDialog).getByRole('button', { name: /Quit Game/i }));
  });

  it('launches a 2-Player Cup tournament in 1P vs AI mode without affecting Brain Score', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    fireEvent.click(
      within(screen.getByRole('group', { name: /Filter by game category/i })).getByRole('button', {
        name: /Party/i,
      }),
    );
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

    fireEvent.click(
      within(screen.getByRole('group', { name: /Filter by game category/i })).getByRole('button', {
        name: /Party/i,
      }),
    );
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

  it('renders every single one of the 122 visual vector games without runtime errors', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    expect(playButtons).toHaveLength(122);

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

  it('shows dismissible LangLen-style install banner outside header and renders watermark', () => {
    render(<App />);
    expect(screen.getByText('Crafted by afthdev.ai')).toBeInTheDocument();

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: promptMock,
      userChoice: Promise.resolve({ outcome: 'dismissed' as const }),
    });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const header = document.querySelector('header.top-nav') as HTMLElement;
    expect(within(header).queryByRole('button', { name: /^Install$/i })).not.toBeInTheDocument();

    const banner = screen.getByRole('region', { name: /Install Memo-It app/i });
    expect(within(banner).getByRole('button', { name: /^Install$/i })).toBeInTheDocument();

    fireEvent.click(within(banner).getByRole('button', { name: /Dismiss install banner/i }));
    expect(screen.queryByRole('region', { name: /Install Memo-It app/i })).not.toBeInTheDocument();
  });
});
