export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export type ColorId =
  | 'green'
  | 'yellow'
  | 'blue'
  | 'red'
  | 'orange'
  | 'purple'
  | 'cyan'
  | 'pink';

export interface ColorTheme {
  id: ColorId;
  name: string;
  tileHex: string;
  tileDarkHex: string;
  pieceHex: string;
  accentHex: string;
  borderHex: string;
  badgeBg: string;
  badgeText: string;
}

export const COLOR_THEMES: Record<ColorId, ColorTheme> = {
  green: {
    id: 'green',
    name: 'Emerald',
    tileHex: '#22C55E',
    tileDarkHex: '#16A34A',
    pieceHex: '#15803D',
    accentHex: '#86EFAC',
    borderHex: '#14532D',
    badgeBg: '#DCFCE7',
    badgeText: '#15803D',
  },
  yellow: {
    id: 'yellow',
    name: 'Amber',
    tileHex: '#FACC15',
    tileDarkHex: '#EAB308',
    pieceHex: '#CA8A04',
    accentHex: '#FEF08A',
    borderHex: '#713F12',
    badgeBg: '#FEF9C3',
    badgeText: '#A16207',
  },
  blue: {
    id: 'blue',
    name: 'Cobalt',
    tileHex: '#3B82F6',
    tileDarkHex: '#2563EB',
    pieceHex: '#1D4ED8',
    accentHex: '#93C5FD',
    borderHex: '#1E3A8A',
    badgeBg: '#DBEAFE',
    badgeText: '#1D4ED8',
  },
  red: {
    id: 'red',
    name: 'Crimson',
    tileHex: '#EF4444',
    tileDarkHex: '#DC2626',
    pieceHex: '#B91C1C',
    accentHex: '#FCA5A5',
    borderHex: '#7F1D1D',
    badgeBg: '#FEE2E2',
    badgeText: '#B91C1C',
  },
  orange: {
    id: 'orange',
    name: 'Tangerine',
    tileHex: '#F97316',
    tileDarkHex: '#EA580C',
    pieceHex: '#C2410C',
    accentHex: '#FDBA74',
    borderHex: '#7C2D12',
    badgeBg: '#FFEDD5',
    badgeText: '#C2410C',
  },
  purple: {
    id: 'purple',
    name: 'Amethyst',
    tileHex: '#A855F7',
    tileDarkHex: '#9333EA',
    pieceHex: '#7E22CE',
    accentHex: '#D8B4FE',
    borderHex: '#581C87',
    badgeBg: '#F3E8FF',
    badgeText: '#7E22CE',
  },
  cyan: {
    id: 'cyan',
    name: 'Cerulean',
    tileHex: '#06B6D4',
    tileDarkHex: '#0891B2',
    pieceHex: '#0E7490',
    accentHex: '#67E8F9',
    borderHex: '#164E63',
    badgeBg: '#CFFAFE',
    badgeText: '#0E7490',
  },
  pink: {
    id: 'pink',
    name: 'Magenta',
    tileHex: '#EC4899',
    tileDarkHex: '#DB2777',
    pieceHex: '#BE185D',
    accentHex: '#F9A8D4',
    borderHex: '#831843',
    badgeBg: '#FCE7F3',
    badgeText: '#BE185D',
  },
};

export const ALL_COLORS: ColorId[] = [
  'green',
  'yellow',
  'blue',
  'red',
  'orange',
  'purple',
  'cyan',
  'pink',
];

export const PIECE_LABELS: Record<PieceType, { name: string; rule: string }> = {
  rook: {
    name: 'Rook',
    rule: 'Attacks horizontally and vertically until blocked by a brick wall.',
  },
  bishop: {
    name: 'Bishop',
    rule: 'Attacks along all four diagonals until blocked by a brick wall.',
  },
  queen: {
    name: 'Queen',
    rule: 'Attacks horizontally, vertically, and diagonally until blocked by a brick wall.',
  },
  knight: {
    name: 'Knight',
    rule: 'Attacks in an L-shape (2 squares one way, 1 square perpendicular). Jumps over walls.',
  },
  king: {
    name: 'King',
    rule: 'Attacks 1 square in all 8 surrounding directions.',
  },
  pawn: {
    name: 'Pawn',
    rule: 'Attacks 1 square diagonally forward (up-left and up-right).',
  },
};

export type CellRegion = ColorId | 'brick';

export interface LevelPiece {
  color: ColorId;
  type: PieceType;
  solutionRow: number;
  solutionCol: number;
  locked?: boolean; // Pre-placed clue piece
}

export interface ChessdokuLevel {
  id: number;
  title: string;
  subtitle: string;
  size: number; // e.g., 3, 4, 5, 6, 7
  grid: CellRegion[][]; // size x size
  pieces: LevelPiece[];
  difficulty: 'Beginner' | 'Easy' | 'Medium' | 'Hard' | 'Grandmaster';
}

export interface PlacedPiece {
  color: ColorId;
  type: PieceType;
  row: number;
  col: number;
  locked?: boolean;
}

