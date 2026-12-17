import type { AcousticProfile } from '../types/game';

/**
 * Procedural tabletop Web Audio synthesizer.
 * Strict fairness rule: every face-down flip-up uses the exact same neutral pitch
 * and timbre across all patterns on a stage so audio never leaks tile identity.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private hapticsEnabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic white noise for crisp impulse transients
    let s = 0x12345678;
    for (let i = 0; i < length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = (s / 4294967296) * 2 - 1;
    }
    return buffer;
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  /**
   * Neutral, identical flip-up click + material body resonance.
   */
  public playFlip(profile: AcousticProfile): void {
    this.vibrate(8);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;

    // 1. Crisp filtered impulse transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(profile.clickFreq, now);
    filter.Q.setValueAtTime(profile.clickQ, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.18 * profile.brightness, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.05);

    // 2. Subtle material body thump / tap
    const osc = ctx.createOscillator();
    osc.type = profile.material === 'wood' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(profile.bodyFreq * 1.12, now);
    osc.frequency.exponentialRampToValueAtTime(profile.bodyFreq, now + profile.bodyDecay);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.11, now + 0.004);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.bodyDecay);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + profile.bodyDecay + 0.015);
  }

  /**
   * Soft muted tap when re-tapping the already-open tile.
   */
  public playRetap(profile: AcousticProfile): void {
    this.vibrate(5);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(profile.tuckFreq * 1.2, now);
    osc.frequency.exponentialRampToValueAtTime(profile.tuckFreq * 0.9, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Quiet low tuck sound paired with mismatch flip-up as previous tile seats back down.
   */
  public playMismatch(profile: AcousticProfile): void {
    this.playFlip(profile);
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime + 0.032;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(profile.tuckFreq, now);
    osc.frequency.exponentialRampToValueAtTime(profile.tuckFreq * 0.68, now + 0.075);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /**
   * Warm pentatonic interval/chord ascending gently with streak length.
   */
  public playMatch(profile: AcousticProfile, streak: number): void {
    this.vibrate([12, 28, 16]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    // Warm major pentatonic semitone steps, clamped tastefully
    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16];
    const step = pentatonic[Math.min(Math.max(0, streak - 1), pentatonic.length - 1)];
    const rootFreq = profile.chordRoot * Math.pow(2, step / 12);
    const fifthFreq = rootFreq * Math.pow(2, 7 / 12);

    const now = ctx.currentTime;
    const notes = [
      { freq: rootFreq, delay: 0, amp: 0.095, dur: 0.34 },
      { freq: fifthFreq, delay: 0.055, amp: 0.075, dur: 0.4 },
    ];

    for (const note of notes) {
      const start = now + note.delay;
      const osc = ctx.createOscillator();
      osc.type = profile.material === 'brass' || profile.material === 'porcelain' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(note.amp, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.dur + 0.02);
    }
  }

  /**
   * Soft staggered shuffle ticks when entering a stage.
   */
  public playShuffleTick(profile: AcousticProfile, index: number): void {
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(profile.clickFreq * (0.94 + (index % 4) * 0.03), now);
    filter.Q.setValueAtTime(profile.clickQ * 1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.03);
  }

  /**
   * Restrained warm cadence on stage completion.
   */
  public playComplete(profile: AcousticProfile): void {
    this.vibrate([14, 30, 14, 30, 22]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const intervals = [0, 4, 7, 12];
    intervals.forEach((semi, i) => {
      const start = now + i * 0.085;
      const freq = profile.chordRoot * Math.pow(2, semi / 12);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.085, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.58);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.62);
    });
  }

  /**
   * Warm ceramic chime tone used by Echo (Sequence Memory) and Imprint (Spatial Matrix).
   */
  public playChime(freq: number, durationSec = 0.28, isError = false): void {
    this.vibrate(isError ? [20, 30, 20] : 8);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = isError ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isError ? 148 : freq, now);
    if (isError) {
      osc.frequency.exponentialRampToValueAtTime(104, now + durationSec);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isError ? 600 : 2100, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(isError ? 0.08 : 0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}
