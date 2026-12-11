// ============================================================
// Board layout planner — a 12 x 8 grid over the 800x600 board
//
// The LLM places elements on cells, never on free pixels, so two blocks cannot
// land on top of each other. The first row holds the title and the last row
// holds the captions, so both stay clear.
// ============================================================

export const GRID = { cols: 12, rows: 8, width: 800, height: 600 } as const;

export const CELL = {
  width: GRID.width / GRID.cols,
  height: GRID.height / GRID.rows,
} as const;

export interface Cell {
  col: number;
  row: number;
}

/** A rectangle of cells. (0,0,12,1) is the title band. */
export interface Block extends Cell {
  cols: number;
  rows: number;
}

/** Rows that drawings may not use: the title row and the caption row. */
export const RESERVED: Block[] = [
  { col: 0, row: 0, cols: GRID.cols, rows: 1 },
  { col: 0, row: GRID.rows - 1, cols: GRID.cols, rows: 1 },
];

function clampCell(cell: Cell): Cell {
  return {
    col: Math.max(0, Math.min(GRID.cols - 1, Math.round(cell.col))),
    row: Math.max(0, Math.min(GRID.rows - 1, Math.round(cell.row))),
  };
}

/** The cell that holds a board point. */
export function cellOf(x: number, y: number): Cell {
  return clampCell({ col: Math.floor(x / CELL.width), row: Math.floor(y / CELL.height) });
}

/** The centre of a cell, in board units. */
export function cellCenter(cell: Cell): { x: number; y: number } {
  const safe = clampCell(cell);
  return {
    x: Math.round(safe.col * CELL.width + CELL.width / 2),
    y: Math.round(safe.row * CELL.height + CELL.height / 2),
  };
}

/** Snap a free point to the nearest cell centre. */
export function snapPoint(x: number, y: number): { x: number; y: number; cell: Cell } {
  const cell = cellOf(x, y);
  return { ...cellCenter(cell), cell };
}

/** Board rectangle of a block. */
export function blockRect(block: Block): { x: number; y: number; w: number; h: number } {
  const safe = clampCell(block);
  return {
    x: Math.round(safe.col * CELL.width),
    y: Math.round(safe.row * CELL.height),
    w: Math.round(Math.min(block.cols, GRID.cols - safe.col) * CELL.width),
    h: Math.round(Math.min(block.rows, GRID.rows - safe.row) * CELL.height),
  };
}

export function blockOverlaps(a: Block, b: Block): boolean {
  return (
    a.col < b.col + b.cols && b.col < a.col + a.cols && a.row < b.row + b.rows && b.row < a.row + a.rows
  );
}

/**
 * A fresh occupancy grid. Pass the reserved blocks you want blocked; by default
 * the title band and the caption band are blocked.
 */
export function createGrid(reserved: Block[] = RESERVED): boolean[][] {
  const grid = Array.from({ length: GRID.rows }, () => Array.from({ length: GRID.cols }, () => false));
  for (const block of reserved) {
    for (let row = block.row; row < block.row + block.rows; row += 1) {
      for (let col = block.col; col < block.col + block.cols; col += 1) {
        if (grid[row] && col >= 0 && col < GRID.cols) grid[row][col] = true;
      }
    }
  }
  return grid;
}

export function markUsed(grid: boolean[][], block: Block): void {
  for (let row = block.row; row < Math.min(GRID.rows, block.row + block.rows); row += 1) {
    for (let col = block.col; col < Math.min(GRID.cols, block.col + block.cols); col += 1) {
      if (grid[row] && col >= 0) grid[row][col] = true;
    }
  }
}

export function isFree(grid: boolean[][], block: Block): boolean {
  if (block.col + block.cols > GRID.cols || block.row + block.rows > GRID.rows) return false;
  for (let row = block.row; row < block.row + block.rows; row += 1) {
    for (let col = block.col; col < block.col + block.cols; col += 1) {
      if (grid[row][col]) return false;
    }
  }
  return true;
}

/** First free block of the requested size, scanning top to bottom, or null. */
export function placeBlock(grid: boolean[][], cols: number, rows: number, startRow = 1): Block | null {
  for (let row = startRow; row + rows <= GRID.rows; row += 1) {
    for (let col = 0; col + cols <= GRID.cols; col += 1) {
      const candidate = { col, row, cols, rows };
      if (isFree(grid, candidate)) return candidate;
    }
  }
  return null;
}

/** First free block scanning from the right edge — used for corner notes. */
export function placeBlockRight(grid: boolean[][], cols: number, rows: number): Block | null {
  for (let row = 1; row + rows <= GRID.rows; row += 1) {
    for (let col = GRID.cols - cols; col >= 0; col -= 1) {
      const candidate = { col, row, cols, rows };
      if (isFree(grid, candidate)) return candidate;
    }
  }
  return null;
}
