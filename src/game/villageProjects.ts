import * as THREE from 'three';
import { ProceduralMaterialSet } from './materials';
import { QuestCost, VillageProjectId } from './types';
import { getTerrainHeight } from './worldData';
import {
  BuildingActivityKind,
  buildLevels6To20Meshes,
  getBaseActivityForLevel,
  getExtraUpgradesForProject,
} from './projectLevelsCatalog';

export interface ProjectLevelUpgrade {
  level: number;
  title: string;
  teaser: string;
  interactBonusMsg: string;
  activityName?: string;
  activityKind?: BuildingActivityKind;
}

export interface VillageProjectDef {
  id: VillageProjectId;
  name: string;
  tagline: string;
  perkLabel: string;
  locationName: string;
  x: number;
  z: number;
  cost: QuestCost;
  xpReward: number;
  scoreReward: number;
  accentHex: string;
  interactLabel: string;
  interactMessage: string;
  levelUpgrades: ProjectLevelUpgrade[];
}

export const PROJECTS_STAND_POS = { x: 15.5, z: 9.5 };
export const MAX_PROJECT_LEVEL = 20;

export interface ProjectPlatformSpec {
  id: VillageProjectId;
  x: number;
  z: number;
  /** Walkable raised floor deck height above terrain (if > 0, bunny smoothly steps ON TOP instead of clipping inside!) */
  deckRadius?: number;
  deckHeight?: number;
  /** Solid obstacle colliders relative to (x, z) so bunny never clips into pillars, tables, slide, press, or fountain! */
  localColliders: Array<{ dx: number; dz: number; r: number }>;
}

/**
 * Authoritative solid-collision + walk-on-deck definitions for every built Village Project.
 * Guarantees the player bunny NEVER sinks beneath wooden platforms or clips inside props/pillars.
 */
export function getBuiltProjectPlatformSpecs(): ProjectPlatformSpec[] {
  const specs: ProjectPlatformSpec[] = [];
  for (const p of VILLAGE_PROJECTS) {
    if (p.id === 'meadow_bandstand') {
      const posts: Array<{ dx: number; dz: number; r: number }> = [{ dx: 0, dz: 0, r: 0.72 }];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        posts.push({ dx: Math.cos(a) * 3.15, dz: Math.sin(a) * 3.15, r: 0.34 });
      }
      specs.push({ id: p.id, x: p.x, z: p.z, deckRadius: 3.95, deckHeight: 0.56, localColliders: posts });
    } else if (p.id === 'riverside_gazebo') {
      const posts: Array<{ dx: number; dz: number; r: number }> = [{ dx: 0, dz: 0, r: 0.65 }];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        posts.push({ dx: Math.cos(a) * 2.95, dz: Math.sin(a) * 2.95, r: 0.34 });
      }
      specs.push({ id: p.id, x: p.x, z: p.z, deckRadius: 3.65, deckHeight: 0.52, localColliders: posts });
    } else if (p.id === 'orchard_cider_press') {
      specs.push({
        id: p.id,
        x: p.x,
        z: p.z,
        deckRadius: 3.45,
        deckHeight: 0.36,
        localColliders: [
          { dx: 0, dz: 0, r: 1.15 },
          { dx: -1.65, dz: 0.75, r: 0.78 },
          { dx: 1.75, dz: -0.65, r: 0.78 },
          { dx: -2.25, dz: -2.25, r: 0.36 },
          { dx: 2.25, dz: -2.25, r: 0.36 },
          { dx: -2.25, dz: 2.25, r: 0.36 },
          { dx: 2.25, dz: 2.25, r: 0.36 },
        ],
      });
    } else if (p.id === 'starlight_pavilion') {
      const posts: Array<{ dx: number; dz: number; r: number }> = [{ dx: 0, dz: 0, r: 0.85 }];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        posts.push({ dx: Math.cos(a) * 3.15, dz: Math.sin(a) * 3.15, r: 0.38 });
      }
      specs.push({ id: p.id, x: p.x, z: p.z, deckRadius: 3.85, deckHeight: 0.48, localColliders: posts });
    } else if (p.id === 'bakery_patio') {
      specs.push({
        id: p.id,
        x: p.x,
        z: p.z,
        deckRadius: 3.65,
        deckHeight: 0.24,
        localColliders: [
          { dx: -1.4, dz: 0.4, r: 0.85 },
          { dx: 1.4, dz: 0.4, r: 0.85 },
          { dx: -2.4, dz: -1.6, r: 0.34 },
          { dx: 2.4, dz: -1.6, r: 0.34 },
          { dx: -2.4, dz: 1.6, r: 0.34 },
          { dx: 2.4, dz: 1.6, r: 0.34 },
        ],
      });
    } else if (p.id === 'bunny_playground') {
      specs.push({
        id: p.id,
        x: p.x,
        z: p.z,
        localColliders: [
          { dx: -1.8, dz: -0.9, r: 1.45 }, // Slide tower
          { dx: 2.0, dz: 0.5, r: 1.15 }, // Seesaw
          { dx: 0.1, dz: -2.5, r: 0.95 }, // Sandbox / swing post
        ],
      });
    } else if (p.id === 'butterfly_garden') {
      specs.push({
        id: p.id,
        x: p.x,
        z: p.z,
        localColliders: [
          { dx: -2.2, dz: 0, r: 0.62 },
          { dx: 2.2, dz: 0, r: 0.62 },
          { dx: 0, dz: -2.2, r: 0.9 },
        ],
      });
    }
  }
  return specs;
}

export function getBuiltProjectDeckHeight(
  x: number,
  z: number,
  builtProjects: readonly VillageProjectId[],
): number | null {
  if (!builtProjects.length) return null;
  let best: number | null = null;
  for (const spec of getBuiltProjectPlatformSpecs()) {
    if (!spec.deckRadius || !spec.deckHeight) continue;
    if (!builtProjects.includes(spec.id)) continue;
    const d = Math.hypot(x - spec.x, z - spec.z);
    if (d <= spec.deckRadius + 0.35) {
      const base = getTerrainHeight(spec.x, spec.z);
      const edgeBlend = d <= spec.deckRadius - 0.1 ? 1 : Math.max(0, (spec.deckRadius + 0.35 - d) / 0.45);
      const deckY = base + spec.deckHeight * edgeBlend;
      best = best === null ? deckY : Math.max(best, deckY);
    }
  }
  return best;
}

export function getBuiltProjectColliders(
  builtProjects: readonly VillageProjectId[],
): Array<{ x: number; z: number; radius: number }> {
  if (!builtProjects.length) return [];
  const out: Array<{ x: number; z: number; radius: number }> = [];
  for (const spec of getBuiltProjectPlatformSpecs()) {
    if (!builtProjects.includes(spec.id)) continue;
    for (const c of spec.localColliders) {
      out.push({ x: spec.x + c.dx, z: spec.z + c.dz, radius: c.r });
    }
  }
  return out;
}

export function getProjectUpgradeCost(project: VillageProjectDef, nextLevel: number): QuestCost {
  const mult =
    nextLevel === 2
      ? 1.15
      : nextLevel === 3
        ? 1.55
        : nextLevel === 4
          ? 2.0
          : nextLevel === 5
            ? 2.55
            : 2.55 + (nextLevel - 5) * 0.48;
  const out: QuestCost = {};
  if (project.cost.carrots) out.carrots = Math.max(8, Math.round(project.cost.carrots * mult));
  if (project.cost.goldenCarrots) {
    out.goldenCarrots = Math.max(
      1,
      Math.round(
        project.cost.goldenCarrots *
          (nextLevel <= 2
            ? 1
            : nextLevel === 3
              ? 1.4
              : nextLevel === 4
                ? 1.8
                : nextLevel === 5
                  ? 2.2
                  : 2.2 + (nextLevel - 5) * 0.35),
      ),
    );
  }
  if (project.cost.berries) out.berries = Math.max(3, Math.round(project.cost.berries * mult));
  if (project.cost.mushrooms) out.mushrooms = Math.max(2, Math.round(project.cost.mushrooms * mult));
  if (project.cost.apples) out.apples = Math.max(3, Math.round(project.cost.apples * mult));
  if (project.cost.clovers) out.clovers = Math.max(2, Math.round(project.cost.clovers * mult));
  if (nextLevel === 3) {
    out.goldenCarrots = (out.goldenCarrots ?? 0) + 1;
  } else if (nextLevel === 4) {
    out.goldenCarrots = (out.goldenCarrots ?? 0) + 2;
  } else if (nextLevel >= 5) {
    out.goldenCarrots = (out.goldenCarrots ?? 0) + Math.min(10, 3 + Math.floor((nextLevel - 5) / 3));
  }
  return out;
}

export function getProjectActivityForLevel(
  project: VillageProjectDef,
  level: number,
): { activityName: string; activityKind: BuildingActivityKind } {
  const clamped = Math.max(1, Math.min(MAX_PROJECT_LEVEL, Math.round(level)));
  if (clamped >= 2) {
    const match = project.levelUpgrades.find((u) => u.level === clamped);
    if (match?.activityName && match.activityKind) {
      return { activityName: match.activityName, activityKind: match.activityKind };
    }
  }
  return getBaseActivityForLevel(project.id, Math.min(5, clamped));
}

