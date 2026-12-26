export type PatternCategory =
  | 'spaceships'
  | 'oscillators'
  | 'still-lifes'
  | 'guns'
  | 'methuselahs'
  | 'custom';

export type CellCoord = readonly [number, number];

export interface LifePattern {
  id: string;
  name: string;
  category: PatternCategory;
  description: string;
  cells: ReadonlyArray<CellCoord>;
  period?: string;
  custom?: boolean;
}

export interface RulePreset {
  id: string;
  name: string;
  notation: string;
  description: string;
  birth: number[];
  survive: number[];
}

export const CATEGORY_LABELS: Record<'all' | PatternCategory, string> = {
  all: 'All',
  spaceships: 'Spaceships',
  oscillators: 'Oscillators',
  'still-lifes': 'Still Lifes',
  guns: 'Guns',
  methuselahs: 'Methuselahs',
  custom: 'My Patterns',
};

export const RULE_PRESETS: RulePreset[] = [
  {
    id: 'conway',
    name: 'Classic Conway',
    notation: 'B3/S23',
    description: 'A dead cell is born with 3 neighbors; a live cell survives with 2 or 3.',
    birth: [3],
    survive: [2, 3],
  },
  {
    id: 'highlife',
    name: 'HighLife',
    notation: 'B36/S23',
    description: 'Similar to Conway, but with spontaneous replicators by also birthing on 6 neighbors.',
    birth: [3, 6],
    survive: [2, 3],
  },
  {
    id: 'daynight',
    name: 'Day & Night',
    notation: 'B3678/S34678',
    description: 'A symmetric rule where dense structures and their inverses evolve identically.',
    birth: [3, 6, 7, 8],
    survive: [3, 4, 6, 7, 8],
  },
  {
    id: 'seeds',
    name: 'Seeds',
    notation: 'B2/S',
    description: 'Every live cell dies on the next step, creating rapid expanding waves and bursts.',
    birth: [2],
    survive: [],
  },
];

function buildPulsar(): CellCoord[] {
  const coords: CellCoord[] = [];
  const bands = [2, 3, 4, 8, 9, 10];
  const lines = [0, 5, 7, 12];
  for (const y of lines) {
    for (const x of bands) {
      coords.push([x, y]);
    }
  }
  for (const x of lines) {
    for (const y of bands) {
      coords.push([x, y]);
    }
  }
  return coords;
}

function buildInfiniteLine(): CellCoord[] {
  const ranges: Array<[number, number]> = [
    [0, 7],
    [9, 13],
    [17, 19],
    [26, 32],
    [34, 38],
  ];
  const coords: CellCoord[] = [];
  for (const [start, end] of ranges) {
    for (let x = start; x <= end; x++) {
      coords.push([x, 0]);
    }
  }
  return coords;
}

