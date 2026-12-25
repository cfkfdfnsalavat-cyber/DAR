import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { Enchantment, ItemQuality } from '../types/game';

interface GameImageProps {
  imageUrl?: string;
  alt: string;
  fallbackIcon: React.ReactNode;
  className?: string;
  imgClassName?: string;
  enchantment?: Enchantment;
  quality?: ItemQuality;
  upgradeLevel?: number;
  tier?: number;
  showBadge?: boolean;
}

const ENCHANT_STYLES: Record<Enchantment, string> = {
  0: 'border-zinc-700/80 shadow-inner',
  1: 'border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.28)]',
  2: 'border-sky-500/80 shadow-[0_0_14px_rgba(14,165,233,0.35)]',
  3: 'border-purple-500/80 shadow-[0_0_16px_rgba(168,85,247,0.42)]',
};

const ENCHANT_DOT: Record<Enchantment, string> = {
  0: '',
  1: 'bg-emerald-400 shadow-[0_0_6px_#34d399]',
  2: 'bg-sky-400 shadow-[0_0_6px_#38bdf8]',
  3: 'bg-purple-400 shadow-[0_0_8px_#c084fc]',
};

export const GameImage: React.FC<GameImageProps> = ({
  imageUrl,
  alt,
  fallbackIcon,
  className = 'w-14 h-14',
  imgClassName = 'w-full h-full object-cover',
  enchantment = 0,
  quality,
  upgradeLevel = 0,
  tier,
  showBadge = true,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  const isMasterpiece = quality === 'masterpiece';
  const borderClass = isMasterpiece
    ? 'border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.5)] ring-1 ring-amber-300/60'
    : ENCHANT_STYLES[enchantment];

  return (
    <div
      className={`relative overflow-hidden rounded-lg border bg-gradient-to-br from-zinc-900 via-stone-900 to-neutral-950 flex items-center justify-center shrink-0 select-none ${borderClass} ${className}`}
    >
      {imageUrl && !hasError ? (
        <img
          src={imageUrl}
          alt={alt}
          onError={() => setHasError(true)}
          className={imgClassName}
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(180,130,70,0.14),_transparent_70%)] text-amber-500/80">
          {fallbackIcon}
        </div>
      )}

      {/* Внутренняя мрачная виньетка */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_12px_rgba(0,0,0,0.75)]" />

      {/* Бейдж тира */}
      {showBadge && tier && (
        <span className="absolute top-0.5 left-1 px-1 rounded bg-black/80 text-[9px] font-bold tracking-wider text-amber-200/90 border border-amber-800/40">
          T{tier}
        </span>
      )}

      {/* Уровень заточки +1/+2 */}
      {showBadge && upgradeLevel > 0 && (
        <span className="absolute top-0.5 right-1 px-1 rounded bg-amber-950/90 text-[9px] font-extrabold text-amber-300 border border-amber-500/50">
          +{upgradeLevel}
        </span>
      )}

      {/* Корона Шедевра */}
      {isMasterpiece && (
        <span
          title="Шедевр"
          className="absolute bottom-0.5 left-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-amber-500/95 text-zinc-950 shadow"
        >
          <Sparkles className="w-2.5 h-2.5" />
        </span>
      )}

      {/* Точка зачарования (.1 / .2 / .3) */}
      {enchantment > 0 && (
        <span
          className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ${ENCHANT_DOT[enchantment]}`}
        />
      )}
    </div>
  );
};
