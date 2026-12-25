import { ItemTemplate, ResourceType, Tier, Enchantment } from '../types/game';

const TIER_NAMES: Record<Tier, string> = {
  1: 'Грубый', 2: 'Простой', 3: 'Добротный', 4: 'Искусный',
  5: 'Экспертный', 6: 'Мастерский', 7: 'Грандмастерский', 8: 'Старейшин',
};

const RAW_NAMES: Record<ResourceType, Record<number, string>> = {
  ore: { 1: 'Обломки камня', 2: 'Медная руда', 3: 'Бронзовая руда', 4: 'Железная руда' },
  wood: { 1: 'Хворост', 2: 'Береза', 3: 'Каштан', 4: 'Сосна' },
  fiber: { 1: 'Дикий лен', 2: 'Хлопок', 3: 'Лен', 4: 'Пенька' },
  hide: { 1: 'Обрывки шкур', 2: 'Грубая шкура', 3: 'Тонкая шкура', 4: 'Средняя шкура' },
};

const REFINED_NAMES: Record<ResourceType, Record<number, string>> = {
  ore: { 1: 'Булыжник', 2: 'Медный слиток', 3: 'Бронзовый слиток', 4: 'Железный слиток' },
  wood: { 1: 'Вязанка дров', 2: 'Березовые доски', 3: 'Каштановые доски', 4: 'Сосновые доски' },
  fiber: { 1: 'Грубая нить', 2: 'Простая ткань', 3: 'Опрятная ткань', 4: 'Прочная ткань' },
  hide: { 1: 'Сыромятная кожа', 2: 'Жесткая кожа', 3: 'Тонкая кожа', 4: 'Обработанная кожа' },
};

const generateResources = (): Record<string, ItemTemplate> => {
  const items: Record<string, ItemTemplate> = {};
  const types: ResourceType[] = ['ore', 'wood', 'fiber', 'hide'];
  const tiers: Tier[] = [1, 2, 3, 4];

  for (const type of types) {
    for (const tier of tiers) {
      // Правило: T1-T3 только .0, с T4 доступны .0, .1, .2, .3
      const enchants: Enchantment[] = tier >= 4 ? [0, 1, 2, 3] : [0];

      for (const ench of enchants) {
        const suffix = ench > 0 ? `.${ench}` : '';
        const rawId = `raw_${type}_t${tier}_${ench}`;
        const refId = `ref_${type}_t${tier}_${ench}`;
        const mult = Math.pow(2, tier - 1) * (1 + ench * 1.5);

        items[rawId] = {
          id: rawId,
          baseId: `raw_${type}_t${tier}`,
          name: `${RAW_NAMES[type][tier]} (Т${tier}${suffix})`,
          category: 'raw',
          resourceType: type,
          tier,
          enchantment: ench,
          baseValue: Math.round(5 * mult),
          imageUrl: `/assets/items/${rawId}.webp`,
          description: `Добытое в суровых землях сырье. Зачарование: .${ench}`,
        };

        items[refId] = {
          id: refId,
          baseId: `ref_${type}_t${tier}`,
          name: `${REFINED_NAMES[type][tier]} (Т${tier}${suffix})`,
          category: 'refined',
          resourceType: type,
          tier,
          enchantment: ench,
          baseValue: Math.round(14 * mult),
          imageUrl: `/assets/items/${refId}.webp`,
          description: `Обработанный в городских мастерских материал. Готов для ковки.`,
        };
      }
    }
  }
  return items;
};

