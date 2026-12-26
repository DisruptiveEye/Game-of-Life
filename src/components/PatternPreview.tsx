import { CellCoord, getPatternBounds } from '../game/patterns';

interface PatternPreviewProps {
  cells: ReadonlyArray<CellCoord>;
  className?: string;
}

export function PatternPreview({ cells, className = '' }: PatternPreviewProps) {
  const { width, height } = getPatternBounds(cells);
  const safeW = Math.max(width, 3);
  const safeH = Math.max(height, 3);
  const pad = Math.max(1, Math.round(Math.max(safeW, safeH) * 0.14));
  const viewW = safeW + pad * 2;
  const viewH = safeH + pad * 2;
  const offsetX = pad + (safeW - width) / 2;
  const offsetY = pad + (safeH - height) / 2;
  const gap = Math.max(safeW, safeH) > 20 ? 0.08 : 0.12;

  return (
    <div
      className={`flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full h-full p-1.5"
        preserveAspectRatio="xMidYMid meet"
      >
        {cells.map(([x, y], index) => (
          <rect
            key={`${x}-${y}-${index}`}
            x={offsetX + x + gap / 2}
            y={offsetY + y + gap / 2}
            width={1 - gap}
            height={1 - gap}
            rx={0.18}
            className="fill-teal-700 dark:fill-teal-400"
          />
        ))}
      </svg>
    </div>
  );
}
