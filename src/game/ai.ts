import {
  ADJACENCY,
  BACK_ROW_NODE_IDS,
  BOARD_NODES,
  GEESE_ADJACENCY,
  JUMP_LINES,
  NODE_COUNT,
} from './board';
import {
  CELL_EMPTY,
  CELL_FOX,
  CELL_GOOSE,
  getFoxPiece,
  getPieceAtNode,
  MIN_GEESE_TO_TRAP,
  piecesToBoardArray,
} from './rules';
import { Difficulty, Piece, Side, SingleStepMove } from './types';

interface FastTurnAction {
  from: number;
  to: number;
  // Empty for normal 1-step move; 1+ entries for Fox capture jump sequence
  hops: { mid: number; to: number }[];
}

const INF = 1_000_000;
const WIN_SCORE = 100_000;

function generateFoxJumpChains(
  board: Uint8Array,
  currentPos: number,
  originPos: number,
  hopsSoFar: { mid: number; to: number }[],
  results: FastTurnAction[]
) {
  for (const { mid, to } of JUMP_LINES[currentPos]) {
    if (board[mid] === CELL_GOOSE && board[to] === CELL_EMPTY) {
      board[currentPos] = CELL_EMPTY;
      board[mid] = CELL_EMPTY;
      board[to] = CELL_FOX;

      const nextHops = [...hopsSoFar, { mid, to }];
      // Optional stopping point after this jump
      results.push({
        from: originPos,
        to,
        hops: nextHops,
      });

      // Continue exploring deeper chain-jumps unless Fox already broke through to row 0
      if (!BACK_ROW_NODE_IDS.has(to)) {
        generateFoxJumpChains(board, to, originPos, nextHops, results);
      }

      // Restore board
      board[to] = CELL_EMPTY;
      board[mid] = CELL_GOOSE;
      board[currentPos] = CELL_FOX;
    }
  }
}

function generateFoxActions(board: Uint8Array, foxNode: number): FastTurnAction[] {
  const actions: FastTurnAction[] = [];

  // 1. Capture jumps (ordered first for strong alpha-beta cutoffs)
  generateFoxJumpChains(board, foxNode, foxNode, [], actions);
  // Sort longer jump chains first
  actions.sort((a, b) => b.hops.length - a.hops.length);

  // 2. Single-step non-capture moves
  for (const to of ADJACENCY[foxNode]) {
    if (board[to] === CELL_EMPTY) {
      actions.push({ from: foxNode, to, hops: [] });
    }
  }

  return actions;
}

function generateGeeseActions(board: Uint8Array, foxNode: number): FastTurnAction[] {
  const actions: FastTurnAction[] = [];
  const fox = BOARD_NODES[foxNode];

  for (let i = 0; i < NODE_COUNT; i++) {
    if (board[i] !== CELL_GOOSE) continue;
    for (const to of GEESE_ADJACENCY[i]) {
      if (board[to] === CELL_EMPTY) {
        actions.push({ from: i, to, hops: [] });
      }
    }
  }

  // Move ordering for alpha-beta: prioritize moves closer to the Fox and advancing smoothly
  actions.sort((a, b) => {
    const na = BOARD_NODES[a.to];
    const nb = BOARD_NODES[b.to];
    const distA = Math.abs(na.row - fox.row) + Math.abs(na.col - fox.col);
    const distB = Math.abs(nb.row - fox.row) + Math.abs(nb.col - fox.col);
    return distA - distB;
  });

  return actions;
}

function applyFastAction(
  board: Uint8Array,
  action: FastTurnAction,
  side: Side
): { nextFoxNode: number; captured: number } {
  if (side === 'geese') {
    board[action.from] = CELL_EMPTY;
    board[action.to] = CELL_GOOSE;
    return { nextFoxNode: -1, captured: 0 };
  }

  board[action.from] = CELL_EMPTY;
  for (const hop of action.hops) {
    board[hop.mid] = CELL_EMPTY;
  }
  board[action.to] = CELL_FOX;
  return { nextFoxNode: action.to, captured: action.hops.length };
}

function undoFastAction(board: Uint8Array, action: FastTurnAction, side: Side) {
  if (side === 'geese') {
    board[action.to] = CELL_EMPTY;
    board[action.from] = CELL_GOOSE;
    return;
  }

  board[action.to] = CELL_EMPTY;
  for (let i = action.hops.length - 1; i >= 0; i--) {
    board[action.hops[i].mid] = CELL_GOOSE;
  }
  board[action.from] = CELL_FOX;
}

