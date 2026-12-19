import * as THREE from 'three';
import { BunnyRig, createBunnyRig } from './bunnyModel';
import { isPointInRiverOrLake } from './riverData';
import { NpcDef, NpcMapPosition } from './types';
import { VILLAGE_PROJECTS } from './villageProjects';
import { NPCS, WORLD_LAYOUT, getStreamDepth, getWalkableHeight } from './worldData';

interface RuntimeNpc {
  def: NpcDef;
  rig: BunnyRig;
  labelSprite: THREE.Sprite;
  labelMat: THREE.SpriteMaterial;
  labelTex: THREE.CanvasTexture;
  x: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  pauseTimer: number;
  greetedNear: boolean;
  talkTimer: number;
  nearbyColliders: typeof WORLD_LAYOUT.colliders;
  nearbyStaticZones: NpcKeepOutZone[];
  cachedStaticRef: ReadonlyArray<NpcKeepOutZone> | null;
}

export interface NpcKeepOutZone {
  x: number;
  z: number;
  radius: number;
}

export interface NpcSystem {
  group: THREE.Group;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    staticKeepOutZones?: ReadonlyArray<NpcKeepOutZone>,
    dynamicKeepOutZones?: ReadonlyArray<NpcKeepOutZone>,
  ) => void;
  resolvePlayerSeparation: (playerPos: THREE.Vector3) => void;
  findNearbyNpc: (
    playerPos: THREE.Vector3,
    maxDist?: number,
    facingYaw?: number,
  ) => { def: NpcDef; x: number; z: number } | null;
  getNpcPosition: (id: string) => { x: number; z: number } | null;
  triggerTalk: (id: string) => void;
  cheerForOrder: (requesterName: string, originX: number, originZ: number) => void;
  getPositions: () => NpcMapPosition[];
  dispose: () => void;
}

