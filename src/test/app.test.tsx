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

  it('shows all 42 games in All Games tab and filters by category', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    expect(screen.getByText('Brain Games Library')).toBeInTheDocument();
    expect(screen.getByText('Pattern Matrix')).toBeInTheDocument();
    expect(screen.getByText('Digit Span')).toBeInTheDocument();
    expect(screen.getByText('Speed Arithmetic')).toBeInTheDocument();
    expect(screen.getByText('Operator Forge')).toBeInTheDocument();
    expect(screen.getByText('Stroop Clash')).toBeInTheDocument();
    expect(screen.getByText('Flanker Flow')).toBeInTheDocument();
    expect(screen.getByText('Pattern Sequence')).toBeInTheDocument();
    expect(screen.getByText('Matrix Logic')).toBeInTheDocument();
    expect(screen.getByText('Flash Reflex')).toBeInTheDocument();
    expect(screen.getByText('Cipher Key')).toBeInTheDocument();
    expect(screen.getByText('Word Scramble')).toBeInTheDocument();
    expect(screen.getByText('Analogy Bridge')).toBeInTheDocument();

    // Filter to Math only (7 games)
    const mathTab = screen.getByRole('tab', { name: /Math/i });
    fireEvent.click(mathTab);
    expect(screen.getByText('Speed Arithmetic')).toBeInTheDocument();
    expect(screen.getByText('Number Balance')).toBeInTheDocument();
    expect(screen.getByText('Operator Forge')).toBeInTheDocument();
    expect(screen.getByText('Fraction Forge')).toBeInTheDocument();
    expect(screen.getByText('Sum Grid')).toBeInTheDocument();
    expect(screen.getByText('Percent Pulse')).toBeInTheDocument();
    expect(screen.getByText('Estimate Rush')).toBeInTheDocument();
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

  it('opens a game modal and starts playable session cleanly with vector visuals', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    fireEvent.click(playButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    // Intro artwork SVG is rendered
    expect(dialog.querySelector('svg.game-art-svg')).toBeTruthy();

    const startBtn = within(dialog).getByRole('button', { name: /^Start /i });
    fireEvent.click(startBtn);

    expect(within(dialog).getByText(/Memorize \d+ glowing tiles/i)).toBeInTheDocument();
  });

  it('launches visual vector games (Number Balance SVG scale & Pattern Sequence SVG bridge)', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    // Filter to Math -> launch Number Balance (index 1)
    fireEvent.click(screen.getByRole('tab', { name: /Math/i }));
    const mathPlayBtns = screen.getAllByRole('button', { name: /Play Now/i });
    fireEvent.click(mathPlayBtns[1]);

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Start Number Balance/i }));
    expect(within(dialog).getByRole('img', { name: /Balance scale comparing left/i })).toBeInTheDocument();

    // Quit cleanly via custom dialog
    fireEvent.click(within(dialog).getByRole('button', { name: /Close game/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Quit Game/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Filter to Logic -> launch Pattern Sequence (index 0)
    fireEvent.click(screen.getByRole('tab', { name: /Logic/i }));
    const logicPlayBtns = screen.getAllByRole('button', { name: /Play Now/i });
    fireEvent.click(logicPlayBtns[0]);
    const logicDialog = screen.getByRole('dialog');
    fireEvent.click(within(logicDialog).getByRole('button', { name: /Start Pattern Sequence/i }));
    expect(within(logicDialog).getByRole('img', { name: /Number sequence:/i })).toBeInTheDocument();
  });

  it('renders every single one of the 42 visual vector games without runtime errors', () => {
    render(<App />);
    const gamesTab = screen.getAllByRole('button', { name: /All Games|Games/i })[0];
    fireEvent.click(gamesTab);

    const playButtons = screen.getAllByRole('button', { name: /Play Now/i });
    expect(playButtons).toHaveLength(42);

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
  });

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