// Heuristic evaluation from Fox's perspective (positive = better for Fox, negative = better for Geese)
function evaluatePosition(
  board: Uint8Array,
  foxNode: number,
  geeseCount: number,
  turn: Side,
  ply: number
): number {
  if (geeseCount < MIN_GEESE_TO_TRAP) {
    return WIN_SCORE - ply * 100;
  }
  if (BACK_ROW_NODE_IDS.has(foxNode)) {
    return WIN_SCORE - ply * 100;
  }

  // Count Fox immediate step moves & jump threats
  let foxStepMoves = 0;
  let foxJumpThreats = 0;
  let foxSecondaryOpen = 0;

  for (const n of ADJACENCY[foxNode]) {
    if (board[n] === CELL_EMPTY) {
      foxStepMoves++;
      for (const n2 of ADJACENCY[n]) {
        if (board[n2] === CELL_EMPTY) foxSecondaryOpen++;
      }
    }
  }

  for (const { mid, to } of JUMP_LINES[foxNode]) {
    if (board[mid] === CELL_GOOSE && board[to] === CELL_EMPTY) {
      foxJumpThreats++;
    }
  }

  const totalFoxMoves = foxStepMoves + foxJumpThreats;
  if (totalFoxMoves === 0) {
    return -WIN_SCORE + ply * 100;
  }

  let score = 0;

  // 1. Material: each remaining goose strongly favors Geese
  score -= geeseCount * 240;

  // 2. Fox mobility & anti-trap awareness
  if (totalFoxMoves === 1) {
    score -= 420;
  } else if (totalFoxMoves === 2) {
    score -= 160;
  }
  score += foxStepMoves * 30;
  score += foxJumpThreats * (turn === 'fox' ? 115 : 55);
  score += foxSecondaryOpen * 5;

  // 3. Fox breakthrough advancement toward row 0
  const foxPos = BOARD_NODES[foxNode];
  score += (6 - foxPos.row) * 24;
  if (foxPos.row === 1) {
    // Check if Fox can directly step into row 0 on next turn
    for (const n of ADJACENCY[foxNode]) {
      if (BACK_ROW_NODE_IDS.has(n) && board[n] === CELL_EMPTY) {
        score += turn === 'fox' ? 650 : 210;
      }
    }
  }

  // 4. Geese cohesion, wall integrity, and non-overshoot discipline
  let cohesionPairs = 0;
  let isolatedGeese = 0;
  let geesePassedFox = 0;
  let geeseAboveFox = 0;
  let geeseHasMove = false;

  for (let i = 0; i < NODE_COUNT; i++) {
    if (board[i] !== CELL_GOOSE) continue;
    const gPos = BOARD_NODES[i];

    let friendlyNeighbors = 0;
    for (const nb of ADJACENCY[i]) {
      if (board[nb] === CELL_GOOSE) {
        friendlyNeighbors++;
        if (nb > i) cohesionPairs++;
      }
    }

    if (friendlyNeighbors === 0) {
      isolatedGeese++;
    }

    // Because geese cannot move backward, dropping below the Fox weakens containment
    if (gPos.row > foxPos.row + 1) {
      geesePassedFox++;
    } else if (gPos.row <= foxPos.row) {
      geeseAboveFox++;
    }

    // Distance containment: geese near Fox help squeeze it
    const manhattan = Math.abs(gPos.row - foxPos.row) + Math.abs(gPos.col - foxPos.col);
    if (manhattan <= 2) {
      score -= 16;
    }

    if (!geeseHasMove) {
      for (const to of GEESE_ADJACENCY[i]) {
        if (board[to] === CELL_EMPTY) {
          geeseHasMove = true;
          break;
        }
      }
    }
  }

  if (turn === 'geese' && !geeseHasMove) {
    return WIN_SCORE - ply * 100;
  }

  score -= cohesionPairs * 15;
  score += isolatedGeese * 44;
  score += geesePassedFox * 52;
  score -= geeseAboveFox * 10;

  return score;
}

interface SearchBudget {
  nodesVisited: number;
  maxNodes: number;
}

