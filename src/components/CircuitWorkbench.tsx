import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronUp,
  Circle,
  ClipboardList,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  Lightbulb,
  Power,
  RotateCcw,
  RotateCw,
  Star,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  cellKey,
  cloneGrid,
  createEmptyGrid,
  GRID_COLS,
  GRID_ROWS,
  simulateCircuit,
  suggestRotation,
} from '../engine/circuitSolver';
import {
  createCellFromTool,
  getCellToolId,
  SANDBOX_TOOLS,
  TOOL_CATALOG,
} from '../data/components';
import {
  CircuitGrid,
  DiagnosticType,
  LevelDefinition,
  PaletteAllowance,
  Rotation,
  ToolId,
} from '../types/circuit';
import { soundEngine } from '../utils/sound';
import { CircuitBoard } from './CircuitBoard';
import { ToolPaletteIcon } from './ComponentIcon';

interface SandboxPreset {
  id: string;
  label: string;
  description: string;
  build: () => CircuitGrid;
}

const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    id: 'series_demo',
    label: '串聯雙燈範本',
    description: '6V 電池串聯兩顆 10Ω 燈泡：每燈分得 3.0V、電流 0.30A',
    build: () => {
      const g = createEmptyGrid();
      g[2][1] = createCellFromTool('battery_6v', 2, 1, 270);
      g[1][1] = createCellFromTool('wire', 1, 1);
      g[0][1] = createCellFromTool('wire', 0, 1);
      g[0][2] = createCellFromTool('wire', 0, 2);
      g[0][3] = createCellFromTool('ammeter', 0, 3, 0);
      g[0][4] = createCellFromTool('wire', 0, 4);
      g[0][5] = createCellFromTool('wire', 0, 5);
      g[1][5] = createCellFromTool('bulb_std', 1, 5, 90);
      g[2][5] = createCellFromTool('wire', 2, 5);
      g[3][5] = createCellFromTool('bulb_std', 3, 5, 90);
      g[4][5] = createCellFromTool('wire', 4, 5);
      g[4][4] = createCellFromTool('wire', 4, 4);
      g[4][3] = createCellFromTool('wire', 4, 3);
      g[4][2] = createCellFromTool('wire', 4, 2);
      g[4][1] = createCellFromTool('wire', 4, 1);
      g[3][1] = createCellFromTool('wire', 3, 1);
      return g;
    },
  },
  {
    id: 'parallel_demo',
    label: '並聯雙燈範本',
    description: '6V 電池並聯兩顆 10Ω 燈泡：各得 6.0V 全亮、總電流 1.20A',
    build: () => {
      const g = createEmptyGrid();
      g[2][1] = createCellFromTool('battery_6v', 2, 1, 270);
      for (const c of [1, 2, 3, 4, 5]) {
        g[0][c] = createCellFromTool('wire', 0, c);
        g[4][c] = createCellFromTool('wire', 4, c);
      }
      g[1][1] = createCellFromTool('wire', 1, 1);
      g[3][1] = createCellFromTool('wire', 3, 1);
      g[0][2] = createCellFromTool('ammeter', 0, 2, 0);
      g[1][3] = createCellFromTool('switch', 1, 3, 90);
      g[2][3] = createCellFromTool('bulb_std', 2, 3, 90);
      g[3][3] = createCellFromTool('wire', 3, 3);
      g[1][5] = createCellFromTool('switch', 1, 5, 90);
      g[2][5] = createCellFromTool('bulb_std', 2, 5, 90);
      g[3][5] = createCellFromTool('wire', 3, 5);
      return g;
    },
  },
  {
    id: 'ohm_limit_demo',
    label: '歐姆限流範本',
    description: '9V 電池搭配 20Ω 限流電阻保護 3V 精密指示燈（0.30A）',
    build: () => {
      const g = createEmptyGrid();
      g[2][1] = createCellFromTool('battery_9v', 2, 1, 270);
      g[1][1] = createCellFromTool('wire', 1, 1);
      g[0][1] = createCellFromTool('wire', 0, 1);
      g[0][2] = createCellFromTool('wire', 0, 2);
      g[0][3] = createCellFromTool('resistor_20', 0, 3, 0);
      g[0][4] = createCellFromTool('wire', 0, 4);
      g[0][5] = createCellFromTool('wire', 0, 5);
      g[1][5] = createCellFromTool('wire', 1, 5);
      g[2][5] = createCellFromTool('bulb_delicate', 2, 5, 90);
      g[3][5] = createCellFromTool('wire', 3, 5);
      g[4][5] = createCellFromTool('wire', 4, 5);
      g[4][4] = createCellFromTool('wire', 4, 4);
      g[4][3] = createCellFromTool('ammeter', 4, 3, 180);
      g[4][2] = createCellFromTool('wire', 4, 2);
      g[4][1] = createCellFromTool('wire', 4, 1);
      g[3][1] = createCellFromTool('wire', 3, 1);
      return g;
    },
  },
];

function buildInitialGrid(level: LevelDefinition | null): CircuitGrid {
  const g = createEmptyGrid();
  if (!level) return g;
  level.initialCells.forEach((spec, idx) => {
    g[spec.row][spec.col] = {
      ...spec,
      id: `init_${level.id}_${idx}`,
    };
  });
  return g;
}

