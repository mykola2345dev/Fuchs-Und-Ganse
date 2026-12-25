import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameBoard } from './components/GameBoard';
import { PieceEmblem } from './components/PieceEmblem';
import { RulesModal } from './components/RulesModal';
import { SetupPanel } from './components/SetupPanel';
import { VictoryModal } from './components/VictoryModal';
import { computeAIMoveSequence } from './game/ai';
import { TRANSLATIONS } from './game/i18n';
import {
  applyMove,
  createInitialGameState,
  endFoxChainTurn,
  getAllGeeseMoves,
  getFoxJumpMoves,
  getFoxStepMoves,
  getLegalMovesForPiece,
  getPieceAtNode,
  getRemainingGeeseCount,
} from './game/rules';
import { soundEngine } from './game/sound';
import { GameConfig, GameState, Language, SingleStepMove } from './game/types';

const STORAGE_KEY = 'fuchs_und_gaense_prefs_v1';

interface StoredPrefs {
  language: Language;
  muted: boolean;
  config: GameConfig;
}

const DEFAULT_CONFIG: GameConfig = {
  mode: 'ai',
  humanSide: 'geese',
  difficulty: 'medium',
  geeseSetup: 13,
  firstTurn: 'geese',
};

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { language: 'en', muted: false, config: DEFAULT_CONFIG };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      language: parsed.language === 'de' ? 'de' : 'en',
      muted: Boolean(parsed.muted),
      config: {
        mode: parsed.config?.mode === 'pvp' ? 'pvp' : 'ai',
        humanSide: parsed.config?.humanSide === 'fox' ? 'fox' : 'geese',
        difficulty:
          parsed.config?.difficulty === 'easy' ||
          parsed.config?.difficulty === 'hard'
            ? parsed.config.difficulty
            : 'medium',
        geeseSetup: parsed.config?.geeseSetup === 17 ? 17 : 13,
        firstTurn: parsed.config?.firstTurn === 'fox' ? 'fox' : 'geese',
      },
    };
  } catch {
    return { language: 'en', muted: false, config: DEFAULT_CONFIG };
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [language, setLanguage] = useState<Language>(initialPrefs.language);
  const [muted, setMuted] = useState<boolean>(initialPrefs.muted);
  const [config, setConfig] = useState<GameConfig>(initialPrefs.config);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState(initialPrefs.config)
  );

  const [rulesOpen, setRulesOpen] = useState(false);
  const [mobileSetupOpen, setMobileSetupOpen] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [matchEpoch, setMatchEpoch] = useState(0);

  const timersRef = useRef<number[]>([]);
  const latestStateRef = useRef(gameState);
  latestStateRef.current = gameState;
  const latestConfigRef = useRef(config);
  latestConfigRef.current = config;

  const t = TRANSLATIONS[language];

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // Sync mute state & localStorage preferences
  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    try {
      const payload: StoredPrefs = { language, muted, config };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [language, muted, config]);

  // Clear timers on unmount
  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  const isAiTurn =
    config.mode === 'ai' &&
    !gameState.winResult &&
    gameState.turn !== config.humanSide;

  const isHumanInteractive = !gameState.winResult && !isAiTurn && !aiThinking;

  // Determine which pieces have at least one legal move right now
  const movablePieceIds = useMemo(() => {
    const set = new Set<string>();
    if (gameState.winResult) return set;

    if (gameState.turn === 'fox') {
      const jumps = getFoxJumpMoves(gameState.pieces);
      const steps = gameState.foxChainJumping ? [] : getFoxStepMoves(gameState.pieces);
      if (jumps.length > 0 || steps.length > 0) {
        set.add('fox');
      }
      return set;
    }

    const geeseMoves = getAllGeeseMoves(gameState.pieces);
    for (const m of geeseMoves) {
      set.add(m.pieceId);
    }
    return set;
  }, [gameState.pieces, gameState.turn, gameState.foxChainJumping, gameState.winResult]);

  // Legal moves for currently selected piece
  const legalMovesForSelected = useMemo(() => {
    if (!isHumanInteractive || !gameState.selectedPieceId) return [];
    return getLegalMovesForPiece(
      gameState.pieces,
      gameState.selectedPieceId,
      gameState.turn,
      gameState.foxChainJumping
    );
  }, [
    isHumanInteractive,
    gameState.pieces,
    gameState.selectedPieceId,
    gameState.turn,
    gameState.foxChainJumping,
  ]);

  const executeSingleMove = useCallback((move: SingleStepMove) => {
    setGameState((prev) => {
      const next = applyMove(prev, move);
      if (next.winResult) {
        if (move.isJump) soundEngine.playCapture();
        else soundEngine.playMove();
        const winTimer = window.setTimeout(() => {
          soundEngine.playVictory(next.winResult!.winner);
        }, 180);
        timersRef.current.push(winTimer);
      } else if (move.isJump) {
        soundEngine.playCapture();
      } else {
        soundEngine.playMove();
      }
      return next;
    });
  }, []);

  // Schedule AI turns (including smooth hop-by-hop multi-jump animation without self-cancellation)
  useEffect(() => {
    if (!isAiTurn) {
      setAiThinking(false);
      return;
    }

    clearScheduledTimers();
    setAiThinking(true);

    const thinkTimer = window.setTimeout(() => {
      const snap = latestStateRef.current;
      const cfg = latestConfigRef.current;
      if (snap.winResult || cfg.mode !== 'ai' || snap.turn === cfg.humanSide) {
        setAiThinking(false);
        return;
      }

      const sequence = computeAIMoveSequence(
        snap.pieces,
        snap.turn,
        cfg.difficulty,
        snap.foxChainJumping
      );

      if (sequence.length === 0) {
        if (snap.foxChainJumping) {
          setGameState((curr) =>
            curr.foxChainJumping && !curr.winResult ? endFoxChainTurn(curr) : curr
          );
        }
        setAiThinking(false);
        return;
      }

      // Play each hop sequentially so human players can clearly follow multi-jumps
      sequence.forEach((step, idx) => {
        const hopDelay = idx * 370;
        const hopTimer = window.setTimeout(() => {
          executeSingleMove(step);

          // After the final planned hop, if Fox still has optional chain-jumps available
          // (meaning AI deliberately chose to stop early), end Fox's turn cleanly.
          if (idx === sequence.length - 1) {
            const finishTimer = window.setTimeout(() => {
              setGameState((curr) =>
                curr.foxChainJumping && !curr.winResult ? endFoxChainTurn(curr) : curr
              );
              setAiThinking(false);
            }, 190);
            timersRef.current.push(finishTimer);
          }
        }, hopDelay);
        timersRef.current.push(hopTimer);
      });
    }, 420);

    timersRef.current.push(thinkTimer);
    return () => clearScheduledTimers();
  }, [isAiTurn, gameState.turn, matchEpoch, config.mode, clearScheduledTimers, executeSingleMove]);

  const handleNodeClick = useCallback(
    (nodeId: number) => {
      if (!isHumanInteractive) return;

      // 1. If clicked node is a legal destination for the selected piece, execute move!
      const matchingMove = legalMovesForSelected.find((m) => m.to === nodeId);
      if (matchingMove) {
        executeSingleMove(matchingMove);
        return;
      }

      // During a Fox chain-jump, Fox remains locked as selected piece
      if (gameState.foxChainJumping) return;

      // 2. Otherwise check if the clicked node holds a movable piece for the active side
      const occupant = getPieceAtNode(gameState.pieces, nodeId);
      if (occupant && movablePieceIds.has(occupant.id)) {
        if (gameState.selectedPieceId === occupant.id && gameState.turn === 'geese') {
          setGameState((prev) => ({ ...prev, selectedPieceId: null }));
        } else {
          soundEngine.playSelect();
          setGameState((prev) => ({ ...prev, selectedPieceId: occupant.id }));
        }
        return;
      }

      // 3. Clicking empty non-target socket deselects a Goose (Fox stays auto-selected on Fox's turn)
      if (gameState.turn === 'geese' && gameState.selectedPieceId) {
        setGameState((prev) => ({ ...prev, selectedPieceId: null }));
      }
    },
    [
      isHumanInteractive,
      legalMovesForSelected,
      executeSingleMove,
      gameState.foxChainJumping,
      gameState.pieces,
      gameState.selectedPieceId,
      gameState.turn,
      movablePieceIds,
    ]
  );

  const handleEndChainTurn = useCallback(() => {
    if (!isHumanInteractive || !gameState.foxChainJumping) return;
    soundEngine.playSelect();
    setGameState((prev) => endFoxChainTurn(prev));
  }, [isHumanInteractive, gameState.foxChainJumping]);

  const handleRestart = useCallback(
    (nextConfig: GameConfig = config) => {
      clearScheduledTimers();
      setAiThinking(false);
      setMatchEpoch((n) => n + 1);
      soundEngine.playSelect();
      setGameState(createInitialGameState(nextConfig));
    },
    [clearScheduledTimers, config]
  );

  const handleUpdateConfig = useCallback(
    (patch: Partial<GameConfig>, restartRequired: boolean) => {
      const updated: GameConfig = { ...config, ...patch };
      setConfig(updated);
      if (restartRequired) {
        handleRestart(updated);
      }
    },
    [config, handleRestart]
  );

  const handleUndo = useCallback(() => {
    if (gameState.history.length === 0) return;
    clearScheduledTimers();
    setAiThinking(false);
    setMatchEpoch((n) => n + 1);
    soundEngine.playSelect();

    setGameState((prev) => {
      if (prev.history.length === 0) return prev;

      // In 2P Pass & Play, or mid-chain-jump, step back exactly 1 snapshot
      if (config.mode === 'pvp' || prev.foxChainJumping) {
        const target = prev.history[prev.history.length - 1];
        return {
          ...target,
          history: prev.history.slice(0, -1),
          selectedPieceId: target.turn === 'fox' ? 'fox' : null,
        };
      }

      // In 1P vs AI, unwind back to the most recent snapshot where it was the human's turn
      let targetIdx = prev.history.length - 1;
      while (targetIdx > 0 && prev.history[targetIdx].turn !== config.humanSide) {
        targetIdx--;
      }

      const target = prev.history[targetIdx];
      return {
        ...target,
        history: prev.history.slice(0, targetIdx),
        selectedPieceId: target.turn === 'fox' ? 'fox' : null,
      };
    });
  }, [clearScheduledTimers, config.humanSide, config.mode, gameState.history.length]);

  // Keyboard shortcuts: Escape closes modals/deselects, Enter ends chain jump, Ctrl+Z undoes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rulesOpen || mobileSetupOpen) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape' && gameState.turn === 'geese' && gameState.selectedPieceId) {
        setGameState((prev) => ({ ...prev, selectedPieceId: null }));
      } else if (
        (e.key === 'Enter' || e.key === ' ') &&
        gameState.foxChainJumping &&
        isHumanInteractive
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON') {
          e.preventDefault();
          handleEndChainTurn();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    rulesOpen,
    mobileSetupOpen,
    handleUndo,
    handleEndChainTurn,
    gameState.turn,
    gameState.selectedPieceId,
    gameState.foxChainJumping,
    isHumanInteractive,
  ]);

  const remainingGeese = useMemo(
    () => getRemainingGeeseCount(gameState.pieces),
    [gameState.pieces]
  );
  const canUndo = gameState.history.length > 0;

  return (
    <div className="min-h-[100dvh] wood-table-bg flex flex-col text-[#F2E6D5]">
      {/* Minimalist Top HUD Bar */}
      <header className="sticky top-0 z-30 border-b border-[#3D291B] bg-[#1C130E]/92 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Brand Title */}
          <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F7E8D0] whitespace-nowrap shrink-0">
            {t.title}
          </h1>

          {/* Center Live Turn & Captured Metadata (Desktop) */}
          <div className="hidden md:flex items-center gap-3 text-sm text-[#DFCCB4] min-w-0">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <PieceEmblem
                type={gameState.turn === 'fox' ? 'fox' : 'goose'}
                size={22}
              />
              <span className="font-medium text-[#FAF0E1]">
                {gameState.turn === 'fox' ? t.foxTurn : t.geeseTurn}
              </span>
              {aiThinking && (
                <span className="text-xs text-[#D5A75C]">{t.aiThinking}</span>
              )}
            </div>
            <span className="text-[#6E5139]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#CEB89D] tabular-nums whitespace-nowrap">
              {t.capturedLabel}{' '}
              <strong className="text-[#F8EBD6] font-semibold">
                {gameState.capturedCount} / {config.geeseSetup}
              </strong>
            </span>
          </div>

          {/* Right Functional Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title={t.undo}
              aria-label={t.undo}
              className="min-h-10 min-w-10 px-2 sm:px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[#E5D3BC] hover:bg-[#2F1F15] hover:text-[#FFF5E7] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t.undo}</span>
            </button>

            <button
              type="button"
              onClick={() => handleRestart()}
              title={t.restart}
              aria-label={t.restart}
              className="min-h-10 min-w-10 px-2 sm:px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[#E5D3BC] hover:bg-[#2F1F15] hover:text-[#FFF5E7] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">{t.restart}</span>
            </button>

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              title={t.rules}
              aria-label={t.rules}
              className="min-h-10 min-w-10 px-2 sm:px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[#E5D3BC] hover:bg-[#2F1F15] hover:text-[#FFF5E7] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">{t.rules}</span>
            </button>

            {/* Mobile Setup Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileSetupOpen(true)}
              title={t.setup}
              aria-label={t.setup}
              className="lg:hidden min-h-10 min-w-10 px-2 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#E5D3BC] hover:bg-[#2F1F15] hover:text-[#FFF5E7] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              title={muted ? t.unmute : t.mute}
              aria-label={muted ? t.unmute : t.mute}
              className="min-h-10 min-w-10 rounded-lg inline-flex items-center justify-center text-[#D7C0A4] hover:bg-[#2F1F15] hover:text-[#FFF5E7] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* EN / DE Language Toggle */}
            <button
              type="button"
              onClick={() => setLanguage((lang) => (lang === 'en' ? 'de' : 'en'))}
              aria-label="Toggle language English / Deutsch"
              className="min-h-10 px-2.5 rounded-lg border border-[#493221] bg-[#251810] hover:bg-[#332217] text-xs font-semibold tracking-wide text-[#EBD9C1] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE60]"
            >
              {language === 'en' ? 'DE' : 'EN'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 lg:gap-8">
        {/* Left/Center Primary Focal Anchor: Board + Contextual Turn Strip */}
        <section className="w-full flex-1 flex flex-col items-center">
          {/* Compact Mobile Turn & Captured Status Strip */}
          <div className="md:hidden w-full max-w-[660px] mb-2.5 px-1 flex items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <PieceEmblem
                type={gameState.turn === 'fox' ? 'fox' : 'goose'}
                size={22}
              />
              <span className="font-medium text-[#FAF0E1] truncate">
                {gameState.turn === 'fox' ? t.foxTurn : t.geeseTurn}
              </span>
              {aiThinking && (
                <span className="text-xs text-[#D5A75C] shrink-0">{t.aiThinking}</span>
              )}
            </div>
            <span className="text-xs sm:text-sm text-[#CEB89D] tabular-nums shrink-0">
              {t.capturedLabel}{' '}
              <strong className="text-[#F8EBD6] font-semibold">
                {gameState.capturedCount}/{config.geeseSetup}
              </strong>
            </span>
          </div>

          {/* Optional Chain-Jump Contextual Action Bar */}
          {gameState.foxChainJumping && isHumanInteractive && (
            <div className="w-full max-w-[660px] mb-3 px-4 py-2.5 rounded-xl bg-[#321B14] border border-[#8A4730] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#F7DFC7]">{t.chainJumpPrompt}</p>
              <button
                type="button"
                onClick={handleEndChainTurn}
                className="min-h-10 px-4 py-1.5 rounded-lg bg-[#C99444] hover:bg-[#DAA350] text-[#1A1009] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D07E]"
              >
                <Check className="w-4 h-4" />
                <span>{t.endTurn}</span>
              </button>
            </div>
          )}

          {/* Carved Wooden 33-Point Board */}
          <GameBoard
            pieces={gameState.pieces}
            turn={gameState.turn}
            isInteractive={isHumanInteractive}
            selectedPieceId={gameState.selectedPieceId}
            legalMovesForSelected={legalMovesForSelected}
            movablePieceIds={movablePieceIds}
            foxChainJumping={gameState.foxChainJumping}
            lastMove={gameState.lastMove}
            backRowLabel={t.backRowHint}
            onNodeClick={handleNodeClick}
          />

          {/* Quiet Tactile Guidance Footnote below board */}
          <p className="mt-2.5 text-center text-xs text-[#A58A6E] max-w-md">
            {gameState.foxChainJumping
              ? t.chainJumpPrompt
              : gameState.turn === 'fox'
                ? t.selectFoxTargetHint
                : t.selectGooseHint}
          </p>
        </section>

        {/* Right Desktop Craft Walnut Sidebar */}
        <aside className="hidden lg:block w-[312px] shrink-0 rounded-2xl bg-[#241811]/95 border border-[#442E1E] p-5 shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
          <div className="pb-4 mb-4 border-b border-[#3E2A1C] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F7E8D0] leading-tight">
                {t.setup}
              </h2>
              <p className="text-xs text-[#A98E72] mt-0.5">{t.subtitle}</p>
            </div>
            <div className="flex items-center -space-x-1.5 shrink-0">
              <PieceEmblem type="fox" size={26} />
              <PieceEmblem type="goose" size={26} />
            </div>
          </div>

          <SetupPanel
            config={config}
            capturedCount={gameState.capturedCount}
            totalGeese={config.geeseSetup}
            moveCount={gameState.moveCount}
            t={t}
            onUpdateConfig={handleUpdateConfig}
          />
        </aside>
      </main>

      {/* Mobile Setup Slide-Over Modal */}
      {mobileSetupOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.setup}
          onClick={() => setMobileSetupOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#241811] border-t sm:border border-[#5B3E28] p-5 pb-7 max-h-[88dvh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[#3E2A1C]">
              <h2 className="font-display text-lg font-semibold text-[#F7E8D0]">
                {t.setup}
              </h2>
              <button
                type="button"
                onClick={() => setMobileSetupOpen(false)}
                aria-label={t.close}
                className="min-h-10 min-w-10 flex items-center justify-center rounded-lg text-[#C6AB8E] hover:text-[#FDF6EC] hover:bg-[#352318] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SetupPanel
              config={config}
              capturedCount={gameState.capturedCount}
              totalGeese={config.geeseSetup}
              moveCount={gameState.moveCount}
              t={t}
              onUpdateConfig={handleUpdateConfig}
            />

            <button
              type="button"
              onClick={() => setMobileSetupOpen(false)}
              className="mt-5 w-full min-h-11 rounded-lg bg-[#C49043] hover:bg-[#D5A04F] text-[#1A1009] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      <RulesModal isOpen={rulesOpen} t={t} onClose={() => setRulesOpen(false)} />

      {/* Victory Modal */}
      <VictoryModal
        winResult={gameState.winResult}
        capturedCount={gameState.capturedCount}
        remainingGeese={remainingGeese}
        moveCount={gameState.moveCount}
        canUndo={canUndo}
        t={t}
        onPlayAgain={() => handleRestart()}
        onUndo={handleUndo}
      />
    </div>
  );
}
