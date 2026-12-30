import { BossKind } from './types';

/**
 * The 30 worlds of Bunny Brigade. Each world is ten levels long.
 * There are ten kinds of place. The road visits them by day, again at sunset, then by moonlight.
 */
export type TreeKind = 'round' | 'pine' | 'palm' | 'mushroom' | 'lollipop' | 'cactus' | 'crystal';
export type TimeOfDay = 'day' | 'sunset' | 'night';

export interface Place {
  /** Grass or sand: base, light patches, dark patches. */
  ground: [string, string, string];
  /** Multiplied over the pale paving stones. */
  road: number;
  tree: TreeKind;
  /** Leaf color choices (0 to 1 around the color wheel), then how strong and how light. */
  hues: number[];
  leaf: [saturation: number, light: number];
  /** Now and then a tree in a second color. */
  accent: { chance: number; hue: number; saturation: number; light: number };
  bushes: 'leaf' | 'rock';
  flowers: number[];
  /** How thickly flowers and little mushrooms grow, from 0 to 1. */
  blooms: number;
  mushrooms: number;
  /** Extra brightness for snow and sand. */
  shine: number;
  rocks: number;
  river: [edge: string, foam: string, water: string, shine: string];
  path: [edge: string, middle: string];
  /** What the little critters wear here. */
  hat: number;
  coat: number;
}

const FLOWERS = [0xffffff, 0xff8fb6, 0xffd84d, 0xb79bff, 0xff7a5c];
const WATER: Place['river'] = ['#efdca0', '#d9f7f2', '#3cc3d8', '#66dbe6'];
const DIRT: Place['path'] = ['#e2c27c', '#f3dda2'];
const NO_ACCENT = { chance: 0, hue: 0, saturation: 0, light: 0 };

