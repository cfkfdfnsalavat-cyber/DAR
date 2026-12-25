import { PlayerState, Recipe, ItemQuality, InventoryItem } from '../types/game';
import { ITEMS } from '../data/items';
import { DESTINY_NODES } from '../data/destinyBoard';
import { addFameToNode } from './gatheringEngine';

export const QUALITY_MULTIPLIERS: Record<ItemQuality, { label: string; ipBonus: number; color: string }> = {
  normal: { label: 'Обычное', ipBonus: 0, color: 'text-zinc-300 border-zinc-600' },
  good: { label: 'Хорошее', ipBonus: 20, color: 'text-emerald-400 border-emerald-500' },
  outstanding: { label: 'Выдающееся', ipBonus: 40, color: 'text-sky-400 border-sky-500' },
  excellent: { label: 'Отличное', ipBonus: 70, color: 'text-purple-400 border-purple-500' },
  masterpiece: { label: 'Шедевр', ipBonus: 120, color: 'text-amber-400 border-amber-400' },
};

// Расчет процента возврата ресурсов при переработке (без фокусировки!)
export const getRefiningReturnRate = (state: PlayerState, masteryNodeId: string): number => {
  const baseRRR = 15; // Базовый возврат города 15%
  const node = DESTINY_NODES.find((n) => n.id === masteryNodeId);
  const level = state.destinyProgress[masteryNodeId]?.level || 1;
  const bonus = node ? (level - 1) * node.bonusPerLevel : 0;
  return Math.min(48, Number((baseRRR + bonus).toFixed(1))); // Кап 48%
};

// Проверка наличия ингредиентов
export const canCraftRecipe = (state: PlayerState, recipe: Recipe, count: number = 1): boolean => {
  for (const ing of recipe.ingredients) {
    const inInv = state.inventory
      .filter((i) => i.templateId === ing.templateId)
      .reduce((sum, i) => sum + i.quantity, 0);
    if (inInv < ing.quantity * count) return false;
  }
  return true;
};

// Ролл качества при крафте экипировки
const rollCraftQuality = (craftLevel: number): ItemQuality => {
  const bonus = craftLevel * 0.15; // Увеличение шанса от мастерки
  const roll = Math.random() * 100;

  if (roll < 1 + bonus * 0.2) return 'masterpiece';
  if (roll < 6 + bonus * 0.5) return 'excellent';
  if (roll < 20 + bonus) return 'outstanding';
  if (roll < 50 + bonus * 1.5) return 'good';
  return 'normal';
};

