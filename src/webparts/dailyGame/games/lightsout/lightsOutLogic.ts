export type LightsGrid = boolean[][];

function xorshift32(seed: number): () => number {
  let s = ((seed ^ 0xbeefcafe) >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >>> 0) / 0x100000000; };
}

function toggleCell(grid: LightsGrid, row: number, col: number): LightsGrid {
  const next = grid.map(r => [...r]);
  const sz = grid.length;
  for (const [dr, dc] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
    const r = row + dr; const c = col + dc;
    if (r >= 0 && r < sz && c >= 0 && c < sz) next[r][c] = !next[r][c];
  }
  return next;
}

export function generateLightsOut(size: number, seed: string): LightsGrid {
  const rng = xorshift32(Math.abs(parseInt(seed, 10) || 42));
  let grid: LightsGrid = Array.from({ length: size }, () => Array(size).fill(false));
  const movesCount = 5 + Math.floor(rng() * 10);
  for (let i = 0; i < movesCount; i++) {
    grid = toggleCell(grid, Math.floor(rng() * size), Math.floor(rng() * size));
  }
  if (grid.every(r => r.every(c => !c))) grid = toggleCell(grid, Math.floor(size / 2), Math.floor(size / 2));
  return grid;
}

export function applyToggle(grid: LightsGrid, row: number, col: number): LightsGrid {
  return toggleCell(grid, row, col);
}

export function isAllOff(grid: LightsGrid): boolean {
  return grid.every(r => r.every(c => !c));
}
