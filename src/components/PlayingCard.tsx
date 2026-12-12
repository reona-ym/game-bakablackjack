import { useState } from 'react';
import { getCardPointValue, getRankLabel, getSuitSymbol, isRedSuit } from '../game/engine';
import type { Card } from '../game/types';

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'table';
  className?: string;
}

const CHARACTER_BACK_URL = '/assets/aistudio/_____20261102_fc5bcc4c.png';

export function PlayingCard({
  card,
  faceDown = false,
  size = 'md',
  className = '',
}: PlayingCardProps) {
  const [backImgFailed, setBackImgFailed] = useState(false);

  const sizeClasses = {
    xs: 'w-11 h-16 rounded-md',
    sm: 'w-12 h-[70px] rounded-md',
    md: 'w-14 h-20 sm:w-20 sm:h-28 rounded-lg',
    table: 'w-[58px] h-[84px] sm:w-[84px] sm:h-[120px] rounded-lg',
  }[size];

  if (faceDown || !card) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden border border-amber-200/70 bg-[#FAF3E6] p-[3px] shadow-lg select-none ${sizeClasses} ${className}`}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[4px] border border-rose-800/60 bg-gradient-to-br from-[#FDE68A] via-[#FEF3C7] to-[#FECDD3]">
          {!backImgFailed ? (
            <img
              src={CHARACTER_BACK_URL}
              alt="トランプの裏面"
              referrerPolicy="no-referrer"
              onError={() => setBackImgFailed(true)}
              className="h-full w-full object-cover object-top mix-blend-multiply contrast-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#7F1D1D]">
              <span className="font-display text-base font-bold text-amber-200">♠</span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-amber-600/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 left-1 text-[8px] font-bold text-rose-700/80"
          >
            ♦
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1 bottom-0.5 text-[8px] font-bold text-rose-700/80"
          >
            ♦
          </span>
        </div>
      </div>
    );
  }

  const rankLabel = getRankLabel(card.rank);
  const suitSymbol = getSuitSymbol(card.suit);
  const red = isRedSuit(card.suit);
  const pointValue = getCardPointValue(card.rank);
  const isSpecialValue = card.rank === 1 || card.rank >= 11;

  const textColor = red ? 'text-[#C81E1E]' : 'text-[#111827]';
  const cornerRankSize =
    size === 'xs'
      ? 'text-[10px]'
      : size === 'sm'
        ? 'text-[11px]'
        : size === 'table'
          ? 'text-xs sm:text-base'
          : 'text-xs sm:text-base';
  const cornerSuitSize =
    size === 'xs'
      ? 'text-[8px]'
      : size === 'sm'
        ? 'text-[9px]'
        : size === 'table'
          ? 'text-[10px] sm:text-xs'
          : 'text-[10px] sm:text-xs';
  const centerSuitSize =
    size === 'xs'
      ? 'text-sm'
      : size === 'sm'
        ? 'text-base'
        : size === 'table'
          ? 'text-lg sm:text-3xl'
          : 'text-lg sm:text-3xl';

  return (
    <div
      className={`animate-card-deal relative flex shrink-0 items-center justify-center overflow-hidden border border-stone-300 bg-[#FAF8F5] shadow-[0_4px_12px_rgba(0,0,0,0.36)] select-none ${sizeClasses} ${textColor} ${className}`}
      aria-label={`${suitSymbol}${rankLabel} (${pointValue}点)`}
    >
      {/* Top-left rank & suit */}
      <div className="absolute top-1 left-1 flex flex-col items-center leading-none sm:top-1.5 sm:left-1.5">
        <span className={`font-mono font-bold tracking-tight ${cornerRankSize}`}>
          {rankLabel}
        </span>
        <span className={`mt-px ${cornerSuitSize}`} aria-hidden="true">
          {suitSymbol}
        </span>
      </div>

      {/* Center suit & optional point helper */}
      <div className="flex flex-col items-center justify-center">
        <span className={`leading-none ${centerSuitSize}`} aria-hidden="true">
          {suitSymbol}
        </span>
        {isSpecialValue && size !== 'xs' && size !== 'sm' && (
          <span className="mt-0.5 font-mono text-[8px] leading-none font-bold text-stone-500 tabular-nums sm:text-[10px]">
            ={pointValue}
          </span>
        )}
      </div>

      {/* Bottom-right inverted rank & suit */}
      <div className="absolute right-1 bottom-1 flex rotate-180 flex-col items-center leading-none sm:right-1.5 sm:bottom-1.5">
        <span className={`font-mono font-bold tracking-tight ${cornerRankSize}`}>
          {rankLabel}
        </span>
        <span className={`mt-px ${cornerSuitSize}`} aria-hidden="true">
          {suitSymbol}
        </span>
      </div>
    </div>
  );
}