// Выполнение переработки или крафта
export const executeRecipe = (
  state: PlayerState,
  recipe: Recipe,
  count: number = 1
): { success: boolean; message: string; craftedItem?: InventoryItem } => {
  if (!canCraftRecipe(state, recipe, count)) {
    return { success: false, message: 'Недостаточно ресурсов!' };
  }

  const isRefining = recipe.station !== 'forge';
  const rrrPercent = isRefining ? getRefiningReturnRate(state, recipe.masteryNodeId) : 0;
  let returnedSummary: string[] = [];

  // Списываем ингредиенты и считаем возврат (RRR) для переработки
  for (const ing of recipe.ingredients) {
    let toRemove = ing.quantity * count;
    for (const item of state.inventory) {
      if (item.templateId === ing.templateId && toRemove > 0) {
        const take = Math.min(item.quantity, toRemove);
        item.quantity -= take;
        toRemove -= take;
      }
    }

    // Возврат ресурсов при переработке
    if (isRefining && rrrPercent > 0) {
      let returnedQty = 0;
      const totalUsed = ing.quantity * count;
      for (let i = 0; i < totalUsed; i++) {
        if (Math.random() * 100 < rrrPercent) returnedQty++;
      }
      if (returnedQty > 0) {
        const existing = state.inventory.find((i) => i.templateId === ing.templateId);
        if (existing) existing.quantity += returnedQty;
        else {
          state.inventory.push({
            uid: `ret_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            templateId: ing.templateId,
            quantity: returnedQty,
          });
        }
        returnedSummary.push(`${ITEMS[ing.templateId]?.name} x${returnedQty}`);
      }
    }
  }

  // Чистим пустые стаки
  state.inventory = state.inventory.filter((i) => i.quantity > 0);

  const resultTemplate = ITEMS[recipe.resultTemplateId];
  const masteryLevel = state.destinyProgress[recipe.masteryNodeId]?.level || 1;
  let createdItem: InventoryItem | undefined;

  if (isRefining) {
    const totalCreated = recipe.resultQuantity * count;
    const existing = state.inventory.find((i) => i.templateId === recipe.resultTemplateId);
    if (existing) existing.quantity += totalCreated;
    else {
      state.inventory.push({
        uid: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        templateId: recipe.resultTemplateId,
        quantity: totalCreated,
      });
    }
  } else {
    // Крафт экипировки (создаем поштучно с уникальным качеством)
    for (let c = 0; c < count; c++) {
      const quality = rollCraftQuality(masteryLevel);
      createdItem = {
        uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        templateId: recipe.resultTemplateId,
        quantity: 1,
        quality,
        upgradeLevel: 0,
      };
      state.inventory.push(createdItem);
    }
  }

  addFameToNode(state, recipe.masteryNodeId, recipe.fameReward * count);

  let msg = `Создано: ${resultTemplate?.name} x${recipe.resultQuantity * count}`;
  if (createdItem && createdItem.quality && createdItem.quality !== 'normal') {
    msg += ` [${QUALITY_MULTIPLIERS[createdItem.quality].label.toUpperCase()}!]`;
  }
  if (returnedSummary.length > 0) {
    msg += ` | Возврат (${rrrPercent}%): ${returnedSummary.join(', ')}`;
  }

  return { success: true, message: msg, craftedItem: createdItem };
};

// ЛАВКА ПЕРЕКОВКИ: Попытка улучшить качество вещи за серебро (до Шедевра)
export const getReforgeCost = (item: InventoryItem): number => {
  const tmpl = ITEMS[item.templateId];
  if (!tmpl) return 500;
  return Math.round(tmpl.baseValue * 0.45);
};

export const reforgeItemQuality = (
  state: PlayerState,
  itemUid: string
): { success: boolean; message: string; newQuality?: ItemQuality } => {
  const item = state.inventory.find((i) => i.uid === itemUid);
  if (!item || !item.quality) return { success: false, message: 'Предмет не найден.' };
  if (item.quality === 'masterpiece') return { success: false, message: 'Эта вещь уже Шедевр!' };

  const cost = getReforgeCost(item);
  if (state.silver < cost) return { success: false, message: `Нужно ${cost} серебра для перековки.` };

  state.silver -= cost;
  const order: ItemQuality[] = ['normal', 'good', 'outstanding', 'excellent', 'masterpiece'];
  const currentIdx = order.indexOf(item.quality);

  // Шансы на повышение качества при перековке
  const roll = Math.random() * 100;
  let newIdx = currentIdx;

  if (roll < 4) newIdx = 4; // 4% сразу поймать Шедевр!
  else if (roll < 20) newIdx = Math.min(4, currentIdx + 2);
  else if (roll < 65) newIdx = Math.min(4, currentIdx + 1);

  if (newIdx > currentIdx) {
    item.quality = order[newIdx];
    return {
      success: true,
      message: `Успех! Качество повышено до «${QUALITY_MULTIPLIERS[item.quality].label}»!`,
      newQuality: item.quality,
    };
  }

  return {
    success: false,
    message: `Молот ударил вскользь — качество осталось прежним (${QUALITY_MULTIPLIERS[item.quality].label}).`,
  };
};

// ПРОБУЖДЕНИЕ / ЗАТОЧКА (+1, +2, +3...) за переработанные ресурсы того же тира и зачарования
export const getUpgradeRequirements = (item: InventoryItem): { resourceId: string; quantity: number; chance: number } | null => {
  const tmpl = ITEMS[item.templateId];
  if (!tmpl || !tmpl.basePower) return null;

  const currentLvl = item.upgradeLevel || 0;
  // Для оружия и лат берем слитки того же тира и зачарования (например, ref_ore_t4_2)
  const resourceId = `ref_ore_t${tmpl.tier}_${tmpl.enchantment}`;
  const quantity = 4 + currentLvl * 3; // +1 стоит 4 слитка, +2 стоит 7, +3 стоит 10 и т.д.
  const chance = Math.max(10, 80 - currentLvl * 15); // 80%, 65%, 50%, 35%, 20%, мин 10%

  return { resourceId, quantity, chance };
};

export const upgradeEquipmentItem = (
  state: PlayerState,
  itemUid: string
): { success: boolean; upgraded: boolean; message: string } => {
  const item = state.inventory.find((i) => i.uid === itemUid);
  if (!item) return { success: false, upgraded: false, message: 'Предмет не найден.' };

  const req = getUpgradeRequirements(item);
  if (!req) return { success: false, upgraded: false, message: 'Этот предмет нельзя улучшить.' };

  const available = state.inventory
    .filter((i) => i.templateId === req.resourceId)
    .reduce((sum, i) => sum + i.quantity, 0);

  if (available < req.quantity) {
    return {
      success: false,
      upgraded: false,
      message: `Не хватает ресурсов: нужно ${ITEMS[req.resourceId]?.name} x${req.quantity}`,
    };
  }

  // Списываем ресурсы вливания
  let toRemove = req.quantity;
  for (const invItem of state.inventory) {
    if (invItem.templateId === req.resourceId && toRemove > 0) {
      const take = Math.min(invItem.quantity, toRemove);
      invItem.quantity -= take;
      toRemove -= take;
    }
  }
  state.inventory = state.inventory.filter((i) => i.quantity > 0);

  const roll = Math.random() * 100;
  if (roll <= req.chance) {
    item.upgradeLevel = (item.upgradeLevel || 0) + 1;
    return {
      success: true,
      upgraded: true,
      message: `🔥 ПРОБУЖДЕНИЕ УДАЛОСЬ! Предмет усилен до +${item.upgradeLevel}!`,
    };
  }

  return {
    success: true,
    upgraded: false,
    message: `💨 Ресурсы сгорели в горне, но предмет уцелел (остался +${item.upgradeLevel || 0}).`,
  };
};