function alphaBeta(
  board: Uint8Array,
  foxNode: number,
  geeseCount: number,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  turn: Side,
  budget: SearchBudget
): number {
  budget.nodesVisited++;

  // Terminal checks
  if (geeseCount < MIN_GEESE_TO_TRAP || BACK_ROW_NODE_IDS.has(foxNode)) {
    return WIN_SCORE - ply * 100;
  }

  if (depth === 0 || budget.nodesVisited >= budget.maxNodes) {
    return evaluatePosition(board, foxNode, geeseCount, turn, ply);
  }

  if (turn === 'fox') {
    const actions = generateFoxActions(board, foxNode);
    if (actions.length === 0) {
      return -WIN_SCORE + ply * 100;
    }

    let best = -INF;
    for (const action of actions) {
      const { nextFoxNode, captured } = applyFastAction(board, action, 'fox');
      const val = alphaBeta(
        board,
        nextFoxNode,
        geeseCount - captured,
        depth - 1,
        ply + 1,
        alpha,
        beta,
        'geese',
        budget
      );
      undoFastAction(board, action, 'fox');

      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    const actions = generateGeeseActions(board, foxNode);
    if (actions.length === 0) {
      return WIN_SCORE - ply * 100;
    }

    let best = INF;
    for (const action of actions) {
      applyFastAction(board, action, 'geese');
      const val = alphaBeta(
        board,
        foxNode,
        geeseCount,
        depth - 1,
        ply + 1,
        alpha,
        beta,
        'fox',
        budget
      );
      undoFastAction(board, action, 'geese');

      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

function convertActionToStepMoves(
  action: FastTurnAction,
  pieces: Piece[],
  side: Side
): SingleStepMove[] {
  if (side === 'geese') {
    const piece = getPieceAtNode(pieces, action.from);
    if (!piece) return [];
    return [
      {
        pieceId: piece.id,
        from: action.from,
        to: action.to,
        isJump: false,
      },
    ];
  }

  const fox = getFoxPiece(pieces);
  if (action.hops.length === 0) {
    return [
      {
        pieceId: fox.id,
        from: action.from,
        to: action.to,
        isJump: false,
      },
    ];
  }

  const steps: SingleStepMove[] = [];
  let cursor = action.from;
  for (const hop of action.hops) {
    const victim = getPieceAtNode(pieces, hop.mid);
    steps.push({
      pieceId: fox.id,
      from: cursor,
      to: hop.to,
      capturedNodeId: hop.mid,
      capturedPieceId: victim?.id,
      isJump: true,
    });
    cursor = hop.to;
  }
  return steps;
}

/**
 * Computes the AI's complete turn as an ordered array of SingleStepMove objects
 * (1 move for Geese or Fox step, or 1..N sequential capture hops for Fox multi-jump).
 */
export function computeAIMoveSequence(
  pieces: Piece[],
  turn: Side,
  difficulty: Difficulty,
  foxChainJumping: boolean = false
): SingleStepMove[] {
  const board = piecesToBoardArray(pieces);
  const fox = getFoxPiece(pieces);
  const foxNode = fox.nodeId;
  let geeseCount = 0;
  for (let i = 0; i < NODE_COUNT; i++) {
    if (board[i] === CELL_GOOSE) geeseCount++;
  }

  let actions: FastTurnAction[];
  if (turn === 'fox') {
    if (foxChainJumping) {
      actions = [];
      generateFoxJumpChains(board, foxNode, foxNode, [], actions);
      actions.sort((a, b) => b.hops.length - a.hops.length);
    } else {
      actions = generateFoxActions(board, foxNode);
    }
  } else {
    actions = generateGeeseActions(board, foxNode);
  }

  if (actions.length === 0) return [];

  // EASY: pure random valid move
  if (difficulty === 'easy') {
    const randomAction = actions[Math.floor(Math.random() * actions.length)];
    return convertActionToStepMoves(randomAction, pieces, turn);
  }

  // MEDIUM: 2-ply tactical heuristic search with subtle variety
  if (difficulty === 'medium') {
    const budget: SearchBudget = { nodesVisited: 0, maxNodes: 8000 };
    const scored = actions.map((action) => {
      const res = applyFastAction(board, action, turn);
      const nextFox = turn === 'fox' ? res.nextFoxNode : foxNode;
      const nextGeese = geeseCount - res.captured;
      const score = alphaBeta(
        board,
        nextFox,
        nextGeese,
        1,
        1,
        -INF,
        INF,
        turn === 'fox' ? 'geese' : 'fox',
        budget
      );
      undoFastAction(board, action, turn);
      // Small deterministic-feel randomness (+/- 14) so Medium feels organic
      const jitter = (Math.random() - 0.5) * 28;
      return { action, score: score + jitter };
    });

    scored.sort((a, b) => (turn === 'fox' ? b.score - a.score : a.score - b.score));
    return convertActionToStepMoves(scored[0].action, pieces, turn);
  }

  // HARD: Minimax with Alpha-Beta pruning, depth 4-5
  const searchDepth = actions.length > 22 ? 4 : 5;
  const budget: SearchBudget = { nodesVisited: 0, maxNodes: 75000 };

  let bestScore = turn === 'fox' ? -INF : INF;
  let bestActions: FastTurnAction[] = [];
  let alpha = -INF;
  let beta = INF;

  for (const action of actions) {
    const res = applyFastAction(board, action, turn);
    const nextFox = turn === 'fox' ? res.nextFoxNode : foxNode;
    const nextGeese = geeseCount - res.captured;
    const score = alphaBeta(
      board,
      nextFox,
      nextGeese,
      searchDepth - 1,
      1,
      alpha,
      beta,
      turn === 'fox' ? 'geese' : 'fox',
      budget
    );
    undoFastAction(board, action, turn);

    if (turn === 'fox') {
      if (score > bestScore) {
        bestScore = score;
        bestActions = [action];
      } else if (score === bestScore) {
        bestActions.push(action);
      }
      if (score > alpha) alpha = score;
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestActions = [action];
      } else if (score === bestScore) {
        bestActions.push(action);
      }
      if (score < beta) beta = score;
    }
  }

  const chosen =
    bestActions[Math.floor(Math.random() * bestActions.length)] || actions[0];
  return convertActionToStepMoves(chosen, pieces, turn);
}
