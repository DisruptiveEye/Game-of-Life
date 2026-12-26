import { useCallback, useEffect, useRef } from 'react';
import {
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCw,
  SkipForward,
  Sun,
  Trash2,
} from 'lucide-react';
import { LifeEngine } from '../game/engine';
import { CellCoord } from '../game/patterns';

export type DrawTool = 'draw' | 'erase' | 'stamp';

interface CanvasStageProps {
  engineRef: React.MutableRefObject<LifeEngine>;
  renderSignal: number;
  darkMode: boolean;
  showGrid: boolean;
  colorByAge: boolean;
  showTrails: boolean;
  tool: DrawTool;
  stampCells: ReadonlyArray<CellCoord> | null;
  stampName: string | null;
  isRunning: boolean;
  isFullscreen: boolean;
  generation: number;
  population: number;
  speed: number;
  onGridChange: () => void;
  onToggleRun: () => void;
  onStep: () => void;
  onClear: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
  onRotateStamp: () => void;
}

function getAgeColor(age: number, darkMode: boolean): string {
  if (darkMode) {
    if (age <= 1) return '#99F6E4';
    if (age <= 4) return '#2DD4BF';
    if (age <= 12) return '#14B8A6';
    if (age <= 32) return '#0D9488';
    return '#0F766E';
  }
  if (age <= 1) return '#2DD4BF';
  if (age <= 4) return '#0D9488';
  if (age <= 12) return '#0F766E';
  if (age <= 32) return '#115E59';
  return '#134E4A';
}

