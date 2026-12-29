import {
  BurrowRoomId,
  DecorMount,
  DecorRoomTag,
  DecorTier,
  DecorTypeTag,
} from './types';
import { DECOR_CATALOG_100 } from './decorCatalog100';

// ============================================================================
// SINGLE DATA-DRIVEN DECOR CATALOG
// Add hundreds more items simply by appending to DECOR_CATALOG below —
// store filters, Mystery Crates, upgrades, stacking, and saves read this list.
// ============================================================================

export type DecorFunSound =
  | 'squish_boing'
  | 'duck_squeak'
  | 'volcano_erupt'
  | 'rocket_whoosh'
  | 'fancy_chime'
  | 'pop'
  | 'burp_puff'
  | 'shy_squeak'
  | 'sneeze_pop'
  | 'boing_spin'
  | 'ufo_beam'
  | 'chatter_clack'
  | 'toaster_ding'
  | 'splash_fountain';

export type DecorFunAnim =
  | 'squish'
  | 'duck_salute'
  | 'marshmallow_erupt'
  | 'rocket_boost'
  | 'sparkle_sway'
  | 'burp_bounce'
  | 'shy_hide'
  | 'mouse_peek'
  | 'wiggle_wave'
  | 'sneeze_chomp'
  | 'cuckoo_pop'
  | 'toast_launch'
  | 'snowman_wave'
  | 'sofa_scurry'
  | 'spin_bounce'
  | 'ufo_hover'
  | 'dino_chatter';

export interface DecorUpgradeLevel {
  level: 0 | 1 | 2;
  name: string;
  priceCarrots?: number;
  priceGolden?: number;
  tagline: string;
}

export type DecorFindSource =
  | 'lodge'
  | 'fishing'
  | 'garden'
  | 'orders'
  | 'chests'
  | 'minigames'
  | 'digging';

export const DECOR_FIND_SOURCE_LABELS: Record<DecorFindSource, string> = {
  lodge: 'Grand Hare Lodge',
  fishing: 'Fishing & Ponds',
  garden: 'Burrow Garden',
  orders: 'Village Market Orders',
  chests: 'Treasure Chests',
  minigames: 'Mini-Games & Courses',
  digging: 'Digging Burrow Rooms',
};

export interface DecorCatalogItem {
  id: string;
  name: string;
  tier: DecorTier;
  rooms: DecorRoomTag[];
  type: DecorTypeTag;
  mount: DecorMount;
  /** Carrots price for buyable items (cozy 10-40, fancy 50-100, silly 80-150, ridiculous 150-300). */
  priceCarrots?: number;
  /** Golden carrots price for buyable Unhinged items (3-5). */
  priceGolden?: number;
  /** If true, cannot be bought directly — only found via world exploration, activities, or crates! */
  foundOnly?: boolean;
  /** Themed world activity where this item drops first! */
  findSource?: DecorFindSource;
  /** Optional Burrow room ID whose excavation guarantees this signature centerpiece. */
  digRoomId?: BurrowRoomId;
  /** Optional Grand Hare Lodge room ID that exclusively awards this item. */
  lodgeRoomId?: string;
  /** Hint shown in store for found-only items (or extra flavor). */
  hint: string;
  /** Can other items be stacked on top of this item? */
  canSupportStack?: boolean;
  /** Local height (meters at scale 1) where stacked objects rest. */
  stackTopY?: number;
  /** Approx footprint radius (meters at scale 1) for door clearing & collision hop-out. */
  radius: number;
  /** Base height (meters at scale 1) for bounding / wall clearing. */
  height: number;
  /** Default thumbnail accent hexes (color choices are free and don't count as new items!). */
  accentHex: string;
  secondaryHex: string;
  /** Interactive gag for Silly or higher items (and upgraded Rocket Throne!). */
  fun?: {
    label: string;
    anim: DecorFunAnim;
    sound: DecorFunSound;
    toastLine: string;
  };
  /** Optional 3-stage distinct visual upgrades (0=Normal, 1=Fancy, 2=Ridiculous). */
  upgrades?: [DecorUpgradeLevel, DecorUpgradeLevel, DecorUpgradeLevel];
}

export interface DecorTierMeta {
  id: DecorTier;
  label: string;
  colorHex: string;
  softBgHex: string;
  borderHex: string;
  dropWeight: number;
}

export const DECOR_TIERS: Record<DecorTier, DecorTierMeta> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    colorHex: '#2f8a52',
    softBgHex: '#eefbf2',
    borderHex: '#9adbb1',
    dropWeight: 48,
  },
  fancy: {
    id: 'fancy',
    label: 'Fancy',
    colorHex: '#9c6c18',
    softBgHex: '#fff9e6',
    borderHex: '#e6ca80',
    dropWeight: 28,
  },
  silly: {
    id: 'silly',
    label: 'Silly',
    colorHex: '#c45b1a',
    softBgHex: '#fff3e8',
    borderHex: '#f0b98e',
    dropWeight: 14,
  },
  ridiculous: {
    id: 'ridiculous',
    label: 'Ridiculous',
    colorHex: '#a33575',
    softBgHex: '#fdf0f7',
    borderHex: '#e6a3cb',
    dropWeight: 7,
  },
  unhinged: {
    id: 'unhinged',
    label: 'Unhinged',
    colorHex: '#5435b0',
    softBgHex: '#f3efff',
    borderHex: '#bfb0ed',
    dropWeight: 3,
  },
};

export const DECOR_ROOM_FILTERS: Array<{ id: DecorRoomTag | 'all'; label: string }> = [
  { id: 'all', label: 'All Rooms' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'living_room', label: 'Living Room' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'garden', label: 'Garden' },
  { id: 'anything', label: 'Anything Goes' },
];

