import React, { useState, useEffect } from 'react';
import {
  Pickaxe,
  Trees,
  Wheat,
  Scissors,
  Clock,
  Sparkles,
  Zap,
  Compass,
  CheckCircle,
  AlertTriangle,
  Plus,
  Minus,
} from 'lucide-react';
import { PlayerState, ResourceType, GatheringLocation } from '../types/game';
import { GATHERING_LOCATIONS } from '../data/locations';
import { ITEMS } from '../data/items';
import {
  BASE_EXPEDITION_MINUTES,
  STEP_EXPEDITION_MINUTES,
  MAX_EXPEDITION_MINUTES,
  calculateExpeditionCost,
  startExpedition,
  claimActiveExpeditionEvent,
  completeExpedition,
} from '../engine/gatheringEngine';
import { SoundManager } from '../services/SoundManager';
import { GameImage } from './GameImage';

interface ExpeditionTabProps {
  state: PlayerState;
  updateState: (updater: (prev: PlayerState) => PlayerState) => void;
}

const RESOURCE_TABS: { type: ResourceType; label: string; icon: React.ReactNode }[] = [
  { type: 'ore', label: 'Руда', icon: <Pickaxe className="w-4 h-4" /> },
  { type: 'wood', label: 'Дерево', icon: <Trees className="w-4 h-4" /> },
  { type: 'fiber', label: 'Хлопок', icon: <Wheat className="w-4 h-4" /> },
  { type: 'hide', label: 'Кожа', icon: <Scissors className="w-4 h-4" /> },
];

