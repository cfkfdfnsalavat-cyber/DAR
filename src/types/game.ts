export type Tier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Enchantment = 0 | 1 | 2 | 3; // Строго 0 для T1-T3, 0..3 для T4+
export type ItemQuality = 'normal' | 'good' | 'outstanding' | 'excellent' | 'masterpiece';
export type ResourceType = 'ore' | 'wood' | 'fiber' | 'hide';
export type ItemCategory = 'raw' | 'refined' | 'weapon' | 'armor_head' | 'armor_chest' | 'armor_feet' | 'tool';

export interface ItemTemplate {
  id: string;
  baseId: string;
  name: string;
  category: ItemCategory;
  resourceType?: ResourceType; // Для сырья, переработки и инструментов
  tier: Tier;
  enchantment: Enchantment;
  baseValue: number; // Цена продажи NPC
  basePower?: number; // Базовый IP для экипировки
  gatheringSpeedBonus?: number; // Для инструментов
  skills?: { q: string; w: string; e: string }; // Скиллы оружия
  imageUrl: string;
  description: string;
}

export interface InventoryItem {
  uid: string; // Уникальный ID стака или конкретной шмотки
  templateId: string;
  quantity: number;
  quality?: ItemQuality; // Только для экипировки
  upgradeLevel?: number; // Заточка +0, +1, +2...
}

export interface Recipe {
  id: string;
  resultTemplateId: string;
  resultQuantity: number;
  station: 'smelter' | 'sawmill' | 'weaver' | 'tanner' | 'forge';
  masteryNodeId: string; // Узел древа, влияющий на RRR или качество
  fameReward: number;
  ingredients: {
    templateId: string;
    quantity: number;
  }[];
}

export interface LocationDrop {
  templateId: string;
  weight: number; // Шанс выпадения (вес)
  minQty: number;
  maxQty: number;
}

export interface GatheringLocation {
  id: string;
  name: string;
  resourceType: ResourceType;
  tier: Tier;
  requiredToolTier: Tier;
  masteryNodeId: string;
  baseTickSeconds: number; // Раз во сколько секунд падает лут
  famePerTick: number;
  imageUrl: string;
  description: string;
  drops: LocationDrop[];
}

export interface DungeonConfig {
  id: string;
  name: string;
  tier: Tier;
  recommendedIP: number;
  silverReward: [number, number];
  fameReward: number;
  imageUrl: string;
  description: string;
  bossName: string;
  bossHp: number;
  bossDamage: number;
  possibleLoot: { templateId: string; chance: number; qty: [number, number] }[];
}

export interface DestinyNodeConfig {
  id: string;
  branch: 'gathering' | 'refining' | 'crafting' | 'combat';
  name: string;
  description: string;
  maxLevel: number;
  baseFameRequired: number;
  bonusPerLevel: number; // % к сбору / RRR / IP
  bonusType: 'yield' | 'rrr' | 'ip' | 'quality';
}

export interface ActiveExpedition {
  locationId: string;
  startTime: number;
  endTime: number;
  durationMinutes: number;
  collectedLoot: Record<string, number>;
  collectedFame: number;
  logs: string[];
  activeEvent?: {
    id: string;
    title: string;
    expiresAt: number;
    bonusTemplateId: string;
    bonusQty: number;
  };
}

export interface PlayerState {
  silver: number;
  inventory: InventoryItem[];
  equipped: {
    weapon?: string; // uid из инвентаря
    armor_head?: string;
    armor_chest?: string;
    armor_feet?: string;
    tools: Record<ResourceType, string | undefined>;
  };
  destinyProgress: Record<string, { level: number; fame: number }>;
  expedition: ActiveExpedition | null;
  lastSaved: number;
}
