import React from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { Translations } from '../game/i18n';
import { WinResult } from '../game/types';
import { PieceEmblem } from './PieceEmblem';

interface VictoryModalProps {
  winResult: WinResult | null;
  capturedCount: number;
  remainingGeese: number;
  moveCount: number;
  canUndo: boolean;
  t: Translations;
  onPlayAgain: () => void;
  onUndo: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  winResult,
  capturedCount,
  remainingGeese,
  moveCount,
  canUndo,
  t,
  onPlayAgain,
  onUndo,
}) => {
  if (!winResult) return null;

  const isFox = winResult.winner === 'fox';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#241811] border border-[#6C4B30] shadow-[0_28px_70px_rgba(0,0,0,0.82)] p-6 sm:p-7 text-center text-[#F2E6D5]">
        <div className="mx-auto w-16 h-16 flex items-center justify-center">
          <PieceEmblem type={isFox ? 'fox' : 'goose'} size={62} />
        </div>

        <h2
          id="victory-title"
          className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-[#F9ECD8]"
        >
          {isFox ? t.victoryFox : t.victoryGeese}
        </h2>

        <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#D7C3AA]">
          {t.winReasons[winResult.reason]}
        </p>

        <div className="mt-5 py-3.5 border-y border-[#432C1D] flex items-center justify-center gap-4 text-xs sm:text-sm text-[#CBB397] tabular-nums">
          <span>
            {t.movesLabel}: <strong className="text-[#F5E7D2] font-semibold">{moveCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.capturedLabel}:{' '}
            <strong className="text-[#F5E7D2] font-semibold">{capturedCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.remainingLabel}:{' '}
            <strong className="text-[#F5E7D2] font-semibold">{remainingGeese}</strong>
          </span>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="w-full sm:w-auto min-h-11 px-4 py-2.5 rounded-lg border border-[#5B3E28] bg-[#2D1E15] hover:bg-[#3A271B] text-[#E8D7C0] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              <Undo2 className="w-4 h-4" />
              <span>{t.undoLastMove}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full sm:w-auto min-h-11 px-6 py-2.5 rounded-lg bg-[#C49043] hover:bg-[#D5A04F] text-[#1A1009] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D07E]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.playAgain}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
