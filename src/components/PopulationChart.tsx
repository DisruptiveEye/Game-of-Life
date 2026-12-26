interface PopulationChartProps {
  history: number[];
  peakPopulation: number;
}

export function PopulationChart({ history, peakPopulation }: PopulationChartProps) {
  const width = 300;
  const height = 84;
  const padTop = 8;
  const padBottom = 6;
  const innerH = height - padTop - padBottom;

  const data = history.length > 1 ? history : [history[0] ?? 0, history[0] ?? 0];
  const maxVal = Math.max(peakPopulation, ...data, 10);

  const points = data.map((value, idx) => {
    const x = (idx / Math.max(data.length - 1, 1)) * width;
    const y = padTop + innerH - (value / maxVal) * innerH;
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const lastPoint = points[points.length - 1];
  const midY = padTop + innerH * 0.5;

  return (
    <div className="pt-2">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
        <span>Population history</span>
        <span className="font-mono tabular-nums">Peak: {maxVal.toLocaleString('en-US')}</span>
      </div>
      <div className="rounded-lg bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-2 pt-1.5 pb-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[76px] overflow-visible"
          role="img"
          aria-label="Population evolution chart"
        >
          <defs>
            <linearGradient id="life-pop-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <line
            x1="0"
            y1={padTop}
            x2={width}
            y2={padTop}
            className="stroke-slate-300/70 dark:stroke-slate-700/70"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={midY}
            x2={width}
            y2={midY}
            className="stroke-slate-300/50 dark:stroke-slate-800"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          <path
            d={areaPath}
            fill="url(#life-pop-area)"
            className="text-teal-600 dark:text-teal-400"
          />
          <path
            d={linePath}
            fill="none"
            className="stroke-teal-700 dark:stroke-teal-400"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {lastPoint && (
            <circle
              cx={lastPoint[0]}
              cy={lastPoint[1]}
              r="3"
              className="fill-teal-700 dark:fill-teal-300"
            />
          )}
        </svg>
      </div>
    </div>
  );
}
