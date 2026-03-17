export interface IMazeCell { top: boolean; right: boolean; bottom: boolean; left: boolean; }
export interface IPosition { row: number; col: number; }

function xorshift32(seed: number): () => number {
  let s = ((seed ^ 0xdeadbeef) >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >>> 0) / 0x100000000; };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function generateMaze(rows: number, cols: number, seed: string): IMazeCell[][] {
  const rng = xorshift32(Math.abs(parseInt(seed, 10) || 42));
  const grid: IMazeCell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ top: true, right: true, bottom: true, left: true }))
  );
  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack: IPosition[] = [{ row: 0, col: 0 }];
  visited[0][0] = true;

  const DIRS = [
    { dr: -1, dc: 0, wall: 'top' as keyof IMazeCell, opp: 'bottom' as keyof IMazeCell },
    { dr: 1,  dc: 0, wall: 'bottom' as keyof IMazeCell, opp: 'top' as keyof IMazeCell },
    { dr: 0, dc: -1, wall: 'left' as keyof IMazeCell,   opp: 'right' as keyof IMazeCell },
    { dr: 0, dc:  1, wall: 'right' as keyof IMazeCell,  opp: 'left' as keyof IMazeCell },
  ];

  while (stack.length > 0) {
    const { row, col } = stack[stack.length - 1];
    const avail = shuffle(DIRS, rng).filter(d => {
      const nr = row + d.dr; const nc = col + d.dc;
      return nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc];
    });
    if (avail.length > 0) {
      const d = avail[0];
      grid[row][col][d.wall] = false;
      const nr = row + d.dr; const nc = col + d.dc;
      grid[nr][nc][d.opp] = false;
      visited[nr][nc] = true;
      stack.push({ row: nr, col: nc });
    } else {
      stack.pop();
    }
  }
  return grid;
}

export function canMove(maze: IMazeCell[][], pos: IPosition, dir: 'up' | 'down' | 'left' | 'right'): boolean {
  const cell = maze[pos.row][pos.col];
  if (dir === 'up')    return !cell.top;
  if (dir === 'down')  return !cell.bottom;
  if (dir === 'left')  return !cell.left;
  if (dir === 'right') return !cell.right;
  return false;
}

export function move(pos: IPosition, dir: 'up' | 'down' | 'left' | 'right'): IPosition {
  if (dir === 'up')    return { row: pos.row - 1, col: pos.col };
  if (dir === 'down')  return { row: pos.row + 1, col: pos.col };
  if (dir === 'left')  return { row: pos.row, col: pos.col - 1 };
  return { row: pos.row, col: pos.col + 1 };
}
