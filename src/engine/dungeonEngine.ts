import { PlayerState, DungeonConfig, InventoryItem } from '../types/game';
import { ITEMS } from '../data/items';
import { QUALITY_MULTIPLIERS } from './craftingEngine';
import { addFameToNode } from './gatheringEngine';

// Расчет Item Power (IP) одного предмета с учетом зачарования, качества и заточки +1/+2
export const calculateItemIP = (item: InventoryItem | undefined): number => {
  if (!item) return 0;
  const tmpl = ITEMS[item.templateId];
  if (!tmpl || !tmpl.basePower) return 0;

  const qualityBonus = item.quality ? QUALITY_MULTIPLIERS[item.quality].ipBonus : 0;
  const upgradeBonus = (item.upgradeLevel || 0) * 45; // Каждый +1 дает +45 IP!
  return tmpl.basePower + qualityBonus + upgradeBonus;
};

// Расчет среднего IP персонажа + бонус от боевой мастерки
export const calculateTotalPlayerIP = (state: PlayerState): number => {
  const weapon = state.inventory.find((i) => i.uid === state.equipped.weapon);
  const chest = state.inventory.find((i) => i.uid === state.equipped.armor_chest);

  const wpnIP = calculateItemIP(weapon);
  const chestIP = calculateItemIP(chest);

  const combatLevel = state.destinyProgress['combat_mastery']?.level || 1;
  const masteryBonusIP = (combatLevel - 1) * 2;

  const avgBase = Math.round((wpnIP + chestIP) / 2);
  return avgBase > 0 ? avgBase + masteryBonusIP : 100;
};

export interface DungeonRunResult {
  victory: boolean;
  logs: string[];
  silverEarned: number;
  fameEarned: number;
  lootEarned: { templateId: string; qty: number }[];
}

// Симуляция прохождения данжа и битвы с боссом
export const runDungeon = (state: PlayerState, dungeon: DungeonConfig): DungeonRunResult => {
  const playerIP = calculateTotalPlayerIP(state);
  const weapon = state.inventory.find((i) => i.uid === state.equipped.weapon);
  const wpnTemplate = weapon ? ITEMS[weapon.templateId] : null;
  const skills = wpnTemplate?.skills || { q: 'Удар кулаком', w: 'Уклонение', e: 'Рывок отчаяния' };

  let playerHp = Math.round(playerIP * 1.15);
  let bossHp = dungeon.bossHp;

  const logs: string[] = [
    `Вы спустились в «${dungeon.name}» (Ваш IP: ${playerIP} / Рек.: ${dungeon.recommendedIP}).`,
    `На пути встает ${dungeon.bossName} (HP: ${bossHp})!`,
  ];

  let turn = 1;
  while (playerHp > 0 && bossHp > 0 && turn <= 15) {
    // Ход игрока (чередуем скиллы Q -> W -> E)
    const skillCycle = turn % 3;
    let skillName = skills.q;
    let dmgMult = 1.0;

    if (skillCycle === 2) {
      skillName = skills.w;
      dmgMult = 1.25;
    } else if (skillCycle === 0) {
      skillName = skills.e;
      dmgMult = 1.75;
    }

    const playerDmg = Math.round((playerIP * 0.22) * dmgMult * (0.9 + Math.random() * 0.2));
    bossHp = Math.max(0, bossHp - playerDmg);
    logs.push(`[Ход ${turn}] Вы применяете «${skillName}» и наносите ${playerDmg} урона! (Босс HP: ${bossHp})`);

    if (bossHp <= 0) break;

    // Ответный удар босса
    const bossDmg = Math.round(dungeon.bossDamage * (0.85 + Math.random() * 0.3));
    playerHp = Math.max(0, playerHp - bossDmg);
    logs.push(`[Ход ${turn}] ${dungeon.bossName} сокрушает вас на ${bossDmg} урона! (Ваше HP: ${playerHp})`);

    turn++;
  }

  if (bossHp <= 0) {
    const silverEarned =
      Math.floor(Math.random() * (dungeon.silverReward[1] - dungeon.silverReward[0] + 1)) +
      dungeon.silverReward[0];
    state.silver += silverEarned;
    addFameToNode(state, 'combat_mastery', dungeon.fameReward);

    const lootEarned: { templateId: string; qty: number }[] = [];
    for (const itemDrop of dungeon.possibleLoot) {
      if (Math.random() <= itemDrop.chance) {
        const qty = Math.floor(Math.random() * (itemDrop.qty[1] - itemDrop.qty[0] + 1)) + itemDrop.qty[0];
        lootEarned.push({ templateId: itemDrop.templateId, qty });

        const tmpl = ITEMS[itemDrop.templateId];
        const isEquip = tmpl?.category === 'weapon' || tmpl?.category.startsWith('armor');

        if (isEquip) {
          state.inventory.push({
            uid: `dng_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            templateId: itemDrop.templateId,
            quantity: 1,
            quality: 'good',
            upgradeLevel: 0,
          });
        } else {
          const existing = state.inventory.find((i) => i.templateId === itemDrop.templateId);
          if (existing) existing.quantity += qty;
          else {
            state.inventory.push({
              uid: `dng_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              templateId: itemDrop.templateId,
              quantity: qty,
            });
          }
        }
      }
    }

    logs.push(`🏆 ПОБЕДА! ${dungeon.bossName} повержен. Награда: ${silverEarned} серебра и ${dungeon.fameReward} Славы.`);
    return { victory: true, logs, silverEarned, fameEarned: dungeon.fameReward, lootEarned };
  }

  logs.push(`💀 ПОРАЖЕНИЕ... Вы чудом выбрались из подземелья живым. Улучшите экипировку в кузнице!`);
  return { victory: false, logs, silverEarned: 0, fameEarned: 0, lootEarned: [] };
};