export const ExpeditionTab: React.FC<ExpeditionTabProps> = ({ state, updateState }) => {
  const [selectedResource, setSelectedResource] = useState<ResourceType>('ore');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('loc_ore_t2');
  const [durationMinutes, setDurationMinutes] = useState<number>(BASE_EXPEDITION_MINUTES);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [now, setNow] = useState<number>(Date.now());
  const [summaryModal, setSummaryModal] = useState<{
    loot: Record<string, number>;
    fame: number;
  } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const locationsForResource = GATHERING_LOCATIONS.filter(
    (loc) => loc.resourceType === selectedResource
  );

  const handleSelectResource = (type: ResourceType) => {
    setSelectedResource(type);
    const first = GATHERING_LOCATIONS.find((l) => l.resourceType === type);
    if (first) setSelectedLocationId(first.id);
    setErrorMsg(null);
  };

  const currentLocation: GatheringLocation =
    GATHERING_LOCATIONS.find((l) => l.id === selectedLocationId) || locationsForResource[0];

  const equippedToolUid = state.equipped.tools[selectedResource];
  const equippedTool = state.inventory.find((i) => i.uid === equippedToolUid);
  const equippedToolTemplate = equippedTool ? ITEMS[equippedTool.templateId] : null;
  const hasRequiredTool =
    equippedToolTemplate && currentLocation
      ? equippedToolTemplate.tier >= currentLocation.requiredToolTier
      : false;

  const provisionCost = currentLocation
    ? calculateExpeditionCost(durationMinutes, currentLocation.tier)
    : 0;

  const handleStart = () => {
    if (!currentLocation) return;
    let err: string | undefined;

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const res = startExpedition(cloned, currentLocation, durationMinutes);
      if (!res.success) {
        err = res.error;
        return prev;
      }
      return cloned;
    });

    if (err) {
      setErrorMsg(err);
    } else {
      setErrorMsg(null);
      SoundManager.playSfx('pickaxe');
    }
  };

  const handleClaimEvent = () => {
    let claimed = false;
    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const msg = claimActiveExpeditionEvent(cloned);
      if (msg) claimed = true;
      return claimed ? cloned : prev;
    });
    if (claimed) {
      SoundManager.playSfx('levelup');
    }
  };

  const handleComplete = () => {
    let finishedLoot: Record<string, number> = {};
    let finishedFame = 0;

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      const finished = completeExpedition(cloned);
      if (finished) {
        finishedLoot = finished.collectedLoot;
        finishedFame = finished.collectedFame;
      }
      return cloned;
    });

    SoundManager.playSfx('coins');
    setSummaryModal({ loot: finishedLoot, fame: finishedFame });
  };

  const formatRemaining = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}ч ${String(m).padStart(2, '0')}м ${String(s).padStart(2, '0')}с`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // АКТИВНАЯ ВЫЛАЗКА
  if (state.expedition) {
    const exp = state.expedition;
    const activeLoc = GATHERING_LOCATIONS.find((l) => l.id === exp.locationId);
    const totalMs = exp.endTime - exp.startTime;
    const elapsedMs = Math.min(totalMs, Math.max(0, now - exp.startTime));
    const progressPct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
    const isFinished = now >= exp.endTime;
    const lootEntries = Object.entries(exp.collectedLoot);

    return (
      <div className="space-y-4 pb-24">
        {/* Баннер активной локации */}
        <div className="relative h-40 rounded-xl overflow-hidden border border-amber-700/50 shadow-lg">
          <GameImage
            imageUrl={activeLoc?.imageUrl}
            alt={activeLoc?.name || 'Экспедиция'}
            fallbackIcon={<Compass className="w-12 h-12 text-amber-500/70 animate-pulse" />}
            className="w-full h-full border-0 rounded-none"
            tier={activeLoc?.tier}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/50 to-transparent" />
          <div className="absolute bottom-3 left-3.5 right-3.5">
            <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
              {isFinished ? 'Поход завершен' : 'Идет добыча ресурсов...'}
            </span>
            <h2 className="text-lg font-bold text-zinc-100">{activeLoc?.name}</h2>
          </div>
        </div>

        {/* Прогресс-бар времени */}
        <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400" />
              {isFinished ? 'Время вышло!' : 'Осталось времени:'}
            </span>
            <span className="font-mono font-bold text-amber-300 text-sm">
              {isFinished ? '00:00' : formatRemaining(exp.endTime - now)}
            </span>
          </div>
          <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-amber-700 via-amber-500 to-yellow-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-zinc-500">
            <span>Прогресс: {progressPct}%</span>
            <span>Накоплено славы: +{exp.collectedFame}</span>
          </div>
        </div>

        {/* Интерактивное событие во время похода */}
        {exp.activeEvent && now < exp.activeEvent.expiresAt && (
          <button
            onClick={handleClaimEvent}
            className="w-full p-3.5 rounded-xl bg-gradient-to-r from-amber-950/90 via-amber-900/60 to-zinc-900 border border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.25)] flex items-center gap-3 text-left animate-pulse"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-extrabold text-amber-300 uppercase tracking-wide">
                {exp.activeEvent.title}
              </p>
              <p className="text-[11px] text-zinc-200 mt-0.5">
                Нажмите сейчас, чтобы забрать: {ITEMS[exp.activeEvent.bonusTemplateId]?.name} x
                {exp.activeEvent.bonusQty}
              </p>
            </div>
          </button>
        )}

        {/* Собранный лут в сумке похода */}
        <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Добыча в походном мешке
          </h3>
          {lootEntries.length === 0 ? (
            <p className="text-xs text-zinc-500 py-2">
              Герой осматривает местность и готовит инструмент...
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {lootEntries.map(([tid, qty]) => {
                const tmpl = ITEMS[tid];
                return (
                  <div
                    key={tid}
                    className="p-2 rounded-lg bg-zinc-950/80 border border-zinc-800/90 flex items-center gap-2"
                  >
                    <GameImage
                      imageUrl={tmpl?.imageUrl}
                      alt={tmpl?.name || tid}
                      fallbackIcon={<Sparkles className="w-4 h-4" />}
                      className="w-9 h-9"
                      tier={tmpl?.tier}
                      enchantment={tmpl?.enchantment}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-zinc-200 truncate">
                        {tmpl?.name || tid}
                      </p>
                      <p className="text-xs font-bold text-amber-400">x{qty}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Живая лента логов */}
        <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Хроника вылазки
          </h3>
          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
            {exp.logs.map((line, i) => (
              <p
                key={i}
                className={`text-xs leading-snug ${
                  i === 0 ? 'text-amber-200 font-medium' : 'text-zinc-500'
                }`}
              >
                › {line}
              </p>
            ))}
          </div>
        </div>

        {/* Кнопка завершения / досрочного возврата */}
        <button
          onClick={handleComplete}
          className={`w-full py-3.5 rounded-xl font-bold text-sm transition shadow-lg ${
            isFinished
              ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
          }`}
        >
          {isFinished ? 'Забрать добычу и вернуться в город' : 'Прервать поход и забрать добытое'}
        </button>
      </div>
    );
  }

  // ЭКРАН ПОДГОТОВКИ ВЫЛАЗКИ
  return (
    <div className="space-y-4 pb-24">
      {/* Итоги прошлого похода */}
      {summaryModal && (
        <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-600/60 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" /> Добыча доставлена на склад!
            </h3>
            <button
              onClick={() => setSummaryModal(null)}
              className="text-xs text-zinc-400 hover:text-zinc-200"
            >
              Закрыть
            </button>
          </div>
          <p className="text-xs text-emerald-200">Получено славы: +{summaryModal.fame}</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(summaryModal.loot).map(([tid, qty]) => (
              <span
                key={tid}
                className="px-2 py-1 rounded bg-zinc-900/90 border border-zinc-700 text-[11px] text-zinc-200"
              >
                {ITEMS[tid]?.name}: <strong className="text-amber-400">+{qty}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Выбор типа ресурса */}
      <div className="grid grid-cols-4 gap-1.5 bg-zinc-900 p-1.5 rounded-xl border border-zinc-800">
        {RESOURCE_TABS.map((tab) => (
          <button
            key={tab.type}
            onClick={() => handleSelectResource(tab.type)}
            className={`py-2 px-1 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 transition ${
              selectedResource === tab.type
                ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Список локаций выбранного ресурса */}
      <div className="space-y-2.5">
        {locationsForResource.map((loc) => {
          const isSelected = loc.id === currentLocation?.id;
          return (
            <button
              key={loc.id}
              onClick={() => {
                setSelectedLocationId(loc.id);
                setErrorMsg(null);
              }}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 ${
                isSelected
                  ? 'bg-zinc-900 border-amber-500/70 shadow-[0_0_15px_rgba(245,158,11,0.12)]'
                  : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <GameImage
                imageUrl={loc.imageUrl}
                alt={loc.name}
                fallbackIcon={<Compass className="w-6 h-6" />}
                className="w-16 h-16"
                tier={loc.tier}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-zinc-100 truncate">{loc.name}</h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 shrink-0">
                    Инстр. Т{loc.requiredToolTier}+
                  </span>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">{loc.description}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {loc.drops.map((d) => {
                    const item = ITEMS[d.templateId];
                    if (!item) return null;
                    const badgeColor =
                      item.enchantment === 3
                        ? 'border-purple-500/60 text-purple-300'
                        : item.enchantment === 2
                        ? 'border-sky-500/60 text-sky-300'
                        : item.enchantment === 1
                        ? 'border-emerald-500/60 text-emerald-300'
                        : 'border-zinc-700 text-zinc-400';
                    return (
                      <span
                        key={d.templateId}
                        className={`text-[10px] px-1.5 py-0.5 rounded bg-zinc-950 border ${badgeColor}`}
                      >
                        Т{item.tier}
                        {item.enchantment > 0 ? `.${item.enchantment}` : ''}
                      </span>
                    );
                  })}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Селектор длительности похода (База 30 мин + шаг 10 мин) */}
      {currentLocation && (
        <div className="p-4 rounded-xl bg-zinc-900/95 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Длительность вылазки
              </h4>
              <p className="text-[11px] text-zinc-500">
                Базовые 30 мин бесплатно • далее +10 мин за провизию
              </p>
            </div>
            <span className="text-base font-extrabold text-amber-400">{durationMinutes} мин</span>
          </div>

          <div className="flex items-center justify-between gap-3 bg-zinc-950 p-2 rounded-lg border border-zinc-800">
            <button
              disabled={durationMinutes <= BASE_EXPEDITION_MINUTES}
              onClick={() =>
                setDurationMinutes((d) => Math.max(BASE_EXPEDITION_MINUTES, d - STEP_EXPEDITION_MINUTES))
              }
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-200"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="text-center">
              <p className="text-xs text-zinc-400">Стоимость провизии:</p>
              <p className="text-sm font-bold text-amber-300">
                {provisionCost === 0 ? 'Бесплатно' : `${provisionCost} серебра`}
              </p>
            </div>
            <button
              disabled={durationMinutes >= MAX_EXPEDITION_MINUTES}
              onClick={() =>
                setDurationMinutes((d) => Math.min(MAX_EXPEDITION_MINUTES, d + STEP_EXPEDITION_MINUTES))
              }
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-200"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {!hasRequiredTool && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-950/60 border border-red-700/50 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              <span>
                Требуется надетый инструмент минимум <strong>Т{currentLocation.requiredToolTier}</strong>!
              </span>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-red-400 font-medium">{errorMsg}</p>
          )}

          <button
            disabled={!hasRequiredTool || state.silver < provisionCost}
            onClick={handleStart}
            className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-extrabold text-sm transition shadow-lg"
          >
            Отправиться в вылазку {provisionCost > 0 ? `(${provisionCost} 🪙)` : ''}
          </button>
        </div>
      )}
    </div>
  );
};
