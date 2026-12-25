import React, { useState } from 'react';
import {
  Sword,
  Shield,
  Pickaxe,
  Trees,
  Wheat,
  Scissors,
  Award,
  Backpack,
  Sparkles,
} from 'lucide-react';
import { PlayerState, InventoryItem, ResourceType } from '../types/game';
import { ITEMS } from '../data/items';
import { DESTINY_NODES, getRequiredFameForNextLevel } from '../data/destinyBoard';
import { calculateTotalPlayerIP, calculateItemIP } from '../engine/dungeonEngine';
import { QUALITY_MULTIPLIERS } from '../engine/craftingEngine';
import { GameImage } from './GameImage';

interface HeroDestinyTabProps {
  state: PlayerState;
  updateState: (updater: (prev: PlayerState) => PlayerState) => void;
}

type HeroSubTab = 'character' | 'destiny';
type InvFilter = 'all' | 'equip' | 'resources';

export const HeroDestinyTab: React.FC<HeroDestinyTabProps> = ({ state, updateState }) => {
  const [subTab, setSubTab] = useState<HeroSubTab>('character');
  const [invFilter, setInvFilter] = useState<InvFilter>('all');

  const totalIP = calculateTotalPlayerIP(state);

  const getEquippedItem = (uid?: string) => state.inventory.find((i) => i.uid === uid);

  const isItemEquipped = (uid: string) =>
    state.equipped.weapon === uid ||
    state.equipped.armor_head === uid ||
    state.equipped.armor_chest === uid ||
    state.equipped.armor_feet === uid ||
    Object.values(state.equipped.tools).includes(uid);

  const handleEquip = (item: InventoryItem) => {
    const tmpl = ITEMS[item.templateId];
    if (!tmpl) return;

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      if (tmpl.category === 'weapon') {
        cloned.equipped.weapon = item.uid;
      } else if (tmpl.category === 'armor_head') {
        cloned.equipped.armor_head = item.uid;
      } else if (tmpl.category === 'armor_chest') {
        cloned.equipped.armor_chest = item.uid;
      } else if (tmpl.category === 'armor_feet') {
        cloned.equipped.armor_feet = item.uid;
      } else if (tmpl.category === 'tool' && tmpl.resourceType) {
        cloned.equipped.tools[tmpl.resourceType] = item.uid;
      }
      return cloned;
    });
  };

  const filteredInventory = state.inventory.filter((item) => {
    const tmpl = ITEMS[item.templateId];
    if (!tmpl) return false;
    if (invFilter === 'equip') {
      return (
        tmpl.category === 'weapon' ||
        tmpl.category.startsWith('armor') ||
        tmpl.category === 'tool'
      );
    }
    if (invFilter === 'resources') {
      return tmpl.category === 'raw' || tmpl.category === 'refined';
    }
    return true;
  });

  const renderEquipSlot = (
    label: string,
    item: InventoryItem | undefined,
    fallbackIcon: React.ReactNode
  ) => {
    const tmpl = item ? ITEMS[item.templateId] : null;
    const ip = calculateItemIP(item);

    return (
      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-2.5">
        <GameImage
          imageUrl={tmpl?.imageUrl}
          alt={tmpl?.name || label}
          fallbackIcon={fallbackIcon}
          className="w-12 h-12"
          tier={tmpl?.tier}
          enchantment={tmpl?.enchantment}
          quality={item?.quality}
          upgradeLevel={item?.upgradeLevel}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
          <p className="text-xs font-bold text-zinc-100 truncate">
            {tmpl ? tmpl.name : 'Пусто'}
          </p>
          {ip > 0 && <p className="text-[11px] text-amber-400 font-semibold">{ip} IP</p>}
        </div>
      </div>
    );
  };

  const TOOL_SLOTS: { type: ResourceType; label: string; icon: React.ReactNode }[] = [
    { type: 'ore', label: 'Кирка', icon: <Pickaxe className="w-5 h-5" /> },
    { type: 'wood', label: 'Топор', icon: <Trees className="w-5 h-5" /> },
    { type: 'fiber', label: 'Серп', icon: <Wheat className="w-5 h-5" /> },
    { type: 'hide', label: 'Нож', icon: <Scissors className="w-5 h-5" /> },
  ];

  const BRANCH_LABELS: Record<string, string> = {
    gathering: 'Собирательство',
    refining: 'Переработка',
    crafting: 'Ремесло и Ковка',
    combat: 'Боевое мастерство',
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Переключатель Герой / Доска Достижений */}
      <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1.5 rounded-xl border border-zinc-800">
        <button
          onClick={() => setSubTab('character')}
          className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'character'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400'
          }`}
        >
          <Backpack className="w-4 h-4" /> Снаряжение и Сумка
        </button>
        <button
          onClick={() => setSubTab('destiny')}
          className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'destiny'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400'
          }`}
        >
          <Award className="w-4 h-4" /> Древо Мастерства
        </button>
      </div>

      {subTab === 'character' && (
        <div className="space-y-4">
          {/* Сводка IP */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-zinc-900 via-amber-950/20 to-zinc-900 border border-amber-700/40 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">Общий рейтинг силы</p>
              <p className="text-xl font-extrabold text-amber-400">{totalIP} IP</p>
            </div>
            <Sparkles className="w-6 h-6 text-amber-500/60" />
          </div>

          {/* Боевая экипировка */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 px-1">
              Боевая экипировка
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {renderEquipSlot(
                'Оружие',
                getEquippedItem(state.equipped.weapon),
                <Sword className="w-5 h-5" />
              )}
              {renderEquipSlot(
                'Броня',
                getEquippedItem(state.equipped.armor_chest),
                <Shield className="w-5 h-5" />
              )}
            </div>
          </div>

          {/* Инструменты собирателя */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 px-1">
              Инструменты собирателя
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {TOOL_SLOTS.map((slot) =>
                renderEquipSlot(
                  slot.label,
                  getEquippedItem(state.equipped.tools[slot.type]),
                  slot.icon
                )
              )}
            </div>
          </div>

          {/* Инвентарь */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Инвентарь ({state.inventory.length})
              </h3>
              <div className="flex gap-1">
                {(['all', 'equip', 'resources'] as InvFilter[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setInvFilter(f)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold ${
                      invFilter === f
                        ? 'bg-amber-600/30 text-amber-300'
                        : 'bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {f === 'all' ? 'Всё' : f === 'equip' ? 'Снаряж.' : 'Ресурсы'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredInventory.map((item) => {
                const tmpl = ITEMS[item.templateId];
                if (!tmpl) return null;
                const equipped = isItemEquipped(item.uid);
                const canEquip =
                  tmpl.category === 'weapon' ||
                  tmpl.category.startsWith('armor') ||
                  tmpl.category === 'tool';
                const qMeta = item.quality ? QUALITY_MULTIPLIERS[item.quality] : null;

                return (
                  <div
                    key={item.uid}
                    className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                      equipped
                        ? 'bg-amber-950/20 border-amber-600/50'
                        : 'bg-zinc-900/90 border-zinc-800'
                    }`}
                  >
                    <GameImage
                      imageUrl={tmpl.imageUrl}
                      alt={tmpl.name}
                      fallbackIcon={<Backpack className="w-5 h-5" />}
                      className="w-12 h-12"
                      tier={tmpl.tier}
                      enchantment={tmpl.enchantment}
                      quality={item.quality}
                      upgradeLevel={item.upgradeLevel}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-zinc-100 truncate">
                          {tmpl.name}
                        </h4>
                        {item.quantity > 1 && (
                          <span className="text-xs font-bold text-amber-400">x{item.quantity}</span>
                        )}
                      </div>
                      {qMeta && (
                        <p className={`text-[11px] font-medium ${qMeta.color.split(' ')[0]}`}>
                          {qMeta.label} • {calculateItemIP(item)} IP
                        </p>
                      )}
                      {!qMeta && (
                        <p className="text-[11px] text-zinc-500 truncate">{tmpl.description}</p>
                      )}
                    </div>

                    {canEquip && (
                      <button
                        disabled={equipped}
                        onClick={() => handleEquip(item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                          equipped
                            ? 'bg-zinc-800 text-amber-400 border border-amber-600/40'
                            : 'bg-amber-600 hover:bg-amber-500 text-zinc-950'
                        }`}
                      >
                        {equipped ? 'Надето' : 'Надеть'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ДРЕВО МАСТЕРСТВА (DESTINY BOARD) */}
      {subTab === 'destiny' && (
        <div className="space-y-4">
          {(['gathering', 'refining', 'crafting', 'combat'] as const).map((branch) => {
            const nodes = DESTINY_NODES.filter((n) => n.branch === branch);
            return (
              <div key={branch} className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400/90 px-1">
                  {BRANCH_LABELS[branch]}
                </h3>
                <div className="space-y-2">
                  {nodes.map((node) => {
                    const prog = state.destinyProgress[node.id] || { level: 1, fame: 0 };
                    const reqFame = getRequiredFameForNextLevel(node.baseFameRequired, prog.level);
                    const pct = Math.min(100, Math.round((prog.fame / reqFame) * 100));
                    const totalBonus = Number(((prog.level - 1) * node.bonusPerLevel).toFixed(1));

                    return (
                      <div
                        key={node.id}
                        className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-zinc-100">{node.name}</h4>
                          <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-600/50 text-xs font-extrabold text-amber-300">
                            Ур. {prog.level} / {node.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">{node.description}</p>
                        <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                          <div
                            className="h-full bg-gradient-to-r from-amber-700 to-amber-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-500">
                            Слава: {prog.fame} / {reqFame}
                          </span>
                          <span className="text-emerald-400 font-semibold">
                            Текущий бонус: +{totalBonus}
                            {node.bonusType === 'ip' ? ' IP' : '%'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
