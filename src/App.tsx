import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Eraser,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Pencil,
  Play,
  Shuffle,
  SkipForward,
  Stamp,
  Sun,
  Trash2,
} from 'lucide-react';
import { CanvasStage, DrawTool } from './components/CanvasStage';
import { PatternPreview } from './components/PatternPreview';
import { PopulationChart } from './components/PopulationChart';
import { LifeEngine, SimStats } from './game/engine';
import {
  BUILTIN_PATTERNS,
  CATEGORY_LABELS,
  getPatternBounds,
  LifePattern,
  PatternCategory,
  rotatePatternCells,
  RULE_PRESETS,
} from './game/patterns';
import { generateStandaloneHtml } from './game/standaloneHtml';

type DeckTab = 'controls' | 'gallery' | 'rules';

const CUSTOM_PATTERNS_KEY = 'conway_simulator_custom_patterns_v1';
const LEGACY_CUSTOM_PATTERNS_KEY = 'vida_conway_custom_patterns_v1';
const THEME_STORAGE_KEY = 'vida_conway_theme_v1';

const GRID_PRESETS = [
  { cols: 32, rows: 20, label: '32×20' },
  { cols: 64, rows: 40, label: '64×40' },
  { cols: 96, rows: 60, label: '96×60' },
  { cols: 120, rows: 75, label: '120×75' },
];