const PLACES = {
  meadow: {
    ground: ['#5fae3c', '#94cd4a', '#348430'],
    road: 0xffffff,
    tree: 'round',
    hues: [0.27, 0.3, 0.33, 0.24, 0.36],
    leaf: [0.6, 0.35],
    accent: { chance: 0.12, hue: 0.93, saturation: 0.75, light: 0.68 },
    bushes: 'leaf',
    flowers: FLOWERS,
    blooms: 1,
    mushrooms: 1,
    shine: 1,
    rocks: 0xdad6cc,
    river: WATER,
    path: DIRT,
    hat: 0xe8352e,
    coat: 0x2f7fd0,
  },
  autumn: {
    ground: ['#b0a043', '#e0bd55', '#8a7a2c'],
    road: 0xfff0dc,
    tree: 'round',
    hues: [0.05, 0.08, 0.11, 0.02, 0.13],
    leaf: [0.85, 0.42],
    accent: { chance: 0.15, hue: 0.98, saturation: 0.75, light: 0.42 },
    bushes: 'leaf',
    flowers: [0xffb03a, 0xffe08a, 0xd9542b],
    blooms: 0.5,
    mushrooms: 0.8,
    shine: 1,
    rocks: 0xcdbfa8,
    river: ['#d9b878', '#e6f3e4', '#3f9fb0', '#74c8cc'],
    path: ['#c08a4a', '#e6bd7c'],
    hat: 0x3d8b45,
    coat: 0x8a4fa8,
  },
  snow: {
    ground: ['#e6eff8', '#ffffff', '#bcd2e8'],
    road: 0xdfeaff,
    tree: 'pine',
    hues: [0.43, 0.46, 0.4],
    leaf: [0.32, 0.42],
    accent: { chance: 0.45, hue: 0.58, saturation: 0.3, light: 0.88 },
    bushes: 'rock',
    flowers: [0xffffff, 0xbfe2ff],
    blooms: 0.12,
    mushrooms: 0,
    shine: 1.5,
    rocks: 0xf4f9ff,
    river: ['#ffffff', '#e8f8ff', '#8fd0ee', '#c4ecfa'],
    path: ['#a9bfd6', '#cddcec'],
    hat: 0x2f6fd8,
    coat: 0xd9433f,
  },
  blossom: {
    ground: ['#86c065', '#c4e08a', '#5a9c50'],
    road: 0xfff0f2,
    tree: 'round',
    hues: [0.93, 0.95, 0.91, 0.97],
    leaf: [0.72, 0.66],
    accent: { chance: 0.25, hue: 0.3, saturation: 0.5, light: 0.42 },
    bushes: 'leaf',
    flowers: [0xffffff, 0xff8fb6, 0xffc4dc],
    blooms: 0.7,
    mushrooms: 0,
    shine: 1,
    rocks: 0xe6dcd8,
    river: ['#f2e0c4', '#ffffff', '#5cc8d8', '#95e2e6'],
    path: ['#dcb08a', '#f6dcc0'],
    hat: 0x6a4fc4,
    coat: 0x36a58c,
  },
  beach: {
    ground: ['#efd694', '#fbeabb', '#dcb96c'],
    road: 0xf6fbff,
    tree: 'palm',
    hues: [0.3, 0.27, 0.33],
    leaf: [0.6, 0.38],
    accent: NO_ACCENT,
    bushes: 'leaf',
    flowers: [0xff6f61, 0xffffff, 0xffb347],
    blooms: 0.25,
    mushrooms: 0,
    shine: 1.15,
    rocks: 0xfff1e0,
    river: ['#fff0c4', '#ffffff', '#22b8d6', '#6fe0ea'],
    path: ['#cfa765', '#e4c78c'],
    hat: 0xf0592b,
    coat: 0x1f9fb8,
  },
  mushroom: {
    ground: ['#3f8a62', '#6cb884', '#25624a'],
    road: 0xeef4ea,
    tree: 'mushroom',
    hues: [0.4, 0.44, 0.36, 0.48],
    leaf: [0.5, 0.34],
    accent: NO_ACCENT,
    bushes: 'leaf',
    flowers: [0xd8b4ff, 0x9ff0e0, 0xffffff],
    blooms: 0.5,
    mushrooms: 1,
    shine: 1.1,
    rocks: 0xb8c8bc,
    river: ['#8fb88a', '#d4fff0', '#38b0a0', '#7ce0c8'],
    path: ['#9c8a5c', '#c8b684'],
    hat: 0xf2a32c,
    coat: 0x7a4bb0,
  },
  lavender: {
    ground: ['#8f7cc4', '#bba4e4', '#6858a0'],
    road: 0xfaf4ff,
    tree: 'round',
    hues: [0.75, 0.78, 0.72],
    leaf: [0.48, 0.58],
    accent: { chance: 0.4, hue: 0.32, saturation: 0.42, light: 0.42 },
    bushes: 'leaf',
    flowers: [0xffffff, 0xffe27a, 0xe0b8ff],
    blooms: 0.6,
    mushrooms: 0,
    shine: 1.1,
    rocks: 0xdcd6ea,
    river: ['#e8d8f4', '#ffffff', '#5a9ee0', '#9ccaf4'],
    path: ['#c4a878', '#ecd8ac'],
    hat: 0xf5b42a,
    coat: 0x2f8f5a,
  },
  candy: {
    ground: ['#f7b4cc', '#ffd8e4', '#e690b2'],
    road: 0xfff8ee,
    tree: 'lollipop',
    hues: [0.47, 0.93, 0.13, 0.76],
    leaf: [0.65, 0.72],
    accent: NO_ACCENT,
    bushes: 'leaf',
    flowers: [0xffffff, 0x8fe8d8, 0xffe27a, 0xc4a0ff],
    blooms: 0.4,
    mushrooms: 0,
    shine: 1.25,
    rocks: 0xfff4e4,
    river: ['#fff4e4', '#ffffff', '#8a5636', '#b07a50'],
    path: ['#e0a878', '#fbe0b8'],
    hat: 0x28b4a4,
    coat: 0xd63f7c,
  },
  desert: {
    ground: ['#df9a5c', '#f0ba7c', '#c07c44'],
    road: 0xffeedd,
    tree: 'cactus',
    hues: [0.28, 0.24],
    leaf: [0.4, 0.42],
    accent: NO_ACCENT,
    bushes: 'rock',
    flowers: [0xff5c8a, 0xffe066],
    blooms: 0.3,
    mushrooms: 0,
    shine: 1.05,
    rocks: 0xd9875a,
    river: ['#e8c48a', '#e8fff8', '#2fb0a8', '#74dccc'],
    path: ['#a8683c', '#cf9460'],
    hat: 0x2c7a70,
    coat: 0xb8402c,
  },
  crystal: {
    ground: ['#4c86a4', '#7cb8cc', '#33627e'],
    road: 0xe8f2ff,
    tree: 'crystal',
    hues: [0.5, 0.54, 0.47],
    leaf: [0.4, 0.42],
    accent: NO_ACCENT,
    bushes: 'leaf',
    flowers: [0xaef4ff, 0xffffff, 0xf0b4ff],
    blooms: 0.4,
    mushrooms: 0.15,
    shine: 1.1,
    rocks: 0xa8c4dc,
    river: ['#a4d4e4', '#ffffff', '#5c7ce8', '#94b4ff'],
    path: ['#7c94b0', '#b4c8dc'],
    hat: 0xe04f96,
    coat: 0x3f4fb0,
  },
} satisfies Record<string, Place>;

