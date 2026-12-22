import { bunnyAudio } from '../audio';
import {
  BrigadeUpgrades,
  BunnyAppearance,
  FUR_PALETTES,
  SCARF_PALETTES,
} from '../types';
import { BABY_BUNNIES } from '../worldData';
import {
  BrigadeBunnyMember,
  BrigadeBurstEvent,
  BrigadeFinalStats,
  BrigadeFloatText,
  BrigadePhase,
  CarrotShot,
  EnemyEntity,
  GateOption,
  GatePair,
  LAST_STAGE_STORAGE_KEY,
  MAX_VISUAL_SQUAD,
  PAUSED_RUN_STORAGE_KEY,
  PLAYER_Z,
  PausedBrigadeRun,
  STAGE_CHAPTERS,
  STAGE_LENGTH,
  getGateSwayOffset,
  getStageDifficultyLabel,
} from './types';

let pausedRunMemory: PausedBrigadeRun | null = null;

export function loadPausedBrigadeRun(): PausedBrigadeRun | null {
  if (pausedRunMemory) return pausedRunMemory;
  try {
    const raw = window.sessionStorage.getItem(PAUSED_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PausedBrigadeRun;
    if (
      parsed &&
      typeof parsed.stage === 'number' &&
      typeof parsed.squad === 'number' &&
      parsed.squad > 0 &&
      Array.isArray(parsed.gates) &&
      Array.isArray(parsed.enemies)
    ) {
      pausedRunMemory = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function savePausedBrigadeRun(run: PausedBrigadeRun): void {
  pausedRunMemory = run;
  try {
    window.sessionStorage.setItem(PAUSED_RUN_STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPausedBrigadeRun(): void {
  pausedRunMemory = null;
  try {
    window.sessionStorage.removeItem(PAUSED_RUN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadLastBrigadeStage(): number {
  try {
    const raw = window.localStorage.getItem(LAST_STAGE_STORAGE_KEY);
    const parsed = Math.floor(Number(raw) || 1);
    return parsed >= 1 ? Math.min(50, parsed) : 1;
  } catch {
    return 1;
  }
}

export function saveLastBrigadeStage(stage: number): void {
  try {
    const safe = Math.max(1, Math.min(50, Math.floor(stage)));
    window.localStorage.setItem(LAST_STAGE_STORAGE_KEY, String(safe));
  } catch {
    // Ignore storage quota errors
  }
}

export function createGatePair(id: number, stage: number, waveIdx: number): GatePair {
  const positivePool: GateOption[] = [
    {
      kind: 'add',
      value: 2 + Math.min(4, stage),
      labelTop: `+${2 + Math.min(4, stage)}`,
      labelBottom: 'BUNNIES',
      positive: true,
    },
    {
      kind: 'add',
      value: 4 + Math.min(5, stage),
      labelTop: `+${4 + Math.min(5, stage)}`,
      labelBottom: 'BUNNIES',
      positive: true,
    },
    { kind: 'mul', value: 2, labelTop: 'x2', labelBottom: 'SQUAD', positive: true },
    { kind: 'fire', value: 1, labelTop: 'x2', labelBottom: 'CARROTS', positive: true },
    {
      kind: 'add',
      value: 3 + Math.min(4, stage),
      labelTop: `+${3 + Math.min(4, stage)}`,
      labelBottom: 'BUNNIES',
      positive: true,
    },
  ];
  const flatLoss = 3 + stage * 2;
  const hazardPool: GateOption[] = [
    {
      kind: 'sub',
      value: flatLoss,
      labelTop: `-${flatLoss}`,
      labelBottom: 'THORNS',
      positive: false,
    },
    {
      kind: 'sub',
      value: flatLoss + 2,
      labelTop: `-${flatLoss + 2}`,
      labelBottom: 'BRAMBLE',
      positive: false,
    },
    ...(stage >= 2
      ? [
          {
            kind: 'subPct' as const,
            value: Math.min(35, 18 + stage * 4),
            labelTop: `-${Math.min(35, 18 + stage * 4)}%`,
            labelBottom: 'AMBUSH',
            positive: false,
          },
        ]
      : []),
  ];

  // Hazards become more frequent as stages climb (Stage 1: every 3rd, Stage 2+: every 2nd!)
  const hasHazard = stage >= 2 ? waveIdx % 2 === 1 : waveIdx % 3 === 1;
  const aIdx = (id * 3 + stage) % positivePool.length;
  const a = positivePool[aIdx];
  let b = positivePool[(id * 3 + stage + 2) % positivePool.length];
  if (b.labelTop === a.labelTop && b.labelBottom === a.labelBottom) {
    b = positivePool[(id * 3 + stage + 3) % positivePool.length];
  }
  if (hasHazard) {
    b = hazardPool[(id + stage) % hazardPool.length];
  }
  const swap = (id + stage) % 2 === 1;
  // From Stage 3+, some gates gently sway side-to-side so you have to track your lane!
  const swayAmp = stage >= 3 && waveIdx % 2 === 0 ? Math.min(0.14, 0.06 + (stage - 3) * 0.025) : 0;
  return {
    id,
    z: 0.04,
    leftTriggered: false,
    rightTriggered: false,
    left: swap ? b : a,
    right: swap ? a : b,
    swayAmp,
    swayPhase: id * 1.3,
  };
}

export function buildInitialHerd(
  playerAppearance: BunnyAppearance,
  rescuedBabies: string[],
): BrigadeBunnyMember[] {
  const playerFur = FUR_PALETTES[playerAppearance.furColor];
  const playerScarf = SCARF_PALETTES[playerAppearance.scarfColor];
  const members: BrigadeBunnyMember[] = [
    {
      fur: playerFur.primary,
      belly: playerFur.belly,
      earInner: playerFur.innerEar,
      scarf: playerScarf.hex,
      isLeader: true,
      offsetU: 0,
      offsetZ: -0.055,
      phase: 0,
    },
    {
      fur: '#f6efe4',
      belly: '#ffffff',
      earInner: '#f7b8c9',
      scarf: '#38c768',
      offsetU: -0.08,
      offsetZ: 0.02,
      phase: 0.9,
    },
  ];
  rescuedBabies.forEach((id, idx) => {
    const baby = BABY_BUNNIES.find((b) => b.id === id);
    if (!baby) return;
    const fur = FUR_PALETTES[baby.furColor];
    const scarf = SCARF_PALETTES[baby.scarfColor];
    const ring = Math.floor(idx / 6) + 1;
    const angle = ((idx % 6) / 6) * Math.PI * 2 + ring * 0.45;
    members.push({
      fur: fur.primary,
      belly: fur.belly,
      earInner: fur.innerEar,
      scarf: scarf.hex,
      isBaby: true,
      offsetU: Math.cos(angle) * (0.075 * ring),
      offsetZ: 0.02 + Math.abs(Math.sin(angle)) * (0.024 * ring),
      phase: idx * 0.65,
    });
  });
  return members;
}

export interface BrigadeSimulationConfig {
  rescuedBabies: string[];
  playerAppearance: BunnyAppearance;
  upgrades: BrigadeUpgrades;
  sunflowerBonus: boolean;
  onFinishRun: (scoreEarned: number, xpEarned: number, bonusCarrots: number) => void;
  onStateChange?: () => void;
}

export interface BrigadeStepInput {
  leftHeld: boolean;
  rightHeld: boolean;
  turboKey: boolean;
  pointerSteerActive: boolean;
}

/**
 * Pure Bunny Brigade simulation state & logic (zero Three.js rendering imports).
 * Preserves exact waves, gates, damage, stages, bosses, upgrades, rewards,
 * pause/resume snapshots, and save keys.
 */
export class BrigadeSimulation {
  private rescuedBabies: string[];
  private playerAppearance: BunnyAppearance;
  private upgrades: BrigadeUpgrades;
  private sunflowerBonus: boolean;
  private initialHerd: BrigadeBunnyMember[];
  private onFinishRun: (scoreEarned: number, xpEarned: number, bonusCarrots: number) => void;
  private onStateChange?: () => void;

  public phase: BrigadePhase = 'ready';
  public pausedSnapshot: PausedBrigadeRun | null = null;
  public savedLastStage: number = 1;

  public herdU = 0;
  public targetU = 0;
  public herdVelU = 0;
  public members: BrigadeBunnyMember[] = [];
  public squad = 2;
  public peakSquad = 2;
  public stage = 1;
  public stageDist = 0;
  public scroll = 0;
  public carrots = 0;
  public xp = 0;
  public defeatedCount = 0;
  public fireBoostTimer = 0;
  public fireCooldown = 0;
  public nextId = 1;
  public waveTimer = 0;
  public waveCount = 0;
  public bossSpawned = false;
  public bossSummonTimer = 3.2;
  public bossGateTimer = 4.4;
  public stageClearCooldown = 0;

  public gates: GatePair[] = [];
  public enemies: EnemyEntity[] = [];
  public shots: CarrotShot[] = [];
  public floats: BrigadeFloatText[] = [];
  public pendingBursts: BrigadeBurstEvent[] = [];

  public bannerText: string | null = null;
  public bannerTimer = 0;
  public shake = 0;
  public endReason: 'victory' | 'defeat' = 'victory';
  public finalStats: BrigadeFinalStats;
  private nextFloatId = 1;

  constructor(config: BrigadeSimulationConfig) {
    this.rescuedBabies = config.rescuedBabies;
    this.playerAppearance = config.playerAppearance;
    this.upgrades = { ...config.upgrades };
    this.sunflowerBonus = config.sunflowerBonus;
    this.onFinishRun = config.onFinishRun;
    this.onStateChange = config.onStateChange;

    this.initialHerd = buildInitialHerd(this.playerAppearance, this.rescuedBabies);
    this.pausedSnapshot = loadPausedBrigadeRun();
    this.savedLastStage = loadLastBrigadeStage();

    const startSquad = this.getStartingSquad();
    this.squad = this.pausedSnapshot?.squad ?? startSquad;
    this.peakSquad = this.pausedSnapshot?.peakSquad ?? startSquad;
    this.stage = this.pausedSnapshot?.stage ?? 1;
    this.stageDist = this.pausedSnapshot?.stageDist ?? 0;
    this.carrots = this.pausedSnapshot?.carrots ?? 0;
    this.xp = this.pausedSnapshot?.xp ?? 0;
    this.members = this.initialHerd.map((m) => ({ ...m }));
    this.syncVisualMembers(this.squad);

    this.finalStats = {
      score: 0,
      xp: 0,
      bonusCarrots: 0,
      stagesCleared: 0,
      peakSquad: startSquad,
      defeatedCount: 0,
    };
  }

  public getStartingSquad(): number {
    return (
      2 +
      this.rescuedBabies.length +
      this.upgrades.recruits * 2 +
      (this.sunflowerBonus ? 1 : 0)
    );
  }

  public updateConfig(
    upgrades: BrigadeUpgrades,
    rescuedBabies: string[],
    sunflowerBonus: boolean,
  ): void {
    this.upgrades = { ...upgrades };
    this.rescuedBabies = rescuedBabies;
    this.sunflowerBonus = sunflowerBonus;
    this.initialHerd = buildInitialHerd(this.playerAppearance, this.rescuedBabies);
    if (this.phase === 'ready' && !this.pausedSnapshot) {
      const startSquad = this.getStartingSquad();
      this.squad = startSquad;
      this.peakSquad = startSquad;
      this.members = this.initialHerd.map((m) => ({ ...m }));
      this.syncVisualMembers(startSquad);
      this.onStateChange?.();
    }
  }

  public setTargetU(u: number): void {
    this.targetU = Math.max(-0.74, Math.min(0.74, u));
  }

  public syncVisualMembers(desiredCount: number): void {
    const cap = Math.min(MAX_VISUAL_SQUAD, Math.max(1, desiredCount));
    const arr = this.members;
    const furKeys = Object.keys(FUR_PALETTES) as Array<keyof typeof FUR_PALETTES>;
    const scarfKeys = Object.keys(SCARF_PALETTES) as Array<keyof typeof SCARF_PALETTES>;
    while (arr.length < cap) {
      const idx = arr.length;
      const fur = FUR_PALETTES[furKeys[idx % furKeys.length]];
      const scarf = SCARF_PALETTES[scarfKeys[(idx * 3) % scarfKeys.length]];
      const row = Math.floor((idx - 1) / 6);
      const col = (idx - 1) % 6;
      const spread = ((col - 2.5) / 2.8) * (0.2 + row * 0.025);
      arr.push({
        fur: fur.primary,
        belly: fur.belly,
        earInner: fur.innerEar,
        scarf: scarf.hex,
        offsetU: spread + Math.sin(idx * 2.1) * 0.022,
        offsetZ: 0.015 + row * 0.023 + (col % 2) * 0.008,
        phase: idx * 0.55,
      });
    }
    if (arr.length > cap) {
      arr.length = cap;
    }
  }

  public showBanner(text: string, duration = 1.65): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  public capturePausedSnapshot(): PausedBrigadeRun {
    const snap: PausedBrigadeRun = {
      stage: this.stage,
      stageDist: this.stageDist,
      scroll: this.scroll,
      squad: this.squad,
      peakSquad: this.peakSquad,
      carrots: this.carrots,
      xp: this.xp,
      defeatedCount: this.defeatedCount,
      herdU: this.herdU,
      fireBoostTimer: this.fireBoostTimer,
      waveTimer: this.waveTimer,
      waveCount: this.waveCount,
      bossSpawned: this.bossSpawned,
      bossSummonTimer: this.bossSummonTimer,
      bossGateTimer: this.bossGateTimer,
      stageClearCooldown: this.stageClearCooldown,
      gates: this.gates.map((g) => ({
        ...g,
        left: { ...g.left },
        right: { ...g.right },
      })),
      enemies: this.enemies.map((e) => ({ ...e })),
      nextId: this.nextId,
    };
    savePausedBrigadeRun(snap);
    this.pausedSnapshot = snap;
    return snap;
  }

  public pauseRun(): void {
    if (this.phase !== 'playing') return;
    this.capturePausedSnapshot();
    this.phase = 'paused';
    bunnyAudio.playInteract();
    this.onStateChange?.();
  }

  public saveIfPlaying(): void {
    if (this.phase === 'playing' && this.squad > 0) {
      this.capturePausedSnapshot();
    }
  }

  public resumeSavedRun(): void {
    const snap = loadPausedBrigadeRun();
    if (!snap) return;
    bunnyAudio.unlock();
    bunnyAudio.playInteract();
    this.herdU = snap.herdU;
    this.targetU = snap.herdU;
    this.herdVelU = 0;
    this.members = this.initialHerd.map((m) => ({ ...m }));
    this.squad = snap.squad;
    this.peakSquad = Math.max(snap.peakSquad, snap.squad);
    this.syncVisualMembers(snap.squad);
    this.stage = snap.stage;
    this.stageDist = snap.stageDist;
    this.scroll = snap.scroll;
    this.carrots = snap.carrots;
    this.xp = snap.xp;
    this.defeatedCount = snap.defeatedCount;
    this.fireBoostTimer = snap.fireBoostTimer;
    this.fireCooldown = 0.1;
    this.waveTimer = snap.waveTimer;
    this.waveCount = snap.waveCount;
    this.bossSpawned = snap.bossSpawned;
    this.bossSummonTimer = snap.bossSummonTimer;
    this.bossGateTimer = snap.bossGateTimer;
    this.stageClearCooldown = snap.stageClearCooldown;
    this.gates = snap.gates.map((g) => ({
      ...g,
      left: { ...g.left },
      right: { ...g.right },
    }));
    this.enemies = snap.enemies.map((e) => ({ ...e }));
    this.nextId = snap.nextId;
    this.shots = [];
    this.floats = [];
    this.pendingBursts = [];
    this.shake = 0;

    this.phase = 'playing';
    this.showBanner(`RESUMED STAGE ${snap.stage}!`, 1.25);
    this.onStateChange?.();
  }

  public cashOutPausedRun(): void {
    clearPausedBrigadeRun();
    this.pausedSnapshot = null;
    const stagesCleared = Math.max(0, this.stage - 1);
    const totalScore = Math.max(
      25,
      Math.round(
        this.carrots +
          this.defeatedCount * 14 +
          stagesCleared * 180 +
          this.peakSquad * 4,
      ),
    );
    const totalXp = Math.max(20, Math.round(this.xp + stagesCleared * 45));
    const bonusCarrots = Math.max(2, Math.floor(this.carrots / 14) + stagesCleared * 4);
    this.endReason = 'victory';
    this.finalStats = {
      score: totalScore,
      xp: totalXp,
      bonusCarrots,
      stagesCleared,
      peakSquad: this.peakSquad,
      defeatedCount: this.defeatedCount,
    };
    this.phase = 'ended';
    bunnyAudio.playRescueChime();
    this.onFinishRun(totalScore, totalXp, bonusCarrots);
    this.onStateChange?.();
  }

  public startRunAt(initialStage: number): void {
    const safeStage = Math.max(1, Math.min(50, Math.floor(initialStage)));
    bunnyAudio.unlock();
    bunnyAudio.playBrigadeStart();
    clearPausedBrigadeRun();
    this.pausedSnapshot = null;
    saveLastBrigadeStage(safeStage);
    this.savedLastStage = safeStage;

    this.herdU = 0;
    this.targetU = 0;
    this.herdVelU = 0;
    this.members = this.initialHerd.map((m) => ({ ...m }));
    const startingSquad = this.getStartingSquad();
    const stageSquadBonus = safeStage > 1 ? (safeStage - 1) * 4 : 0;
    const launchSquad = startingSquad + stageSquadBonus;
    this.squad = launchSquad;
    this.peakSquad = launchSquad;
    this.syncVisualMembers(launchSquad);

    this.stage = safeStage;
    this.stageDist = 0;
    this.scroll = 0;
    this.carrots = 0;
    this.xp = 0;
    this.defeatedCount = 0;
    this.fireBoostTimer = 0;
    this.fireCooldown = 0.08;
    this.waveTimer = 0.85;
    this.waveCount = 0;
    this.bossSpawned = false;
    this.bossSummonTimer = Math.max(2.0, 3.4 - safeStage * 0.22);
    this.bossGateTimer = 4.4;
    this.stageClearCooldown = 0;

    const stageMult = 1 + (safeStage - 1) * 0.58 + Math.pow(safeStage - 1, 1.55) * 0.34;
    const squadPowerScale = 1 + Math.max(0, launchSquad - 8) * 0.032;
    const initGnomeHp = Math.round(78 * stageMult * squadPowerScale);

    this.gates = [createGatePair(this.nextId++, safeStage, 0)];
    this.enemies = [
      {
        id: this.nextId++,
        kind: 'gnome',
        u: -0.46,
        z: 0.24,
        hp: initGnomeHp,
        maxHp: initGnomeHp,
        hitFlash: 0,
        phase: 0.3,
        defeated: false,
        rewardCarrots: 12 + (safeStage - 1) * 3,
        speed: 0.16,
      },
      {
        id: this.nextId++,
        kind: 'gnome',
        u: 0.0,
        z: 0.28,
        hp: initGnomeHp,
        maxHp: initGnomeHp,
        hitFlash: 0,
        phase: 1.1,
        defeated: false,
        rewardCarrots: 12 + (safeStage - 1) * 3,
        speed: 0.16,
      },
      {
        id: this.nextId++,
        kind: 'gnome',
        u: 0.46,
        z: 0.24,
        hp: initGnomeHp,
        maxHp: initGnomeHp,
        hitFlash: 0,
        phase: 1.9,
        defeated: false,
        rewardCarrots: 12 + (safeStage - 1) * 3,
        speed: 0.16,
      },
    ];
    this.shots = [];
    this.floats = [];
    this.pendingBursts = [];
    this.shake = 0;
    this.endReason = 'victory';
    this.phase = 'playing';

    const chapter = STAGE_CHAPTERS[(safeStage - 1) % STAGE_CHAPTERS.length];
    this.showBanner(`STAGE ${safeStage} · ${chapter.name.toUpperCase()}!`, 1.4);
    this.onStateChange?.();
  }

  public startRun(): void {
    this.startRunAt(1);
  }

  public returnToReady(): void {
    this.phase = 'ready';
    this.pausedSnapshot = loadPausedBrigadeRun();
    this.savedLastStage = loadLastBrigadeStage();
    this.shots = [];
    this.floats = [];
    this.pendingBursts = [];
    this.enemies = [];
    this.gates = [];
    this.herdU = 0;
    this.targetU = 0;
    this.herdVelU = 0;
    const startSquad = this.getStartingSquad();
    this.squad = this.pausedSnapshot?.squad ?? startSquad;
    this.members = this.initialHerd.map((m) => ({ ...m }));
    this.syncVisualMembers(this.squad);
    this.onStateChange?.();
  }

  private emitBurst(u: number, z: number, yOffset: number, color: string, count: number): void {
    this.pendingBursts.push({ u, z, yOffset, color, count });
  }

  private emitFloat(
    u: number,
    z: number,
    yOffset: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    this.floats.push({
      id: this.nextFloatId++,
      u,
      z,
      yOffset,
      text,
      color,
      age: 0,
      maxAge: 0.85,
      scale,
    });
  }

  private finishGame(reason: 'victory' | 'defeat'): void {
    clearPausedBrigadeRun();
    this.pausedSnapshot = null;
    const stagesCleared = Math.max(0, this.stage - (reason === 'victory' ? 0 : 1));
    const totalScore = Math.max(
      25,
      Math.round(
        this.carrots +
          this.defeatedCount * 14 +
          stagesCleared * 180 +
          this.peakSquad * 4,
      ),
    );
    const totalXp = Math.max(20, Math.round(this.xp + stagesCleared * 45));
    const bonusCarrots = Math.max(2, Math.floor(this.carrots / 14) + stagesCleared * 4);
    this.endReason = reason;
    this.finalStats = {
      score: totalScore,
      xp: totalXp,
      bonusCarrots,
      stagesCleared,
      peakSquad: this.peakSquad,
      defeatedCount: this.defeatedCount,
    };
    this.phase = 'ended';
    if (reason === 'victory') {
      bunnyAudio.playRescueChime();
    } else {
      bunnyAudio.playInteract();
    }
    this.onFinishRun(totalScore, totalXp, bonusCarrots);
    this.onStateChange?.();
  }

  public getActiveBoss(): EnemyEntity | null {
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.defeated && e.kind === 'badger') return e;
    }
    return null;
  }

  public step(dt: number, timeSec: number, input: BrigadeStepInput): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.bannerText = null;
      }
    }

    if (this.phase !== 'playing') {
      if (this.phase !== 'paused') {
        this.scroll += dt * 0.16;
      }
      this.herdVelU *= Math.exp(-10 * dt);
      return;
    }

    this.scroll += dt * (this.bossSpawned ? 0.32 : 0.78);
    if (!this.bossSpawned && this.stageClearCooldown <= 0) {
      this.stageDist += dt * 7.8;
    }
    if (this.fireBoostTimer > 0) {
      this.fireBoostTimer = Math.max(0, this.fireBoostTimer - dt);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.8);
    }

    // Keyboard steering (A/D or Arrows, optional Shift turbo)
    if (input.leftHeld !== input.rightHeld) {
      const kbSpeed = input.turboKey ? 3.55 : 2.75;
      this.targetU += (input.rightHeld ? 1 : -1) * kbSpeed * dt;
      this.targetU = Math.max(-0.74, Math.min(0.74, this.targetU));
    }

    // Smooth horizontal glide (capped so bunnies never teleport/snap across the bridge)
    const prevU = this.herdU;
    const followLambda = input.pointerSteerActive ? 18 : 16;
    const rawStep = (this.targetU - this.herdU) * (1 - Math.exp(-followLambda * dt));
    const maxStep = 4.4 * dt;
    this.herdU += Math.max(-maxStep, Math.min(maxStep, rawStep));
    this.herdVelU = dt > 0.0001 ? (this.herdU - prevU) / dt : 0;

    // Stage clear transition timer (1.05s breather)
    if (this.stageClearCooldown > 0) {
      this.stageClearCooldown -= dt;
      if (this.stageClearCooldown <= 0) {
        this.stage += 1;
        this.stageDist = 0;
        this.bossSpawned = false;
        this.bossSummonTimer = Math.max(2.0, 3.4 - this.stage * 0.22);
        this.bossGateTimer = 4.2;
        this.waveTimer = 0.15;
        saveLastBrigadeStage(this.stage);
        this.savedLastStage = this.stage;
        const nextChapter = STAGE_CHAPTERS[(this.stage - 1) % STAGE_CHAPTERS.length];
        this.showBanner(
          `STAGE ${this.stage} (${getStageDifficultyLabel(this.stage).toUpperCase()}) · ${nextChapter.name.toUpperCase()}!`,
          1.45,
        );
      }
    } else {
      const st = this.stage;
      const stageMult = 1 + (st - 1) * 0.58 + Math.pow(st - 1, 1.55) * 0.34;
      const squadPowerScale = 1 + Math.max(0, this.getStartingSquad() - 8) * 0.032;
      const hpScale = stageMult * squadPowerScale;
      const speedMult = Math.min(1.85, 1 + (st - 1) * 0.11);

      // Spawn waves & Boss Badger
      if (!this.bossSpawned && this.stageDist >= STAGE_LENGTH) {
        this.bossSpawned = true;
        this.bossSummonTimer = Math.max(2.1, 3.3 - st * 0.22);
        this.bossGateTimer = 4.0;
        const bossHp = Math.round(920 * hpScale);
        this.enemies.push({
          id: this.nextId++,
          kind: 'badger',
          u: 0,
          z: 0.08,
          hp: bossHp,
          maxHp: bossHp,
          hitFlash: 0,
          phase: 0,
          defeated: false,
          rewardCarrots: 170 + st * 90,
          speed: Math.min(0.082, 0.056 + (st - 1) * 0.006),
        });
        const guardHp = Math.round(95 * hpScale);
        for (const side of [-0.52, 0.52]) {
          this.enemies.push({
            id: this.nextId++,
            kind: st >= 3 ? 'mole' : 'gnome',
            u: side,
            z: 0.16,
            hp: guardHp,
            maxHp: guardHp,
            hitFlash: 0,
            phase: Math.random() * 5,
            defeated: false,
            rewardCarrots: 18,
            speed: 0.145 * speedMult,
          });
        }
        this.showBanner(`BOSS BADGER · STAGE ${st}!`, 1.5);
      } else if (this.bossSpawned) {
        this.bossSummonTimer -= dt;
        if (this.bossSummonTimer <= 0) {
          this.bossSummonTimer = Math.max(1.9, 3.3 - st * 0.22);
          const minionCount = st >= 3 ? 3 : 2;
          const minionHp = Math.round(78 * hpScale);
          for (let k = 0; k < minionCount; k++) {
            const uPos = -0.56 + (k / Math.max(1, minionCount - 1)) * 1.12;
            const isBrute = st >= 4 && k === 1;
            const hp = isBrute ? Math.round(210 * hpScale) : minionHp;
            this.enemies.push({
              id: this.nextId++,
              kind: isBrute ? 'brute' : 'gnome',
              u: uPos,
              z: 0.12 + k * 0.03,
              hp,
              maxHp: hp,
              hitFlash: 0,
              phase: Math.random() * 6,
              defeated: false,
              rewardCarrots: 16,
              speed: 0.155 * speedMult,
            });
          }
        }
        this.bossGateTimer -= dt;
        if (this.bossGateTimer <= 0) {
          this.bossGateTimer = 4.6;
          this.gates.push(createGatePair(this.nextId++, st, this.waveCount++));
        }
      } else {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          this.waveCount += 1;
          const pat = this.waveCount % 4;
          const baseCadence = Math.max(0.78, 1.18 - (st - 1) * 0.08);
          const gnomeHp = Math.round(82 * hpScale);
          const moleHp = Math.round(175 * hpScale);
          const bruteHp = Math.round(290 * hpScale);
          const barrelHp = Math.round(115 * hpScale);

          if (pat === 1) {
            this.gates.push(createGatePair(this.nextId++, st, this.waveCount));
            const flankCount = 2 + Math.min(2, Math.floor(st / 2));
            for (let k = 0; k < flankCount; k++) {
              const uPos = -0.58 + (k / Math.max(1, flankCount - 1)) * 1.16;
              this.enemies.push({
                id: this.nextId++,
                kind: 'gnome',
                u: Math.max(-0.68, Math.min(0.68, uPos)),
                z: 0.16 + (k % 2) * 0.03,
                hp: gnomeHp,
                maxHp: gnomeHp,
                hitFlash: 0,
                phase: Math.random() * 6,
                defeated: false,
                rewardCarrots: 14,
                speed: 0.16 * speedMult,
              });
            }
            this.waveTimer = baseCadence * 1.05;
          } else if (pat === 2) {
            const count = 3 + Math.min(2, st);
            for (let k = 0; k < count; k++) {
              const isCenter = k === Math.floor(count / 2);
              const uPos = -0.62 + (k / Math.max(1, count - 1)) * 1.24;
              const vOffset = Math.abs(k - (count - 1) / 2) * 0.04;
              const kind = isCenter ? 'mole' : 'gnome';
              const hp = isCenter ? moleHp : gnomeHp;
              this.enemies.push({
                id: this.nextId++,
                kind,
                u: Math.max(-0.68, Math.min(0.68, uPos)),
                z: 0.05 + vOffset,
                hp,
                maxHp: hp,
                hitFlash: 0,
                phase: Math.random() * 6,
                defeated: false,
                rewardCarrots: isCenter ? 28 : 14,
                speed: (isCenter ? 0.13 : 0.162) * speedMult,
              });
            }
            this.waveTimer = baseCadence * 0.98;
          } else if (pat === 3) {
            this.gates.push(createGatePair(this.nextId++, st, this.waveCount));
            const crateSide = this.waveCount % 2 === 0 ? -0.48 : 0.48;
            this.enemies.push({
              id: this.nextId++,
              kind: 'barrel',
              u: crateSide,
              z: 0.18,
              hp: barrelHp,
              maxHp: barrelHp,
              hitFlash: 0,
              phase: Math.random() * 4,
              defeated: false,
              rewardCarrots: 30 + st * 8,
              speed: 0.135 * speedMult,
            });
            if (st >= 2) {
              this.enemies.push({
                id: this.nextId++,
                kind: 'brute',
                u: -crateSide,
                z: 0.14,
                hp: bruteHp,
                maxHp: bruteHp,
                hitFlash: 0,
                phase: Math.random() * 4,
                defeated: false,
                rewardCarrots: 42 + st * 10,
                speed: 0.175 * speedMult,
              });
            }
            this.waveTimer = baseCadence * 1.1;
          } else {
            const count = Math.min(5, 3 + Math.floor((st + 1) / 2));
            for (let k = 0; k < count; k++) {
              const uPos = -0.64 + (k / Math.max(1, count - 1)) * 1.28;
              const isHeavy = st >= 2 && (k === 1 || k === count - 2);
              const kind = isHeavy ? (st >= 3 ? 'brute' : 'mole') : 'gnome';
              const hp = kind === 'brute' ? bruteHp : kind === 'mole' ? moleHp : gnomeHp;
              this.enemies.push({
                id: this.nextId++,
                kind,
                u: uPos,
                z: 0.05 + (k % 2) * 0.025,
                hp,
                maxHp: hp,
                hitFlash: 0,
                phase: Math.random() * 6,
                defeated: false,
                rewardCarrots: kind === 'brute' ? 42 : kind === 'mole' ? 28 : 14,
                speed: (kind === 'brute' ? 0.165 : kind === 'mole' ? 0.135 : 0.16) * speedMult,
              });
            }
            this.waveTimer = baseCadence * 1.05;
          }
        }
      }
    }

    // Auto-fire carrot volleys from the herd
    this.fireCooldown -= dt;
    const volleyMult = Math.max(0.58, 1 - this.upgrades.volley * 0.085);
    const powerMult = 1 + this.upgrades.power * 0.2;
    const volleyInterval =
      Math.max(
        0.09,
        (this.fireBoostTimer > 0 ? 0.145 : 0.225) - Math.min(0.075, this.squad * 0.0018),
      ) * volleyMult;
    if (this.fireCooldown <= 0) {
      this.fireCooldown = volleyInterval;
      const streams = Math.min(5, 1 + Math.floor(Math.sqrt(this.squad) * 0.62));
      const damagePerCarrot = (6.5 + Math.min(20, Math.sqrt(this.squad) * 3.1)) * powerMult;
      const isGolden = this.fireBoostTimer > 0 || this.upgrades.power >= 3;
      for (let i = 0; i < streams; i++) {
        const frac = streams === 1 ? 0 : (i / (streams - 1) - 0.5) * 2;
        const spreadU = frac * Math.min(0.3, 0.085 + streams * 0.038);
        this.shots.push({
          u: Math.max(-0.78, Math.min(0.78, this.herdU + spreadU)),
          z: PLAYER_Z - 0.06,
          vu: frac * 0.055,
          vz: -1.18,
          damage: damagePerCarrot * (this.fireBoostTimer > 0 ? 1.5 : 1),
          golden: isGolden,
        });
      }
    }

    // Update carrot projectiles & hit enemies
    const activeShots: CarrotShot[] = [];
    for (let i = 0; i < this.shots.length; i++) {
      const s = this.shots[i];
      s.u += s.vu * dt;
      s.z += s.vz * dt;
      if (s.z < 0.02) continue;

      let hit = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (e.defeated) continue;
        const hitU =
          e.kind === 'badger'
            ? 0.34
            : e.kind === 'brute'
              ? 0.22
              : e.kind === 'mole' || e.kind === 'barrel'
                ? 0.2
                : 0.16;
        const hitZ = e.kind === 'badger' ? 0.09 : 0.068;
        if (Math.abs(s.u - e.u) < hitU && Math.abs(s.z - e.z) < hitZ) {
          hit = true;
          e.hp -= s.damage;
          e.hitFlash = 0.11;
          this.emitBurst(s.u, s.z, 0.9, '#ffd452', 4);
          if (e.hp <= 0) {
            e.defeated = true;
            this.defeatedCount += 1;
            this.carrots += e.rewardCarrots;
            this.xp +=
              e.kind === 'badger'
                ? 105
                : e.kind === 'brute'
                  ? 24
                  : e.kind === 'barrel'
                    ? 18
                    : e.kind === 'mole'
                      ? 14
                      : 8;
            this.emitBurst(
              e.u,
              e.z,
              e.kind === 'badger' ? 1.8 : 1.0,
              e.kind === 'barrel' ? '#7ef7ff' : '#ffe26a',
              e.kind === 'badger' ? 24 : 11,
            );
            if (e.kind === 'barrel') {
              this.squad = Math.min(80, this.squad + 2);
              this.peakSquad = Math.max(this.peakSquad, this.squad);
              this.syncVisualMembers(this.squad);
              bunnyAudio.playUnlock();
              this.emitFloat(
                e.u,
                e.z,
                1.7,
                `+${e.rewardCarrots} Carrots & +2 Bunnies!`,
                '#8ff7ff',
                1.08,
              );
            } else {
              this.emitFloat(
                e.u,
                e.z,
                e.kind === 'badger' ? 2.6 : 1.6,
                `+${e.rewardCarrots} Carrots`,
                '#fff082',
                e.kind === 'badger' ? 1.35 : 0.95,
              );
            }
            if (e.kind === 'badger') {
              bunnyAudio.playBrigadeVictory();
              this.shake = 0.55;
              this.showBanner(`STAGE ${this.stage} CLEARED! +${e.rewardCarrots} CARROTS`, 1.1);
              this.stageClearCooldown = 1.05;
              for (const other of this.enemies) other.defeated = true;
            } else if (e.kind !== 'barrel') {
              bunnyAudio.playPickup('carrot');
            }
          }
          break;
        }
      }
      if (!hit) activeShots.push(s);
    }
    this.shots = activeShots;

    // Update multiplier gates — check left & right portals independently based on actual touch
    const activeGates: GatePair[] = [];
    const applyGateOption = (chosen: GateOption, gateCenterU: number): boolean => {
      if (chosen.kind === 'add') {
        this.squad = Math.min(80, this.squad + chosen.value);
        bunnyAudio.playPickup('clover');
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#6de8ff', 12);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, `+${chosen.value} BUNNIES!`, '#8ff6ff', 1.15);
      } else if (chosen.kind === 'mul') {
        this.squad = Math.min(80, this.squad * chosen.value);
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#72f5ff', 16);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.1, 'x2 SQUAD!', '#9affff', 1.25);
      } else if (chosen.kind === 'fire') {
        this.fireBoostTimer = 5.5;
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#ffe066', 14);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, 'GOLDEN CARROTS!', '#ffe97d', 1.15);
      } else if (chosen.kind === 'subPct') {
        const lost = Math.max(2, Math.round((this.squad * chosen.value) / 100));
        this.squad = Math.max(0, this.squad - lost);
        this.shake = 0.42;
        bunnyAudio.playBrigadeHit();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.2, '#ff6d6d', 12);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, `-${lost} SQUAD!`, '#ff9494', 1.15);
      } else {
        this.squad = Math.max(0, this.squad - chosen.value);
        this.shake = 0.38;
        bunnyAudio.playBrigadeHit();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.2, '#ff6d6d', 10);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, `-${chosen.value} SQUAD`, '#ff9494', 1.1);
      }
      this.peakSquad = Math.max(this.peakSquad, this.squad);
      this.syncVisualMembers(this.squad);
      if (this.squad <= 0) {
        this.finishGame('defeat');
        return true;
      }
      return false;
    };

    let defeatedByGate = false;
    const gateSpeed = Math.min(0.36, 0.27 + (this.stage - 1) * 0.018);
    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      g.z += dt * gateSpeed;
      if (!defeatedByGate && g.z >= PLAYER_Z - 0.05 && g.z <= PLAYER_Z + 0.03) {
        const u = this.herdU;
        const sway = getGateSwayOffset(g, timeSec);
        const bunnyHalfU = 0.1;
        const touchesLeft = u - bunnyHalfU <= -0.15 + sway && u + bunnyHalfU >= -0.85 + sway;
        const touchesRight = u + bunnyHalfU >= 0.15 + sway && u - bunnyHalfU <= 0.85 + sway;

        if (!g.leftTriggered && touchesLeft) {
          g.leftTriggered = true;
          if (applyGateOption(g.left, -0.5 + sway)) {
            defeatedByGate = true;
          }
        }
        if (!defeatedByGate && !g.rightTriggered && touchesRight) {
          g.rightTriggered = true;
          if (applyGateOption(g.right, 0.5 + sway)) {
            defeatedByGate = true;
          }
        }
      }
      if (g.z < 1.12 && (!g.leftTriggered || !g.rightTriggered)) {
        activeGates.push(g);
      }
    }
    this.gates = activeGates;
    if (defeatedByGate) {
      return;
    }

    // Update enemies advancing down bridge
    const activeEnemies: EnemyEntity[] = [];
    let defeatedPlayer = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.defeated) continue;
      e.z += dt * e.speed;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.kind === 'badger') {
        const swaySpeed = 1.2 + (this.stage - 1) * 0.18;
        const swayAmp = Math.min(0.42, 0.26 + (this.stage - 1) * 0.035);
        e.u = Math.sin(timeSec * swaySpeed) * swayAmp;
      }

      if (e.z >= PLAYER_Z - 0.04) {
        if (e.kind === 'barrel') {
          continue;
        }
        const collideDist = e.kind === 'badger' ? 0.52 : e.kind === 'brute' ? 0.28 : 0.24;
        if (Math.abs(e.u - this.herdU) < collideDist || e.kind === 'badger') {
          const loss =
            e.kind === 'badger'
              ? this.squad
              : e.kind === 'brute'
                ? Math.max(4, Math.ceil(e.hp / 24) + this.stage)
                : Math.max(2, Math.ceil(e.hp / 24));
          this.squad = Math.max(0, this.squad - loss);
          this.syncVisualMembers(this.squad);
          this.shake = 0.45;
          bunnyAudio.playBrigadeHit();
          this.emitBurst(e.u, PLAYER_Z, 1.0, '#ff6c5c', 12);
          this.emitFloat(e.u, PLAYER_Z, 2.0, `-${loss} SQUAD!`, '#ff8c7a', 1.15);
          if (this.squad <= 0) {
            defeatedPlayer = true;
            break;
          }
          continue;
        }
      }
      if (e.z < 1.06) activeEnemies.push(e);
    }
    this.enemies = activeEnemies;
    if (defeatedPlayer) {
      this.finishGame('defeat');
      return;
    }

    // Age floating texts
    const activeFloats: BrigadeFloatText[] = [];
    for (let i = 0; i < this.floats.length; i++) {
      const fl = this.floats[i];
      fl.age += dt;
      fl.yOffset += 1.65 * dt;
      if (fl.age < fl.maxAge) activeFloats.push(fl);
    }
    this.floats = activeFloats;
  }
}
