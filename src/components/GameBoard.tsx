import React, { useMemo } from 'react';
import { BACK_ROW_NODE_IDS, BOARD_NODES, EDGES } from '../game/board';
import {
  LastMoveHighlight,
  Piece,
  Side,
  SingleStepMove,
} from '../game/types';

interface GameBoardProps {
  pieces: Piece[];
  turn: Side;
  isInteractive: boolean;
  selectedPieceId: string | null;
  legalMovesForSelected: SingleStepMove[];
  movablePieceIds: Set<string>;
  foxChainJumping: boolean;
  lastMove: LastMoveHighlight | null;
  backRowLabel: string;
  onNodeClick: (nodeId: number) => void;
}

const VIEW_SIZE = 700;
const BOARD_OFFSET = 92;
const GRID_STEP = 86;

function getCoords(row: number, col: number): { x: number; y: number } {
  return {
    x: BOARD_OFFSET + col * GRID_STEP,
    y: BOARD_OFFSET + row * GRID_STEP,
  };
}

// Precompute SVG coordinates for all 33 nodes
const NODE_COORDS = BOARD_NODES.map((node) => ({
  id: node.id,
  row: node.row,
  col: node.col,
  ...getCoords(node.row, node.col),
}));

// Build authentic cross-shaped oak board slab path surrounding the 33 nodes
function buildCrossSlabPath(pad: number): string {
  const c0 = BOARD_OFFSET - pad;
  const c2 = BOARD_OFFSET + 2 * GRID_STEP - pad;
  const c4 = BOARD_OFFSET + 4 * GRID_STEP + pad;
  const c6 = BOARD_OFFSET + 6 * GRID_STEP + pad;

  const r0 = BOARD_OFFSET - pad;
  const r2 = BOARD_OFFSET + 2 * GRID_STEP - pad;
  const r4 = BOARD_OFFSET + 4 * GRID_STEP + pad;
  const r6 = BOARD_OFFSET + 6 * GRID_STEP + pad;

  // Rounded-corner cross polygon via chamfered corners (authentic joinery look)
  const ch = 12;
  return [
    `M ${c2 + ch} ${r0}`,
    `L ${c4 - ch} ${r0}`,
    `L ${c4} ${r0 + ch}`,
    `L ${c4} ${r2}`,
    `L ${c6 - ch} ${r2}`,
    `L ${c6} ${r2 + ch}`,
    `L ${c6} ${r4 - ch}`,
    `L ${c6 - ch} ${r4}`,
    `L ${c4} ${r4}`,
    `L ${c4} ${r6 - ch}`,
    `L ${c4 - ch} ${r6}`,
    `L ${c2 + ch} ${r6}`,
    `L ${c2} ${r6 - ch}`,
    `L ${c2} ${r4}`,
    `L ${c0 + ch} ${r4}`,
    `L ${c0} ${r4 - ch}`,
    `L ${c0} ${r2 + ch}`,
    `L ${c0 + ch} ${r2}`,
    `L ${c2} ${r2}`,
    `L ${c2} ${r0 + ch}`,
    'Z',
  ].join(' ');
}

const OUTER_CROSS_PATH = buildCrossSlabPath(46);
const INNER_BRASS_CROSS_PATH = buildCrossSlabPath(37);

