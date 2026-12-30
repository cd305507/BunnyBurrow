import * as THREE from 'three';
import { LeafPile, Scatter, createTreeGeometry, mergeParts } from './art';
import { LeafColor, Place, pickLeafColor } from './worlds';

const CAPS = [0xff6a5a, 0xa77bf0, 0xffa63d, 0x4fc4d8, 0xff8fb8];
const SWEETS = [0xff7fae, 0x5fd3c4, 0xffcf4a, 0xb48cf5, 0xff8f6a];
const GEMS = [0x7fe4ff, 0xc79bff, 0xff9fd6, 0x8fb4ff, 0x9ff5de];

/** Plants whichever kind of tree belongs to a place. Shared by the road and the map. */
export class Grove {
  private readonly trunks = new Scatter(
    mergeParts([
      [new THREE.CylinderGeometry(0.22, 0.4, 2.6, 9).translate(0, 1.3, 0), 0x8a5a34],
      [new THREE.CylinderGeometry(0.1, 0.16, 1.2, 7).rotateZ(0.8).translate(-0.45, 2.1, 0), 0x7c4f2c],
    ]),
  );
  private readonly solid: Scatter | null;

  constructor(
    private readonly place: Place,
    private readonly leaves: LeafPile,
    private readonly random: () => number,
  ) {
    this.solid = place.tree === 'round' || place.tree === 'pine' ? null : new Scatter(createTreeGeometry(place.tree));
  }

  /** About five units tall at size 1. `far` thins the leaves of distant trees. */
  public add(x: number, z: number, s: number, far = 1): void {
    const { random, place } = this;
    if (this.solid) {
      const list = place.tree === 'mushroom' ? CAPS : place.tree === 'lollipop' ? SWEETS : place.tree === 'crystal' ? GEMS : [0xffffff];
      // Lollipops and cacti show their good side; the rest can face anywhere
      const turn = place.tree === 'lollipop' || place.tree === 'cactus' ? (random() - 0.5) * 0.7 : random() * 6;
      this.solid.add(x, 0, z, s * (0.8 + random() * 0.3), turn, list[Math.floor(random() * list.length)]);
      return;
    }
    this.trunks.add(x, 0, z, s, random() * 6);
    const leaf = 0.44 * Math.min(2.6, 0.75 + far * 0.35) * Math.min(1, s + 0.3);
    const clump = (dx: number, dy: number, dz: number, r: number, squash: number, c: LeafColor) =>
      this.leaves.clump(
        x + dx * s,
        dy * s,
        z + dz * s,
        r * s,
        squash,
        Math.round((210 * r * r * s * s) / (far * far * 0.9) + 45),
        leaf,
        c.hue,
        c.saturation,
        c.light,
      );
    if (place.tree === 'pine') {
      // Four shrinking skirts of needles, some of them snowy
      for (const [dy, r] of [
        [1.5, 1.45],
        [2.5, 1.15],
        [3.4, 0.85],
        [4.2, 0.5],
      ]) {
        clump(0, dy, 0, r, 0.6, pickLeafColor(place, random));
      }
      return;
    }
    const color = pickLeafColor(place, random);
    clump(0, 3.5, 0, 1.5, 0.9, color);
    clump(-1, 2.8, 0.3, 1.15, 0.9, color);
    clump(1.05, 2.9, 0.1, 1.2, 0.9, color);
    clump(0.1, 2.7, 0.95, 1.1, 0.9, color);
  }

  public build(): THREE.Object3D[] {
    return this.solid ? [this.solid.build()] : [this.trunks.build()];
  }
}
