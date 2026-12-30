import { GameSettings } from './types';

class BunnyAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceTimer: number | null = null;
  private settings: GameSettings = {
    soundEnabled: true,
    ambienceEnabled: true,
    volume: 0.7,
    mouseSensitivity: 1.0,
    invertY: false,
    controlScheme: 'auto',
  };

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.settings.soundEnabled ? this.settings.volume : 0,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.soundEnabled ? this.settings.volume : 0;
      this.masterGain.connect(this.ctx.destination);
      this.startAmbienceLoop();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBuffer: AudioBuffer | null = null;

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.noiseBuffer;
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playHop(isJump = false): void {
    this.unlock();
    if (isJump) {
      this.playTone(210, 440, 0.14, 'sine', 0.14);
      this.playTone(320, 520, 0.09, 'triangle', 0.07, 0.03);
    } else {
      this.playTone(130, 82, 0.07, 'sine', 0.08);
    }
  }

  public playFootstep(surface: 'grass' | 'wood' | 'water' | 'leaves'): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const jitter = 0.92 + Math.random() * 0.16;
    if (surface === 'wood') {
      // Hollow wooden bridge / porch / cabin floor thump
      this.playTone(175 * jitter, 98 * jitter, 0.075, 'triangle', 0.11);
      this.playTone(310 * jitter, 180 * jitter, 0.045, 'sine', 0.055, 0.005);
    } else if (surface === 'water') {
      // Bright watery splash step
      this.playFilteredNoise(0.11, 'bandpass', 1650 * jitter, 680 * jitter, 0.09);
      this.playTone(360 * jitter, 195 * jitter, 0.08, 'sine', 0.065);
    } else {
      // Soft meadow grass pat (used consistently across regular & tall grass)
      this.playTone(118 * jitter, 76 * jitter, 0.06, 'sine', 0.065);
      this.playFilteredNoise(0.05, 'lowpass', 950 * jitter, 420 * jitter, 0.032);
    }
  }

  public playLand(surface: 'grass' | 'wood' | 'water' | 'leaves' = 'grass', heavy = false): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const mult = heavy ? 1.5 : 1.0;
    if (surface === 'wood') {
      this.playTone(150, 74, heavy ? 0.13 : 0.08, 'triangle', 0.12 * mult);
      if (heavy) this.playFilteredNoise(0.12, 'lowpass', 600, 220, 0.07);
    } else if (surface === 'water') {
      this.playFilteredNoise(heavy ? 0.22 : 0.14, 'bandpass', 1750, 520, 0.12 * mult);
      this.playTone(310, 130, 0.12, 'sine', 0.09 * mult);
    } else {
      this.playTone(heavy ? 102 : 115, 52, heavy ? 0.14 : 0.09, 'sine', 0.095 * mult);
      if (heavy) this.playFilteredNoise(0.14, 'lowpass', 720, 260, 0.08);
    }
  }

  public playCostumePop(): void {
    this.unlock();
    // Crisp bubble pop + sparkling chime cascade
    this.playTone(280, 760, 0.07, 'sine', 0.17, 0);
    this.playFilteredNoise(0.055, 'bandpass', 2400, 3600, 0.08, 0.02);
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.24, idx % 2 === 0 ? 'triangle' : 'sine', 0.13, 0.05 + idx * 0.055);
    });
  }

  public playCrateSmash(): void {
    this.unlock();
    this.playFilteredNoise(0.13, 'bandpass', 1100, 320, 0.16, 0);
    this.playTone(190, 72, 0.11, 'triangle', 0.15, 0);
    this.playTone(540, 780, 0.1, 'sine', 0.1, 0.06);
    this.playTone(680, 960, 0.1, 'sine', 0.09, 0.11);
  }

  public playBushRustle(): void {
    // Soft gentle grass pat matching regular footsteps (no harsh static)
    this.playFootstep('grass');
  }

  public playMushroomBounce(): void {
    this.unlock();
    this.playTone(180, 620, 0.22, 'sine', 0.18, 0);
    this.playTone(290, 840, 0.2, 'triangle', 0.11, 0.04);
  }

  public playSplash(): void {
    this.unlock();
    this.playTone(320, 140, 0.12, 'sine', 0.1, 0);
    this.playFilteredNoise(0.16, 'bandpass', 1800, 620, 0.1, 0.01);
  }

  public playBell(): void {
    this.unlock();
    this.playTone(880, 875, 0.55, 'sine', 0.14, 0);
    this.playTone(1318.5, 1312, 0.45, 'triangle', 0.08, 0.02);
  }

  public playOrderDelivered(): void {
    this.unlock();
    // Crisp wax-stamp thump + playful goods-into-basket pops + golden harvest chime
    this.playTone(170, 82, 0.09, 'triangle', 0.16, 0);
    this.playTone(523.25, 659.25, 0.1, 'sine', 0.12, 0.08);
    this.playTone(659.25, 783.99, 0.1, 'sine', 0.12, 0.17);
    this.playTone(783.99, 1046.5, 0.12, 'triangle', 0.13, 0.26);
    const fanfare = [783.99, 987.77, 1174.66, 1567.98];
    fanfare.forEach((n, idx) => {
      this.playTone(n, n * 1.005, 0.28, 'triangle', 0.12, 0.36 + idx * 0.065);
    });
  }

  public playSqueak(): void {
    this.unlock();
    this.playTone(720, 1080, 0.09, 'triangle', 0.14, 0);
    this.playTone(960, 1280, 0.11, 'sine', 0.12, 0.08);
  }

  public playCarrotCollect(): void {
    this.unlock();
    this.playTone(523.25, 659.25, 0.11, 'triangle', 0.16, 0);
    this.playTone(783.99, 1046.5, 0.16, 'sine', 0.15, 0.06);
  }

  public playGoldenCollect(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.22, 'triangle', 0.15, idx * 0.065);
    });
  }

  public playCloverCollect(): void {
    this.unlock();
    this.playTone(587.33, 880, 0.14, 'sine', 0.13, 0);
    this.playTone(880, 1174.66, 0.18, 'triangle', 0.12, 0.07);
  }

  public playBerryCollect(): void {
    this.unlock();
    this.playTone(493.88, 740, 0.1, 'sine', 0.13, 0);
    this.playTone(659.25, 987.77, 0.14, 'triangle', 0.11, 0.05);
  }

  public playMushroomCollect(): void {
    this.unlock();
    this.playTone(392.0, 587.33, 0.14, 'triangle', 0.14, 0);
    this.playTone(587.33, 880, 0.18, 'sine', 0.12, 0.07);
  }

  public playDoorTransition(entering: boolean): void {
    this.unlock();
    if (entering) {
      this.playTone(220, 330, 0.14, 'triangle', 0.12, 0);
      this.playTone(330, 440, 0.16, 'sine', 0.1, 0.08);
    } else {
      this.playTone(392, 293.66, 0.14, 'triangle', 0.12, 0);
      this.playTone(293.66, 220, 0.16, 'sine', 0.1, 0.08);
    }
  }

  public playQuestComplete(): void {
    this.unlock();
    const fanfare = [440, 554.37, 659.25, 880, 1108.73];
    fanfare.forEach((freq, i) => {
      this.playTone(freq, freq * 1.005, 0.28, 'triangle', 0.14, i * 0.075);
    });
  }

  public playDiscovery(): void {
    this.unlock();
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      this.playTone(freq, freq, 0.45, 'triangle', 0.11, i * 0.09);
    });
  }

  public playLevelUp(): void {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((freq, i) => {
      this.playTone(freq, freq, 0.35, 'triangle', 0.16, i * 0.085);
    });
  }

  public playInteract(): void {
    this.unlock();
    this.playTone(440, 587.33, 0.1, 'sine', 0.1);
  }

  public playBabyRescue(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.24, idx % 2 === 0 ? 'sine' : 'triangle', 0.14, idx * 0.055);
    });
  }

  public playBrigadeStart(): void {
    this.unlock();
    [440, 554.37, 659.25, 880].forEach((n, idx) => {
      this.playTone(n, n, 0.14, 'triangle', 0.12, idx * 0.06);
    });
  }

  public playBrigadeHit(): void {
    this.unlock();
    this.playTone(210, 110, 0.16, 'sawtooth', 0.08, 0);
  }

  public playBarrelBurst(): void {
    this.unlock();
    this.playTone(150, 62, 0.2, 'triangle', 0.2, 0);
    this.playTone(420, 180, 0.09, 'square', 0.035, 0.01);
  }

  public playCritterPoof(): void {
    this.unlock();
    this.playTone(640, 980, 0.07, 'sine', 0.05, 0);
  }

  public playBrigadeVictory(): void {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.26, 'triangle', 0.15, idx * 0.07);
    });
  }

  public playPickup(kind: 'carrot' | 'clover' | 'berry' | 'mushroom' = 'carrot'): void {
    if (kind === 'clover') this.playCloverCollect();
    else if (kind === 'berry') this.playBerryCollect();
    else if (kind === 'mushroom') this.playMushroomCollect();
    else this.playCarrotCollect();
  }

  public playUnlock(): void {
    this.playCostumePop();
  }

  public playRescueChime(): void {
    this.playBabyRescue();
  }

  public playCrystalChime(): void {
    this.unlock();
    const notes = [659.25, 880.0, 1174.66, 1318.5, 1760.0];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.008, 0.48, 'sine', 0.11, idx * 0.065);
    });
  }

  public playCozyChime(): void {
    this.unlock();
    this.playTone(523.25, 659.25, 0.16, 'triangle', 0.12, 0);
    this.playTone(783.99, 987.77, 0.2, 'sine', 0.11, 0.08);
  }

  public playFishCast(): void {
    this.unlock();
    this.playFilteredNoise(0.14, 'bandpass', 720, 2200, 0.1, 0);
    this.playTone(280, 620, 0.12, 'sine', 0.08, 0.02);
  }

  public playFishSplash(big = false): void {
    this.unlock();
    this.playFilteredNoise(big ? 0.24 : 0.15, 'bandpass', big ? 1950 : 1550, 480, big ? 0.14 : 0.09, 0);
    this.playTone(big ? 380 : 320, big ? 130 : 180, big ? 0.16 : 0.1, 'sine', big ? 0.12 : 0.08, 0.01);
  }

  public playFishNibble(): void {
    this.unlock();
    this.playTone(460, 310, 0.075, 'sine', 0.085, 0);
    this.playTone(560, 420, 0.06, 'triangle', 0.05, 0.045);
  }

  public playFishBite(): void {
    this.unlock();
    this.playFishSplash(true);
    this.playTone(659.25, 880, 0.12, 'triangle', 0.15, 0.02);
    this.playTone(880, 1174.66, 0.18, 'sine', 0.14, 0.1);
  }

  public playFishPerfectHook(): void {
    this.unlock();
    [659.25, 880, 1318.5].forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.18, 'triangle', 0.14, idx * 0.045);
    });
  }

  public playFishReelTick(tension: number): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const base = 340 + Math.min(1, Math.max(0, tension)) * 420;
    this.playTone(base, base * 0.85, 0.032, 'triangle', 0.055, 0);
  }

  public playFishCatch(rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'surprise', isDuck = false): void {
    this.unlock();
    if (isDuck) {
      // Adorable rubber ducky double-squeak!
      this.playTone(840, 1260, 0.09, 'triangle', 0.16, 0);
      this.playTone(1260, 920, 0.08, 'sine', 0.13, 0.09);
      this.playTone(880, 1340, 0.1, 'triangle', 0.15, 0.22);
      return;
    }
    const notes =
      rarity === 'legendary' || rarity === 'epic'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : rarity === 'rare' || rarity === 'surprise'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
          : [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.008, 0.26, idx % 2 === 0 ? 'triangle' : 'sine', 0.14, idx * 0.065);
    });
  }

  public playFishEscape(): void {
    this.unlock();
    this.playTone(420, 210, 0.18, 'sine', 0.11, 0);
    this.playFilteredNoise(0.14, 'bandpass', 1200, 420, 0.08, 0.04);
  }

  private startAmbienceLoop(): void {
    if (this.ambienceTimer !== null) return;
    const scheduleNextChirp = () => {
      const delayMs = 2600 + Math.random() * 4500;
      this.ambienceTimer = window.setTimeout(() => {
        if (
          this.ctx &&
          this.ctx.state === 'running' &&
          this.settings.soundEnabled &&
          this.settings.ambienceEnabled
        ) {
          this.playBirdChirp();
        }
        scheduleNextChirp();
      }, delayMs);
    };
    scheduleNextChirp();
  }

  private playBirdChirp(): void {
    const base = 1850 + Math.random() * 650;
    this.playTone(base, base * 1.24, 0.07, 'sine', 0.025, 0);
    this.playTone(base * 1.15, base * 0.94, 0.08, 'sine', 0.022, 0.1);
    if (Math.random() > 0.45) {
      this.playTone(base * 1.2, base * 1.42, 0.07, 'sine', 0.02, 0.22);
    }
  }

  public playRunnerLaneSwoosh(): void {
    this.unlock();
    this.playFilteredNoise(0.085, 'bandpass', 1400, 620, 0.085, 0);
    this.playTone(260, 390, 0.065, 'sine', 0.045, 0);
  }

  public playRunnerCleanJump(combo = 1): void {
    this.unlock();
    const lift = Math.min(1.45, 1 + combo * 0.035);
    this.playTone(523.25 * lift, 659.25 * lift, 0.14, 'triangle', 0.11, 0);
    this.playTone(783.99 * lift, 1046.5 * lift, 0.2, 'sine', 0.09, 0.055);
  }

  public playRunnerCloseCall(): void {
    this.unlock();
    this.playFilteredNoise(0.14, 'bandpass', 2200, 900, 0.11, 0);
    this.playTone(620, 980, 0.16, 'triangle', 0.12, 0.01);
    this.playTone(930, 1245, 0.18, 'sine', 0.09, 0.07);
  }

  public playRunnerStumble(): void {
    this.unlock();
    this.playTone(170, 62, 0.2, 'sawtooth', 0.11, 0);
    this.playFilteredNoise(0.14, 'lowpass', 620, 180, 0.14, 0);
    this.playTone(135, 78, 0.12, 'triangle', 0.09, 0.07);
  }

  public playRunnerMudSplash(): void {
    this.unlock();
    this.playFilteredNoise(0.22, 'bandpass', 920, 320, 0.15, 0);
    this.playTone(190, 88, 0.15, 'sine', 0.11, 0.01);
  }

  public playPaddleFlip(score: number): void {
    this.unlock();
    this.playFilteredNoise(0.06, 'bandpass', 1800, 2900, 0.08, 0);
    const base = 420 + Math.max(0, Math.min(10, score)) * 48;
    this.playTone(base, base * 1.12, 0.18, 'triangle', 0.12, 0.04);
    if (score >= 8.5) {
      this.playTone(base * 1.5, base * 1.52, 0.26, 'sine', 0.09, 0.1);
    }
  }

  public playMedalFanfare(tier: 'bronze' | 'silver' | 'gold' | 'champion'): void {
    this.unlock();
    const notes =
      tier === 'champion'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : tier === 'gold'
          ? [523.25, 659.25, 783.99, 1046.5]
          : tier === 'silver'
            ? [440, 554.37, 659.25, 880]
            : [392, 493.88, 587.33];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.006, 0.32, idx % 2 === 0 ? 'triangle' : 'sine', 0.12, idx * 0.085);
    });
  }

  public playTractorHorn(): void {
    this.unlock();
    // Chunky cartoon twin-tone brass honk ("HONK-HONK!")
    this.playTone(235, 224, 0.16, 'sawtooth', 0.085, 0);
    this.playTone(312, 298, 0.16, 'triangle', 0.095, 0);
    this.playTone(248, 232, 0.22, 'sawtooth', 0.095, 0.16);
    this.playTone(329, 308, 0.22, 'triangle', 0.11, 0.16);
  }

  public playBladeCut(): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const pitch = 950 + Math.random() * 520;
    this.playFilteredNoise(0.055, 'bandpass', pitch, pitch * 0.45, 0.05, 0);
  }

  public playCobPop(golden = false, dew = false): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const base = golden ? 780 : dew ? 620 : 480 + Math.random() * 90;
    this.playTone(base, base * 1.42, 0.075, golden ? 'triangle' : 'sine', golden ? 0.11 : 0.065, 0);
    if (golden) {
      this.playTone(base * 1.5, base * 2.0, 0.14, 'triangle', 0.09, 0.04);
    }
  }

  public playCrowScatter(): void {
    this.unlock();
    this.playTone(690, 420, 0.12, 'sawtooth', 0.065, 0);
    this.playTone(740, 450, 0.1, 'sawtooth', 0.055, 0.08);
    this.playFilteredNoise(0.16, 'bandpass', 1500, 600, 0.09, 0.02);
  }

  public playRockBump(): void {
    this.unlock();
    this.playTone(135, 48, 0.22, 'sawtooth', 0.14, 0);
    this.playFilteredNoise(0.18, 'lowpass', 540, 150, 0.16, 0);
    this.playTone(280, 140, 0.18, 'triangle', 0.09, 0.09);
  }

  public playSiloDumpTick(progress: number): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const base = 420 + Math.min(1, Math.max(0, progress)) * 560;
    this.playTone(base, base * 1.1, 0.055, 'triangle', 0.075, 0);
  }

  public playSiloBankComplete(mult = 1): void {
    this.unlock();
    const notes =
      mult >= 2
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.005, 0.24, 'triangle', 0.12, idx * 0.055);
    });
  }

  public playTurboIgnite(): void {
    this.unlock();
    this.playFilteredNoise(0.28, 'bandpass', 600, 2800, 0.13, 0);
    this.playTone(220, 880, 0.28, 'sawtooth', 0.08, 0);
    this.playTone(440, 1174.66, 0.3, 'triangle', 0.11, 0.06);
  }

  public playCountdownTick(finalBuzzer = false): void {
    this.unlock();
    if (finalBuzzer) {
      this.playTone(196, 185, 0.38, 'sawtooth', 0.12, 0);
      this.playTone(392, 370, 0.34, 'triangle', 0.12, 0);
    } else {
      this.playTone(680, 620, 0.09, 'triangle', 0.09, 0);
    }
  }

  public playWeighInRibbon(tier: 'none' | 'bronze' | 'silver' | 'gold' | 'blue'): void {
    this.unlock();
    this.playTone(145, 78, 0.08, 'triangle', 0.12, 0);
    if (tier === 'blue') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        this.playTone(n, n * 1.006, 0.28, 'triangle', 0.12, 0.05 + i * 0.06);
      });
    } else if (tier === 'gold') {
      [493.88, 622.25, 739.99, 987.77].forEach((n, i) => {
        this.playTone(n, n, 0.24, 'triangle', 0.11, 0.05 + i * 0.06);
      });
    } else if (tier === 'silver' || tier === 'bronze') {
      this.playTone(440, 554.37, 0.18, 'triangle', 0.1, 0.05);
      this.playTone(659.25, 659.25, 0.22, 'sine', 0.09, 0.12);
    }
  }

  // ---- Root & Loot 2D Platformer SFX ----

  public playRlJump(sprint = false): void {
    this.unlock();
    const start = sprint ? 290 : 250;
    const end = sprint ? 620 : 540;
    this.playTone(start, end, 0.13, 'triangle', 0.1, 0);
    this.playTone(start * 1.5, end * 1.25, 0.08, 'sine', 0.045, 0.01);
  }

  public playRlSkid(): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    this.playFilteredNoise(0.09, 'bandpass', 1400, 720, 0.045, 0);
  }

  public playRlThumperSlam(): void {
    this.unlock();
    this.playTone(170, 52, 0.22, 'sawtooth', 0.14, 0);
    this.playTone(120, 44, 0.25, 'triangle', 0.16, 0);
    this.playFilteredNoise(0.2, 'lowpass', 780, 140, 0.16, 0);
  }

  public playRlCratePop(hasPowerUp = false): void {
    this.unlock();
    this.playTone(210, 390, 0.09, 'triangle', 0.11, 0);
    this.playFilteredNoise(0.08, 'bandpass', 1100, 500, 0.07, 0);
    if (hasPowerUp) {
      [523.25, 659.25, 783.99].forEach((n, i) => {
        this.playTone(n, n * 1.03, 0.14, 'triangle', 0.085, 0.06 + i * 0.055);
      });
    }
  }

  public playRlBlockBreak(): void {
    this.unlock();
    this.playFilteredNoise(0.16, 'bandpass', 850, 220, 0.14, 0);
    this.playTone(190, 68, 0.13, 'sawtooth', 0.09, 0);
    this.playTone(340, 140, 0.09, 'triangle', 0.06, 0.03);
  }

  public playRlCarrotChime(streak = 0): void {
    if (!this.ctx || !this.masterGain || !this.settings.soundEnabled) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, streak % scale.length))];
    this.playTone(base, base * 1.02, 0.09, 'sine', 0.075, 0);
    this.playTone(base * 1.5, base * 1.52, 0.08, 'triangle', 0.04, 0.03);
  }

  public playRlStomp(chain = 1): void {
    this.unlock();
    const semitones = Math.min(10, Math.max(0, chain - 1));
    const mult = Math.pow(2, semitones / 12);
    this.playTone(220 * mult, 115 * mult, 0.09, 'sawtooth', 0.09, 0);
    this.playTone(440 * mult, 660 * mult, 0.14, 'triangle', 0.11, 0.02);
  }

  public playRlShellKick(): void {
    this.unlock();
    this.playTone(260, 110, 0.11, 'square', 0.075, 0);
    this.playTone(420, 680, 0.1, 'triangle', 0.08, 0.02);
  }

  public playRlHurt(): void {
    this.unlock();
    this.playTone(340, 140, 0.24, 'sawtooth', 0.1, 0);
    this.playTone(260, 110, 0.26, 'triangle', 0.09, 0.05);
  }

  public playRlBurrowWarp(): void {
    this.unlock();
    [440, 370, 311, 246].forEach((n, i) => {
      this.playTone(n, n * 0.85, 0.11, 'sine', 0.09, i * 0.06);
    });
    this.playFilteredNoise(0.26, 'lowpass', 620, 180, 0.07, 0.02);
  }

  public playRlCloverArpeggio(): void {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => {
      this.playTone(n, n * 1.008, 0.26, 'triangle', 0.1, i * 0.055);
    });
  }

  public playRlCheckpoint(): void {
    this.unlock();
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      this.playTone(n, n, 0.22, 'triangle', 0.095, i * 0.065);
    });
  }

  public playRlRadishPowerUp(): void {
    this.unlock();
    [392, 493.88, 587.33, 783.99, 987.77].forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.18, 'triangle', 0.095, i * 0.05);
    });
  }

  public playRlZoomieShimmer(): void {
    this.unlock();
    [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5].forEach((n, i) => {
      this.playTone(n, n * 1.06, 0.2, 'sine', 0.085, i * 0.045);
    });
    this.playFilteredNoise(0.32, 'highpass', 1800, 3400, 0.06, 0);
  }

  public playRlToadstoolBounce(): void {
    this.unlock();
    this.playTone(185, 680, 0.22, 'sine', 0.12, 0);
    this.playTone(280, 880, 0.18, 'triangle', 0.09, 0.02);
  }

  public playRlSunflowerFanfare(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    const times = [0, 0.09, 0.18, 0.29, 0.42, 0.5, 0.62];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.005, i === notes.length - 1 ? 0.55 : 0.22, 'triangle', 0.115, times[i]);
    });
    this.playTone(261.63, 261.63, 0.6, 'sine', 0.08, 0.62);
  }

  public dispose(): void {
    if (this.ambienceTimer !== null) {
      clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const bunnyAudio = new BunnyAudio();
