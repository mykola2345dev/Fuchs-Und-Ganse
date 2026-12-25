import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Translations } from '../game/i18n';
import { PieceEmblem } from './PieceEmblem';

interface RulesModalProps {
  isOpen: boolean;
  t: Translations;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, t, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#241811] border border-[#5B3E28] shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-6 sm:p-7 text-[#F2E6D5]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#432C1D]">
          <div className="flex items-center gap-3">
            <div className="flex items-center -space-x-2 shrink-0">
              <PieceEmblem type="fox" size={32} />
              <PieceEmblem type="goose" size={32} />
            </div>
            <div>
              <h2
                id="rules-modal-title"
                className="font-display text-xl sm:text-2xl font-semibold text-[#F8EBD6] leading-tight"
              >
                {t.howToPlayTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#BFA588] mt-0.5">
                {t.howToPlaySubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-10 min-w-10 flex items-center justify-center rounded-lg text-[#C6AB8E] hover:text-[#FDF6EC] hover:bg-[#352318] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ol className="mt-5 space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#E7D8C3]">
          {t.rulesBullets.map((rule, idx) => (
            <li key={idx} className="flex items-start gap-3.5">
              <span className="font-display font-semibold text-[#DFB668] text-base leading-6 tabular-nums shrink-0 w-5">
                {idx + 1}.
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 pt-4 border-t border-[#432C1D] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 px-5 py-2 rounded-lg bg-[#B8843B] hover:bg-[#C99345] text-[#1A1009] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D07E]"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
