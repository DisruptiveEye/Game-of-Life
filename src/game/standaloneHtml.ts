import { BUILTIN_PATTERNS, LifePattern, RULE_PRESETS } from './patterns';

export function generateStandaloneHtml(customPatterns: LifePattern[] = []): string {
  const allPatternsJson = JSON.stringify(
    [...BUILTIN_PATTERNS, ...customPatterns].map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      period: p.period || '',
      description: p.description,
      cells: p.cells,
      custom: Boolean(p.custom),
    }))
  ).replace(/</g, '\\u003c');

  const rulesJson = JSON.stringify(RULE_PRESETS).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Conway´s Game of Life Simulator</title>
  <style>
    :root {
      --bg: #f8fafc;
      --bg-canvas-outer: #f1f5f9;
      --bg-canvas: #ffffff;
      --surface: #ffffff;
      --surface-muted: #f1f5f9;
      --border: #e2e8f0;
      --border-strong: #cbd5e1;
      --text: #0f172a;
      --text-muted: #475569;
      --text-subtle: #64748b;
      --accent: #0f766e;
      --accent-hover: #115e59;
      --accent-text: #ffffff;
      --accent-soft: rgba(13, 148, 136, 0.12);
      --cell-solid: #0f766e;
      --grid-line: rgba(15, 23, 42, 0.08);
      --grid-border: rgba(15, 23, 42, 0.16);
      --danger: #dc2626;
      --danger-soft: rgba(220, 38, 38, 0.1);
      --shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
      --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    html.dark {
      --bg: #0b0f17;
      --bg-canvas-outer: #070a10;
      --bg-canvas: #0b0f17;
      --surface: #111827;
      --surface-muted: #1e293b;
      --border: #1f2937;
      --border-strong: #334155;
      --text: #f1f5f9;
      --text-muted: #cbd5e1;
      --text-subtle: #94a3b8;
      --accent: #2dd4bf;
      --accent-hover: #5eead4;
      --accent-text: #042f2e;
      --accent-soft: rgba(45, 212, 191, 0.14);
      --cell-solid: #2dd4bf;
      --grid-line: rgba(148, 163, 184, 0.11);
      --grid-border: rgba(148, 163, 184, 0.24);
      --danger: #f87171;
      --danger-soft: rgba(248, 113, 113, 0.14);
      --shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
    }

    .app {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }

    .header {
      height: 56px;
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
    }

    .brand {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
      white-space: nowrap;
      margin: 0;
    }

    .header-meta {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 13px;
      color: var(--text-subtle);
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .main {
      flex: 1;
      display: flex;
      gap: 16px;
      padding: 16px;
      min-height: 0;
      overflow: hidden;
    }

    .stage-wrap {
      position: relative;
      flex: 1;
      min-width: 0;
      min-height: 320px;
      background: var(--bg-canvas-outer);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      user-select: none;
      touch-action: none;
    }

    canvas {
      display: block;
      width: 100%;
      height: 100%;
      cursor: crosshair;
    }

    canvas.tool-erase { cursor: cell; }
    canvas.tool-stamp { cursor: copy; }

    .stamp-banner {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      display: none;
      align-items: center;
      gap: 10px;
      padding: 7px 12px;
      border-radius: 10px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      box-shadow: var(--shadow);
      font-size: 12px;
      z-index: 5;
      white-space: nowrap;
    }
    .stamp-banner.visible { display: flex; }

    .fs-corner {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 4;
    }

    .fs-hud {
      position: absolute;
      bottom: 16px;
      left: 50%;
      transform: translateX(-50%);
      display: none;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      box-shadow: var(--shadow);
      z-index: 10;
      max-width: 95vw;
      overflow-x: auto;
    }

    .app.fullscreen .header,
    .app.fullscreen .deck,
    .app.fullscreen .footer {
      display: none;
    }
    .app.fullscreen .main {
      padding: 0;
      gap: 0;
    }
    .app.fullscreen .stage-wrap {
      border: none;
      border-radius: 0;
      height: 100vh;
    }
    .app.fullscreen .fs-corner { display: none; }
    .app.fullscreen .fs-hud { display: flex; }

    .deck {
      width: 356px;
      flex-shrink: 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }

    .tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 6px;
      border-bottom: 1px solid var(--border);
      background: var(--surface-muted);
      flex-shrink: 0;
    }

    .tab-btn {
      border: none;
      background: transparent;
      color: var(--text-subtle);
      font-family: var(--font-sans);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 150ms, color 150ms;
    }
    .tab-btn:hover { color: var(--text); }
    .tab-btn.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
    }

    .tab-panel {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: none;
    }
    .tab-panel.active { display: block; }

    .section {
      padding-bottom: 16px;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--border);
    }
    .section:last-child {
      padding-bottom: 0;
      margin-bottom: 0;
      border-bottom: none;
    }

    .section-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-subtle);
      margin: 0 0 10px 0;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--text);
      font-family: var(--font-sans);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      transition: background 150ms, border-color 150ms, color 150ms;
    }
    .btn:hover { background: var(--surface-muted); }
    .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-text);
      font-weight: 600;
    }
    .btn-primary:hover {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }

    .btn-sm {
      padding: 6px 10px;
      font-size: 12px;
      border-radius: 7px;
    }

    .btn-danger:hover {
      background: var(--danger-soft);
      color: var(--danger);
      border-color: var(--danger);
    }

    .play-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 8px;
      margin-bottom: 8px;
    }
    .action-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .segmented {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      background: var(--surface-muted);
      border-radius: 9px;
    }
    .seg-btn {
      border: none;
      background: transparent;
      color: var(--text-subtle);
      font-family: var(--font-sans);
      font-size: 12px;
      font-weight: 600;
      padding: 7px 6px;
      border-radius: 6px;
      cursor: pointer;
      white-space: nowrap;
    }
    .seg-btn.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
    }

    .slider-row {
      margin-bottom: 14px;
    }
    .slider-row:last-child { margin-bottom: 0; }
    .slider-label {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      margin-bottom: 6px;
    }
    .slider-val {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-size: 12px;
      color: var(--text-subtle);
    }

    input[type="range"] {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 4px;
      border-radius: 999px;
      background: var(--border-strong);
      outline: none;
      cursor: pointer;
    }
    input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--accent);
      border: 2px solid var(--surface);
    }

    .size-presets {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-top: 8px;
    }
    .preset-btn {
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text-muted);
      font-size: 11px;
      font-weight: 600;
      padding: 5px 4px;
      border-radius: 6px;
      cursor: pointer;
    }
    .preset-btn.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 0;
      font-size: 13px;
      cursor: pointer;
    }
    .toggle-switch {
      position: relative;
      width: 36px;
      height: 20px;
      border-radius: 999px;
      background: var(--border-strong);
      border: none;
      cursor: pointer;
      transition: background 150ms;
      flex-shrink: 0;
    }
    .toggle-switch[aria-checked="true"] { background: var(--accent); }
    .toggle-switch::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #ffffff;
      transition: transform 150ms;
    }
    .toggle-switch[aria-checked="true"]::after {
      transform: translateX(16px);
    }

    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 14px;
      margin-bottom: 12px;
    }
    .stat-label {
      font-size: 11px;
      color: var(--text-subtle);
      margin-bottom: 2px;
    }
    .stat-val {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .stat-val-sm {
      font-size: 14px;
    }

    .chart-box {
      background: var(--bg-canvas-outer);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 8px 4px 8px;
    }
    .chart-head {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: var(--text-subtle);
      margin-bottom: 6px;
    }

    .cat-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .cat-btn {
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-subtle);
      font-size: 12px;
      font-weight: 500;
      padding: 5px 9px;
      border-radius: 7px;
      cursor: pointer;
    }
    .cat-btn.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }

    .save-row {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
    }
    .text-input {
      flex: 1;
      min-width: 0;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      font-size: 13px;
    }

    .pattern-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pattern-item {
      display: flex;
      gap: 12px;
      padding: 10px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
    }
    .pattern-thumb {
      width: 64px;
      height: 64px;
      border-radius: 7px;
      background: var(--surface-muted);
      border: 1px solid var(--border);
      flex-shrink: 0;
      padding: 6px;
    }
    .pattern-body {
      flex: 1;
      min-width: 0;
    }
    .pattern-name {
      font-size: 13px;
      font-weight: 600;
      margin: 0 0 2px 0;
    }
    .pattern-meta {
      font-size: 11px;
      color: var(--text-subtle);
      margin-bottom: 5px;
    }
    .pattern-desc {
      font-size: 12px;
      color: var(--text-muted);
      line-height: 1.4;
      margin: 0 0 8px 0;
    }
    .pattern-actions {
      display: flex;
      gap: 6px;
    }

    .rule-item {
      width: 100%;
      text-align: left;
      padding: 10px 12px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      cursor: pointer;
      margin-bottom: 8px;
    }
    .rule-item.active {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .rule-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .rule-code {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--accent);
    }
    .rule-desc {
      font-size: 12px;
      color: var(--text-subtle);
      line-height: 1.4;
    }

    .shortcut-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 0;
      font-size: 13px;
      color: var(--text-muted);
    }
    kbd {
      font-family: var(--font-mono);
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 5px;
      background: var(--surface-muted);
      border: 1px solid var(--border-strong);
      color: var(--text);
    }

    .divider-v {
      width: 1px;
      height: 20px;
      background: var(--border-strong);
      flex-shrink: 0;
    }

    .footer {
      flex-shrink: 0;
      padding: 10px 16px;
      text-align: center;
      font-size: 12px;
      color: var(--text-subtle);
      background: var(--surface);
      border-top: 1px solid var(--border);
    }

    @media (max-width: 960px) {
      .app {
        height: auto;
        min-height: 100vh;
        overflow: visible;
      }
      .main {
        flex-direction: column;
        overflow: visible;
      }
      .stage-wrap {
        height: 56vh;
        min-height: 320px;
      }
      .deck {
        width: 100%;
        height: auto;
        overflow: visible;
      }
      .header-meta { display: none; }
    }
  </style>
