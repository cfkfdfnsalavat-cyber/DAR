import { PlayerState } from '../types/game';
import { DESTINY_NODES } from '../data/destinyBoard';

const STORAGE_KEY = 'albion_dark_rpg_save_v1';

const createInitialState = (): PlayerState => {
  const destinyProgress: Record<string, { level: number; fame: number }> = {};
  for (const node of DESTINY_NODES) {
    destinyProgress[node.id] = { level: 1, fame: 0 };
  }

  return {
    silver: 500, // Стартовый капитал на провизию и первые инструменты
    inventory: [
      { uid: 'init_pickaxe', templateId: 'tool_ore_t1_0', quantity: 1 },
      { uid: 'init_axe', templateId: 'tool_wood_t1_0', quantity: 1 },
      { uid: 'init_sickle', templateId: 'tool_fiber_t1_0', quantity: 1 },
      { uid: 'init_knife', templateId: 'tool_hide_t1_0', quantity: 1 },
      { uid: 'init_sword', templateId: 'wpn_sword_t3_0', quantity: 1, quality: 'normal', upgradeLevel: 0 },
      { uid: 'init_chest', templateId: 'arm_chest_t3_0', quantity: 1, quality: 'normal', upgradeLevel: 0 },
    ],
    equipped: {
      weapon: 'init_sword',
      armor_chest: 'init_chest',
      tools: {
        ore: 'init_pickaxe',
        wood: 'init_axe',
        fiber: 'init_sickle',
        hide: 'init_knife',
      },
    },
    destinyProgress,
    expedition: null,
    lastSaved: Date.now(),
  };
};

// Абстрактный слой хранения: сейчас использует localStorage,
// в будущем легко заменяется на API-запросы к БД (Supabase / Node.js) для аукциона и рейтинга друзей.
export class StorageService {
  static load(): PlayerState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialState();
        this.save(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as PlayerState;
      // Дозаполняем новые узлы древа, если они были добавлены в обновлении
      for (const node of DESTINY_NODES) {
        if (!parsed.destinyProgress[node.id]) {
          parsed.destinyProgress[node.id] = { level: 1, fame: 0 };
        }
      }
      return parsed;
    } catch (e) {
      console.error('Ошибка загрузки сохранения:', e);
      return createInitialState();
    }
  }

  static save(state: PlayerState): void {
    try {
      state.lastSaved = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Ошибка сохранения:', e);
    }
  }

  static reset(): PlayerState {
    const initial = createInitialState();
    this.save(initial);
    return initial;
  }
}
