class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public tone(
    frequency: number,
    durationMs = 110,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delayMs = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  public correct(streak = 1): void {
    const base = 523.25 * Math.pow(1.045, Math.min(streak, 10));
    this.tone(base, 95, 'triangle', 0.09, 0);
    this.tone(base * 1.25, 120, 'sine', 0.07, 55);
  }

  public wrong(): void {
    this.tone(196, 130, 'sawtooth', 0.055, 0);
    this.tone(155, 160, 'sawtooth', 0.045, 70);
  }

  public tap(): void {
    this.tone(420, 45, 'sine', 0.04, 0);
  }

  public pad(index: number): void {
    const notes = [329.63, 440, 554.37, 659.25];
    this.tone(notes[index % notes.length], 220, 'triangle', 0.1, 0);
  }

  public complete(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      this.tone(freq, 220, 'triangle', 0.08, idx * 75);
    });
  }
}

export const sound = new SoundEngine();