export const BUILTIN_PATTERNS: LifePattern[] = [
  {
    id: 'glider',
    name: 'Glider',
    category: 'spaceships',
    period: 'Period 4',
    description: 'The smallest spaceship; it moves diagonally one cell every 4 generations.',
    cells: [
      [1, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
  },
  {
    id: 'gosper-gun',
    name: 'Gosper Glider Gun',
    category: 'guns',
    period: 'Period 30',
    description: 'The first discovered finite pattern with infinite growth; emits a glider every 30 generations.',
    cells: [
      [0, 4], [0, 5], [1, 4], [1, 5],
      [10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 2], [12, 8],
      [13, 2], [13, 8], [14, 5], [15, 3], [15, 7], [16, 4], [16, 5], [16, 6], [17, 5],
      [20, 2], [20, 3], [20, 4], [21, 2], [21, 3], [21, 4], [22, 1], [22, 5],
      [24, 0], [24, 1], [24, 5], [24, 6],
      [34, 2], [34, 3], [35, 2], [35, 3],
    ],
  },
  {
    id: 'pulsar',
    name: 'Pulsar',
    category: 'oscillators',
    period: 'Period 3',
    description: 'An elegant, symmetric oscillator that pulses with steady rhythm.',
    cells: buildPulsar(),
  },
  {
    id: 'lwss',
    name: 'Lightweight Spaceship (LWSS)',
    category: 'spaceships',
    period: 'Period 4',
    description: 'Travels horizontally in a straight line at half the speed of light.',
    cells: [
      [1, 0], [4, 0],
      [0, 1],
      [0, 2], [4, 2],
      [0, 3], [1, 3], [2, 3], [3, 3],
    ],
  },
  {
    id: 'pentadecathlon',
    name: 'Pentadecathlon',
    category: 'oscillators',
    period: 'Period 15',
    description: 'One of the most common long-period oscillators with a captivating cycle.',
    cells: [
      [2, 0], [7, 0],
      [0, 1], [1, 1], [3, 1], [4, 1], [5, 1], [6, 1], [8, 1], [9, 1],
      [2, 2], [7, 2],
    ],
  },
  {
    id: 'r-pentomino',
    name: 'R-pentomino',
    category: 'methuselahs',
    period: '1,103 gen.',
    description: 'Just 5 cells that spark a chaotic reaction lasting over a thousand generations.',
    cells: [
      [1, 0], [2, 0],
      [0, 1], [1, 1],
      [1, 2],
    ],
  },
  {
    id: 'acorn',
    name: 'Acorn',
    category: 'methuselahs',
    period: '5,206 gen.',
    description: 'A tiny 7-cell pattern that takes over five thousand generations to stabilize.',
    cells: [
      [1, 0],
      [3, 1],
      [0, 2], [1, 2], [4, 2], [5, 2], [6, 2],
    ],
  },
  {
    id: 'diehard',
    name: 'Diehard',
    category: 'methuselahs',
    period: '130 gen.',
    description: 'Seven cells that cling to life before vanishing completely at generation 130.',
    cells: [
      [6, 0],
      [0, 1], [1, 1],
      [1, 2], [5, 2], [6, 2], [7, 2],
    ],
  },
  {
    id: 'infinite-line',
    name: 'Infinite Growth (1D)',
    category: 'guns',
    period: 'Unbounded',
    description: 'A single row of 39 cells that expands indefinitely.',
    cells: buildInfiniteLine(),
  },
  {
    id: 'blinker',
    name: 'Blinker',
    category: 'oscillators',
    period: 'Period 2',
    description: 'The simplest oscillator: alternates between horizontal and vertical bars.',
    cells: [
      [0, 0], [1, 0], [2, 0],
    ],
  },
  {
    id: 'toad',
    name: 'Toad',
    category: 'oscillators',
    period: 'Period 2',
    description: 'Six cells oscillating between two complementary phases.',
    cells: [
      [1, 0], [2, 0], [3, 0],
      [0, 1], [1, 1], [2, 1],
    ],
  },
  {
    id: 'beacon',
    name: 'Beacon',
    category: 'oscillators',
    period: 'Period 2',
    description: 'Two blocks blinking on and off at their touching inner corners.',
    cells: [
      [0, 0], [1, 0], [0, 1],
      [3, 2], [2, 3], [3, 3],
    ],
  },
  {
    id: 'block',
    name: 'Block',
    category: 'still-lifes',
    period: 'Static',
    description: 'The simplest still life: four cells in perfect equilibrium.',
    cells: [
      [0, 0], [1, 0],
      [0, 1], [1, 1],
    ],
  },
  {
    id: 'beehive',
    name: 'Beehive',
    category: 'still-lifes',
    period: 'Static',
    description: 'A completely stable hexagonal structure of 6 cells.',
    cells: [
      [1, 0], [2, 0],
      [0, 1], [3, 1],
      [1, 2], [2, 2],
    ],
  },
];

export function getPatternBounds(cells: ReadonlyArray<CellCoord>): {
  width: number;
  height: number;
} {
  if (cells.length === 0) return { width: 0, height: 0 };
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of cells) {
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { width: maxX + 1, height: maxY + 1 };
}

export function normalizeCells(cells: ReadonlyArray<CellCoord>): CellCoord[] {
  if (cells.length === 0) return [];
  let minX = Infinity;
  let minY = Infinity;
  for (const [x, y] of cells) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
  }
  return cells.map(([x, y]) => [x - minX, y - minY] as const);
}

export function rotatePatternCells(
  cells: ReadonlyArray<CellCoord>,
  steps: number
): CellCoord[] {
  const normalizedSteps = ((steps % 4) + 4) % 4;
  if (normalizedSteps === 0 || cells.length === 0) {
    return cells.map(([x, y]) => [x, y] as const);
  }
  let current: CellCoord[] = cells.map(([x, y]) => [x, y] as const);
  for (let i = 0; i < normalizedSteps; i++) {
    const { height } = getPatternBounds(current);
    current = current.map(([x, y]) => [height - 1 - y, x] as const);
  }
  return normalizeCells(current);
}