export const VILLAGE_PROJECTS: VillageProjectDef[] = [
  {
    id: 'bunny_playground',
    name: 'Baby Bunny Playground',
    tagline: 'A sunny wooden slide, pastel seesaw, stepping logs & festive bunting for the babies.',
    perkLabel: '+15% XP from all activities (+6% per upgrade)',
    locationName: 'North Village Lawn',
    x: -21.0,
    z: -39.0,
    cost: { carrots: 22, berries: 6, clovers: 3 },
    xpReward: 140,
    scoreReward: 380,
    accentHex: '#f06292',
    interactLabel: 'Ride Playground Slide',
    interactMessage: 'Wheee! You zoomed down the sunny playground slide!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Pastel Balloon Bouquet Arch',
        teaser: 'Bunches of bobbing pastel party balloons framing the slide.',
        interactBonusMsg: 'Boing! Balloons bobbed as you zoomed down the slide!',
      },
      {
        level: 3,
        title: 'Giant Springy Carrot-Bouncer Totem',
        teaser: 'An oversized bouncy carrot mascot wobbling beside the swings.',
        interactBonusMsg: 'BOING-OING! The Giant Carrot Bouncer launched your giggles sky-high!',
      },
      {
        level: 4,
        title: 'Spinning Rainbow Disco-Ball Rig',
        teaser: 'A dazzling rainbow disco party rig lighting up recess!',
        interactBonusMsg: 'Disco recess! Mirror-ball sparkles rained over the whole playground!',
      },
      {
        level: 5,
        title: 'Hovering Pink Bunny Blimp',
        teaser: 'A ridiculous giant pink bunny-eared dirigible circling overhead!',
        interactBonusMsg: 'TOOT-TOOT! The Pink Bunny Blimp honked its party horn and dropped confetti carrots!',
      },
    ],
  },
  {
    id: 'bakery_patio',
    name: "Hazel's Bakery Café Patio",
    tagline: 'A striped berry-and-cream awning with cozy café tables, carrot pies & fairy lights.',
    perkLabel: '+25% Order Board XP & Score (+12% per upgrade)',
    locationName: "South-East of Hazel's Bakery",
    x: 10.0,
    z: -35.5,
    cost: { carrots: 26, berries: 10, mushrooms: 4 },
    xpReward: 150,
    scoreReward: 420,
    accentHex: '#d95b5b',
    interactLabel: 'Sip Café Carrot Cocoa',
    interactMessage: 'Warm spiced carrot cocoa at Hazel’s sunny patio!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Giant Rotating Frosted Donut Sign',
        teaser: 'A huge pink-frosted sprinkle donut spinning atop the awning.',
        interactBonusMsg: 'Warm cocoa + a complimentary sprinkle donut from under the giant spinning sign!',
      },
      {
        level: 3,
        title: '4-Tier Leaning Carrot Cake Tower',
        teaser: 'A gravity-defying 4-story carrot cake monument with candles!',
        interactBonusMsg: 'You sampled a slice from the wildly leaning 4-Tier Carrot Cake Tower!',
      },
      {
        level: 4,
        title: 'Golden Espresso Fountain',
        teaser: 'A bubbling 3-tier chocolate-espresso fountain for maximum zoomies.',
        interactBonusMsg: 'HYPER-COCOA! The Golden Espresso Fountain gave you turbo bunny zoomies!',
      },
      {
        level: 5,
        title: 'Flying-Saucer Pie Oven',
        teaser: 'A hovering chrome pie-UFO beaming warm pies straight down onto the patio!',
        interactBonusMsg: 'BEEP-BEEP-BAKE! The Hovering Pie-Saucer beamed a fresh golden tart straight to you!',
      },
    ],
  },
  {
    id: 'butterfly_garden',
    name: 'Butterfly Conservatory',
    tagline: 'Floral vine archways, nectar flowerbeds & fluttering rainbow butterflies.',
    perkLabel: '+1 bonus Clover or Berry on Orders & Events (scales up!)',
    locationName: 'Southwest Village Green',
    x: -48.0,
    z: 28.0,
    cost: { clovers: 6, berries: 8, carrots: 18 },
    xpReward: 155,
    scoreReward: 440,
    accentHex: '#3eb86b',
    interactLabel: 'Flutter with Butterflies',
    interactMessage: 'A swirling cloud of pastel butterflies danced around your ears!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Giant Glowing Sunflower Chandeliers',
        teaser: 'Towering golden sunflower lanterns illuminating the conservatory.',
        interactBonusMsg: 'Warm sunflower nectar glowed while butterflies landed on your nose!',
      },
      {
        level: 3,
        title: 'Crystal Monarch Statue',
        teaser: 'An oversized shimmering stained-crystal butterfly monument.',
        interactBonusMsg: 'The Giant Crystal Monarch shimmered and showered you with lucky pollen!',
      },
      {
        level: 4,
        title: 'Floating Floral Halo Rings',
        teaser: 'Two spinning rings of levitating meadow blossoms overhead.',
        interactBonusMsg: 'Levitating flower rings spun a breezy petal cyclone around you!',
      },
      {
        level: 5,
        title: 'Rainbow Prism Sky-Dome',
        teaser: 'A giant floating iridescent rainbow arch crowning the garden!',
        interactBonusMsg: 'PRISM BLOOM! The Rainbow Sky-Dome turned the whole lawn into a butterfly carnival!',
      },
    ],
  },
  {
    id: 'wishing_fountain',
    name: 'Starlight Wishing Well',
    tagline: 'Upgrades the Village Well with a sparkling crystal jet, blossoms & golden wish lanterns.',
    perkLabel: 'Toss a Wish at the Well anytime (+XP, Carrots & Sprint Boost!)',
    locationName: 'Center of Cloverfield Square',
    x: 0,
    z: -7,
    cost: { goldenCarrots: 2, clovers: 6, carrots: 20 },
    xpReward: 180,
    scoreReward: 500,
    accentHex: '#3ba6e6',
    interactLabel: 'Toss a Wish into Well',
    interactMessage: 'Your sparkling wish echoed up from the crystal fountain!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Twin Golden Koi Water-Spouts',
        teaser: 'Two leaping golden koi sculptures arcing water into the basin.',
        interactBonusMsg: 'Splash! The Twin Golden Koi tossed back extra lucky sparkles!',
      },
      {
        level: 3,
        title: 'Levitating Crystal Wishing Orb',
        teaser: 'A giant glowing turquoise crystal hovering above the water jet.',
        interactBonusMsg: 'The Levitating Crystal Orb hummed and supercharged your wish!',
      },
      {
        level: 4,
        title: 'Orbiting Mini Solar-System Orrery',
        teaser: 'Tiny golden planets & moons orbiting the crystal well!',
        interactBonusMsg: 'Cosmic wish granted! The Mini Solar System aligned in your favor!',
      },
      {
        level: 5,
        title: 'Spinning Golden Carrot Satellite',
        teaser: 'A glorious orbiting space-carrot satellite beaming wish-waves!',
        interactBonusMsg: 'ORBITAL WISH LOCKED! The Golden Carrot Satellite beamed turbo luck straight down!',
      },
    ],
  },
  {
    id: 'lantern_promenade',
    name: 'Village Lantern Promenade',
    tagline: 'Four warm timber archways hung with swaying honey-gold paper lanterns.',
    perkLabel: '+12% faster movement across Cloverfield Village (+3% per upgrade)',
    locationName: 'Cloverfield Square Lanes',
    x: 0,
    z: 14,
    cost: { carrots: 30, mushrooms: 8, goldenCarrots: 1 },
    xpReward: 170,
    scoreReward: 460,
    accentHex: '#f2a922',
    interactLabel: 'Chime Promenade Lanterns',
    interactMessage: 'The honey-gold lanterns chimed in warm harmony!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Festive Paper Tassel Garlands',
        teaser: 'Colorful festival pennants & glowing corner finials across the plaza.',
        interactBonusMsg: 'Festival garlands fluttered while the promenade sang!',
      },
      {
        level: 3,
        title: 'Twin Cool-Sunglasses Bunny Statues',
        teaser: 'Two golden guard bunnies wearing oversized star-shades!',
        interactBonusMsg: 'The Cool-Sunglasses Bunny Statues nodded approvingly at your style!',
      },
      {
        level: 4,
        title: 'Floating Fireworks Sparklers',
        teaser: 'Perpetually twirling golden firework pinwheels hovering above the arch.',
        interactBonusMsg: 'FIZZ-POP! Floating firework pinwheels burst into shimmering trails!',
      },
      {
        level: 5,
        title: 'Swooping Golden Sky-Lantern Dragon',
        teaser: 'An undulating glowing festival lantern dragon circling high above the square!',
        interactBonusMsg: 'ROAR-CHIME! The Golden Sky-Lantern Dragon looped overhead and blessed your paws with speed!',
      },
    ],
  },
  {
    id: 'burrow_makeover',
    name: 'Grand Burrow Makeover',
    tagline: 'Flower-box bunting outside & a star-quilt rug, ferns, trophy shelf & star mobile inside!',
    perkLabel: 'Home Burrow Nap speed boost lasts even longer per upgrade',
    locationName: 'Home Burrow (Inside & Out)',
    x: 0,
    z: 27.6,
    cost: { goldenCarrots: 3, carrots: 25, berries: 8, clovers: 5 },
    xpReward: 210,
    scoreReward: 600,
    accentHex: '#8d6ce0',
    interactLabel: 'Admire Burrow Flower Arch',
    interactMessage: 'Fresh clover blooms fill your burrow doorway with sunshine!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Royal Velvet Red Carpet & Ropes',
        teaser: 'VIP red carpet with golden stanchions right to your front door!',
        interactBonusMsg: 'VIP arrival! You strutted down your own Royal Velvet Red Carpet!',
      },
      {
        level: 3,
        title: 'Golden Carrot Mailbox & Topiary Bunnies',
        teaser: 'Sculpted leafy bunny hedges & a gleaming gold mailbox!',
        interactBonusMsg: 'The Topiary Bunnies looked extraordinarily fancy while you checked your golden mailbox!',
      },
      {
        level: 4,
        title: 'Giant Floating Golden Chimney Crown',
        teaser: 'An absurdly regal floating king-crown hovering over your roof!',
        interactBonusMsg: 'All hail the Burrow Monarch! Your floating roof crown gleamed in the sun!',
      },
      {
        level: 5,
        title: 'Rainbow Starlight Aura Beacon',
        teaser: 'Spinning rainbow prism rings turning your burrow into a VIP palace!',
        interactBonusMsg: 'ULTRA-COZY PALACE! Your Rainbow Starlight Beacon energized your entire burrow!',
      },
    ],
  },
  {
    id: 'meadow_bandstand',
    name: 'Buttercup Meadow Bandstand',
    tagline: 'A scalloped cream-and-buttercup wooden music gazebo with brass chimes & festival pennants.',
    perkLabel: 'Ring the Bandstand for a cheerful Meadow Sprint Boost!',
    locationName: 'Buttercup Meadows Lawn',
    x: 60,
    z: 26,
    cost: { carrots: 28, apples: 6, clovers: 4 },
    xpReward: 175,
    scoreReward: 480,
    accentHex: '#eab308',
    interactLabel: 'Play Meadow Bandstand Tune',
    interactMessage: 'A joyful countryside fiddle melody drifted across Buttercup Meadows!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Oversized Brass Tuba & Drum Set',
        teaser: 'Giant shiny marching-band tuba and snare drums on stage!',
        interactBonusMsg: 'OOM-PAH-PAH! You jammed on the giant brass tuba & meadow drums!',
      },
      {
        level: 3,
        title: 'Neon Festival Light Rig',
        teaser: 'Glowing pink, cyan, and gold concert spotlights ringing the eaves!',
        interactBonusMsg: 'Concert mode ON! Neon meadow spotlights swept across the farm!',
      },
      {
        level: 4,
        title: 'Spinning Mirror Disco Ball & Confetti',
        teaser: 'A giant sparkling disco ball spinning beneath the bandstand dome!',
        interactBonusMsg: 'BARNYARD BOOGIE! Every cow and duck grooved to the disco bandstand!',
      },
      {
        level: 5,
        title: 'Giant Floating Golden Treble-Clef',
        teaser: 'A towering spinning holographic musical crest floating above the roof!',
        interactBonusMsg: 'ENCORE! The Floating Golden Music Crest blasted an epic bunny anthem across the valley!',
      },
    ],
  },
  {
    id: 'riverside_gazebo',
    name: 'Westbank Riverside Gazebo',
    tagline: 'An inviting cedar lookout pavilion with hanging windchimes on the far western riverbank.',
    perkLabel: 'Cheers up your travels on the far side of Bramble River (+XP & Boost)',
    locationName: 'Westbank Meadow Overlook',
    x: -102,
    z: 22,
    cost: { carrots: 26, berries: 8, mushrooms: 6 },
    xpReward: 190,
    scoreReward: 520,
    accentHex: '#0ea5e9',
    interactLabel: 'Ring Gazebo Windchimes',
    interactMessage: 'Cool river breezes sang through the cedar windchimes!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Brass Spyglass & Fishing Trophy Wall',
        teaser: 'A shiny riverfront telescope & giant wooden fish trophy plaque!',
        interactBonusMsg: 'You spotted a whopper through the Westbank Brass Spyglass!',
      },
      {
        level: 3,
        title: 'Giant Rubber Ducky Mascot',
        teaser: 'A hilariously huge bright-yellow rubber ducky perched on the roof!',
        interactBonusMsg: 'SQUEAK-SQUEAK! The Giant Roof Rubber Ducky cheered on your river voyage!',
      },
      {
        level: 4,
        title: "Captain's Ship Wheel & Signal Flags",
        teaser: 'A brass ship helm & fluttering nautical pennants along the railing!',
        interactBonusMsg: 'AHOY MATEY! You spun the Captain’s Wheel and caught a mighty tailwind!',
      },
      {
        level: 5,
        title: 'Floating Pirate Bunny Crow’s Nest',
        teaser: 'A hovering sky-crow’s nest with spinning golden compass & bunny-pirate banner!',
        interactBonusMsg: 'SHIVER ME CARROTS! The Floating Pirate Crow’s Nest showered you in river treasure!',
      },
    ],
  },
  {
    id: 'orchard_cider_press',
    name: 'Orchard Apple Cider Press',
    tagline: 'A rustic timber cider press with stacked apple barrels and warm autumn garlands.',
    perkLabel: 'Press crisp orchard cider anytime for bonus Apples & XP!',
    locationName: 'Blossom Orchard Heart',
    x: 86,
    z: -86,
    cost: { apples: 10, carrots: 24, berries: 6 },
    xpReward: 185,
    scoreReward: 500,
    accentHex: '#e11d48',
    interactLabel: 'Press Fresh Orchard Cider',
    interactMessage: 'Sweet honey-apple cider poured fresh from the press!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Giant Smiling Apple Mascot',
        teaser: 'A massive cheerful crimson apple statue grinning from the canopy!',
        interactBonusMsg: 'The Giant Smiling Apple beamed while you pressed extra-sweet cider!',
      },
      {
        level: 3,
        title: 'Foaming Mega-Cider Mug Monument',
        teaser: 'An oversized frothy mug bubbling with golden autumn cider!',
        interactBonusMsg: 'CHEERS! You clinked mugs with the Foaming Mega-Cider Monument!',
      },
      {
        level: 4,
        title: 'Whirling Golden Apple-Juggling Gears',
        teaser: 'Spinning clockwork rings juggling floating golden apples!',
        interactBonusMsg: 'CLANK-WHIRR! The Golden Juggling Gears tossed extra crisp apples straight into your pack!',
      },
      {
        level: 5,
        title: 'Hovering Apple-Juice Jetpack Fountain',
        teaser: 'A wildly fizzy floating golden apple jetpack spraying sparkling cider rings!',
        interactBonusMsg: 'FIZZ-BLAST! The Cider Jetpack Fountain launched an apple-scented speed boost!',
      },
    ],
  },
  {
    id: 'starlight_pavilion',
    name: 'Starlight Stargazing Pavilion',
    tagline: 'A shimmering amethyst & gold ridge observatory dome with floating star-lanterns.',
    perkLabel: 'Gaze into the Starlight Dome for a glittering XP & Speed surge!',
    locationName: 'Starlight Ridge Hilltop',
    x: -82,
    z: 62,
    cost: { goldenCarrots: 2, clovers: 8, mushrooms: 6 },
    xpReward: 225,
    scoreReward: 640,
    accentHex: '#7c3aed',
    interactLabel: 'Gaze from Starlight Pavilion',
    interactMessage: 'Constellations twinkled softly above the Starlight Pavilion!',
    levelUpgrades: [
      {
        level: 2,
        title: 'Dual Brass Planetary Telescopes',
        teaser: 'Two gleaming twin observatory brass scopes aimed at the cosmos!',
        interactBonusMsg: 'You spotted the Great Carrot Constellation through the twin brass telescopes!',
      },
      {
        level: 3,
        title: 'Glowing Saturn Rings around the Dome',
        teaser: 'Massive tilted golden & lavender planetary rings orbiting the pavilion!',
        interactBonusMsg: 'The Pavilion’s Saturn Rings hummed with stardust energy!',
      },
      {
        level: 4,
        title: 'Floating Constellations Crystal Mobile',
        teaser: 'Orbiting glowing diamond stars & comet trails swirling overhead!',
        interactBonusMsg: 'Shooting stars danced inside the Crystal Mobile and supercharged your paws!',
      },
      {
        level: 5,
        title: 'Friendly Bunny UFO & Tractor Beam',
        teaser: 'A hovering pastel bunny-eared flying saucer projecting a glowing cosmic beam!',
        interactBonusMsg: 'WE COME IN CARROTS! The Friendly Bunny UFO beamed cosmic speed & loot right to you!',
      },
    ],
  },
];