export const DECOR_TYPE_FILTERS: Array<{ id: DecorTypeTag | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'seating', label: 'Seating' },
  { id: 'beds', label: 'Beds' },
  { id: 'tables', label: 'Tables' },
  { id: 'lights', label: 'Lights' },
  { id: 'plants', label: 'Plants' },
  { id: 'wall', label: 'Wall' },
  { id: 'ceiling', label: 'Ceiling' },
  { id: 'rugs', label: 'Rugs' },
  { id: 'clutter', label: 'Clutter' },
  { id: 'weird', label: 'Weird Stuff' },
];

/** Free color swatches shared across items (never count as separate items!). */
export const FREE_DECOR_COLORS: Array<{ index: number; name: string; hex: string }> = [
  { index: 0, name: 'Original', hex: '#ffffff' },
  { index: 1, name: 'Sage', hex: '#b7dec0' },
  { index: 2, name: 'Peach', hex: '#f7cbb2' },
  { index: 3, name: 'Butter', hex: '#f8e39d' },
  { index: 4, name: 'Berry', hex: '#efb8cf' },
  { index: 5, name: 'Sky', hex: '#b8dcf0' },
  { index: 6, name: 'Lavender', hex: '#cbc3f2' },
  { index: 7, name: 'Walnut', hex: '#c8a789' },
];

export const MYSTERY_CRATE_COST_CARROTS = 40;
export const SILLY_PITY_THRESHOLD = 8;
export const CHEST_DECOR_REFILL_MS = 24 * 60 * 60 * 1000;

export function isSillyOrHigher(tier: DecorTier): boolean {
  return tier === 'silly' || tier === 'ridiculous' || tier === 'unhinged';
}

