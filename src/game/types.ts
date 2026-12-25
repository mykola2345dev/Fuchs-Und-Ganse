export type Side = 'geese' | 'fox';

export type GameMode = 'ai' | 'pvp';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GeeseSetup = 13 | 17;

export type Language = 'en' | 'de';

export interface BoardNode {
  id: number;
  row: number;
  col: number;
}

export interface JumpOption {
  mid: number;
  to: number;
}

export interface Piece {
  id: string;
  type: 'fox' | 'goose';
  nodeId: number;
  captured: boolean;
}

export interface SingleStepMove {
  pieceId: string;
  from: number;
  to: number;
  capturedNodeId?: number;
  capturedPieceId?: string;
  isJump: boolean;
}

export interface GameConfig {
  mode: GameMode;
  humanSide: Side;
  difficulty: Difficulty;
  geeseSetup: GeeseSetup;
  firstTurn: Side;
}

export type WinReason =
  | 'fox_trapped'
  | 'too_few_geese'
  | 'fox_breakthrough'
  | 'geese_immobilized';

export interface WinResult {
  winner: Side;
  reason: WinReason;
}

export interface LastMoveHighlight {
  from: number;
  to: number;
  side: Side;
  isJump: boolean;
  capturedNodeId?: number;
}

export interface GameSnapshot {
  pieces: Piece[];
  turn: Side;
  foxChainJumping: boolean;
  moveCount: number;
  capturedCount: number;
  lastMove: LastMoveHighlight | null;
  winResult: WinResult | null;
}

export interface GameState extends GameSnapshot {
  history: GameSnapshot[];
  selectedPieceId: string | null;
}