export const GameBoard: React.FC<GameBoardProps> = ({
  pieces,
  turn,
  isInteractive,
  selectedPieceId,
  legalMovesForSelected,
  movablePieceIds,
  foxChainJumping,
  lastMove,
  backRowLabel,
  onNodeClick,
}) => {
  const targetMoveByNode = useMemo(() => {
    const map = new Map<number, SingleStepMove>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, m);
    }
    return map;
  }, [legalMovesForSelected]);

  const threatenedGooseNodes = useMemo(() => {
    const set = new Set<number>();
    for (const m of legalMovesForSelected) {
      if (m.isJump && m.capturedNodeId !== undefined) {
        set.add(m.capturedNodeId);
      }
    }
    return set;
  }, [legalMovesForSelected]);

  const pieceByNode = useMemo(() => {
    const map = new Map<number, Piece>();
    for (const p of pieces) {
      if (!p.captured) map.set(p.nodeId, p);
    }
    return map;
  }, [pieces]);

  // Sort pieces so captured render underneath, active geese next, and the Fox / selected piece on top
  const sortedPieces = useMemo(() => {
    return [...pieces].sort((a, b) => {
      if (a.captured !== b.captured) return a.captured ? -1 : 1;
      if (a.id === selectedPieceId) return 1;
      if (b.id === selectedPieceId) return -1;
      if (a.type !== b.type) return a.type === 'fox' ? 1 : -1;
      return a.id.localeCompare(b.id);
    });
  }, [pieces, selectedPieceId]);

  return (
    <div className="relative w-full max-w-[660px] aspect-square mx-auto select-none">
      <svg
        viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
        className="w-full h-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.68)]"
        role="group"
        aria-label="Fuchs und Gänse 33-point wooden game board"
      >
        <defs>
          {/* Outer Dark Walnut Frame */}
          <linearGradient id="walnutFrame" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#462B19" />
            <stop offset="45%" stopColor="#2E1B10" />
            <stop offset="100%" stopColor="#1D1008" />
          </linearGradient>

          {/* Warm Carved Medieval Oak Field */}
          <linearGradient id="oakField" x1="12%" y1="5%" x2="88%" y2="95%">
            <stop offset="0%" stopColor="#9A683B" />
            <stop offset="38%" stopColor="#82532C" />
            <stop offset="75%" stopColor="#6D4321" />
            <stop offset="100%" stopColor="#583418" />
          </linearGradient>

          {/* Subtle Organic Wood Grain Pattern (zero external assets) */}
          <pattern
            id="oakGrainPattern"
            width="140"
            height="140"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 14 Q35 9 70 15 T140 13 M0 34 Q42 39 84 31 T140 35 M0 56 Q30 50 75 58 T140 54 M0 78 Q48 84 96 76 T140 80 M0 102 Q36 96 72 104 T140 100 M0 124 Q50 129 90 121 T140 126"
              fill="none"
              stroke="#3B200E"
              strokeOpacity="0.16"
              strokeWidth="1.6"
            />
            <path
              d="M0 24 Q40 28 80 22 T140 25 M0 67 Q35 63 85 70 T140 66 M0 112 Q45 107 95 115 T140 111"
              fill="none"
              stroke="#D8A770"
              strokeOpacity="0.08"
              strokeWidth="1.2"
            />
          </pattern>

          {/* Burnished Brass Inlay */}
          <linearGradient id="brassInlay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6C67D" />
            <stop offset="50%" stopColor="#BA8F45" />
            <stop offset="100%" stopColor="#8D6529" />
          </linearGradient>

          {/* Recessed Socket Concave Wood */}
          <radialGradient id="socketRecess" cx="56%" cy="58%" r="65%">
            <stop offset="0%" stopColor="#6E4422" />
            <stop offset="58%" stopColor="#4A2B14" />
            <stop offset="100%" stopColor="#261307" />
          </radialGradient>

          {/* Carved Crimson-Ebony Fox Token */}
          <radialGradient id="foxTokenGrad" cx="33%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#A62925" />
            <stop offset="48%" stopColor="#6D1514" />
            <stop offset="82%" stopColor="#3C0A09" />
            <stop offset="100%" stopColor="#220505" />
          </radialGradient>

          {/* Turned Ivory-Maple Goose Token */}
          <radialGradient id="gooseTokenGrad" cx="33%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FDF6E8" />
            <stop offset="50%" stopColor="#EAD6B4" />
            <stop offset="84%" stopColor="#C8AA7D" />
            <stop offset="100%" stopColor="#9C7A4D" />
          </radialGradient>

          {/* Brass Corner Rivet */}
          <radialGradient id="brassRivet" cx="32%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#F5DBA0" />
            <stop offset="55%" stopColor="#B88B42" />
            <stop offset="100%" stopColor="#5C3F15" />
          </radialGradient>

          {/* Drop shadow for tactile carved wooden pieces */}
          <filter id="pieceShadow" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#140903" floodOpacity="0.65" />
          </filter>

          <filter id="selectedPieceShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0E0602" floodOpacity="0.8" />
          </filter>

          {/* Inner shadow / bevel for the oak cross slab */}
          <filter id="crossSlabShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#120803" floodOpacity="0.65" />
          </filter>
        </defs>

        {/* 1. Outer Handcrafted Walnut Backing Plinth */}
        <rect
          x="14"
          y="14"
          width="672"
          height="672"
          rx="28"
          fill="url(#walnutFrame)"
          stroke="#5E3C23"
          strokeWidth="2.5"
        />
        {/* Recessed decorative walnut miter groove */}
        <rect
          x="26"
          y="26"
          width="648"
          height="648"
          rx="20"
          fill="none"
          stroke="#150B05"
          strokeWidth="2"
        />
        <rect
          x="28"
          y="28"
          width="644"
          height="644"
          rx="18"
          fill="none"
          stroke="url(#brassInlay)"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Subtle ornamental corner woodcarving medallions & antique brass rivets */}
        {[
          [52, 52],
          [648, 52],
          [52, 648],
          [648, 648],
        ].map(([cx, cy], i) => (
          <g key={`rivet-${i}`}>
            <circle cx={cx} cy={cy} r="10" fill="#1C0F08" opacity="0.65" />
            <circle
              cx={cx}
              cy={cy}
              r="7.5"
              fill="url(#brassRivet)"
              stroke="#4D3310"
              strokeWidth="1"
            />
            <circle cx={cx - 2} cy={cy - 2} r="1.8" fill="#FFF3D4" opacity="0.7" />
          </g>
        ))}

        {/* Subtle corner filigree diamonds inside empty quadrants of the walnut plinth */}
        {[
          [116, 116],
          [584, 116],
          [116, 584],
          [584, 584],
        ].map(([cx, cy], idx) => (
          <g key={`orn-${idx}`} opacity="0.22">
            <path
              d={`M ${cx} ${cy - 26} L ${cx + 26} ${cy} L ${cx} ${cy + 26} L ${cx - 26} ${cy} Z`}
              fill="none"
              stroke="url(#brassInlay)"
              strokeWidth="1.2"
            />
            <circle cx={cx} cy={cy} r="4" fill="#C9A25B" />
          </g>
        ))}

        {/* 2. Raised Carved Oak 33-Point Cross Slab */}
        <g filter="url(#crossSlabShadow)">
          <path
            d={OUTER_CROSS_PATH}
            fill="url(#oakField)"
            stroke="#361E0E"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d={OUTER_CROSS_PATH} fill="url(#oakGrainPattern)" />
          {/* Top chamfer specular highlight */}
          <path
            d={OUTER_CROSS_PATH}
            fill="none"
            stroke="#D9A871"
            strokeOpacity="0.24"
            strokeWidth="1.4"
          />
        </g>

        {/* Fine antique brass border inlay following the cross perimeter */}
        <path
          d={INNER_BRASS_CROSS_PATH}
          fill="none"
          stroke="#2C170A"
          strokeWidth="3"
          strokeLinejoin="round"
          opacity="0.55"
        />
        <path
          d={INNER_BRASS_CROSS_PATH}
          fill="none"
          stroke="url(#brassInlay)"
          strokeWidth="1.35"
          strokeLinejoin="round"
          opacity="0.78"
        />

        {/* Subtle Top Breakthrough Row Indicator (Row 0 brass crown line) */}
        <g aria-hidden="true">
          <title>{backRowLabel}</title>
          <path
            d={`M ${BOARD_OFFSET + 2 * GRID_STEP - 22} ${BOARD_OFFSET - 28} L ${BOARD_OFFSET + 4 * GRID_STEP + 22} ${BOARD_OFFSET - 28}`}
            stroke="url(#brassInlay)"
            strokeWidth="1.2"
            strokeDasharray="3 5"
            opacity="0.6"
          />
          <path
            d={`M 350 ${BOARD_OFFSET - 36} L 354 ${BOARD_OFFSET - 28} L 350 ${BOARD_OFFSET - 23} L 346 ${BOARD_OFFSET - 28} Z`}
            fill="#DFBD76"
            opacity="0.8"
          />
        </g>

        {/* Subtle Carved Center Hearth Ring at (3,3) */}
        <circle
          cx={350}
          cy={350}
          r={34}
          fill="none"
          stroke="url(#brassInlay)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          opacity="0.55"
        />

        {/* 3. Brass Inlay Board Lines (Orthogonal + Classic Cross Diagonals) */}
        <g strokeLinecap="round">
          {EDGES.map(([a, b]) => {
            const p1 = NODE_COORDS[a];
            const p2 = NODE_COORDS[b];
            return (
              <g key={`edge-${a}-${b}`}>
                {/* Carved dark channel */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#2B1609"
                  strokeWidth="5.8"
                  opacity="0.78"
                />
                {/* Gleaming brass wire inlay */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="url(#brassInlay)"
                  strokeWidth="2.3"
                  opacity="0.92"
                />
              </g>
            );
          })}
        </g>

        {/* 4. Last-Move Subtle Brass Trail */}
        {lastMove && (
          <g pointerEvents="none">
            <line
              x1={NODE_COORDS[lastMove.from].x}
              y1={NODE_COORDS[lastMove.from].y}
              x2={NODE_COORDS[lastMove.to].x}
              y2={NODE_COORDS[lastMove.to].y}
              stroke={lastMove.side === 'fox' ? '#E96A53' : '#F4D58D'}
              strokeWidth="4"
              strokeDasharray="6 6"
              strokeLinecap="round"
              opacity="0.55"
            />
            <circle
              cx={NODE_COORDS[lastMove.from].x}
              cy={NODE_COORDS[lastMove.from].y}
              r="7"
              fill={lastMove.side === 'fox' ? '#E96A53' : '#F4D58D'}
              opacity="0.45"
            />
          </g>
        )}

        {/* 5. 33 Recessed Circular Wooden Node Sockets */}
        <g>
          {NODE_COORDS.map((node) => {
            const isBackRow = BACK_ROW_NODE_IDS.has(node.id);
            const isCenter = node.row === 3 && node.col === 3;
            const targetMove = targetMoveByNode.get(node.id);
            const isValidTarget = Boolean(targetMove);
            const isCaptureTarget = Boolean(targetMove?.isJump);

            return (
              <g key={`socket-${node.id}`}>
                {/* Carved bevel shadow */}
                <circle cx={node.x} cy={node.y + 1.5} r="20.5" fill="#1F0E05" opacity="0.6" />
                {/* Recessed socket interior */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="19.5"
                  fill="url(#socketRecess)"
                  stroke={isBackRow ? '#DFBC73' : '#A97E3C'}
                  strokeWidth={isCenter || isBackRow ? '2' : '1.4'}
                  strokeOpacity={isBackRow ? '0.82' : '0.68'}
                />
                {/* Inner center pin dot */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isCenter ? '4.2' : '2.8'}
                  fill={isCenter ? '#D9AF60' : '#966B34'}
                  opacity="0.55"
                />

                {/* Glowing Valid-Move Indicator */}
                {isValidTarget && (
                  <g className="socket-glow" pointerEvents="none">
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="22.5"
                      fill={
                        isCaptureTarget
                          ? 'rgba(232, 92, 62, 0.24)'
                          : 'rgba(245, 203, 105, 0.22)'
                      }
                      stroke={isCaptureTarget ? '#F88A6E' : '#F8D47C'}
                      strokeWidth={isCaptureTarget ? '3.2' : '2.6'}
                    />
                    {isCaptureTarget ? (
                      /* Non-hue-only diamond/crosshair cue for capture landing */
                      <path
                        d={`M ${node.x} ${node.y - 8} L ${node.x + 8} ${node.y} L ${node.x} ${node.y + 8} L ${node.x - 8} ${node.y} Z`}
                        fill="#FCA890"
                        stroke="#4A0D0A"
                        strokeWidth="1.2"
                      />
                    ) : (
                      <circle cx={node.x} cy={node.y} r="6.5" fill="#FBE19C" />
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* 6. Tactile Wooden Pieces Layer (Persistent keys -> smooth GPU gliding) */}
        <g>
          {sortedPieces.map((piece) => {
            const pos = NODE_COORDS[piece.nodeId];
            const isSelected = piece.id === selectedPieceId && !piece.captured;
            const isMovable =
              isInteractive && !piece.captured && movablePieceIds.has(piece.id);
            const isThreatened = !piece.captured && threatenedGooseNodes.has(piece.nodeId);
            const isFox = piece.type === 'fox';

            return (
              <g
                key={piece.id}
                className={`piece-glide ${piece.captured ? 'piece-captured' : ''}`}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px) scale(${
                    piece.captured ? 0.55 : isSelected ? 1.09 : 1
                  })`,
                }}
                filter={isSelected ? 'url(#selectedPieceShadow)' : 'url(#pieceShadow)'}
                pointerEvents="none"
              >
                {/* Selection luminous halo */}
                {isSelected && (
                  <circle
                    cx="0"
                    cy="0"
                    r={isFox ? '31.5' : '29.5'}
                    fill="none"
                    stroke={foxChainJumping ? '#F58568' : '#F7D27A'}
                    strokeWidth="3"
                    strokeDasharray={foxChainJumping ? '6 4' : undefined}
                  />
                )}

                {/* Subtle movable hint ring on active turn */}
                {isMovable && !isSelected && (
                  <circle
                    cx="0"
                    cy="0"
                    r={isFox ? '28.5' : '26.5'}
                    fill="none"
                    stroke="#F4D387"
                    strokeOpacity="0.45"
                    strokeWidth="1.6"
                  />
                )}

                {/* Threatened goose indicator when Fox is considering a capture */}
                {isThreatened && (
                  <circle
                    cx="0"
                    cy="0"
                    r="29"
                    fill="none"
                    stroke="#F16A4F"
                    strokeWidth="2.6"
                    strokeDasharray="4 4"
                  />
                )}

                {isFox ? (
                  /* Carved Crimson-Ebony Fox Token */
                  <g>
                    <circle
                      cx="0"
                      cy="0"
                      r="25.5"
                      fill="url(#foxTokenGrad)"
                      stroke="#DFB668"
                      strokeWidth="2.5"
                    />
                    {/* Turned wood rim bevel */}
                    <circle
                      cx="0"
                      cy="0"
                      r="21"
                      fill="none"
                      stroke="#F4D493"
                      strokeOpacity="0.34"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r="17.5"
                      fill="none"
                      stroke="#1D0303"
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    />
                    {/* Sculpted Medieval Fox Emblem */}
                    <path
                      d="M -11.5 -12.5 L -5.2 -6.2 L 0 -7.2 L 5.2 -6.2 L 11.5 -12.5 L 12.2 -1.2 L 5.8 8.2 L 0 13.5 L -5.8 8.2 L -12.2 -1.2 Z"
                      fill="#EECA83"
                      stroke="#2B0706"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    {/* Inner ear & brow accents */}
                    <path
                      d="M -9.2 -9.4 L -6.5 -4.6 M 9.2 -9.4 L 6.5 -4.6"
                      stroke="#59100E"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    {/* Eyes */}
                    <path
                      d="M -5.4 -0.6 L -2.6 0.8 M 5.4 -0.6 L 2.6 0.8"
                      stroke="#380807"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    {/* Nose tip */}
                    <circle cx="0" cy="11.2" r="2.2" fill="#2B0706" />
                    {/* Subtle top sheen */}
                    <ellipse
                      cx="-6"
                      cy="-14"
                      rx="7"
                      ry="3"
                      fill="#FFFFFF"
                      opacity="0.12"
                      transform="rotate(-22 -6 -14)"
                    />
                  </g>
                ) : (
                  /* Carved Natural Ivory-Maple Goose Token */
                  <g>
                    <circle
                      cx="0"
                      cy="0"
                      r="23.5"
                      fill="url(#gooseTokenGrad)"
                      stroke="#6E4926"
                      strokeWidth="2.3"
                    />
                    {/* Subtle lathe wood grain ring */}
                    <circle
                      cx="0"
                      cy="0"
                      r="19.2"
                      fill="none"
                      stroke="#9D7447"
                      strokeOpacity="0.34"
                      strokeWidth="1"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r="15.8"
                      fill="none"
                      stroke="#FFFBF0"
                      strokeOpacity="0.45"
                      strokeWidth="0.9"
                    />
                    {/* Etched Medieval Goose Silhouette */}
                    <path
                      d="M 4.2 -11.8 C 1.2 -11.8 -0.6 -9.7 -0.6 -7 C -0.6 -4 0.5 -2.2 -1.2 0.1 C -3.2 0.1 -7.6 0.8 -11.2 4.1 C -9.2 8.2 -4.6 10.8 1.2 10.8 C 6.8 10.8 10.6 7.8 11.4 3.8 C 8.3 3.6 5.6 2.4 4.7 0.4 C 3.5 -2.1 3.6 -4.9 4.5 -6.5 L 9.2 -7.7 L 5.8 -9.7 C 5.6 -11 5.1 -11.8 4.2 -11.8 Z"
                      fill="#5D381B"
                    />
                    {/* Carved feather wing line */}
                    <path
                      d="M -5.4 5.2 C -1.8 3.9 2.8 4.2 6.4 6.2"
                      fill="none"
                      stroke="#F6EAD2"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    {/* Eye dot */}
                    <circle cx="3.2" cy="-8.6" r="1.15" fill="#FBF2E0" />
                    {/* Subtle top specular wood polish */}
                    <ellipse
                      cx="-6"
                      cy="-13"
                      rx="6.5"
                      ry="2.6"
                      fill="#FFFFFF"
                      opacity="0.24"
                      transform="rotate(-24 -6 -13)"
                    />
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* 7. Large Touch-Friendly Interactive Hitbox Layer (r=40 => >=44px tap targets on mobile) */}
        <g>
          {NODE_COORDS.map((node) => {
            const occupant = pieceByNode.get(node.id);
            const targetMove = targetMoveByNode.get(node.id);
            const canClickPiece =
              isInteractive &&
              occupant &&
              movablePieceIds.has(occupant.id) &&
              !(foxChainJumping && occupant.id === 'fox');
            const canClickTarget = isInteractive && Boolean(targetMove);
            const clickable = canClickPiece || canClickTarget;

            const ariaLabel = occupant
              ? `${occupant.type === 'fox' ? 'Fox' : 'Goose'} at row ${node.row + 1}, column ${node.col + 1}`
              : targetMove
                ? `${targetMove.isJump ? 'Capture jump' : 'Move'} to row ${node.row + 1}, column ${node.col + 1}`
                : `Empty socket row ${node.row + 1}, column ${node.col + 1}`;

            return (
              <circle
                key={`hit-${node.id}`}
                cx={node.x}
                cy={node.y}
                r="40"
                fill="transparent"
                className={
                  clickable
                    ? 'cursor-pointer focus:outline-none focus-visible:stroke-[#F7D27A] focus-visible:stroke-[3]'
                    : 'cursor-default focus:outline-none'
                }
                role="button"
                tabIndex={clickable ? 0 : -1}
                aria-label={ariaLabel}
                aria-disabled={!clickable}
                onClick={() => {
                  if (isInteractive) onNodeClick(node.id);
                }}
                onKeyDown={(e) => {
                  if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onNodeClick(node.id);
                  }
                }}
                data-turn={turn}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
};
