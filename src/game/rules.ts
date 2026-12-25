import {
  ADJACENCY,
  BACK_ROW_NODE_IDS,
  createInitialPieces,
  GEESE_ADJACENCY,
  JUMP_LINES,
  NODE_COUNT,
} from './board';
import {
  GameConfig,
  GameSnapshot,
  GameState,
  Piece,
  Side,
  SingleStepMove,
  WinResult,
} from './types';

export const CELL_EMPTY = 0;
export const CELL_GOOSE = 1;
export const CELL_FOX = 2;

export const MIN_GEESE_TO_TRAP = 4;

export function piecesToBoardArray(pieces: Piece[]): Uint8Array {
  const board = new Uint8Array(NODE_COUNT);
  for (const p of pieces) {
    if (!p.captured) {
      board[p.nodeId] = p.type === 'fox' ? CELL_FOX : CELL_GOOSE;
    }
  }
  return board;
}

export function getFoxPiece(pieces: Piece[]): Piece {
  const fox = pieces.find((p) => p.type === 'fox');
  if (!fox) throw new Error('Fox piece missing from board');
  return fox;
}

export function getPieceAtNode(pieces: Piece[], nodeId: number): Piece | undefined {
  return pieces.find((p) => !p.captured && p.nodeId === nodeId);
}

export function getRemainingGeeseCount(pieces: Piece[]): number {
  let count = 0;
  for (const p of pieces) {
    if (p.type === 'goose' && !p.captured) count++;
  }
  return count;
}

export function getFoxJumpMoves(pieces: Piece[]): SingleStepMove[] {
  const fox = getFoxPiece(pieces);
  const board = piecesToBoardArray(pieces);
  const moves: SingleStepMove[] = [];

  for (const { mid, to } of JUMP_LINES[fox.nodeId]) {
    if (board[mid] === CELL_GOOSE && board[to] === CELL_EMPTY) {
      const capturedPiece = getPieceAtNode(pieces, mid);
      moves.push({
        pieceId: fox.id,
        from: fox.nodeId,
        to,
        capturedNodeId: mid,
        capturedPieceId: capturedPiece?.id,
        isJump: true,
      });
    }
  }
  return moves;
}

export function getFoxStepMoves(pieces: Piece[]): SingleStepMove[] {
  const fox = getFoxPiece(pieces);
  const board = piecesToBoardArray(pieces);
  const moves: SingleStepMove[] = [];

  for (const to of ADJACENCY[fox.nodeId]) {
    if (board[to] === CELL_EMPTY) {
      moves.push({
        pieceId: fox.id,
        from: fox.nodeId,
        to,
        isJump: false,
      });
    }
  }
  return moves;
}

export function getLegalMovesForPiece(
  pieces: Piece[],
  pieceId: string,
  turn: Side,
  foxChainJumping: boolean
): SingleStepMove[] {
  const piece = pieces.find((p) => p.id === pieceId && !p.captured);
  if (!piece) return [];

  if (turn === 'fox') {
    if (piece.type !== 'fox') return [];
    const jumps = getFoxJumpMoves(pieces);
    if (foxChainJumping) {
      return jumps;
    }
    return [...jumps, ...getFoxStepMoves(pieces)];
  }

  // Geese turn
  if (piece.type !== 'goose' || foxChainJumping) return [];
  const board = piecesToBoardArray(pieces);
  const moves: SingleStepMove[] = [];
  for (const to of GEESE_ADJACENCY[piece.nodeId]) {
    if (board[to] === CELL_EMPTY) {
      moves.push({
        pieceId: piece.id,
        from: piece.nodeId,
        to,
        isJump: false,
      });
    }
  }
  return moves;
}

export function getAllGeeseMoves(pieces: Piece[]): SingleStepMove[] {
  const board = piecesToBoardArray(pieces);
  const moves: SingleStepMove[] = [];
  for (const p of pieces) {
    if (p.type !== 'goose' || p.captured) continue;
    for (const to of GEESE_ADJACENCY[p.nodeId]) {
      if (board[to] === CELL_EMPTY) {
        moves.push({
          pieceId: p.id,
          from: p.nodeId,
          to,
          isJump: false,
        });
      }
    }
  }
  return moves;
}

export function hasAnyFoxMoves(pieces: Piece[]): boolean {
  const fox = getFoxPiece(pieces);
  const board = piecesToBoardArray(pieces);
  for (const to of ADJACENCY[fox.nodeId]) {
    if (board[to] === CELL_EMPTY) return true;
  }
  for (const { mid, to } of JUMP_LINES[fox.nodeId]) {
    if (board[mid] === CELL_GOOSE && board[to] === CELL_EMPTY) return true;
  }
  return false;
}

export function evaluateWinCondition(pieces: Piece[], nextTurn: Side): WinResult | null {
  const fox = getFoxPiece(pieces);
  const remainingGeese = getRemainingGeeseCount(pieces);

  // Fox wins if fewer than 4 geese remain (physically impossible to trap)
  if (remainingGeese < MIN_GEESE_TO_TRAP) {
    return { winner: 'fox', reason: 'too_few_geese' };
  }

  // Fox wins if it breaks through to the back row (row 0)
  if (BACK_ROW_NODE_IDS.has(fox.nodeId)) {
    return { winner: 'fox', reason: 'fox_breakthrough' };
  }

  // Geese win if the Fox has zero legal moves or captures remaining
  if (!hasAnyFoxMoves(pieces)) {
    return { winner: 'geese', reason: 'fox_trapped' };
  }

  // Edge case: if it's Geese's turn and no Goose has any legal move left, Fox wins
  if (nextTurn === 'geese' && getAllGeeseMoves(pieces).length === 0) {
    return { winner: 'fox', reason: 'geese_immobilized' };
  }

  return null;
}