function countNonEmptyCells(grid: CircuitGrid): number {
  let count = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c]) count++;
    }
  }
  return count;
}

interface ScoreBreakdown {
  baseScore: number;
  efficiencyBonus: number;
  firstTryBonus: number;
  hintPenalty: number;
  totalScore: number;
  stars: 1 | 2 | 3;
  cellCount: number;
}

interface CircuitWorkbenchProps {
  mode: 'level' | 'sandbox';
  level: LevelDefinition | null;
  hasNextLevel: boolean;
  onNextLevel?: () => void;
  onBackToLevels?: () => void;
  onOpenKnowledge: (knowledgeId: string) => void;
  onLevelComplete?: (result: {
    levelId: number;
    score: number;
    stars: 1 | 2 | 3;
    attempts: number;
    hintsUsed: number;
    cellCount: number;
  }) => void;
  onRecordDiagnostic?: (type: DiagnosticType) => void;
}

export const CircuitWorkbench: React.FC<CircuitWorkbenchProps> = ({
  mode,
  level,
  hasNextLevel,
  onNextLevel,
  onBackToLevels,
  onOpenKnowledge,
  onLevelComplete,
  onRecordDiagnostic,
}) => {
  const [grid, setGrid] = useState<CircuitGrid>(() => buildInitialGrid(level));
  const [history, setHistory] = useState<CircuitGrid[]>([]);
  const [activeTool, setActiveTool] = useState<ToolId>('wire');
  const [selectedCoord, setSelectedCoord] = useState<{ row: number; col: number } | null>(null);
  const [showValues, setShowValues] = useState(true);
  const [muted, setMuted] = useState(soundEngine.muted);
  const [revealedHints, setRevealedHints] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [victoryModal, setVictoryModal] = useState<ScoreBreakdown | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Reset workspace when switching levels or mode
  useEffect(() => {
    setGrid(buildInitialGrid(level));
    setHistory([]);
    setSelectedCoord(null);
    setActiveTool(level?.id === 9 ? 'eraser' : 'wire');
    setRevealedHints(0);
    setAttempts(0);
    setVerifyMessage(null);
    setVictoryModal(null);
    setMobileSheetOpen(false);
  }, [level, mode]);

  // Lock background scroll on mobile when bottom sheet or victory modal is open
  useEffect(() => {
    if (!mobileSheetOpen && !victoryModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileSheetOpen, victoryModal]);

  const sim = useMemo(() => simulateCircuit(grid), [grid]);

  const levelEval = useMemo(() => {
    if (mode !== 'level' || !level) return null;
    return level.evaluate(grid, sim);
  }, [mode, level, grid, sim]);

  // Count how many of each tool are currently placed on the grid
  const placedCounts = useMemo(() => {
    const counts: Partial<Record<ToolId, number>> = {};
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = grid[r][c];
        if (!cell) continue;
        const tid = getCellToolId(cell);
        counts[tid] = (counts[tid] ?? 0) + 1;
      }
    }
    return counts;
  }, [grid]);

  const allowedTools = useMemo<PaletteAllowance[]>(() => {
    if (mode === 'sandbox' || !level) {
      return SANDBOX_TOOLS.map((toolId) => ({ toolId }));
    }
    return level.allowedTools;
  }, [mode, level]);

  const pushHistory = useCallback((prevGrid: CircuitGrid) => {
    setHistory((h) => [...h.slice(-24), cloneGrid(prevGrid)]);
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setGrid(last);
      setVerifyMessage(null);
      soundEngine.playErase();
      return h.slice(0, -1);
    });
  }, []);

  const handleReset = useCallback(() => {
    pushHistory(grid);
    setGrid(buildInitialGrid(level));
    setSelectedCoord(null);
    setVerifyMessage(null);
    soundEngine.playErase();
  }, [grid, level, pushHistory]);

  const handleRotateSelected = useCallback(() => {
    if (!selectedCoord) return;
    const target = grid[selectedCoord.row][selectedCoord.col];
    if (!target || target.type === 'wire' || target.locked) return;
    pushHistory(grid);
    const next = cloneGrid(grid);
    const cell = next[selectedCoord.row][selectedCoord.col]!;
    cell.rotation = ((cell.rotation + 90) % 360) as Rotation;
    setGrid(next);
    setVerifyMessage(null);
    soundEngine.playPlace();
  }, [grid, selectedCoord, pushHistory]);

  const handleToggleSwitch = useCallback(
    (row: number, col: number) => {
      const target = grid[row][col];
      if (!target || target.type !== 'switch') return;
      pushHistory(grid);
      const next = cloneGrid(grid);
      const sw = next[row][col]!;
      sw.isOpen = !sw.isOpen;
      setGrid(next);
      setVerifyMessage(null);
      soundEngine.playSwitch(!sw.isOpen);
    },
    [grid, pushHistory]
  );

  const handleDeleteSelected = useCallback(() => {
    if (!selectedCoord) return;
    const target = grid[selectedCoord.row][selectedCoord.col];
    if (!target || target.locked) return;
    pushHistory(grid);
    const next = cloneGrid(grid);
    next[selectedCoord.row][selectedCoord.col] = null;
    setGrid(next);
    setSelectedCoord(null);
    setVerifyMessage(null);
    soundEngine.playErase();
  }, [grid, selectedCoord, pushHistory]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        handleRotateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelected();
      } else if (e.key === ' ' && selectedCoord) {
        const cell = grid[selectedCoord.row][selectedCoord.col];
        if (cell?.type === 'switch') {
          e.preventDefault();
          handleToggleSwitch(selectedCoord.row, selectedCoord.col);
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    grid,
    selectedCoord,
    handleRotateSelected,
    handleDeleteSelected,
    handleToggleSwitch,
    handleUndo,
  ]);

  const handleCellInteract = useCallback(
    (row: number, col: number, isDragContinuation: boolean) => {
      const existing = grid[row][col];
      setVerifyMessage(null);

      // 1. SELECT / INSPECT MODE
      if (activeTool === 'select') {
        if (existing) {
          setSelectedCoord({ row, col });
          if (existing.type === 'switch') {
            handleToggleSwitch(row, col);
          } else {
            soundEngine.playPlace();
          }
        } else {
          setSelectedCoord(null);
        }
        return;
      }

      // 2. ERASER MODE
      if (activeTool === 'eraser') {
        if (!existing || existing.locked) return;
        if (!isDragContinuation) pushHistory(grid);
        setGrid((prev) => {
          const cell = prev[row][col];
          if (!cell || cell.locked) return prev;
          const next = cloneGrid(prev);
          next[row][col] = null;
          return next;
        });
        if (selectedCoord?.row === row && selectedCoord?.col === col) {
          setSelectedCoord(null);
        }
        soundEngine.playErase();
        return;
      }

      // 3. WIRE PAINTING MODE
      if (activeTool === 'wire') {
        if (existing) {
          // On single click (not drag) on a switch, toggle it for super fluid play!
          if (!isDragContinuation) {
            setSelectedCoord({ row, col });
            if (existing.type === 'switch') {
              handleToggleSwitch(row, col);
            }
          }
          return;
        }
        if (!isDragContinuation) pushHistory(grid);
        setGrid((prev) => {
          if (prev[row][col]) return prev;
          const next = cloneGrid(prev);
          next[row][col] = createCellFromTool('wire', row, col, 0);
          return next;
        });
        setSelectedCoord({ row, col });
        soundEngine.playPlace();
        return;
      }

      // 4. PLACING A 2-TERMINAL COMPONENT
      if (existing) {
        setSelectedCoord({ row, col });
        if (existing.type === 'switch') {
          handleToggleSwitch(row, col);
        } else if (existing.type === 'wire' && !existing.locked) {
          // Allow replacing a wire directly with the selected component!
          const allowance = allowedTools.find((t) => t.toolId === activeTool);
          const used = placedCounts[activeTool] ?? 0;
          if (allowance?.maxCount !== undefined && used >= allowance.maxCount) {
            soundEngine.playError();
            setVerifyMessage(`「${TOOL_CATALOG[activeTool].shortName}」已達本關上限（${allowance.maxCount} 個）。`);
            return;
          }
          pushHistory(grid);
          const next = cloneGrid(grid);
          const rot = suggestRotation(grid, row, col);
          next[row][col] = createCellFromTool(activeTool, row, col, rot);
          setGrid(next);
          soundEngine.playPlace();
        }
        return;
      }

      // Check quantity allowance
      const allowance = allowedTools.find((t) => t.toolId === activeTool);
      const used = placedCounts[activeTool] ?? 0;
      if (allowance?.maxCount !== undefined && used >= allowance.maxCount) {
        soundEngine.playError();
        setVerifyMessage(
          `「${TOOL_CATALOG[activeTool].shortName}」已達本關配置上限（${allowance.maxCount} 個），請先移除舊元件或使用導線連接。`
        );
        return;
      }

      pushHistory(grid);
      const next = cloneGrid(grid);
      const rot = suggestRotation(grid, row, col);
      next[row][col] = createCellFromTool(activeTool, row, col, rot);
      setGrid(next);
      setSelectedCoord({ row, col });
      soundEngine.playPlace();
    },
    [
      activeTool,
      allowedTools,
      grid,
      handleToggleSwitch,
      placedCounts,
      pushHistory,
      selectedCoord,
    ]
  );

  const handleVerifyLevel = () => {
    if (!level || !levelEval) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (
      sim.primaryDiagnostic.type === 'SHORT_CIRCUIT' ||
      sim.primaryDiagnostic.type === 'FUSE_BLOWN' ||
      sim.primaryDiagnostic.type === 'BULB_BURNOUT' ||
      sim.primaryDiagnostic.type === 'OPEN_CIRCUIT' ||
      sim.primaryDiagnostic.type === 'POLARITY_CONFLICT'
    ) {
      onRecordDiagnostic?.(sim.primaryDiagnostic.type);
    }

    if (levelEval.passed) {
      soundEngine.playSuccess();
      const cellCount = countNonEmptyCells(grid);
      const baseScore = level.maxBaseScore;
      const efficiencyBonus = cellCount <= level.parComponents + 2 ? 30 : cellCount <= level.parComponents + 5 ? 15 : 0;
      const firstTryBonus = nextAttempts === 1 ? 30 : 0;
      const hintPenalty = revealedHints * 15;
      const totalScore = Math.max(
        Math.round(baseScore * 0.5),
        baseScore + efficiencyBonus + firstTryBonus - hintPenalty
      );

      let stars: 1 | 2 | 3 = 1;
      if (revealedHints === 0 && cellCount <= level.parComponents + 4 && nextAttempts <= 2) {
        stars = 3;
      } else if (revealedHints <= 1) {
        stars = 2;
      }

      setVictoryModal({
        baseScore,
        efficiencyBonus,
        firstTryBonus,
        hintPenalty,
        totalScore,
        stars,
        cellCount,
      });

      onLevelComplete?.({
        levelId: level.id,
        score: totalScore,
        stars,
        attempts: nextAttempts,
        hintsUsed: revealedHints,
        cellCount,
      });
    } else {
      soundEngine.playError();
      setVerifyMessage(levelEval.feedback);
    }
  };

  const selectedCell = selectedCoord
    ? grid[selectedCoord.row]?.[selectedCoord.col] ?? null
    : null;
  const selectedSim = selectedCoord
    ? sim.cells[cellKey(selectedCoord.row, selectedCoord.col)]
    : undefined;

  const diag = sim.primaryDiagnostic;
  const diagStyle =
    diag.severity === 'error'
      ? {
          container: 'bg-red-50 border-red-200 text-red-950',
          label: 'text-red-700',
          icon: <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />,
          tag: '危險警示',
        }
      : diag.severity === 'warning'
        ? {
            container: 'bg-amber-50 border-amber-200 text-amber-950',
            label: 'text-amber-800',
            icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
            tag: '異常提示',
          }
        : diag.severity === 'success'
          ? {
              container: 'bg-emerald-50 border-emerald-200 text-emerald-950',
              label: 'text-emerald-800',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
              tag: '正常運行',
            }
          : {
              container: 'bg-slate-50 border-slate-200 text-slate-900',
              label: 'text-slate-600',
              icon: <Info className="w-4 h-4 text-blue-600 shrink-0" />,
              tag: '實驗狀態',
            };

  const passedObjectivesCount =
    levelEval?.objectives.filter((o) => o.passed).length ?? 0;
  const totalObjectivesCount = levelEval?.objectives.length ?? 0;

  return (
    <div className="mx-auto max-w-[1360px] px-2.5 sm:px-6 py-2.5 sm:py-6">
      {/* Compact Mobile Workspace Header (< lg) */}
      <div className="lg:hidden mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {mode === 'level' && onBackToLevels && (
            <button
              onClick={onBackToLevels}
              aria-label="返回全部關卡"
              className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-200/70 active:bg-slate-200 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 truncate">
              {mode === 'level' && level
                ? `${level.id}. ${level.title}`
                : '自由電路實驗室'}
            </h1>
            <div className="text-[11px] text-slate-500 truncate">
              {mode === 'level' && level
                ? `${level.difficulty} · ${level.subtitle}`
                : '即時直流電路物理沙盒'}
            </div>
          </div>
        </div>

        {/* Compact Mobile Utility Icon Buttons (44px touch targets) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setShowValues((v) => !v)}
            aria-label={showValues ? '隱藏電學數值' : '顯示電學數值'}
            className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              showValues
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {showValues ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="復原上一步"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleReset}
            aria-label="重設電路"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              const nextMuted = !muted;
              soundEngine.muted = nextMuted;
              setMuted(nextMuted);
            }}
            aria-label={muted ? '開啟音效' : '靜音'}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Desktop Workspace Sub-header (>= lg) */}
      <div className="hidden lg:flex mb-4 items-end justify-between border-b border-slate-200 pb-4">
        <div className="min-w-0">
          {mode === 'level' && level ? (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 mb-1">
                {onBackToLevels && (
                  <button
                    onClick={onBackToLevels}
                    className="text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    全部關卡
                  </button>
                )}
                <span aria-hidden="true">/</span>
                <span>{level.chapter}</span>
                <span aria-hidden="true">·</span>
                <span>難度：{level.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">第 {level.id} / 10 關</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                {level.id}. {level.title}
                <span className="ml-2 text-base font-normal text-slate-500">
                  {level.subtitle}
                </span>
              </h1>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
                <span>自由探究沙盒</span>
                <span aria-hidden="true">·</span>
                <span>即時直流節點分析引擎</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                自由電路實驗室
              </h1>
            </>
          )}
        </div>

        {/* Desktop Utility Toolbar */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowValues((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showValues
                ? 'border-blue-200 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            title="切換元件上的電壓與電流數值顯示"
          >
            {showValues ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            電學數值
          </button>

          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            復原
          </button>

          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重設
          </button>

          <button
            onClick={() => {
              const nextMuted = !muted;
              soundEngine.muted = nextMuted;
              setMuted(nextMuted);
            }}
            aria-label={muted ? '開啟音效' : '靜音'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
            title={muted ? '開啟音效' : '靜音'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Two-Zone Educational Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* LEFT ZONE: Interactive Stage + Component Palette (8 cols on desktop) */}
        <div className="lg:col-span-8 flex flex-col gap-2.5 sm:gap-3">
          {/* Mobile Compact Live Diagnostic + Telemetry Strip (< lg) */}
          <button
            onClick={() => setMobileSheetOpen(true)}
            className={`lg:hidden w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[48px] ${diagStyle.container}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {diagStyle.icon}
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{diag.title}</div>
                <div className="text-[11px] font-mono-tech opacity-85 truncate">
                  {sim.totalSourceVoltage.toFixed(1)}V ·{' '}
                  {sim.hasShortCircuit ? '短路過載!' : `${sim.totalBatteryCurrent.toFixed(2)}A`}{' '}
                  · 亮燈 {sim.litBulbsCount}/{sim.totalBulbsCount}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
              診斷詳情
              <ChevronUp className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Sandbox Preset Strip */}
          {mode === 'sandbox' && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 overflow-x-auto no-scrollbar">
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
                範本：
              </span>
              {SANDBOX_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    pushHistory(grid);
                    setGrid(preset.build());
                    setSelectedCoord(null);
                    soundEngine.playPlace();
                  }}
                  title={preset.description}
                  className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          {/* Interactive SVG Circuit Stage (positioned high for instant visibility on phones) */}
          <CircuitBoard
            grid={grid}
            sim={sim}
            activeTool={activeTool}
            selectedCoord={selectedCoord}
            showValues={showValues}
            onCellInteract={handleCellInteract}
          />

          {/* Contextual Selected-Element Action & Inspector Bar (Thumb-friendly 44px controls) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 min-h-[52px]">
            {selectedCell ? (
              <>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs min-w-0">
                  <span className="font-bold text-slate-900">
                    {TOOL_CATALOG[getCellToolId(selectedCell)].shortName}
                  </span>
                  {selectedCell.locked && (
                    <span className="text-slate-500 text-[11px]">固定</span>
                  )}
                  {selectedSim && selectedCell.type !== 'wire' && (
                    <span className="font-mono-tech text-slate-700">
                      {selectedSim.voltageDrop.toFixed(1)}V ·{' '}
                      {selectedSim.currentMag.toFixed(2)}A
                      {selectedCell.resistance ? ` · ${selectedCell.resistance}Ω` : ''}
                      {selectedSim.power > 0.01 ? ` · ${selectedSim.power.toFixed(1)}W` : ''}
                    </span>
                  )}
                  {selectedCell.type === 'wire' && selectedSim && (
                    <span className="font-mono-tech text-slate-700">
                      電流 {selectedSim.currentMag.toFixed(2)}A
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  {selectedCell.type === 'switch' && (
                    <button
                      onClick={() =>
                        handleToggleSwitch(selectedCell.row, selectedCell.col)
                      }
                      className={`min-h-[40px] inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCell.isOpen
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-slate-800 text-white hover:bg-slate-900'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {selectedCell.isOpen ? '閉合 ON' : '斷開 OFF'}
                    </button>
                  )}

                  {selectedCell.type !== 'wire' && !selectedCell.locked && (
                    <button
                      onClick={handleRotateSelected}
                      className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      旋轉
                    </button>
                  )}

                  {!selectedCell.locked && (
                    <button
                      onClick={handleDeleteSelected}
                      className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 active:bg-red-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      移除
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Zap className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  選「導線」可單指滑動佈線；輕點已放置元件可旋轉方向、切換開關或看數值。
                </span>
              </div>
            )}
          </div>

          {/* Tactile Component Palette (Mobile Thumb-Zone Horizontal Snap / Desktop Neat Grid) */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3">
            <div className="flex items-center justify-between mb-2 px-0.5 gap-2">
              <span className="text-xs font-semibold text-slate-700">
                工具與元件盤
                {allowedTools.length > 4 && (
                  <span className="lg:hidden ml-1.5 font-normal text-[11px] text-slate-400">
                    （左右滑動）
                  </span>
                )}
              </span>
              <span className="text-xs text-blue-700 font-medium whitespace-nowrap">
                已選：{TOOL_CATALOG[activeTool].shortName}
              </span>
            </div>

            <div className="flex lg:grid lg:grid-cols-5 xl:grid-cols-6 gap-2 overflow-x-auto pb-1 lg:pb-0 snap-x snap-mandatory no-scrollbar">
              {allowedTools.map(({ toolId, maxCount }) => {
                const spec = TOOL_CATALOG[toolId];
                const used = placedCounts[toolId] ?? 0;
                const remaining =
                  maxCount !== undefined ? Math.max(0, maxCount - used) : null;
                const isDepleted = remaining !== null && remaining === 0;
                const isActive = activeTool === toolId;

                return (
                  <button
                    key={toolId}
                    onClick={() => {
                      setActiveTool(toolId);
                      soundEngine.playPlace();
                    }}
                    className={`snap-start flex flex-col items-center justify-between rounded-xl border px-2 py-2 min-w-[76px] lg:min-w-0 min-h-[74px] transition-all shrink-0 cursor-pointer text-center active:scale-[0.97] ${
                      isActive
                        ? 'border-blue-600 bg-blue-50/90 text-blue-950 ring-2 ring-blue-600/20'
                        : isDepleted
                          ? 'border-slate-200 bg-slate-50 text-slate-400'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <ToolPaletteIcon toolId={toolId} className="w-7 h-7 mb-1" />
                    <span className="text-xs font-semibold leading-tight whitespace-nowrap">
                      {spec.shortName}
                    </span>
                    <span className="text-[11px] font-mono-tech text-slate-500 leading-tight mt-0.5 whitespace-nowrap">
                      {remaining !== null
                        ? `剩 ${remaining}/${maxCount}`
                        : spec.specText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Feedback Alert + Thumb-Zone Primary Action Row (< lg) */}
          <div className="lg:hidden space-y-2">
            {verifyMessage && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                {verifyMessage}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={() => setMobileSheetOpen(true)}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 active:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4 text-blue-700" />
                {mode === 'level' && levelEval
                  ? `任務與提示 (${passedObjectivesCount}/${totalObjectivesCount})`
                  : '儀表與探究指南'}
              </button>

              {mode === 'level' && level && (
                <button
                  onClick={handleVerifyLevel}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white active:scale-[0.98] active:bg-blue-800 transition-all whitespace-nowrap cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  驗證電路並計分
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT ZONE (Desktop Sidebar): Real-Time Diagnostics, Telemetry, Mission & Verify */}
        <div className="hidden lg:flex lg:col-span-4 flex-col gap-4">
          {/* 1. Real-Time Physics Diagnostic & Error Hint Card */}
          <section
            className={`rounded-xl border p-4 transition-colors ${diagStyle.container}`}
            aria-live="polite"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                {diagStyle.icon}
                <span className={`text-xs font-semibold ${diagStyle.label}`}>
                  即時物理診斷 · {diagStyle.tag}
                </span>
              </div>
              <button
                onClick={() => onOpenKnowledge(diag.knowledgeId)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                查閱原理
              </button>
            </div>

            <h2 className="text-sm font-bold mb-1">{diag.title}</h2>
            <p className="text-xs leading-relaxed opacity-90 mb-2.5">
              {diag.explanation}
            </p>
            <div className="rounded-lg bg-white/70 border border-black/5 px-3 py-2 text-xs leading-relaxed text-slate-800">
              <span className="font-semibold text-blue-800">思考引導：</span>
              {diag.guidingQuestion}
            </div>
          </section>

          {/* 2. Live Circuit Telemetry Readouts */}
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-600">
                即時電路量測儀表
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                亮燈 {sim.litBulbsCount}/{sim.totalBulbsCount}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <div className="text-[11px] text-slate-500 mb-0.5">總電源電壓 V</div>
                <div className="text-lg font-semibold font-mono-tech text-slate-900">
                  {sim.totalSourceVoltage.toFixed(1)}
                  <span className="text-xs font-normal text-slate-500 ml-1">V</span>
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <div className="text-[11px] text-slate-500 mb-0.5">主幹總電流 I</div>
                <div
                  className={`text-lg font-semibold font-mono-tech ${
                    sim.hasShortCircuit
                      ? 'text-red-600'
                      : sim.hasClosedLoop
                        ? 'text-blue-700'
                        : 'text-slate-900'
                  }`}
                >
                  {sim.hasShortCircuit ? '過載!' : sim.totalBatteryCurrent.toFixed(2)}
                  {!sim.hasShortCircuit && (
                    <span className="text-xs font-normal text-slate-500 ml-1">A</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <div className="text-[11px] text-slate-500 mb-0.5">等效電阻 R總</div>
                <div className="text-lg font-semibold font-mono-tech text-slate-900">
                  {sim.equivalentResistance !== null
                    ? sim.equivalentResistance.toFixed(1)
                    : '∞'}
                  <span className="text-xs font-normal text-slate-500 ml-1">Ω</span>
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                <div className="text-[11px] text-slate-500 mb-0.5">總輸出功率 P</div>
                <div className="text-lg font-semibold font-mono-tech text-slate-900">
                  {sim.hasShortCircuit ? '極高' : sim.totalPower.toFixed(2)}
                  {!sim.hasShortCircuit && (
                    <span className="text-xs font-normal text-slate-500 ml-1">W</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Level Mission & Checklist (Level Mode Only) */}
          {mode === 'level' && level && levelEval && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col gap-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-1">
                  實驗任務目標
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">
                  {level.missionBrief}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  生活情境：{level.realWorldContext}
                </p>
              </div>

              {/* Live Objective Checklist */}
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  即時物理檢核清單
                </div>
                <ul className="space-y-2">
                  {levelEval.objectives.map((obj) => (
                    <li
                      key={obj.id}
                      className="flex items-start gap-2 text-xs leading-snug"
                    >
                      {obj.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                      )}
                      <span
                        className={
                          obj.passed ? 'text-slate-900 font-medium' : 'text-slate-600'
                        }
                      >
                        {obj.text}
                        {obj.detail && (
                          <span className="ml-1.5 font-mono-tech text-slate-500">
                            ({obj.detail})
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Verify feedback alert */}
              {verifyMessage && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {verifyMessage}
                </div>
              )}

              {/* Primary Verify CTA */}
              <button
                onClick={handleVerifyLevel}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                驗證電路並計分
              </button>

              {/* Constructivist Hints Accordion */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-600">
                    建構式引導提示（{revealedHints}/{level.hints.length}）
                  </span>
                  {revealedHints < level.hints.length && (
                    <button
                      onClick={() => setRevealedHints((h) => h + 1)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      展開提示（-15 分）
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-2">
                  <span className="font-medium text-slate-800">探究問題：</span>
                  {level.constructivistPrompt}
                </p>

                {revealedHints > 0 && (
                  <div className="space-y-2 mt-2">
                    {level.hints.slice(0, revealedHints).map((hint, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-blue-50/70 border border-blue-100 px-3 py-2 text-xs text-slate-800 leading-relaxed"
                      >
                        <span className="font-semibold text-blue-800">
                          提示 {idx + 1}：
                        </span>
                        {hint}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Related Knowledge Base Shortcuts */}
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  本關相關物理知識
                </div>
                <div className="flex flex-wrap gap-2">
                  {level.relatedKnowledgeIds.map((kid) => (
                    <button
                      key={kid}
                      onClick={() => onOpenKnowledge(kid)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      {kid === 'closed-loop'
                        ? '閉合迴路與斷路'
                        : kid === 'current-concept'
                          ? '電流概念'
                          : kid === 'voltage-concept'
                            ? '電壓與電位差'
                            : kid === 'resistance-concept'
                              ? '電阻特性'
                              : kid === 'ohms-law'
                                ? '歐姆定律'
                                : kid === 'power-concept'
                                  ? '電功率與亮度'
                                  : kid === 'kcl-law'
                                    ? '克希荷夫電流定律'
                                    : kid === 'kvl-law'
                                      ? '克希荷夫電壓定律'
                                      : kid === 'series-circuit'
                                        ? '串聯電路'
                                        : kid === 'parallel-circuit'
                                          ? '並聯電路'
                                          : kid === 'series-parallel'
                                            ? '串並聯混聯'
                                            : kid === 'battery-series-polarity'
                                              ? '電池串聯與極性'
                                              : kid === 'short-circuit-fuse'
                                                ? '短路與保險絲'
                                                : '居家配電系統'}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Sandbox Inquiry Guide */}
          {mode === 'sandbox' && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                自由探究建議實驗
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                <li>
                  比較「兩顆燈泡串聯」與「兩顆燈泡並聯」在安培計與總功率上的差異。
                </li>
                <li>
                  把兩顆 6V 電池反向相接（＋對＋），觀察即時診斷與電流數值變化。
                </li>
                <li>
                  在 6V 並聯電路主幹加上 1.5A 保險絲，再嘗試接上第 3 顆 10Ω 燈泡（總電流 1.80A），親眼見證過載跳電！
                </li>
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet for Diagnostics, Telemetry, Mission & Hints (< lg) */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="實驗任務與診斷詳情"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-full max-h-[86dvh] rounded-t-3xl border-t border-slate-200 bg-[#F4F6F8] flex flex-col overflow-hidden animate-sheet-up pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Grab Handle & Header */}
            <div className="bg-white border-b border-slate-200 px-5 pt-2 pb-3 shrink-0">
              <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {mode === 'level' && level
                    ? `任務目標與即時診斷`
                    : '即時診斷與量測儀表'}
                </h2>
                <button
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="關閉視窗"
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-4 space-y-4">
              {/* Diagnostic Card */}
              <section
                className={`rounded-2xl border p-4 ${diagStyle.container}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {diagStyle.icon}
                    <span className={`text-xs font-semibold ${diagStyle.label}`}>
                      即時物理診斷 · {diagStyle.tag}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setMobileSheetOpen(false);
                      onOpenKnowledge(diag.knowledgeId);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    查閱原理
                  </button>
                </div>
                <h3 className="text-sm font-bold mb-1">{diag.title}</h3>
                <p className="text-xs leading-relaxed opacity-90 mb-2">
                  {diag.explanation}
                </p>
                <div className="rounded-xl bg-white/75 border border-black/5 px-3 py-2 text-xs leading-relaxed text-slate-800">
                  <span className="font-semibold text-blue-800">思考引導：</span>
                  {diag.guidingQuestion}
                </div>
              </section>

              {/* Level Mission & Checklist */}
              {mode === 'level' && level && levelEval && (
                <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-1">
                      實驗任務目標
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {level.missionBrief}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      生活情境：{level.realWorldContext}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <div className="text-xs font-semibold text-slate-600 mb-2">
                      即時物理檢核清單（{passedObjectivesCount}/{totalObjectivesCount}）
                    </div>
                    <ul className="space-y-2">
                      {levelEval.objectives.map((obj) => (
                        <li
                          key={obj.id}
                          className="flex items-start gap-2 text-xs leading-snug"
                        >
                          {obj.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              obj.passed
                                ? 'text-slate-900 font-medium'
                                : 'text-slate-600'
                            }
                          >
                            {obj.text}
                            {obj.detail && (
                              <span className="ml-1.5 font-mono-tech text-slate-500">
                                ({obj.detail})
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Constructivist Hints */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-600">
                        建構式引導提示（{revealedHints}/{level.hints.length}）
                      </span>
                      {revealedHints < level.hints.length && (
                        <button
                          onClick={() => setRevealedHints((h) => h + 1)}
                          className="min-h-[36px] inline-flex items-center gap-1 text-xs font-semibold text-blue-700 cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          展開提示（-15 分）
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mb-2">
                      <span className="font-medium text-slate-800">探究問題：</span>
                      {level.constructivistPrompt}
                    </p>
                    {revealedHints > 0 && (
                      <div className="space-y-2 mt-2">
                        {level.hints.slice(0, revealedHints).map((hint, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-blue-50/70 border border-blue-100 px-3 py-2 text-xs text-slate-800 leading-relaxed"
                          >
                            <span className="font-semibold text-blue-800">
                              提示 {idx + 1}：
                            </span>
                            {hint}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Live Electrical Telemetry */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-semibold text-slate-600 mb-3">
                  即時電路量測儀表
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-[11px] text-slate-500">總電源電壓 V</div>
                    <div className="text-lg font-semibold font-mono-tech text-slate-900">
                      {sim.totalSourceVoltage.toFixed(1)} V
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-[11px] text-slate-500">主幹總電流 I</div>
                    <div className="text-lg font-semibold font-mono-tech text-blue-700">
                      {sim.hasShortCircuit ? '過載!' : `${sim.totalBatteryCurrent.toFixed(2)} A`}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-[11px] text-slate-500">等效電阻 R總</div>
                    <div className="text-lg font-semibold font-mono-tech text-slate-900">
                      {sim.equivalentResistance !== null
                        ? `${sim.equivalentResistance.toFixed(1)} Ω`
                        : '∞ Ω'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-[11px] text-slate-500">總輸出功率 P</div>
                    <div className="text-lg font-semibold font-mono-tech text-slate-900">
                      {sim.hasShortCircuit ? '極高' : `${sim.totalPower.toFixed(2)} W`}
                    </div>
                  </div>
                </div>
              </section>

              {mode === 'sandbox' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Lightbulb className="w-4 h-4 text-amber-600" />
                    自由探究建議實驗
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                    <li>比較「兩顆燈泡串聯」與「並聯」在安培計與總功率上的差異。</li>
                    <li>把兩顆 6V 電池反向相接（＋對＋），觀察極性相抵提示。</li>
                    <li>在並聯主幹串聯 1.5A 保險絲並接 3 顆燈泡，見證過載跳電！</li>
                  </ul>
                </section>
              )}
            </div>

            {/* Pinned Sheet Bottom Action */}
            <div className="bg-white border-t border-slate-200 p-3.5 shrink-0 flex items-center gap-2">
              <button
                onClick={() => setMobileSheetOpen(false)}
                className="flex-1 min-h-[46px] rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 cursor-pointer"
              >
                返回操作電路
              </button>
              {mode === 'level' && level && (
                <button
                  onClick={() => {
                    setMobileSheetOpen(false);
                    handleVerifyLevel();
                  }}
                  className="flex-1 min-h-[46px] rounded-xl bg-blue-700 text-sm font-semibold text-white cursor-pointer"
                >
                  驗證並計分
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Victory & Constructivist Reflection Modal (Bottom Sheet on Mobile, Dialog on Desktop) */}
      {victoryModal && level && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 sm:p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-title"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200 bg-white px-5 pt-2 pb-6 sm:p-6 shadow-xl max-h-[90dvh] overflow-y-auto pb-safe animate-sheet-up">
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto my-2" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-emerald-700">
                實驗驗證成功 · 第 {level.id} 關
              </span>
              <div className="flex items-center gap-1" aria-label={`獲得 ${victoryModal.stars} 顆星`}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      n <= victoryModal.stars
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            <h2
              id="victory-title"
              className="text-xl font-bold text-slate-900 mb-2"
            >
              {level.title} — 達成目標！
            </h2>

            {/* Constructivist Reflection */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 mb-4">
              <div className="text-xs font-semibold text-blue-800 mb-1">
                物理原理反思與概念建構
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-800">
                {level.reflectionSummary}
              </p>
            </div>

            {/* Score Breakdown Table */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 mb-5 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>關卡基礎分數</span>
                <span className="font-mono-tech font-medium text-slate-900">
                  +{victoryModal.baseScore}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  電路精簡度加成（使用 {victoryModal.cellCount} 格）
                </span>
                <span className="font-mono-tech font-medium text-emerald-700">
                  +{victoryModal.efficiencyBonus}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>首次驗證通過加成</span>
                <span className="font-mono-tech font-medium text-emerald-700">
                  +{victoryModal.firstTryBonus}
                </span>
              </div>
              {victoryModal.hintPenalty > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>提示使用扣分（{revealedHints} 次）</span>
                  <span className="font-mono-tech font-medium text-red-600">
                    -{victoryModal.hintPenalty}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>本關總得分</span>
                <span className="font-mono-tech text-blue-700">
                  {victoryModal.totalScore} 分
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
              <button
                onClick={() => setVictoryModal(null)}
                className="w-full sm:w-auto min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm sm:text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                留在此關實驗
              </button>
              {hasNextLevel && onNextLevel ? (
                <button
                  onClick={() => {
                    setVictoryModal(null);
                    onNextLevel();
                  }}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-sm sm:text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  挑戰下一關
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                onBackToLevels && (
                  <button
                    onClick={() => {
                      setVictoryModal(null);
                      onBackToLevels();
                    }}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2 text-sm sm:text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    返回關卡總覽
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