// Hydrate activity metadata for Lv.2–5 and append Lv.6–20 catalog entries for every project
for (const project of VILLAGE_PROJECTS) {
  project.levelUpgrades = [
    ...project.levelUpgrades.map((u) => {
      const act = getBaseActivityForLevel(project.id, u.level);
      return {
        ...u,
        activityName: u.activityName ?? act.activityName,
        activityKind: u.activityKind ?? act.activityKind,
      };
    }),
    ...getExtraUpgradesForProject(project.id),
  ];
}

export interface VillageProjectsSystem {
  outdoorGroup: THREE.Group;
  burrowInteriorGroup: THREE.Group;
  syncBuilt: (builtIds: VillageProjectId[], projectLevels?: Record<string, number>) => void;
  setCanBuild: (canBuild: boolean) => void;
  playBuildCelebration: (projectId: VillageProjectId) => void;
  update: (time: number, dt: number, playerPos?: THREE.Vector3) => void;
  dispose: () => void;
}

function makeBlueprintSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#255c8f';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 16; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 16; y < 128; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VILLAGE BUILD', 128, 48);
  ctx.fillStyle = '#ffe58f';
  ctx.font = '800 18px "Nunito", system-ui, sans-serif';
  ctx.fillText('PROJECTS & EVENTS', 128, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVillageProjectsSystem(
  materials: ProceduralMaterialSet,
): VillageProjectsSystem {
  const outdoorGroup = new THREE.Group();
  const burrowInteriorGroup = new THREE.Group();
  const projectGroups = new Map<VillageProjectId, THREE.Group>();
  const levelTierGroups = new Map<VillageProjectId, Map<number, THREE.Group>>();
  const getProjectPos = (id: VillageProjectId): { x: number; z: number } => {
    const def = VILLAGE_PROJECTS.find((p) => p.id === id);
    return def ? { x: def.x, z: def.z } : { x: 0, z: 0 };
  };
  const animatedSpinners: Array<{ obj: THREE.Object3D; speed: number; axis?: 'y' | 'z' | 'x' }> = [];
  const animatedBobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }> = [];
  const animatedOrbiters: Array<{ obj: THREE.Object3D; cx: number; cy: number; cz: number; radius: number; speed: number; phase: number; faceTangent?: boolean }> = [];

  // Animated handles
  let seesawBeam: THREE.Group | null = null;
  let workshopCraneBoom: THREE.Group | null = null;
  let workshopCraneLoad: THREE.Group | null = null;
  let workshopApexHammer: THREE.Group | null = null;
  let workshopReadyBadge: THREE.Group | null = null;
  let workshopRingMat: THREE.MeshBasicMaterial | null = null;
  let canBuildAny = false;
  let craneCelebrateTimer = 0;
  let craneAngle = 0;
  const popInAnims = new Map<VillageProjectId, number>();

  let playgroundSwingSeat: THREE.Group | null = null;
  const conservatoryButterflies: Array<{
    group: THREE.Group;
    leftWing: THREE.Object3D;
    rightWing: THREE.Object3D;
    angle: number;
    radius: number;
    speed: number;
    baseY: number;
  }> = [];
  const wellSparkles: Array<{ mesh: THREE.Mesh; phase: number; radius: number }> = [];
  const swayingLanterns: Array<{ group: THREE.Group; phase: number }> = [];
  let starMobile: THREE.Group | null = null;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared pastel project materials
  const pastelPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.65 }));
  const pastelBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64b5f6, roughness: 0.6 }));
  const blueprintBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2674b8, roughness: 0.55 }),
  );
  const skyShingleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3488cc, roughness: 0.62 }),
  );
  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4e7a, roughness: 0.58 }),
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6873, metalness: 0.65, roughness: 0.35 }),
  );
  const pastelYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.6 }));
  const pastelMintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x69d696, roughness: 0.65 }));
  const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.72 }));
  const berryAwningMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9556d, roughness: 0.7 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffa726,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  );
  const waterJetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ce8ff,
      emissive: 0x26b6e8,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd54a,
      emissive: 0x996200,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );

  // --- ALWAYS-VISIBLE CARPENTER'S WORKSHOP & BLUEPRINT PAVILION at PROJECTS_STAND_POS ---
  {
    const workshop = new THREE.Group();
    const sy = getTerrainHeight(PROJECTS_STAND_POS.x, PROJECTS_STAND_POS.z);
    workshop.position.set(PROJECTS_STAND_POS.x, sy, PROJECTS_STAND_POS.z);
    // Face directly inward toward the center of Cloverfield Plaza (0, 0)
    workshop.rotation.y = Math.atan2(-PROJECTS_STAND_POS.x, -PROJECTS_STAND_POS.z);

    // Wide stone terrace floor pad
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.75, 2.95, 0.16, 22)),
      materials.stone,
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    workshop.add(pad);

    // Timber work deck inset
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.85, 0.12, 2.9)),
      materials.woodPlank,
    );
    deck.position.set(0, 0.16, -0.05);
    deck.receiveShadow = true;
    workshop.add(deck);

    // 4 sturdy corner timber posts on stone plinths
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.05, 10));
    const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.24, 0.28, 10));
    [
      [-1.72, -1.25],
      [1.72, -1.25],
      [-1.72, 1.15],
      [1.72, 1.15],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.66, pz);
      post.castShadow = true;
      const plinth = new THREE.Mesh(plinthGeo, materials.stone);
      plinth.position.set(px, 0.28, pz);
      workshop.add(post, plinth);
    });

    // Overhead timber perimeter tie-beams
    const frontBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.75, 0.16, 0.18)),
      materials.woodTimber,
    );
    frontBeam.position.set(0, 3.12, 1.15);
    const backBeam = frontBeam.clone();
    backBeam.position.z = -1.25;
    const sideBeamL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.16, 2.6)),
      materials.woodTimber,
    );
    sideBeamL.position.set(-1.72, 3.12, -0.05);
    const sideBeamR = sideBeamL.clone();
    sideBeamR.position.x = 1.72;
    workshop.add(frontBeam, backBeam, sideBeamL, sideBeamR);

    // Steep sky-blue pitched gable roof (distinct cool sapphire/sky silhouette from afar!)
    const roofSlopeGeo = trackGeo(new THREE.BoxGeometry(4.35, 0.16, 1.98));
    const roofFront = new THREE.Mesh(roofSlopeGeo, skyShingleMat);
    roofFront.position.set(0, 3.68, 0.68);
    roofFront.rotation.x = 0.54;
    roofFront.castShadow = true;
    const roofBack = new THREE.Mesh(roofSlopeGeo, skyShingleMat);
    roofBack.position.set(0, 3.68, -0.78);
    roofBack.rotation.x = -0.54;
    roofBack.castShadow = true;

    // Cream & navy trim stripes along roof eaves for crisp readability
    const eaveTrimGeo = trackGeo(new THREE.BoxGeometry(4.42, 0.14, 0.14));
    const eaveFront = new THREE.Mesh(eaveTrimGeo, creamMat);
    eaveFront.position.set(0, 3.16, 1.56);
    const eaveBack = new THREE.Mesh(eaveTrimGeo, creamMat);
    eaveBack.position.set(0, 3.16, -1.66);

    const ridgeBeam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 4.46, 10)),
      slateTrimMat,
    );
    ridgeBeam.rotation.z = Math.PI / 2;
    ridgeBeam.position.set(0, 4.22, -0.05);
    workshop.add(roofFront, roofBack, eaveFront, eaveBack, ridgeBeam);

    // Tall readable blueprint fascia sign mounted proud of front roof eave (100% unobstructed!)
    const bpTex = makeBlueprintSignTexture();
    disposableTex.push(bpTex);
    const bpMat = trackMat(new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.45 }));
    const signFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 0.96, 0.14)),
      slateTrimMat,
    );
    signFrame.position.set(0, 3.24, 1.66);
    signFrame.castShadow = true;
    const signFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.8, 0.05)), bpMat);
    signFace.position.set(0, 3.24, 1.74);
    workshop.add(signFrame, signFace);

    // --- 5.8m TALL ROTATING TIMBER CRANE TOWER (unmistakable skyline landmark!) ---
    const craneX = 1.65;
    const craneZ = -1.1;
    const mastBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.55, 10)),
      materials.stone,
    );
    mastBase.position.set(craneX, 0.42, craneZ);
    const mastPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.17, 5.25, 10)),
      materials.woodTimber,
    );
    mastPole.position.set(craneX, 2.85, craneZ);
    mastPole.castShadow = true;
    // Iron reinforcement collars on crane mast
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10));
    [1.8, 3.4, 4.9].forEach((cy) => {
      const collar = new THREE.Mesh(collarGeo, ironMat);
      collar.position.set(craneX, cy, craneZ);
      workshop.add(collar);
    });
    workshop.add(mastBase, mastPole);

    // Rotating crane jib assembly at y = 5.25m
    const craneBoom = new THREE.Group();
    craneBoom.position.set(craneX, 5.25, craneZ);

    const jibArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.18, 0.18)),
      materials.woodTimber,
    );
    jibArm.position.set(0.68, 0.1, 0);
    jibArm.castShadow = true;
    const jibBrace = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, 0.12, 0.12)),
      materials.woodTimber,
    );
    jibBrace.position.set(0.55, -0.35, 0);
    jibBrace.rotation.z = 0.58;
    const counterWeight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.52, 0.44, 0.44)),
      slateTrimMat,
    );
    counterWeight.position.set(-0.92, 0.06, 0);
    const pulleyWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14)),
      goldMat,
    );
    pulleyWheel.rotation.x = Math.PI / 2;
    pulleyWheel.position.set(2.18, 0.02, 0);
    craneBoom.add(jibArm, jibBrace, counterWeight, pulleyWheel);

    // Hanging rope & strapped lumber bundle swinging from jib tip
    const craneLoad = new THREE.Group();
    craneLoad.position.set(2.18, -0.06, 0);
    const rope = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.55, 6)),
      creamMat,
    );
    rope.position.y = -0.78;
    const hook = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.032, 8, 12, Math.PI * 1.45)),
      ironMat,
    );
    hook.position.y = -1.58;
    const timberPlankGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.22));
    [-0.12, 0.12].forEach((lz) => {
      const plank = new THREE.Mesh(timberPlankGeo, materials.woodPlank);
      plank.position.set(0, -1.78, lz);
      plank.castShadow = true;
      craneLoad.add(plank);
    });
    const topPlank = new THREE.Mesh(timberPlankGeo, materials.woodPlank);
    topPlank.position.set(0, -1.64, 0);
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.34, 0.52)),
      goldMat,
    );
    strap.position.set(0, -1.72, 0);
    craneLoad.add(rope, hook, topPlank, strap);
    craneBoom.add(craneLoad);

    // Spinning Golden Carpenter's Hammer Finial at top of crane mast (y = 5.85m)
    const apexHammer = new THREE.Group();
    apexHammer.position.set(0, 0.62, 0);
    const hStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8)),
      goldMat,
    );
    const hHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.22)),
      goldMat,
    );
    hHead.position.set(0, 0.28, 0);
    const hHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.04, 8, 18)),
      pastelBlueMat,
    );
    hHalo.position.set(0, 0.18, 0);
    apexHammer.add(hStem, hHead, hHalo);
    craneBoom.add(apexHammer);

    workshop.add(craneBoom);
    workshopCraneBoom = craneBoom;
    workshopCraneLoad = craneLoad;
    workshopApexHammer = apexHammer;

    // --- MASTER ARCHITECT DRAFTING TABLE + 3D MINIATURE VILLAGE DIORAMA ---
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0, 0.22, 0.42);
    const tLegGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.92, 0.12));
    [
      [-0.86, -0.4],
      [0.86, -0.4],
      [-0.86, 0.4],
      [0.86, 0.4],
    ].forEach(([tx, tz]) => {
      const leg = new THREE.Mesh(tLegGeo, materials.woodTimber);
      leg.position.set(tx, 0.46, tz);
      leg.castShadow = true;
      tableGroup.add(leg);
    });
    const tableTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.12, 1.15)),
      materials.woodPlank,
    );
    tableTop.position.set(0, 0.94, 0);
    tableTop.rotation.x = 0.16;
    tableTop.castShadow = true;
    tableGroup.add(tableTop);

    // Unrolled blueprint sheet on table
    const sheet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.025, 0.88)),
      blueprintBlueMat,
    );
    sheet.position.set(0, 1.01, 0.01);
    sheet.rotation.x = 0.16;
    tableGroup.add(sheet);

    // Tiny 3D miniature village diorama perched on the blueprint!
    const miniHouse = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.24)),
      creamMat,
    );
    miniHouse.position.set(-0.42, 1.15, -0.05);
    const miniRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.21, 0.18, 4)),
      berryAwningMat,
    );
    miniRoof.position.set(-0.42, 1.34, -0.05);
    miniRoof.rotation.y = Math.PI / 4;
    const miniWell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10)),
      waterJetMat,
    );
    miniWell.position.set(0.08, 1.11, 0.02);
    const miniTreeTrunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 6)),
      materials.woodTimber,
    );
    miniTreeTrunk.position.set(0.48, 1.1, -0.08);
    const miniTreeTop = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.13, 8, 8)),
      pastelMintMat,
    );
    miniTreeTop.position.set(0.48, 1.24, -0.08);
    // Miniature golden hammer resting on corner of drafting desk
    const deskHammerHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8)),
      materials.woodTimber,
    );
    deskHammerHandle.rotation.set(0.2, 0, 1.1);
    deskHammerHandle.position.set(0.72, 1.04, 0.28);
    const deskHammerHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.09)),
      goldMat,
    );
    deskHammerHead.position.set(0.84, 1.08, 0.24);
    tableGroup.add(
      miniHouse,
      miniRoof,
      miniWell,
      miniTreeTrunk,
      miniTreeTop,
      deskHammerHandle,
      deskHammerHead,
    );
    workshop.add(tableGroup);

    // --- LEFT SIDE: CARPENTER'S SAWHORSE + LUMBER STACK + TOOL RACK ---
    const sawhorse = new THREE.Group();
    sawhorse.position.set(-1.32, 0.22, -0.52);
    sawhorse.rotation.y = 0.24;
    const shBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.12, 0.16)),
      materials.woodTimber,
    );
    shBeam.position.y = 0.62;
    const shPlank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 0.08, 0.34)),
      materials.woodPlank,
    );
    shPlank.position.set(0.06, 0.72, 0);
    shPlank.castShadow = true;
    const shLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.68, 0.08));
    [
      [-0.44, -0.18, 0.22],
      [-0.44, 0.18, -0.22],
      [0.44, -0.18, 0.22],
      [0.44, 0.18, -0.22],
    ].forEach(([lx, lz, tilt]) => {
      const l = new THREE.Mesh(shLegGeo, materials.woodTimber);
      l.position.set(lx, 0.32, lz);
      l.rotation.x = tilt;
      sawhorse.add(l);
    });
    sawhorse.add(shBeam, shPlank);
    workshop.add(sawhorse);

    // Stacked round timber logs outside left edge
    const logGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.17, 1.28, 10));
    [
      [-2.18, 0.28, 0.1],
      [-2.18, 0.28, 0.44],
      [-2.18, 0.56, 0.27],
    ].forEach(([lx, ly, lz]) => {
      const log = new THREE.Mesh(logGeo, materials.woodTimber);
      log.rotation.z = Math.PI / 2;
      log.position.set(lx, ly, lz);
      log.castShadow = true;
      workshop.add(log);
    });

    // --- RIGHT SIDE: BLUEPRINT SCROLL BARREL ---
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.38, 0.32, 0.72, 12)),
      materials.woodPlank,
    );
    barrel.position.set(1.38, 0.56, 0.45);
    barrel.castShadow = true;
    const barrelBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.36, 0.03, 8, 16)),
      ironMat,
    );
    barrelBand.rotation.x = Math.PI / 2;
    barrelBand.position.set(1.38, 0.76, 0.45);
    workshop.add(barrel, barrelBand);
    const scrollGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 10));
    [
      [1.28, 0.98, 0.38, 0.18, 0.12],
      [1.46, 1.02, 0.42, -0.15, 0.08],
      [1.36, 0.96, 0.56, 0.06, -0.2],
    ].forEach(([sx, sy, sz, rx, rz]) => {
      const sc = new THREE.Mesh(scrollGeo, pastelBlueMat);
      sc.position.set(sx, sy, sz);
      sc.rotation.set(rx, 0, rz);
      workshop.add(sc);
    });

    // Floating Ready-to-Build Badge above front gable (glows when player can build a project!)
    const readyBadge = new THREE.Group();
    readyBadge.position.set(0, 4.75, 0.6);
    const badgeCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), goldMat);
    const badgeHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.44, 0.04, 8, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x7ce8ff,
          transparent: true,
          opacity: 0.85,
        }),
      ),
    );
    readyBadge.add(badgeCore, badgeHalo);
    readyBadge.visible = false;
    workshop.add(readyBadge);
    workshopReadyBadge = readyBadge;

    // Ground interact beacon ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x3fa7e8,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      }),
    );
    workshopRingMat = ringMat;
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.85, 3.16, 32)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    workshop.add(ring);

    outdoorGroup.add(workshop);
  }

  // --- 1. BABY BUNNY PLAYGROUND ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('bunny_playground');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    // Soft clover-mint ground pad
    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.6, 0.1, 20)), pastelMintMat);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    g.add(pad);

    // Cozy wooden slide tower
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.8, 1.4)), materials.woodPlank);
    tower.position.set(-1.5, 0.9, -0.9);
    tower.castShadow = true;
    g.add(tower);

    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.3, 0.95, 4)), pastelPinkMat);
    roof.position.set(-1.5, 2.35, -0.9);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    const slideRamp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.12, 2.4)),
      pastelYellowMat,
    );
    slideRamp.position.set(-1.5, 0.95, 0.65);
    slideRamp.rotation.x = 0.62;
    slideRamp.castShadow = true;
    g.add(slideRamp);

    // Animated pastel seesaw
    const fulcrum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 0.55, 10)),
      materials.woodTimber,
    );
    fulcrum.position.set(1.5, 0.3, 0.3);
    g.add(fulcrum);

    seesawBeam = new THREE.Group();
    seesawBeam.position.set(1.5, 0.58, 0.3);
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 0.45)), pastelBlueMat);
    plank.castShadow = true;
    const seatL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.48)), pastelPinkMat);
    seatL.position.set(-1.15, 0.1, 0);
    const seatR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.48)), pastelYellowMat);
    seatR.position.set(1.15, 0.1, 0);
    seesawBeam.add(plank, seatL, seatR);
    g.add(seesawBeam);

    // Classic A-frame timber swing set so the bunny can swing!
    const swingFrame = new THREE.Group();
    swingFrame.position.set(1.65, 0, -1.55);
    const sLegGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.085, 2.55, 8));
    [
      [-1.0, -0.42, 0.16],
      [-1.0, 0.42, -0.16],
      [1.0, -0.42, 0.16],
      [1.0, 0.42, -0.16],
    ].forEach(([lx, lz, tilt]) => {
      const leg = new THREE.Mesh(sLegGeo, materials.woodTimber);
      leg.position.set(lx, 1.24, lz);
      leg.rotation.x = tilt;
      leg.castShadow = true;
      swingFrame.add(leg);
    });
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.35, 10)),
      materials.woodTimber,
    );
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 2.45, 0);
    topBar.castShadow = true;
    swingFrame.add(topBar);

    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 2.42, 0);
    const chainGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.65, 6));
    [-0.32, 0.32].forEach((cx) => {
      const ch = new THREE.Mesh(chainGeo, creamMat);
      ch.position.set(cx, -0.82, 0);
      swingPivot.add(ch);
    });
    const seatBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.76, 0.09, 0.34)),
      pastelPinkMat,
    );
    seatBoard.position.set(0, -1.66, 0);
    seatBoard.castShadow = true;
    swingPivot.add(seatBoard);
    swingFrame.add(swingPivot);
    playgroundSwingSeat = swingPivot;
    g.add(swingFrame);

    // 4 Hopping stepping logs
    const logGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.42, 10));
    [
      [-0.2, 2.3, 0.35],
      [0.8, 2.6, 0.48],
      [1.8, 2.2, 0.38],
      [2.6, 1.5, 0.52],
    ].forEach(([lx, lz, h]) => {
      const log = new THREE.Mesh(logGeo, materials.woodTimber);
      log.position.set(lx, h * 0.5, lz);
      log.scale.y = h / 0.42;
      log.castShadow = true;
      g.add(log);
    });

    // Bunting poles with colorful flags
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8));
    const flagGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.32, 3));
    const flagMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat, pastelMintMat];
    [-3.1, 3.1].forEach((px) => {
      const pole = new THREE.Mesh(poleGeo, materials.woodTimber);
      pole.position.set(px, 1.35, -2.2);
      g.add(pole);
    });
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8;
      const fx = -3.1 + t * 6.2;
      const sag = Math.sin(t * Math.PI) * 0.42;
      const flag = new THREE.Mesh(flagGeo, flagMats[i % flagMats.length]);
      flag.position.set(fx, 2.55 - sag, -2.2);
      flag.rotation.z = Math.PI;
      g.add(flag);
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('bunny_playground', g);
  }

  // --- 2. HAZEL'S BAKERY CAFÉ PATIO ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('bakery_patio');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);
    g.rotation.y = -0.35;

    // Solid stone foundation skirt anchored into terrain + warm wooden patio deck
    const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.85, 1.8, 4.65)), materials.stone);
    skirt.position.y = -0.9;
    skirt.receiveShadow = true;
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.16, 4.4)), materials.woodPlank);
    deck.position.y = 0.08;
    deck.receiveShadow = true;
    g.add(skirt, deck);

    // 4 Pergola posts + striped berry & cream canopy
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.9, 8));
    [
      [-2.4, -1.8],
      [2.4, -1.8],
      [-2.4, 1.8],
      [2.4, 1.8],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.5, pz);
      post.castShadow = true;
      g.add(post);
    });

    const stripeGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.12, 4.1));
    for (let i = 0; i < 7; i++) {
      const stripe = new THREE.Mesh(stripeGeo, i % 2 === 0 ? berryAwningMat : creamMat);
      stripe.position.set(-2.25 + i * 0.75, 2.98, 0);
      stripe.castShadow = true;
      g.add(stripe);
    }

    // Two cozy café tables with carrot pies & pastel chairs
    const tableTopGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 14));
    const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 0.78, 8));
    const pieGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12));
    const stoolGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.22, 0.46, 10));
    [-1.25, 1.25].forEach((tx) => {
      const leg = new THREE.Mesh(tableLegGeo, materials.woodTimber);
      leg.position.set(tx, 0.46, 0);
      const top = new THREE.Mesh(tableTopGeo, creamMat);
      top.position.set(tx, 0.88, 0);
      top.castShadow = true;
      const pie = new THREE.Mesh(pieGeo, pastelYellowMat);
      pie.position.set(tx, 0.99, 0);
      g.add(leg, top, pie);

      [-0.85, 0.85].forEach((sx) => {
        const stool = new THREE.Mesh(stoolGeo, pastelPinkMat);
        stool.position.set(tx + sx, 0.31, 0.25);
        g.add(stool);
      });
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('bakery_patio', g);
  }

  // --- 3. BUTTERFLY CONSERVATORY GARDEN ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('butterfly_garden');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    // Circular floral garden border
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.6, 0.28, 8, 24)), materials.stone);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.18;
    g.add(ring);

    // Two crossed leafy floral trellises
    const archGeo = trackGeo(new THREE.TorusGeometry(2.6, 0.14, 8, 20, Math.PI));
    const arch1 = new THREE.Mesh(archGeo, pastelMintMat);
    arch1.position.y = 0.2;
    const arch2 = new THREE.Mesh(archGeo, pastelMintMat);
    arch2.position.y = 0.2;
    arch2.rotation.y = Math.PI / 2;
    g.add(arch1, arch2);

    // Sculpted birdbath centerpiece
    const pedestal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 1.25, 10)),
      materials.stone,
    );
    pedestal.position.y = 0.62;
    const basin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.85, 0.45, 0.28, 14)),
      materials.stone,
    );
    basin.position.y = 1.25;
    const bathWater = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 14)),
      waterJetMat,
    );
    bathWater.position.y = 1.38;
    g.add(pedestal, basin, bathWater);

    // Lush blossoms around the ring
    const flowerGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
    const fMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const fl = new THREE.Mesh(flowerGeo, fMats[i % fMats.length]);
      fl.position.set(Math.cos(a) * 3.1, 0.35, Math.sin(a) * 3.1);
      g.add(fl);
    }

    // 14 Unmistakable, intricately patterned 3D Butterflies (Monarch, Blue Morpho, Swallowtail, Luna, Rose)
    const makeButterflyWingTex = (
      primary: string,
      secondary: string,
      border: string,
      spot: string,
    ): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 128, 128);

      // Upper forewing silhouette
      ctx.beginPath();
      ctx.moveTo(6, 62);
      ctx.bezierCurveTo(16, 10, 96, 2, 118, 26);
      ctx.bezierCurveTo(126, 46, 104, 68, 72, 68);
      ctx.closePath();
      const fg = ctx.createRadialGradient(40, 48, 8, 75, 36, 75);
      fg.addColorStop(0, secondary);
      fg.addColorStop(0.72, primary);
      fg.addColorStop(1, border);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = border;
      ctx.stroke();

      // Lower hindwing silhouette with gentle swallowtail scallop
      ctx.beginPath();
      ctx.moveTo(8, 66);
      ctx.bezierCurveTo(42, 62, 92, 74, 96, 98);
      ctx.bezierCurveTo(96, 118, 68, 124, 48, 114);
      ctx.bezierCurveTo(26, 112, 10, 92, 8, 66);
      ctx.closePath();
      const hg = ctx.createRadialGradient(34, 86, 6, 58, 94, 54);
      hg.addColorStop(0, secondary);
      hg.addColorStop(0.75, primary);
      hg.addColorStop(1, border);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = border;
      ctx.stroke();

      // Wing veins
      ctx.strokeStyle = border;
      ctx.lineWidth = 2.6;
      [
        [10, 58, 102, 24],
        [10, 60, 110, 46],
        [10, 64, 82, 82],
        [10, 68, 66, 108],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Bright decorative wing eyespots & edge pearls
      ctx.fillStyle = spot;
      [
        [86, 30, 7],
        [104, 42, 5.5],
        [72, 92, 6.5],
        [52, 104, 4.5],
        [98, 22, 3.8],
      ].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      disposableTex.push(tex);
      return tex;
    };

    const speciesSpecs = [
      { primary: '#ff7b1c', secondary: '#ffbe3d', border: '#1d1614', spot: '#fff7e6' }, // Monarch
      { primary: '#2aa8ff', secondary: '#7de8ff', border: '#14223b', spot: '#e6f9ff' }, // Blue Morpho
      { primary: '#ffd43b', secondary: '#fff29c', border: '#2a2216', spot: '#4fc3f7' }, // Swallowtail
      { primary: '#ff6ba8', secondary: '#ffc2dc', border: '#4a1732', spot: '#fff3f8' }, // Rose Peacock
      { primary: '#56e39f', secondary: '#b8ffda', border: '#1b4735', spot: '#fff8b8' }, // Luna Emerald
    ];

    const speciesMats = speciesSpecs.map((sp) => {
      const tex = makeButterflyWingTex(sp.primary, sp.secondary, sp.border, sp.spot);
      return trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.35,
          roughness: 0.4,
          emissive: new THREE.Color(sp.primary),
          emissiveIntensity: 0.22,
          side: THREE.DoubleSide,
        }),
      );
    });

    const bfBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x261d1c, roughness: 0.5 }));
    const bfWingPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.44));
    const bfBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.026, 0.22, 4, 8));
    const bfHeadGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
    const bfAntGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.14, 5));

    for (let i = 0; i < 14; i++) {
      const bg = new THREE.Group();
      const wMat = speciesMats[i % speciesMats.length];

      // Sculpted thorax/abdomen + head + curved antennae
      const body = new THREE.Mesh(bfBodyGeo, bfBodyMat);
      body.rotation.x = Math.PI / 2;
      const head = new THREE.Mesh(bfHeadGeo, bfBodyMat);
      head.position.set(0, 0.015, 0.14);
      const antL = new THREE.Mesh(bfAntGeo, bfBodyMat);
      antL.position.set(-0.04, 0.06, 0.19);
      antL.rotation.set(0.65, 0, 0.42);
      const antR = new THREE.Mesh(bfAntGeo, bfBodyMat);
      antR.position.set(0.04, 0.06, 0.19);
      antR.rotation.set(0.65, 0, -0.42);
      bg.add(body, head, antL, antR);

      // Hinged Right & Left wing pivots so they flap from the body centerline like real butterflies!
      const rightPivot = new THREE.Group();
      const rw = new THREE.Mesh(bfWingPlaneGeo, wMat);
      rw.rotation.x = -Math.PI / 2;
      rw.position.set(0.22, 0, 0);
      rightPivot.add(rw);

      const leftPivot = new THREE.Group();
      const lw = new THREE.Mesh(bfWingPlaneGeo, wMat);
      lw.rotation.x = -Math.PI / 2;
      lw.scale.x = -1;
      lw.position.set(-0.22, 0, 0);
      leftPivot.add(lw);

      bg.add(leftPivot, rightPivot);
      const bScale = 0.92 + (i % 3) * 0.22;
      bg.scale.setScalar(bScale);
      g.add(bg);
      conservatoryButterflies.push({
        group: bg,
        leftWing: leftPivot,
        rightWing: rightPivot,
        angle: (i / 14) * Math.PI * 2,
        radius: 1.05 + (i % 4) * 0.68,
        speed: 0.55 + (i % 3) * 0.22,
        baseY: 1.35 + (i % 5) * 0.42,
      });
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('butterfly_garden', g);
  }

  // --- 4. STARLIGHT WISHING WELL UPGRADE ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('wishing_fountain');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    // Sparkling turquoise fountain jet & crystal lotus atop the well basin
    const waterPool = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.08, 1.08, 0.1, 18)),
      waterJetMat,
    );
    waterPool.position.y = 1.06;
    const jet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 1.15, 12)),
      waterJetMat,
    );
    jet.position.y = 1.58;
    const crown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), goldMat);
    crown.position.y = 2.25;
    g.add(waterPool, jet, crown);

    // Wreath of pastel blossoms encircling the well wall
    const blossomGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 8));
    const bMats = [pastelPinkMat, pastelYellowMat, pastelBlueMat];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bl = new THREE.Mesh(blossomGeo, bMats[i % bMats.length]);
      bl.position.set(Math.cos(a) * 1.48, 0.92, Math.sin(a) * 1.48);
      g.add(bl);
    }

    // Orbiting wish sparkles
    const spGeo = trackGeo(new THREE.OctahedronGeometry(0.1, 0));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spGeo, goldMat);
      g.add(sp);
      wellSparkles.push({ mesh: sp, phase: (i / 6) * Math.PI * 2, radius: 1.65 });
    }

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('wishing_fountain', g);
  }

  // --- 5. VILLAGE LANTERN PROMENADE (4 warm glowing archways) ---
  {
    const g = new THREE.Group();
    const archSpots: Array<{ x: number; z: number; rotY: number }> = [
      { x: 0, z: 14, rotY: 0 },
      { x: 0, z: -24, rotY: 0 },
      { x: -19, z: -7, rotY: Math.PI / 2 },
      { x: 11, z: -5, rotY: Math.PI / 2 },
    ];
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 3.6, 8));
    const beamGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.22, 0.26));
    const lanternGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 10));
    lanternGeo.scale(1, 1.25, 1);

    archSpots.forEach((spot, idx) => {
      const ag = new THREE.Group();
      ag.position.set(spot.x, getTerrainHeight(spot.x, spot.z), spot.z);
      ag.rotation.y = spot.rotY;

      [-2.0, 2.0].forEach((px) => {
        const post = new THREE.Mesh(postGeo, materials.woodTimber);
        post.position.set(px, 1.8, 0);
        post.castShadow = true;
        ag.add(post);
      });
      const beam = new THREE.Mesh(beamGeo, materials.woodTimber);
      beam.position.set(0, 3.55, 0);
      beam.castShadow = true;
      ag.add(beam);

      [-1.1, 0, 1.1].forEach((lx, lIdx) => {
        const lg = new THREE.Group();
        lg.position.set(lx, 3.45, 0);
        const bulb = new THREE.Mesh(lanternGeo, lanternGlowMat);
        bulb.position.y = -0.38;
        lg.add(bulb);
        ag.add(lg);
        swayingLanterns.push({ group: lg, phase: idx * 1.3 + lIdx * 0.9 });
      });

      g.add(ag);
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('lantern_promenade', g);
  }

  // --- 6. GRAND HOME BURROW MAKEOVER (Outdoor Welcome Arch + Indoor Decor) ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('burrow_makeover');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    // Outdoor welcome flower arch & planter boxes framing Home Burrow door
    const arch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.2, 0.14, 8, 22, Math.PI)),
      pastelMintMat,
    );
    arch.position.y = 0.4;
    g.add(arch);

    const boxGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.45, 0.55));
    const flowerGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
    [-2.1, 2.1].forEach((bx) => {
      const box = new THREE.Mesh(boxGeo, materials.woodPlank);
      box.position.set(bx, 0.24, 0);
      g.add(box);
      [-0.28, 0, 0.28].forEach((fx, fi) => {
        const fl = new THREE.Mesh(
          flowerGeo,
          fi === 0 ? pastelPinkMat : fi === 1 ? pastelYellowMat : pastelBlueMat,
        );
        fl.position.set(bx + fx, 0.56, 0);
        g.add(fl);
      });
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('burrow_makeover', g);

    // Interior Home Burrow makeover group (attached when inside Home Burrow!)
    const rug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.85, 2.85, 0.03, 24)),
      pastelPinkMat,
    );
    rug.position.set(0, 0.03, 0.4);
    const rugInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 24)),
      pastelYellowMat,
    );
    rugInner.position.set(0, 0.035, 0.4);
    burrowInteriorGroup.add(rug, rugInner);

    // Two lush potted indoor ferns
    const potGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.28, 0.46, 10));
    const leafGeo = trackGeo(new THREE.SphereGeometry(0.45, 10, 8));
    [
      [-4.6, 2.6],
      [4.6, 2.6],
    ].forEach(([px, pz]) => {
      const pot = new THREE.Mesh(potGeo, berryAwningMat);
      pot.position.set(px, 0.24, pz);
      const foliage = new THREE.Mesh(leafGeo, pastelMintMat);
      foliage.position.set(px, 0.72, pz);
      burrowInteriorGroup.add(pot, foliage);
    });

    // Rotating hanging star mobile overhead
    starMobile = new THREE.Group();
    starMobile.position.set(0, 3.85, 0.2);
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 20)), goldMat);
    hoop.rotation.x = Math.PI / 2;
    starMobile.add(hoop);
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
    const sMats = [goldMat, pastelPinkMat, pastelBlueMat, pastelYellowMat];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(starGeo, sMats[i]);
      st.position.set(Math.cos(a) * 0.92, -0.35 - (i % 2) * 0.2, Math.sin(a) * 0.92);
      starMobile.add(st);
    }
    burrowInteriorGroup.add(starMobile);
    burrowInteriorGroup.visible = false;
  }

  // --- 7. BUTTERCUP MEADOW BANDSTAND ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('meadow_bandstand');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    const bandstandPlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.85, 4.2, 2.0, 8)),
      materials.stone,
    );
    bandstandPlinth.position.y = -1.0;
    bandstandPlinth.receiveShadow = true;
    const stage = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.5, 3.85, 0.52, 8)),
      materials.woodPlank,
    );
    stage.position.y = 0.26;
    stage.receiveShadow = true;
    g.add(bandstandPlinth, stage);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.1, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, creamMat);
      p.position.set(Math.cos(a) * 3.05, 2.0, Math.sin(a) * 3.05);
      p.castShadow = true;
      g.add(p);
    }
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.15, 1.9, 8)),
      pastelYellowMat,
    );
    roof.position.y = 4.45;
    roof.castShadow = true;
    const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
    finial.position.y = 5.65;
    const lectern = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.05, 8)),
      materials.woodTimber,
    );
    lectern.position.y = 1.04;
    const chime = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.06, 8, 16)), goldMat);
    chime.position.y = 3.25;
    chime.rotation.x = Math.PI / 2;
    g.add(roof, finial, lectern, chime);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('meadow_bandstand', g);
  }

  // --- 8. WESTBANK RIVERSIDE GAZEBO ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('riverside_gazebo');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    const gazeboPlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.55, 3.9, 2.0, 6)),
      materials.stone,
    );
    gazeboPlinth.position.y = -1.0;
    gazeboPlinth.receiveShadow = true;
    const deck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 3.55, 0.45, 6)),
      materials.woodPlank,
    );
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    g.add(gazeboPlinth, deck);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, materials.woodTimber);
      p.position.set(Math.cos(a) * 2.75, 1.9, Math.sin(a) * 2.75);
      p.castShadow = true;
      g.add(p);
    }
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.85, 1.75, 6)),
      skyShingleMat,
    );
    roof.position.y = 4.25;
    roof.castShadow = true;
    const chime = new THREE.Group();
    chime.position.set(0, 3.25, 0);
    const chimeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.04, 8, 16)), goldMat);
    chimeRing.rotation.x = Math.PI / 2;
    chime.add(chimeRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.65 + (i % 2) * 0.2, 8)),
        waterJetMat,
      );
      pipe.position.set(Math.cos(a) * 0.32, -0.42, Math.sin(a) * 0.32);
      chime.add(pipe);
    }
    swayingLanterns.push({ group: chime, phase: 2.4 });
    g.add(roof, chime);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('riverside_gazebo', g);
  }

  // --- 9. ORCHARD APPLE CIDER PRESS ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('orchard_cider_press');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    const pressPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.5, 2.0, 4.5)),
      materials.stone,
    );
    pressPlinth.position.y = -1.0;
    pressPlinth.receiveShadow = true;
    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.2, 0.24, 4.2)),
      materials.stone,
    );
    floor.position.y = 0.12;
    floor.receiveShadow = true;
    g.add(pressPlinth, floor);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 3.0, 8));
    [
      [-2.1, -1.6],
      [2.1, -1.6],
      [-2.1, 1.6],
      [2.1, 1.6],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.6, pz);
      post.castShadow = true;
      g.add(post);
    });
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.6, 1.5, 4)),
      berryAwningMat,
    );
    canopy.position.y = 3.85;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    g.add(canopy);

    // Central oak cider press vat & screw wheel
    const vat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 1.1, 14)),
      materials.woodPlank,
    );
    vat.position.set(0, 0.78, 0);
    const screw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8)),
      ironMat,
    );
    screw.position.set(0, 1.8, 0);
    const wheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.06, 8, 16)), goldMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0, 2.35, 0);
    g.add(vat, screw, wheel);

    // Side apple barrels
    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.82, 12));
    [-1.45, 1.45].forEach((bx) => {
      const b = new THREE.Mesh(barrelGeo, materials.woodTimber);
      b.position.set(bx, 0.65, 0.4);
      const applePile = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), berryAwningMat);
      applePile.position.set(bx, 1.08, 0.4);
      g.add(b, applePile);
    });

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('orchard_cider_press', g);
  }

  // --- 10. STARLIGHT STARGAZING PAVILION ---
  {
    const g = new THREE.Group();
    const pos = getProjectPos('starlight_pavilion');
    const gy = getTerrainHeight(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    const amethystMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c5cd6,
        emissive: 0x3b1f7a,
        emissiveIntensity: 0.4,
        roughness: 0.35,
      }),
    );

    const daisPlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.1, 4.6, 2.4, 12)),
      materials.stone,
    );
    daisPlinth.position.y = -1.2;
    daisPlinth.receiveShadow = true;
    const dais = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.6, 4.1, 0.56, 12)),
      materials.stone,
    );
    dais.position.y = 0.28;
    dais.receiveShadow = true;
    g.add(daisPlinth, dais);

    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 3.25, 10));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(pillarGeo, creamMat);
      pil.position.set(Math.cos(a) * 3.0, 2.15, Math.sin(a) * 3.0);
      pil.castShadow = true;
      g.add(pil);
    }
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      amethystMat,
    );
    dome.position.y = 3.7;
    const starSpire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), goldMat);
    starSpire.position.y = 7.45;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.1, 0.06, 8, 20)), goldMat);
    ring.position.y = 2.15;
    ring.rotation.x = 0.55;
    g.add(dome, starSpire, ring);

    g.visible = false;
    outdoorGroup.add(g);
    projectGroups.set('starlight_pavilion', g);
  }

  // --- BESPOKE PROGRESSIVELY WILD & FUNNY UPGRADE TIERS (Lv 2, 3, 4, 5) FOR ALL 10 PROJECTS ---
  const neonPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5ca8,
      emissive: 0xd92678,
      emissiveIntensity: 0.45,
      roughness: 0.28,
    }),
  );
  const neonCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x0aa2c0,
      emissiveIntensity: 0.5,
      roughness: 0.25,
    }),
  );
  const carrotOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 }),
  );
  const velvetRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc81e3a, roughness: 0.65 }),
  );
  const espressoBrownMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2a17, roughness: 0.35 }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe6f0, metalness: 0.85, roughness: 0.16 }),
  );
  const duckYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe033, roughness: 0.35 }),
  );
  const darkGlassesMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.2, metalness: 0.5 }),
  );
  const beamGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x72f2ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const rainbowMats = [
    velvetRedMat,
    carrotOrangeMat,
    pastelYellowMat,
    pastelMintMat,
    pastelBlueMat,
    neonPinkMat,
  ];

  const registerTier = (id: VillageProjectId, level: number, grp: THREE.Group) => {
    const parent = projectGroups.get(id);
    if (!parent) return;
    grp.visible = false;
    parent.add(grp);
    let map = levelTierGroups.get(id);
    if (!map) {
      map = new Map<number, THREE.Group>();
      levelTierGroups.set(id, map);
    }
    map.set(level, grp);
  };

  // Shared helper geometries for upgrades
  const uSphereSmall = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const uSphereMed = trackGeo(new THREE.SphereGeometry(0.45, 12, 10));
  const uStringGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 5));
  const uStarGeo = trackGeo(new THREE.OctahedronGeometry(0.26, 0));

  // 1. BABY BUNNY PLAYGROUND — Balloons -> Giant Carrot Bouncer -> Disco Rig -> Pink Bunny Blimp!
  {
    const lv2 = new THREE.Group();
    [-2.8, 2.8].forEach((bx, side) => {
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Group();
        const ox = bx + (i - 1.5) * 0.32;
        const oy = 2.4 + (i % 2) * 0.48;
        b.position.set(ox, oy, 1.45);
        const bal = new THREE.Mesh(uSphereSmall, rainbowMats[(i + side * 2) % rainbowMats.length]);
        bal.scale.set(0.95, 1.18, 0.95);
        const str = new THREE.Mesh(uStringGeo, creamMat);
        str.position.y = -0.82;
        b.add(bal, str);
        lv2.add(b);
        animatedBobbers.push({ obj: b, baseY: oy, amp: 0.16, speed: 2.2 + i * 0.3, phase: i + side });
      }
    });
    registerTier('bunny_playground', 2, lv2);

    const lv3 = new THREE.Group();
    const springBase = new THREE.Group();
    springBase.position.set(-2.6, 0.1, 1.2);
    for (let s = 0; s < 4; s++) {
      const coil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.055, 8, 14)), chromeMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.15 + s * 0.18;
      springBase.add(coil);
    }
    const giantCarrot = new THREE.Group();
    giantCarrot.position.set(0, 0.9, 0);
    const cBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 2.1, 12)), carrotOrangeMat);
    cBody.rotation.x = Math.PI;
    cBody.position.y = 1.05;
    cBody.castShadow = true;
    const cLeafGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.72, 6));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const lf = new THREE.Mesh(cLeafGeo, pastelMintMat);
      lf.position.set(Math.cos(a) * 0.22, 2.28, Math.sin(a) * 0.22);
      lf.rotation.z = Math.cos(a) * 0.4;
      lf.rotation.x = Math.sin(a) * 0.4;
      giantCarrot.add(lf);
    }
    giantCarrot.add(cBody);
    springBase.add(giantCarrot);
    lv3.add(springBase);
    animatedBobbers.push({ obj: giantCarrot, baseY: 0.95, amp: 0.26, speed: 4.1, phase: 0.4 });
    registerTier('bunny_playground', 3, lv3);

    const lv4 = new THREE.Group();
    const rig = new THREE.Group();
    rig.position.set(0, 3.9, 0);
    const discoBall = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.68, 1)), chromeMat);
    const discoRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.35, 0.06, 8, 22)), neonPinkMat);
    discoRing1.rotation.x = Math.PI / 2.6;
    const discoRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.35, 0.06, 8, 22)), neonCyanMat);
    discoRing2.rotation.x = -Math.PI / 2.6;
    discoRing2.rotation.y = Math.PI / 3;
    rig.add(discoBall, discoRing1, discoRing2);
    lv4.add(rig);
    animatedSpinners.push({ obj: rig, speed: 1.6, axis: 'y' });
    registerTier('bunny_playground', 4, lv4);

    const lv5 = new THREE.Group();
    const blimp = new THREE.Group();
    const hull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.2, 16, 12)), neonPinkMat);
    hull.scale.set(0.85, 0.8, 1.75);
    const stripe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.98, 0.09, 8, 20)), pastelYellowMat);
    const earGeo = trackGeo(new THREE.CapsuleGeometry(0.18, 0.95, 6, 8));
    [-0.36, 0.36].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, pastelPinkMat);
      ear.position.set(ex, 1.25, 0.55);
      ear.rotation.x = -0.3;
      blimp.add(ear);
    });
    const gondola = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.42, 1.0)), goldMat);
    gondola.position.set(0, -1.15, 0);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 8)), creamMat);
    nose.position.set(0, 0.05, 2.08);
    blimp.add(hull, stripe, gondola, nose);
    lv5.add(blimp);
    animatedOrbiters.push({ obj: blimp, cx: 0, cy: 6.9, cz: 0, radius: 4.1, speed: 0.58, phase: 0, faceTangent: true });
    registerTier('bunny_playground', 5, lv5);
  }

  // 2. HAZEL'S BAKERY PATIO — Rotating Donut -> 4-Tier Leaning Cake -> Espresso Fountain -> Pie-UFO!
  {
    const lv2 = new THREE.Group();
    const donutHolder = new THREE.Group();
    donutHolder.position.set(0, 4.15, 0);
    const dough = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.34, 12, 22)), pastelYellowMat);
    const icing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.9, 0.28, 10, 22)), neonPinkMat);
    icing.position.z = 0.09;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.07)), rainbowMats[i % rainbowMats.length]);
      sp.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.36);
      sp.rotation.z = a + 0.7;
      donutHolder.add(sp);
    }
    donutHolder.add(dough, icing);
    lv2.add(donutHolder);
    animatedSpinners.push({ obj: donutHolder, speed: 1.25, axis: 'y' });
    registerTier('bakery_patio', 2, lv2);

    const lv3 = new THREE.Group();
    const cakeTower = new THREE.Group();
    cakeTower.position.set(-2.95, 0.16, 1.35);
    const tierRadii = [0.78, 0.62, 0.46, 0.32];
    const tierTilts = [0.06, -0.1, 0.12, -0.08];
    let cy = 0.28;
    tierRadii.forEach((r, idx) => {
      const layer = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r, r * 1.03, 0.52, 16)),
        idx % 2 === 0 ? carrotOrangeMat : creamMat,
      );
      layer.position.set(idx * 0.06, cy, 0);
      layer.rotation.z = tierTilts[idx];
      layer.castShadow = true;
      cakeTower.add(layer);
      cy += 0.5;
    });
    const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8)), neonPinkMat);
    candle.position.set(0.18, cy + 0.05, 0);
    const flame = new THREE.Mesh(uStarGeo, lanternGlowMat);
    flame.position.set(0.18, cy + 0.34, 0);
    flame.scale.setScalar(0.65);
    cakeTower.add(candle, flame);
    lv3.add(cakeTower);
    registerTier('bakery_patio', 3, lv3);

    const lv4 = new THREE.Group();
    const fountain = new THREE.Group();
    fountain.position.set(2.95, 0.16, 1.25);
    [0.72, 0.5, 0.3].forEach((r, idx) => {
      const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r * 0.6, 0.24, 16)), goldMat);
      bowl.position.y = 0.45 + idx * 0.58;
      const choc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.08, 16)), espressoBrownMat);
      choc.position.y = 0.58 + idx * 0.58;
      fountain.add(bowl, choc);
    });
    const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.9, 10)), espressoBrownMat);
    spout.position.y = 1.1;
    fountain.add(spout);
    lv4.add(fountain);
    registerTier('bakery_patio', 4, lv4);

    const lv5 = new THREE.Group();
    const saucer = new THREE.Group();
    saucer.position.set(0, 6.45, 0);
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.25, 0.42, 20)), chromeMat);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), pastelYellowMat);
    dome.position.y = 0.18;
    const beam = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.65, 3.2, 16, 1, true)), beamGlowMat);
    beam.position.y = -1.78;
    const floatingPie = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 0.22, 14)), carrotOrangeMat);
    floatingPie.position.y = -1.65;
    saucer.add(rim, dome, beam, floatingPie);
    lv5.add(saucer);
    animatedSpinners.push({ obj: saucer, speed: 0.9, axis: 'y' });
    animatedBobbers.push({ obj: saucer, baseY: 6.45, amp: 0.34, speed: 1.8, phase: 1.1 });
    registerTier('bakery_patio', 5, lv5);
  }

  // 3. BUTTERFLY CONSERVATORY — Giant Sunflowers -> Crystal Monarch -> Floral Halos -> Rainbow Sky-Dome!
  {
    const lv2 = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sx = Math.cos(a) * 3.85;
      const sz = Math.sin(a) * 3.85;
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.9, 8)), pastelMintMat);
      stem.position.set(sx, 1.45, sz);
      const center = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.18, 12)), espressoBrownMat);
      center.position.set(sx, 2.95, sz);
      center.rotation.x = Math.PI / 2;
      center.rotation.z = -a;
      const petals = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.18, 8, 14)), lanternGlowMat);
      petals.position.set(sx, 2.95, sz);
      petals.rotation.y = -a + Math.PI / 2;
      lv2.add(stem, center, petals);
    }
    registerTier('butterfly_garden', 2, lv2);

    const lv3 = new THREE.Group();
    const monarch = new THREE.Group();
    monarch.position.set(0, 3.65, 0);
    const wingGeo = trackGeo(new THREE.BoxGeometry(1.65, 1.15, 0.1));
    const lw = new THREE.Mesh(wingGeo, neonCyanMat);
    lw.position.set(-0.95, 0.2, 0);
    lw.rotation.z = 0.24;
    const rw = new THREE.Mesh(wingGeo, neonPinkMat);
    rw.position.set(0.95, 0.2, 0);
    rw.rotation.z = -0.24;
    const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.16, 1.1, 6, 8)), goldMat);
    monarch.add(lw, rw, body);
    lv3.add(monarch);
    animatedSpinners.push({ obj: monarch, speed: 0.75, axis: 'y' });
    animatedBobbers.push({ obj: monarch, baseY: 3.65, amp: 0.24, speed: 2.1, phase: 0.7 });
    registerTier('butterfly_garden', 3, lv3);

    const lv4 = new THREE.Group();
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 4.9, 0);
    const haloRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.08, 8, 28)), goldMat);
    haloRing.rotation.x = Math.PI / 2;
    haloGrp.add(haloRing);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const fl = new THREE.Mesh(uSphereSmall, rainbowMats[i % rainbowMats.length]);
      fl.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6);
      haloGrp.add(fl);
    }
    lv4.add(haloGrp);
    animatedSpinners.push({ obj: haloGrp, speed: 0.85, axis: 'y' });
    registerTier('butterfly_garden', 4, lv4);

    const lv5 = new THREE.Group();
    rainbowMats.forEach((mat, idx) => {
      const arc = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(4.6 + idx * 0.22, 0.11, 8, 28, Math.PI)),
        mat,
      );
      arc.position.y = 0.25;
      lv5.add(arc);
    });
    registerTier('butterfly_garden', 5, lv5);
  }

  // 4. STARLIGHT WISHING WELL — Twin Golden Koi -> Levitating Orb -> Solar Orrery -> Golden Carrot Satellite!
  {
    const lv2 = new THREE.Group();
    [-1.75, 1.75].forEach((kx) => {
      const koi = new THREE.Group();
      koi.position.set(kx, 1.4, 0);
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.72, 6, 10)), goldMat);
      body.rotation.z = kx > 0 ? 0.65 : -0.65;
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.26, 0.4, 4)), carrotOrangeMat);
      tail.position.set(kx > 0 ? 0.35 : -0.35, -0.35, 0);
      tail.rotation.z = kx > 0 ? -0.8 : 0.8;
      koi.add(body, tail);
      lv2.add(koi);
      animatedBobbers.push({ obj: koi, baseY: 1.45, amp: 0.16, speed: 2.6, phase: kx });
    });
    registerTier('wishing_fountain', 2, lv2);

    const lv3 = new THREE.Group();
    const orb = new THREE.Group();
    orb.position.set(0, 3.65, 0);
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.58, 1)), neonCyanMat);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.06, 8, 20)), goldMat);
    ring.rotation.x = Math.PI / 3;
    orb.add(core, ring);
    lv3.add(orb);
    animatedSpinners.push({ obj: orb, speed: 1.4, axis: 'y' });
    animatedBobbers.push({ obj: orb, baseY: 3.65, amp: 0.25, speed: 2.0, phase: 0.3 });
    registerTier('wishing_fountain', 3, lv3);

    const lv4 = new THREE.Group();
    const orrery = new THREE.Group();
    orrery.position.set(0, 4.85, 0);
    const orbitTrack = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.04, 6, 28)), goldMat);
    orbitTrack.rotation.x = Math.PI / 2;
    orrery.add(orbitTrack);
    [
      { r: 1.35, c: pastelPinkMat, s: 0.24, a: 0 },
      { r: 2.15, c: pastelBlueMat, s: 0.32, a: 2.1 },
      { r: 2.75, c: pastelYellowMat, s: 0.28, a: 4.2 },
    ].forEach((p) => {
      const planet = new THREE.Mesh(uSphereMed, p.c);
      planet.scale.setScalar(p.s / 0.45);
      planet.position.set(Math.cos(p.a) * p.r, 0.15, Math.sin(p.a) * p.r);
      orrery.add(planet);
    });
    lv4.add(orrery);
    animatedSpinners.push({ obj: orrery, speed: 0.95, axis: 'y' });
    registerTier('wishing_fountain', 4, lv4);

    const lv5 = new THREE.Group();
    const sat = new THREE.Group();
    const carrotSat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 1.85, 10)), goldMat);
    carrotSat.rotation.x = Math.PI / 2;
    const panelL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.06, 0.65)), neonCyanMat);
    panelL.position.set(-1.1, 0, 0);
    const panelR = panelL.clone();
    panelR.position.set(1.1, 0, 0);
    const dish = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), neonPinkMat);
    dish.position.set(0, 0.45, 0);
    sat.add(carrotSat, panelL, panelR, dish);
    lv5.add(sat);
    animatedOrbiters.push({ obj: sat, cx: 0, cy: 6.4, cz: 0, radius: 3.1, speed: 0.72, phase: 1.2, faceTangent: true });
    registerTier('wishing_fountain', 5, lv5);
  }

  // 5. VILLAGE LANTERN PROMENADE — Tassel Banners -> Cool-Sunglasses Bunnies -> Fireworks -> Sky-Lantern Dragon!
  {
    const baseY = getTerrainHeight(0, 14);
    const lv2 = new THREE.Group();
    lv2.position.set(0, baseY, 14);
    for (let i = 0; i < 7; i++) {
      const flag = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.55, 3)), rainbowMats[i % rainbowMats.length]);
      flag.position.set(-1.8 + i * 0.6, 3.35, 0.25);
      flag.rotation.z = Math.PI;
      lv2.add(flag);
    }
    registerTier('lantern_promenade', 2, lv2);

    const lv3 = new THREE.Group();
    lv3.position.set(0, baseY, 14);
    [-2.75, 2.75].forEach((sx) => {
      const statue = new THREE.Group();
      statue.position.set(sx, 0, 0.4);
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.56, 0.6, 10)), materials.stone);
      ped.position.y = 0.3;
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.36, 0.55, 6, 10)), goldMat);
      body.position.y = 1.02;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 10, 8)), goldMat);
      head.position.y = 1.65;
      [-0.14, 0.14].forEach((ex) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.48, 4, 8)), goldMat);
        ear.position.set(ex, 2.22, 0);
        statue.add(ear);
      });
      const shades = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.14, 0.14)), darkGlassesMat);
      shades.position.set(0, 1.68, 0.3);
      statue.add(ped, body, head, shades);
      lv3.add(statue);
    });
    registerTier('lantern_promenade', 3, lv3);

    const lv4 = new THREE.Group();
    lv4.position.set(0, baseY, 14);
    [-1.4, 1.4].forEach((fx, fi) => {
      const wheel = new THREE.Group();
      wheel.position.set(fx, 4.6, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 6)), rainbowMats[i]);
        ray.rotation.z = a;
        wheel.add(ray);
      }
      lv4.add(wheel);
      animatedSpinners.push({ obj: wheel, speed: fi === 0 ? 2.1 : -2.1, axis: 'z' });
    });
    registerTier('lantern_promenade', 4, lv4);

    const lv5 = new THREE.Group();
    const dragon = new THREE.Group();
    for (let seg = 0; seg < 7; seg++) {
      const r = seg === 0 ? 0.52 : 0.42 - seg * 0.035;
      const orb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(r, 10, 8)),
        seg % 2 === 0 ? lanternGlowMat : velvetRedMat,
      );
      orb.position.set(0, Math.sin(seg * 0.9) * 0.25, -seg * 0.65);
      dragon.add(orb);
    }
    const whiskerGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6));
    [-0.36, 0.36].forEach((wx) => {
      const w = new THREE.Mesh(whiskerGeo, goldMat);
      w.position.set(wx, 0.15, 0.32);
      w.rotation.z = wx > 0 ? -0.9 : 0.9;
      dragon.add(w);
    });
    lv5.add(dragon);
    animatedOrbiters.push({ obj: dragon, cx: 0, cy: baseY + 6.4, cz: 14, radius: 5.4, speed: 0.62, phase: 0.5, faceTangent: true });
    registerTier('lantern_promenade', 5, lv5);
  }

  // 6. GRAND BURROW MAKEOVER — Red Carpet -> Topiary Bunnies & Gold Mailbox -> Floating Crown -> Rainbow Palace Beacon!
  {
    const lv2 = new THREE.Group();
    const carpet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.04, 5.2)), velvetRedMat);
    carpet.position.set(0, 0.05, -2.5);
    const trimL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.05, 5.2)), goldMat);
    trimL.position.set(-1.02, 0.055, -2.5);
    const trimR = trimL.clone();
    trimR.position.x = 1.02;
    lv2.add(carpet, trimL, trimR);
    [-1.25, 1.25].forEach((rx) => {
      [-1.0, -3.8].forEach((rz) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 8)), goldMat);
        post.position.set(rx, 0.48, rz);
        lv2.add(post);
      });
    });
    registerTier('burrow_makeover', 2, lv2);

    const lv3 = new THREE.Group();
    [-2.75, 2.75].forEach((tx) => {
      const topiary = new THREE.Group();
      topiary.position.set(tx, 0, -1.5);
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.32, 0.5, 10)), berryAwningMat);
      pot.position.y = 0.25;
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 10, 8)), pastelMintMat);
      body.position.y = 0.85;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), pastelMintMat);
      head.position.y = 1.42;
      [-0.12, 0.12].forEach((ex) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.07, 0.4, 4, 6)), pastelMintMat);
        ear.position.set(ex, 1.9, 0);
        topiary.add(ear);
      });
      topiary.add(pot, body, head);
      lv3.add(topiary);
    });
    const mPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 8)), goldMat);
    mPost.position.set(2.2, 0.58, -3.5);
    const mBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.36, 0.72)), goldMat);
    mBox.position.set(2.2, 1.24, -3.5);
    lv3.add(mPost, mBox);
    registerTier('burrow_makeover', 3, lv3);

    const lv4 = new THREE.Group();
    const crown = new THREE.Group();
    crown.position.set(0, 6.2, 4.2);
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.0, 0.55, 12, 1, true)), goldMat);
    crown.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.65, 4)), goldMat);
      spike.position.set(Math.cos(a) * 1.05, 0.55, Math.sin(a) * 1.05);
      const gem = new THREE.Mesh(uStarGeo, rainbowMats[i]);
      gem.scale.setScalar(0.55);
      gem.position.set(Math.cos(a) * 1.08, 0.02, Math.sin(a) * 1.08);
      crown.add(spike, gem);
    }
    lv4.add(crown);
    animatedSpinners.push({ obj: crown, speed: 0.9, axis: 'y' });
    animatedBobbers.push({ obj: crown, baseY: 6.2, amp: 0.28, speed: 1.9, phase: 0.2 });
    registerTier('burrow_makeover', 4, lv4);

    const lv5 = new THREE.Group();
    const beacon = new THREE.Group();
    beacon.position.set(0, 7.6, 4.2);
    const r1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.08, 8, 28)), neonPinkMat);
    r1.rotation.x = Math.PI / 3;
    const r2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.5, 0.08, 8, 28)), neonCyanMat);
    r2.rotation.x = -Math.PI / 3;
    r2.rotation.y = Math.PI / 2;
    beacon.add(r1, r2);
    lv5.add(beacon);
    animatedSpinners.push({ obj: beacon, speed: 1.15, axis: 'y' });
    registerTier('burrow_makeover', 5, lv5);
  }

  // 7. BUTTERCUP MEADOW BANDSTAND — Brass Tuba & Drums -> Neon Lights -> Disco Ball -> Floating Music Crest!
  {
    const lv2 = new THREE.Group();
    const tubaBell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.62, 1.05, 14)), goldMat);
    tubaBell.position.set(-1.45, 2.05, 0.65);
    tubaBell.rotation.z = -0.35;
    const tubaPipe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.14, 8, 16)), goldMat);
    tubaPipe.position.set(-1.45, 1.25, 0.65);
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.62, 14)), velvetRedMat);
    drum.position.set(1.45, 0.92, 0.65);
    const drumRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.05, 6, 16)), creamMat);
    drumRim.rotation.x = Math.PI / 2;
    drumRim.position.set(1.45, 1.24, 0.65);
    lv2.add(tubaBell, tubaPipe, drum, drumRim);
    registerTier('meadow_bandstand', 2, lv2);

    const lv3 = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bulb = new THREE.Mesh(uSphereSmall, i % 2 === 0 ? neonPinkMat : neonCyanMat);
      bulb.position.set(Math.cos(a) * 3.45, 3.45, Math.sin(a) * 3.45);
      lv3.add(bulb);
    }
    registerTier('meadow_bandstand', 3, lv3);

    const lv4 = new THREE.Group();
    const mDisco = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.58, 1)), chromeMat);
    mDisco.position.set(0, 2.85, 0);
    lv4.add(mDisco);
    animatedSpinners.push({ obj: mDisco, speed: 1.9, axis: 'y' });
    registerTier('meadow_bandstand', 4, lv4);

    const lv5 = new THREE.Group();
    const note = new THREE.Group();
    note.position.set(0, 6.8, 0);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.85, 8)), goldMat);
    const noteHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 12, 10)), goldMat);
    noteHead.scale.set(1.25, 0.85, 0.7);
    noteHead.position.set(-0.32, -0.78, 0);
    const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.25, 0.16)), neonPinkMat);
    flag.position.set(0.38, 0.78, 0);
    flag.rotation.z = -0.3;
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.35, 0.06, 8, 24)), neonCyanMat);
    note.add(stem, noteHead, flag, halo);
    lv5.add(note);
    animatedSpinners.push({ obj: note, speed: 1.25, axis: 'y' });
    animatedBobbers.push({ obj: note, baseY: 6.8, amp: 0.3, speed: 2.1, phase: 0.6 });
    registerTier('meadow_bandstand', 5, lv5);
  }

  // 8. WESTBANK RIVERSIDE GAZEBO — Spyglass -> Giant Rubber Ducky -> Captain's Wheel -> Pirate Crow's Nest!
  {
    const lv2 = new THREE.Group();
    const sPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 1.2, 8)), goldMat);
    sPost.position.set(1.65, 1.05, 1.2);
    const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.08, 0.95, 10)), goldMat);
    scope.rotation.x = Math.PI / 2 - 0.18;
    scope.position.set(1.65, 1.65, 1.35);
    lv2.add(sPost, scope);
    registerTier('riverside_gazebo', 2, lv2);

    const lv3 = new THREE.Group();
    const ducky = new THREE.Group();
    ducky.position.set(0, 5.55, 0);
    const dBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.82, 14, 10)), duckYellowMat);
    dBody.scale.set(0.95, 0.82, 1.25);
    const dHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 12, 10)), duckYellowMat);
    dHead.position.set(0, 0.78, 0.52);
    const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.45, 8)), carrotOrangeMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.72, 1.08);
    ducky.add(dBody, dHead, beak);
    lv3.add(ducky);
    animatedBobbers.push({ obj: ducky, baseY: 5.55, amp: 0.16, speed: 2.5, phase: 0.9 });
    registerTier('riverside_gazebo', 3, lv3);

    const lv4 = new THREE.Group();
    const helm = new THREE.Group();
    helm.position.set(-1.6, 1.45, 1.4);
    const wheelRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.07, 8, 16)), materials.woodTimber);
    helm.add(wheelRim);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6)), goldMat);
      sp.rotation.z = (i / 6) * Math.PI;
      helm.add(sp);
    }
    lv4.add(helm);
    animatedSpinners.push({ obj: helm, speed: 0.85, axis: 'z' });
    registerTier('riverside_gazebo', 4, lv4);

    const lv5 = new THREE.Group();
    const nest = new THREE.Group();
    nest.position.set(0, 7.6, 0);
    const basket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 0.85, 0.85, 12)), materials.woodPlank);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 8)), goldMat);
    mast.position.y = 1.1;
    const pFlag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.72, 0.08)), darkGlassesMat);
    pFlag.position.set(0.7, 1.75, 0);
    const emblem = new THREE.Mesh(uStarGeo, goldMat);
    emblem.position.set(0.7, 1.75, 0.08);
    nest.add(basket, mast, pFlag, emblem);
    lv5.add(nest);
    animatedSpinners.push({ obj: nest, speed: 0.7, axis: 'y' });
    animatedBobbers.push({ obj: nest, baseY: 7.6, amp: 0.32, speed: 1.7, phase: 0.4 });
    registerTier('riverside_gazebo', 5, lv5);
  }

  // 9. ORCHARD APPLE CIDER PRESS — Giant Apple -> Mega Cider Mug -> Juggling Gears -> Cider Jetpack Fountain!
  {
    const lv2 = new THREE.Group();
    const gApple = new THREE.Group();
    gApple.position.set(0, 5.15, 0);
    const aSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.82, 14, 12)), velvetRedMat);
    aSphere.scale.set(1.06, 0.96, 1.06);
    const aStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 8)), materials.woodTimber);
    aStem.position.y = 0.85;
    const aLeaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 6)), pastelMintMat);
    aLeaf.scale.set(1.6, 0.35, 0.8);
    aLeaf.position.set(0.32, 0.96, 0);
    gApple.add(aSphere, aStem, aLeaf);
    lv2.add(gApple);
    animatedSpinners.push({ obj: gApple, speed: 0.8, axis: 'y' });
    registerTier('orchard_cider_press', 2, lv2);

    const lv3 = new THREE.Group();
    const mug = new THREE.Group();
    mug.position.set(2.9, 0.2, 1.0);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.58, 1.45, 14)), materials.woodPlank);
    cup.position.y = 0.72;
    const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.09, 8, 14, Math.PI)), goldMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.62, 0.78, 0);
    const foam = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.66, 12, 8)), creamMat);
    foam.scale.set(1.08, 0.55, 1.08);
    foam.position.y = 1.5;
    mug.add(cup, handle, foam);
    lv3.add(mug);
    registerTier('orchard_cider_press', 3, lv3);

    const lv4 = new THREE.Group();
    const gears = new THREE.Group();
    gears.position.set(0, 6.2, 0);
    const gRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.1, 8, 24)), goldMat);
    gRing.rotation.x = Math.PI / 2;
    gears.add(gRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ap = new THREE.Mesh(uSphereSmall, i % 2 === 0 ? velvetRedMat : goldMat);
      ap.position.set(Math.cos(a) * 1.75, 0.18, Math.sin(a) * 1.75);
      gears.add(ap);
    }
    lv4.add(gears);
    animatedSpinners.push({ obj: gears, speed: 1.55, axis: 'y' });
    registerTier('orchard_cider_press', 4, lv4);

    const lv5 = new THREE.Group();
    const jetpack = new THREE.Group();
    const tankL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 1.15, 10)), goldMat);
    tankL.position.set(-0.42, 0, 0);
    const tankR = tankL.clone();
    tankR.position.set(0.42, 0, 0);
    const jetPlume = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.45, 12)), lanternGlowMat);
    jetPlume.rotation.x = Math.PI;
    jetPlume.position.set(0, -1.1, 0);
    jetpack.add(tankL, tankR, jetPlume);
    lv5.add(jetpack);
    animatedOrbiters.push({ obj: jetpack, cx: 0, cy: 7.4, cz: 0, radius: 2.8, speed: 0.95, phase: 2.0, faceTangent: true });
    registerTier('orchard_cider_press', 5, lv5);
  }

  // 10. STARLIGHT PAVILION — Dual Telescopes -> Saturn Rings -> Constellation Mobile -> Friendly Bunny UFO!
  {
    const lv2 = new THREE.Group();
    [-2.4, 2.4].forEach((tx) => {
      const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 1.5, 8)), goldMat);
      stand.position.set(tx, 1.0, 1.8);
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.14, 1.6, 12)), goldMat);
      tube.position.set(tx, 1.9, 1.95);
      tube.rotation.x = -0.65;
      lv2.add(stand, tube);
    });
    registerTier('starlight_pavilion', 2, lv2);

    const lv3 = new THREE.Group();
    const saturn = new THREE.Group();
    saturn.position.set(0, 5.15, 0);
    const sRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.5, 0.14, 8, 32)), goldMat);
    sRing1.rotation.set(Math.PI / 2.35, 0.25, 0);
    const sRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.15, 0.08, 8, 32)), neonPinkMat);
    sRing2.rotation.set(Math.PI / 2.35, 0.25, 0);
    saturn.add(sRing1, sRing2);
    lv3.add(saturn);
    animatedSpinners.push({ obj: saturn, speed: 0.55, axis: 'y' });
    registerTier('starlight_pavilion', 3, lv3);

    const lv4 = new THREE.Group();
    const mobile = new THREE.Group();
    mobile.position.set(0, 8.2, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(uStarGeo, i % 2 === 0 ? neonCyanMat : goldMat);
      st.position.set(Math.cos(a) * 2.4, Math.sin(a * 2) * 0.55, Math.sin(a) * 2.4);
      mobile.add(st);
    }
    lv4.add(mobile);
    animatedSpinners.push({ obj: mobile, speed: 1.05, axis: 'y' });
    registerTier('starlight_pavilion', 4, lv4);

    const lv5 = new THREE.Group();
    const ufo = new THREE.Group();
    const uDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 1.4, 0.45, 22)), chromeMat);
    const uDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), neonCyanMat);
    uDome.position.y = 0.2;
    [-0.4, 0.4].forEach((ex) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.16, 0.85, 6, 8)), neonPinkMat);
      ear.position.set(ex, 1.45, 0);
      ufo.add(ear);
    });
    const tBeam = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 3.8, 18, 1, true)), beamGlowMat);
    tBeam.position.y = -2.1;
    ufo.add(uDisc, uDome, tBeam);
    lv5.add(ufo);
    animatedOrbiters.push({ obj: ufo, cx: 0, cy: 10.6, cz: 0, radius: 3.4, speed: 0.52, phase: 0 });
    animatedSpinners.push({ obj: ufo, speed: 1.1, axis: 'y' });
    registerTier('starlight_pavilion', 5, lv5);
  }

  // Generate creative 3D visual expansions for Levels 6–20 across all 10 projects
  buildLevels6To20Meshes({
    registerTier,
    trackGeo,
    trackMat,
    materials: {
      goldMat,
      creamMat,
      neonPinkMat,
      neonCyanMat,
      carrotOrangeMat,
      velvetRedMat,
      chromeMat,
      duckYellowMat,
      pastelPinkMat,
      pastelYellowMat,
      pastelBlueMat,
      pastelMintMat,
      lanternGlowMat,
      beamGlowMat,
      rainbowMats,
    },
    animatedSpinners,
    animatedBobbers,
    animatedOrbiters,
  });

  const syncBuilt = (
    builtIds: VillageProjectId[],
    projectLevels: Record<string, number> = {},
  ) => {
    const builtSet = new Set(builtIds);
    projectGroups.forEach((grp, id) => {
      const isBuilt = builtSet.has(id);
      grp.visible = isBuilt;
      if (!popInAnims.has(id)) {
        grp.scale.set(1, 1, 1);
      }
      const lvl = isBuilt ? Math.max(1, projectLevels[id] ?? 1) : 0;
      const tiers = levelTierGroups.get(id);
      if (tiers) {
        tiers.forEach((tierGrp, tierLvl) => {
          tierGrp.visible = lvl >= tierLvl;
        });
      }
    });
    burrowInteriorGroup.visible = builtSet.has('burrow_makeover');
  };

  const setCanBuild = (canBuild: boolean) => {
    canBuildAny = canBuild;
    if (workshopReadyBadge) {
      workshopReadyBadge.visible = canBuild;
    }
  };

  const playBuildCelebration = (projectId: VillageProjectId) => {
    craneCelebrateTimer = 3.2;
    const grp = projectGroups.get(projectId);
    if (grp) {
      grp.visible = true;
      grp.scale.set(0.25, 0.05, 0.25);
      popInAnims.set(projectId, 0);
    }
  };

  const update = (time: number, dt: number, playerPos?: THREE.Vector3) => {
    // Smooth elastic pop-in construction animation for newly built projects (always run!)
    if (popInAnims.size > 0) {
      popInAnims.forEach((progress, id) => {
        const next = Math.min(1, progress + dt * 1.05);
        const grp = projectGroups.get(id);
        if (grp) {
          const s =
            next >= 1
              ? 1
              : 1 +
                Math.pow(2, -9 * next) * Math.sin((next * 10 - 0.75) * ((2 * Math.PI) / 3)) * 0.45 -
                (1 - next) * (1 - next) * 0.92;
          const clamped = Math.max(0.05, s);
          grp.scale.set(
            THREE.MathUtils.lerp(0.65, 1, Math.min(1, next * 1.4)),
            clamped,
            THREE.MathUtils.lerp(0.65, 1, Math.min(1, next * 1.4)),
          );
        }
        if (next >= 1) {
          if (grp) grp.scale.set(1, 1, 1);
          popInAnims.delete(id);
        } else {
          popInAnims.set(id, next);
        }
      });
    }

    if (starMobile && burrowInteriorGroup.visible) {
      starMobile.rotation.y = time * 0.6;
    }

    // Skip far-away outdoor village animations when player is deep in another region (invisible behind fog!)
    const nearVillage =
      !playerPos ||
      !outdoorGroup.visible ||
      playerPos.x * playerPos.x + playerPos.z * playerPos.z < 115 * 115;

    if (outdoorGroup.visible && nearVillage) {
      // Animate Carpenter's Workshop crane jib, swinging lumber bundle, & golden hammer apex
      if (craneCelebrateTimer > 0) {
        craneCelebrateTimer = Math.max(0, craneCelebrateTimer - dt);
      }
      const craneSpeed = craneCelebrateTimer > 0 ? 1.85 : 0.28;
      craneAngle += dt * craneSpeed;
      if (workshopCraneBoom) {
        workshopCraneBoom.rotation.y =
          craneCelebrateTimer > 0 ? craneAngle : Math.sin(craneAngle) * 0.72;
      }
      if (workshopCraneLoad) {
        const swingAmp = craneCelebrateTimer > 0 ? 0.22 : 0.07;
        workshopCraneLoad.rotation.z = Math.sin(time * 2.4) * swingAmp;
        workshopCraneLoad.rotation.x = Math.cos(time * 1.9) * swingAmp * 0.6;
      }
      if (workshopApexHammer) {
        workshopApexHammer.rotation.y = time * (craneCelebrateTimer > 0 ? 4.5 : 1.15);
      }
      if (workshopReadyBadge && canBuildAny) {
        workshopReadyBadge.rotation.y = time * 1.75;
        workshopReadyBadge.position.y = 4.75 + Math.sin(time * 3.2) * 0.16;
      }
      if (workshopRingMat) {
        workshopRingMat.opacity = canBuildAny
          ? 0.56 + Math.sin(time * 3.8) * 0.22
          : 0.3;
        workshopRingMat.color.setHex(canBuildAny ? 0x58d4ff : 0x3fa7e8);
      }

      if (seesawBeam && projectGroups.get('bunny_playground')?.visible) {
        seesawBeam.rotation.z = Math.sin(time * 1.8) * 0.24;
      }
      if (playgroundSwingSeat && projectGroups.get('bunny_playground')?.visible) {
        playgroundSwingSeat.rotation.x = Math.sin(time * 2.1) * 0.26;
      }

      if (projectGroups.get('butterfly_garden')?.visible) {
        for (const b of conservatoryButterflies) {
          const a = b.angle + time * b.speed;
          const x = Math.cos(a) * b.radius;
          const z = Math.sin(a * 2) * b.radius * 0.68;
          const dx = -Math.sin(a) * b.radius;
          const dz = Math.cos(a * 2) * 2 * b.radius * 0.68;
          b.group.position.set(
            x,
            b.baseY + Math.sin(time * 2.6 + b.angle) * 0.28,
            z,
          );
          b.group.rotation.y = Math.atan2(dx, dz);
          b.group.rotation.x = 0.18 + Math.sin(time * 3.1 + b.angle) * 0.1;
          const flap = 0.15 + Math.sin(time * 13 + b.angle * 3) * 0.78;
          b.leftWing.rotation.z = -flap;
          b.rightWing.rotation.z = flap;
        }
      }

      if (projectGroups.get('wishing_fountain')?.visible) {
        for (const s of wellSparkles) {
          const a = time * 1.4 + s.phase;
          s.mesh.position.set(
            Math.cos(a) * s.radius,
            1.45 + Math.sin(time * 2.8 + s.phase) * 0.45,
            Math.sin(a) * s.radius,
          );
          s.mesh.rotation.y = time * 2.5;
        }
      }

      if (projectGroups.get('lantern_promenade')?.visible) {
        for (const l of swayingLanterns) {
          l.group.rotation.z = Math.sin(time * 1.7 + l.phase) * 0.08;
        }
      }
    }

    // Animate bespoke Lv 2-5 upgrade flourishes only when visible & reasonably close
    if (!outdoorGroup.visible) return;
    for (let i = 0; i < animatedSpinners.length; i++) {
      const s = animatedSpinners[i];
      if (!s.obj.parent?.visible || !s.obj.parent.parent?.visible) continue;
      if (s.axis === 'z') s.obj.rotation.z = time * s.speed;
      else if (s.axis === 'x') s.obj.rotation.x = time * s.speed;
      else s.obj.rotation.y = time * s.speed;
    }
    for (let i = 0; i < animatedBobbers.length; i++) {
      const b = animatedBobbers[i];
      if (!b.obj.parent?.visible || !b.obj.parent.parent?.visible) continue;
      b.obj.position.y = b.baseY + Math.sin(time * b.speed + b.phase) * b.amp;
    }
    for (let i = 0; i < animatedOrbiters.length; i++) {
      const o = animatedOrbiters[i];
      if (!o.obj.parent?.visible || !o.obj.parent.parent?.visible) continue;
      const a = time * o.speed + o.phase;
      const nx = o.cx + Math.cos(a) * o.radius;
      const nz = o.cz + Math.sin(a) * o.radius;
      o.obj.position.set(nx, o.cy + Math.sin(time * 1.6 + o.phase) * 0.35, nz);
      if (o.faceTangent) {
        const dx = -Math.sin(a);
        const dz = Math.cos(a);
        o.obj.rotation.y = Math.atan2(dx, dz);
      }
    }
  };

  return {
    outdoorGroup,
    burrowInteriorGroup,
    syncBuilt,
    setCanBuild,
    playBuildCelebration,
    update,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTex.forEach((t) => t.dispose());
    },
  };
}
