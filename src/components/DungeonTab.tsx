import React, { useState } from 'react';
import { Skull, Swords, ShieldAlert, Trophy, Sparkles, Coins } from 'lucide-react';
import { PlayerState, DungeonConfig } from '../types/game';
import { DUNGEONS } from '../data/locations';
import { ITEMS } from '../data/items';
import { calculateTotalPlayerIP, runDungeon, DungeonRunResult } from '../engine/dungeonEngine';
import { SoundManager } from '../services/SoundManager';
import { GameImage } from './GameImage';

interface DungeonTabProps {
  state: PlayerState;
  updateState: (updater: (prev: PlayerState) => PlayerState) => void;
}

export const DungeonTab: React.FC<DungeonTabProps> = ({ state, updateState }) => {
  const [selectedDungeon, setSelectedDungeon] = useState<DungeonConfig>(DUNGEONS[0]);
  const [lastResult, setLastResult] = useState<DungeonRunResult | null>(null);
  const [visibleLogsCount, setVisibleLogsCount] = useState<number>(0);

  const playerIP = calculateTotalPlayerIP(state);
  const weapon = state.inventory.find((i) => i.uid === state.equipped.weapon);
  const wpnTemplate = weapon ? ITEMS[weapon.templateId] : null;
  const skills = wpnTemplate?.skills || {
    q: 'Удар кулаком',
    w: 'Уклонение',
    e: 'Рывок отчаяния',
  };

  const handleEnterDungeon = (dungeon: DungeonConfig) => {
    setSelectedDungeon(dungeon);
    let result: DungeonRunResult | null = null;

    updateState((prev) => {
      const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
      result = runDungeon(cloned, dungeon);
      return cloned;
    });

    if (result) {
      const res = result as DungeonRunResult;
      setLastResult(res);
      setVisibleLogsCount(res.logs.length);
      SoundManager.playSfx(res.victory ? 'victory' : 'defeat');
    }
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Панель боевой готовности героя */}
      <div className="p-3.5 rounded-xl bg-zinc-900/95 border border-amber-800/50 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Сила снаряжения</p>
          <p className="text-xl font-extrabold text-amber-400">{playerIP} IP</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-zinc-400">Активные умения (Q / W / E)</p>
          <p className="text-xs font-semibold text-zinc-200 mt-0.5">
            {skills.q} • {skills.w} • {skills.e}
          </p>
        </div>
      </div>

      {/* Выбор подземелья */}
      <div className="space-y-3">
        {DUNGEONS.map((dng) => {
          const isLowIP = playerIP < dng.recommendedIP;
          return (
            <div
              key={dng.id}
              className="rounded-xl bg-zinc-900/90 border border-zinc-800 overflow-hidden shadow-md"
            >
              <div className="relative h-32">
                <GameImage
                  imageUrl={dng.imageUrl}
                  alt={dng.name}
                  fallbackIcon={<Skull className="w-10 h-10 text-red-500/70" />}
                  className="w-full h-full border-0 rounded-none"
                  tier={dng.tier}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/45 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between">
                  <div>
                    <h3 className="text-base font-bold text-zinc-100">{dng.name}</h3>
                    <p className="text-[11px] text-zinc-300">Босс: {dng.bossName}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                      isLowIP
                        ? 'bg-red-950/90 border-red-600/70 text-red-300'
                        : 'bg-emerald-950/90 border-emerald-600/70 text-emerald-300'
                    }`}
                  >
                    Рек. {dng.recommendedIP} IP
                  </span>
                </div>
              </div>

              <div className="p-3.5 space-y-3">
                <p className="text-xs text-zinc-400">{dng.description}</p>

                <div className="flex items-center justify-between text-xs text-zinc-300 bg-zinc-950/80 px-3 py-2 rounded-lg border border-zinc-800/80">
                  <span>
                    Награда: <strong className="text-amber-400">{dng.silverReward[0]}–{dng.silverReward[1]} 🪙</strong>
                  </span>
                  <span>
                    Слава: <strong className="text-purple-300">+{dng.fameReward}</strong>
                  </span>
                </div>

                {isLowIP && (
                  <div className="flex items-center gap-1.5 text-[11px] text-red-400">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Ваш IP ниже рекомендуемого — велик риск погибнуть!</span>
                  </div>
                )}

                <button
                  disabled={Boolean(state.expedition)}
                  onClick={() => handleEnterDungeon(dng)}
                  className="w-full py-2.5 rounded-lg bg-red-900/80 hover:bg-red-800 disabled:bg-zinc-800 disabled:text-zinc-600 border border-red-600/50 text-zinc-100 font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Swords className="w-4 h-4" />
                  {state.expedition ? 'Герой сейчас в вылазке' : 'Войти в подземелье'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Хроника последнего боя и трофеи */}
      {lastResult && (
        <div
          className={`p-4 rounded-xl border space-y-3 ${
            lastResult.victory
              ? 'bg-zinc-900/95 border-amber-500/60'
              : 'bg-zinc-900/95 border-red-700/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-zinc-100">
              {lastResult.victory ? (
                <>
                  <Trophy className="w-4 h-4 text-amber-400" /> Трофеи: {selectedDungeon.name}
                </>
              ) : (
                <>
                  <Skull className="w-4 h-4 text-red-400" /> Исход боя: {selectedDungeon.name}
                </>
              )}
            </h4>
          </div>

          {/* Выпавшие предметы и серебро */}
          {lastResult.victory && (
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-600/50 text-xs font-bold text-amber-300 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> +{lastResult.silverEarned}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-purple-950/60 border border-purple-600/50 text-xs font-bold text-purple-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> +{lastResult.fameEarned} Славы
              </span>
              {lastResult.lootEarned.map((l, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-zinc-200"
                >
                  {ITEMS[l.templateId]?.name} <strong className="text-amber-400">x{l.qty}</strong>
                </span>
              ))}
            </div>
          )}

          {/* Лог пошагового боя */}
          <div className="max-h-52 overflow-y-auto space-y-1.5 bg-zinc-950 p-3 rounded-lg border border-zinc-800">
            {lastResult.logs.slice(0, visibleLogsCount).map((line, i) => (
              <p
                key={i}
                className={`text-xs leading-relaxed ${
                  line.includes('ПОБЕДА')
                    ? 'text-amber-300 font-bold'
                    : line.includes('ПОРАЖЕНИЕ')
                    ? 'text-red-400 font-bold'
                    : line.includes('Вы применяете')
                    ? 'text-emerald-300/90'
                    : 'text-zinc-400'
                }`}
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
