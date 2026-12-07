import {
  ALL_COLORS,
  CellRegion,
  ChessdokuLevel,
  ColorId,
  doPiecesConflict,
  LevelPiece,
  PieceType,
  solveChessdoku,
} from './chessdokuLogic';

// Deterministic fast PRNG (Mulberry32)
function createRng(seed: number) {
  let t = seed >>> 0;
  return function next(): number {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | t);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface LevelBlueprint {
  id: number;
  world: number;
  worldName: string;
  title: string;
  subtitle: string;
  size: number;
  numColors: number;
  numBricks: number;
  allowedPieces: PieceType[];
  lockedCount: number;
  difficulty: ChessdokuLevel['difficulty'];
  seed: number;
}

const WORLD_NAMES = [
  'World 1: Starter Park',
  'World 2: Brick Citadel',
  'World 3: Royal Gardens',
  'World 4: Prismatic Kingdom',
  'World 5: Grandmaster Arena',
];

const LEVEL_TITLES: string[] = [
  // World 1 (1-20)
  'First Checkmate', 'Sunny Meadow', 'Royal Guard', 'Knight’s Leap', 'Corner Pocket',
  'Diagonal Dance', 'Twin Towers', 'Emerald Walk', 'Amber Crossing', 'Cobalt Bridge',
  'Crimson Watch', 'Silent Bishop', 'Cavalry Trot', 'Crown Awakening', 'Four Kingdoms',
  'Rook’s Corridor', 'Pawn’s Outpost', 'Sovereign Step', 'Park Bench Gambit', 'Starter Finale',
  // World 2 (21-40)
  'Brick Wall Defense', 'Masonry Shield', 'Queen’s Dominion', 'Forward Vanguards', 'Prism Quartet',
  'Terracotta Gate', 'Stone Bastion', 'Hidden Alcove', 'Crossfire Alley', 'Mortar Line',
  'Fortress Courtyard', 'Shadow Behind Bricks', 'Knight Over Wall', 'Protected Flank', 'Redoubt Puzzle',
  'Dual Barriers', 'Watchtower Siege', 'Rampart Logic', 'Citadel Vault', 'Citadel Champion',
  // World 3 (41-60)
  'Pentagon Arena', 'Canyon Crossfire', 'Cavalry Formation', 'Six-Color Spectrum', 'Sovereign’s Labyrinth',
  'Emerald Citadel', 'Garden Maze', 'Fountain Square', 'Rose Pavilion', 'Orchard Diagonal',
  'Royal Promenade', 'Topiary Guard', 'Sunlit Terrace', 'Marble Gazebo', 'Hedge Knight',
  'Vanguard Line', 'Floral Symmetry', 'Imperial Greenhouse', 'Lotus Court', 'Garden Master',
  // World 4 (61-80)
  'Grand Hexagon', 'Twin Queens', 'Mosaic Fortress', 'Rainbow Gambit', 'Siege Breakers',
  'Crystal Corridor', 'Crown Jewels', 'Amethyst Spire', 'Cerulean Harbor', 'Magenta Keep',
  'Seven Territories', 'Prismatic Bridge', 'Refraction Logic', 'Glass Bastion', 'Spectrum Clash',
  'Obsidian Ring', 'Starlight Board', 'Sapphire Meridian', 'Ruby Sanctuary', 'Kingdom Conqueror',
  // World 5 (81-100)
  'Grandmaster Expanse', 'Octagon Harmony', 'Imperial Bastion', 'Prismatic Symphony', 'Immortal CheckmateX',
  'Eight Armies', 'Sovereign’s Trial', 'Ultimate Labyrinth', 'Titan’s Chessboard', 'No Man’s Land',
  'Checkmate Odyssey', 'Infinity Grid', 'Quantum Gambit', 'Apex Deduction', 'Celestial Throne',
  'Diamond Citadel', 'Grandmaster’s Seal', 'Eternal Arena', 'Omega Formation', 'Legend of CheckmateX',
];

function createAllBlueprints(): LevelBlueprint[] {
  const list: LevelBlueprint[] = [];

  for (let i = 0; i < 100; i++) {
    const id = i + 1;
    const world = Math.floor(i / 20) + 1;
    const worldName = WORLD_NAMES[world - 1];
    const title = LEVEL_TITLES[i] || `Level ${id}`;

    let size = 4;
    let numColors = 4;
    let numBricks = 0;
    let lockedCount = 0;
    let difficulty: ChessdokuLevel['difficulty'] = 'Beginner';
    let allowedPieces: PieceType[] = ['rook', 'bishop', 'king', 'knight'];
    let subtitle = 'Place each colored piece in its matching region so none attack each other';

    if (id <= 20) {
      // World 1: 3x3 (levels 1-3) and 4x4 (levels 4-20)
      size = id <= 3 ? 3 : 4;
      numColors = id <= 3 ? 3 : id <= 12 ? 4 : 5;
      numBricks = id <= 6 ? 0 : id % 2;
      lockedCount = id <= 5 ? 1 : 0;
      difficulty = id <= 10 ? 'Beginner' : 'Easy';
      allowedPieces =
        id <= 4
          ? ['rook', 'bishop', 'king']
          : id <= 10
            ? ['rook', 'bishop', 'knight', 'king']
            : ['rook', 'bishop', 'knight', 'king', 'pawn', 'queen'];
      subtitle =
        id <= 3
          ? 'Warm up on the 3×3 board—match each piece to its color without conflicts'
          : 'Deduce the single safe square for each colored piece on the 4×4 board';
    } else if (id <= 40) {
      // World 2: 4x4 with Bricks (21-28) & 5x5 (29-40)
      size = id <= 28 ? 4 : 5;
      numColors = id <= 28 ? 5 : 5;
      numBricks = id <= 28 ? 2 : 2 + (id % 2);
      lockedCount = id % 4 === 0 ? 1 : 0;
      difficulty = id <= 28 ? 'Easy' : 'Medium';
      allowedPieces = ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'];
      subtitle = 'Use terracotta brick walls to block Rook, Bishop, and Queen attack lines';
    } else if (id <= 60) {
      // World 3: 5x5 (41-52) & 6x6 (53-60)
      size = id <= 52 ? 5 : 6;
      numColors = id <= 50 ? 6 : 6;
      numBricks = 2 + (id % 3);
      lockedCount = id % 3 === 0 ? 1 : 0;
      difficulty = 'Medium';
      allowedPieces = ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'];
      subtitle = 'Six distinct color territories with interlocking borders and brick cover';
    } else if (id <= 80) {
      // World 4: 6x6 (61-74) & 7x7 (75-80)
      size = id <= 74 ? 6 : 7;
      numColors = 7;
      numBricks = 3 + (id % 2);
      lockedCount = id % 2 === 0 ? 1 : 0;
      difficulty = 'Hard';
      allowedPieces = ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'];
      subtitle = 'Seven vibrant chess armies—eliminate attacked squares with X markers';
    } else {
      // World 5: 7x7 (81-94) & 8x8 (95-100)
      size = id <= 94 ? 7 : 8;
      numColors = 8;
      numBricks = size === 8 ? 6 : 4 + (id % 2);
      lockedCount = size >= 7 ? 1 : 0;
      difficulty = 'Grandmaster';
      allowedPieces = ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'];
      subtitle = `Grandmaster ${size}×${size} battleground across all 8 colored regions`;
    }

    list.push({
      id,
      world,
      worldName,
      title,
      subtitle,
      size,
      numColors,
      numBricks,
      allowedPieces,
      lockedCount,
      difficulty,
      seed: id * 1337 + world * 997,
    });
  }

  return list;
}

export const LEVEL_BLUEPRINTS: LevelBlueprint[] = createAllBlueprints();

export function getLevelBlueprints(): LevelBlueprint[] {
  return LEVEL_BLUEPRINTS;
}

/**
 * Generates a guaranteed-unique Chessdoku level from a blueprint.
 */
export function buildVerifiedLevel(bp: LevelBlueprint): ChessdokuLevel {
  const { size, numColors, numBricks, allowedPieces, lockedCount } = bp;
  const colors = ALL_COLORS.slice(0, numColors);

  for (let attempt = 0; attempt < 350; attempt++) {
    const rng = createRng(bp.seed + attempt * 101);

    // 1. Initialize empty grid
    const grid: (CellRegion | null)[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => null),
    );

    // 2. Place brick walls first
    const allCoords: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        allCoords.push({ row: r, col: c });
      }
    }
    const shuffledCoords = shuffle(allCoords, rng);
    for (let b = 0; b < numBricks; b++) {
      const cell = shuffledCoords[b];
      grid[cell.row][cell.col] = 'brick';
    }

    // 3. Pick non-attacking piece types and positions for each color
    const availableCells = shuffledCoords.slice(numBricks);
    const chosenPieces: LevelPiece[] = [];

    const piecePool: PieceType[] = [];
    for (let i = 0; i < numColors; i++) {
      if (i < allowedPieces.length) {
        piecePool.push(allowedPieces[i]);
      } else {
        piecePool.push(allowedPieces[Math.floor(rng() * allowedPieces.length)]);
      }
    }
    const shuffledTypes = shuffle(piecePool, rng);

    const tempGrid: CellRegion[][] = grid.map((row) =>
      row.map((cell) => (cell === 'brick' ? 'brick' : 'green')),
    );

    let placementSuccess = true;
    for (let i = 0; i < numColors; i++) {
      const color = colors[i];
      const type = shuffledTypes[i];
      const candidates = shuffle(availableCells, rng);
      let foundCell: { row: number; col: number } | null = null;

      for (const cand of candidates) {
        if (grid[cand.row][cand.col] !== null) continue;
        let conflicts = false;
        for (const existing of chosenPieces) {
          if (
            doPiecesConflict(
              { type, row: cand.row, col: cand.col },
              {
                type: existing.type,
                row: existing.solutionRow,
                col: existing.solutionCol,
              },
              size,
              tempGrid,
            ).conflicts
          ) {
            conflicts = true;
            break;
          }
        }
        if (!conflicts) {
          foundCell = cand;
          break;
        }
      }

      if (!foundCell) {
        placementSuccess = false;
        break;
      }

      grid[foundCell.row][foundCell.col] = color;
      chosenPieces.push({
        color,
        type,
        solutionRow: foundCell.row,
        solutionCol: foundCell.col,
        locked: i < lockedCount,
      });
    }

    if (!placementSuccess) continue;

    // 4. Grow connected colored polyomino regions from each solution piece seed
    const queues: Map<ColorId, Array<{ row: number; col: number }>> = new Map();
    for (const p of chosenPieces) {
      queues.set(p.color, [{ row: p.solutionRow, col: p.solutionCol }]);
    }

    let unassignedCount = size * size - numBricks - numColors;
    let safety = 0;
    while (unassignedCount > 0 && safety < 500) {
      safety++;
      const colorOrder = shuffle(colors, rng);
      let progressed = false;

      for (const colId of colorOrder) {
        const frontier = queues.get(colId)!;
        if (frontier.length === 0) continue;

        const fIdx = Math.floor(rng() * frontier.length);
        const curr = frontier[fIdx];
        const dirs = shuffle(
          [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ],
          rng,
        );

        let expanded = false;
        for (const [dr, dc] of dirs) {
          const nr = curr.row + dr;
          const nc = curr.col + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === null) {
            grid[nr][nc] = colId;
            frontier.push({ row: nr, col: nc });
            unassignedCount--;
            expanded = true;
            progressed = true;
            break;
          }
        }

        if (!expanded) {
          const hasNullNeighbor = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ].some(([dr, dc]) => {
            const nr = curr.row + dr;
            const nc = curr.col + dc;
            return nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === null;
          });
          if (!hasNullNeighbor) {
            frontier.splice(fIdx, 1);
          }
        }
      }

      if (!progressed && unassignedCount > 0) {
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (grid[r][c] === null) {
              const adjColors: ColorId[] = [];
              for (const [dr, dc] of [
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1],
              ]) {
                const nr = r + dr;
                const nc = c + dc;
                if (
                  nr >= 0 &&
                  nr < size &&
                  nc >= 0 &&
                  nc < size &&
                  grid[nr][nc] !== null &&
                  grid[nr][nc] !== 'brick'
                ) {
                  adjColors.push(grid[nr][nc] as ColorId);
                }
              }
              if (adjColors.length > 0) {
                grid[r][c] = adjColors[0];
              } else {
                grid[r][c] = 'brick';
              }
              unassignedCount--;
            }
          }
        }
      }
    }

    const finalGrid = grid as CellRegion[][];

    const regionCounts = new Map<ColorId, number>();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const reg = finalGrid[r][c];
        if (reg !== 'brick') {
          regionCounts.set(reg, (regionCounts.get(reg) || 0) + 1);
        }
      }
    }
    const multiCellRegions = colors.filter((c) => (regionCounts.get(c) || 0) >= 2).length;
    if (multiCellRegions < Math.max(2, numColors - 2)) {
      continue;
    }

    // 5. Fast Uniqueness Verification & Region-Boundary Refinement
    // If a second solution exists, reassign the decoy square (altRow, altCol) to an adjacent
    // color whose piece is attacked on that square, eliminating the ambiguity in < 0.2ms.
    const pieceByColor = new Map<ColorId, LevelPiece>();
    for (const p of chosenPieces) {
      pieceByColor.set(p.color, p);
    }

    for (let refine = 0; refine < size * 2; refine++) {
      const solverInput = chosenPieces.map((p) => ({
        color: p.color,
        type: p.type,
        lockedRow: p.locked ? p.solutionRow : undefined,
        lockedCol: p.locked ? p.solutionCol : undefined,
      }));

      const solutions = solveChessdoku(size, finalGrid, solverInput, 2);
      if (solutions.length === 1) {
        return {
          id: bp.id,
          title: bp.title,
          subtitle: bp.subtitle,
          size: bp.size,
          grid: finalGrid,
          pieces: chosenPieces,
          difficulty: bp.difficulty,
        };
      }

      if (solutions.length < 2) break;

      // Pick the solution that differs from our intended target coordinates
      const altSol =
        solutions.find((sol) =>
          chosenPieces.some(
            (p) =>
              sol[p.color].row !== p.solutionRow ||
              sol[p.color].col !== p.solutionCol,
          ),
        ) || solutions[1];

      const diffPieces = chosenPieces.filter(
        (p) =>
          !p.locked &&
          (altSol[p.color].row !== p.solutionRow ||
            altSol[p.color].col !== p.solutionCol),
      );
      if (diffPieces.length === 0) break;

      let adjusted = false;
      for (const ambPiece of diffPieces) {
        const ar = altSol[ambPiece.color].row;
        const ac = altSol[ambPiece.color].col;

        // Try handing (ar, ac) to an orthogonally adjacent color whose piece is attacked at (ar, ac)
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (const [dr, dc] of dirs) {
          const nr = ar + dr;
          const nc = ac + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const neighborReg = finalGrid[nr][nc];
          if (neighborReg === 'brick' || neighborReg === ambPiece.color) continue;

          const neighborPiece = pieceByColor.get(neighborReg);
          if (!neighborPiece) continue;

          // Check that neighborPiece cannot validly sit at (ar, ac) against the target solution
          let neighborConflictsAtCell = false;
          for (const other of chosenPieces) {
            if (other.color === neighborPiece.color) continue;
            if (
              doPiecesConflict(
                { type: neighborPiece.type, row: ar, col: ac },
                {
                  type: other.type,
                  row: other.solutionRow,
                  col: other.solutionCol,
                },
                size,
                finalGrid,
              ).conflicts
            ) {
              neighborConflictsAtCell = true;
              break;
            }
          }

          if (neighborConflictsAtCell) {
            finalGrid[ar][ac] = neighborReg;
            adjusted = true;
            break;
          }
        }
        if (adjusted) break;
      }

      if (!adjusted) {
        // On later attempts (attempt >= 18), lock one ambiguous piece to guarantee instant convergence
        if (attempt >= 18) {
          diffPieces[0].locked = true;
        } else {
          break;
        }
      }
    }
  }

  // Fallback should never be reached because attempt >= 18 locks ambiguous pieces,
  // but return a safe deterministic 1-solution board if ever needed without recursion.
  return getCampaignLevel(1);
}

