import { DestinyNodeConfig } from '../types/game';

export const DESTINY_NODES: DestinyNodeConfig[] = [
  // Собирательство
  {
    id: 'gather_ore',
    branch: 'gathering',
    name: 'Мастер Рудокоп',
    description: 'Увеличивает шанс бонусной добычи руды (+1% за уровень) и открывает высокие тиры.',
    maxLevel: 100,
    baseFameRequired: 100,
    bonusPerLevel: 1.0,
    bonusType: 'yield',
  },
  {
    id: 'gather_wood',
    branch: 'gathering',
    name: 'Мастер Дровосек',
    description: 'Увеличивает шанс бонусной рубки древесины (+1% за уровень).',
    maxLevel: 100,
    baseFameRequired: 100,
    bonusPerLevel: 1.0,
    bonusType: 'yield',
  },
  {
    id: 'gather_fiber',
    branch: 'gathering',
    name: 'Мастер Жнец',
    description: 'Увеличивает шанс бонусного сбора волокна (+1% за уровень).',
    maxLevel: 100,
    baseFameRequired: 100,
    bonusPerLevel: 1.0,
    bonusType: 'yield',
  },
  {
    id: 'gather_hide',
    branch: 'gathering',
    name: 'Мастер Свежеватель',
    description: 'Увеличивает шанс бонусной добычи шкур (+1% за уровень).',
    maxLevel: 100,
    baseFameRequired: 100,
    bonusPerLevel: 1.0,
    bonusType: 'yield',
  },

  // Переработка (RRR - Resource Return Rate)
  {
    id: 'refine_ore',
    branch: 'refining',
    name: 'Плавильщик',
    description: 'Повышает процент возврата ресурсов при плавке слитков (+0.3% RRR за уровень, база 15%).',
    maxLevel: 100,
    baseFameRequired: 120,
    bonusPerLevel: 0.3,
    bonusType: 'rrr',
  },
  {
    id: 'refine_wood',
    branch: 'refining',
    name: 'Столяр',
    description: 'Повышает возврат ресурсов на лесопилке (+0.3% RRR за уровень, база 15%).',
    maxLevel: 100,
    baseFameRequired: 120,
    bonusPerLevel: 0.3,
    bonusType: 'rrr',
  },
  {
    id: 'refine_fiber',
    branch: 'refining',
    name: 'Ткач',
    description: 'Повышает возврат ресурсов на ткацком станке (+0.3% RRR за уровень, база 15%).',
    maxLevel: 100,
    baseFameRequired: 120,
    bonusPerLevel: 0.3,
    bonusType: 'rrr',
  },
  {
    id: 'refine_hide',
    branch: 'refining',
    name: 'Кожевник',
    description: 'Повышает возврат ресурсов в дубильне (+0.3% RRR за уровень, база 15%).',
    maxLevel: 100,
    baseFameRequired: 120,
    bonusPerLevel: 0.3,
    bonusType: 'rrr',
  },

  // Крафт и Бой
  {
    id: 'craft_warrior',
    branch: 'crafting',
    name: 'Оружейник и Бронник',
    description: 'Увеличивает шанс скрафтить вещь высокого качества вплоть до Шедевра.',
    maxLevel: 100,
    baseFameRequired: 150,
    bonusPerLevel: 0.5,
    bonusType: 'quality',
  },
  {
    id: 'combat_mastery',
    branch: 'combat',
    name: 'Воин Авалона',
    description: 'Увеличивает итоговую силу экипировки (Item Power) в данжах (+2 IP за уровень).',
    maxLevel: 100,
    baseFameRequired: 200,
    bonusPerLevel: 2,
    bonusType: 'ip',
  },
];

export const getRequiredFameForNextLevel = (baseFame: number, currentLevel: number): number => {
  return Math.floor(baseFame * Math.pow(1.12, currentLevel - 1));
};
