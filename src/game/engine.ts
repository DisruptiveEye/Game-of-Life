import { CellCoord, getPatternBounds, normalizeCells } from './patterns';

export interface SimStats {
  generation: number;
  population: number;
  peakPopulation: number;
  births: number;
  deaths: number;
  density: number;
  status: 'extinct' | 'stable' | 'active';
  history: number[];
}

export class LifeEngine {
  cols: number;
  rows: number;
  wrapEdges: boolean;
  cells: Uint8Array;
  nextCells: Uint8Array;
  ages: Uint16Array;
  trails: Uint8Array;

  birthMask: Uint8Array;
  surviveMask: Uint8Array;

  generation = 0;
  population = 0;
  peakPopulation = 0;
  births = 0;
  deaths = 0;
  status: 'extinct' | 'stable' | 'active' = 'extinct';
  history: number[] = [];
  private readonly maxHistory = 160;

  constructor(cols = 64, rows = 40, wrapEdges = true) {
    this.cols = cols;
    this.rows = rows;
    this.wrapEdges = wrapEdges;
    const size = cols * rows;
    this.cells = new Uint8Array(size);
    this.nextCells = new Uint8Array(size);
    this.ages = new Uint16Array(size);
    this.trails = new Uint8Array(size);
    this.birthMask = new Uint8Array(9);
    this.surviveMask = new Uint8Array(9);
    this.setRule([3], [2, 3]);
  }

  setRule(birth: number[], survive: number[]): void {
    this.birthMask.fill(0);
    this.surviveMask.fill(0);
    for (const n of birth) {
      if (n >= 0 && n <= 8) this.birthMask[n] = 1;
    }
    for (const n of survive) {
      if (n >= 0 && n <= 8) this.surviveMask[n] = 1;
    }
  }

  resize(newCols: number, newRows: number): void {
    if (newCols === this.cols && newRows === this.rows) return;
    const oldCols = this.cols;
    const oldRows = this.rows;
    const oldCells = this.cells;
    const oldAges = this.ages;

    const newSize = newCols * newRows;
    const nextGrid = new Uint8Array(newSize);
    const nextAges = new Uint16Array(newSize);

    const offsetX = Math.floor((newCols - oldCols) / 2);
    const offsetY = Math.floor((newRows - oldRows) / 2);

    for (let y = 0; y < oldRows; y++) {
      const ny = y + offsetY;
      if (ny < 0 || ny >= newRows) continue;
      for (let x = 0; x < oldCols; x++) {
        const nx = x + offsetX;
        if (nx < 0 || nx >= newCols) continue;
        const oldIdx = y * oldCols + x;
        const newIdx = ny * newCols + nx;
        nextGrid[newIdx] = oldCells[oldIdx];
        nextAges[newIdx] = oldAges[oldIdx];
      }
    }

    this.cols = newCols;
    this.rows = newRows;
    this.cells = nextGrid;
    this.nextCells = new Uint8Array(newSize);
    this.ages = nextAges;
    this.trails = new Uint8Array(newSize);
    this.recount(false);
  }

  clear(): void {
    this.cells.fill(0);
    this.nextCells.fill(0);
    this.ages.fill(0);
    this.trails.fill(0);
    this.generation = 0;
    this.population = 0;
    this.peakPopulation = 0;
    this.births = 0;
    this.deaths = 0;
    this.status = 'extinct';
    this.history = [0];
  }

