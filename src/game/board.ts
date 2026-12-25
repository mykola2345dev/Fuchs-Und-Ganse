import { BoardNode, GeeseSetup, JumpOption, Piece } from './types';

export const GRID_SIZE = 7;

export function isCrossCell(row: number, col: number): boolean {
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return false;
  return (row >= 2 && row <= 4) || (col >= 2 && col <= 4);
}

// Build the canonical 33-point cross board in row-major order
export const BOARD_NODES: BoardNode[] = [];
const COORD_TO_ID = new Map<string, number>();

for (let row = 0; row < GRID_SIZE; row++) {
  for (let col = 0; col < GRID_SIZE; col++) {
    if (isCrossCell(row, col)) {
      const id = BOARD_NODES.length;
      BOARD_NODES.push({ id, row, col });
      COORD_TO_ID.set(`${row},${col}`, id);
    }
  }
}

export const NODE_COUNT = BOARD_NODES.length; // 33
export const CENTER_NODE_ID = COORD_TO_ID.get('3,3')!;

export function getNodeId(row: number, col: number): number | null {
  const id = COORD_TO_ID.get(`${row},${col}`);
  return id === undefined ? null : id;
}

export function isDiagonalNode(row: number, col: number): boolean {
  return (row + col) % 2 === 0;
}

// Precompute connected neighbors (orthogonal + classic Alquerque cross diagonals)
export const ADJACENCY: number[][] = Array.from({ length: NODE_COUNT }, () => []);
export const GEESE_ADJACENCY: number[][] = Array.from({ length: NODE_COUNT }, () => []);
export const EDGES: [number, number][] = [];

const EDGE_SET = new Set<string>();

function addEdge(a: number, b: number) {
  const key = a < b ? `${a}-${b}` : `${b}-${a}`;
  if (EDGE_SET.has(key)) return;
  EDGE_SET.add(key);
  EDGES.push(a < b ? [a, b] : [b, a]);
  ADJACENCY[a].push(b);
  ADJACENCY[b].push(a);
}

for (const node of BOARD_NODES) {
  const { id, row, col } = node;
  // Orthogonal connections
  const orthoDirs: [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of orthoDirs) {
    const neighborId = getNodeId(row + dr, col + dc);
    if (neighborId !== null) {
      addEdge(id, neighborId);
    }
  }

  // Diagonal connections exist strictly between even-parity nodes (forms X in center & all 4 arms)
  if (isDiagonalNode(row, col)) {
    const diagDirs: [number, number][] = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of diagDirs) {
      const nr = row + dr;
      const nc = col + dc;
      const neighborId = getNodeId(nr, nc);
      if (neighborId !== null && isDiagonalNode(nr, nc)) {
        addEdge(id, neighborId);
      }
    }
  }
}

// Geese may move forward (downward: dr > 0) or sideways (dr === 0), never backward (dr < 0)
for (const node of BOARD_NODES) {
  GEESE_ADJACENCY[node.id] = ADJACENCY[node.id].filter((nId) => {
    const target = BOARD_NODES[nId];
    return target.row >= node.row;
  });
}

export function hasEdge(a: number, b: number): boolean {
  const key = a < b ? `${a}-${b}` : `${b}-${a}`;
  return EDGE_SET.has(key);
}

// Precompute straight 2-step capture jump lines along connected board edges
export const JUMP_LINES: JumpOption[][] = Array.from({ length: NODE_COUNT }, () => []);

const ALL_DIRS: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

for (const node of BOARD_NODES) {
  const { id, row, col } = node;
  for (const [dr, dc] of ALL_DIRS) {
    const mid = getNodeId(row + dr, col + dc);
    const to = getNodeId(row + dr * 2, col + dc * 2);
    if (mid !== null && to !== null && hasEdge(id, mid) && hasEdge(mid, to)) {
      JUMP_LINES[id].push({ mid, to });
    }
  }
}

// Back row nodes (row === 0) that represent a Fox breakthrough victory
export const BACK_ROW_NODE_IDS = new Set<number>(
  BOARD_NODES.filter((n) => n.row === 0).map((n) => n.id)
);

// Initial piece configurations
export function createInitialPieces(setup: GeeseSetup): Piece[] {
  const pieces: Piece[] = [
    {
      id: 'fox',
      type: 'fox',
      nodeId: CENTER_NODE_ID,
      captured: false,
    },
  ];

  // Classic 13-Geese: top arm (rows 0, 1) + top row of cross bar (row 2)
  // 17-Geese adds the 4 flanking outer wing nodes of row 3: (3,0), (3,1), (3,5), (3,6)
  const gooseNodes = BOARD_NODES.filter((n) => {
    if (n.row <= 2) return true;
    if (setup === 17 && n.row === 3 && (n.col <= 1 || n.col >= 5)) return true;
    return false;
  });

  gooseNodes.forEach((node, index) => {
    pieces.push({
      id: `goose-${index}`,
      type: 'goose',
      nodeId: node.id,
      captured: false,
    });
  });

  return pieces;
}