type PlaceKey = keyof typeof PLACES;

export interface World {
  num: number;
  name: string;
  place: Place;
  time: TimeOfDay;
  /** The boss of level 5 and the bigger boss of level 10. */
  bosses: [BossKind, BossKind];
  /** Names of levels 1 to 4 and 6 to 9. Bosses name their own levels. */
  names: string[];
}

const ROWS: ReadonlyArray<[PlaceKey, TimeOfDay, string, string]> = [
  ['meadow', 'day', 'Clover Meadow', ''],
  ['autumn', 'day', 'Golden Woods', 'Zoom Zoom|Leaf Pile|Acorn Alley|Crunchy Path|Pumpkin Patch|Rusty Rake|Windy Bend|Harvest Rush'],
  ['snow', 'day', 'Snowy Hills', 'Sliding Gates|Mitten March|Icicle Lane|Cocoa Break|Snowball Hill|Frosty Toes|Slippery Slope|Pine Pass'],
  ['blossom', 'day', 'Blossom Lane', 'Boing Boing|Petal Parade|Pink Drizzle|Bumblebee Bend|Garden Swing|Picnic Panic|Tulip Trail|Cherry Hop'],
  ['beach', 'day', 'Sandy Shore', 'Double or Nothing|Sandcastle Row|Coconut Corner|Shell Shuffle|Beach Ball Bash|Flip Flop Stop|Tide Pool|Sunscreen Dash'],
  ['mushroom', 'day', 'Mushroom Hollow', 'Melon Mayhem|Spotty Caps|Mossy Steps|Toadstool Turn|Puffball Path|Snail Mail|Fern Gully|Squishy Road'],
  ['lavender', 'day', 'Lavender Fields', 'Gnome Towers|Purple Haze Hop|Honey Run|Sleepy Bees|Violet Valley|Windmill Way|Sweet Breeze|Teapot Hill'],
  ['candy', 'day', 'Candy Corner', 'Gumdrop Lane|Sugar Rush|Licorice Loop|Jellybean Jam|Fudge Falls|Sprinkle Storm|Taffy Trouble|Cupcake Climb'],
  ['desert', 'day', 'Cactus Canyon', 'Prickly Pass|Dusty Trail|Tumbleweed Turn|Hot Paws|Lizard Lane|Rattle Road|Mirage Mile|Canyon Echo'],
  ['crystal', 'day', 'Crystal Garden', 'Sparkle Steps|Prism Path|Glitter Gate|Shiny Things|Twinkle Turn|Gemstone Jog|Mirror March|Diamond Dash'],

  ['meadow', 'sunset', 'Sunset Meadow', 'Long Shadows|Supper Bell|Firefly Warmup|Barn Dance|Dandelion Dusk|Hay There|Last Light|Homeward Hop'],
  ['desert', 'sunset', 'Red Rock Ridge', 'Copper Climb|Campfire Song|Coyote Corner|Boulder Bounce|Spicy Salsa|Saddle Up|Scarlet Sands|Dust Devils'],
  ['blossom', 'sunset', 'Peach Orchard', 'Ripe and Ready|Ladder Lane|Jam Session|Fuzzy Peaches|Basket Case|Cobbler Crossing|Fruit Salad|Orchard Outlaws'],
  ['snow', 'sunset', 'Pink Glacier', 'Rosy Cheeks|Ice Cream Social|Sled Express|Frozen Feet|Snow Angels|Warm Socks|Avalanche Alley|Glacier Gallop'],
  ['candy', 'sunset', 'Caramel Coast', 'Sticky Situation|Butterscotch Bay|Toffee Tumble|Cocoa Cliffs|Marshmallow Mile|Honeycomb Hustle|Brittle Bridge|Dessert First'],
  ['beach', 'sunset', 'Coral Cove', 'Ukulele Tune|Starfish Stretch|Pirate Picnic|Crab Walk|Message in a Barrel|Driftwood Drift|Pelican Pier|Sunset Surf'],
  ['autumn', 'sunset', 'Maple Hollow', 'Pancake Day|Syrup Slip|Scarecrow Stare|Bonfire Bend|Chestnut Chase|Flannel Friday|Cider Slide|Turkey Trot'],
  ['lavender', 'sunset', 'Plum Prairie', 'Grape Escape|Violet Vista|Plum Tuckered|Jammy Dodgers|Raisin the Roof|Purple Rain Boots|Prairie Prance|Berry Bold'],
  ['mushroom', 'sunset', 'Truffle Bog', 'Muddy Buddies|Boggy Boots|Lily Pad Leap|Croak and Dagger|Swampy Stomp|Reed All About It|Puddle Jumpers|Gooey Glade'],
  ['crystal', 'sunset', 'Rose Quartz Pass', 'Rosy Outlook|Facet Fun|Blushing Boulders|Quartz of Course|Geode Road|Rock Candy|Pebble Dash|Sparkle Showdown'],

  ['meadow', 'night', 'Moonlit Meadow', 'Night Owls|Cricket Choir|Lantern Lane|Midnight Snack|Sheep Counting|Moonbeam Bounce|Star Gazers|Hush Now'],
  ['snow', 'night', 'Starfall Peaks', 'Northern Lights|Silent Snow|Comet Tail|Frostbite Flats|Polar Pajamas|Snowglobe|Wishing Star|Summit Sprint'],
  ['beach', 'night', 'Glowing Lagoon', 'Night Swim|Jellyfish Jive|Lighthouse Lane|Moon Tide|Sleepy Seagulls|Pearl Divers|Bonfire Beach|Deep Blue Dash'],
  ['autumn', 'night', 'Spooky Woods', 'Boo Bunnies|Bat Crossing|Trick or Treat|Creaky Branch|Haunted Hayride|Pumpkin Glow|Cobweb Corner|Things Go Bonk'],
  ['candy', 'night', 'Midnight Bakery', 'Cookie Jar Raid|Dough Rising|Sugar Moon|Icing on Top|Secret Pantry|Rolling Pins|Oven Mitts|Crumb Trail'],
  ['mushroom', 'night', 'Glowcap Forest', 'Glow Up|Spore Loser|Gentle Giants|Will o Wisp|Neon Moss|Bright Idea|Tiptoe Trail|Lights Out'],
  ['blossom', 'night', 'Paper Lantern Park', 'Festival Night|Petals and Stars|Drum Practice|Dumpling Dash|Koi Pond|Firework Finale|Silk Road|Lucky Charms'],
  ['desert', 'night', 'Midnight Mesa', 'Cool Sands|Howl Along|Shooting Stars|Cactus Shadows|Moon Rocks|Quiet Canyon|Desert Dream|Mesa Mess'],
  ['lavender', 'night', 'Dreamy Dale', 'Pillow Fight|Lullaby Lane|Dream Big|Snooze Button|Cloud Nine|Blanket Fort|Yawning Yard|Sweet Dreams'],
  ['crystal', 'night', 'The Crystal Crown', 'Royal Road|Knights and Lights|Throne Zone|Jewel Thieves|Castle Hassle|Crown Jewels|Grand March|Almost There'],
];

