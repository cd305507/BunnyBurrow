import { CostumeCategory } from './types';

export interface WardrobeExtraMeta {
  /** Key matching SaveData.unlockedCostumes (`${category}:${itemId}`). */
  key: string;
  category: CostumeCategory;
  itemId: string;
  name: string;
  source: 'free' | 'buy' | 'earn' | 'find';
  priceCarrots?: number;
  priceGolden?: number;
  unlockAtBabies?: number;
  unlockAtOrders?: number;
  unlockAtLevel?: number;
  badge?: string;
}

/**
 * Metadata for all 24 creative wardrobe additions (Free, Buy, Earn, and Find).
 * Kept in one clean catalog so CustomizeModal and engine.buyCostume share exact prices & rules.
 */
export const WARDROBE_EXTRAS: WardrobeExtraMeta[] = [
  // --- OUTFITS (6) ---
  { key: 'outfit:frog_raincoat', category: 'outfit', itemId: 'frog_raincoat', name: 'Frog Raincoat', source: 'free', badge: 'Free' },
  { key: 'outfit:bee_costume', category: 'outfit', itemId: 'bee_costume', name: 'Buzzy Bee Suit', source: 'buy', priceCarrots: 45, badge: 'Cute' },
  { key: 'outfit:dino_onesie', category: 'outfit', itemId: 'dino_onesie', name: 'Tiny Dino Onesie', source: 'earn', unlockAtBabies: 6, badge: 'Earn' },
  { key: 'outfit:strawberry_dress', category: 'outfit', itemId: 'strawberry_dress', name: 'Strawberry Tunic', source: 'buy', priceCarrots: 65, badge: 'Sweet' },
  { key: 'outfit:chef_apron', category: 'outfit', itemId: 'chef_apron', name: 'Master Baker Apron', source: 'earn', unlockAtOrders: 3, badge: 'Earn' },
  { key: 'outfit:disco_jacket', category: 'outfit', itemId: 'disco_jacket', name: 'Disco Sparkle Jacket', source: 'buy', priceGolden: 2, badge: 'Fancy' },

  // --- HATS (6) ---
  { key: 'hat:frog_hood', category: 'hat', itemId: 'frog_hood', name: 'Googly Frog Hat', source: 'free', badge: 'Silly' },
  { key: 'hat:dino_crown', category: 'hat', itemId: 'dino_crown', name: 'Cardboard Crown', source: 'free', badge: 'Free' },
  { key: 'hat:rubber_duck_hat', category: 'hat', itemId: 'rubber_duck_hat', name: 'Head Rubber Duck', source: 'buy', priceCarrots: 35, badge: 'Silly' },
  { key: 'hat:propeller_cap', category: 'hat', itemId: 'propeller_cap', name: 'Spinning Propeller Cap', source: 'buy', priceCarrots: 55, badge: 'Silly' },
  { key: 'hat:carrot_top_hat', category: 'hat', itemId: 'carrot_top_hat', name: 'Giant Carrot Top Hat', source: 'earn', unlockAtLevel: 8, badge: 'Earn' },
  { key: 'hat:pancake_hat', category: 'hat', itemId: 'pancake_hat', name: 'Pancake Stack Hat', source: 'find', badge: 'Find' },

  // --- EAR ACCESSORIES (3) ---
  { key: 'ear:tiny_butterflies', category: 'ear', itemId: 'tiny_butterflies', name: 'Ear Butterflies', source: 'free', badge: 'Free' },
  { key: 'ear:jingle_bells', category: 'ear', itemId: 'jingle_bells', name: 'Golden Ear Bells', source: 'buy', priceCarrots: 30, badge: 'Cute' },
  { key: 'ear:mini_sprouts', category: 'ear', itemId: 'mini_sprouts', name: 'Ear Sprouts', source: 'find', badge: 'Find' },

  // --- PACKS (3) ---
  { key: 'pack:strawberry_bag', category: 'pack', itemId: 'strawberry_bag', name: 'Giant Berry Bag', source: 'free', badge: 'Free' },
  { key: 'pack:turtle_shell', category: 'pack', itemId: 'turtle_shell', name: 'Cozy Turtle Shell', source: 'buy', priceCarrots: 50, badge: 'Cute' },
  { key: 'pack:rocket_pack', category: 'pack', itemId: 'rocket_pack', name: 'Carrot Rocket Pack', source: 'buy', priceGolden: 3, badge: 'Wild' },

  // --- GLASSES (3) ---
  { key: 'glasses:googly_glasses', category: 'glasses', itemId: 'googly_glasses', name: 'Mega Googly Specs', source: 'buy', priceCarrots: 25, badge: 'Silly' },
  { key: 'glasses:monocle', category: 'glasses', itemId: 'monocle', name: 'Fancy Gold Monocle', source: 'buy', priceCarrots: 40, badge: 'Fancy' },
  { key: 'glasses:pixel_shades', category: 'glasses', itemId: 'pixel_shades', name: 'Deal-With-It Shades', source: 'find', badge: 'Find' },

  // --- SCARVES (3) ---
  { key: 'scarf:carrot_bowtie', category: 'scarf', itemId: 'carrot_bowtie', name: 'Gentlebun Bowtie', source: 'free', badge: 'Free' },
  { key: 'scarf:bacon_scarf', category: 'scarf', itemId: 'bacon_scarf', name: 'Crispy Bacon Strip', source: 'buy', priceCarrots: 45, badge: 'Silly' },
  { key: 'scarf:rainbow_boa', category: 'scarf', itemId: 'rainbow_boa', name: 'Fluffy Rainbow Boa', source: 'buy', priceCarrots: 60, badge: 'Cute' },
];