// ============================================================================
// FIRST 8 HERO ITEMS (visual approval checkpoint before building remaining 32)
// Covers all 5 tiers: 3 Cozy, 2 Fancy, 1 Silly, 1 Ridiculous, 1 Unhinged
// ============================================================================
export const DECOR_CATALOG: DecorCatalogItem[] = [
  // 1. Cozy · Seating · UPGRADEABLE (Lv0 Plush Sofa -> Lv1 Royal Throne -> Lv2 Rocket Throne!)
  {
    id: 'plush_sofa',
    name: 'Plush Meadow Sofa',
    tier: 'cozy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'seating',
    mount: 'f',
    priceCarrots: 30,
    hint: 'Super squishy rolled arms. Upgrades all the way to a Rocket Throne!',
    radius: 1.45,
    height: 1.15,
    accentHex: '#7da87f',
    secondaryHex: '#f5dfb8',
    fun: {
      label: 'Test Rocket Jets',
      anim: 'rocket_boost',
      sound: 'rocket_whoosh',
      toastLine: 'Whoooosh! Seatbelts recommended in the Living Room!',
    },
    upgrades: [
      { level: 0, name: 'Plush Meadow Sofa', tagline: 'Cozy tufted cushions & oak legs' },
      {
        level: 1,
        name: 'Velvet Crown Throne',
        priceCarrots: 65,
        tagline: 'Tall crimson velvet back & gleaming brass crown trim',
      },
      {
        level: 2,
        name: 'Rocket-Powered Throne',
        priceCarrots: 140,
        tagline: 'Golden winged throne with twin roaring side thrusters!',
      },
    ],
  },

  // 2. Cozy · Tables · Stackable parent!
  {
    id: 'tea_table',
    name: 'Turned-Oak Tea Table',
    tier: 'cozy',
    rooms: ['kitchen', 'living_room', 'garden'],
    type: 'tables',
    mount: 'f',
    priceCarrots: 28,
    hint: 'Stack teapots and clutter right on top — moving the table moves them too!',
    canSupportStack: true,
    stackTopY: 0.94,
    radius: 1.05,
    height: 0.94,
    accentHex: '#c68950',
    secondaryHex: '#f5e4c7',
  },

  // 3. Cozy · Clutter · Stacks smoothly on tables!
  {
    id: 'carrot_teapot',
    name: 'Buttered Carrot Teapot',
    tier: 'cozy',
    rooms: ['kitchen', 'living_room', 'anything'],
    type: 'clutter',
    mount: 'o',
    priceCarrots: 15,
    hint: 'Plump glazed teapot with a leaf lid. Drop it onto any table or the floor!',
    radius: 0.38,
    height: 0.48,
    accentHex: '#f4c55b',
    secondaryHex: '#d46c44',
  },

  // 4. Fancy · Beds
  {
    id: 'canopy_bed',
    name: 'Carved Canopy Bed',
    tier: 'fancy',
    rooms: ['bedroom', 'anything'],
    type: 'beds',
    mount: 'f',
    priceCarrots: 85,
    hint: 'Carved four-poster rosewood frame with billowing silk valances & golden finials.',
    radius: 1.75,
    height: 2.85,
    accentHex: '#b85c6b',
    secondaryHex: '#f7ebd4',
  },

  // 5. Fancy · Ceiling mount!
  {
    id: 'carrot_chandelier',
    name: 'Carrot Crystal Chandelier',
    tier: 'fancy',
    rooms: ['living_room', 'kitchen', 'bedroom', 'anything'],
    type: 'ceiling',
    mount: 'c',
    priceCarrots: 70,
    hint: 'Hangs right from any ceiling with glowing faceted carrot drops!',
    radius: 1.05,
    height: 1.35,
    accentHex: '#f2a23a',
    secondaryHex: '#e6c25b',
  },

  // 6. Silly · Beds · Interactive bounce & syrup wobble!
  {
    id: 'pancake_bed',
    name: 'Pancake-Stack Bed',
    tier: 'silly',
    rooms: ['bedroom', 'kitchen', 'anything'],
    type: 'beds',
    mount: 'f',
    priceCarrots: 110,
    hint: 'Four fluffy flapjacks, oozing maple glaze & a giant pat of butter pillow.',
    radius: 1.65,
    height: 1.25,
    accentHex: '#e3a252',
    secondaryHex: '#ffe878',
    fun: {
      label: 'Bounce on Pancakes',
      anim: 'squish',
      sound: 'squish_boing',
      toastLine: 'Splat-boing! Extra maple syrup squished out the sides!',
    },
  },

  // 7. Ridiculous · Weird Stuff · Interactive rubber duck captain!
  {
    id: 'soup_bathtub',
    name: 'Soup Bathtub & Captain Duck',
    tier: 'ridiculous',
    rooms: ['bathroom', 'kitchen', 'anything'],
    type: 'weird',
    mount: 'f',
    priceCarrots: 195,
    hint: 'Clawfoot tub brimming with warm carrot broth and one very serious duck captain.',
    radius: 1.45,
    height: 1.2,
    accentHex: '#f28b30',
    secondaryHex: '#ffe04d',
    fun: {
      label: 'Salute Duck Captain',
      anim: 'duck_salute',
      sound: 'duck_squeak',
      toastLine: 'Quack-aye! Captain Duck orders extra noodles on deck!',
    },
  },

  // 8. Unhinged · Weird Stuff · FOUND-ONLY (shows outline + funny hint in store!)
  {
    id: 'volcano_fireplace',
    name: 'Marshmallow Volcano Hearth',
    tier: 'unhinged',
    rooms: ['living_room', 'garden', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    hint: 'Found in chests, Mystery Crates, fishing, orders, or digging! Apparently ducks hide volcanoes under rugs.',
    radius: 1.55,
    height: 2.35,
    accentHex: '#63534d',
    secondaryHex: '#fff5ee',
    fun: {
      label: 'Erupt Marshmallows',
      anim: 'marshmallow_erupt',
      sound: 'volcano_erupt',
      toastLine: 'KABOOF! Perfectly toasted marshmallows raining everywhere!',
    },
  },

  // ==========================================================================
  // ITEMS 9–40 (32 new original pieces completing the 40-item launch set!)
  // ==========================================================================

  // ---- COZY (9 new -> 12 total) ----
  {
    id: 'quilted_bed',
    name: 'Quilted Patchwork Bed',
    tier: 'cozy',
    rooms: ['bedroom', 'anything'],
    type: 'beds',
    mount: 'f',
    priceCarrots: 36,
    hint: 'Warm stitched rainbow squares & two marshmallow-soft pillows.',
    radius: 1.55,
    height: 1.15,
    accentHex: '#d97b66',
    secondaryHex: '#f6e4bd',
  },
  {
    id: 'woven_rug',
    name: 'Braided Blossom Rug',
    tier: 'cozy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'rugs',
    mount: 'f',
    priceCarrots: 18,
    hint: 'Hand-braided meadow rings that warm up any burrow floor.',
    radius: 1.65,
    height: 0.08,
    accentHex: '#e08d6c',
    secondaryHex: '#f5d98a',
  },
  {
    id: 'acorn_lamp',
    name: 'Glowing Acorn Lamp',
    tier: 'cozy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'lights',
    mount: 'o',
    priceCarrots: 24,
    hint: 'Warm amber glow tucked inside a carved oak acorn cap. Stacks on tables!',
    radius: 0.42,
    height: 0.72,
    accentHex: '#f4c65c',
    secondaryHex: '#8a5731',
  },
  {
    id: 'potted_fern',
    name: 'Sunlit Potted Fern',
    tier: 'cozy',
    rooms: ['garden', 'living_room', 'bathroom', 'anything'],
    type: 'plants',
    mount: 'f',
    priceCarrots: 20,
    hint: 'Lush curling fronds in a warm terracotta pot.',
    radius: 0.62,
    height: 1.18,
    accentHex: '#5ca363',
    secondaryHex: '#c9764f',
  },
  {
    id: 'bunny_wreath',
    name: 'Pressed Daisy Wreath',
    tier: 'cozy',
    rooms: ['living_room', 'kitchen', 'bedroom', 'anything'],
    type: 'wall',
    mount: 'w',
    priceCarrots: 16,
    hint: 'Cheerful daisies woven around leafy twigs. Hangs on any curved wall!',
    radius: 0.7,
    height: 0.95,
    accentHex: '#fff5d9',
    secondaryHex: '#63a358',
  },
  {
    id: 'round_stool',
    name: 'Toadstool Oak Stool',
    tier: 'cozy',
    rooms: ['kitchen', 'garden', 'bedroom', 'anything'],
    type: 'seating',
    mount: 'f',
    priceCarrots: 14,
    hint: 'Chubby spotted mushroom cap seat with sturdy rounded stem.',
    radius: 0.56,
    height: 0.62,
    accentHex: '#d65f4b',
    secondaryHex: '#fff1d9',
  },
  {
    id: 'herb_rack',
    name: 'Kitchen Herb Rack',
    tier: 'cozy',
    rooms: ['kitchen', 'garden'],
    type: 'wall',
    mount: 'w',
    priceCarrots: 22,
    hint: 'Tiny drying bundles of mint, sage, and rosemary on an oak peg rail.',
    radius: 0.78,
    height: 0.72,
    accentHex: '#6aa664',
    secondaryHex: '#b37a49',
  },
  {
    id: 'cookie_jar',
    name: 'Carrot Cookie Jar',
    tier: 'cozy',
    rooms: ['kitchen', 'anything'],
    type: 'clutter',
    mount: 'o',
    priceCarrots: 12,
    hint: 'Plump cream jar hiding suspiciously crunchy bunny biscuits. Stacks on tables!',
    radius: 0.34,
    height: 0.52,
    accentHex: '#f7e9d0',
    secondaryHex: '#e6843c',
  },
  {
    id: 'reading_desk',
    name: 'Cozy Study Desk',
    tier: 'cozy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    priceCarrots: 38,
    hint: 'Warm walnut writing desk with brass drawer pulls. Stack lamps & clutter on top!',
    canSupportStack: true,
    stackTopY: 0.92,
    radius: 1.15,
    height: 0.92,
    accentHex: '#8d5b34',
    secondaryHex: '#e0b34f',
  },

  // ---- FANCY (6 new -> 8 total) ----
  {
    id: 'velvet_loveseat',
    name: 'Tufted Velvet Loveseat',
    tier: 'fancy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'seating',
    mount: 'f',
    priceCarrots: 72,
    hint: 'Plush curved berry-velvet seat with gleaming brass shell trim.',
    radius: 1.38,
    height: 1.18,
    accentHex: '#a84768',
    secondaryHex: '#e3b853',
  },
  {
    id: 'marble_coffee_table',
    name: 'Cream Marble Tea Table',
    tier: 'fancy',
    rooms: ['living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    priceCarrots: 68,
    hint: 'Polished oval marble top on arched brass hairpin legs. Great for stacking!',
    canSupportStack: true,
    stackTopY: 0.68,
    radius: 1.18,
    height: 0.68,
    accentHex: '#f5efe6',
    secondaryHex: '#d8ab4a',
  },
  {
    id: 'brass_floor_lamp',
    name: 'Golden Tulip Floor Lamp',
    tier: 'fancy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'lights',
    mount: 'f',
    priceCarrots: 58,
    hint: 'Tall graceful stem cradling three warm frosted glass tulip shades.',
    radius: 0.58,
    height: 2.38,
    accentHex: '#dba942',
    secondaryHex: '#fff3c4',
  },
  {
    id: 'gilded_mirror',
    name: 'Gilded Oval Mirror',
    tier: 'fancy',
    rooms: ['bedroom', 'bathroom', 'anything'],
    type: 'wall',
    mount: 'w',
    priceCarrots: 64,
    hint: 'Ornate gold leaf scroll frame with shimmering sky-tinted glass.',
    radius: 0.72,
    height: 1.35,
    accentHex: '#dfb147',
    secondaryHex: '#b8e0f5',
  },
  {
    id: 'persian_rug',
    name: 'Royal Meadow Carpet',
    tier: 'fancy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'rugs',
    mount: 'f',
    priceCarrots: 55,
    hint: 'Layered burgundy & gold woven medallion carpet with cream fringes.',
    radius: 1.95,
    height: 0.08,
    accentHex: '#8d2b43',
    secondaryHex: '#e3b853',
  },
  {
    id: 'rose_topiary',
    name: 'Heart-Trimmed Rose Topiary',
    tier: 'fancy',
    rooms: ['garden', 'living_room', 'anything'],
    type: 'plants',
    mount: 'f',
    priceCarrots: 62,
    hint: 'Sculpted leafy heart dotted with rosy blooms in a fluted cream urn.',
    radius: 0.72,
    height: 1.85,
    accentHex: '#4f8f54',
    secondaryHex: '#e86f8c',
  },

  // ---- SILLY (7 new -> 8 total, ALL interactive!) ----
  {
    id: 'burping_chair',
    name: 'Chair That Burps',
    tier: 'silly',
    rooms: ['living_room', 'kitchen', 'anything'],
    type: 'seating',
    mount: 'f',
    priceCarrots: 95,
    hint: 'Suspiciously whoopee-cushioned armchair. Tap it if you dare!',
    radius: 0.92,
    height: 1.15,
    accentHex: '#e37b4b',
    secondaryHex: '#f8d26a',
    fun: {
      label: 'Sit & Burp',
      anim: 'burp_bounce',
      sound: 'burp_puff',
      toastLine: 'BRR-PFFT! Excuse me, says the armchair.',
    },
  },
  {
    id: 'shy_lamp',
    name: 'Shy Blushing Lamp',
    tier: 'silly',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'lights',
    mount: 'o',
    priceCarrots: 88,
    hint: 'Gets stage fright when looked at. Tap to watch it hide behind its shade!',
    radius: 0.48,
    height: 0.92,
    accentHex: '#ffb0c4',
    secondaryHex: '#fff3d6',
    fun: {
      label: 'Compliment Lamp',
      anim: 'shy_hide',
      sound: 'shy_squeak',
      toastLine: 'Eep! *hides glowing face under lampshade*',
    },
  },
  {
    id: 'cheese_table',
    name: 'Giant Swiss Cheese Table',
    tier: 'silly',
    rooms: ['kitchen', 'living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    priceCarrots: 92,
    hint: 'Holey cheddar wedge that holds teapots — and one tiny mouse roommate.',
    canSupportStack: true,
    stackTopY: 0.88,
    radius: 1.15,
    height: 0.88,
    accentHex: '#f5c747',
    secondaryHex: '#d99829',
    fun: {
      label: 'Knock on Cheese',
      anim: 'mouse_peek',
      sound: 'shy_squeak',
      toastLine: 'Squeak! A polite mouse popped out of hole #3!',
    },
  },
  {
    id: 'pickle_rug',
    name: 'Smiling Pickle Rug',
    tier: 'silly',
    rooms: ['bathroom', 'kitchen', 'anything'],
    type: 'rugs',
    mount: 'f',
    priceCarrots: 82,
    hint: 'Giant fuzzy dill pickle with googly confidence. Wiggles on tap!',
    radius: 1.65,
    height: 0.14,
    accentHex: '#67a64d',
    secondaryHex: '#a8d66b',
    fun: {
      label: 'Tickle Pickle',
      anim: 'wiggle_wave',
      sound: 'squish_boing',
      toastLine: 'Wiggle-wiggle! That pickle is weirdly proud of itself.',
    },
  },
  {
    id: 'sneezy_plant',
    name: 'Sneezy Venus Flytrap',
    tier: 'silly',
    rooms: ['garden', 'bathroom', 'anything'],
    type: 'plants',
    mount: 'f',
    priceCarrots: 105,
    hint: 'Dramatic spotted houseplant allergic to pollen. Bless you!',
    radius: 0.72,
    height: 1.55,
    accentHex: '#5ea856',
    secondaryHex: '#e35d73',
    fun: {
      label: 'Tickle Leaf',
      anim: 'sneeze_chomp',
      sound: 'sneeze_pop',
      toastLine: 'AH-CHOMP! *sprays imaginary flower dust everywhere*',
    },
  },
  {
    id: 'cuckoo_clock',
    name: 'Confused Cuckoo Clock',
    tier: 'silly',
    rooms: ['living_room', 'kitchen', 'anything'],
    type: 'wall',
    mount: 'w',
    priceCarrots: 98,
    hint: 'Swears it is always Snack O-Clock. Hangs on any curved wall!',
    radius: 0.65,
    height: 1.38,
    accentHex: '#9c5a32',
    secondaryHex: '#f5d273',
    fun: {
      label: 'Check Time',
      anim: 'cuckoo_pop',
      sound: 'toaster_ding',
      toastLine: 'CUCKOO! It is officially Half Past Carrot!',
    },
  },
  {
    id: 'toaster_crown',
    name: 'Royal Pop-Up Toaster',
    tier: 'silly',
    rooms: ['kitchen', 'anything'],
    type: 'clutter',
    mount: 'o',
    priceCarrots: 84,
    hint: 'Chrome toaster wearing a tiny crown. Launches buttered toast sky-high!',
    radius: 0.42,
    height: 0.56,
    accentHex: '#cad4de',
    secondaryHex: '#e6b157',
    fun: {
      label: 'Pop Toast!',
      anim: 'toast_launch',
      sound: 'toaster_ding',
      toastLine: 'DING! Perfectly golden toast achieved low orbit!',
    },
  },

  // ---- RIDICULOUS (6 new -> 7 total, ALL interactive!) ----
  {
    id: 'snowman_fridge',
    name: 'Fridge With Snowman Inside',
    tier: 'ridiculous',
    rooms: ['kitchen', 'anything'],
    type: 'weird',
    mount: 'f',
    priceCarrots: 220,
    hint: 'Pastel retro fridge rented out to a tiny polite snowman who guards your carrots.',
    radius: 1.05,
    height: 2.38,
    accentHex: '#89d4dc',
    secondaryHex: '#ffffff',
    fun: {
      label: 'Open Fridge',
      anim: 'snowman_wave',
      sound: 'splash_fountain',
      toastLine: 'Brrr! The snowman says you are out of pickles again!',
    },
  },
  {
    id: 'wandering_sofa',
    name: 'Wandering Cloud Sofa',
    tier: 'ridiculous',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'seating',
    mount: 'f',
    priceCarrots: 245,
    hint: 'Fluffy marshmallow sofa with four sneaky sneakers that tries to sneak away!',
    radius: 1.48,
    height: 1.18,
    accentHex: '#d9ecff',
    secondaryHex: '#ff6e54',
    fun: {
      label: 'Psst! Run!',
      anim: 'sofa_scurry',
      sound: 'boing_spin',
      toastLine: 'Hey! Come back here, you sneaky sofa!',
    },
  },
  {
    id: 'giant_donut_bed',
    name: 'Frosted Donut Bed',
    tier: 'ridiculous',
    rooms: ['bedroom', 'kitchen', 'anything'],
    type: 'beds',
    mount: 'f',
    priceCarrots: 210,
    hint: 'Pink strawberry glaze, giant rainbow sprinkles, and one dangerously comfy hole.',
    radius: 1.65,
    height: 0.92,
    accentHex: '#ff8fb8',
    secondaryHex: '#e6a857',
    fun: {
      label: 'Spin Donut',
      anim: 'spin_bounce',
      sound: 'boing_spin',
      toastLine: 'Wheee! Sprinkles went absolutely everywhere!',
    },
  },
  {
    id: 'cloud_swing',
    name: 'Raincloud Chandelier',
    tier: 'ridiculous',
    rooms: ['bedroom', 'bathroom', 'anything'],
    type: 'ceiling',
    mount: 'c',
    priceCarrots: 185,
    hint: 'Fluffy ceiling stormcloud with dangling crystal raindrops and glowing bolts.',
    radius: 1.12,
    height: 1.25,
    accentHex: '#b4cce6',
    secondaryHex: '#ffe052',
    fun: {
      label: 'Tiny Storm',
      anim: 'sparkle_sway',
      sound: 'splash_fountain',
      toastLine: 'Pitter-patter! A cozy pocket-sized thunderstorm!',
    },
  },
  {
    id: 'pizza_table',
    name: 'Spinning Pepperoni Table',
    tier: 'ridiculous',
    rooms: ['kitchen', 'living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    priceCarrots: 175,
    hint: 'Golden-crust lazy Susan pizza table. Holds teapots & spins on tap!',
    canSupportStack: true,
    stackTopY: 0.86,
    radius: 1.22,
    height: 0.86,
    accentHex: '#f5be4f',
    secondaryHex: '#d64731',
    fun: {
      label: 'Spin Pizza!',
      anim: 'spin_bounce',
      sound: 'boing_spin',
      toastLine: 'Extra cheese centrifugal force engaged!',
    },
  },
  {
    id: 'gnome_hot_tub',
    name: 'Disco Duck Fountain',
    tier: 'ridiculous',
    rooms: ['garden', 'bathroom', 'anything'],
    type: 'plants',
    mount: 'f',
    priceCarrots: 265,
    hint: 'Stone lily fountain crowned by a spinning golden mirror-ball duck.',
    radius: 1.25,
    height: 1.65,
    accentHex: '#7fd6e8',
    secondaryHex: '#ffe04d',
    fun: {
      label: 'Party Mode!',
      anim: 'duck_salute',
      sound: 'splash_fountain',
      toastLine: 'Quack-a-disco! The fountain is vibing hard!',
    },
  },

  // ---- TOTALLY UNHINGED (4 new -> 5 total, golden carrots or Found Only!) ----
  {
    id: 'ufo_bed',
    name: 'UFO Abduction Bed',
    tier: 'unhinged',
    rooms: ['bedroom', 'anything'],
    type: 'beds',
    mount: 'f',
    priceGolden: 4,
    hint: 'Beams you straight up into the comfiest alien nap in the galaxy.',
    radius: 1.72,
    height: 2.35,
    accentHex: '#7a8a9e',
    secondaryHex: '#63ffbe',
    fun: {
      label: 'Beam Me Up!',
      anim: 'ufo_hover',
      sound: 'ufo_beam',
      toastLine: 'BWEE-OOOH! Nap abduction initiated!',
    },
  },
  {
    id: 'dino_sweater',
    name: 'Dino Skeleton in Knit Sweater',
    tier: 'unhinged',
    rooms: ['living_room', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    hint: 'Found in chests, Mystery Crates, fishing, orders, or digging! Grandma knitted him a sweater because bones get chilly.',
    radius: 1.38,
    height: 2.45,
    accentHex: '#f5ecd9',
    secondaryHex: '#e85b6c',
    fun: {
      label: 'Admire Sweater',
      anim: 'dino_chatter',
      sound: 'chatter_clack',
      toastLine: 'Clack-clack! Feeling positively fetching in handmade wool!',
    },
  },
  {
    id: 'moon_aquarium',
    name: 'Floating Moon Jelly Tank',
    tier: 'unhinged',
    rooms: ['bedroom', 'bathroom', 'anything'],
    type: 'ceiling',
    mount: 'c',
    priceGolden: 3,
    hint: 'Zero-gravity glass dome full of glowing dancing moon jellyfish!',
    radius: 1.05,
    height: 1.48,
    accentHex: '#4f6ad9',
    secondaryHex: '#94fff0',
    fun: {
      label: 'Pulse Jellies',
      anim: 'sparkle_sway',
      sound: 'ufo_beam',
      toastLine: 'Blooop! Glowing moon jellies did a synchronized flip!',
    },
  },
  {
    id: 'cheese_throne',
    name: 'Turbo Hamster-Wheel Throne',
    tier: 'unhinged',
    rooms: ['living_room', 'anything'],
    type: 'seating',
    mount: 'f',
    foundOnly: true,
    hint: 'Found in chests, Mystery Crates, fishing, orders, or digging! Zero steering wheel, maximum ham-speed.',
    radius: 1.48,
    height: 2.15,
    accentHex: '#e3a84f',
    secondaryHex: '#ff6f3d',
    fun: {
      label: 'Spin Wheel!',
      anim: 'rocket_boost',
      sound: 'rocket_whoosh',
      toastLine: 'ZOOOOOOM! Hamster horsepower hits 9,000!',
    },
  },
  ...DECOR_CATALOG_100,

  // --- GRAND HARE LODGE: BUBBLE BATHHOUSE (4 Lodge-Only Mansion Items) ---
  {
    id: 'bath_duck_lamp',
    name: 'Rubber Duck Nightlight',
    tier: 'cozy',
    rooms: ['bathroom', 'bedroom', 'anything'],
    type: 'lights',
    mount: 'o',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_bathhouse',
    hint: 'Found in the Grand Hare Lodge Bubble Bathhouse (2/6 Bathhouse treasures).',
    radius: 0.42,
    height: 0.62,
    accentHex: '#ffd84d',
    secondaryHex: '#ff9636',
  },
  {
    id: 'bath_towel_warmer',
    name: 'Plush Spa Towel Caddy',
    tier: 'fancy',
    rooms: ['bathroom', 'bedroom', 'anything'],
    type: 'tables',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_bathhouse',
    hint: 'Found in the Grand Hare Lodge Bubble Bathhouse (4/6 Bathhouse treasures).',
    canSupportStack: true,
    stackTopY: 0.92,
    radius: 0.72,
    height: 1.05,
    accentHex: '#7ad8cf',
    secondaryHex: '#dfb255',
  },
  {
    id: 'bath_bubble_fountain',
    name: 'Squeaky Duck Bubble Fountain',
    tier: 'silly',
    rooms: ['bathroom', 'living_room', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_bathhouse',
    hint: 'Reward for finding all 5 hiding ducks in the Bubble Bathhouse!',
    radius: 0.85,
    height: 1.38,
    accentHex: '#72d4cc',
    secondaryHex: '#ffd84d',
    fun: {
      label: 'Splash & Squeak',
      anim: 'wiggle_wave',
      sound: 'duck_squeak',
      toastLine: 'SQUEAK-SPLASH! Soap bubbles drift everywhere!',
    },
  },
  {
    id: 'bath_royal_clawfoot_tub',
    name: 'Royal Bubble Clawfoot Tub',
    tier: 'ridiculous',
    rooms: ['bathroom', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_bathhouse',
    hint: 'Complete all 6 treasures in the Grand Hare Lodge Bubble Bathhouse!',
    radius: 1.42,
    height: 1.35,
    accentHex: '#f6fbfb',
    secondaryHex: '#e6b84c',
    fun: {
      label: 'Bubble Cascade!',
      anim: 'duck_salute',
      sound: 'splash_fountain',
      toastLine: 'SPLISH-SPLASH! Admiral Duck salutes from a mountain of bubbles!',
    },
  },

  // --- GRAND HARE LODGE: OBSERVATORY (4 Lodge-Only Mansion Items) ---
  {
    id: 'obs_star_globe',
    name: 'Glowing Constellation Globe',
    tier: 'cozy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'lights',
    mount: 'o',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_observatory',
    hint: 'Found in the Grand Hare Lodge Observatory (2/6 Observatory treasures).',
    radius: 0.48,
    height: 0.78,
    accentHex: '#4f7df3',
    secondaryHex: '#f5cb5c',
  },
  {
    id: 'obs_zodiac_rug',
    name: 'Midnight Star-Chart Rug',
    tier: 'fancy',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'rugs',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_observatory',
    hint: 'Found in the Grand Hare Lodge Observatory (4/6 Observatory treasures).',
    radius: 1.55,
    height: 0.08,
    accentHex: '#25336b',
    secondaryHex: '#f5cb5c',
  },
  {
    id: 'obs_shooting_star_lamp',
    name: 'Comet-Tail Floor Lamp',
    tier: 'silly',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'lights',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_observatory',
    hint: 'Reward for matching 3 constellations in the Observatory!',
    radius: 0.56,
    height: 1.85,
    accentHex: '#ffd95e',
    secondaryHex: '#6ca0ff',
    fun: {
      label: 'Wish on Comet!',
      anim: 'wiggle_wave',
      sound: 'fancy_chime',
      toastLine: 'WHOOSH! Sparkling stardust trails curl around the room!',
    },
  },
  {
    id: 'obs_royal_orrery',
    name: 'Grand Brass Solar Orrery',
    tier: 'ridiculous',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_observatory',
    hint: 'Complete all 6 treasures in the Grand Hare Lodge Observatory!',
    radius: 1.05,
    height: 1.65,
    accentHex: '#e6b84c',
    secondaryHex: '#63b3ed',
    fun: {
      label: 'Spin the Planets!',
      anim: 'wiggle_wave',
      sound: 'fancy_chime',
      toastLine: 'WHIRR-TING! Tiny golden planets orbit in glittering harmony!',
    },
  },

  // --- GRAND HARE LODGE: COSTUME ATTIC (4 Lodge-Only Mansion Items) ---
  {
    id: 'attic_hat_stand',
    name: 'Feathered Bunny Hat Tree',
    tier: 'cozy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_costume_attic',
    hint: 'Found in the Grand Hare Lodge Costume Attic (2/6 Attic treasures).',
    radius: 0.58,
    height: 1.72,
    accentHex: '#d95b8c',
    secondaryHex: '#f5cb5c',
  },
  {
    id: 'attic_steamer_trunk',
    name: 'Velvet Brass Steamer Trunk',
    tier: 'fancy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_costume_attic',
    hint: 'Found in the Grand Hare Lodge Costume Attic (4/6 Attic treasures).',
    canSupportStack: true,
    stackTopY: 0.76,
    radius: 0.92,
    height: 0.78,
    accentHex: '#7d3c7a',
    secondaryHex: '#e6b84c',
  },
  {
    id: 'attic_funhouse_mirror',
    name: 'Wobbly Funhouse Mirror',
    tier: 'silly',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_costume_attic',
    hint: 'Reward for matching the portrait outfit in the Costume Attic!',
    radius: 0.72,
    height: 1.95,
    accentHex: '#f0b849',
    secondaryHex: '#9be2f5',
    fun: {
      label: 'Strike a Silly Pose!',
      anim: 'wiggle_wave',
      sound: 'squish_boing',
      toastLine: 'BOING-WOBBLE! Your ears look ten feet tall in the mirror!',
    },
  },
  {
    id: 'attic_velvet_vanity',
    name: 'Starlight Dressing Vanity',
    tier: 'ridiculous',
    rooms: ['bedroom', 'bathroom', 'anything'],
    type: 'tables',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_costume_attic',
    hint: 'Complete all 6 treasures in the Grand Hare Lodge Costume Attic!',
    canSupportStack: true,
    stackTopY: 0.88,
    radius: 1.15,
    height: 1.75,
    accentHex: '#f5a6c6',
    secondaryHex: '#f2c85b',
    fun: {
      label: 'Glamour Twirl!',
      anim: 'wiggle_wave',
      sound: 'fancy_chime',
      toastLine: 'SPARKLE! Vanity bulbs twinkle like a grand premiere!',
    },
  },

  // --- GRAND HARE LODGE: TOY WORKSHOP (4 Lodge-Only Mansion Items) ---
  {
    id: 'toy_rocking_bunny',
    name: 'Carved Rocking Bunny',
    tier: 'cozy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'seating',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_toy_workshop',
    hint: 'Found in the Grand Hare Lodge Toy Workshop (2/6 Workshop treasures).',
    radius: 0.75,
    height: 0.96,
    accentHex: '#d98c4e',
    secondaryHex: '#e05a4f',
  },
  {
    id: 'toy_clockwork_shelf',
    name: 'Toymaker’s Painted Shelf',
    tier: 'fancy',
    rooms: ['bedroom', 'living_room', 'anything'],
    type: 'tables',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_toy_workshop',
    hint: 'Found in the Grand Hare Lodge Toy Workshop (4/6 Workshop treasures).',
    canSupportStack: true,
    stackTopY: 1.12,
    radius: 0.95,
    height: 1.25,
    accentHex: '#4f9fd6',
    secondaryHex: '#f4c24f',
  },
  {
    id: 'toy_jack_in_box',
    name: 'Giant Bunny Jack-in-the-Box',
    tier: 'silly',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_toy_workshop',
    hint: 'Reward for fixing the Toy Train in the Toy Workshop!',
    radius: 0.74,
    height: 1.35,
    accentHex: '#e3554b',
    secondaryHex: '#ffd24c',
    fun: {
      label: 'Crank the Handle!',
      anim: 'wiggle_wave',
      sound: 'squish_boing',
      toastLine: 'SPROING! A giggling spring-bunny pops straight out!',
    },
  },
  {
    id: 'toy_train_table',
    name: 'Chugging Alpine Train Table',
    tier: 'ridiculous',
    rooms: ['living_room', 'bedroom', 'anything'],
    type: 'weird',
    mount: 'f',
    foundOnly: true,
    findSource: 'lodge',
    lodgeRoomId: 'grand_lodge_toy_workshop',
    hint: 'Complete all 6 treasures in the Grand Hare Lodge Toy Workshop!',
    radius: 1.32,
    height: 0.98,
    accentHex: '#d64545',
    secondaryHex: '#4eb373',
    fun: {
      label: 'Blow Train Whistle!',
      anim: 'wiggle_wave',
      sound: 'fancy_chime',
      toastLine: 'CHOO-CHOO! The miniature Alpine Express zips around the track!',
    },
  },
];

export const DECOR_CATALOG_BY_ID = new Map<string, DecorCatalogItem>(
  DECOR_CATALOG.map((item) => [item.id, item]),
);

export function getDigRoomRewardItem(roomId: BurrowRoomId): DecorCatalogItem | undefined {
  return DECOR_CATALOG.find((item) => item.digRoomId === roomId);
}

/** Legacy fixed-spot IDs map gracefully so older saves never lose items or visuals! */
export const LEGACY_TO_CATALOG_MAP: Record<string, string> = {
  cc_seating: 'plush_sofa',
  ml_seating: 'plush_sofa',
  gp_seating: 'plush_sofa',
  sn_seating: 'plush_sofa',
  cc_table: 'tea_table',
  ml_table: 'tea_table',
  gp_table: 'tea_table',
  sn_table: 'tea_table',
  cc_top_teapot: 'carrot_teapot',
  gp_top_vase: 'carrot_teapot',
  cc_bed: 'canopy_bed',
  ml_bed: 'canopy_bed',
  gp_bed: 'canopy_bed',
  sn_bed: 'pancake_bed',
  cc_hanging: 'carrot_chandelier',
  ml_hanging: 'carrot_chandelier',
  gp_hanging: 'carrot_chandelier',
  sn_hanging: 'carrot_chandelier',
  ml_bonus_hearth: 'volcano_fireplace',
};

export function resolveCatalogItem(id: string): DecorCatalogItem | undefined {
  const direct = DECOR_CATALOG_BY_ID.get(id);
  if (direct) return direct;
  const mapped = LEGACY_TO_CATALOG_MAP[id];
  return mapped ? DECOR_CATALOG_BY_ID.get(mapped) : undefined;
}

export function getFullSellRefund(item: DecorCatalogItem, upgradeLevel = 0): { carrots: number; goldenCarrots: number } {
  let carrots = item.priceCarrots ?? 0;
  let goldenCarrots = item.priceGolden ?? 0;
  if (item.upgrades) {
    for (let lv = 1; lv <= upgradeLevel; lv++) {
      const upg = item.upgrades[lv];
      if (!upg) continue;
      carrots += upg.priceCarrots ?? 0;
      goldenCarrots += upg.priceGolden ?? 0;
    }
  }
  return { carrots, goldenCarrots };
}

export function formatItemPrice(item: DecorCatalogItem): string {
  if (item.foundOnly) return 'Found Only';
  if (item.priceGolden && item.priceGolden > 0) {
    return `${item.priceGolden} Golden`;
  }
  if (item.priceCarrots && item.priceCarrots > 0) {
    return `${item.priceCarrots} carrots`;
  }
  return 'Free';
}

export function getFilteredCatalog(opts: {
  room: DecorRoomTag | 'all';
  type: DecorTypeTag | 'all';
  search: string;
  sort: 'default' | 'price_asc' | 'price_desc';
  onlyOwned: boolean;
  ownedIds: Set<string>;
}): DecorCatalogItem[] {
  const q = opts.search.trim().toLowerCase();
  const list = DECOR_CATALOG.filter((item) => {
    if (opts.onlyOwned && !opts.ownedIds.has(item.id)) return false;
    if (opts.room !== 'all' && !item.rooms.includes(opts.room) && !item.rooms.includes('anything')) {
      return false;
    }
    if (opts.type !== 'all' && item.type !== opts.type) return false;
    if (q) {
      const hay = `${item.name} ${item.tier} ${item.type} ${item.rooms.join(' ')} ${item.hint}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const effectivePrice = (it: DecorCatalogItem) => {
    if (it.foundOnly) return 99999;
    if (it.priceGolden) return 1000 + it.priceGolden * 100;
    return it.priceCarrots ?? 0;
  };

  if (opts.sort === 'price_asc') {
    list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
  } else if (opts.sort === 'price_desc') {
    list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
  }
  return list;
}

/**
 * Picks an unowned item using themed world source pools, tier rarity weights,
 * and the 8-find Silly+ pity counter.
 * - When `preferredSource` is provided, prioritizes unowned items tagged for that activity/location.
 * - Once that source's pool is complete, seamlessly falls back to general unowned finds
 *   (excluding digging-only room centerpieces unless digging).
 * - Never returns a duplicate — returns null when every catalog item is already owned!
 */
export function rollUnownedDecorFind(
  ownedIds: string[],
  findsWithoutSilly: number,
  seed = Math.random(),
  preferredSource?: DecorFindSource,
): { item: DecorCatalogItem | null; nextFindsWithoutSilly: number; wasPityGuaranteed: boolean } {
  const owned = new Set(ownedIds);
  const allUnowned = DECOR_CATALOG.filter((item) => !owned.has(item.id) && !item.lodgeRoomId);
  if (allUnowned.length === 0) {
    return { item: null, nextFindsWithoutSilly: 0, wasPityGuaranteed: false };
  }

  const eligibleFallback =
    preferredSource === 'digging'
      ? allUnowned
      : allUnowned.filter((item) => item.findSource !== 'digging');
  const baseUnowned = eligibleFallback.length > 0 ? eligibleFallback : allUnowned;

  const sourceMatched = preferredSource
    ? baseUnowned.filter((item) => item.findSource === preferredSource)
    : [];

  const forceSilly = findsWithoutSilly >= SILLY_PITY_THRESHOLD;
  let pool: DecorCatalogItem[];
  if (sourceMatched.length > 0) {
    const sillyMatched = sourceMatched.filter((item) => isSillyOrHigher(item.tier));
    pool = forceSilly && sillyMatched.length > 0 ? sillyMatched : sourceMatched;
  } else {
    const sillyUnowned = baseUnowned.filter((item) => isSillyOrHigher(item.tier));
    pool = forceSilly && sillyUnowned.length > 0 ? sillyUnowned : baseUnowned;
  }

  let totalWeight = 0;
  for (const it of pool) totalWeight += DECOR_TIERS[it.tier].dropWeight;
  let roll = Math.max(0, Math.min(0.9999, seed)) * totalWeight;
  let chosen = pool[pool.length - 1];
  for (const it of pool) {
    roll -= DECOR_TIERS[it.tier].dropWeight;
    if (roll <= 0) {
      chosen = it;
      break;
    }
  }

  const gotSilly = isSillyOrHigher(chosen.tier);
  return {
    item: chosen,
    nextFindsWithoutSilly: gotSilly ? 0 : findsWithoutSilly + 1,
    wasPityGuaranteed: forceSilly && gotSilly,
  };
}
