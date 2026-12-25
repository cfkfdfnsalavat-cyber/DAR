import { PlayerState, GatheringLocation, ActiveExpedition } from '../types/game';
import { ITEMS } from '../data/items';
import { DESTINY_NODES, getRequiredFameForNextLevel } from '../data/destinyBoard';

export const BASE_EXPEDITION_MINUTES = 30;
export const STEP_EXPEDITION_MINUTES = 10;
export const MAX_EXPEDITION_MINUTES = 180; // Максимум 3 часа за один поход

// Расчет стоимости провизии за дополнительные минуты сверх базовых 30 мин
export const calculateExpeditionCost = (durationMinutes: number, locationTier: number): number => {
  if (durationMinutes <= BASE_EXPEDITION_MINUTES) return 0;
  const extraBlocks = Math.ceil((durationMinutes - BASE_EXPEDITION_MINUTES) / STEP_EXPEDITION_MINUTES);
  // База 25 серебра за каждые +10 минут * тир локации
  return extraBlocks * 25 * locationTier;
};

// Начисление славы (Fame) в узел Древа Мастерства с повышением уровней
export const addFameToNode = (state: PlayerState, nodeId: string, fameAmount: number): { leveledUp: boolean; newLevel: number } => {
  const nodeConfig = DESTINY_NODES.find((n) => n.id === nodeId);
  if (!nodeConfig) return { leveledUp: false, newLevel: 1 };

  const progress = state.destinyProgress[nodeId] || { level: 1, fame: 0 };
  progress.fame += Math.floor(fameAmount);

  let leveledUp = false;
  while (progress.level < nodeConfig.maxLevel) {
    const req = getRequiredFameForNextLevel(nodeConfig.baseFameRequired, progress.level);
    if (progress.fame >= req) {
      progress.fame -= req;
      progress.level += 1;
      leveledUp = true;
    } else {
      break;
    }
  }

  state.destinyProgress[nodeId] = progress;
  return { leveledUp, newLevel: progress.level };
};

// Запуск новой вылазки
export const startExpedition = (
  state: PlayerState,
  location: GatheringLocation,
  durationMinutes: number
): { success: boolean; error?: string } => {
  if (state.expedition) {
    return { success: false, error: 'Герой уже находится в походе!' };
  }

  const equippedToolUid = state.equipped.tools[location.resourceType];
  const toolItem = state.inventory.find((i) => i.uid === equippedToolUid);
  const toolTemplate = toolItem ? ITEMS[toolItem.templateId] : null;

  if (!toolTemplate || toolTemplate.tier < location.requiredToolTier) {
    return {
      success: false,
      error: `Нужен инструмент минимум Т${location.requiredToolTier} для этой локации!`,
    };
  }

  const cost = calculateExpeditionCost(durationMinutes, location.tier);
  if (state.silver < cost) {
    return { success: false, error: `Недостаточно серебра на провизию (нужно ${cost}).` };
  }

  state.silver -= cost;
  const now = Date.now();
  state.expedition = {
    locationId: location.id,
    startTime: now,
    endTime: now + durationMinutes * 60 * 1000,
    durationMinutes,
    collectedLoot: {},
    collectedFame: 0,
    logs: [`Вы отправились в «${location.name}» на ${durationMinutes} мин.`],
  };

  return { success: true };
};

// Вспомогательный выбор дропа по весам
const rollDrop = (location: GatheringLocation): { templateId: string; qty: number } => {
  const totalWeight = location.drops.reduce((acc, d) => acc + d.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const drop of location.drops) {
    if (roll < drop.weight) {
      const qty = Math.floor(Math.random() * (drop.maxQty - drop.minQty + 1)) + drop.minQty;
      return { templateId: drop.templateId, qty };
    }
    roll -= drop.weight;
  }

  const fallback = location.drops[0];
  return { templateId: fallback.templateId, qty: fallback.minQty };
};

