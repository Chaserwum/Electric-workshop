import React from 'react';
import {
  CellSimulationResult,
  CircuitCell,
  Direction,
  ToolId,
} from '../types/circuit';
import { getComponentTerminals } from '../engine/circuitSolver';

/**
 * Compact schematic icon for palette buttons (32x32 viewBox)
 */
export const ToolPaletteIcon: React.FC<{ toolId: ToolId; className?: string }> = ({
  toolId,
  className = 'w-6 h-6',
}) => {
  switch (toolId) {
    case 'select':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path
            d="M8 6L23 15.5L16.2 17.4L13.5 24.5L8 6Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.12"
          />
        </svg>
      );
    case 'wire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path
            d="M4 22H14V10H28"
            stroke="#B45309"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="10" r="2.5" fill="#D97706" />
          <circle cx="14" cy="22" r="2.5" fill="#D97706" />
        </svg>
      );
    case 'eraser':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path
            d="M7 21L17.5 10.5C18.7 9.3 20.6 9.3 21.8 10.5L25.5 14.2C26.7 15.4 26.7 17.3 25.5 18.5L19 25H11L7 21Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M13 15L21 23" stroke="currentColor" strokeWidth="2" />
          <path d="M6 25H26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'battery_3v':
    case 'battery_6v':
    case 'battery_9v': {
      const capColor =
        toolId === 'battery_9v'
          ? '#DC2626'
          : toolId === 'battery_3v'
            ? '#0284C7'
            : '#D97706';
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <line x1="2" y1="16" x2="7" y2="16" stroke="#475569" strokeWidth="2.5" />
          <line x1="25" y1="16" x2="30" y2="16" stroke="#475569" strokeWidth="2.5" />
          <rect x="7" y="9" width="16" height="14" rx="2" fill="#1E293B" />
          <rect x="23" y="12" width="3" height="8" rx="1" fill={capColor} />
          <rect x="17" y="9" width="6" height="14" rx="1" fill={capColor} />
          <text
            x="19.8"
            y="18.5"
            textAnchor="middle"
            fontSize="7"
            fontWeight="700"
            fill="#FFFFFF"
          >
            +
          </text>
        </svg>
      );
    }
    case 'bulb_std':
    case 'bulb_delicate':
    case 'bulb_high': {
      const bulbFill =
        toolId === 'bulb_delicate'
          ? '#FEF3C7'
          : toolId === 'bulb_high'
            ? '#DBEAFE'
            : '#FEF08A';
      const ringColor =
        toolId === 'bulb_delicate'
          ? '#059669'
          : toolId === 'bulb_high'
            ? '#1D4ED8'
            : '#D97706';
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <circle cx="16" cy="13" r="8" fill={bulbFill} stroke={ringColor} strokeWidth="2" />
          <path d="M13 13C14 10 18 10 19 13" stroke={ringColor} strokeWidth="1.6" />
          <rect x="12.5" y="21" width="7" height="5" rx="1.2" fill="#64748B" />
          <line x1="12.5" y1="23.5" x2="19.5" y2="23.5" stroke="#CBD5E1" strokeWidth="1.2" />
        </svg>
      );
    }
    case 'resistor_10':
    case 'resistor_20':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <line x1="2" y1="16" x2="7" y2="16" stroke="#64748B" strokeWidth="2.5" />
          <line x1="25" y1="16" x2="30" y2="16" stroke="#64748B" strokeWidth="2.5" />
          <rect x="7" y="10" width="18" height="12" rx="3" fill="#E7D3B0" stroke="#92400E" strokeWidth="1.5" />
          <rect x="10.5" y="10.5" width="2.5" height="11" fill={toolId === 'resistor_20' ? '#DC2626' : '#78350F'} />
          <rect x="15" y="10.5" width="2.5" height="11" fill="#0F172A" />
          <rect x="19.5" y="10.5" width="2.5" height="11" fill="#D97706" />
        </svg>
      );
    case 'switch':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <line x1="2" y1="19" x2="9" y2="19" stroke="#475569" strokeWidth="2.5" />
          <line x1="23" y1="19" x2="30" y2="19" stroke="#475569" strokeWidth="2.5" />
          <circle cx="9.5" cy="19" r="2.8" fill="#1E293B" />
          <circle cx="22.5" cy="19" r="2.8" fill="#1E293B" />
          <line x1="10" y1="18" x2="22" y2="10" stroke="#1D4ED8" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'fuse':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <line x1="2" y1="16" x2="6" y2="16" stroke="#475569" strokeWidth="2.5" />
          <line x1="26" y1="16" x2="30" y2="16" stroke="#475569" strokeWidth="2.5" />
          <rect x="6" y="10" width="20" height="12" rx="2.5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <rect x="6" y="10" width="4" height="12" rx="1" fill="#94A3B8" />
          <rect x="22" y="10" width="4" height="12" rx="1" fill="#94A3B8" />
          <path d="M10 16C12 13 14 19 16 16C18 13 20 19 22 16" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'ammeter':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <line x1="2" y1="16" x2="7" y2="16" stroke="#475569" strokeWidth="2.5" />
          <line x1="25" y1="16" x2="30" y2="16" stroke="#475569" strokeWidth="2.5" />
          <circle cx="16" cy="16" r="9.5" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#1D4ED8"
            fontFamily="IBM Plex Mono, monospace"
          >
            A
          </text>
        </svg>
      );
  }
};