export interface ConflictPair {
  attacker: PlacedPiece;
  victim: PlacedPiece;
  path: Array<{ row: number; col: number }>;
}

/**
 * Computes all board coordinates attacked by a chess piece at (row, col).
 * Does NOT include (row, col) itself.
 * Brick tiles ('brick') block sliding rays (Rook, Bishop, Queen) and cannot be attacked.
 */
export function getAttackedCells(
  type: PieceType,
  row: number,
  col: number,
  size: number,
  grid: CellRegion[][],
): Array<{ row: number; col: number }> {
  const attacked: Array<{ row: number; col: number }> = [];

  const inBounds = (r: number, c: number) => r >= 0 && r < size && c >= 0 && c < size;

  const traceRay = (dr: number, dc: number) => {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      if (grid[r][c] === 'brick') {
        break; // Brick wall stops line of sight
      }
      attacked.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
  };

  switch (type) {
    case 'rook': {
      traceRay(-1, 0);
      traceRay(1, 0);
      traceRay(0, -1);
      traceRay(0, 1);
      break;
    }
    case 'bishop': {
      traceRay(-1, -1);
      traceRay(-1, 1);
      traceRay(1, -1);
      traceRay(1, 1);
      break;
    }
    case 'queen': {
      traceRay(-1, 0);
      traceRay(1, 0);
      traceRay(0, -1);
      traceRay(0, 1);
      traceRay(-1, -1);
      traceRay(-1, 1);
      traceRay(1, -1);
      traceRay(1, 1);
      break;
    }
    case 'knight': {
      const jumps = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ];
      for (const [dr, dc] of jumps) {
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c) && grid[r][c] !== 'brick') {
          attacked.push({ row: r, col: c });
        }
      }
      break;
    }
    case 'king': {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (inBounds(r, c) && grid[r][c] !== 'brick') {
            attacked.push({ row: r, col: c });
          }
        }
      }
      break;
    }
    case 'pawn': {
      // Attacks 1 step diagonally forward (upward: row - 1)
      const dirs = [
        [-1, -1],
        [-1, 1],
      ];
      for (const [dr, dc] of dirs) {
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c) && grid[r][c] !== 'brick') {
          attacked.push({ row: r, col: c });
        }
      }
      break;
    }
  }

  return attacked;
}

/**
 * Fast O(1) / single-ray line-of-sight check without allocating any arrays or objects.
 * Returns true if a piece of `type` at (r1, c1) attacks (r2, c2) on `grid`.
 */
export function canPieceAttackTarget(
  type: PieceType,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  grid: CellRegion[][],
): boolean {
  const dr = r2 - r1;
  const dc = c2 - c1;
  if (dr === 0 && dc === 0) return false;
  const adr = dr < 0 ? -dr : dr;
  const adc = dc < 0 ? -dc : dc;

  switch (type) {
    case 'pawn':
      return dr === -1 && adc === 1;
    case 'king':
      return adr <= 1 && adc <= 1;
    case 'knight':
      return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
    case 'rook': {
      if (dr !== 0 && dc !== 0) return false;
      const stepR = dr === 0 ? 0 : dr > 0 ? 1 : -1;
      const stepC = dc === 0 ? 0 : dc > 0 ? 1 : -1;
      let r = r1 + stepR;
      let c = c1 + stepC;
      while (r !== r2 || c !== c2) {
        if (grid[r][c] === 'brick') return false;
        r += stepR;
        c += stepC;
      }
      return true;
    }
    case 'bishop': {
      if (adr !== adc) return false;
      const stepR = dr > 0 ? 1 : -1;
      const stepC = dc > 0 ? 1 : -1;
      let r = r1 + stepR;
      let c = c1 + stepC;
      while (r !== r2 || c !== c2) {
        if (grid[r][c] === 'brick') return false;
        r += stepR;
        c += stepC;
      }
      return true;
    }
    case 'queen': {
      if (dr !== 0 && dc !== 0 && adr !== adc) return false;
      const stepR = dr === 0 ? 0 : dr > 0 ? 1 : -1;
      const stepC = dc === 0 ? 0 : dc > 0 ? 1 : -1;
      let r = r1 + stepR;
      let c = c1 + stepC;
      while (r !== r2 || c !== c2) {
        if (grid[r][c] === 'brick') return false;
        r += stepR;
        c += stepC;
      }
      return true;
    }
  }
}

/**
 * Checks if two placed pieces attack each other (either A attacks B or B attacks A).
 */
export function doPiecesConflict(
  a: { type: PieceType; row: number; col: number },
  b: { type: PieceType; row: number; col: number },
  _size: number,
  grid: CellRegion[][],
): { conflicts: boolean; attackerIsA: boolean } {
  if (a.row === b.row && a.col === b.col) {
    return { conflicts: true, attackerIsA: true };
  }
  if (canPieceAttackTarget(a.type, a.row, a.col, b.row, b.col, grid)) {
    return { conflicts: true, attackerIsA: true };
  }
  if (canPieceAttackTarget(b.type, b.row, b.col, a.row, a.col, grid)) {
    return { conflicts: true, attackerIsA: false };
  }
  return { conflicts: false, attackerIsA: false };
}