  randomize(density = 0.24): void {
    this.cells.fill(0);
    this.ages.fill(0);
    this.trails.fill(0);
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) {
      if (Math.random() < density) {
        this.cells[i] = 1;
        this.ages[i] = 1;
        count++;
      }
    }
    this.generation = 0;
    this.births = 0;
    this.deaths = 0;
    this.population = count;
    this.peakPopulation = count;
    this.status = count > 0 ? 'active' : 'extinct';
    this.history = [count];
  }

  setCell(x: number, y: number, alive: boolean): boolean {
    if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return false;
    const idx = y * this.cols + x;
    const val = alive ? 1 : 0;
    if (this.cells[idx] === val) return false;
    this.cells[idx] = val;
    this.ages[idx] = alive ? 1 : 0;
    if (!alive) {
      this.trails[idx] = 0;
    }
    this.population += alive ? 1 : -1;
    if (this.population > this.peakPopulation) {
      this.peakPopulation = this.population;
    }
    this.status = this.population === 0 ? 'extinct' : 'active';
    return true;
  }

  drawLine(x0: number, y0: number, x1: number, y1: number, alive: boolean): boolean {
    let changed = false;
    let cx = x0;
    let cy = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (this.setCell(cx, cy, alive)) changed = true;
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
    if (changed) {
      this.pushHistoryPoint();
    }
    return changed;
  }

  stampPattern(
    patternCells: ReadonlyArray<CellCoord>,
    originX: number,
    originY: number,
    clearFirst = false
  ): void {
    if (clearFirst) {
      this.clear();
    }
    for (const [px, py] of patternCells) {
      let x = originX + px;
      let y = originY + py;
      if (this.wrapEdges) {
        x = ((x % this.cols) + this.cols) % this.cols;
        y = ((y % this.rows) + this.rows) % this.rows;
      } else if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
        continue;
      }
      const idx = y * this.cols + x;
      this.cells[idx] = 1;
      this.ages[idx] = 1;
      this.trails[idx] = 0;
    }
    this.recount(!clearFirst);
    if (clearFirst) {
      this.history = [this.population];
    }
  }

  loadCentered(patternCells: ReadonlyArray<CellCoord>): void {
    const { width, height } = getPatternBounds(patternCells);
    const startX = Math.floor((this.cols - width) / 2);
    const startY = Math.floor((this.rows - height) / 2);
    this.stampPattern(patternCells, startX, startY, true);
  }

  exportAliveCells(): CellCoord[] {
    const result: CellCoord[] = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (this.cells[y * this.cols + x] === 1) {
          result.push([x, y]);
        }
      }
    }
    return normalizeCells(result);
  }

  step(): SimStats {
    const cols = this.cols;
    const rows = this.rows;
    const cells = this.cells;
    const next = this.nextCells;
    const ages = this.ages;
    const trails = this.trails;
    const wrap = this.wrapEdges;
    const birthMask = this.birthMask;
    const surviveMask = this.surviveMask;

    let population = 0;
    let births = 0;
    let deaths = 0;
    let changed = false;

    for (let y = 0; y < rows; y++) {
      const yUp = y === 0 ? (wrap ? rows - 1 : -1) : y - 1;
      const yDown = y === rows - 1 ? (wrap ? 0 : -1) : y + 1;
      const rowOffset = y * cols;
      const upOffset = yUp >= 0 ? yUp * cols : -1;
      const downOffset = yDown >= 0 ? yDown * cols : -1;

      for (let x = 0; x < cols; x++) {
        const xLeft = x === 0 ? (wrap ? cols - 1 : -1) : x - 1;
        const xRight = x === cols - 1 ? (wrap ? 0 : -1) : x + 1;

        let neighbors = 0;
        if (upOffset >= 0) {
          if (xLeft >= 0) neighbors += cells[upOffset + xLeft];
          neighbors += cells[upOffset + x];
          if (xRight >= 0) neighbors += cells[upOffset + xRight];
        }
        if (xLeft >= 0) neighbors += cells[rowOffset + xLeft];
        if (xRight >= 0) neighbors += cells[rowOffset + xRight];
        if (downOffset >= 0) {
          if (xLeft >= 0) neighbors += cells[downOffset + xLeft];
          neighbors += cells[downOffset + x];
          if (xRight >= 0) neighbors += cells[downOffset + xRight];
        }

        const idx = rowOffset + x;
        const alive = cells[idx];
        const nextAlive = alive ? surviveMask[neighbors] : birthMask[neighbors];
        next[idx] = nextAlive;

        if (nextAlive === 1) {
          population++;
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

    // Swap buffers
    this.cells = next;
    this.nextCells = cells;

    this.generation++;
    this.population = population;
    if (population > this.peakPopulation) {
      this.peakPopulation = population;
    }
    this.births = births;
    this.deaths = deaths;

    if (population === 0) {
      this.status = 'extinct';
    } else if (!changed) {
      this.status = 'stable';
    } else {
      this.status = 'active';
    }

    this.pushHistoryPoint();
    return this.getStats();
  }

  private recount(keepPeak: boolean): void {
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) {
      count += this.cells[i];
    }
    this.population = count;
    if (!keepPeak || count > this.peakPopulation) {
      this.peakPopulation = count;
    }
    this.status = count === 0 ? 'extinct' : 'active';
    this.pushHistoryPoint();
  }

  private pushHistoryPoint(): void {
    if (this.history.length >= this.maxHistory) {
      this.history.shift();
    }
    this.history.push(this.population);
  }

  getStats(): SimStats {
    const total = this.cols * this.rows;
    return {
      generation: this.generation,
      population: this.population,
      peakPopulation: this.peakPopulation,
      births: this.births,
      deaths: this.deaths,
      density: total > 0 ? (this.population / total) * 100 : 0,
      status: this.status,
      history: this.history.slice(),
    };
  }
}
