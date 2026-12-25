import React from 'react';
import { Translations } from '../game/i18n';
import { Difficulty, GameConfig, GameMode, GeeseSetup, Side } from '../game/types';
import { PieceEmblem } from './PieceEmblem';

interface SetupPanelProps {
  config: GameConfig;
  capturedCount: number;
  totalGeese: number;
  moveCount: number;
  t: Translations;
  onUpdateConfig: (patch: Partial<GameConfig>, restartRequired: boolean) => void;
}

export const SetupPanel: React.FC<SetupPanelProps> = ({
  config,
  capturedCount,
  totalGeese,
  moveCount,
  t,
  onUpdateConfig,
}) => {
  const remaining = totalGeese - capturedCount;

  const segBtn = (active: boolean) =>
    `flex-1 min-h-10 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60] ${
      active
        ? 'bg-[#C49043] text-[#1B1008] font-semibold shadow-sm'
        : 'text-[#D4BEA3] hover:text-[#FAF0E1] hover:bg-[#3A271B]'
    }`;

  return (
    <div className="space-y-5 text-sm">
      {/* Mode */}
      <div>
        <div className="text-xs font-medium text-[#B89D80] mb-2">{t.gameMode}</div>
        <div className="flex gap-1 p-1 rounded-lg bg-[#1A110C] border border-[#3E2A1C]">
          {(['ai', 'pvp'] as GameMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateConfig({ mode }, false)}
              className={segBtn(config.mode === mode)}
            >
              {mode === 'ai' ? t.vsAi : t.passAndPlay}
            </button>
          ))}
        </div>
      </div>

      {/* Side & AI Difficulty (shown when playing vs AI) */}
      {config.mode === 'ai' && (
        <>
          <div>
            <div className="text-xs font-medium text-[#B89D80] mb-2">{t.playAs}</div>
            <div className="flex gap-1 p-1 rounded-lg bg-[#1A110C] border border-[#3E2A1C]">
              {(['geese', 'fox'] as Side[]).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => onUpdateConfig({ humanSide: side }, true)}
                  className={`${segBtn(config.humanSide === side)} inline-flex items-center justify-center gap-1.5`}
                >
                  <PieceEmblem type={side === 'fox' ? 'fox' : 'goose'} size={17} />
                  <span>{side === 'geese' ? t.geese : t.fox}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#B89D80] mb-2">{t.difficulty}</div>
            <div className="flex gap-1 p-1 rounded-lg bg-[#1A110C] border border-[#3E2A1C]">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onUpdateConfig({ difficulty: diff }, false)}
                  className={segBtn(config.difficulty === diff)}
                >
                  {t.difficulties[diff]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Board Setup: 13 or 17 Geese */}
      <div>
        <div className="text-xs font-medium text-[#B89D80] mb-2">{t.boardSetup}</div>
        <div className="flex gap-1 p-1 rounded-lg bg-[#1A110C] border border-[#3E2A1C]">
          {([13, 17] as GeeseSetup[]).map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => onUpdateConfig({ geeseSetup: count }, true)}
              className={segBtn(config.geeseSetup === count)}
            >
              {count === 13 ? t.geese13 : t.geese17}
            </button>
          ))}
        </div>
      </div>

      {/* First Turn */}
      <div>
        <div className="text-xs font-medium text-[#B89D80] mb-2">{t.firstMove}</div>
        <div className="flex gap-1 p-1 rounded-lg bg-[#1A110C] border border-[#3E2A1C]">
          {(['geese', 'fox'] as Side[]).map((firstTurn) => (
            <button
              key={firstTurn}
              type="button"
              onClick={() => onUpdateConfig({ firstTurn }, true)}
              className={segBtn(config.firstTurn === firstTurn)}
            >
              {firstTurn === 'geese' ? t.geeseFirst : t.foxFirst}
            </button>
          ))}
        </div>
      </div>

      {/* Carved Captured Geese Tray */}
      <div className="pt-4 border-t border-[#3E2A1C]">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-[#B89D80]">{t.capturedTrayTitle}</span>
          <span className="text-xs text-[#D7C3AA] tabular-nums">
            {capturedCount} / {totalGeese}
            <span className="mx-1.5 text-[#795A40]" aria-hidden="true">
              ·
            </span>
            {t.remainingLabel} {remaining}
          </span>
        </div>

        <div className="min-h-[54px] rounded-lg bg-[#1A110C] border border-[#3A271A] p-2.5 flex flex-wrap items-center gap-1.5">
          {capturedCount === 0 ? (
            <span className="text-xs text-[#8D745B] px-1">{t.noCapturesYet}</span>
          ) : (
            Array.from({ length: capturedCount }).map((_, idx) => (
              <PieceEmblem key={idx} type="goose" size={22} className="opacity-90" />
            ))
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#A98E72] tabular-nums">
          <span>
            {t.movesLabel}: <strong className="text-[#E8D7C0] font-medium">{moveCount}</strong>
          </span>
          <span>
            {config.geeseSetup === 13 ? t.geese13 : t.geese17}
          </span>
        </div>
      </div>
    </div>
  );
};
