export interface GridPoint {
  col: number;
  row: number;
}

interface AStarNode {
  col: number;
  row: number;
  g: number;
  f: number;
  parent: AStarNode | null;
}

const CARDINAL_DIRS: readonly GridPoint[] = [
  { col: 0, row: -1 },
  { col: 1, row: 0 },
  { col: 0, row: 1 },
  { col: -1, row: 0 },
];

function manhattan(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

function keyOf(col: number, row: number, cols: number): number {
  return row * cols + col;
}

export function isWalkableTile(
  walkable: readonly (readonly boolean[])[],
  col: number,
  row: number,
): boolean {
  if (row < 0 || row >= walkable.length) return false;
  const line = walkable[row];
  if (!line || col < 0 || col >= line.length) return false;
  return Boolean(line[col]);
}

export function findNearestWalkable(
  walkable: readonly (readonly boolean[])[],
  target: GridPoint,
  origin: GridPoint,
): GridPoint | null {
  if (isWalkableTile(walkable, target.col, target.row)) {
    return target;
  }

  const rows = walkable.length;
  const cols = rows > 0 ? (walkable[0]?.length ?? 0) : 0;
  let best: GridPoint | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let radius = 1; radius <= 4; radius += 1) {
    for (let dr = -radius; dr <= radius; dr += 1) {
      for (let dc = -radius; dc <= radius; dc += 1) {
        if (Math.abs(dr) + Math.abs(dc) !== radius) continue;
        const col = target.col + dc;
        const row = target.row + dr;
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
        if (!isWalkableTile(walkable, col, row)) continue;
        const distToOrigin = manhattan({ col, row }, origin);
        if (distToOrigin < bestScore) {
          bestScore = distToOrigin;
          best = { col, row };
        }
      }
    }
    if (best) return best;
  }

  return null;
}

/**
 * Mencari rute grid 4-arah (A*) dari `start` ke `rawGoal`.
 * Mengembalikan daftar tile tujuan (tidak termasuk `start`), atau `[]` jika sudah di tujuan / tidak terjangkau.
 */
export function findPathAStar(
  walkable: readonly (readonly boolean[])[],
  start: GridPoint,
  rawGoal: GridPoint,
): GridPoint[] {
  const rows = walkable.length;
  if (rows === 0) return [];
  const cols = walkable[0]?.length ?? 0;
  if (cols === 0) return [];

  const goal = findNearestWalkable(walkable, rawGoal, start);
  if (!goal) return [];
  if (start.col === goal.col && start.row === goal.row) return [];

  const open: AStarNode[] = [
    {
      col: start.col,
      row: start.row,
      g: 0,
      f: manhattan(start, goal),
      parent: null,
    },
  ];
  const bestG = new Map<number, number>();
  bestG.set(keyOf(start.col, start.row, cols), 0);
  const closed = new Set<number>();

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i += 1) {
      const candidate = open[i];
      const currentBest = open[bestIdx];
      if (candidate && currentBest && candidate.f < currentBest.f) {
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    if (!current) break;

    if (current.col === goal.col && current.row === goal.row) {
      const path: GridPoint[] = [];
      let cursor: AStarNode | null = current;
      while (cursor && !(cursor.col === start.col && cursor.row === start.row)) {
        path.push({ col: cursor.col, row: cursor.row });
        cursor = cursor.parent;
      }
      path.reverse();
      return path;
    }

    const currentKey = keyOf(current.col, current.row, cols);
    closed.add(currentKey);

    for (const dir of CARDINAL_DIRS) {
      const nextCol = current.col + dir.col;
      const nextRow = current.row + dir.row;
      if (!isWalkableTile(walkable, nextCol, nextRow)) continue;

      const nextKey = keyOf(nextCol, nextRow, cols);
      if (closed.has(nextKey)) continue;

      const tentativeG = current.g + 1;
      const prevG = bestG.get(nextKey);
      if (prevG !== undefined && tentativeG >= prevG) continue;

      bestG.set(nextKey, tentativeG);
      open.push({
        col: nextCol,
        row: nextRow,
        g: tentativeG,
        f: tentativeG + manhattan({ col: nextCol, row: nextRow }, goal),
        parent: current,
      });
    }
  }

  return [];
}
