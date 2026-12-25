import React, { useState } from 'react';
import {
  Anvil,
  Flame,
  Coins,
  Store,
  Hammer,
  Sparkles,
  ArrowUpCircle,
  Shield,
  Sword,
  Pickaxe,
  Trees,
  Wheat,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';
import { PlayerState, Recipe } from '../types/game';
import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import {
  getRefiningReturnRate,
  canCraftRecipe,
  executeRecipe,
  getReforgeCost,
  reforgeItemQuality,
  getUpgradeRequirements,
  upgradeEquipmentItem,
  QUALITY_MULTIPLIERS,
} from '../engine/craftingEngine';
import { SoundManager } from '../services/SoundManager';
import { GameImage } from './GameImage';

interface CityTabProps {
  state: PlayerState;
  updateState: (updater: (prev: PlayerState) => PlayerState) => void;
}

type CitySection = 'hub' | 'refining' | 'forge' | 'market';
type StationFilter = 'smelter' | 'sawmill' | 'weaver' | 'tanner';
type ForgeSubTab = 'craft' | 'reforge' | 'upgrade';
type MarketSubTab = 'sell' | 'tools' | 'friends';

const STATION_INFO: Record<StationFilter, { name: string; masteryId: string; icon: React.ReactNode }> = {
  smelter: { name: 'Плавильня', masteryId: 'refine_ore', icon: <Flame className="w-4 h-4 text-orange-400" /> },
  sawmill: { name: 'Лесопилка', masteryId: 'refine_wood', icon: <Trees className="w-4 h-4 text-emerald-400" /> },
  weaver: { name: 'Ткацкий станок', masteryId: 'refine_fiber', icon: <Wheat className="w-4 h-4 text-sky-400" /> },
  tanner: { name: 'Дубильня', masteryId: 'refine_hide', icon: <Scissors className="w-4 h-4 text-amber-400" /> },
};

const TOOL_SHOP_IDS = [
  'tool_ore_t1_0', 'tool_ore_t2_0', 'tool_ore_t3_0', 'tool_ore_t4_0',
  'tool_wood_t1_0', 'tool_wood_t2_0', 'tool_wood_t3_0', 'tool_wood_t4_0',
  'tool_fiber_t1_0', 'tool_fiber_t2_0', 'tool_fiber_t3_0', 'tool_fiber_t4_0',
  'tool_hide_t1_0', 'tool_hide_t2_0', 'tool_hide_t3_0', 'tool_hide_t4_0',
];

export const CityTab: React.FC<CityTabProps> = ({ state, updateState }) => {
  const [section, setSection] = useState<CitySection>('hub');
  const [station, setStation] = useState<StationFilter>('smelter');
  const [forgeTab, setForgeTab] = useState<ForgeSubTab>('craft');
  const [marketTab, setMarketTab] = useState<MarketSubTab>('sell');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const getItemCount = (templateId: string) =>
    state.inventory
      .filter((i) => i.templateId === templateId)
      .reduce((acc, i) => acc + i.quantity, 0);

  const handleRecipeAction = (recipe: Recipe, count: number) => {
    let resultMsg = '';
    let success = false;

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const res = executeRecipe(cloned, recipe, count);
      resultMsg = res.message;
      success = res.success;
      return res.success ? cloned : prev;
    });

    if (success) {
      SoundManager.playSfx('anvil');
      showToast('ok', resultMsg);
    } else {
      showToast('err', resultMsg);
    }
  };

  const handleReforge = (uid: string) => {
    let msg = '';
    let ok = false;
    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const res = reforgeItemQuality(cloned, uid);
      msg = res.message;
      ok = res.success;
      return cloned;
    });
    SoundManager.playSfx('anvil');
    showToast(ok ? 'ok' : 'err', msg);
  };

  const handleUpgrade = (uid: string) => {
    let msg = '';
    let upgraded = false;
    let valid = false;
    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const res = upgradeEquipmentItem(cloned, uid);
      msg = res.message;
      upgraded = res.upgraded;
      valid = res.success;
      return res.success ? cloned : prev;
    });
    if (valid) {
      SoundManager.playSfx(upgraded ? 'levelup' : 'anvil');
    }
    showToast(upgraded ? 'ok' : 'err', msg);
  };

  const handleSellItem = (uid: string, sellQty: number) => {
    let earned = 0;
    let soldName = '';
    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const idx = cloned.inventory.findIndex((i) => i.uid === uid);
      if (idx === -1) return prev;
      const item = cloned.inventory[idx];
      const tmpl = ITEMS[item.templateId];
      if (!tmpl) return prev;

      const isEquipped =
        cloned.equipped.weapon === uid ||
        cloned.equipped.armor_head === uid ||
        cloned.equipped.armor_chest === uid ||
        cloned.equipped.armor_feet === uid ||
        Object.values(cloned.equipped.tools).includes(uid);

      if (isEquipped) return prev;

      const actualQty = Math.min(item.quantity, sellQty);
      const qualityMult = item.quality ? 1 + QUALITY_MULTIPLIERS[item.quality].ipBonus / 200 : 1;
      const unitPrice = Math.max(1, Math.round(tmpl.baseValue * qualityMult));
      earned = unitPrice * actualQty;
      soldName = tmpl.name;

      item.quantity -= actualQty;
      if (item.quantity <= 0) {
        cloned.inventory.splice(idx, 1);
      }
      cloned.silver += earned;
      return cloned;
    });

    if (earned > 0) {
      SoundManager.playSfx('coins');
      showToast('ok', `Продано: ${soldName} x${sellQty} за ${earned} серебра.`);
    }
  };

  const handleBuyTool = (templateId: string) => {
    const tmpl = ITEMS[templateId];
    if (!tmpl) return;
    const price = tmpl.baseValue * 2;
    if (state.silver < price) {
      showToast('err', `Недостаточно серебра (нужно ${price}).`);
      return;
    }

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      cloned.silver -= price;
      cloned.inventory.push({
        uid: `tool_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        templateId,
        quantity: 1,
      });
      return cloned;
    });

    SoundManager.playSfx('coins');
    showToast('ok', `Куплено: ${tmpl.name}! Не забудьте надеть во вкладке «Герой».`);
  };

  const equipmentInInventory = state.inventory.filter((item) => {
    const tmpl = ITEMS[item.templateId];
    return tmpl && (tmpl.category === 'weapon' || tmpl.category.startsWith('armor'));
  });

  const sellableInventory = state.inventory.filter((item) => {
    const isEquipped =
      state.equipped.weapon === item.uid ||
      state.equipped.armor_head === item.uid ||
      state.equipped.armor_chest === item.uid ||
      state.equipped.armor_feet === item.uid ||
      Object.values(state.equipped.tools).includes(item.uid);
    return !isEquipped;
  });

  return (
    <div className="space-y-4 pb-24">
      {/* Мрачный арт-баннер города */}
      <div className="relative h-36 rounded-xl overflow-hidden border border-amber-800/50 shadow-lg">
        <GameImage
          imageUrl="/assets/locations/city_fortress.webp"
          alt="Цитадель Пепла"
          fallbackIcon={<Flame className="w-12 h-12 text-amber-500/60" />}
          className="w-full h-full border-0 rounded-none"
          showBadge={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/55 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5">
          <p className="text-[11px] uppercase tracking-widest text-amber-400/90 font-semibold">
            Безопасная зона • Бастион
          </p>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight">Цитадель Пепла</h2>
          <p className="text-xs text-zinc-400 line-clamp-1">
            Дым кузниц застилает небо, а звон монет не стихает ни днем, ни ночью.
          </p>
        </div>
      </div>

      {/* Уведомление об операции */}
      {feedback && (
        <div
          className={`flex items-center gap-2 p-3 rounded-lg border text-xs font-medium transition-all ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-200'
              : 'bg-red-950/70 border-red-600/60 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Навигация по районам города */}
      <div className="grid grid-cols-4 gap-1.5 bg-zinc-900/90 p-1.5 rounded-xl border border-zinc-800">
        <button
          onClick={() => setSection('hub')}
          className={`py-2 px-1 rounded-lg text-xs font-semibold transition ${
            section === 'hub'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Площадь
        </button>
        <button
          onClick={() => setSection('refining')}
          className={`py-2 px-1 rounded-lg text-xs font-semibold transition ${
            section === 'refining'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Станки
        </button>
        <button
          onClick={() => setSection('forge')}
          className={`py-2 px-1 rounded-lg text-xs font-semibold transition ${
            section === 'forge'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Кузница
        </button>
        <button
          onClick={() => setSection('market')}
          className={`py-2 px-1 rounded-lg text-xs font-semibold transition ${
            section === 'market'
              ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Рынок
        </button>
      </div>

      {/* ПЛОЩАДЬ (ХАБ) */}
      {section === 'hub' && (
        <div className="space-y-3">
          <button
            onClick={() => setSection('refining')}
            className="w-full text-left p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-amber-600/50 transition flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-lg bg-orange-950/60 border border-orange-700/40 flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-orange-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-zinc-100">Мастерские переработки</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Плавильня, лесопилка, ткацкий станок и дубильня. Возврат ресурсов (RRR) растет от мастерства.
              </p>
            </div>
          </button>

          <button
            onClick={() => setSection('forge')}
            className="w-full text-left p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-amber-600/50 transition flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-lg bg-amber-950/60 border border-amber-700/40 flex items-center justify-center shrink-0">
              <Anvil className="w-6 h-6 text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-zinc-100">Великая Кузница</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Ковка оружия и лат, перековка качества до «Шедевра» и пробуждение экипировки (+1/+2).
              </p>
            </div>
          </button>

          <button
            onClick={() => setSection('market')}
            className="w-full text-left p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-amber-600/50 transition flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-lg bg-emerald-950/60 border border-emerald-700/40 flex items-center justify-center shrink-0">
              <Store className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-zinc-100">Торговые ряды</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Скупка добычи за серебро и лавка инструментов Т1–Т4 для дальних вылазок.
              </p>
            </div>
          </button>
        </div>
      )}

      {/* СТАНКИ ПЕРЕРАБОТКИ */}
      {section === 'refining' && (
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(STATION_INFO) as StationFilter[]).map((st) => (
              <button
                key={st}
                onClick={() => setStation(st)}
                className={`p-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition ${
                  station === st
                    ? 'bg-zinc-800 border-amber-500/60 text-amber-200'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
                }`}
              >
                {STATION_INFO[st].icon}
                <span className="truncate w-full text-center">{STATION_INFO[st].name}</span>
              </button>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-700/40 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-400">Возврат ресурсов (RRR)</p>
              <p className="text-[11px] text-zinc-500">Зависит от уровня мастерки без фокусировки</p>
            </div>
            <span className="text-lg font-extrabold text-amber-400">
              {getRefiningReturnRate(state, STATION_INFO[station].masteryId)}%
            </span>
          </div>

          <div className="space-y-2.5">
            {RECIPES.filter((r) => r.station === station).map((recipe) => {
              const resItem = ITEMS[recipe.resultTemplateId];
              if (!resItem) return null;
              const craftable1 = canCraftRecipe(state, recipe, 1);
              const craftable5 = canCraftRecipe(state, recipe, 5);

              return (
                <div
                  key={recipe.id}
                  className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                >
                  <GameImage
                    imageUrl={resItem.imageUrl}
                    alt={resItem.name}
                    fallbackIcon={STATION_INFO[station].icon}
                    tier={resItem.tier}
                    enchantment={resItem.enchantment}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-zinc-100 truncate">{resItem.name}</h4>
                    <div className="mt-1 space-y-0.5">
                      {recipe.ingredients.map((ing) => {
                        const ingItem = ITEMS[ing.templateId];
                        const have = getItemCount(ing.templateId);
                        const enough = have >= ing.quantity;
                        return (
                          <p
                            key={ing.templateId}
                            className={`text-[11px] ${enough ? 'text-zinc-400' : 'text-red-400'}`}
                          >
                            • {ingItem?.name}: {have}/{ing.quantity}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      disabled={!craftable1}
                      onClick={() => handleRecipeAction(recipe, 1)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs transition"
                    >
                      x1
                    </button>
                    <button
                      disabled={!craftable5}
                      onClick={() => handleRecipeAction(recipe, 5)}
                      className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-amber-300 border border-amber-700/40 font-semibold text-[11px] transition"
                    >
                      x5
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* КУЗНИЦА: КРАФТ, ПЕРЕКОВКА, ЗАТОЧКА */}
      {section === 'forge' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setForgeTab('craft')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
                forgeTab === 'craft' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" /> Ковка
            </button>
            <button
              onClick={() => setForgeTab('reforge')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
                forgeTab === 'reforge' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Перековка
            </button>
            <button
              onClick={() => setForgeTab('upgrade')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
                forgeTab === 'upgrade' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              <ArrowUpCircle className="w-3.5 h-3.5" /> Заточка
            </button>
          </div>

          {forgeTab === 'craft' && (
            <div className="space-y-2.5">
              {RECIPES.filter((r) => r.station === 'forge').map((recipe) => {
                const resItem = ITEMS[recipe.resultTemplateId];
                if (!resItem) return null;
                const canCraft = canCraftRecipe(state, recipe, 1);
                return (
                  <div
                    key={recipe.id}
                    className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                  >
                    <GameImage
                      imageUrl={resItem.imageUrl}
                      alt={resItem.name}
                      fallbackIcon={
                        resItem.category === 'weapon' ? (
                          <Sword className="w-6 h-6" />
                        ) : (
                          <Shield className="w-6 h-6" />
                        )
                      }
                      tier={resItem.tier}
                      enchantment={resItem.enchantment}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-zinc-100 truncate">{resItem.name}</h4>
                      <p className="text-[11px] text-amber-400/90">Базовый IP: {resItem.basePower}</p>
                      <div className="mt-1 space-y-0.5">
                        {recipe.ingredients.map((ing) => {
                          const have = getItemCount(ing.templateId);
                          return (
                            <p
                              key={ing.templateId}
                              className={`text-[11px] ${
                                have >= ing.quantity ? 'text-zinc-400' : 'text-red-400'
                              }`}
                            >
                              • {ITEMS[ing.templateId]?.name}: {have}/{ing.quantity}
                            </p>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      disabled={!canCraft}
                      onClick={() => handleRecipeAction(recipe, 1)}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs shrink-0 transition"
                    >
                      Выковать
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {forgeTab === 'reforge' && (
            <div className="space-y-2.5">
              <p className="text-xs text-zinc-400 px-1">
                Перекуйте предмет за серебро, чтобы повысить его качество вплоть до{' '}
                <span className="text-amber-400 font-semibold">Шедевра (+120 IP)</span>.
              </p>
              {equipmentInInventory.length === 0 && (
                <p className="text-xs text-zinc-500 text-center py-6">У вас нет экипировки для перековки.</p>
              )}
              {equipmentInInventory.map((item) => {
                const tmpl = ITEMS[item.templateId];
                if (!tmpl) return null;
                const q = item.quality || 'normal';
                const qMeta = QUALITY_MULTIPLIERS[q];
                const cost = getReforgeCost(item);
                const isMax = q === 'masterpiece';

                return (
                  <div
                    key={item.uid}
                    className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                  >
                    <GameImage
                      imageUrl={tmpl.imageUrl}
                      alt={tmpl.name}
                      fallbackIcon={<Sparkles className="w-6 h-6" />}
                      tier={tmpl.tier}
                      enchantment={tmpl.enchantment}
                      quality={q}
                      upgradeLevel={item.upgradeLevel}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-zinc-100 truncate">{tmpl.name}</h4>
                      <p className={`text-xs font-semibold ${qMeta.color.split(' ')[0]}`}>
                        Качество: {qMeta.label} (+{qMeta.ipBonus} IP)
                      </p>
                    </div>
                    {isMax ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold">
                        Шедевр
                      </span>
                    ) : (
                      <button
                        disabled={state.silver < cost}
                        onClick={() => handleReforge(item.uid)}
                        className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs shrink-0 transition"
                      >
                        {cost} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {forgeTab === 'upgrade' && (
            <div className="space-y-2.5">
              <p className="text-xs text-zinc-400 px-1">
                Вливайте слитки того же тира и зачарования (+45 IP за уровень). При неудаче слитки сгорают, но вещь не ломается.
              </p>
              {equipmentInInventory.map((item) => {
                const tmpl = ITEMS[item.templateId];
                const req = getUpgradeRequirements(item);
                if (!tmpl || !req) return null;
                const have = getItemCount(req.resourceId);

                return (
                  <div
                    key={item.uid}
                    className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                  >
                    <GameImage
                      imageUrl={tmpl.imageUrl}
                      alt={tmpl.name}
                      fallbackIcon={<ArrowUpCircle className="w-6 h-6" />}
                      tier={tmpl.tier}
                      enchantment={tmpl.enchantment}
                      quality={item.quality}
                      upgradeLevel={item.upgradeLevel}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-zinc-100 truncate">
                        {tmpl.name} {item.upgradeLevel ? `+${item.upgradeLevel}` : ''}
                      </h4>
                      <p className="text-[11px] text-zinc-400">
                        Нужно: {ITEMS[req.resourceId]?.name} ({have}/{req.quantity})
                      </p>
                      <p className="text-[11px] text-amber-400 font-semibold">
                        Шанс успеха: {req.chance}%
                      </p>
                    </div>
                    <button
                      disabled={have < req.quantity}
                      onClick={() => handleUpgrade(item.uid)}
                      className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs shrink-0 transition"
                    >
                      Усилить
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* РЫНОК */}
      {section === 'market' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setMarketTab('sell')}
              className={`py-2 rounded-lg text-xs font-semibold ${
                marketTab === 'sell' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              Скупщик
            </button>
            <button
              onClick={() => setMarketTab('tools')}
              className={`py-2 rounded-lg text-xs font-semibold ${
                marketTab === 'tools' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              Инструменты
            </button>
            <button
              onClick={() => setMarketTab('friends')}
              className={`py-2 rounded-lg text-xs font-semibold ${
                marketTab === 'friends' ? 'bg-amber-600/25 text-amber-300' : 'text-zinc-400'
              }`}
            >
              Аукцион
            </button>
          </div>

          {marketTab === 'sell' && (
            <div className="space-y-2">
              {sellableInventory.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-8">
                  В сумке нет свободных предметов для продажи (надетые вещи скрыты).
                </p>
              ) : (
                sellableInventory.map((item) => {
                  const tmpl = ITEMS[item.templateId];
                  if (!tmpl) return null;
                  const qualityMult = item.quality
                    ? 1 + QUALITY_MULTIPLIERS[item.quality].ipBonus / 200
                    : 1;
                  const unitPrice = Math.max(1, Math.round(tmpl.baseValue * qualityMult));

                  return (
                    <div
                      key={item.uid}
                      className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                    >
                      <GameImage
                        imageUrl={tmpl.imageUrl}
                        alt={tmpl.name}
                        fallbackIcon={<Coins className="w-5 h-5" />}
                        className="w-12 h-12"
                        tier={tmpl.tier}
                        enchantment={tmpl.enchantment}
                        quality={item.quality}
                        upgradeLevel={item.upgradeLevel}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-zinc-100 truncate">
                          {tmpl.name} <span className="text-zinc-400">x{item.quantity}</span>
                        </h4>
                        <p className="text-[11px] text-amber-400">{unitPrice} 🪙 за шт.</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleSellItem(item.uid, 1)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
                        >
                          +1
                        </button>
                        {item.quantity > 1 && (
                          <button
                            onClick={() => handleSellItem(item.uid, item.quantity)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-zinc-950 text-xs font-bold"
                          >
                            Всё
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {marketTab === 'tools' && (
            <div className="space-y-2">
              {TOOL_SHOP_IDS.map((tid) => {
                const tmpl = ITEMS[tid];
                if (!tmpl) return null;
                const price = tmpl.baseValue * 2;
                const alreadyHave = getItemCount(tid) > 0;

                return (
                  <div
                    key={tid}
                    className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center gap-3"
                  >
                    <GameImage
                      imageUrl={tmpl.imageUrl}
                      alt={tmpl.name}
                      fallbackIcon={<Pickaxe className="w-5 h-5" />}
                      tier={tmpl.tier}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-zinc-100">{tmpl.name}</h4>
                      <p className="text-[11px] text-zinc-400">{tmpl.description}</p>
                      {tmpl.gatheringSpeedBonus ? (
                        <p className="text-[11px] text-emerald-400">
                          Скорость добычи: +{tmpl.gatheringSpeedBonus}%
                        </p>
                      ) : null}
                    </div>
                    <button
                      disabled={state.silver < price}
                      onClick={() => handleBuyTool(tid)}
                      className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs shrink-0"
                    >
                      {alreadyHave ? `Еще (${price} 🪙)` : `${price} 🪙`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {marketTab === 'friends' && (
            <div className="p-5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-center space-y-2">
              <Users className="w-10 h-10 text-amber-500/70 mx-auto" />
              <h4 className="font-bold text-zinc-100">Аукцион Гильдии Друзей</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {/* Задел под подключение общего бэкенда (Supabase / Firebase / Node.js) через StorageService */}
                Здесь откроется общий рынок вашего закрытого сервера Telegram, где вы сможете выставлять Шедевры и редкие ресурсы .3 на торги между друзьями.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