// Расчет тиков добычи (работает и в реальном времени, и при возвращении из оффлайна)
export const processExpeditionProgress = (
  state: PlayerState,
  location: GatheringLocation,
  lastTickTimestamp: number
): { newLastTick: number; ticksProcessed: number; isFinished: boolean } => {
  const exp = state.expedition;
  if (!exp) return { newLastTick: Date.now(), ticksProcessed: 0, isFinished: false };

  const now = Date.now();
  const effectiveNow = Math.min(now, exp.endTime);

  // Бонус скорости от инструмента
  const equippedToolUid = state.equipped.tools[location.resourceType];
  const toolItem = state.inventory.find((i) => i.uid === equippedToolUid);
  const speedBonus = toolItem ? ITEMS[toolItem.templateId]?.gatheringSpeedBonus || 0 : 0;

  const actualTickMs = Math.max(4000, (location.baseTickSeconds * 1000) / (1 + speedBonus / 100));
  const elapsedMs = effectiveNow - lastTickTimestamp;
  const ticks = Math.floor(elapsedMs / actualTickMs);

  // Бонус к объему добычи (Gathering Yield) от Древа Мастерства
  const masteryLevel = state.destinyProgress[location.masteryNodeId]?.level || 1;
  const yieldChance = (masteryLevel - 1) * 0.01; // +1% за каждый уровень мастерки

  if (ticks > 0) {
    for (let i = 0; i < ticks; i++) {
      const drop = rollDrop(location);
      let finalQty = drop.qty;

      // Проверка прока бонусного сбора из Древа Мастерства
      if (Math.random() < yieldChance) {
        finalQty += 1;
      }

      exp.collectedLoot[drop.templateId] = (exp.collectedLoot[drop.templateId] || 0) + finalQty;
      exp.collectedFame += location.famePerTick;

      // Добавляем атмосферный лог для последних 15 событий
      if (i >= ticks - 5) {
        const item = ITEMS[drop.templateId];
        const enchantTag = item && item.enchantment > 0 ? ` ✨[РЕДКАЯ ЖИЛА .${item.enchantment}]` : '';
        exp.logs.unshift(`Добыто: ${item?.name || drop.templateId} x${finalQty}${enchantTag}`);
        if (exp.logs.length > 25) exp.logs.pop();
      }
    }

    // Шанс появления активного события (если его еще нет)
    if (!exp.activeEvent && Math.random() < 0.25 && now < exp.endTime) {
      const highTierDrop = location.drops[location.drops.length - 1];
      exp.activeEvent = {
        id: `evt_${now}`,
        title: 'Обнаружено богатейшее скопление ресурсов!',
        expiresAt: now + 45000, // 45 секунд на реакцию
        bonusTemplateId: highTierDrop.templateId,
        bonusQty: 2,
      };
    }
  }

  // Очистка просроченного события
  if (exp.activeEvent && now > exp.activeEvent.expiresAt) {
    exp.activeEvent = undefined;
  }

  const isFinished = now >= exp.endTime;
  return {
    newLastTick: lastTickTimestamp + ticks * actualTickMs,
    ticksProcessed: ticks,
    isFinished,
  };
};

// Клик по активному событию во время похода
export const claimActiveExpeditionEvent = (state: PlayerState): string | null => {
  const exp = state.expedition;
  if (!exp || !exp.activeEvent || Date.now() > exp.activeEvent.expiresAt) return null;

  const { bonusTemplateId, bonusQty } = exp.activeEvent;
  exp.collectedLoot[bonusTemplateId] = (exp.collectedLoot[bonusTemplateId] || 0) + bonusQty;
  exp.collectedFame += 50;

  const itemName = ITEMS[bonusTemplateId]?.name || bonusTemplateId;
  const msg = `⚡ Удачный удар! Собрано: ${itemName} x${bonusQty} (+50 Славы)`;
  exp.logs.unshift(msg);
  exp.activeEvent = undefined;
  return msg;
};

// Завершение похода и перенос добычи в инвентарь
export const completeExpedition = (state: PlayerState): ActiveExpedition | null => {
  const exp = state.expedition;
  if (!exp) return null;

  // Переносим лут в инвентарь
  for (const [templateId, qty] of Object.entries(exp.collectedLoot)) {
    const existing = state.inventory.find((i) => i.templateId === templateId && !i.quality);
    if (existing) {
      existing.quantity += qty;
    } else {
      state.inventory.push({
        uid: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        templateId,
        quantity: qty,
      });
    }
  }

  // Начисляем славу в нужную ветку собирательства
  const locIdParts = exp.locationId.split('_'); // loc_ore_t4 -> ore
  const resType = locIdParts[1];
  if (resType) {
    addFameToNode(state, `gather_${resType}`, exp.collectedFame);
  }

  state.expedition = null;
  return exp;
};