function loadCustomPatterns(): LifePattern[] {
  try {
    const raw =
      localStorage.getItem(CUSTOM_PATTERNS_KEY) ??
      localStorage.getItem(LEGACY_CUSTOM_PATTERNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LifePattern =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Array.isArray(item.cells)
      )
      .map((item) => ({
        ...item,
        category: 'custom',
        period: item.period === 'Personalizado' ? 'Custom' : item.period,
        custom: true,
      }));
  } catch {
    return [];
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const engineRef = useRef<LifeEngine | null>(null);
  if (engineRef.current === null) {
    const engine = new LifeEngine(64, 40, true);
    const initial =
      BUILTIN_PATTERNS.find((p) => p.id === 'gosper-gun') ?? BUILTIN_PATTERNS[0];
    engine.loadCentered(initial.cells);
    engineRef.current = engine;
  }
  const safeEngineRef = engineRef as React.MutableRefObject<LifeEngine>;

  const [stats, setStats] = useState<SimStats>(() => safeEngineRef.current.getStats());
  const [renderSignal, setRenderSignal] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [speed, setSpeed] = useState(14);
  const [cols, setCols] = useState(64);
  const [rows, setRows] = useState(40);
  const [wrapEdges, setWrapEdges] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [colorByAge, setColorByAge] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [tool, setTool] = useState<DrawTool>('draw');
  const [activeTab, setActiveTab] = useState<DeckTab>('controls');
  const [selectedCategory, setSelectedCategory] = useState<'all' | PatternCategory>('all');
  const [ruleId, setRuleId] = useState('conway');
  const [stampPattern, setStampPattern] = useState<LifePattern>(BUILTIN_PATTERNS[0]);
  const [stampRotation, setStampRotation] = useState(0);
  const [customPatterns, setCustomPatterns] = useState<LifePattern[]>(loadCustomPatterns);
  const [newPatternName, setNewPatternName] = useState('');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const runningRef = useRef(isRunning);
  const speedRef = useRef(speed);
  runningRef.current = isRunning;
  speedRef.current = speed;

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const syncFromEngine = useCallback(() => {
    setStats(safeEngineRef.current.getStats());
    setRenderSignal((s) => s + 1);
  }, [safeEngineRef]);

  // Fixed-timestep simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 120);
      lastTime = now;

      if (runningRef.current) {
        const interval = 1000 / Math.max(1, speedRef.current);
        accumulator += dt;
        let stepsRun = 0;
        let latestStats: SimStats | null = null;

        while (accumulator >= interval && stepsRun < 4) {
          latestStats = safeEngineRef.current.step();
          accumulator -= interval;
          stepsRun++;
        }

        if (stepsRun > 0 && latestStats) {
          setStats(latestStats);
          setRenderSignal((s) => s + 1);
          if (latestStats.status === 'extinct' || latestStats.status === 'stable') {
            setIsRunning(false);
          }
        }
      } else {
        accumulator = 0;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeEngineRef]);

  const handleToggleRun = useCallback(() => {
    setIsRunning((prev) => !prev);
  }, []);

  const handleStep = useCallback(() => {
    setIsRunning(false);
    const next = safeEngineRef.current.step();
    setStats(next);
    setRenderSignal((s) => s + 1);
  }, [safeEngineRef]);

  const handleClear = useCallback(() => {
    setIsRunning(false);
    safeEngineRef.current.clear();
    syncFromEngine();
  }, [safeEngineRef, syncFromEngine]);

  const handleRandomize = useCallback(() => {
    safeEngineRef.current.randomize(0.24);
    syncFromEngine();
  }, [safeEngineRef, syncFromEngine]);

  const handleGridSize = useCallback(
    (newCols: number) => {
      const clampedCols = Math.max(24, Math.min(128, newCols));
      const newRows = Math.max(16, Math.round(clampedCols * 0.625));
      safeEngineRef.current.resize(clampedCols, newRows);
      setCols(clampedCols);
      setRows(newRows);
      syncFromEngine();
    },
    [safeEngineRef, syncFromEngine]
  );

  const handleToggleWrap = useCallback(() => {
    setWrapEdges((prev) => {
      const next = !prev;
      safeEngineRef.current.wrapEdges = next;
      setRenderSignal((s) => s + 1);
      return next;
    });
  }, [safeEngineRef]);

  const handleSelectRule = useCallback(
    (id: string) => {
      const preset = RULE_PRESETS.find((r) => r.id === id);
      if (!preset) return;
      safeEngineRef.current.setRule(preset.birth, preset.survive);
      setRuleId(preset.id);
    },
    [safeEngineRef]
  );

  const handleLoadPattern = useCallback(
    (pattern: LifePattern) => {
      setIsRunning(false);
      safeEngineRef.current.loadCentered(pattern.cells);
      syncFromEngine();
    },
    [safeEngineRef, syncFromEngine]
  );

  const handleUseStamp = useCallback((pattern: LifePattern) => {
    setStampPattern(pattern);
    setStampRotation(0);
    setTool('stamp');
  }, []);

  const handleRotateStamp = useCallback(() => {
    setStampRotation((r) => (r + 1) % 4);
  }, []);

  const handleSaveCustomPattern = useCallback(() => {
    const trimmed = newPatternName.trim();
    if (!trimmed) {
      setSaveFeedback('Enter a name to save your pattern.');
      return;
    }
    const cells = safeEngineRef.current.exportAliveCells();
    if (cells.length === 0) {
      setSaveFeedback('Draw at least one live cell before saving.');
      return;
    }
    const pattern: LifePattern = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      category: 'custom',
      period: 'Custom',
      description: `Custom pattern with ${cells.length.toLocaleString('en-US')} cells.`,
      cells,
      custom: true,
    };
    const nextList = [pattern, ...customPatterns];
    setCustomPatterns(nextList);
    setNewPatternName('');
    setSelectedCategory('custom');
    setSaveFeedback(`Saved “${trimmed}”.`);
    try {
      localStorage.setItem(CUSTOM_PATTERNS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage quota errors
    }
    window.setTimeout(() => setSaveFeedback(null), 2600);
  }, [customPatterns, newPatternName, safeEngineRef]);

  const handleDeleteCustomPattern = useCallback(
    (id: string) => {
      const nextList = customPatterns.filter((p) => p.id !== id);
      setCustomPatterns(nextList);
      try {
        localStorage.setItem(CUSTOM_PATTERNS_KEY, JSON.stringify(nextList));
      } catch {
        // ignore storage errors
      }
    },
    [customPatterns]
  );

  const handleToggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback keeps expanded CSS fullscreen active inside iframes
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore exit errors
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleExportHtml = useCallback(() => {
    const html = generateStandaloneHtml(customPatterns);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'conways-game-of-life-simulator.html';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [customPatterns]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep();
      } else if (e.key.toLowerCase() === 'r') {
        handleRotateStamp();
      } else if (e.key.toLowerCase() === 'c') {
        handleClear();
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((g) => !g);
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleRun, handleStep, handleRotateStamp, handleClear, handleToggleFullscreen]);

  const activeRule = useMemo(
    () => RULE_PRESETS.find((r) => r.id === ruleId) ?? RULE_PRESETS[0],
    [ruleId]
  );

  const rotatedStampCells = useMemo(
    () => rotatePatternCells(stampPattern.cells, stampRotation),
    [stampPattern, stampRotation]
  );

  const filteredPatterns = useMemo(() => {
    const all = [...BUILTIN_PATTERNS, ...customPatterns];
    if (selectedCategory === 'all') return all;
    return all.filter((p) => p.category === selectedCategory);
  }, [customPatterns, selectedCategory]);

  const statusLabel = isRunning
    ? 'Running'
    : stats.status === 'extinct'
      ? 'Extinct'
      : stats.status === 'stable'
        ? 'Stable'
        : 'Paused';

  return (
    <div
      className={`flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 ${
        isFullscreen ? 'fixed inset-0 z-50 h-screen' : 'min-h-screen lg:h-screen lg:overflow-hidden'
      }`}
    >
      {/* Top Bar */}
      {!isFullscreen && (
        <header className="h-14 shrink-0 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 truncate max-w-[55vw]">
            Conway´s Game of Life Simulator
          </h1>

          <div className="hidden lg:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <span>Gen {stats.generation.toLocaleString('en-US')}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span>Pop {stats.population.toLocaleString('en-US')}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span>{activeRule.notation}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="Fullscreen (F)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Fullscreen</span>
            </button>

            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export HTML</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Two-Zone Sandbox */}
      <main
        className={`flex-1 flex flex-col lg:flex-row min-h-0 ${
          isFullscreen ? 'p-0 gap-0' : 'p-3 sm:p-4 gap-4 lg:overflow-hidden'
        }`}
      >
        {/* Interactive Canvas Stage */}
        <CanvasStage
          engineRef={safeEngineRef}
          renderSignal={renderSignal}
          darkMode={darkMode}
          showGrid={showGrid}
          colorByAge={colorByAge}
          showTrails={showTrails}
          tool={tool}
          stampCells={rotatedStampCells}
          stampName={stampPattern.name}
          isRunning={isRunning}
          isFullscreen={isFullscreen}
          generation={stats.generation}
          population={stats.population}
          speed={speed}
          onGridChange={syncFromEngine}
          onToggleRun={handleToggleRun}
          onStep={handleStep}
          onClear={handleClear}
          onSpeedChange={setSpeed}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onToggleFullscreen={handleToggleFullscreen}
          onRotateStamp={handleRotateStamp}
        />

        {/* Right Control & Concept Deck */}
        {!isFullscreen && (
          <aside className="w-full lg:w-[360px] shrink-0 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden lg:min-h-0">
            {/* Segmented Tab Navigation */}
            <nav
              className="grid grid-cols-3 gap-1 p-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950/50 shrink-0"
              aria-label="Panel sections"
            >
              {(
                [
                  { id: 'controls', label: 'Controls' },
                  { id: 'gallery', label: 'Gallery' },
                  { id: 'rules', label: 'Rules' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto deck-scroll p-4 space-y-5">
              {activeTab === 'controls' && (
                <>
                  {/* Playback Controls */}
                  <section className="space-y-2 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="grid grid-cols-[1.45fr_1fr] gap-2">
                      <button
                        type="button"
                        onClick={handleToggleRun}
                        className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {isRunning ? 'Pause' : 'Play'}
                      </button>

                      <button
                        type="button"
                        onClick={handleStep}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SkipForward className="w-4 h-4" />
                        Step
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleRandomize}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Randomize
                      </button>

                      <button
                        type="button"
                        onClick={handleClear}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:bg-slate-800/70 dark:hover:bg-red-950/50 dark:hover:text-red-300 dark:hover:border-red-900 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    </div>
                  </section>

                  {/* Drawing Tool */}
                  <section className="space-y-2.5 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Drawing tool
                    </h2>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950/60">
                      {(
                        [
                          { id: 'draw', label: 'Draw', Icon: Pencil },
                          { id: 'erase', label: 'Erase', Icon: Eraser },
                          { id: 'stamp', label: 'Stamp', Icon: Stamp },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setTool(id)}
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            tool === id
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>
                    {tool === 'stamp' && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Active pattern:{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {stampPattern.name}
                        </span>
                        . Press{' '}
                        <kbd className="font-mono px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">
                          R
                        </kbd>{' '}
                        to rotate.
                      </p>
                    )}
                  </section>

                  {/* Speed & Grid Size Sliders */}
                  <section className="space-y-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label
                          htmlFor="speed-slider"
                          className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Speed
                        </label>
                        <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          {speed} gen/s
                        </span>
                      </div>
                      <input
                        id="speed-slider"
                        type="range"
                        min={1}
                        max={60}
                        value={speed}
                        onChange={(e) => setSpeed(Number(e.target.value))}
                        className="sim-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label
                          htmlFor="grid-slider"
                          className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Grid size
                        </label>
                        <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          {cols} × {rows}
                        </span>
                      </div>
                      <input
                        id="grid-slider"
                        type="range"
                        min={24}
                        max={128}
                        step={4}
                        value={cols}
                        onChange={(e) => handleGridSize(Number(e.target.value))}
                        className="sim-slider"
                      />
                      <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                        {GRID_PRESETS.map((preset) => (
                          <button
                            key={preset.cols}
                            type="button"
                            onClick={() => handleGridSize(preset.cols)}
                            className={`py-1.5 rounded-md text-[11px] font-mono tabular-nums font-medium border transition-colors cursor-pointer ${
                              cols === preset.cols
                                ? 'border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Visual & Boundary Toggles */}
                  <section className="space-y-1 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Display & boundaries
                    </h2>
                    <ToggleRow
                      label="Wrap-around edges"
                      checked={wrapEdges}
                      onToggle={handleToggleWrap}
                    />
                    <ToggleRow
                      label="Show grid lines"
                      checked={showGrid}
                      onToggle={() => setShowGrid((v) => !v)}
                    />
                    <ToggleRow
                      label="Color by cell age"
                      checked={colorByAge}
                      onToggle={() => setColorByAge((v) => !v)}
                    />
                    <ToggleRow
                      label="Activity trail"
                      checked={showTrails}
                      onToggle={() => setShowTrails((v) => !v)}
                    />
                  </section>

                  {/* Real-time Population Statistics */}
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Real-time statistics
                      </h2>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {statusLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-2">
                      <StatItem
                        label="Generation"
                        value={stats.generation.toLocaleString('en-US')}
                        large
                      />
                      <StatItem
                        label="Live population"
                        value={stats.population.toLocaleString('en-US')}
                        large
                      />
                      <StatItem
                        label="Peak population"
                        value={stats.peakPopulation.toLocaleString('en-US')}
                      />
                      <StatItem
                        label="Density"
                        value={`${stats.density.toFixed(1)}%`}
                      />
                      <StatItem
                        label="Births"
                        value={`+${stats.births.toLocaleString('en-US')}`}
                      />
                      <StatItem
                        label="Deaths"
                        value={`-${stats.deaths.toLocaleString('en-US')}`}
                      />
                    </div>

                    <PopulationChart
                      history={stats.history}
                      peakPopulation={stats.peakPopulation}
                    />
                  </section>
                </>
              )}

              {activeTab === 'gallery' && (
                <div className="space-y-4">
                  {/* Save Current Drawing */}
                  <div className="space-y-2 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Save current pattern
                    </h2>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newPatternName}
                        onChange={(e) => setNewPatternName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveCustomPattern();
                        }}
                        placeholder="Pattern name..."
                        maxLength={36}
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCustomPattern}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                    {saveFeedback && (
                      <p className="text-xs text-teal-700 dark:text-teal-300">{saveFeedback}</p>
                    )}
                  </div>

                  {/* Category Filter Buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(CATEGORY_LABELS) as Array<'all' | PatternCategory>).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                            selectedCategory === cat
                              ? 'border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {CATEGORY_LABELS[cat]}
                        </button>
                      )
                    )}
                  </div>

                  {/* Pattern Catalog List */}
                  {filteredPatterns.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                      No saved patterns in this category yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredPatterns.map((pattern) => {
                        const bounds = getPatternBounds(pattern.cells);
                        return (
                          <article
                            key={pattern.id}
                            className="flex gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40"
                          >
                            <PatternPreview
                              cells={pattern.cells}
                              className="w-16 h-16 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                {pattern.name}
                              </h3>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span>{CATEGORY_LABELS[pattern.category]}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {bounds.width}×{bounds.height}
                                </span>
                                {pattern.period && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{pattern.period}</span>
                                  </>
                                )}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                                {pattern.description}
                              </p>
                              <div className="flex items-center gap-1.5 mt-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleLoadPattern(pattern)}
                                  className="px-2.5 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  Load
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUseStamp(pattern)}
                                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                                >
                                  Stamp
                                </button>
                                {pattern.custom && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCustomPattern(pattern.id)}
                                    aria-label={`Delete ${pattern.name}`}
                                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-200 dark:text-slate-400 dark:hover:text-red-300 dark:hover:border-red-900 transition-colors cursor-pointer ml-auto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rules' && (
                <div className="space-y-5">
                  <section className="space-y-2 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Automaton rule presets
                    </h2>
                    {RULE_PRESETS.map((rule) => (
                      <button
                        key={rule.id}
                        type="button"
                        onClick={() => handleSelectRule(rule.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          ruleId === rule.id
                            ? 'border-teal-600 dark:border-teal-400 bg-teal-50/70 dark:bg-teal-950/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {rule.name}
                          </span>
                          <span className="font-mono text-xs text-teal-700 dark:text-teal-300">
                            {rule.notation}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {rule.description}
                        </p>
                      </button>
                    ))}
                  </section>

                  <section className="space-y-2 pb-5 border-b border-slate-200/80 dark:border-slate-800">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      How the Game of Life works
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every cell on the grid interacts with its 8 surrounding neighbors. Under John
                      Conway&apos;s classic rules (B3/S23):
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <li>
                        <strong className="text-slate-900 dark:text-slate-100">Birth:</strong> a
                        dead cell comes alive with exactly 3 live neighbors.
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-slate-100">Survival:</strong> a
                        live cell stays alive with 2 or 3 live neighbors.
                      </li>
                      <li>
                        <strong className="text-slate-900 dark:text-slate-100">Death:</strong> with
                        fewer than 2 (isolation) or more than 3 (overpopulation), it dies.
                      </li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Keyboard shortcuts
                    </h2>
                    <ShortcutRow label="Play or pause" shortcut="Space" />
                    <ShortcutRow label="Advance one generation" shortcut="→" />
                    <ShortcutRow label="Rotate stamp pattern" shortcut="R" />
                    <ShortcutRow label="Clear grid" shortcut="C" />
                    <ShortcutRow label="Toggle grid lines" shortcut="G" />
                    <ShortcutRow label="Toggle fullscreen" shortcut="F" />
                  </section>
                </div>
              )}
            </div>
          </aside>
        )}
      </main>

      {!isFullscreen && (
        <footer className="shrink-0 px-4 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          2027 - Created by Lisandro Carnielli, MD
        </footer>
      )}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      className="flex items-center justify-between py-1.5 cursor-pointer select-none"
    >
      <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
          checked ? 'bg-teal-700 dark:bg-teal-400' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white dark:bg-slate-950 transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function StatItem({
  label,
  value,
  large = false,
}: {
  label: string;
  value: string;
  large?: boolean;
}) {
  return (
    <div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400">{label}</div>
      <div
        className={`font-mono tabular-nums font-semibold tracking-tight text-slate-900 dark:text-slate-50 ${
          large ? 'text-xl' : 'text-sm mt-0.5'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function ShortcutRow({ label, shortcut }: { label: string; shortcut: string }) {
  return (
    <div className="flex items-center justify-between py-1 text-xs text-slate-600 dark:text-slate-300">
      <span>{label}</span>
      <kbd className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
        {shortcut}
      </kbd>
    </div>
  );
}
