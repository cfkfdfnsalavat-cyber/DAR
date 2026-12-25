import { Recipe, ResourceType, Tier, Enchantment } from '../types/game';

const STATION_MAP: Record<ResourceType, Recipe['station']> = {
  ore: 'smelter',
  wood: 'sawmill',
  fiber: 'weaver',
  hide: 'tanner',
};

const generateRefiningRecipes = (): Recipe[] => {
  const recipes: Recipe[] = [];
  const types: ResourceType[] = ['ore', 'wood', 'fiber', 'hide'];
  const tiers: Tier[] = [1, 2, 3, 4];

  for (const type of types) {
    for (const tier of tiers) {
      const enchants: Enchantment[] = tier >= 4 ? [0, 1, 2, 3] : [0];
      for (const ench of enchants) {
        const resultId = `ref_${type}_t${tier}_${ench}`;
        const rawId = `raw_${type}_t${tier}_${ench}`;

        const ingredients: { templateId: string; quantity: number }[] = [
          { templateId: rawId, quantity: tier === 1 ? 1 : 2 },
        ];

        // Каскадная переработка как в Albion: нужен переработанный ресурс предыдущего тира (.0)
        if (tier > 1) {
          ingredients.push({
            templateId: `ref_${type}_t${tier - 1}_0`,
            quantity: 1,
          });
        }

        recipes.push({
          id: `recipe_${resultId}`,
          resultTemplateId: resultId,
          resultQuantity: 1,
          station: STATION_MAP[type],
          masteryNodeId: `refine_${type}`,
          fameReward: 15 * Math.pow(2, tier - 1) * (1 + ench),
          ingredients,
        });
      }
    }
  }
  return recipes;
};

const CRAFTING_RECIPES: Recipe[] = [
  // Крафт оружия и брони
  {
    id: 'craft_sword_t3_0',
    resultTemplateId: 'wpn_sword_t3_0',
    resultQuantity: 1,
    station: 'forge',
    masteryNodeId: 'craft_warrior',
    fameReward: 120,
    ingredients: [
      { templateId: 'ref_ore_t3_0', quantity: 6 },
      { templateId: 'ref_hide_t3_0', quantity: 2 },
    ],
  },
  ...([0, 1, 2, 3] as Enchantment[]).map((ench) => ({
    id: `craft_sword_t4_${ench}`,
    resultTemplateId: `wpn_sword_t4_${ench}`,
    resultQuantity: 1,
    station: 'forge' as const,
    masteryNodeId: 'craft_warrior',
    fameReward: 350 * (1 + ench),
    ingredients: [
      { templateId: `ref_ore_t4_${ench}`, quantity: 10 },
      { templateId: `ref_hide_t4_${ench}`, quantity: 4 },
    ],
  })),
  {
    id: 'craft_chest_t3_0',
    resultTemplateId: 'arm_chest_t3_0',
    resultQuantity: 1,
    station: 'forge',
    masteryNodeId: 'craft_warrior',
    fameReward: 100,
    ingredients: [
      { templateId: 'ref_hide_t3_0', quantity: 8 },
    ],
  },
  ...([0, 1, 2, 3] as Enchantment[]).map((ench) => ({
    id: `craft_chest_t4_${ench}`,
    resultTemplateId: `arm_chest_t4_${ench}`,
    resultQuantity: 1,
    station: 'forge' as const,
    masteryNodeId: 'craft_warrior',
    fameReward: 300 * (1 + ench),
    ingredients: [
      { templateId: `ref_ore_t4_${ench}`, quantity: 12 },
    ],
  })),
];

export const RECIPES: Recipe[] = [
  ...generateRefiningRecipes(),
  ...CRAFTING_RECIPES,
];