function normalizeAngle(a: number): number {
  let diff = a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function createNpcLabelTexture(name: string, role: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 104;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft warm parchment pill
  const padX = 18;
  const padY = 12;
  const w = canvas.width - padX * 2;
  const h = canvas.height - padY * 2;
  const r = 24;

  ctx.beginPath();
  ctx.moveTo(padX + r, padY);
  ctx.lineTo(padX + w - r, padY);
  ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
  ctx.lineTo(padX + w, padY + h - r);
  ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
  ctx.lineTo(padX + r, padY + h);
  ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
  ctx.lineTo(padX, padY + r);
  ctx.quadraticCurveTo(padX, padY, padX + r, padY);
  ctx.closePath();

  ctx.fillStyle = 'rgba(255, 252, 245, 0.94)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#36b564';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#183322';
  ctx.font = '800 30px "Nunito", "Quicksand", sans-serif';
  ctx.fillText(name, canvas.width / 2, 38);

  ctx.fillStyle = '#267847';
  ctx.font = '700 20px "Nunito", "Quicksand", sans-serif';
  ctx.fillText(role, canvas.width / 2, 69);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNpcSystem(
  contactShadowMat: THREE.MeshBasicMaterial,
  furTex?: THREE.Texture,
): NpcSystem {
  const group = new THREE.Group();
  const entries: RuntimeNpc[] = [];

  const pushOutOfObstacles = (
    x: number,
    z: number,
    npcRadius = 0.78,
    colliders: ReadonlyArray<(typeof WORLD_LAYOUT.colliders)[number]> = WORLD_LAYOUT.colliders,
  ): [number, number] => {
    let nx = x;
    let nz = z;
    for (let ci = 0; ci < colliders.length; ci++) {
      const col = colliders[ci];
      const minDist = col.radius + npcRadius;
      const cdx = nx - col.x;
      if (Math.abs(cdx) >= minDist) continue;
      const cdz = nz - col.z;
      if (Math.abs(cdz) >= minDist) continue;
      const distSq = cdx * cdx + cdz * cdz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          nx += minDist;
        } else {
          const push = (minDist - dist) / dist;
          nx += cdx * push;
          nz += cdz * push;
        }
      }
    }
    for (let pi = 0; pi < VILLAGE_PROJECTS.length; pi++) {
      const vp = VILLAGE_PROJECTS[pi];
      const minDist = 3.8 + npcRadius;
      const vdx = nx - vp.x;
      if (Math.abs(vdx) >= minDist) continue;
      const vdz = nz - vp.z;
      if (Math.abs(vdz) >= minDist) continue;
      const distSq = vdx * vdx + vdz * vdz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          nx += minDist;
        } else {
          const push = (minDist - dist) / dist;
          nx += vdx * push;
          nz += vdz * push;
        }
      }
    }
    return [nx, nz];
  };

  for (const def of NPCS) {
    const startWp = def.waypoints[0] ?? { x: 0, z: 0 };
    const nextWp = def.waypoints[1] ?? startWp;
    const initYaw = Math.atan2(nextWp.x - startWp.x, nextWp.z - startWp.z);
    const [safeX, safeZ] = pushOutOfObstacles(startWp.x, startWp.z, 0.85);

    const rig = createBunnyRig(def.appearance, contactShadowMat, furTex);
    const startY = getWalkableHeight(safeX, safeZ);
    rig.root.position.set(safeX, startY, safeZ);
    rig.root.rotation.y = initYaw;

    const labelTex = createNpcLabelTexture(def.name, def.role);
    const labelMat = new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.position.set(0, 2.08, 0);
    labelSprite.scale.set(2.25, 0.65, 1);
    labelSprite.renderOrder = 25;
    labelSprite.visible = false;
    rig.root.add(labelSprite);

    group.add(rig.root);
    const nearbyColliders = WORLD_LAYOUT.colliders.filter((col) =>
      def.waypoints.some((wp) => Math.hypot(wp.x - col.x, wp.z - col.z) <= 18 + col.radius),
    );
    entries.push({
      def,
      rig,
      labelSprite,
      labelMat,
      labelTex,
      x: safeX,
      z: safeZ,
      yaw: initYaw,
      waypointIdx: def.waypoints.length > 1 ? 1 : 0,
      pauseTimer: 0.8,
      greetedNear: false,
      talkTimer: 0,
      nearbyColliders,
      nearbyStaticZones: [],
      cachedStaticRef: null,
    });
  }

  const pushOutOfZoneList = (
    x: number,
    z: number,
    zones?: ReadonlyArray<NpcKeepOutZone>,
  ): [number, number] => {
    if (!zones || zones.length === 0) return [x, z];
    let nx = x;
    let nz = z;
    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i];
      const r = zone.radius;
      const dx = nx - zone.x;
      if (Math.abs(dx) >= r) continue;
      const dz = nz - zone.z;
      if (Math.abs(dz) >= r) continue;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          nx += r;
        } else {
          const push = (r - dist) / dist;
          nx += dx * push;
          nz += dz * push;
        }
      }
    }
    return [nx, nz];
  };

  const isInsideZoneList = (
    x: number,
    z: number,
    zones?: ReadonlyArray<NpcKeepOutZone>,
  ): boolean => {
    if (!zones) return false;
    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i];
      const r = zone.radius;
      const dx = x - zone.x;
      if (Math.abs(dx) >= r) continue;
      const dz = z - zone.z;
      if (Math.abs(dz) >= r) continue;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  };

  const update = (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    staticKeepOutZones?: ReadonlyArray<NpcKeepOutZone>,
    dynamicKeepOutZones?: ReadonlyArray<NpcKeepOutZone>,
  ) => {
    for (const npc of entries) {
      if (staticKeepOutZones && npc.cachedStaticRef !== staticKeepOutZones) {
        npc.cachedStaticRef = staticKeepOutZones;
        npc.nearbyStaticZones = staticKeepOutZones.filter((zone) =>
          npc.def.waypoints.some((wp) => Math.hypot(wp.x - zone.x, wp.z - zone.z) <= 20 + zone.radius),
        );
      }
      const dxPlayer = playerPos.x - npc.x;
      const dzPlayer = playerPos.z - npc.z;
      const distToPlayer = Math.hypot(dxPlayer, dzPlayer);

      if (npc.talkTimer > 0) {
        npc.talkTimer = Math.max(0, npc.talkTimer - dt);
      }

      let speed = 0;
      const prevX = npc.x;
      const prevZ = npc.z;

      if (distToPlayer <= 4.35) {
        // Pause patrol, face player warmly, and wave when first approached
        const faceYaw = Math.atan2(dxPlayer, dzPlayer);
        npc.yaw = dampAngle(npc.yaw, faceYaw, 8.5, dt);
        if (!npc.greetedNear) {
          npc.greetedNear = true;
          npc.rig.triggerActionAnim('restock');
        }
      } else {
        if (distToPlayer > 5.8) {
          npc.greetedNear = false;
        }
        const waypoints = npc.def.waypoints;
        if (waypoints.length > 1) {
          if (npc.pauseTimer > 0) {
            npc.pauseTimer = Math.max(0, npc.pauseTimer - dt);
          } else {
            const target = waypoints[npc.waypointIdx];
            if (
              isInsideZoneList(target.x, target.z, npc.nearbyStaticZones) ||
              isInsideZoneList(target.x, target.z, dynamicKeepOutZones)
            ) {
              npc.waypointIdx = (npc.waypointIdx + 1) % waypoints.length;
              npc.pauseTimer = 0.25;
            } else {
              const dx = target.x - npc.x;
              const dz = target.z - npc.z;
              const dist = Math.hypot(dx, dz);
              if (dist < 0.45) {
                npc.waypointIdx = (npc.waypointIdx + 1) % waypoints.length;
                npc.pauseTimer = 1.6;
              } else {
                const walkSpeed = 2.35;
                const step = Math.min(dist, walkSpeed * dt);
                const candX = npc.x + (dx / dist) * step;
                const candZ = npc.z + (dz / dist) * step;
                if (
                  isPointInRiverOrLake(candX, candZ, 1.0) ||
                  getStreamDepth(candX, candZ) > 0.08 ||
                  isInsideZoneList(candX, candZ, npc.nearbyStaticZones) ||
                  isInsideZoneList(candX, candZ, dynamicKeepOutZones)
                ) {
                  npc.waypointIdx = (npc.waypointIdx + 1) % waypoints.length;
                  npc.pauseTimer = 0.4;
                } else {
                  npc.x = candX;
                  npc.z = candZ;
                  speed = walkSpeed;
                  const targetYaw = Math.atan2(dx, dz);
                  npc.yaw = dampAngle(npc.yaw, targetYaw, 6.5, dt);
                }
              }
            }
          }
        }
      }

      // Fast local-only push-out from nearby keep-out zones & colliders
      const [sX, sZ] = pushOutOfZoneList(npc.x, npc.z, npc.nearbyStaticZones);
      const [dX, dZ] = pushOutOfZoneList(sX, sZ, dynamicKeepOutZones);
      const [resolvedX, resolvedZ] = pushOutOfObstacles(dX, dZ, 0.82, npc.nearbyColliders);
      if (resolvedX !== prevX || resolvedZ !== prevZ) {
        if (!isPointInRiverOrLake(resolvedX, resolvedZ, 0.85) && getStreamDepth(resolvedX, resolvedZ) <= 0.08) {
          npc.x = resolvedX;
          npc.z = resolvedZ;
        }
      }

      const y = getWalkableHeight(npc.x, npc.z);
      npc.rig.root.position.set(npc.x, y, npc.z);
      npc.rig.root.rotation.y = npc.yaw;
      npc.rig.contactShadow.position.y = 0.02;
      npc.rig.contactShadow.scale.setScalar(1);

      npc.rig.updateAnimation({
        time,
        dt,
        speed,
        isSprinting: false,
        isGrounded: true,
        verticalVelocity: 0,
        squeakTimer: npc.talkTimer,
      });

      // Readable distance-faded floating nameplate
      if (distToPlayer < 22) {
        const fade = THREE.MathUtils.clamp(1 - (distToPlayer - 15) / 7, 0, 1);
        npc.labelSprite.visible = fade > 0.02;
        npc.labelMat.opacity = fade;
      } else {
        npc.labelSprite.visible = false;
      }
    }
  };

  const resolvePlayerSeparation = (playerPos: THREE.Vector3) => {
    const minDist = 1.12;
    for (const npc of entries) {
      const dx = playerPos.x - npc.x;
      const dz = playerPos.z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist) {
        if (dist < 0.001) {
          playerPos.x += minDist;
        } else {
          const push = (minDist - dist) / dist;
          playerPos.x += dx * push;
          playerPos.z += dz * push;
        }
      }
    }
  };

  const findNearbyNpc = (
    playerPos: THREE.Vector3,
    maxDist = 3.25,
    facingYaw?: number,
  ): { def: NpcDef; x: number; z: number } | null => {
    let best: RuntimeNpc | null = null;
    let bestScore = Infinity;
    const fx = facingYaw !== undefined ? Math.sin(facingYaw) : 0;
    const fz = facingYaw !== undefined ? Math.cos(facingYaw) : 0;
    for (const npc of entries) {
      const dx = npc.x - playerPos.x;
      const dz = npc.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxDist) continue;
      let score = dist;
      if (facingYaw !== undefined && dist > 0.05) {
        const dot = (dx * fx + dz * fz) / dist;
        score -= Math.max(0, dot) * 1.1;
      }
      if (score < bestScore) {
        bestScore = score;
        best = npc;
      }
    }
    return best ? { def: best.def, x: best.x, z: best.z } : null;
  };

  const getNpcPosition = (id: string) => {
    const found = entries.find((e) => e.def.id === id);
    return found ? { x: found.x, z: found.z } : null;
  };

  const triggerTalk = (id: string) => {
    const found = entries.find((e) => e.def.id === id);
    if (!found) return;
    found.talkTimer = 0.65;
    found.rig.triggerActionAnim('wish');
  };

  const cheerForOrder = (requesterName: string, originX: number, originZ: number) => {
    const lowerReq = requesterName.toLowerCase();
    for (const npc of entries) {
      const dist = Math.hypot(npc.x - originX, npc.z - originZ);
      const isRequester = lowerReq.includes(npc.def.name.toLowerCase());
      if (dist <= 22 && (isRequester || dist <= 13)) {
        npc.yaw = Math.atan2(originX - npc.x, originZ - npc.z);
        npc.rig.root.rotation.y = npc.yaw;
        npc.talkTimer = 1.3;
        npc.rig.triggerActionAnim('wish');
      }
    }
  };

  const getPositions = (): NpcMapPosition[] =>
    entries.map((e) => ({
      id: e.def.id,
      name: e.def.name,
      role: e.def.role,
      x: e.x,
      z: e.z,
      furColor: e.def.appearance.furColor,
    }));

  const dispose = () => {
    for (const npc of entries) {
      npc.rig.dispose();
      npc.labelTex.dispose();
      npc.labelMat.dispose();
    }
  };

  return {
    group,
    update,
    resolvePlayerSeparation,
    findNearbyNpc,
    getNpcPosition,
    triggerTalk,
    cheerForOrder,
    getPositions,
    dispose,
  };
}