export function CanvasStage({
  engineRef,
  renderSignal,
  darkMode,
  showGrid,
  colorByAge,
  showTrails,
  tool,
  stampCells,
  stampName,
  isRunning,
  isFullscreen,
  generation,
  population,
  speed,
  onGridChange,
  onToggleRun,
  onStep,
  onClear,
  onSpeedChange,
  onToggleTheme,
  onToggleFullscreen,
  onRotateStamp,
}: CanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layoutRef = useRef({ cellSize: 12, offsetX: 0, offsetY: 0, width: 0, height: 0 });
  const hoverCellRef = useRef<{ x: number; y: number } | null>(null);
  const drawingRef = useRef<{ active: boolean; alive: boolean; lastX: number; lastY: number }>({
    active: false,
    alive: true,
    lastX: -1,
    lastY: -1,
  });

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(100, Math.floor(rect.width));
    const cssH = Math.max(100, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const engine = engineRef.current;
    const cols = engine.cols;
    const rows = engine.rows;

    const bgColor = darkMode ? '#0B0F17' : '#FFFFFF';
    const outerBg = darkMode ? '#070A10' : '#F1F5F9';
    const gridColor = darkMode ? 'rgba(148, 163, 184, 0.11)' : 'rgba(15, 23, 42, 0.08)';
    const borderColor = darkMode ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.16)';
    const solidCell = darkMode ? '#2DD4BF' : '#0F766E';

    // Fill outer backdrop
    ctx.fillStyle = outerBg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Compute best-fit square cell size
    const pad = isFullscreen ? 12 : 16;
    const availW = Math.max(1, cssW - pad * 2);
    const availH = Math.max(1, cssH - pad * 2);
    const cellSize = Math.max(3, Math.floor(Math.min(availW / cols, availH / rows)));
    const gridW = cellSize * cols;
    const gridH = cellSize * rows;
    const offsetX = Math.floor((cssW - gridW) / 2);
    const offsetY = Math.floor((cssH - gridH) / 2);

    layoutRef.current = { cellSize, offsetX, offsetY, width: gridW, height: gridH };

    // Board background
    ctx.fillStyle = bgColor;
    ctx.fillRect(offsetX, offsetY, gridW, gridH);

    // Trails of recently died cells
    if (showTrails) {
      const trails = engine.trails;
      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        const py = offsetY + y * cellSize;
        for (let x = 0; x < cols; x++) {
          const trail = trails[rowOff + x];
          if (trail > 0 && engine.cells[rowOff + x] === 0) {
            const alpha = (trail / 100) * (darkMode ? 0.28 : 0.16);
            ctx.fillStyle = darkMode
              ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
              : `rgba(13, 148, 136, ${alpha.toFixed(3)})`;
            ctx.fillRect(offsetX + x * cellSize, py, cellSize, cellSize);
          }
        }
      }
    }

    // Living cells
    const inset = cellSize >= 9 ? 1 : cellSize >= 5 ? 0.5 : 0;
    const drawDim = Math.max(1, cellSize - inset * 2);
    const cells = engine.cells;
    const ages = engine.ages;

    if (!colorByAge) {
      ctx.fillStyle = solidCell;
      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        const py = offsetY + y * cellSize + inset;
        for (let x = 0; x < cols; x++) {
          if (cells[rowOff + x] === 1) {
            ctx.fillRect(offsetX + x * cellSize + inset, py, drawDim, drawDim);
          }
        }
      }
    } else {
      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        const py = offsetY + y * cellSize + inset;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          if (cells[idx] === 1) {
            ctx.fillStyle = getAgeColor(ages[idx], darkMode);
            ctx.fillRect(offsetX + x * cellSize + inset, py, drawDim, drawDim);
          }
        }
      }
    }

    // Grid lines
    if (showGrid && cellSize >= 6) {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= cols; x++) {
        const px = offsetX + x * cellSize + 0.5;
        ctx.moveTo(px, offsetY);
        ctx.lineTo(px, offsetY + gridH);
      }
      for (let y = 0; y <= rows; y++) {
        const py = offsetY + y * cellSize + 0.5;
        ctx.moveTo(offsetX, py);
        ctx.lineTo(offsetX + gridW, py);
      }
      ctx.stroke();
    }

    // Outer frame border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(offsetX + 0.5, offsetY + 0.5, gridW - 1, gridH - 1);

    // Hover preview (stamp or draw cursor)
    const hover = hoverCellRef.current;
    if (hover) {
      if (tool === 'stamp' && stampCells && stampCells.length > 0) {
        ctx.fillStyle = darkMode ? 'rgba(94, 234, 212, 0.45)' : 'rgba(13, 148, 136, 0.42)';
        ctx.strokeStyle = darkMode ? '#5EEAD4' : '#0F766E';
        ctx.lineWidth = 1;
        for (const [px, py] of stampCells) {
          let gx = hover.x + px;
          let gy = hover.y + py;
          if (engine.wrapEdges) {
            gx = ((gx % cols) + cols) % cols;
            gy = ((gy % rows) + rows) % rows;
          } else if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) {
            continue;
          }
          const rx = offsetX + gx * cellSize + inset;
          const ry = offsetY + gy * cellSize + inset;
          ctx.fillRect(rx, ry, drawDim, drawDim);
          if (cellSize >= 8) {
            ctx.strokeRect(rx + 0.5, ry + 0.5, drawDim - 1, drawDim - 1);
          }
        }
      } else if (!drawingRef.current.active) {
        ctx.strokeStyle =
          tool === 'erase'
            ? darkMode
              ? 'rgba(248, 113, 113, 0.7)'
              : 'rgba(220, 38, 38, 0.65)'
            : darkMode
              ? 'rgba(94, 234, 212, 0.65)'
              : 'rgba(13, 148, 136, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          offsetX + hover.x * cellSize + 0.75,
          offsetY + hover.y * cellSize + 0.75,
          cellSize - 1.5,
          cellSize - 1.5
        );
      }
    }
  }, [engineRef, darkMode, showGrid, colorByAge, showTrails, tool, stampCells, isFullscreen]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, renderSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      drawCanvas();
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [drawCanvas]);

  const getCellFromPointer = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const { cellSize, offsetX, offsetY } = layoutRef.current;
    const engine = engineRef.current;
    const x = Math.floor((clientX - rect.left - offsetX) / cellSize);
    const y = Math.floor((clientY - rect.top - offsetY) / cellSize);
    if (x < 0 || x >= engine.cols || y < 0 || y >= engine.rows) return null;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    const cell = getCellFromPointer(e.clientX, e.clientY);
    if (!cell) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const engine = engineRef.current;
    if (tool === 'stamp' && stampCells && stampCells.length > 0 && e.button === 0) {
      engine.stampPattern(stampCells, cell.x, cell.y, false);
      onGridChange();
      drawCanvas();
      return;
    }

    const forceErase = e.button === 2 || tool === 'erase';
    const currentAlive = engine.cells[cell.y * engine.cols + cell.x] === 1;
    const targetAlive = forceErase ? false : !currentAlive;

    drawingRef.current = {
      active: true,
      alive: targetAlive,
      lastX: cell.x,
      lastY: cell.y,
    };

    if (engine.setCell(cell.x, cell.y, targetAlive)) {
      onGridChange();
      drawCanvas();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e.clientX, e.clientY);
    hoverCellRef.current = cell;

    if (drawingRef.current.active && cell) {
      const { lastX, lastY, alive } = drawingRef.current;
      if (cell.x !== lastX || cell.y !== lastY) {
        engineRef.current.drawLine(lastX, lastY, cell.x, cell.y, alive);
        drawingRef.current.lastX = cell.x;
        drawingRef.current.lastY = cell.y;
        onGridChange();
      }
    }
    drawCanvas();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawingRef.current.active) {
      drawingRef.current.active = false;
      onGridChange();
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerLeave = () => {
    hoverCellRef.current = null;
    if (!drawingRef.current.active) {
      drawCanvas();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 min-h-[380px] overflow-hidden select-none touch-none ${
        isFullscreen
          ? 'bg-[#070A10]'
          : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070A10]'
      }`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block ${
          tool === 'stamp'
            ? 'cursor-copy'
            : tool === 'erase'
              ? 'cursor-cell'
              : 'cursor-crosshair'
        }`}
      />

      {/* Stamp active hint bar */}
      {tool === 'stamp' && stampName && (
        <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-3 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-sm text-xs text-slate-700 dark:text-slate-200 backdrop-blur-sm">
          <span className="whitespace-nowrap">
            Stamping <strong className="font-semibold text-teal-700 dark:text-teal-300">{stampName}</strong>
          </span>
          <button
            type="button"
            onClick={onRotateStamp}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Rotate (R)
          </button>
        </div>
      )}

      {/* Fullscreen toggle shortcut on canvas corner when not fullscreen */}
      {!isFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Fullscreen (F)"
          aria-label="Enter fullscreen mode"
          className="absolute top-3 right-3 p-2 rounded-lg bg-white/90 hover:bg-white dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      )}

      {/* Floating bottom HUD in fullscreen mode */}
      {isFullscreen && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-lg backdrop-blur-md max-w-[95vw] overflow-x-auto">
          <button
            type="button"
            onClick={onToggleRun}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isRunning ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={onStep}
            title="Next step (→)"
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClear}
            title="Clear grid (C)"
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <div className="flex items-center gap-2 shrink-0 px-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">Speed</span>
            <input
              type="range"
              min={1}
              max={60}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="sim-slider w-24"
              aria-label="Speed in generations per second"
            />
            <span className="font-mono tabular-nums text-[11px] text-slate-700 dark:text-slate-200 w-9 text-right">
              {speed}/s
            </span>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <div className="hidden sm:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 px-1 whitespace-nowrap shrink-0">
            <span>Gen {generation.toLocaleString('en-US')}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>Pop {population.toLocaleString('en-US')}</span>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <button
            type="button"
            onClick={onToggleTheme}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      )}
    </div>
  );
}