const BOSS_ORDER: ReadonlyArray<[BossKind, BossKind]> = [
  ['badger', 'goose'],
  ['goose', 'snail'],
  ['badger', 'owl'],
  ['snail', 'goose'],
  ['owl', 'badger'],
  ['goose', 'owl'],
  ['snail', 'badger'],
];

export const WORLDS: ReadonlyArray<World> = ROWS.map(([place, time, name, names], i) => ({
  num: i + 1,
  name,
  place: PLACES[place],
  time,
  bosses: BOSS_ORDER[i % BOSS_ORDER.length],
  names: names.split('|'),
}));

export const LEVELS_PER_WORLD = 10;

/** World index, from 0, that a level belongs to. */
export function getWorldIndex(level: number): number {
  return Math.max(0, Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD)));
}

export interface Light {
  sky: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  hemi: number;
  sun: number;
  sunPower: number;
}

export const LIGHTS: Record<TimeOfDay, Light> = {
  day: { sky: 0xa9dcf5, fog: 0xbfe6d0, hemiSky: 0xdff2ff, hemiGround: 0x6f9a4a, hemi: 1.5, sun: 0xfff0cf, sunPower: 3.1 },
  sunset: { sky: 0xffb48a, fog: 0xffc6a0, hemiSky: 0xe4c8f0, hemiGround: 0x9a7090, hemi: 1.6, sun: 0xffc090, sunPower: 2.7 },
  night: { sky: 0x2a3470, fog: 0x3a4888, hemiSky: 0x8aa0f0, hemiGround: 0x3a3f78, hemi: 1.35, sun: 0xa8c0ff, sunPower: 1.5 },
};

export interface LeafColor {
  hue: number;
  saturation: number;
  light: number;
}

export function pickLeafColor(place: Place, random: () => number): LeafColor {
  if (random() < place.accent.chance) return place.accent;
  return { hue: place.hues[Math.floor(random() * place.hues.length)], saturation: place.leaf[0], light: place.leaf[1] };
}