</head>
<body>
  <div class="app" id="app">
    <header class="header">
      <h1 class="brand">Conway´s Game of Life Simulator</h1>
      <div class="header-meta">
        <span id="hdr-gen">Gen 0</span>
        <span>·</span>
        <span id="hdr-pop">Pop 0</span>
        <span>·</span>
        <span id="hdr-rule">B3/S23</span>
      </div>
      <div class="header-actions">
        <button class="btn btn-sm" id="btn-theme" type="button">Light mode</button>
        <button class="btn btn-sm" id="btn-fs" type="button">Fullscreen</button>
      </div>
    </header>

    <main class="main">
      <section class="stage-wrap" id="stage-wrap">
        <canvas id="canvas"></canvas>

        <div class="stamp-banner" id="stamp-banner">
          <span>Stamping <strong id="stamp-name"></strong></span>
          <button class="btn btn-sm" id="btn-rotate" type="button">Rotate (R)</button>
        </div>

        <button class="btn btn-sm fs-corner" id="btn-fs-corner" type="button">Fullscreen</button>

        <div class="fs-hud">
          <button class="btn btn-primary btn-sm" id="fs-play" type="button">Play</button>
          <button class="btn btn-sm" id="fs-step" type="button">Step</button>
          <button class="btn btn-sm" id="fs-clear" type="button">Clear</button>
          <div class="divider-v"></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;white-space:nowrap;">
            <span>Speed</span>
            <input type="range" id="fs-speed" min="1" max="60" value="14" style="width:92px;" />
            <span id="fs-speed-val" style="font-family:var(--font-mono);width:32px;text-align:right;">14/s</span>
          </label>
          <div class="divider-v"></div>
          <span id="fs-stats" style="font-family:var(--font-mono);font-size:12px;white-space:nowrap;">Gen 0 · Pop 0</span>
          <div class="divider-v"></div>
          <button class="btn btn-sm" id="fs-theme" type="button">Light</button>
          <button class="btn btn-sm" id="fs-exit" type="button">Exit</button>
        </div>
      </section>

      <aside class="deck">
        <nav class="tabs" role="tablist">
          <button class="tab-btn active" data-tab="controls" type="button">Controls</button>
          <button class="tab-btn" data-tab="gallery" type="button">Gallery</button>
          <button class="tab-btn" data-tab="rules" type="button">Rules</button>
        </nav>

        <div class="tab-panel active" id="panel-controls">
          <div class="section">
            <div class="play-grid">
              <button class="btn btn-primary" id="btn-play" type="button">Play</button>
              <button class="btn" id="btn-step" type="button">Step</button>
            </div>
            <div class="action-grid">
              <button class="btn" id="btn-random" type="button">Randomize</button>
              <button class="btn btn-danger" id="btn-clear" type="button">Clear</button>
            </div>
          </div>

          <div class="section">
            <p class="section-title">Drawing tool</p>
            <div class="segmented">
              <button class="seg-btn active" data-tool="draw" type="button">Draw</button>
              <button class="seg-btn" data-tool="erase" type="button">Erase</button>
              <button class="seg-btn" data-tool="stamp" type="button">Stamp</button>
            </div>
          </div>

          <div class="section">
            <div class="slider-row">
              <div class="slider-label">
                <label for="input-speed">Speed</label>
                <span class="slider-val" id="val-speed">14 gen/s</span>
              </div>
              <input id="input-speed" type="range" min="1" max="60" value="14" />
            </div>

            <div class="slider-row">
              <div class="slider-label">
                <label for="input-size">Grid size</label>
                <span class="slider-val" id="val-size">64 × 40</span>
              </div>
              <input id="input-size" type="range" min="24" max="128" step="4" value="64" />
              <div class="size-presets">
                <button class="preset-btn" data-cols="32" type="button">32×20</button>
                <button class="preset-btn active" data-cols="64" type="button">64×40</button>
                <button class="preset-btn" data-cols="96" type="button">96×60</button>
                <button class="preset-btn" data-cols="120" type="button">120×75</button>
              </div>
            </div>
          </div>

          <div class="section">
            <p class="section-title">Display & boundaries</p>
            <div class="toggle-row" id="row-wrap">
              <span>Wrap-around edges</span>
              <button class="toggle-switch" id="tog-wrap" type="button" role="switch" aria-checked="true"></button>
            </div>
            <div class="toggle-row" id="row-grid">
              <span>Show grid lines</span>
              <button class="toggle-switch" id="tog-grid" type="button" role="switch" aria-checked="true"></button>
            </div>
            <div class="toggle-row" id="row-age">
              <span>Color by cell age</span>
              <button class="toggle-switch" id="tog-age" type="button" role="switch" aria-checked="true"></button>
            </div>
            <div class="toggle-row" id="row-trails">
              <span>Activity trail</span>
              <button class="toggle-switch" id="tog-trails" type="button" role="switch" aria-checked="true"></button>
            </div>
          </div>

          <div class="section">
            <p class="section-title">Real-time statistics</p>
            <div class="stats-grid">
              <div>
                <div class="stat-label">Generation</div>
                <div class="stat-val" id="stat-gen">0</div>
              </div>
              <div>
                <div class="stat-label">Live population</div>
                <div class="stat-val" id="stat-pop">0</div>
              </div>
              <div>
                <div class="stat-label">Peak population</div>
                <div class="stat-val stat-val-sm" id="stat-peak">0</div>
              </div>
              <div>
                <div class="stat-label">Density</div>
                <div class="stat-val stat-val-sm" id="stat-density">0.0%</div>
              </div>
              <div>
                <div class="stat-label">Births</div>
                <div class="stat-val stat-val-sm" id="stat-births">+0</div>
              </div>
              <div>
                <div class="stat-label">Deaths</div>
                <div class="stat-val stat-val-sm" id="stat-deaths">-0</div>
              </div>
            </div>
            <div class="chart-head">
              <span>Population history</span>
              <span id="stat-status">Paused</span>
            </div>
            <div class="chart-box">
              <svg id="pop-chart" viewBox="0 0 300 78" width="100%" height="72" aria-label="Population evolution chart">
                <line x1="0" y1="8" x2="300" y2="8" stroke="var(--border-strong)" stroke-dasharray="3 3" stroke-width="1" />
                <path id="chart-area" fill="var(--accent-soft)" d=""></path>
                <path id="chart-line" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d=""></path>
                <circle id="chart-dot" cx="0" cy="70" r="3" fill="var(--accent)"></circle>
              </svg>
            </div>
          </div>
        </div>

        <div class="tab-panel" id="panel-gallery">
          <div class="save-row">
            <input class="text-input" id="custom-name" type="text" placeholder="Pattern name..." maxlength="36" />
            <button class="btn btn-primary btn-sm" id="btn-save-pattern" type="button">Save</button>
          </div>
          <div class="cat-bar" id="cat-bar"></div>
          <div class="pattern-list" id="pattern-list"></div>
        </div>

        <div class="tab-panel" id="panel-rules">
          <div class="section">
            <p class="section-title">Automaton rule presets</p>
            <div id="rules-list"></div>
          </div>
          <div class="section">
            <p class="section-title">How it works</p>
            <p style="font-size:13px;color:var(--text-muted);line-height:1.55;margin:0;">
              Every generation, each cell checks its 8 neighbors. Under classic Conway rules (B3/S23), a dead cell is born with exactly 3 live neighbors; a live cell survives with 2 or 3, and otherwise dies from isolation or overpopulation.
            </p>
          </div>
          <div class="section">
            <p class="section-title">Keyboard shortcuts</p>
            <div class="shortcut-row"><span>Play or pause</span><kbd>Space</kbd></div>
            <div class="shortcut-row"><span>Advance one generation</span><kbd>→</kbd></div>
            <div class="shortcut-row"><span>Rotate stamp pattern</span><kbd>R</kbd></div>
            <div class="shortcut-row"><span>Clear grid</span><kbd>C</kbd></div>
            <div class="shortcut-row"><span>Toggle grid lines</span><kbd>G</kbd></div>
            <div class="shortcut-row"><span>Toggle fullscreen</span><kbd>F</kbd></div>
          </div>
        </div>
      </aside>
    </main>

    <footer class="footer">2027 - Created by Lisandro Carnielli, MD</footer>
  </div>

  <script>
    (function () {
      const PATTERNS = ${allPatternsJson};
      const RULES = ${rulesJson};
      const CATEGORY_LABELS = {
        all: 'All',
        spaceships: 'Spaceships',
        oscillators: 'Oscillators',
        'still-lifes': 'Still Lifes',
        guns: 'Guns',
        methuselahs: 'Methuselahs',
        custom: 'My Patterns'
      };

      const STORAGE_CUSTOM = 'conway_simulator_custom_patterns_v1';
      const STORAGE_THEME = 'conway_theme_v1';

      let customPatterns = [];
      try {
        const saved = localStorage.getItem(STORAGE_CUSTOM);
        if (saved) customPatterns = JSON.parse(saved);
      } catch (_) {}

      const builtinIds = new Set(PATTERNS.map((p) => p.id));
      const allPatterns = () => [...PATTERNS, ...customPatterns.filter((p) => !builtinIds.has(p.id))];

      function getBounds(cells) {
        if (!cells.length) return { w: 0, h: 0 };
        let maxX = 0, maxY = 0;
        for (const [x, y] of cells) {
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        return { w: maxX + 1, h: maxY + 1 };
      }

      function normalizeCells(cells) {
        if (!cells.length) return [];
        let minX = Infinity, minY = Infinity;
        for (const [x, y] of cells) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
        }
        return cells.map(([x, y]) => [x - minX, y - minY]);
      }

      function rotateCells(cells, steps) {
        let cur = cells.map(([x, y]) => [x, y]);
        const s = ((steps % 4) + 4) % 4;
        for (let i = 0; i < s; i++) {
          const { h } = getBounds(cur);
          cur = cur.map(([x, y]) => [h - 1 - y, x]);
        }
        return normalizeCells(cur);
      }

      const state = {
        cols: 64,
        rows: 40,
        wrap: true,
        showGrid: true,
        colorByAge: true,
        showTrails: true,
        dark: true,
        running: false,
        speed: 14,
        tool: 'draw',
        category: 'all',
        ruleId: 'conway',
        stampPattern: PATTERNS[0],
        stampRot: 0,
        fullscreen: false,
        generation: 0,
        population: 0,
        peak: 0,
        births: 0,
        deaths: 0,
        status: 'active',
        history: [0]
      };

      let cells = new Uint8Array(state.cols * state.rows);
      let nextCells = new Uint8Array(state.cols * state.rows);
      let ages = new Uint16Array(state.cols * state.rows);
      let trails = new Uint8Array(state.cols * state.rows);
      let birthMask = new Uint8Array(9);
      let surviveMask = new Uint8Array(9);

      function applyRule(ruleId) {
        const r = RULES.find((x) => x.id === ruleId) || RULES[0];
        state.ruleId = r.id;
        birthMask.fill(0);
        surviveMask.fill(0);
        r.birth.forEach((n) => (birthMask[n] = 1));
        r.survive.forEach((n) => (surviveMask[n] = 1));
        document.getElementById('hdr-rule').textContent = r.notation;
        renderRules();
      }

      function pushHistory() {
        if (state.history.length >= 160) state.history.shift();
        state.history.push(state.population);
      }

      function recount(keepPeak) {
        let c = 0;
        for (let i = 0; i < cells.length; i++) c += cells[i];
        state.population = c;
        if (!keepPeak || c > state.peak) state.peak = c;
        state.status = c === 0 ? 'extinct' : 'active';
        pushHistory();
      }

      function clearGrid() {
        cells.fill(0);
        nextCells.fill(0);
        ages.fill(0);
        trails.fill(0);
        state.generation = 0;
        state.population = 0;
        state.peak = 0;
        state.births = 0;
        state.deaths = 0;
        state.status = 'extinct';
        state.history = [0];
        state.running = false;
        updateUI();
        draw();
      }

      function randomizeGrid() {
        cells.fill(0);
        ages.fill(0);
        trails.fill(0);
        let c = 0;
        for (let i = 0; i < cells.length; i++) {
          if (Math.random() < 0.24) {
            cells[i] = 1;
            ages[i] = 1;
            c++;
          }
        }
        state.generation = 0;
        state.births = 0;
        state.deaths = 0;
        state.population = c;
        state.peak = c;
        state.status = c > 0 ? 'active' : 'extinct';
        state.history = [c];
        updateUI();
        draw();
      }

      function resizeGrid(newCols) {
        const newRows = Math.max(16, Math.round(newCols * 0.625));
        if (newCols === state.cols && newRows === state.rows) return;
        const nCells = new Uint8Array(newCols * newRows);
        const nAges = new Uint16Array(newCols * newRows);
        const ox = Math.floor((newCols - state.cols) / 2);
        const oy = Math.floor((newRows - state.rows) / 2);
        for (let y = 0; y < state.rows; y++) {
          const ny = y + oy;
          if (ny < 0 || ny >= newRows) continue;
          for (let x = 0; x < state.cols; x++) {
            const nx = x + ox;
            if (nx < 0 || nx >= newCols) continue;
            const oi = y * state.cols + x;
            const ni = ny * newCols + nx;
            nCells[ni] = cells[oi];
            nAges[ni] = ages[oi];
          }
        }
        state.cols = newCols;
        state.rows = newRows;
        cells = nCells;
        nextCells = new Uint8Array(newCols * newRows);
        ages = nAges;
        trails = new Uint8Array(newCols * newRows);
        recount(false);
        updateUI();
        draw();
      }

      function setCell(x, y, alive) {
        if (x < 0 || x >= state.cols || y < 0 || y >= state.rows) return false;
        const idx = y * state.cols + x;
        const v = alive ? 1 : 0;
        if (cells[idx] === v) return false;
        cells[idx] = v;
        ages[idx] = alive ? 1 : 0;
        if (!alive) trails[idx] = 0;
        state.population += alive ? 1 : -1;
        if (state.population > state.peak) state.peak = state.population;
        state.status = state.population === 0 ? 'extinct' : 'active';
        return true;
      }

      function drawLine(x0, y0, x1, y1, alive) {
        let changed = false;
        let cx = x0, cy = y0;
        const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx - dy;
        while (true) {
          if (setCell(cx, cy, alive)) changed = true;
          if (cx === x1 && cy === y1) break;
          const e2 = 2 * err;
          if (e2 > -dy) { err -= dy; cx += sx; }
          if (e2 < dx) { err += dx; cy += sy; }
        }
        if (changed) pushHistory();
        return changed;
      }

      function stamp(coords, ox, oy, clearFirst) {
        if (clearFirst) {
          cells.fill(0);
          ages.fill(0);
          trails.fill(0);
          state.generation = 0;
          state.births = 0;
          state.deaths = 0;
          state.peak = 0;
        }
        for (const [px, py] of coords) {
          let x = ox + px, y = oy + py;
          if (state.wrap) {
            x = ((x % state.cols) + state.cols) % state.cols;
            y = ((y % state.rows) + state.rows) % state.rows;
          } else if (x < 0 || x >= state.cols || y < 0 || y >= state.rows) {
            continue;
          }
          const idx = y * state.cols + x;
          cells[idx] = 1;
          ages[idx] = 1;
          trails[idx] = 0;
        }
        recount(!clearFirst);
        if (clearFirst) state.history = [state.population];
        updateUI();
        draw();
      }

      function loadCentered(pattern) {
        const { w, h } = getBounds(pattern.cells);
        const ox = Math.floor((state.cols - w) / 2);
        const oy = Math.floor((state.rows - h) / 2);
        stamp(pattern.cells, ox, oy, true);
      }

      function stepSim() {
        const cols = state.cols, rows = state.rows, wrap = state.wrap;
        let pop = 0, births = 0, deaths = 0, changed = false;
        for (let y = 0; y < rows; y++) {
          const yU = y === 0 ? (wrap ? rows - 1 : -1) : y - 1;
          const yD = y === rows - 1 ? (wrap ? 0 : -1) : y + 1;
          const rOff = y * cols;
          const uOff = yU >= 0 ? yU * cols : -1;
          const dOff = yD >= 0 ? yD * cols : -1;
          for (let x = 0; x < cols; x++) {
            const xL = x === 0 ? (wrap ? cols - 1 : -1) : x - 1;
            const xR = x === cols - 1 ? (wrap ? 0 : -1) : x + 1;
            let n = 0;
            if (uOff >= 0) {
              if (xL >= 0) n += cells[uOff + xL];
              n += cells[uOff + x];
              if (xR >= 0) n += cells[uOff + xR];
            }
            if (xL >= 0) n += cells[rOff + xL];
            if (xR >= 0) n += cells[rOff + xR];
            if (dOff >= 0) {
              if (xL >= 0) n += cells[dOff + xL];
              n += cells[dOff + x];
              if (xR >= 0) n += cells[dOff + xR];
            }
            const idx = rOff + x;
            const alive = cells[idx];
            const na = alive ? surviveMask[n] : birthMask[n];
            nextCells[idx] = na;
            if (na === 1) {
              pop++;
              if (alive === 1) {
                ages[idx] = ages[idx] < 65000 ? ages[idx] + 1 : 65000;
              } else {
                ages[idx] = 1;
                births++;
                changed = true;
              }
              trails[idx] = 0;
            } else {
              if (alive === 1) {
                deaths++;
                changed = true;
                trails[idx] = 100;
              } else if (trails[idx] > 0) {
                trails[idx] = trails[idx] > 18 ? trails[idx] - 18 : 0;
              }
              ages[idx] = 0;
            }
          }
        }
        const tmp = cells;
        cells = nextCells;
        nextCells = tmp;
        state.generation++;
        state.population = pop;
        if (pop > state.peak) state.peak = pop;
        state.births = births;
        state.deaths = deaths;
        if (pop === 0) {
          state.status = 'extinct';
          state.running = false;
        } else if (!changed) {
          state.status = 'stable';
          state.running = false;
        } else {
          state.status = 'active';
        }
        pushHistory();
      }

      const canvas = document.getElementById('canvas');
      const ctx = canvas.getContext('2d');
      const stageWrap = document.getElementById('stage-wrap');
      let layout = { cellSize: 12, ox: 0, oy: 0 };
      let hoverCell = null;
      let drag = { active: false, alive: true, lx: -1, ly: -1 };

      function ageColor(age) {
        if (state.dark) {
          if (age <= 1) return '#99f6e4';
          if (age <= 4) return '#2dd4bf';
          if (age <= 12) return '#14b8a6';
          if (age <= 32) return '#0d9488';
          return '#0f766e';
        }
        if (age <= 1) return '#2dd4bf';
        if (age <= 4) return '#0d9488';
        if (age <= 12) return '#0f766e';
        if (age <= 32) return '#115e59';
        return '#134e4a';
      }

      function draw() {
        const rect = stageWrap.getBoundingClientRect();
        const cw = Math.max(100, Math.floor(rect.width));
        const ch = Math.max(100, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
          canvas.width = Math.floor(cw * dpr);
          canvas.height = Math.floor(ch * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const outerBg = state.dark ? '#070a10' : '#f1f5f9';
        const boardBg = state.dark ? '#0b0f17' : '#ffffff';
        const gridColor = state.dark ? 'rgba(148,163,184,0.11)' : 'rgba(15,23,42,0.08)';
        const borderColor = state.dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
        const solidColor = state.dark ? '#2dd4bf' : '#0f766e';

        ctx.fillStyle = outerBg;
        ctx.fillRect(0, 0, cw, ch);

        const pad = state.fullscreen ? 12 : 16;
        const cellSize = Math.max(3, Math.floor(Math.min((cw - pad * 2) / state.cols, (ch - pad * 2) / state.rows)));
        const gw = cellSize * state.cols;
        const gh = cellSize * state.rows;
        const ox = Math.floor((cw - gw) / 2);
        const oy = Math.floor((ch - gh) / 2);
        layout = { cellSize, ox, oy };

        ctx.fillStyle = boardBg;
        ctx.fillRect(ox, oy, gw, gh);

        if (state.showTrails) {
          for (let y = 0; y < state.rows; y++) {
            const ro = y * state.cols;
            const py = oy + y * cellSize;
            for (let x = 0; x < state.cols; x++) {
              const t = trails[ro + x];
              if (t > 0 && cells[ro + x] === 0) {
                const a = (t / 100) * (state.dark ? 0.28 : 0.16);
                ctx.fillStyle = state.dark ? 'rgba(45,212,191,' + a.toFixed(3) + ')' : 'rgba(13,148,136,' + a.toFixed(3) + ')';
                ctx.fillRect(ox + x * cellSize, py, cellSize, cellSize);
              }
            }
          }
        }

        const inset = cellSize >= 9 ? 1 : cellSize >= 5 ? 0.5 : 0;
        const dim = Math.max(1, cellSize - inset * 2);

        if (!state.colorByAge) {
          ctx.fillStyle = solidColor;
          for (let y = 0; y < state.rows; y++) {
            const ro = y * state.cols;
            const py = oy + y * cellSize + inset;
            for (let x = 0; x < state.cols; x++) {
              if (cells[ro + x] === 1) ctx.fillRect(ox + x * cellSize + inset, py, dim, dim);
            }
          }
        } else {
          for (let y = 0; y < state.rows; y++) {
            const ro = y * state.cols;
            const py = oy + y * cellSize + inset;
            for (let x = 0; x < state.cols; x++) {
              const idx = ro + x;
              if (cells[idx] === 1) {
                ctx.fillStyle = ageColor(ages[idx]);
                ctx.fillRect(ox + x * cellSize + inset, py, dim, dim);
              }
            }
          }
        }

        if (state.showGrid && cellSize >= 6) {
          ctx.strokeStyle = gridColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let x = 0; x <= state.cols; x++) {
            const px = ox + x * cellSize + 0.5;
            ctx.moveTo(px, oy);
            ctx.lineTo(px, oy + gh);
          }
          for (let y = 0; y <= state.rows; y++) {
            const py = oy + y * cellSize + 0.5;
            ctx.moveTo(ox, py);
            ctx.lineTo(ox + gw, py);
          }
          ctx.stroke();
        }

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + 0.5, oy + 0.5, gw - 1, gh - 1);

        if (hoverCell) {
          if (state.tool === 'stamp' && state.stampPattern) {
            const coords = rotateCells(state.stampPattern.cells, state.stampRot);
            ctx.fillStyle = state.dark ? 'rgba(94,234,212,0.45)' : 'rgba(13,148,136,0.42)';
            ctx.strokeStyle = state.dark ? '#5eead4' : '#0f766e';
            ctx.lineWidth = 1;
            for (const [px, py] of coords) {
              let gx = hoverCell.x + px, gy = hoverCell.y + py;
              if (state.wrap) {
                gx = ((gx % state.cols) + state.cols) % state.cols;
                gy = ((gy % state.rows) + state.rows) % state.rows;
              } else if (gx < 0 || gx >= state.cols || gy < 0 || gy >= state.rows) {
                continue;
              }
              ctx.fillRect(ox + gx * cellSize + inset, oy + gy * cellSize + inset, dim, dim);
            }
          } else if (!drag.active) {
            ctx.strokeStyle = state.tool === 'erase' ? 'rgba(248,113,113,0.75)' : (state.dark ? 'rgba(94,234,212,0.7)' : 'rgba(13,148,136,0.7)');
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ox + hoverCell.x * cellSize + 0.75, oy + hoverCell.y * cellSize + 0.75, cellSize - 1.5, cellSize - 1.5);
          }
        }
      }

      function updateChart() {
        const w = 300, h = 78, pt = 8, pb = 6, ih = h - pt - pb;
        const data = state.history.length > 1 ? state.history : [state.history[0] || 0, state.history[0] || 0];
        const maxV = Math.max(state.peak, ...data, 10);
        const pts = data.map((v, i) => [
          (i / Math.max(data.length - 1, 1)) * w,
          pt + ih - (v / maxV) * ih
        ]);
        const line = pts.map(([x, y], i) => (i === 0 ? 'M ' : 'L ') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
        document.getElementById('chart-line').setAttribute('d', line);
        document.getElementById('chart-area').setAttribute('d', line + ' L ' + w + ' ' + h + ' L 0 ' + h + ' Z');
        const last = pts[pts.length - 1];
        if (last) {
          document.getElementById('chart-dot').setAttribute('cx', last[0].toFixed(1));
          document.getElementById('chart-dot').setAttribute('cy', last[1].toFixed(1));
        }
      }

      function updateUI() {
        const total = state.cols * state.rows;
        const density = total > 0 ? ((state.population / total) * 100).toFixed(1) + '%' : '0.0%';
        const genText = state.generation.toLocaleString('en-US');
        const popText = state.population.toLocaleString('en-US');

        document.getElementById('hdr-gen').textContent = 'Gen ' + genText;
        document.getElementById('hdr-pop').textContent = 'Pop ' + popText;
        document.getElementById('fs-stats').textContent = 'Gen ' + genText + ' · Pop ' + popText;

        document.getElementById('stat-gen').textContent = genText;
        document.getElementById('stat-pop').textContent = popText;
        document.getElementById('stat-peak').textContent = state.peak.toLocaleString('en-US');
        document.getElementById('stat-density').textContent = density;
        document.getElementById('stat-births').textContent = '+' + state.births.toLocaleString('en-US');
        document.getElementById('stat-deaths').textContent = '-' + state.deaths.toLocaleString('en-US');

        let statusText = 'Paused';
        if (state.running) statusText = 'Running';
        else if (state.status === 'extinct') statusText = 'Extinct';
        else if (state.status === 'stable') statusText = 'Stable';
        document.getElementById('stat-status').textContent = statusText;

        const playLabel = state.running ? 'Pause' : 'Play';
        document.getElementById('btn-play').textContent = playLabel;
        document.getElementById('fs-play').textContent = playLabel;

        document.getElementById('val-speed').textContent = state.speed + ' gen/s';
        document.getElementById('fs-speed-val').textContent = state.speed + '/s';
        document.getElementById('input-speed').value = String(state.speed);
        document.getElementById('fs-speed').value = String(state.speed);
        document.getElementById('val-size').textContent = state.cols + ' × ' + state.rows;
        document.getElementById('input-size').value = String(state.cols);

        document.querySelectorAll('.preset-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.cols) === state.cols);
        });

        document.getElementById('tog-wrap').setAttribute('aria-checked', String(state.wrap));
        document.getElementById('tog-grid').setAttribute('aria-checked', String(state.showGrid));
        document.getElementById('tog-age').setAttribute('aria-checked', String(state.colorByAge));
        document.getElementById('tog-trails').setAttribute('aria-checked', String(state.showTrails));

        document.getElementById('btn-theme').textContent = state.dark ? 'Light mode' : 'Dark mode';
        document.getElementById('fs-theme').textContent = state.dark ? 'Light' : 'Dark';

        document.querySelectorAll('.seg-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.tool === state.tool);
        });
        canvas.className = state.tool === 'erase' ? 'tool-erase' : state.tool === 'stamp' ? 'tool-stamp' : '';

        const banner = document.getElementById('stamp-banner');
        if (state.tool === 'stamp' && state.stampPattern) {
          banner.classList.add('visible');
          document.getElementById('stamp-name').textContent = state.stampPattern.name;
        } else {
          banner.classList.remove('visible');
        }

        updateChart();
      }

      function svgThumb(patternCells) {
        const { w, h } = getBounds(patternCells);
        const sw = Math.max(w, 3), sh = Math.max(h, 3);
        const pad = Math.max(1, Math.round(Math.max(sw, sh) * 0.14));
        const ox = pad + (sw - w) / 2;
        const oy = pad + (sh - h) / 2;
        const gap = Math.max(sw, sh) > 20 ? 0.08 : 0.12;
        const rects = patternCells.map(([x, y]) =>
          '<rect x="' + (ox + x + gap / 2) + '" y="' + (oy + y + gap / 2) + '" width="' + (1 - gap) + '" height="' + (1 - gap) + '" rx="0.18" fill="var(--accent)" />'
        ).join('');
        return '<svg viewBox="0 0 ' + (sw + pad * 2) + ' ' + (sh + pad * 2) + '" width="100%" height="100%">' + rects + '</svg>';
      }

      function renderGallery() {
        const catBar = document.getElementById('cat-bar');
        catBar.innerHTML = '';
        Object.keys(CATEGORY_LABELS).forEach((key) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cat-btn' + (state.category === key ? ' active' : '');
          btn.textContent = CATEGORY_LABELS[key];
          btn.onclick = () => {
            state.category = key;
            renderGallery();
          };
          catBar.appendChild(btn);
        });

        const list = document.getElementById('pattern-list');
        list.innerHTML = '';
        const items = allPatterns().filter((p) => state.category === 'all' || p.category === state.category);
        if (!items.length) {
          const empty = document.createElement('p');
          empty.style.cssText = 'font-size:13px;color:var(--text-subtle);margin:12px 0;';
          empty.textContent = 'No saved patterns in this category yet.';
          list.appendChild(empty);
          return;
        }
        items.forEach((p) => {
          const b = getBounds(p.cells);
          const item = document.createElement('div');
          item.className = 'pattern-item';
          const thumb = document.createElement('div');
          thumb.className = 'pattern-thumb';
          thumb.innerHTML = svgThumb(p.cells);

          const body = document.createElement('div');
          body.className = 'pattern-body';
          const title = document.createElement('h4');
          title.className = 'pattern-name';
          title.textContent = p.name;
          const meta = document.createElement('div');
          meta.className = 'pattern-meta';
          meta.textContent = (CATEGORY_LABELS[p.category] || p.category) + ' · ' + b.w + '×' + b.h + (p.period ? ' · ' + p.period : '');
          const desc = document.createElement('p');
          desc.className = 'pattern-desc';
          desc.textContent = p.description;

          const actions = document.createElement('div');
          actions.className = 'pattern-actions';
          const loadBtn = document.createElement('button');
          loadBtn.type = 'button';
          loadBtn.className = 'btn btn-primary btn-sm';
          loadBtn.textContent = 'Load';
          loadBtn.onclick = () => {
            state.running = false;
            loadCentered(p);
          };
          const stampBtn = document.createElement('button');
          stampBtn.type = 'button';
          stampBtn.className = 'btn btn-sm';
          stampBtn.textContent = 'Stamp';
          stampBtn.onclick = () => {
            state.stampPattern = p;
            state.stampRot = 0;
            state.tool = 'stamp';
            updateUI();
            draw();
          };
          actions.appendChild(loadBtn);
          actions.appendChild(stampBtn);

          if (p.custom) {
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-sm btn-danger';
            delBtn.textContent = 'Delete';
            delBtn.onclick = () => {
              customPatterns = customPatterns.filter((x) => x.id !== p.id);
              try { localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(customPatterns)); } catch (_) {}
              renderGallery();
            };
            actions.appendChild(delBtn);
          }

          body.appendChild(title);
          body.appendChild(meta);
          body.appendChild(desc);
          body.appendChild(actions);
          item.appendChild(thumb);
          item.appendChild(body);
          list.appendChild(item);
        });
      }

      function renderRules() {
        const container = document.getElementById('rules-list');
        container.innerHTML = '';
        RULES.forEach((r) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rule-item' + (state.ruleId === r.id ? ' active' : '');
          btn.innerHTML = '<div class="rule-head"><span>' + r.name + '</span><span class="rule-code">' + r.notation + '</span></div><div class="rule-desc">' + r.description + '</div>';
          btn.onclick = () => applyRule(r.id);
          container.appendChild(btn);
        });
      }

      function setTheme(isDark) {
        state.dark = isDark;
        document.documentElement.classList.toggle('dark', isDark);
        try { localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light'); } catch (_) {}
        updateUI();
        draw();
      }

      async function toggleFullscreen() {
        const next = !state.fullscreen;
        if (next) {
          state.fullscreen = true;
          document.getElementById('app').classList.add('fullscreen');
          try {
            if (document.documentElement.requestFullscreen) {
              await document.documentElement.requestFullscreen();
            }
          } catch (_) {}
        } else {
          state.fullscreen = false;
          document.getElementById('app').classList.remove('fullscreen');
          try {
            if (document.fullscreenElement && document.exitFullscreen) {
              await document.exitFullscreen();
            }
          } catch (_) {}
        }
        setTimeout(draw, 40);
      }

      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && state.fullscreen) {
          state.fullscreen = false;
          document.getElementById('app').classList.remove('fullscreen');
          setTimeout(draw, 40);
        }
      });

      function pointerCell(e) {
        const r = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left - layout.ox) / layout.cellSize);
        const y = Math.floor((e.clientY - r.top - layout.oy) / layout.cellSize);
        if (x < 0 || x >= state.cols || y < 0 || y >= state.rows) return null;
        return { x, y };
      }

      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('pointerdown', (e) => {
        const c = pointerCell(e);
        if (!c) return;
        canvas.setPointerCapture(e.pointerId);
        if (state.tool === 'stamp' && state.stampPattern && e.button === 0) {
          const coords = rotateCells(state.stampPattern.cells, state.stampRot);
          stamp(coords, c.x, c.y, false);
          return;
        }
        const forceErase = e.button === 2 || state.tool === 'erase';
        const target = forceErase ? false : cells[c.y * state.cols + c.x] === 0;
        drag = { active: true, alive: target, lx: c.x, ly: c.y };
        if (setCell(c.x, c.y, target)) {
          pushHistory();
          updateUI();
          draw();
        }
      });
      canvas.addEventListener('pointermove', (e) => {
        const c = pointerCell(e);
        hoverCell = c;
        if (drag.active && c && (c.x !== drag.lx || c.y !== drag.ly)) {
          drawLine(drag.lx, drag.ly, c.x, c.y, drag.alive);
          drag.lx = c.x;
          drag.ly = c.y;
          updateUI();
        }
        draw();
      });
      canvas.addEventListener('pointerup', () => { drag.active = false; });
      canvas.addEventListener('pointerleave', () => { hoverCell = null; if (!drag.active) draw(); });

      // Wire buttons
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.onclick = () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
        };
      });

      document.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.onclick = () => {
          state.tool = btn.dataset.tool;
          updateUI();
          draw();
        };
      });

      const togglePlay = () => { state.running = !state.running; updateUI(); };
      const doStep = () => { state.running = false; stepSim(); updateUI(); draw(); };
      document.getElementById('btn-play').onclick = togglePlay;
      document.getElementById('fs-play').onclick = togglePlay;
      document.getElementById('btn-step').onclick = doStep;
      document.getElementById('fs-step').onclick = doStep;
      document.getElementById('btn-random').onclick = randomizeGrid;
      document.getElementById('btn-clear').onclick = clearGrid;
      document.getElementById('fs-clear').onclick = clearGrid;
      document.getElementById('btn-theme').onclick = () => setTheme(!state.dark);
      document.getElementById('fs-theme').onclick = () => setTheme(!state.dark);
      document.getElementById('btn-fs').onclick = toggleFullscreen;
      document.getElementById('btn-fs-corner').onclick = toggleFullscreen;
      document.getElementById('fs-exit').onclick = toggleFullscreen;
      document.getElementById('btn-rotate').onclick = () => { state.stampRot = (state.stampRot + 1) % 4; draw(); };

      document.getElementById('input-speed').oninput = (e) => { state.speed = Number(e.target.value); updateUI(); };
      document.getElementById('fs-speed').oninput = (e) => { state.speed = Number(e.target.value); updateUI(); };
      document.getElementById('input-size').onchange = (e) => resizeGrid(Number(e.target.value));
      document.querySelectorAll('.preset-btn').forEach((b) => {
        b.onclick = () => resizeGrid(Number(b.dataset.cols));
      });

      document.getElementById('row-wrap').onclick = () => { state.wrap = !state.wrap; updateUI(); draw(); };
      document.getElementById('row-grid').onclick = () => { state.showGrid = !state.showGrid; updateUI(); draw(); };
      document.getElementById('row-age').onclick = () => { state.colorByAge = !state.colorByAge; updateUI(); draw(); };
      document.getElementById('row-trails').onclick = () => { state.showTrails = !state.showTrails; updateUI(); draw(); };

      document.getElementById('btn-save-pattern').onclick = () => {
        const input = document.getElementById('custom-name');
        const name = input.value.trim();
        if (!name) return;
        const alive = [];
        for (let y = 0; y < state.rows; y++) {
          for (let x = 0; x < state.cols; x++) {
            if (cells[y * state.cols + x] === 1) alive.push([x, y]);
          }
        }
        if (!alive.length) return;
        const norm = normalizeCells(alive);
        customPatterns.unshift({
          id: 'custom-' + Date.now(),
          name,
          category: 'custom',
          period: 'Custom',
          description: 'Custom pattern with ' + norm.length + ' cells.',
          cells: norm,
          custom: true
        });
        try { localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(customPatterns)); } catch (_) {}
        input.value = '';
        state.category = 'custom';
        renderGallery();
      };

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); doStep(); }
        else if (e.key.toLowerCase() === 'r') { state.stampRot = (state.stampRot + 1) % 4; draw(); }
        else if (e.key.toLowerCase() === 'c') { clearGrid(); }
        else if (e.key.toLowerCase() === 'g') { state.showGrid = !state.showGrid; updateUI(); draw(); }
        else if (e.key.toLowerCase() === 'f') { toggleFullscreen(); }
      });

      window.addEventListener('resize', draw);

      try {
        const savedTheme = localStorage.getItem(STORAGE_THEME);
        if (savedTheme === 'light') state.dark = false;
      } catch (_) {}
      document.documentElement.classList.toggle('dark', state.dark);

      applyRule('conway');
      renderGallery();
      loadCentered(PATTERNS.find((p) => p.id === 'gosper-gun') || PATTERNS[0]);
      state.running = true;
      updateUI();
      draw();

      let lastTs = performance.now();
      let acc = 0;
      function loop(ts) {
        const dt = Math.min(ts - lastTs, 120);
        lastTs = ts;
        if (state.running) {
          const interval = 1000 / Math.max(1, state.speed);
          acc += dt;
          let steps = 0;
          while (acc >= interval && steps < 4) {
            stepSim();
            acc -= interval;
            steps++;
          }
          if (steps > 0) {
            updateUI();
            draw();
          }
        } else {
          acc = 0;
        }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    })();
  </script>
</body>
</html>`;
}
