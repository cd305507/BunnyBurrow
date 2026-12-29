import { bunnyAudio } from '../audio';
import {
  BrigadeUpgrades,
  BunnyAppearance,
  FUR_PALETTES,
  SCARF_PALETTES,
} from '../types';
import { BABY_BUNNIES } from '../worldData';
import {
  BossDefeatAnim,
  BossHazard,
  BossKind,
  BossWarningZone,
  BridgePickup,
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
  getBossKindForStage,
  getBossMeta,
  getGateSwayOffset,
  getStageDifficultyLabel,
  isBossKind,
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
  const hitsPerStep = Math.max(3, 3 + Math.floor(stage * 0.55));
  const addSmall = 2 + Math.min(4, stage);
  const addMid = 3 + Math.min(4, stage);
  const addBig = 4 + Math.min(5, stage);
  const positivePool: GateOption[] = [
    {
      kind: 'add',
      value: addSmall,
      labelTop: `+${addSmall}`,
      labelBottom: 'BUNNIES',
      positive: true,
      shootable: true,
      chargeHits: 0,
      hitsPerStep,
      hitFlash: 0,
    },
    {
      kind: 'add',
      value: addBig,
      labelTop: `+${addBig}`,
      labelBottom: 'BUNNIES',
      positive: true,
      shootable: true,
      chargeHits: 0,
      hitsPerStep,
      hitFlash: 0,
    },
    { kind: 'mul', value: 2, labelTop: 'x2', labelBottom: 'SQUAD', positive: true },
    { kind: 'fire', value: 1, labelTop: 'x2', labelBottom: 'TURBO FIRE', positive: true, special: true },
    { kind: 'spread', value: 1, labelTop: 'x3', labelBottom: 'FAN SHOT', positive: true, special: true },
    { kind: 'shield', value: 1, labelTop: '+1', labelBottom: 'SHIELD', positive: true, special: true },
    {
      kind: 'add',
      value: addMid,
      labelTop: `+${addMid}`,
      labelBottom: 'BUNNIES',
      positive: true,
      shootable: true,
      chargeHits: 0,
      hitsPerStep,
      hitFlash: 0,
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
      shootable: true,
      chargeHits: 0,
      hitsPerStep: Math.max(3, hitsPerStep - 1),
      hitFlash: 0,
    },
    {
      kind: 'sub',
      value: flatLoss + 2,
      labelTop: `-${flatLoss + 2}`,
      labelBottom: 'BRAMBLE',
      positive: false,
      shootable: true,
      chargeHits: 0,
      hitsPerStep: Math.max(3, hitsPerStep - 1),
      hitFlash: 0,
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
  const a: GateOption = { ...positivePool[aIdx] };
  let bIdx = (id * 3 + stage + 2) % positivePool.length;
  if (positivePool[bIdx].labelTop === a.labelTop && positivePool[bIdx].labelBottom === a.labelBottom) {
    bIdx = (id * 3 + stage + 3) % positivePool.length;
  }
  let b: GateOption = { ...positivePool[bIdx] };
  if (hasHazard) {
    b = { ...hazardPool[(id + stage) % hazardPool.length] };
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
  public spreadBoostTimer = 0;
  public shieldCharges = 0;
  public combo = 0;
  public bestCombo = 0;
  public comboTimer = 0;
  public feverCharge = 0; // 0..100
  public feverTimer = 0; // 0..6.0
  public readonly feverDuration = 6.0;
  public fireCooldown = 0;
  public nextId = 1;
  public waveTimer = 0;
  public waveCount = 0;
  public bossSpawned = false;
  public bossSummonTimer = 3.2;
  public bossGateTimer = 4.4;
  public stageClearCooldown = 0;

  public gates: GatePair[] = [];
  public pickups: BridgePickup[] = [];
  public enemies: EnemyEntity[] = [];
  public bossHazards: BossHazard[] = [];
  public shots: CarrotShot[] = [];
  public floats: BrigadeFloatText[] = [];
  public pendingBursts: BrigadeBurstEvent[] = [];
  public bossDefeatAnim: BossDefeatAnim | null = null;
  public bossWarningText: string | null = null;
  public bossWarningZone: BossWarningZone = {
    active: false,
    kind: 'badger',
    centerU: 0,
    halfWidthU: 0.25,
    zStart: 0.1,
    zEnd: PLAYER_Z + 0.04,
    progress: 0,
    isStriking: false,
    sweepDir: 0,
  };

  public bannerText: string | null = null;
  public bannerTimer = 0;
  public shake = 0;
  public endReason: 'victory' | 'defeat' = 'victory';
  public finalStats: BrigadeFinalStats;
  private nextFloatId = 1;
  private snailBonkCooldown = 0;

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

  public getComboMult(): number {
    if (this.combo >= 25) return 3;
    if (this.combo >= 14) return 2.5;
    if (this.combo >= 7) return 2;
    if (this.combo >= 3) return 1.5;
    return 1;
  }

  private addCombo(step = 1, feverGain = 6): void {
    this.combo += step;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.comboTimer = 3.4;
    if (this.feverTimer <= 0 && feverGain > 0) {
      const wasReady = this.feverCharge >= 100;
      this.feverCharge = Math.min(100, this.feverCharge + feverGain);
      if (!wasReady && this.feverCharge >= 100) {
        bunnyAudio.playUnlock();
        this.showBanner('FEVER SURGE READY! PRESS SPACE OR TAP!', 1.6);
        this.onStateChange?.();
      }
    }
  }

  public triggerFever(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.feverTimer > 0 || this.feverCharge < 100) return false;
    this.feverCharge = 0;
    this.feverTimer = this.feverDuration;
    this.shake = Math.max(this.shake, 0.34);
    bunnyAudio.playUnlock();
    this.emitBurst(this.herdU, PLAYER_Z - 0.04, 1.4, '#ffd94a', 22);
    this.emitFloat(this.herdU, PLAYER_Z - 0.04, 2.3, 'CARROT FEVER!', '#ffe86b', 1.35);
    this.showBanner('CARROT FEVER OVERDRIVE · 2X LOOT!', 1.55);
    this.onStateChange?.();
    return true;
  }

  private spawnPickupTrail(startU: number, endU: number, count: number, includeFeverGem = false): void {
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0.5 : i / (count - 1);
      const u = Math.max(-0.68, Math.min(0.68, startU + (endU - startU) * t));
      const isFever = includeFeverGem && i === Math.floor(count / 2);
      this.pickups.push({
        id: this.nextId++,
        kind: isFever ? 'fever' : 'carrot',
        u,
        z: 0.05 + i * 0.055,
        value: isFever ? 16 : 8 + this.stage * 2,
        phase: i * 0.75,
      });
    }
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
      spreadBoostTimer: this.spreadBoostTimer,
      shieldCharges: this.shieldCharges,
      combo: this.combo,
      feverCharge: this.feverCharge,
      feverTimer: this.feverTimer,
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
      bossHazards: this.bossHazards.map((h) => ({ ...h })),
      pickups: this.pickups.map((p) => ({ ...p })),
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
    this.spreadBoostTimer = snap.spreadBoostTimer ?? 0;
    this.shieldCharges = snap.shieldCharges ?? 0;
    this.combo = snap.combo ?? 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = this.combo > 0 ? 3.0 : 0;
    this.feverCharge = snap.feverCharge ?? 0;
    this.feverTimer = snap.feverTimer ?? 0;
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
    this.pickups = Array.isArray(snap.pickups) ? snap.pickups.map((p) => ({ ...p })) : [];
    // Backwards-compatible hydration for runs paused before the 4-boss update
    const resumedCycle = Math.floor(Math.max(0, snap.stage - 1) / STAGE_CHAPTERS.length);
    this.enemies = snap.enemies.map((raw) => {
      const e: EnemyEntity = { ...raw };
      if (isBossKind(e.kind)) {
        if (!e.bossPhase) {
          e.bossPhase = 'idle';
          e.bossTimer = 1.6;
          e.bossPhaseDuration = 1.6;
        }
        if (e.bossCycle === undefined) e.bossCycle = resumedCycle;
        if (e.bossAge === undefined) e.bossAge = 2.0;
        if (e.bossHomeZ === undefined) e.bossHomeZ = Math.min(0.45, e.z);
        if (e.bossActionDir === undefined) e.bossActionDir = 1;
      }
      return e;
    });
    this.bossHazards = Array.isArray(snap.bossHazards)
      ? snap.bossHazards.map((h) => ({ ...h }))
      : [];
    this.bossDefeatAnim = null;
    this.bossWarningText = null;
    this.bossWarningZone.active = false;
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
    this.spreadBoostTimer = 0;
    this.shieldCharges = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.fireCooldown = 0.08;
    this.waveTimer = 0.78;
    this.waveCount = 0;
    this.bossSpawned = false;
    this.bossSummonTimer = Math.max(2.0, 3.4 - safeStage * 0.22);
    this.bossGateTimer = 4.4;
    this.stageClearCooldown = 0;

    const stageMult = 1 + (safeStage - 1) * 0.58 + Math.pow(safeStage - 1, 1.55) * 0.34;
    const squadPowerScale = 1 + Math.max(0, launchSquad - 8) * 0.032;
    const initGnomeHp = Math.round(78 * stageMult * squadPowerScale);

    this.gates = [createGatePair(this.nextId++, safeStage, 0)];
    this.pickups = [];
    this.spawnPickupTrail(-0.36, 0.36, 3, false);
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
    this.bossHazards = [];
    this.bossDefeatAnim = null;
    this.bossWarningText = null;
    this.bossWarningZone.active = false;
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
    this.bossHazards = [];
    this.pickups = [];
    this.bossDefeatAnim = null;
    this.bossWarningText = null;
    this.bossWarningZone.active = false;
    this.gates = [];
    this.combo = 0;
    this.comboTimer = 0;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.shieldCharges = 0;
    this.spreadBoostTimer = 0;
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
      bestCombo: this.bestCombo,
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
      if (!e.defeated && isBossKind(e.kind)) return e;
    }
    return null;
  }

  private consumeShieldIfAvailable(u: number): boolean {
    if (this.shieldCharges <= 0) return false;
    this.shieldCharges -= 1;
    this.shake = Math.max(this.shake, 0.24);
    bunnyAudio.playUnlock();
    this.emitBurst(u, PLAYER_Z - 0.02, 1.1, '#52f7c5', 16);
    this.emitFloat(u, PLAYER_Z - 0.02, 2.1, 'SHIELD BLOCKED!', '#6effd8', 1.2);
    return true;
  }

  private applyAvoidableBossHit(u: number, label: string, color: string): boolean {
    if (this.consumeShieldIfAvailable(u)) {
      return false;
    }
    const loss = Math.max(2, Math.min(Math.max(3, Math.round(this.squad * 0.24)), 6 + this.stage));
    this.squad = Math.max(0, this.squad - loss);
    this.combo = 0;
    this.comboTimer = 0;
    this.syncVisualMembers(this.squad);
    this.shake = 0.42;
    bunnyAudio.playBrigadeHit();
    this.emitBurst(u, PLAYER_Z, 1.0, color, 12);
    this.emitFloat(u, PLAYER_Z, 2.0, `${label} -${loss}`, color, 1.15);
    return this.squad <= 0;
  }

  private updateBossBehavior(
    e: EnemyEntity,
    dt: number,
    timeSec: number,
  ): { hitDefeat: boolean; advanceNormal: boolean } {
    const kind = e.kind as BossKind;
    const cycle = e.bossCycle ?? Math.floor(Math.max(0, this.stage - 1) / STAGE_CHAPTERS.length);
    e.bossCycle = cycle;
    e.bossAge = (e.bossAge ?? 0) + dt;
    if (!e.bossPhase) {
      e.bossPhase = 'idle';
      e.bossTimer = 1.6;
      e.bossPhaseDuration = 1.6;
    }
    if (e.bossHomeZ === undefined) e.bossHomeZ = Math.min(0.45, e.z);
    if (e.bossActionDir === undefined) e.bossActionDir = 1;

    // 1. Unique Entrance Phase (all 4 bosses)
    if (e.bossPhase === 'entrance') {
      e.bossTimer = Math.max(0, (e.bossTimer ?? 0.9) - dt);
      e.u = 0;
      if (e.bossTimer <= 0) {
        e.bossPhase = 'idle';
        const firstIdle = Math.max(0.45, 0.7 - cycle * 0.12);
        e.bossTimer = firstIdle;
        e.bossPhaseDuration = firstIdle;
        e.bossHomeZ = e.z;
      }
      return { hitDefeat: false, advanceNormal: false };
    }

    // 2. Boss Badger (Clover Brook Bridge) — Classic sway + telegraphed cute Belly-Stomp Shockwave
    if (kind === 'badger') {
      const swaySpeed = 1.2 + (this.stage - 1) * 0.18;
      const swayAmp = Math.min(0.42, 0.26 + (this.stage - 1) * 0.035);
      e.bossTimer = (e.bossTimer ?? 2.2) - dt;

      if (e.bossPhase === 'idle') {
        e.u = Math.sin(timeSec * swaySpeed) * swayAmp;
        e.z += dt * e.speed;
        if (e.bossTimer <= 0 && e.z < PLAYER_Z - 0.18) {
          const warnDur = Math.max(0.82, 1.15 - cycle * 0.12);
          const warnU = Math.max(-0.48, Math.min(0.48, this.herdU));
          e.bossPhase = 'warning';
          e.bossTimer = warnDur;
          e.bossPhaseDuration = warnDur;
          e.bossWarnU = warnU;
          e.bossWarnHalfWidth = 0.26;
          e.bossSubMovesLeft = cycle >= 1 ? 1 : 0;
          bunnyAudio.playInteract();
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'warning') {
        const warnU = e.bossWarnU ?? 0;
        e.u += (warnU - e.u) * Math.min(1, dt * 6);
        e.z += dt * e.speed * 0.25;
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 1.1);
        const prog = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        this.bossWarningText = warnU > 0.15 ? 'BADGER STOMP! STEER LEFT!' : warnU < -0.15 ? 'BADGER STOMP! STEER RIGHT!' : 'BADGER STOMP! STEER TO SIDE!';
        this.bossWarningZone = {
          active: true,
          kind: 'badger',
          centerU: warnU,
          halfWidthU: e.bossWarnHalfWidth ?? 0.26,
          zStart: e.z,
          zEnd: PLAYER_Z + 0.04,
          progress: prog,
          isStriking: false,
          sweepDir: 0,
        };
        if (e.bossTimer <= 0) {
          e.bossPhase = 'action';
          e.bossTimer = 0.45;
          e.bossPhaseDuration = 0.45;
          this.shake = Math.max(this.shake, 0.26);
          bunnyAudio.playHop(true);
          this.emitBurst(warnU, e.z + 0.04, 0.4, '#ffd966', 10);
          this.bossHazards.push({
            id: this.nextId++,
            kind: 'shock',
            u: warnU,
            z: e.z + 0.05,
            vz: 0.62 + cycle * 0.08,
            radiusU: 0.24,
            phase: 0,
          });
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'action') {
        e.z += dt * e.speed * 0.2;
        if (e.bossTimer <= 0) {
          if ((e.bossSubMovesLeft ?? 0) > 0 && e.z < PLAYER_Z - 0.2) {
            e.bossSubMovesLeft = (e.bossSubMovesLeft ?? 1) - 1;
            const prevU = e.bossWarnU ?? 0;
            const nextU = prevU >= 0 ? Math.max(-0.48, prevU - 0.56) : Math.min(0.48, prevU + 0.56);
            const warnDur = Math.max(0.76, 0.96 - cycle * 0.08);
            e.bossPhase = 'warning';
            e.bossTimer = warnDur;
            e.bossPhaseDuration = warnDur;
            e.bossWarnU = nextU;
            e.bossWarnHalfWidth = 0.26;
          } else {
            const idleDur = Math.max(1.75, 2.75 - cycle * 0.35);
            e.bossPhase = 'idle';
            e.bossTimer = idleDur;
            e.bossPhaseDuration = idleDur;
          }
        }
        return { hitDefeat: false, advanceNormal: false };
      }
    }

    // 3. Grumpy Goose (Blossom Crossing) — Sweeps side to side across a warned lane, leaving an open safe side!
    if (kind === 'goose') {
      e.bossTimer = (e.bossTimer ?? 2.0) - dt;

      if (e.bossPhase === 'idle') {
        e.z += dt * e.speed;
        e.u = Math.sin(timeSec * (1.8 + cycle * 0.25)) * 0.44;
        if (e.bossTimer <= 0 && e.z < PLAYER_Z - 0.16) {
          const dir = (e.bossActionDir ?? 1) * -1;
          e.bossActionDir = dir;
          // Sweep covers one side + center (width ~0.92 U), leaving the far opposite lane (0.56 U wide!) completely safe!
          const warnCenterU = dir > 0 ? -0.28 : 0.28;
          const warnDur = Math.max(0.84, 1.2 - cycle * 0.13);
          e.bossPhase = 'warning';
          e.bossTimer = warnDur;
          e.bossPhaseDuration = warnDur;
          e.bossWarnU = warnCenterU;
          e.bossWarnHalfWidth = 0.44;
          e.bossStartU = dir > 0 ? -0.7 : 0.7;
          e.bossTargetU = dir > 0 ? 0.16 : -0.16;
          e.bossHomeZ = e.z;
          e.bossHitDealt = false;
          e.bossSubMovesLeft = cycle >= 1 ? 1 : 0;
          bunnyAudio.playInteract();
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'warning') {
        const startU = e.bossStartU ?? -0.7;
        e.u += (startU - e.u) * Math.min(1, dt * 7);
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 1.2);
        const prog = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        const dir = e.bossActionDir ?? 1;
        this.bossWarningText = dir > 0 ? 'GRUMPY GOOSE SWEEP! STEER RIGHT!' : 'GRUMPY GOOSE SWEEP! STEER LEFT!';
        this.bossWarningZone = {
          active: true,
          kind: 'goose',
          centerU: e.bossWarnU ?? -0.28,
          halfWidthU: e.bossWarnHalfWidth ?? 0.44,
          zStart: e.z,
          zEnd: PLAYER_Z + 0.04,
          progress: prog,
          isStriking: false,
          sweepDir: dir,
        };
        if (e.bossTimer <= 0) {
          const sweepDur = Math.max(0.72, 0.96 - cycle * 0.08);
          e.bossPhase = 'action';
          e.bossTimer = sweepDur;
          e.bossPhaseDuration = sweepDur;
          e.bossHitDealt = false;
          bunnyAudio.playHop(true);
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'action') {
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 0.9);
        const t = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        const dir = e.bossActionDir ?? 1;
        const startU = e.bossStartU ?? -0.7;
        const targetU = e.bossTargetU ?? 0.16;
        const homeZ = e.bossHomeZ ?? 0.25;
        // Goose swoops out to player depth mid-sweep while gliding sideways across the warned half, then pulls back!
        const arcZ = Math.sin(t * Math.PI);
        e.u = startU + (targetU - startU) * t;
        e.z = homeZ + (PLAYER_Z - 0.02 - homeZ) * arcZ;

        this.bossWarningText = dir > 0 ? 'GOOSE SWEEPING! STAY RIGHT!' : 'GOOSE SWEEPING! STAY LEFT!';
        this.bossWarningZone = {
          active: true,
          kind: 'goose',
          centerU: e.bossWarnU ?? -0.28,
          halfWidthU: e.bossWarnHalfWidth ?? 0.44,
          zStart: homeZ,
          zEnd: PLAYER_Z + 0.04,
          progress: 1,
          isStriking: true,
          sweepDir: dir,
        };

        // Check avoidable sweep hit only when Goose skims player depth inside the warned zone
        if (!e.bossHitDealt && t > 0.34 && t < 0.72) {
          const warnU = e.bossWarnU ?? 0;
          const halfW = e.bossWarnHalfWidth ?? 0.44;
          if (Math.abs(this.herdU - warnU) < halfW - 0.04) {
            e.bossHitDealt = true;
            if (this.applyAvoidableBossHit(this.herdU, 'HONK!', '#ffae63')) {
              return { hitDefeat: true, advanceNormal: false };
            }
          }
        }

        if (e.bossTimer <= 0) {
          e.z = Math.min(PLAYER_Z - 0.14, homeZ + 0.03);
          e.bossHomeZ = e.z;
          if ((e.bossSubMovesLeft ?? 0) > 0 && e.z < PLAYER_Z - 0.2) {
            // Repeat-visit double sweep: flip to opposite side with fresh telegraph!
            e.bossSubMovesLeft = (e.bossSubMovesLeft ?? 1) - 1;
            const nextDir = dir * -1;
            e.bossActionDir = nextDir;
            const warnDur = Math.max(0.78, 0.98 - cycle * 0.08);
            e.bossPhase = 'warning';
            e.bossTimer = warnDur;
            e.bossPhaseDuration = warnDur;
            e.bossWarnU = nextDir > 0 ? -0.28 : 0.28;
            e.bossWarnHalfWidth = 0.44;
            e.bossStartU = nextDir > 0 ? -0.7 : 0.7;
            e.bossTargetU = nextDir > 0 ? 0.16 : -0.16;
            e.bossHitDealt = false;
          } else {
            const idleDur = Math.max(1.55, 2.35 - cycle * 0.3);
            e.bossPhase = 'idle';
            e.bossTimer = idleDur;
            e.bossPhaseDuration = idleDur;
          }
        }
        return { hitDefeat: false, advanceNormal: false };
      }
    }

    // 4. Giant Snail (Mushroom Causeway) — Hides in glossy shell (bonking shots + rolling avoidable slime orbs), then opens up!
    if (kind === 'snail') {
      e.bossTimer = (e.bossTimer ?? 2.2) - dt;

      if (e.bossPhase === 'idle') {
        e.bossShelled = false;
        e.bossOpened = false;
        e.z += dt * e.speed;
        e.u = Math.sin(timeSec * 0.95) * 0.3;
        if (e.bossTimer <= 0 && e.z < PLAYER_Z - 0.16) {
          const warnDur = Math.max(0.78, 1.05 - cycle * 0.1);
          const slimeU = Math.max(-0.5, Math.min(0.5, this.herdU));
          e.bossPhase = 'warning';
          e.bossTimer = warnDur;
          e.bossPhaseDuration = warnDur;
          e.bossWarnU = slimeU;
          e.bossWarnHalfWidth = 0.24;
          e.bossSubMovesLeft = cycle >= 1 ? 1 : 0;
          bunnyAudio.playInteract();
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'warning') {
        e.z += dt * e.speed * 0.3;
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 1.05);
        const prog = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        const warnU = e.bossWarnU ?? 0;
        this.bossWarningText = 'SNAIL HIDING IN SHELL! DODGE SLIME!';
        this.bossWarningZone = {
          active: true,
          kind: 'snail',
          centerU: warnU,
          halfWidthU: e.bossWarnHalfWidth ?? 0.24,
          zStart: e.z,
          zEnd: PLAYER_Z + 0.04,
          progress: prog,
          isStriking: false,
          sweepDir: 0,
        };
        if (e.bossTimer <= 0) {
          const shellDur = 2.3 + Math.min(0.45, cycle * 0.15);
          e.bossPhase = 'action';
          e.bossTimer = shellDur;
          e.bossPhaseDuration = shellDur;
          e.bossShelled = true;
          e.bossOpened = false;
          e.bossHitDealt = false;
          this.emitBurst(e.u, e.z, 1.4, '#a7f3d0', 10);
          this.bossHazards.push({
            id: this.nextId++,
            kind: 'slime',
            u: warnU,
            z: e.z + 0.06,
            vz: 0.48 + cycle * 0.07,
            radiusU: 0.21,
            phase: Math.random() * 6,
          });
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'action') {
        // Shelled! Advances gently, carrots bonk off shell, repeat visits launch one extra staggered slime orb!
        e.bossShelled = true;
        e.z += dt * e.speed * 0.45;
        this.bossWarningText = 'SHELL ARMOR UP! WAIT FOR IT TO OPEN!';
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 2.3);
        const elapsed = dur - e.bossTimer;

        if ((e.bossSubMovesLeft ?? 0) > 0 && elapsed >= dur * 0.45) {
          e.bossSubMovesLeft = 0;
          const prevU = e.bossWarnU ?? 0;
          const altU = prevU >= 0 ? Math.max(-0.52, prevU - 0.58) : Math.min(0.52, prevU + 0.58);
          this.bossHazards.push({
            id: this.nextId++,
            kind: 'slime',
            u: altU,
            z: e.z + 0.06,
            vz: 0.5 + cycle * 0.07,
            radiusU: 0.21,
            phase: Math.random() * 6,
          });
        }

        if (e.bossTimer <= 0) {
          const openDur = Math.max(2.3, 3.0 - cycle * 0.22);
          e.bossPhase = 'recover';
          e.bossTimer = openDur;
          e.bossPhaseDuration = openDur;
          e.bossShelled = false;
          e.bossOpened = true;
          bunnyAudio.playUnlock();
          this.emitBurst(e.u, e.z, 1.8, '#fef08a', 12);
          this.emitFloat(e.u, e.z, 2.7, 'OPENED UP!', '#fef08a', 1.2);
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'recover') {
        e.bossShelled = false;
        e.bossOpened = true;
        e.z += dt * e.speed * 0.65;
        this.bossWarningText = 'SNAIL OPENED UP! BLAST IT!';
        if (e.bossTimer <= 0) {
          e.bossOpened = false;
          const idleDur = Math.max(1.5, 2.15 - cycle * 0.25);
          e.bossPhase = 'idle';
          e.bossTimer = idleDur;
          e.bossPhaseDuration = idleDur;
        }
        return { hitDefeat: false, advanceNormal: false };
      }
    }

    // 5. Sleepy Owl (Starlight Viaduct) — Swoops fast down a warned lane on the bridge, then loops back up!
    if (kind === 'owl') {
      e.bossTimer = (e.bossTimer ?? 2.1) - dt;

      if (e.bossPhase === 'idle') {
        e.z += dt * e.speed * 0.88;
        e.bossHomeZ = e.z;
        e.u = Math.sin(timeSec * (1.35 + cycle * 0.22)) * 0.42;
        if (e.bossTimer <= 0 && e.z < PLAYER_Z - 0.16) {
          const warnDur = Math.max(0.82, 1.18 - cycle * 0.12);
          const swoopU = Math.max(-0.5, Math.min(0.5, this.herdU));
          e.bossPhase = 'warning';
          e.bossTimer = warnDur;
          e.bossPhaseDuration = warnDur;
          e.bossWarnU = swoopU;
          e.bossWarnHalfWidth = 0.27;
          e.bossHomeZ = e.z;
          e.bossHitDealt = false;
          e.bossSubMovesLeft = cycle >= 1 ? 1 : 0;
          bunnyAudio.playInteract();
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'warning') {
        const swoopU = e.bossWarnU ?? 0;
        e.u += (swoopU - e.u) * Math.min(1, dt * 6.5);
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 1.18);
        const prog = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        this.bossWarningText =
          swoopU > 0.14
            ? 'SLEEPY OWL SWOOP! STEER LEFT!'
            : swoopU < -0.14
              ? 'SLEEPY OWL SWOOP! STEER RIGHT!'
              : 'SLEEPY OWL SWOOP! STEER TO SIDE!';
        this.bossWarningZone = {
          active: true,
          kind: 'owl',
          centerU: swoopU,
          halfWidthU: e.bossWarnHalfWidth ?? 0.27,
          zStart: e.z,
          zEnd: PLAYER_Z + 0.06,
          progress: prog,
          isStriking: false,
          sweepDir: 0,
        };
        if (e.bossTimer <= 0) {
          const swoopDur = Math.max(0.88, 1.16 - cycle * 0.1);
          e.bossPhase = 'action';
          e.bossTimer = swoopDur;
          e.bossPhaseDuration = swoopDur;
          e.bossHitDealt = false;
          bunnyAudio.playHop(true);
        }
        return { hitDefeat: false, advanceNormal: false };
      }

      if (e.bossPhase === 'action') {
        const dur = Math.max(0.01, e.bossPhaseDuration ?? 1.16);
        const t = Math.max(0, Math.min(1, 1 - e.bossTimer / dur));
        const swoopU = e.bossWarnU ?? 0;
        const homeZ = e.bossHomeZ ?? 0.2;
        e.u = swoopU;
        // Dive down fast along the locked lane to player Z, then swoop smoothly back up!
        const diveArc = Math.sin(t * Math.PI);
        e.z = homeZ + (PLAYER_Z + 0.03 - homeZ) * diveArc;

        this.bossWarningText = 'OWL SWOOPING! STAY OUT OF LANE!';
        this.bossWarningZone = {
          active: true,
          kind: 'owl',
          centerU: swoopU,
          halfWidthU: e.bossWarnHalfWidth ?? 0.27,
          zStart: homeZ,
          zEnd: PLAYER_Z + 0.06,
          progress: 1,
          isStriking: true,
          sweepDir: 0,
        };

        if (!e.bossHitDealt && t > 0.38 && t < 0.68) {
          if (Math.abs(this.herdU - swoopU) < (e.bossWarnHalfWidth ?? 0.27) - 0.02) {
            e.bossHitDealt = true;
            if (this.applyAvoidableBossHit(this.herdU, 'SWOOP!', '#c4b5fd')) {
              return { hitDefeat: true, advanceNormal: false };
            }
          }
        }

        if (e.bossTimer <= 0) {
          e.z = Math.min(PLAYER_Z - 0.14, homeZ + 0.03);
          e.bossHomeZ = e.z;
          if ((e.bossSubMovesLeft ?? 0) > 0 && e.z < PLAYER_Z - 0.2) {
            // Repeat-visit double swoop: aim at a fresh shifted lane!
            e.bossSubMovesLeft = (e.bossSubMovesLeft ?? 1) - 1;
            const nextU = swoopU >= 0 ? Math.max(-0.5, swoopU - 0.58) : Math.min(0.5, swoopU + 0.58);
            const warnDur = Math.max(0.76, 0.96 - cycle * 0.08);
            e.bossPhase = 'warning';
            e.bossTimer = warnDur;
            e.bossPhaseDuration = warnDur;
            e.bossWarnU = nextU;
            e.bossWarnHalfWidth = 0.27;
            e.bossHitDealt = false;
          } else {
            const idleDur = Math.max(1.5, 2.25 - cycle * 0.28);
            e.bossPhase = 'idle';
            e.bossTimer = idleDur;
            e.bossPhaseDuration = idleDur;
          }
        }
        return { hitDefeat: false, advanceNormal: false };
      }
    }

    return { hitDefeat: false, advanceNormal: true };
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

    const speedBoost = this.feverTimer > 0 ? 1.25 : 1;
    this.scroll += dt * (this.bossSpawned ? 0.34 : 0.82) * speedBoost;
    if (!this.bossSpawned && this.stageClearCooldown <= 0) {
      this.stageDist += dt * 8.1;
    }
    if (this.fireBoostTimer > 0) {
      this.fireBoostTimer = Math.max(0, this.fireBoostTimer - dt);
    }
    if (this.spreadBoostTimer > 0) {
      this.spreadBoostTimer = Math.max(0, this.spreadBoostTimer - dt);
    }
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 0;
      }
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

    if (this.snailBonkCooldown > 0) {
      this.snailBonkCooldown = Math.max(0, this.snailBonkCooldown - dt);
    }
    if (this.bossDefeatAnim) {
      this.bossDefeatAnim.age += dt;
      if (this.bossDefeatAnim.age >= this.bossDefeatAnim.duration) {
        this.bossDefeatAnim = null;
      }
    }
    this.bossWarningText = null;
    this.bossWarningZone.active = false;

    // Stage clear transition timer (1.05s breather)
    if (this.stageClearCooldown > 0) {
      this.stageClearCooldown -= dt;
      if (this.stageClearCooldown <= 0) {
        this.stage += 1;
        this.stageDist = 0;
        this.bossSpawned = false;
        this.bossHazards = [];
        this.bossDefeatAnim = null;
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

      // Spawn waves & Stage World Boss (same HP & rewards as Boss Badger!)
      if (!this.bossSpawned && this.stageDist >= STAGE_LENGTH) {
        this.bossSpawned = true;
        this.bossSummonTimer = Math.max(2.1, 3.3 - st * 0.22);
        this.bossGateTimer = 4.0;
        const bossKind = getBossKindForStage(st);
        const bossMeta = getBossMeta(bossKind);
        const bossCycle = Math.floor(Math.max(0, st - 1) / STAGE_CHAPTERS.length);
        const bossHp = Math.round(920 * hpScale);
        this.enemies.push({
          id: this.nextId++,
          kind: bossKind,
          u: 0,
          z: 0.08,
          hp: bossHp,
          maxHp: bossHp,
          hitFlash: 0,
          phase: 0,
          defeated: false,
          rewardCarrots: 170 + st * 90,
          speed: Math.min(0.082, 0.056 + (st - 1) * 0.006),
          bossPhase: 'entrance',
          bossTimer: 0.9,
          bossPhaseDuration: 0.9,
          bossHomeZ: 0.08,
          bossActionDir: 1,
          bossCycle,
          bossAge: 0,
          bossShelled: false,
          bossOpened: false,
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
        const repeatTag = bossCycle >= 1 ? ' (ENCORE!)' : '';
        this.showBanner(`${bossMeta.name.toUpperCase()}${repeatTag} · STAGE ${st}!`, 1.5);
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
            if (this.waveCount % 2 === 1) {
              const startU = this.waveCount % 4 === 1 ? -0.5 : 0.5;
              this.spawnPickupTrail(startU, -startU * 0.6, 3, true);
            }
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
            this.spawnPickupTrail(-0.42, 0.42, 4, false);
            this.waveTimer = baseCadence * 1.05;
          }
        }
      }
    }

    // Auto-fire carrot volleys from the herd (enhanced by Turbo Fire, Triple Fan Shot & Carrot Fever!)
    this.fireCooldown -= dt;
    const isFever = this.feverTimer > 0;
    const hasSpread = this.spreadBoostTimer > 0 || isFever;
    const volleyMult = Math.max(0.58, 1 - this.upgrades.volley * 0.085);
    const powerMult = 1 + this.upgrades.power * 0.2;
    const baseRate = isFever ? 0.115 : this.fireBoostTimer > 0 ? 0.145 : 0.22;
    const volleyInterval =
      Math.max(0.075, baseRate - Math.min(0.075, this.squad * 0.0018)) * volleyMult;
    if (this.fireCooldown <= 0) {
      this.fireCooldown = volleyInterval;
      const baseStreams = Math.min(5, 1 + Math.floor(Math.sqrt(this.squad) * 0.62));
      const streams = Math.min(7, baseStreams + (hasSpread ? 2 : 0));
      const damagePerCarrot =
        (6.5 + Math.min(20, Math.sqrt(this.squad) * 3.1)) *
        powerMult *
        (isFever ? 1.55 : this.fireBoostTimer > 0 ? 1.45 : 1);
      const isGolden = isFever || this.fireBoostTimer > 0 || this.upgrades.power >= 3;
      for (let i = 0; i < streams; i++) {
        const frac = streams === 1 ? 0 : (i / (streams - 1) - 0.5) * 2;
        const spreadU = frac * Math.min(hasSpread ? 0.36 : 0.29, 0.085 + streams * 0.038);
        this.shots.push({
          u: Math.max(-0.78, Math.min(0.78, this.herdU + spreadU)),
          z: PLAYER_Z - 0.06,
          vu: frac * (hasSpread ? 0.145 : 0.055),
          vz: isFever ? -1.32 : -1.18,
          damage: damagePerCarrot,
          golden: isGolden,
        });
      }
    }

    // Update carrot projectiles -> hit enemies OR charge shootable gates!
    const activeShots: CarrotShot[] = [];
    const comboMult = this.getComboMult();
    const feverLootMult = isFever ? 2 : 1;

    const tryChargeGateOption = (
      opt: GateOption,
      gateCenterU: number,
      gateZ: number,
      shotGolden: boolean,
    ) => {
      if (!opt.shootable || !opt.hitsPerStep) return;
      opt.hitFlash = 0.13;
      opt.chargeHits = (opt.chargeHits ?? 0) + (shotGolden ? 1.4 : 1);
      this.emitBurst(gateCenterU, gateZ, 1.35, opt.positive ? '#ffe26a' : '#7ef7a8', 3);
      if (opt.chargeHits >= opt.hitsPerStep) {
        opt.chargeHits = 0;
        if (opt.kind === 'sub') {
          opt.value -= 1;
          if (opt.value <= 0) {
            // FLIPPED RED HAZARD INTO GREEN CLOVER GATE!
            opt.kind = 'add';
            opt.value = 1;
            opt.positive = true;
            opt.labelTop = '+1';
            opt.labelBottom = 'BUNNIES';
            bunnyAudio.playUnlock();
            this.addCombo(1, 10);
            this.emitBurst(gateCenterU, gateZ, 1.5, '#58f7c5', 14);
            this.emitFloat(gateCenterU, gateZ, 2.35, 'FLIPPED +1!', '#7ef7c8', 1.2);
          } else {
            opt.labelTop = `-${opt.value}`;
            bunnyAudio.playPickup('carrot');
            this.emitBurst(gateCenterU, gateZ, 1.4, '#ffaa70', 6);
          }
        } else if (opt.kind === 'add' && opt.value < 15) {
          opt.value += 1;
          opt.labelTop = `+${opt.value}`;
          bunnyAudio.playPickup('carrot');
          this.emitBurst(gateCenterU, gateZ, 1.45, '#ffe066', 7);
          this.emitFloat(gateCenterU, gateZ, 2.25, `${opt.labelTop} UP!`, '#ffe97d', 1.0);
        }
      }
    };

    for (let i = 0; i < this.shots.length; i++) {
      const s = this.shots[i];
      s.u += s.vu * dt;
      s.z += s.vz * dt;
      if (s.z < 0.02) continue;

      let hit = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (e.defeated) continue;
        const bossEnemy = isBossKind(e.kind);
        const hitU =
          bossEnemy
            ? 0.34
            : e.kind === 'brute'
              ? 0.22
              : e.kind === 'mole' || e.kind === 'barrel'
                ? 0.2
                : 0.16;
        const hitZ = bossEnemy ? 0.095 : 0.068;
        if (Math.abs(s.u - e.u) < hitU && Math.abs(s.z - e.z) < hitZ) {
          hit = true;
          let dealtDamage = s.damage;
          if (e.kind === 'snail' && e.bossShelled) {
            dealtDamage = s.damage * 0.18;
            this.emitBurst(s.u, s.z, 1.0, '#d9f99d', 3);
            if (this.snailBonkCooldown <= 0) {
              this.snailBonkCooldown = 0.42;
              this.emitFloat(e.u, e.z, 2.3, 'BONK!', '#e2f5b8', 0.92);
            }
          } else {
            if (e.kind === 'snail' && e.bossOpened) {
              dealtDamage = s.damage * 1.45;
            }
            this.emitBurst(s.u, s.z, 0.9, '#ffd452', 4);
          }
          e.hp -= dealtDamage;
          e.hitFlash = 0.11;
          if (e.hp <= 0) {
            e.defeated = true;
            this.defeatedCount += 1;
            const gainedCarrots = Math.round(e.rewardCarrots * comboMult * feverLootMult);
            this.carrots += gainedCarrots;
            this.xp += Math.round(
              (bossEnemy
                ? 105
                : e.kind === 'brute'
                  ? 24
                  : e.kind === 'barrel'
                    ? 18
                    : e.kind === 'mole'
                      ? 14
                      : 8) * Math.min(2, comboMult),
            );
            this.addCombo(1, bossEnemy ? 35 : e.kind === 'brute' ? 12 : e.kind === 'barrel' ? 14 : 6);
            this.emitBurst(
              e.u,
              e.z,
              bossEnemy ? 1.8 : 1.0,
              e.kind === 'barrel' ? '#7ef7ff' : '#ffe26a',
              bossEnemy ? 24 : 11,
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
                `+${gainedCarrots} & +2 BUNNIES!`,
                '#8ff7ff',
                1.08,
              );
            } else {
              this.emitFloat(
                e.u,
                e.z,
                bossEnemy ? 2.6 : 1.6,
                `+${gainedCarrots}`,
                '#fff082',
                bossEnemy ? 1.35 : 0.95,
              );
            }
            if (bossEnemy) {
              bunnyAudio.playBrigadeVictory();
              this.shake = 0.55;
              this.bossHazards = [];
              this.bossWarningText = null;
              this.bossWarningZone.active = false;
              this.bossDefeatAnim = {
                kind: e.kind as BossKind,
                u: e.u,
                z: e.z,
                age: 0,
                duration: 1.05,
              };
              this.showBanner(`STAGE ${this.stage} CLEARED! +${gainedCarrots} CARROTS`, 1.1);
              this.stageClearCooldown = 1.05;
              for (const other of this.enemies) other.defeated = true;
            } else if (e.kind !== 'barrel') {
              bunnyAudio.playPickup('carrot');
            }
          }
          break;
        }
      }

      // If shot didn't hit an enemy, check shootable gates so players can power up or flip gates!
      if (!hit) {
        for (let gIdx = 0; gIdx < this.gates.length; gIdx++) {
          const g = this.gates[gIdx];
          if (g.z < 0.08 || g.z > 0.78) continue;
          if (Math.abs(s.z - g.z) > 0.05) continue;
          const sway = getGateSwayOffset(g, timeSec);
          if (!g.leftTriggered && g.left.shootable && s.u >= -0.88 + sway && s.u <= -0.1 + sway) {
            hit = true;
            tryChargeGateOption(g.left, -0.5 + sway, g.z, s.golden);
            break;
          }
          if (!g.rightTriggered && g.right.shootable && s.u >= 0.1 + sway && s.u <= 0.88 + sway) {
            hit = true;
            tryChargeGateOption(g.right, 0.5 + sway, g.z, s.golden);
            break;
          }
        }
      }

      if (!hit) activeShots.push(s);
    }
    this.shots = activeShots;

    // Update collectible bridge carrot & fever gems
    const activePickups: BridgePickup[] = [];
    const pickupSpeed = Math.min(0.36, 0.27 + (this.stage - 1) * 0.018);
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (p.collected) continue;
      p.z += dt * pickupSpeed;
      if (p.z >= PLAYER_Z - 0.06 && p.z <= PLAYER_Z + 0.06 && Math.abs(this.herdU - p.u) < 0.24) {
        p.collected = true;
        const gained = Math.round(p.value * comboMult * feverLootMult);
        this.carrots += gained;
        this.addCombo(1, p.kind === 'fever' ? 18 : 8);
        bunnyAudio.playPickup(p.kind === 'fever' ? 'clover' : 'carrot');
        this.emitBurst(p.u, PLAYER_Z - 0.02, 0.9, p.kind === 'fever' ? '#54f2ff' : '#ffd54a', 8);
        this.emitFloat(
          p.u,
          PLAYER_Z - 0.02,
          1.7,
          p.kind === 'fever' ? `+${gained} FEVER!` : `+${gained}`,
          p.kind === 'fever' ? '#70f6ff' : '#ffe678',
          1.0,
        );
        continue;
      }
      if (p.z < 1.06) activePickups.push(p);
    }
    this.pickups = activePickups;

    // Update multiplier gates — check left & right portals independently based on actual touch
    const activeGates: GatePair[] = [];
    const applyGateOption = (chosen: GateOption, gateCenterU: number): boolean => {
      if (chosen.kind === 'add') {
        this.squad = Math.min(80, this.squad + chosen.value);
        this.addCombo(1, 9);
        bunnyAudio.playPickup('clover');
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#6de8ff', 12);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, `+${chosen.value} BUNNIES!`, '#8ff6ff', 1.15);
      } else if (chosen.kind === 'mul') {
        this.squad = Math.min(80, this.squad * chosen.value);
        this.addCombo(2, 12);
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#72f5ff', 16);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.1, 'x2 SQUAD!', '#9affff', 1.25);
      } else if (chosen.kind === 'fire') {
        this.fireBoostTimer = 6.0;
        this.addCombo(1, 12);
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#ffe066', 14);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, 'TURBO CARROTS!', '#ffe97d', 1.15);
      } else if (chosen.kind === 'spread') {
        this.spreadBoostTimer = 6.5;
        this.addCombo(1, 12);
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#ffbe4a', 15);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.05, 'TRIPLE FAN SHOT!', '#ffe066', 1.2);
      } else if (chosen.kind === 'shield') {
        this.shieldCharges = Math.min(2, this.shieldCharges + 1);
        this.addCombo(1, 10);
        bunnyAudio.playUnlock();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.3, '#52f7c5', 15);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.05, 'CLOVER SHIELD!', '#7effd8', 1.2);
      } else if (chosen.kind === 'subPct') {
        if (this.consumeShieldIfAvailable(gateCenterU)) {
          return false;
        }
        const lost = Math.max(2, Math.round((this.squad * chosen.value) / 100));
        this.squad = Math.max(0, this.squad - lost);
        this.combo = 0;
        this.comboTimer = 0;
        this.shake = 0.42;
        bunnyAudio.playBrigadeHit();
        this.emitBurst(gateCenterU, PLAYER_Z - 0.04, 1.2, '#ff6d6d', 12);
        this.emitFloat(gateCenterU, PLAYER_Z - 0.04, 2.0, `-${lost} SQUAD!`, '#ff9494', 1.15);
      } else {
        if (this.consumeShieldIfAvailable(gateCenterU)) {
          return false;
        }
        this.squad = Math.max(0, this.squad - chosen.value);
        this.combo = 0;
        this.comboTimer = 0;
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
      if (g.left.hitFlash) g.left.hitFlash = Math.max(0, g.left.hitFlash - dt);
      if (g.right.hitFlash) g.right.hitFlash = Math.max(0, g.right.hitFlash - dt);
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

    // Update enemies advancing down bridge (and custom world boss moves!)
    const activeEnemies: EnemyEntity[] = [];
    let defeatedPlayer = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.defeated) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const bossEnemy = isBossKind(e.kind);
      let isBossActionDive = false;
      if (bossEnemy) {
        const res = this.updateBossBehavior(e, dt, timeSec);
        if (res.hitDefeat) {
          defeatedPlayer = true;
          break;
        }
        if (res.advanceNormal) {
          e.z += dt * e.speed;
        }
        isBossActionDive =
          (e.kind === 'goose' || e.kind === 'owl') && e.bossPhase === 'action';
      } else {
        e.z += dt * e.speed;
      }

      if (!isBossActionDive && e.z >= PLAYER_Z - 0.04) {
        if (e.kind === 'barrel') {
          continue;
        }
        const collideDist = bossEnemy ? 0.52 : e.kind === 'brute' ? 0.28 : 0.24;
        if (Math.abs(e.u - this.herdU) < collideDist || bossEnemy) {
          if (!bossEnemy && this.consumeShieldIfAvailable(e.u)) {
            continue;
          }
          const loss =
            bossEnemy
              ? this.squad
              : e.kind === 'brute'
                ? Math.max(4, Math.ceil(e.hp / 24) + this.stage)
                : Math.max(2, Math.ceil(e.hp / 24));
          this.squad = Math.max(0, this.squad - loss);
          this.combo = 0;
          this.comboTimer = 0;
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

    // Update avoidable boss hazards (Snail slime orbs & Badger stomp ripples)
    if (this.bossHazards.length > 0) {
      const nextHazards: BossHazard[] = [];
      for (let i = 0; i < this.bossHazards.length; i++) {
        const h = this.bossHazards[i];
        h.z += h.vz * dt;
        h.phase += dt * 7;
        if (h.z >= PLAYER_Z - 0.05 && h.z <= PLAYER_Z + 0.05) {
          if (Math.abs(this.herdU - h.u) < h.radiusU) {
            const label = h.kind === 'slime' ? 'SLIMED!' : 'STOMPED!';
            const col = h.kind === 'slime' ? '#86efac' : '#fde047';
            if (this.applyAvoidableBossHit(h.u, label, col)) {
              this.bossHazards = [];
              this.finishGame('defeat');
              return;
            }
            continue;
          }
        }
        if (h.z < 1.04) nextHazards.push(h);
      }
      this.bossHazards = nextHazards;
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
