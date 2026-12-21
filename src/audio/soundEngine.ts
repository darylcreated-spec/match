import type { AcousticProfile } from '../types/game';

/**
 * Procedural tabletop Web Audio synthesizer with warm studio acoustics.
 * Strict fairness rule: every face-down flip-up in Pairs uses the exact same neutral
 * pitch and timbre across all patterns on a stage so audio never leaks tile identity.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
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
      const ctx = new AudioCtx();
      this.ctx = ctx;
      this.noiseBuffer = this.buildNoiseBuffer(ctx);

      // Warm studio acoustics bus: clean dry path + subtle lowpass room echo tail
      const dry = ctx.createGain();
      dry.gain.value = 0.94;
      dry.connect(ctx.destination);
      this.dryBus = dry;

      const wetSend = ctx.createGain();
      wetSend.gain.value = 0.22;
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.135;
      const fb = ctx.createGain();
      fb.gain.value = 0.26;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;

      wetSend.connect(delay);
      delay.connect(lp);
      lp.connect(dry);
      lp.connect(fb);
      fb.connect(delay);
      this.wetBus = wetSend;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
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

  private out(): AudioNode | null {
    return this.dryBus ?? this.ctx?.destination ?? null;
  }

  /**
   * Warm marimba / ceramic bar tone with non-integer wooden overtone (3.02x)
   * and studio room send for organic acoustic bloom.
   */
  private triggerBarTone(
    freq: number,
    start: number,
    dur: number,
    amp: number,
    waveform: OscillatorType = 'sine',
    sendRoom = true,
  ): void {
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !dest) return;

    const osc = ctx.createOscillator();
    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, start);

    // Subtle non-integer woody/ceramic overtone decays rapidly
    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 3.02, start);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.0001, start);
    overGain.gain.exponentialRampToValueAtTime(amp * 0.24, start + 0.005);
    overGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.11, dur * 0.35));

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(4200, freq * 3.4), start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(amp, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(lp);
    lp.connect(dest);
    if (sendRoom && this.wetBus) {
      lp.connect(this.wetBus);
    }

    osc.start(start);
    overtone.start(start);
    osc.stop(start + dur + 0.02);
    overtone.stop(start + Math.min(0.13, dur * 0.4) + 0.02);
  }

  /**
   * Subtle ceramic micro-click for UI buttons, tabs, and modal transitions.
   */
  public playUiClick(): void {
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !this.noiseBuffer || !dest) return;

    const now = ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2100 * jitter, now);
    hp.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.06, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.022);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1420 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(760 * jitter, now + 0.024);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.032, now + 0.002);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(oGain);
    oGain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /**
   * Neutral, identical flip-up click + material body resonance.
   */
  public playFlip(profile: AcousticProfile): void {
    this.vibrate(8);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !this.noiseBuffer || !dest) return;

    const now = ctx.currentTime;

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
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.05);

    const osc = ctx.createOscillator();
    osc.type = profile.material === 'wood' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(profile.bodyFreq * 1.12, now);
    osc.frequency.exponentialRampToValueAtTime(profile.bodyFreq, now + profile.bodyDecay);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.11, now + 0.004);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.bodyDecay);

    osc.connect(oGain);
    oGain.connect(dest);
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
    const dest = this.out();
    if (!ctx || !dest) return;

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
    gain.connect(dest);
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
    const dest = this.out();
    if (!ctx || !dest) return;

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
    gain.connect(dest);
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

    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16];
    const step = pentatonic[Math.min(Math.max(0, streak - 1), pentatonic.length - 1)];
    const rootFreq = profile.chordRoot * Math.pow(2, step / 12);
    const fifthFreq = rootFreq * Math.pow(2, 7 / 12);
    const wf: OscillatorType =
      profile.material === 'brass' || profile.material === 'porcelain' ? 'sine' : 'triangle';

    const now = ctx.currentTime;
    this.triggerBarTone(rootFreq, now, 0.36, 0.1, wf, true);
    this.triggerBarTone(fifthFreq, now + 0.055, 0.42, 0.08, wf, true);
  }

  /**
   * Ceramic shatter + crystalline cascade chime for Glaze Cascade.
   */
  public playShatter(combo: number, recallSurge = false): void {
    this.vibrate(recallSurge ? [16, 24, 18] : [10, 20, 12]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !this.noiseBuffer || !dest) return;

    const now = ctx.currentTime;

    // 1. Crisp porcelain shard burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400 + Math.min(combo, 6) * 260, now);
    bp.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.14, now + 0.005);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.12);

    // 2. Ascending ceramic marimba chord
    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16];
    const step = pentatonic[Math.min(Math.max(0, combo - 1), pentatonic.length - 1)];
    const root = 392 * Math.pow(2, step / 12);
    this.triggerBarTone(root, now, 0.34, 0.105, 'sine', true);
    this.triggerBarTone(root * 1.25, now + 0.04, 0.36, 0.08, 'sine', true);
    if (recallSurge || combo >= 2) {
      this.triggerBarTone(root * 1.5, now + 0.085, 0.44, 0.09, 'sine', true);
    }
  }

  /**
   * Soft brushed stoneware footstep for Lantern Maze.
   */
  public playStep(stepNum: number): void {
    this.vibrate(4);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !this.noiseBuffer || !dest) return;

    const now = ctx.currentTime;
    const alt = stepNum % 2 === 0 ? 1.0 : 0.92;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980 * alt, now);
    bp.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.065, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.042);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210 * alt, now);
    osc.frequency.exponentialRampToValueAtTime(145 * alt, now + 0.045);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.exponentialRampToValueAtTime(0.045, now + 0.004);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(oGain);
    oGain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /**
   * Muted hollow stoneware bump when hitting a maze wall or locked gate.
   */
  public playWallBump(): void {
    this.vibrate([12, 16]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Shimmering antique-brass twin harmonic chime when collecting a Maze Key.
   */
  public playKeyPickup(): void {
    this.vibrate([10, 22, 14]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    this.triggerBarTone(659.25, now, 0.34, 0.1, 'sine', true);
    this.triggerBarTone(987.77, now + 0.065, 0.44, 0.095, 'sine', true);
    this.triggerBarTone(1318.51, now + 0.13, 0.48, 0.065, 'sine', true);
  }

  /**
   * Deep stone bolt slide + warm major fifth chord when the Exit Gate unlocks.
   */
  public playGateUnlock(): void {
    this.vibrate([16, 26, 20]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    this.triggerBarTone(293.66, now, 0.45, 0.1, 'triangle', true);
    this.triggerBarTone(440.0, now + 0.08, 0.48, 0.095, 'sine', true);
    this.triggerBarTone(587.33, now + 0.16, 0.56, 0.1, 'sine', true);
    this.triggerBarTone(880.0, now + 0.24, 0.62, 0.075, 'sine', true);
  }

  /**
   * Resonant brass portal warp shimmer.
   */
  public playPortalWarp(): void {
    this.vibrate([10, 18, 12]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    this.triggerBarTone(523.25, now, 0.25, 0.08, 'sine', true);
    this.triggerBarTone(392.0, now + 0.055, 0.28, 0.075, 'sine', true);
    this.triggerBarTone(783.99, now + 0.11, 0.4, 0.09, 'sine', true);
  }

  /**
   * Warm amber oil flask pickup chime.
   */
  public playOilRefill(): void {
    this.vibrate(10);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    this.triggerBarTone(440.0, now, 0.24, 0.085, 'sine', true);
    this.triggerBarTone(587.33, now + 0.06, 0.34, 0.09, 'sine', true);
  }

  /**
   * Soft staggered shuffle ticks when entering a stage.
   */
  public playShuffleTick(profile: AcousticProfile, index: number): void {
    if (!this.enabled) return;
    const ctx = this.ctx;
    const dest = this.out();
    if (!ctx || !this.noiseBuffer || !dest || ctx.state !== 'running') return;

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
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.03);
  }

  /**
   * Lush warm studio arpeggio cadence on stage completion.
   */
  public playComplete(profile: AcousticProfile): void {
    this.vibrate([14, 30, 14, 30, 22]);
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const intervals = [0, 4, 7, 11, 12];
    intervals.forEach((semi, i) => {
      const start = now + i * 0.078;
      const freq = profile.chordRoot * Math.pow(2, semi / 12);
      this.triggerBarTone(freq, start, 0.62, 0.088, 'sine', true);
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
    const dest = this.out();
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    if (!isError) {
      this.triggerBarTone(freq, now, Math.max(0.28, durationSec), 0.11, 'triangle', true);
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(104, now + durationSec);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}