/**
 * Finds all active conflicts among placed pieces on the board.
 */
export function findAllConflicts(
  placed: PlacedPiece[],
  size: number,
  grid: CellRegion[][],
): ConflictPair[] {
  const conflicts: ConflictPair[] = [];
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i];
      const b = placed[j];
      const res = doPiecesConflict(a, b, size, grid);
      if (res.conflicts) {
        const attacker = res.attackerIsA ? a : b;
        const victim = res.attackerIsA ? b : a;
        conflicts.push({
          attacker,
          victim,
          path: [
            { row: attacker.row, col: attacker.col },
            { row: victim.row, col: victim.col },
          ],
        });
      }
    }
  }
  return conflicts;
}

/**
 * Computes a boolean matrix of all squares currently attacked by any placed piece,
 * OR belonging to a color region that already has its piece placed.
 */
export function computeAutoMarkedGrid(
  placed: PlacedPiece[],
  size: number,
  grid: CellRegion[][],
): {
  attackedBy: ColorId[][][]; // For each cell, list of piece colors attacking it
  regionOccupied: boolean[][]; // True if this cell's color region already has a piece on another square
} {
  const attackedBy: ColorId[][][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => []),
  );
  const regionOccupied: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const placedColors = new Map<ColorId, { row: number; col: number }>();
  for (const p of placed) {
    placedColors.set(p.color, { row: p.row, col: p.col });
    const cells = getAttackedCells(p.type, p.row, p.col, size, grid);
    for (const c of cells) {
      if (!attackedBy[c.row][c.col].includes(p.color)) {
        attackedBy[c.row][c.col].push(p.color);
      }
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const reg = grid[r][c];
      if (reg !== 'brick' && placedColors.has(reg)) {
        const pos = placedColors.get(reg)!;
        if (pos.row !== r || pos.col !== c) {
          regionOccupied[r][c] = true;
        }
      }
    }
  }

  return { attackedBy, regionOccupied };
}

/**
 * Exact solver that finds up to `maxSolutions` valid non-attacking placements
 * where each piece is placed inside its matching color region.
 */
export function solveChessdoku(
  size: number,
  grid: CellRegion[][],
  pieces: Array<{ color: ColorId; type: PieceType; lockedRow?: number; lockedCol?: number }>,
  maxSolutions = 2,
): Array<Record<ColorId, { row: number; col: number }>> {
  // Collect candidate cells for each piece color
  const candidatesByColor = new Map<ColorId, Array<{ row: number; col: number }>>();
  for (const p of pieces) {
    if (p.lockedRow !== undefined && p.lockedCol !== undefined) {
      candidatesByColor.set(p.color, [{ row: p.lockedRow, col: p.lockedCol }]);
    } else {
      const cells: Array<{ row: number; col: number }> = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === p.color) {
            cells.push({ row: r, col: c });
          }
        }
      }
      candidatesByColor.set(p.color, cells);
    }
  }

  // Sort pieces by fewest candidate squares first (MRV heuristic)
  const orderedPieces = [...pieces].sort(
    (a, b) =>
      (candidatesByColor.get(a.color)?.length || 0) -
      (candidatesByColor.get(b.color)?.length || 0),
  );

  const solutions: Array<Record<ColorId, { row: number; col: number }>> = [];
  const currentPlaced: Array<{ color: ColorId; type: PieceType; row: number; col: number }> = [];

  function backtrack(idx: number) {
    if (solutions.length >= maxSolutions) return;
    if (idx === orderedPieces.length) {
      const sol = {} as Record<ColorId, { row: number; col: number }>;
      for (const p of currentPlaced) {
        sol[p.color] = { row: p.row, col: p.col };
      }
      solutions.push(sol);
      return;
    }

    const piece = orderedPieces[idx];
    const candidates = candidatesByColor.get(piece.color) || [];

    for (let i = 0; i < candidates.length; i++) {
      const cell = candidates[i];
      let conflict = false;
      for (let j = 0; j < currentPlaced.length; j++) {
        const existing = currentPlaced[j];
        if (
          (cell.row === existing.row && cell.col === existing.col) ||
          canPieceAttackTarget(piece.type, cell.row, cell.col, existing.row, existing.col, grid) ||
          canPieceAttackTarget(existing.type, existing.row, existing.col, cell.row, cell.col, grid)
        ) {
          conflict = true;
          break;
        }
      }

      if (!conflict) {
        currentPlaced.push({
          color: piece.color,
          type: piece.type,
          row: cell.row,
          col: cell.col,
        });
        backtrack(idx + 1);
        currentPlaced.pop();
        if (solutions.length >= maxSolutions) return;
      }
    }
  }

  backtrack(0);
  return solutions;
}
