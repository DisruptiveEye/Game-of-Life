# Conway´s Game of Life Simulator

An interactive, browser-based Conway's Game of Life simulator built with React, TypeScript, Tailwind CSS, and HTML5 Canvas. It also ships with a self-contained, zero-dependency single-file HTML version (`conways-game-of-life-simulator.html`) that runs directly in any browser.

## Features

- **Real-time Simulation Engine**: High-performance cellular automaton powered by typed arrays (`Uint8Array` / `Uint16Array`) with a fixed-timestep `requestAnimationFrame` loop supporting 1–60 generations per second.
- **Interactive Canvas**:
  - Click and drag to **draw** or **erase** cells with continuous Bresenham line interpolation (no gaps on fast strokes).
  - Right-click to quickly erase cells.
  - **Stamp mode** with live translucent preview and 90° pattern rotation (`R`).
- **Speed & Grid Size Controls**: Adjust simulation speed (`1–60 gen/s`) and resize the grid from `24×16` up to `128×80` using the slider or quick presets (`32×20`, `64×40`, `96×60`, `120×75`).
- **Boundary & Visual Options**:
  - Wrap-around (toroidal) edges or bounded walls
  - Toggleable grid lines
  - Cell age coloring (highlights newly born vs. long-lived cells)
  - Fading activity trail for recently died cells
- **Pattern Gallery & Custom Patterns**:
  - 14 built-in classic patterns with live SVG previews across categories: *Spaceships*, *Oscillators*, *Still Lifes*, *Guns*, and *Methuselahs* (including the Glider, Gosper Glider Gun, Pulsar, LWSS, Pentadecathlon, R-pentomino, Acorn, Diehard, and Infinite Growth 1D).
  - Save your own drawings to `localStorage` and load, stamp, or delete them anytime.
- **Rule Presets**: Switch between **Classic Conway** (`B3/S23`), **HighLife** (`B36/S23`), **Day & Night** (`B3678/S34678`), and **Seeds** (`B2/S`).
- **Live Population Statistics**: Tracks generation count, live population, peak population, grid density, births, deaths, simulation status (`Running`, `Paused`, `Stable`, `Extinct`), and a live SVG population history chart.
- **Light & Dark Themes**: Persistent light/dark mode toggle synced with Tailwind v4 custom dark variants.
- **Fullscreen Mode**: Distraction-free canvas with a floating control bar for playback, speed, stats, and theme switching.
- **Single-File HTML Export**: Click **Export HTML** to download a standalone `conways-game-of-life-simulator.html` containing the complete simulator (including any custom patterns you saved).

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause simulation |
| `→` | Advance one generation |
| `R` | Rotate active stamp pattern 90° |
| `C` | Clear the grid |
| `G` | Toggle grid lines |
| `F` | Toggle fullscreen mode |

## Run Locally

### Option 1: Standalone HTML (No Setup)

Open `conways-game-of-life-simulator.html` directly in any modern web browser. No server, build step, or internet connection required.

### Option 2: Development Server

Requires [Node.js](https://nodejs.org/).

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (port `3000` by default).

### Build & Type Check

```bash
npm run lint
npm run build
```

## Project Structure

```text
├── conways-game-of-life-simulator.html   # Standalone single-file HTML build
├── index.html                            # App HTML entry point
├── package.json
├── src/
│   ├── App.tsx                           # Main UI shell, controls, gallery & rules
│   ├── index.css                         # Tailwind CSS v4 styles & slider controls
│   ├── main.tsx                          # React entry point
│   ├── components/
│   │   ├── CanvasStage.tsx               # High-DPI interactive canvas & fullscreen HUD
│   │   ├── PatternPreview.tsx            # Inline SVG thumbnails for gallery cards
│   │   └── PopulationChart.tsx           # Live SVG population history chart
│   └── game/
│       ├── engine.ts                     # Typed-array simulation engine
│       ├── patterns.ts                   # Built-in patterns, rules & geometry helpers
│       └── standaloneHtml.ts             # Zero-dependency single-file HTML generator
└── vite.config.ts
```

## Author

2027 - Created by Lisandro Carnielli, MD