export const WARDROBE_META_BY_KEY = new Map<string, WardrobeExtraMeta>(
  WARDROBE_EXTRAS.map((m) => [m.key, m]),
);

export function getWardrobeMeta(category: CostumeCategory, itemId: string): WardrobeExtraMeta | undefined {
  return WARDROBE_META_BY_KEY.get(`${category}:${itemId}`);
}

export function getWardrobeUnlockInfo(
  category: CostumeCategory,
  itemId: string,
  progress: {
    unlockedCostumes: string[];
    rescuedCount: number;
    ordersCompleted: number;
    level: number;
  },
): {
  locked: boolean;
  buyable: boolean;
  priceCarrots?: number;
  priceGolden?: number;
  earnNote?: string;
} {
  const meta = getWardrobeMeta(category, itemId);
  if (!meta || meta.source === 'free') {
    return { locked: false, buyable: false };
  }
  if (meta.source === 'buy') {
    const owned = progress.unlockedCostumes.includes(meta.key);
    return {
      locked: !owned,
      buyable: !owned,
      priceCarrots: meta.priceCarrots,
      priceGolden: meta.priceGolden,
    };
  }
  if (meta.source === 'earn') {
    if (meta.unlockAtBabies !== undefined && progress.rescuedCount < meta.unlockAtBabies) {
      return { locked: true, buyable: false, earnNote: `Rescue ${meta.unlockAtBabies} Babies` };
    }
    if (meta.unlockAtOrders !== undefined && progress.ordersCompleted < meta.unlockAtOrders) {
      return { locked: true, buyable: false, earnNote: `Fill ${meta.unlockAtOrders} Orders` };
    }
    if (meta.unlockAtLevel !== undefined && progress.level < meta.unlockAtLevel) {
      return { locked: true, buyable: false, earnNote: `Reach Lv. ${meta.unlockAtLevel}` };
    }
    return { locked: false, buyable: false };
  }
  // 'find' handled by COSTUME_BUBBLES
  return { locked: !progress.unlockedCostumes.includes(meta.key), buyable: false };
}