function dirEndpoint(dir: Direction): { x: number; y: number } {
  switch (dir) {
    case 'N':
      return { x: 50, y: 0 };
    case 'E':
      return { x: 100, y: 50 };
    case 'S':
      return { x: 50, y: 100 };
    case 'W':
      return { x: 0, y: 50 };
  }
}

interface CircuitCellSvgProps {
  cell: CircuitCell;
  sim?: CellSimulationResult;
  showValues: boolean;
  isSelected: boolean;
  isHighlightedError: boolean;
}

/**
 * Full 100x100 SVG tile renderer for an individual cell on the 7x5 circuit board.
 */
export const CircuitCellSvg: React.FC<CircuitCellSvgProps> = ({
  cell,
  sim,
  showValues,
  isSelected,
  isHighlightedError,
}) => {
  const connectedDirs = sim?.connectedDirs ?? [];
  const isShorted = sim?.isShorted ?? false;
  const edgeFlows = sim?.edgeFlows ?? [];

  const renderAnimatedFlowSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    currentVal: number,
    key: string
  ) => {
    const mag = Math.abs(currentVal);
    if (mag < 0.03) return null;
    // Direction: if currentVal > 0, flow goes (x1,y1) -> (x2,y2); else reversed
    const sx = currentVal > 0 ? x1 : x2;
    const sy = currentVal > 0 ? y1 : y2;
    const ex = currentVal > 0 ? x2 : x1;
    const ey = currentVal > 0 ? y2 : y1;

    // Animation duration inversely proportional to current speed (clamped for smooth legibility)
    const duration = isShorted
      ? 0.22
      : Math.max(0.35, Math.min(2.2, 0.9 / Math.max(0.15, mag)));

    return (
      <line
        key={key}
        x1={sx}
        y1={sy}
        x2={ex}
        y2={ey}
        stroke={isShorted ? '#FEE2E2' : '#FEF08A'}
        strokeWidth={isShorted ? 4.5 : 3.4}
        strokeLinecap="round"
        strokeDasharray="4 20"
        className="animate-current-flow"
        style={{ animationDuration: `${duration.toFixed(2)}s` }}
      />
    );
  };

  // =========================================================================
  // WIRE TILE
  // =========================================================================
  if (cell.type === 'wire') {
    const activeWire = (sim?.currentMag ?? 0) > 0.03;
    const wireStroke = isShorted
      ? '#DC2626'
      : activeWire
        ? '#D97706'
        : '#92400E';
    const dirsToDraw: Direction[] =
      connectedDirs.length > 0 ? connectedDirs : [];

    return (
      <g>
        {isHighlightedError && (
          <rect
            x="4"
            y="4"
            width="92"
            height="92"
            rx="12"
            fill={isShorted ? 'rgba(220,38,38,0.12)' : 'rgba(217,119,6,0.1)'}
            stroke={isShorted ? '#DC2626' : '#D97706'}
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
        )}

        {/* Base copper traces */}
        {dirsToDraw.length === 0 ? (
          <circle
            cx="50"
            cy="50"
            r="9"
            fill="#FDE68A"
            stroke={wireStroke}
            strokeWidth="3.5"
          />
        ) : (
          <>
            {dirsToDraw.map((dir) => {
              const end = dirEndpoint(dir);
              return (
                <line
                  key={`base-${dir}`}
                  x1={50}
                  y1={50}
                  x2={end.x}
                  y2={end.y}
                  stroke={wireStroke}
                  strokeWidth={isShorted ? 10 : 8}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Center solder dot */}
            <circle
              cx="50"
              cy="50"
              r={dirsToDraw.length >= 3 ? 8 : 4.5}
              fill={isShorted ? '#B91C1C' : activeWire ? '#F59E0B' : '#78350F'}
              stroke={dirsToDraw.length >= 3 ? '#FFFFFF' : 'none'}
              strokeWidth={dirsToDraw.length >= 3 ? 2 : 0}
            />
          </>
        )}

        {/* Animated current pulses along each active half-segment */}
        {edgeFlows.map((flow) => {
          const end = dirEndpoint(flow.dir);
          return renderAnimatedFlowSegment(
            50,
            50,
            end.x,
            end.y,
            flow.currentOut,
            `flow-${flow.dir}`
          );
        })}

        {isSelected && (
          <rect
            x="3"
            y="3"
            width="94"
            height="94"
            rx="12"
            fill="none"
            stroke="#1D4ED8"
            strokeWidth="3"
          />
        )}
      </g>
    );
  }

  // =========================================================================
  // 2-TERMINAL COMPONENTS
  // =========================================================================
  const terms = getComponentTerminals(cell)!;
  const termA = dirEndpoint(terms[0]);
  const termB = dirEndpoint(terms[1]);
  const isVertical = cell.rotation === 90 || cell.rotation === 270;
  const activeCurrent = (sim?.currentMag ?? 0) > 0.03;
  const leadColor = isShorted
    ? '#DC2626'
    : activeCurrent
      ? '#D97706'
      : '#64748B';

  // Flow on termA and termB leads
  const flowA = edgeFlows.find((f) => f.dir === terms[0])?.currentOut ?? 0;
  const flowB = edgeFlows.find((f) => f.dir === terms[1])?.currentOut ?? 0;

  return (
    <g>
      {/* Error highlight frame */}
      {isHighlightedError && (
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="12"
          fill="rgba(220,38,38,0.09)"
          stroke="#DC2626"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
      )}

      {/* Subtle component tile backing */}
      <rect
        x="8"
        y="8"
        width="84"
        height="84"
        rx="12"
        fill="#FFFFFF"
        stroke={isSelected ? '#1D4ED8' : '#E2E8F0'}
        strokeWidth={isSelected ? 3 : 1.5}
      />

      {/* Connecting terminal leads to tile edges */}
      <line
        x1={50}
        y1={50}
        x2={termA.x}
        y2={termA.y}
        stroke={leadColor}
        strokeWidth="7"
        strokeLinecap="butt"
      />
      <line
        x1={50}
        y1={50}
        x2={termB.x}
        y2={termB.y}
        stroke={leadColor}
        strokeWidth="7"
        strokeLinecap="butt"
      />

      {/* Open-port indicator dots when a terminal is NOT yet connected */}
      {!connectedDirs.includes(terms[0]) && (
        <circle
          cx={termA.x === 0 ? 7 : termA.x === 100 ? 93 : 50}
          cy={termA.y === 0 ? 7 : termA.y === 100 ? 93 : 50}
          r="4.5"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="2"
        />
      )}
      {!connectedDirs.includes(terms[1]) && (
        <circle
          cx={termB.x === 0 ? 7 : termB.x === 100 ? 93 : 50}
          cy={termB.y === 0 ? 7 : termB.y === 100 ? 93 : 50}
          r="4.5"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="2"
        />
      )}

      {/* Current flow animations on leads */}
      {renderAnimatedFlowSegment(50, 50, termA.x, termA.y, flowA, 'lead-a')}
      {renderAnimatedFlowSegment(50, 50, termB.x, termB.y, flowB, 'lead-b')}

      {/* Rotated Component Artwork (0 deg = termA Left (-), termB Right (+)) */}
      <g transform={`rotate(${cell.rotation} 50 50)`}>
        {cell.type === 'battery' && (
          <g>
            {/* Battery body */}
            <rect
              x="18"
              y="28"
              width="58"
              height="44"
              rx="6"
              fill="#1E293B"
              stroke={isShorted ? '#DC2626' : '#0F172A'}
              strokeWidth="2.5"
            />
            {/* Positive colored stripe on right (termB = +) */}
            <rect
              x="54"
              y="29"
              width="21"
              height="42"
              rx="4"
              fill={
                cell.variant === '9v'
                  ? '#DC2626'
                  : cell.variant === '3v'
                    ? '#0284C7'
                    : '#D97706'
              }
            />
            {/* Positive terminal nub */}
            <rect x="76" y="40" width="7" height="20" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            {/* Negative cap */}
            <rect x="14" y="38" width="4" height="24" rx="1" fill="#94A3B8" />
            {/* + and - polarity marks */}
            <g transform={`rotate(${-cell.rotation} 65 50)`}>
              <text
                x="65"
                y="54.5"
                textAnchor="middle"
                fontSize="16"
                fontWeight="800"
                fill="#FFFFFF"
              >
                +
              </text>
            </g>
            <g transform={`rotate(${-cell.rotation} 30 50)`}>
              <text
                x="30"
                y="54"
                textAnchor="middle"
                fontSize="16"
                fontWeight="800"
                fill="#CBD5E1"
              >
                −
              </text>
            </g>
          </g>
        )}

        {cell.type === 'bulb' && (
          <g>
            {/* Soft radial glow when lit */}
            {sim?.isLit && !sim.isBurnedOut && (
              <circle
                cx="50"
                cy="50"
                r={26 + sim.brightness * 15}
                fill={
                  cell.variant === 'high'
                    ? 'rgba(56, 189, 248, 0.36)'
                    : 'rgba(250, 204, 21, 0.48)'
                }
                opacity={Math.min(1, 0.35 + sim.brightness * 0.65)}
              />
            )}
            {/* Socket base ring */}
            <circle
              cx="50"
              cy="50"
              r="25"
              fill={
                sim?.isBurnedOut
                  ? '#1E293B'
                  : sim?.isLit
                    ? cell.variant === 'high'
                      ? '#E0F2FE'
                      : '#FEF08A'
                    : '#F8FAFC'
              }
              stroke={
                sim?.isBurnedOut
                  ? '#DC2626'
                  : cell.variant === 'delicate'
                    ? '#059669'
                    : cell.variant === 'high'
                      ? '#1D4ED8'
                      : '#475569'
              }
              strokeWidth="3"
            />
            {/* Inner bright core */}
            {sim?.isLit && !sim.isBurnedOut && (
              <circle
                cx="50"
                cy="50"
                r={14 + sim.brightness * 5}
                fill={cell.variant === 'high' ? '#7DD3FC' : '#FACC15'}
                opacity={Math.min(0.95, 0.3 + sim.brightness * 0.6)}
              />
            )}
            {/* Filament coil */}
            {sim?.isBurnedOut ? (
              <g>
                <line x1="39" y1="39" x2="61" y2="61" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="61" y1="39" x2="39" y2="61" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            ) : (
              <path
                d="M32 50 L40 50 L43 41 L47 59 L53 41 L57 59 L60 50 L68 50"
                fill="none"
                stroke={sim?.isLit ? '#B45309' : '#64748B'}
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
          </g>
        )}

        {cell.type === 'resistor' && (
          <g>
            <rect
              x="20"
              y="33"
              width="60"
              height="34"
              rx="8"
              fill="#F3E5AB"
              stroke="#92400E"
              strokeWidth="2.5"
            />
            {/* Color bands */}
            <rect
              x="30"
              y="34.5"
              width="6"
              height="31"
              fill={cell.variant === '20' ? '#DC2626' : '#78350F'}
            />
            <rect x="42" y="34.5" width="6" height="31" fill="#0F172A" />
            <rect x="54" y="34.5" width="6" height="31" fill="#0F172A" />
            <rect x="67" y="34.5" width="4" height="31" fill="#D97706" />
          </g>
        )}

        {cell.type === 'switch' && (
          <g>
            {/* Switch housing plate */}
            <rect
              x="20"
              y="34"
              width="60"
              height="32"
              rx="6"
              fill={cell.isOpen ? '#F1F5F9' : '#EFF6FF'}
              stroke={cell.isOpen ? '#94A3B8' : '#1D4ED8'}
              strokeWidth="2.2"
            />
            {/* Contact terminals */}
            <circle cx="30" cy="54" r="5" fill="#1E293B" />
            <circle cx="70" cy="54" r="5" fill="#1E293B" />
            {/* Moving knife blade */}
            <line
              x1="30"
              y1="54"
              x2={cell.isOpen ? 64 : 70}
              y2={cell.isOpen ? 30 : 54}
              stroke={cell.isOpen ? '#64748B' : '#1D4ED8'}
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Handle knob */}
            <circle
              cx={cell.isOpen ? 65 : 50}
              cy={cell.isOpen ? 29 : 46}
              r="4.5"
              fill={cell.isOpen ? '#DC2626' : '#059669'}
            />
          </g>
        )}

        {cell.type === 'fuse' && (
          <g>
            <rect
              x="20"
              y="34"
              width="60"
              height="32"
              rx="6"
              fill={sim?.isBlown ? '#FEF2F2' : '#F8FAFC'}
              stroke={sim?.isBlown ? '#DC2626' : '#475569'}
              strokeWidth="2.5"
            />
            <rect x="20" y="34" width="11" height="32" rx="3" fill="#94A3B8" />
            <rect x="69" y="34" width="11" height="32" rx="3" fill="#94A3B8" />
            {sim?.isBlown ? (
              <g>
                <path d="M31 50 L43 50 L45 45" stroke="#DC2626" strokeWidth="2.6" fill="none" />
                <path d="M55 55 L57 50 L69 50" stroke="#DC2626" strokeWidth="2.6" fill="none" />
                <circle cx="50" cy="50" r="6" fill="rgba(220,38,38,0.22)" className="animate-spark" />
              </g>
            ) : (
              <path
                d="M31 50 C37 41, 44 59, 50 50 C56 41, 63 59, 69 50"
                fill="none"
                stroke="#D97706"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
          </g>
        )}

        {cell.type === 'ammeter' && (
          <g>
            <circle
              cx="50"
              cy="50"
              r="26"
              fill="#EFF6FF"
              stroke="#1D4ED8"
              strokeWidth="3"
            />
            <circle cx="50" cy="50" r="21" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          </g>
        )}
      </g>

      {/* Upright Labels & Live Readouts */}
      {cell.type === 'ammeter' && (
        <g>
          <text
            x="50"
            y="47"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="700"
            fill="#1D4ED8"
            fontFamily="IBM Plex Mono, monospace"
          >
            {(sim?.currentMag ?? 0).toFixed(2)}A
          </text>
          <text
            x="50"
            y="61"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#64748B"
          >
            安培計
          </text>
        </g>
      )}

      {cell.type === 'battery' && (
        <text
          x="50"
          y={isVertical ? 92 : 22}
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill="#0F172A"
          fontFamily="IBM Plex Mono, monospace"
        >
          {cell.voltage}V
        </text>
      )}

      {cell.type === 'resistor' && (
        <text
          x="50"
          y={isVertical ? 91 : 23}
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill="#78350F"
          fontFamily="IBM Plex Mono, monospace"
        >
          {cell.resistance}Ω
        </text>
      )}

      {cell.type === 'switch' && (
        <text
          x="50"
          y={isVertical ? 91 : 23}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="800"
          fill={cell.isOpen ? '#DC2626' : '#059669'}
          fontFamily="IBM Plex Mono, monospace"
        >
          {cell.isOpen ? 'OFF' : 'ON'}
        </text>
      )}

      {cell.type === 'fuse' && (
        <text
          x="50"
          y={isVertical ? 91 : 23}
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill={sim?.isBlown ? '#DC2626' : '#334155'}
        >
          {sim?.isBlown ? '已熔斷' : `${cell.maxCurrent ?? 1.5}A`}
        </text>
      )}

      {cell.type === 'bulb' && (
        <text
          x="50"
          y="21"
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill={sim?.isBurnedOut ? '#DC2626' : '#334155'}
        >
          {sim?.isBurnedOut ? '燒毀' : cell.label ?? '燈泡'}
        </text>
      )}

      {/* Live Electrical Overlay (V & I) */}
      {showValues && sim && (cell.type === 'bulb' || cell.type === 'resistor') && (
        <g>
          <rect
            x="5"
            y="75"
            width="90"
            height="19"
            rx="5"
            fill="rgba(15, 23, 42, 0.9)"
          />
          <text
            x="50"
            y="88"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#F8FAFC"
            fontFamily="IBM Plex Mono, monospace"
          >
            {sim.voltageDrop.toFixed(1)}V · {sim.currentMag.toFixed(2)}A
          </text>
        </g>
      )}

      {/* Short-circuit spark glyph */}
      {isShorted && (
        <g className="animate-spark">
          <circle cx="80" cy="20" r="9" fill="#DC2626" />
          <text
            x="80"
            y="24"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#FFFFFF"
          >
            !
          </text>
        </g>
      )}

      {/* Locked fixture badge (subtle corner pin) */}
      {cell.locked && (
        <g opacity="0.72">
          <circle cx="17" cy="17" r="6" fill="#E2E8F0" />
          <rect x="14.5" y="16.5" width="5" height="4" rx="1" fill="#475569" />
          <path
            d="M15.5 16.5V15C15.5 14.1 16.2 13.5 17 13.5C17.8 13.5 18.5 14.1 18.5 15V16.5"
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
          />
        </g>
      )}
    </g>
  );
};
