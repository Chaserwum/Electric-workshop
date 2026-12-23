import React, { useCallback, useRef } from 'react';
import {
  cellKey,
  GRID_COLS,
  GRID_ROWS,
} from '../engine/circuitSolver';
import {
  CircuitGrid,
  CircuitSimulation,
  ToolId,
} from '../types/circuit';
import { CircuitCellSvg } from './ComponentIcon';

interface CircuitBoardProps {
  grid: CircuitGrid;
  sim: CircuitSimulation;
  activeTool: ToolId;
  selectedCoord: { row: number; col: number } | null;
  showValues: boolean;
  onCellInteract: (row: number, col: number, isDragContinuation: boolean) => void;
}

const CELL_SIZE = 100;
const BOARD_WIDTH = GRID_COLS * CELL_SIZE;
const BOARD_HEIGHT = GRID_ROWS * CELL_SIZE;

export const CircuitBoard: React.FC<CircuitBoardProps> = ({
  grid,
  sim,
  activeTool,
  selectedCoord,
  showValues,
  onCellInteract,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isPointerDownRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastDragCoordRef = useRef<{ row: number; col: number } | null>(null);

  const affectedSet = new Set(
    sim.primaryDiagnostic.affectedCells.map((c) => cellKey(c.row, c.col))
  );

  const getCoordFromEvent = useCallback(
    (e: React.PointerEvent<SVGSVGElement>): { row: number; col: number } | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const x = ((e.clientX - rect.left) / rect.width) * BOARD_WIDTH;
      const y = ((e.clientY - rect.top) / rect.height) * BOARD_HEIGHT;
      const col = Math.floor(x / CELL_SIZE);
      const row = Math.floor(y / CELL_SIZE);
      if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
        return null;
      }
      return { row, col };
    },
    []
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    // Only handle primary pointer (left click or single-finger touch)
    if (!e.isPrimary) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const coord = getCoordFromEvent(e);
    if (!coord) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on restricted mobile WebViews
    }
    isPointerDownRef.current = true;
    activePointerIdRef.current = e.pointerId;
    lastDragCoordRef.current = coord;
    onCellInteract(coord.row, coord.col, false);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isPointerDownRef.current || e.pointerId !== activePointerIdRef.current) return;
    // Drag painting is supported for wire & eraser tools (effortless on mobile and desktop)
    if (activeTool !== 'wire' && activeTool !== 'eraser') return;
    const coord = getCoordFromEvent(e);
    if (!coord) return;
    const prev = lastDragCoordRef.current;
    if (!prev || (prev.row === coord.row && prev.col === coord.col)) return;

    // Orthogonally interpolate intermediate cells so fast finger swipes never leave gaps
    let currRow = prev.row;
    let currCol = prev.col;
    while (currRow !== coord.row || currCol !== coord.col) {
      const dr = coord.row - currRow;
      const dc = coord.col - currCol;
      if (Math.abs(dc) >= Math.abs(dr)) {
        currCol += Math.sign(dc);
      } else {
        currRow += Math.sign(dr);
      }
      onCellInteract(currRow, currCol, true);
    }
    lastDragCoordRef.current = coord;
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    isPointerDownRef.current = false;
    activePointerIdRef.current = null;
    lastDragCoordRef.current = null;
  };

  const cursorClass =
    activeTool === 'eraser'
      ? 'cursor-not-allowed'
      : activeTool === 'select'
        ? 'cursor-pointer'
        : 'cursor-crosshair';

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm touch-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        style={{ touchAction: 'none' }}
        className={`block w-full h-auto select-none touch-none circuit-drafting-grid ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        role="application"
        aria-label="互動電路拼湊實驗板（7 欄 × 5 列）"
      >
        {/* Subtle blueprint grid lines and cell coordinate guides */}
        {Array.from({ length: GRID_ROWS }).map((_, r) =>
          Array.from({ length: GRID_COLS }).map((__, c) => {
            const isSelected =
              selectedCoord?.row === r && selectedCoord?.col === c;
            return (
              <g key={`grid-${r}-${c}`}>
                <rect
                  x={c * CELL_SIZE}
                  y={r * CELL_SIZE}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  fill={isSelected ? 'rgba(29, 78, 216, 0.04)' : 'transparent'}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                {/* Tiny breadboard alignment cross at center of empty cell */}
                {!grid[r][c] && (
                  <g opacity="0.45">
                    <line
                      x1={c * CELL_SIZE + 46}
                      y1={r * CELL_SIZE + 50}
                      x2={c * CELL_SIZE + 54}
                      y2={r * CELL_SIZE + 50}
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={c * CELL_SIZE + 50}
                      y1={r * CELL_SIZE + 46}
                      x2={c * CELL_SIZE + 50}
                      y2={r * CELL_SIZE + 54}
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                    />
                  </g>
                )}
              </g>
            );
          })
        )}

        {/* Placed Circuit Components & Live Simulation Layers */}
        {Array.from({ length: GRID_ROWS }).map((_, r) =>
          Array.from({ length: GRID_COLS }).map((__, c) => {
            const cell = grid[r][c];
            if (!cell) return null;
            const key = cellKey(r, c);
            const isSelected =
              selectedCoord?.row === r && selectedCoord?.col === c;
            const isHighlightedError =
              (sim.primaryDiagnostic.severity === 'error' ||
                sim.primaryDiagnostic.severity === 'warning') &&
              affectedSet.has(key);

            return (
              <g
                key={cell.id}
                transform={`translate(${c * CELL_SIZE}, ${r * CELL_SIZE})`}
              >
                <CircuitCellSvg
                  cell={cell}
                  sim={sim.cells[key]}
                  showValues={showValues}
                  isSelected={isSelected}
                  isHighlightedError={isHighlightedError}
                />
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
};
