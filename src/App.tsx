import React, { useState, useEffect, useRef, useCallback } from 'react';
import WebApp from '@twa-dev/sdk';
import {
  Castle,
  Compass,
  Skull,
  User,
  Coins,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayerState } from './types/game';
import { StorageService } from './services/StorageService';
import { SoundManager } from './services/SoundManager';
import { GATHERING_LOCATIONS } from './data/locations';
import { processExpeditionProgress } from './engine/gatheringEngine';
import { CityTab } from './components/CityTab';
import { ExpeditionTab } from './components/ExpeditionTab';
import { DungeonTab } from './components/DungeonTab';
import { HeroDestinyTab } from './components/HeroDestinyTab';

type MainTab = 'city' | 'expedition' | 'dungeon' | 'hero';

export function App() {
  const [playerState, setPlayerState] = useState<PlayerState>(() => StorageService.load());
  const [activeTab, setActiveTab] = useState<MainTab>('city');
  const [muted, setMuted] = useState<boolean>(() => SoundManager.isMuted());
  const lastTickRef = useRef<number>(playerState.lastSaved || Date.now());

  // Инициализация Telegram Mini App SDK
  useEffect(() => {
    try {
      WebApp.ready();
      WebApp.expand();
      WebApp.setHeaderColor('#09090b');
      WebApp.setBackgroundColor('#09090b');
    } catch {
      // Запуск в обычном браузере вне Telegram
    }
  }, []);

  const updateState = useCallback((updater: (prev: PlayerState) => PlayerState) => {
    setPlayerState((prev) => {
      const next = updater(prev);
      StorageService.save(next);
      return next;
    });
  }, []);

  // Фоновый тикер экспедиции (учитывает также оффлайн-время после закрытия TMA)
  useEffect(() => {
    if (!playerState.expedition) {
      lastTickRef.current = Date.now();
      return;
    }

    const tick = () => {
      setPlayerState((prev) => {
        if (!prev.expedition) return prev;
        const loc = GATHERING_LOCATIONS.find((l) => l.id === prev.expedition?.locationId);
        if (!loc) return prev;

        const cloned: PlayerState = JSON.parse(JSON.stringify(prev));
        const res = processExpeditionProgress(cloned, loc, lastTickRef.current);

        if (res.ticksProcessed > 0) {
          lastTickRef.current = res.newLastTick;
          StorageService.save(cloned);
          return cloned;
        }
        return prev;
      });
    };

    // Мгновенный пересчет оффлайн-прогресса при открытии
    tick();
    const interval = setInterval(tick, 2000);
    return () => clearInterval(interval);
  }, [playerState.expedition?.locationId, playerState.expedition?.startTime]);

  const handleToggleMute = () => {
    const nextMuted = SoundManager.toggleMute();
    setMuted(nextMuted);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-amber-500/30">
      {/* Верхняя шапка статуса */}
      <header className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur-md border-b border-amber-900/30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
          <span className="text-sm font-extrabold tracking-wide text-amber-100 uppercase">
            Ashen Vale
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Баланс серебра */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-amber-700/40">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-extrabold text-amber-200">
              {playerState.silver.toLocaleString('ru-RU')}
            </span>
          </div>

          {/* Переключатель звука */}
          <button
            onClick={handleToggleMute}
            aria-label="Переключить звук"
            className="p-2 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-amber-300 transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Основная рабочая область */}
      <main className="max-w-lg mx-auto px-3.5 pt-4">
        {activeTab === 'city' && <CityTab state={playerState} updateState={updateState} />}
        {activeTab === 'expedition' && (
          <ExpeditionTab state={playerState} updateState={updateState} />
        )}
        {activeTab === 'dungeon' && <DungeonTab state={playerState} updateState={updateState} />}
        {activeTab === 'hero' && (
          <HeroDestinyTab state={playerState} updateState={updateState} />
        )}
      </main>

      {/* Нижняя панель навигации (4 главных экрана) */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800/90 px-2 py-1.5">
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-1">
          <button
            onClick={() => setActiveTab('city')}
            className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'city'
                ? 'text-amber-400 bg-amber-500/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Castle className="w-5 h-5" />
            <span className="text-[11px] font-bold">Город</span>
          </button>

          <button
            onClick={() => setActiveTab('expedition')}
            className={`relative py-2 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'expedition'
                ? 'text-amber-400 bg-amber-500/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[11px] font-bold">Вылазка</span>
            {playerState.expedition && (
              <span className="absolute top-1.5 right-5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('dungeon')}
            className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'dungeon'
                ? 'text-amber-400 bg-amber-500/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Skull className="w-5 h-5" />
            <span className="text-[11px] font-bold">Данжи</span>
          </button>

          <button
            onClick={() => setActiveTab('hero')}
            className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
              activeTab === 'hero'
                ? 'text-amber-400 bg-amber-500/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] font-bold">Герой</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
