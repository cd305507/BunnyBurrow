import { DecorFunSound } from './decorCatalog';

// ============================================================================
// Pure Web Audio procedural sounds for decorating & silly furniture gags
// Zero external audio files · Respects global soundEnabled & volume
// ============================================================================

class DecorAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.65;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    const amp = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(amp, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noiseBurst(duration: number, freqStart: number, freqEnd: number, gainPeak: number, delay = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqStart, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t0 + duration);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    const amp = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(amp, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  public playPlacePop(): void {
    this.tone(240, 520, 0.09, 'sine', 0.14);
    this.tone(420, 620, 0.07, 'triangle', 0.06, 0.03);
  }

  public playUndoTick(): void {
    this.tone(480, 300, 0.08, 'triangle', 0.1);
  }

  public playSellCoin(): void {
    this.tone(660, 880, 0.1, 'sine', 0.12, 0);
    this.tone(987, 1318, 0.18, 'triangle', 0.1, 0.06);
  }

  public playBuySparkle(): void {
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
    this.tone(659.25, 659.25, 0.14, 'triangle', 0.12, 0.06);
    this.tone(783.99, 1046.5, 0.24, 'sine', 0.14, 0.12);
  }

  public playUpgradeFanfare(): void {
    this.tone(392, 523.25, 0.14, 'triangle', 0.13, 0);
    this.tone(523.25, 659.25, 0.14, 'triangle', 0.13, 0.09);
    this.tone(659.25, 783.99, 0.16, 'triangle', 0.14, 0.18);
    this.tone(1046.5, 1080, 0.35, 'sine', 0.16, 0.28);
  }

  public playCrateWobble(): void {
    this.tone(160, 210, 0.09, 'square', 0.04, 0);
    this.tone(210, 150, 0.1, 'triangle', 0.09, 0.18);
    this.tone(180, 250, 0.09, 'triangle', 0.1, 0.36);
  }

  public playCrateOpen(): void {
    this.noiseBurst(0.18, 800, 2800, 0.14, 0);
    this.tone(330, 880, 0.22, 'sine', 0.16, 0.04);
    this.tone(523.25, 1046.5, 0.3, 'triangle', 0.12, 0.16);
    this.tone(1318.5, 1340, 0.36, 'sine', 0.1, 0.26);
  }

  public playFun(sound: DecorFunSound): void {
    switch (sound) {
      case 'squish_boing':
        // Pancake squish-wobble boing!
        this.tone(140, 390, 0.18, 'sine', 0.2, 0);
        this.tone(390, 180, 0.18, 'sine', 0.16, 0.14);
        this.tone(210, 310, 0.14, 'triangle', 0.12, 0.28);
        break;
      case 'duck_squeak':
        // Cheerful double rubber-duck captain squeak + bubble pop!
        this.tone(920, 1480, 0.09, 'triangle', 0.15, 0);
        this.tone(1480, 820, 0.08, 'triangle', 0.14, 0.08);
        this.tone(1020, 1620, 0.11, 'sine', 0.15, 0.2);
        this.noiseBurst(0.14, 600, 1800, 0.06, 0.3);
        break;
      case 'volcano_erupt':
        // Cozy rumble + marshmallow pop cascade!
        this.noiseBurst(0.32, 180, 620, 0.18, 0);
        this.tone(95, 58, 0.28, 'sawtooth', 0.07, 0);
        this.tone(420, 740, 0.08, 'sine', 0.12, 0.18);
        this.tone(540, 880, 0.08, 'sine', 0.11, 0.28);
        this.tone(620, 960, 0.09, 'sine', 0.1, 0.37);
        break;
      case 'rocket_whoosh':
        // Turbo sofa liftoff!
        this.noiseBurst(0.5, 420, 2200, 0.15, 0);
        this.tone(110, 440, 0.42, 'sawtooth', 0.06, 0);
        this.tone(260, 680, 0.3, 'triangle', 0.08, 0.12);
        break;
      case 'fancy_chime':
        this.tone(880, 880, 0.26, 'sine', 0.11, 0);
        this.tone(1174, 1174, 0.32, 'triangle', 0.09, 0.08);
        break;
      case 'burp_puff':
        this.tone(180, 85, 0.22, 'sawtooth', 0.09, 0);
        this.noiseBurst(0.18, 220, 460, 0.12, 0.04);
        this.tone(110, 72, 0.16, 'triangle', 0.1, 0.16);
        break;
      case 'shy_squeak':
        this.tone(760, 1280, 0.09, 'sine', 0.12, 0);
        this.tone(1140, 680, 0.12, 'triangle', 0.09, 0.09);
        break;
      case 'sneeze_pop':
        this.tone(360, 980, 0.14, 'sine', 0.12, 0);
        this.noiseBurst(0.2, 1100, 3200, 0.16, 0.18);
        this.tone(240, 120, 0.12, 'triangle', 0.11, 0.2);
        break;
      case 'boing_spin':
        this.tone(220, 680, 0.16, 'sine', 0.14, 0);
        this.tone(680, 320, 0.14, 'triangle', 0.12, 0.12);
        this.tone(340, 820, 0.14, 'sine', 0.12, 0.24);
        break;
      case 'ufo_beam':
        this.tone(240, 960, 0.28, 'sine', 0.11, 0);
        this.tone(480, 1120, 0.28, 'triangle', 0.07, 0.08);
        this.tone(860, 320, 0.25, 'sine', 0.09, 0.26);
        break;
      case 'chatter_clack':
        this.tone(640, 380, 0.045, 'square', 0.04, 0);
        this.tone(680, 410, 0.045, 'square', 0.04, 0.09);
        this.tone(620, 360, 0.045, 'square', 0.04, 0.18);
        this.tone(720, 430, 0.055, 'triangle', 0.07, 0.28);
        break;
      case 'toaster_ding':
        this.tone(1318, 1320, 0.28, 'sine', 0.13, 0);
        this.tone(2637, 2637, 0.22, 'triangle', 0.06, 0);
        this.tone(280, 620, 0.1, 'triangle', 0.08, 0.05);
        break;
      case 'splash_fountain':
        this.noiseBurst(0.28, 600, 2600, 0.13, 0);
        this.tone(420, 740, 0.12, 'sine', 0.1, 0.06);
        this.tone(560, 980, 0.14, 'sine', 0.09, 0.16);
        break;
      default:
        this.playPlacePop();
    }
  }
}

export const decorAudio = new DecorAudioEngine();