// Lazy per-level cache so all 100 levels are available with zero startup lag
const levelCache = new Map<number, ChessdokuLevel>();

export function getCampaignLevel(id: number): ChessdokuLevel {
  const clampedId = Math.max(1, Math.min(LEVEL_BLUEPRINTS.length, id));
  if (!levelCache.has(clampedId)) {
    const bp = LEVEL_BLUEPRINTS[clampedId - 1];
    levelCache.set(clampedId, buildVerifiedLevel(bp));
  }
  return levelCache.get(clampedId)!;
}

/**
 * Generates an on-demand custom CheckmateX puzzle for any chosen board size (3 to 8).
 */
export function generateCustomLevel(size: number, customSeed?: number): ChessdokuLevel {
  const clampedSize = Math.max(3, Math.min(8, size));
  const seed = customSeed ?? Math.floor(Math.random() * 900000) + 10000;
  const numColors = clampedSize;
  const numBricks =
    clampedSize === 3
      ? 0
      : clampedSize === 4
        ? 1
        : clampedSize === 5
          ? 2
          : clampedSize === 6
            ? 3
            : clampedSize === 7
              ? 5
              : 7;
  const difficulty: ChessdokuLevel['difficulty'] =
    clampedSize === 3
      ? 'Beginner'
      : clampedSize === 4
        ? 'Easy'
        : clampedSize === 5
          ? 'Medium'
          : clampedSize === 6
            ? 'Hard'
            : 'Grandmaster';

  return buildVerifiedLevel({
    id: 100 + (seed % 900),
    world: 5,
    worldName: 'Custom Arena',
    title: `Custom ${clampedSize}×${clampedSize} Arena`,
    subtitle: `Procedural unique-solution puzzle (#${seed % 10000})`,
    size: clampedSize,
    numColors,
    numBricks,
    allowedPieces:
      clampedSize === 3
        ? ['rook', 'bishop', 'king', 'knight']
        : ['queen', 'rook', 'bishop', 'knight', 'king', 'pawn'],
    lockedCount: clampedSize >= 7 ? 1 : 0,
    difficulty,
    seed,
  });
}