const EQUIPMENT_AND_TOOLS: Record<string, ItemTemplate> = {
  // Инструменты (Т1 - Т4)
  tool_ore_t1_0: { id: 'tool_ore_t1_0', baseId: 'tool_ore_t1', name: 'Ржавая кирка (Т1)', category: 'tool', resourceType: 'ore', tier: 1, enchantment: 0, baseValue: 20, gatheringSpeedBonus: 0, imageUrl: '/assets/items/pickaxe_t1.webp', description: 'Позволяет колоть камень Т1 и руду Т2.' },
  tool_ore_t2_0: { id: 'tool_ore_t2_0', baseId: 'tool_ore_t2', name: 'Медная кирка (Т2)', category: 'tool', resourceType: 'ore', tier: 2, enchantment: 0, baseValue: 100, gatheringSpeedBonus: 10, imageUrl: '/assets/items/pickaxe_t2.webp', description: 'Позволяет добывать руду до Т3.' },
  tool_ore_t3_0: { id: 'tool_ore_t3_0', baseId: 'tool_ore_t3', name: 'Бронзовая кирка (Т3)', category: 'tool', resourceType: 'ore', tier: 3, enchantment: 0, baseValue: 400, gatheringSpeedBonus: 20, imageUrl: '/assets/items/pickaxe_t3.webp', description: 'Открывает доступ к железным жилам Т4.' },
  tool_ore_t4_0: { id: 'tool_ore_t4_0', baseId: 'tool_ore_t4', name: 'Железная кирка (Т4)', category: 'tool', resourceType: 'ore', tier: 4, enchantment: 0, baseValue: 1500, gatheringSpeedBonus: 35, imageUrl: '/assets/items/pickaxe_t4.webp', description: 'Тяжелая кирка мастера рудокопа.' },

  tool_wood_t1_0: { id: 'tool_wood_t1_0', baseId: 'tool_wood_t1', name: 'Каменный топор (Т1)', category: 'tool', resourceType: 'wood', tier: 1, enchantment: 0, baseValue: 20, gatheringSpeedBonus: 0, imageUrl: '/assets/items/axe_t1.webp', description: 'Рубит хворост Т1 и березу Т2.' },
  tool_wood_t2_0: { id: 'tool_wood_t2_0', baseId: 'tool_wood_t2', name: 'Медный топор (Т2)', category: 'tool', resourceType: 'wood', tier: 2, enchantment: 0, baseValue: 100, gatheringSpeedBonus: 10, imageUrl: '/assets/items/axe_t2.webp', description: 'Рубит древесину до Т3.' },
  tool_wood_t3_0: { id: 'tool_wood_t3_0', baseId: 'tool_wood_t3', name: 'Бронзовый топор (Т3)', category: 'tool', resourceType: 'wood', tier: 3, enchantment: 0, baseValue: 400, gatheringSpeedBonus: 20, imageUrl: '/assets/items/axe_t3.webp', description: 'Позволяет валить вековые сосны Т4.' },
  tool_wood_t4_0: { id: 'tool_wood_t4_0', baseId: 'tool_wood_t4', name: 'Железный топор (Т4)', category: 'tool', resourceType: 'wood', tier: 4, enchantment: 0, baseValue: 1500, gatheringSpeedBonus: 35, imageUrl: '/assets/items/axe_t4.webp', description: 'Острый топор искусного дровосека.' },

  tool_fiber_t1_0: { id: 'tool_fiber_t1_0', baseId: 'tool_fiber_t1', name: 'Тупой серп (Т1)', category: 'tool', resourceType: 'fiber', tier: 1, enchantment: 0, baseValue: 20, gatheringSpeedBonus: 0, imageUrl: '/assets/items/sickle_t1.webp', description: 'Срезает волокно Т1 и Т2.' },
  tool_fiber_t2_0: { id: 'tool_fiber_t2_0', baseId: 'tool_fiber_t2', name: 'Медный серп (Т2)', category: 'tool', resourceType: 'fiber', tier: 2, enchantment: 0, baseValue: 100, gatheringSpeedBonus: 10, imageUrl: '/assets/items/sickle_t2.webp', description: 'Срезает волокно до Т3.' },
  tool_fiber_t3_0: { id: 'tool_fiber_t3_0', baseId: 'tool_fiber_t3', name: 'Бронзовый серп (Т3)', category: 'tool', resourceType: 'fiber', tier: 3, enchantment: 0, baseValue: 400, gatheringSpeedBonus: 20, imageUrl: '/assets/items/sickle_t3.webp', description: 'Позволяет жать пеньку Т4.' },
  tool_fiber_t4_0: { id: 'tool_fiber_t4_0', baseId: 'tool_fiber_t4', name: 'Железный серп (Т4)', category: 'tool', resourceType: 'fiber', tier: 4, enchantment: 0, baseValue: 1500, gatheringSpeedBonus: 35, imageUrl: '/assets/items/sickle_t4.webp', description: 'Смертоносно острый серп жнеца.' },

  tool_hide_t1_0: { id: 'tool_hide_t1_0', baseId: 'tool_hide_t1', name: 'Костяной нож (Т1)', category: 'tool', resourceType: 'hide', tier: 1, enchantment: 0, baseValue: 20, gatheringSpeedBonus: 0, imageUrl: '/assets/items/knife_t1.webp', description: 'Снимает шкуры Т1 и Т2.' },
  tool_hide_t2_0: { id: 'tool_hide_t2_0', baseId: 'tool_hide_t2', name: 'Медный нож (Т2)', category: 'tool', resourceType: 'hide', tier: 2, enchantment: 0, baseValue: 100, gatheringSpeedBonus: 10, imageUrl: '/assets/items/knife_t2.webp', description: 'Снимает шкуры до Т3.' },
  tool_hide_t3_0: { id: 'tool_hide_t3_0', baseId: 'tool_hide_t3', name: 'Бронзовый нож (Т3)', category: 'tool', resourceType: 'hide', tier: 3, enchantment: 0, baseValue: 400, gatheringSpeedBonus: 20, imageUrl: '/assets/items/knife_t3.webp', description: 'Позволяет свежевать зверей Т4.' },
  tool_hide_t4_0: { id: 'tool_hide_t4_0', baseId: 'tool_hide_t4', name: 'Железный нож (Т4)', category: 'tool', resourceType: 'hide', tier: 4, enchantment: 0, baseValue: 1500, gatheringSpeedBonus: 35, imageUrl: '/assets/items/knife_t4.webp', description: 'Клинок опытного охотника.' },

  // Оружие и Броня (Примеры Т3 и Т4 с зачарованиями .0 - .3)
  wpn_sword_t3_0: { id: 'wpn_sword_t3_0', baseId: 'wpn_sword_t3', name: 'Палаш (Т3)', category: 'weapon', tier: 3, enchantment: 0, baseValue: 350, basePower: 500, skills: { q: 'Героический удар', w: 'Раскол брони', e: 'Могучий выпад' }, imageUrl: '/assets/items/sword_t3.webp', description: 'Надежный клинок наемника.' },
  wpn_sword_t4_0: { id: 'wpn_sword_t4_0', baseId: 'wpn_sword_t4', name: 'Клеймор (Т4)', category: 'weapon', tier: 4, enchantment: 0, baseValue: 900, basePower: 700, skills: { q: 'Героический удар', w: 'Железная воля', e: 'Смертельный рывок' }, imageUrl: '/assets/items/sword_t4.webp', description: 'Тяжелый двуручный меч, пробивающий латы.' },
  wpn_sword_t4_1: { id: 'wpn_sword_t4_1', baseId: 'wpn_sword_t4', name: 'Клеймор (Т4.1)', category: 'weapon', tier: 4, enchantment: 1, baseValue: 1800, basePower: 800, skills: { q: 'Героический удар', w: 'Железная воля', e: 'Смертельный рывок' }, imageUrl: '/assets/items/sword_t4_1.webp', description: 'Клинок, тронутый изумрудным шепотом.' },
  wpn_sword_t4_2: { id: 'wpn_sword_t4_2', baseId: 'wpn_sword_t4', name: 'Клеймор (Т4.2)', category: 'weapon', tier: 4, enchantment: 2, baseValue: 4200, basePower: 900, skills: { q: 'Героический удар', w: 'Железная воля', e: 'Смертельный рывок' }, imageUrl: '/assets/items/sword_t4_2.webp', description: 'Редкий меч, пылающий сапфировой руной.' },
  wpn_sword_t4_3: { id: 'wpn_sword_t4_3', baseId: 'wpn_sword_t4', name: 'Клеймор (Т4.3)', category: 'weapon', tier: 4, enchantment: 3, baseValue: 9500, basePower: 1000, skills: { q: 'Героический удар', w: 'Железная воля', e: 'Смертельный рывок' }, imageUrl: '/assets/items/sword_t4_3.webp', description: 'Исключительное оружие, поющее жаждой крови.' },

  arm_chest_t3_0: { id: 'arm_chest_t3_0', baseId: 'arm_chest_t3', name: 'Куртка наемника (Т3)', category: 'armor_chest', tier: 3, enchantment: 0, baseValue: 300, basePower: 500, imageUrl: '/assets/items/chest_t3.webp', description: 'Плотная кожаная броня.' },
  arm_chest_t4_0: { id: 'arm_chest_t4_0', baseId: 'arm_chest_t4', name: 'Латы солдата (Т4)', category: 'armor_chest', tier: 4, enchantment: 0, baseValue: 850, basePower: 700, imageUrl: '/assets/items/chest_t4.webp', description: 'Тяжелый нагрудник королевской гвардии.' },
  arm_chest_t4_1: { id: 'arm_chest_t4_1', baseId: 'arm_chest_t4', name: 'Латы солдата (Т4.1)', category: 'armor_chest', tier: 4, enchantment: 1, baseValue: 1700, basePower: 800, imageUrl: '/assets/items/chest_t4_1.webp', description: 'Зачарованная сталь, отводящая стрелы.' },
  arm_chest_t4_2: { id: 'arm_chest_t4_2', baseId: 'arm_chest_t4', name: 'Латы солдата (Т4.2)', category: 'armor_chest', tier: 4, enchantment: 2, baseValue: 4000, basePower: 900, imageUrl: '/assets/items/chest_t4_2.webp', description: 'Броня, закаленная в магическом горне.' },
  arm_chest_t4_3: { id: 'arm_chest_t4_3', baseId: 'arm_chest_t4', name: 'Латы солдата (Т4.3)', category: 'armor_chest', tier: 4, enchantment: 3, baseValue: 9000, basePower: 1000, imageUrl: '/assets/items/chest_t4_3.webp', description: 'Несокрушимый бастион темного рыцаря.' },
};

export const ITEMS: Record<string, ItemTemplate> = {
  ...generateResources(),
  ...EQUIPMENT_AND_TOOLS,
};

export const getTierDisplayName = (tier: Tier) => TIER_NAMES[tier];