export function clonePieces(pieces: Piece[]): Piece[] {
  return pieces.map((p) => ({ ...p }));
}

export function createSnapshot(state: GameSnapshot): GameSnapshot {
  return {
    pieces: clonePieces(state.pieces),
    turn: state.turn,
    foxChainJumping: state.foxChainJumping,
    moveCount: state.moveCount,
    capturedCount: state.capturedCount,
    lastMove: state.lastMove ? { ...state.lastMove } : null,
    winResult: state.winResult ? { ...state.winResult } : null,
  };
}

export function createInitialGameState(config: GameConfig): GameState {
  const pieces = createInitialPieces(config.geeseSetup);
  return {
    pieces,
    turn: config.firstTurn,
    foxChainJumping: false,
    moveCount: 0,
    capturedCount: 0,
    lastMove: null,
    winResult: null,
    history: [],
    selectedPieceId: config.firstTurn === 'fox' ? 'fox' : null,
  };
}

export function applyMove(state: GameState, move: SingleStepMove): GameState {
  if (state.winResult) return state;

  const snapshot = createSnapshot(state);
  const nextPieces = clonePieces(state.pieces);
  const movingPiece = nextPieces.find((p) => p.id === move.pieceId && !p.captured);
  if (!movingPiece) return state;

  movingPiece.nodeId = move.to;

  let nextCapturedCount = state.capturedCount;
  if (move.isJump && move.capturedNodeId !== undefined) {
    const victim = nextPieces.find(
      (p) => !p.captured && p.type === 'goose' && p.nodeId === move.capturedNodeId
    );
    if (victim) {
      victim.captured = true;
      nextCapturedCount += 1;
    }
  }

  const movingSide: Side = movingPiece.type === 'fox' ? 'fox' : 'geese';
  const nextLastMove = {
    from: move.from,
    to: move.to,
    side: movingSide,
    isJump: move.isJump,
    capturedNodeId: move.capturedNodeId,
  };

  // Check if Fox immediately won via capture or breakthrough before asking about chain jumps
  const remainingGeese = getRemainingGeeseCount(nextPieces);
  const fox = getFoxPiece(nextPieces);
  if (remainingGeese < MIN_GEESE_TO_TRAP) {
    return {
      pieces: nextPieces,
      turn: state.turn,
      foxChainJumping: false,
      moveCount: state.moveCount + 1,
      capturedCount: nextCapturedCount,
      lastMove: nextLastMove,
      winResult: { winner: 'fox', reason: 'too_few_geese' },
      history: [...state.history, snapshot],
      selectedPieceId: null,
    };
  }
  if (BACK_ROW_NODE_IDS.has(fox.nodeId)) {
    return {
      pieces: nextPieces,
      turn: state.turn,
      foxChainJumping: false,
      moveCount: state.moveCount + 1,
      capturedCount: nextCapturedCount,
      lastMove: nextLastMove,
      winResult: { winner: 'fox', reason: 'fox_breakthrough' },
      history: [...state.history, snapshot],
      selectedPieceId: null,
    };
  }

  // If Fox just captured and another capture jump is immediately available, allow optional chain-jump
  if (movingSide === 'fox' && move.isJump) {
    const furtherJumps = getFoxJumpMoves(nextPieces);
    if (furtherJumps.length > 0) {
      return {
        pieces: nextPieces,
        turn: 'fox',
        foxChainJumping: true,
        moveCount: state.moveCount + (state.foxChainJumping ? 0 : 1),
        capturedCount: nextCapturedCount,
        lastMove: nextLastMove,
        winResult: null,
        history: [...state.history, snapshot],
        selectedPieceId: 'fox',
      };
    }
  }

  // Otherwise switch turns and check end-of-turn win conditions
  const nextTurn: Side = movingSide === 'fox' ? 'geese' : 'fox';
  const winResult = evaluateWinCondition(nextPieces, nextTurn);

  return {
    pieces: nextPieces,
    turn: nextTurn,
    foxChainJumping: false,
    moveCount: state.moveCount + (state.foxChainJumping ? 0 : 1),
    capturedCount: nextCapturedCount,
    lastMove: nextLastMove,
    winResult,
    history: [...state.history, snapshot],
    selectedPieceId: !winResult && nextTurn === 'fox' ? 'fox' : null,
  };
}

export function endFoxChainTurn(state: GameState): GameState {
  if (!state.foxChainJumping || state.winResult) return state;

  const snapshot = createSnapshot(state);
  const nextTurn: Side = 'geese';
  const winResult = evaluateWinCondition(state.pieces, nextTurn);

  return {
    pieces: clonePieces(state.pieces),
    turn: nextTurn,
    foxChainJumping: false,
    moveCount: state.moveCount,
    capturedCount: state.capturedCount,
    lastMove: state.lastMove ? { ...state.lastMove } : null,
    winResult,
    history: [...state.history, snapshot],
    selectedPieceId: null,
  };
}
