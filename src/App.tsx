import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  HelpCircle,
  Heart,
  Lock,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  COLOR_THEMES,
  CellRegion,
  ChessdokuLevel,
  ColorId,
  PIECE_LABELS,
  PieceType,
  PlacedPiece,
  findAllConflicts,
  getAttackedCells,
} from './game/chessdokuLogic';
import {
  generateCustomLevel,
  getCampaignLevel,
  getLevelBlueprints,
} from './game/levels';
import {
  CameraPreset,
  ChessdokuCanvas3D,
  DraggingPieceState,
} from './components/ChessdokuCanvas3D';
import { ChessPieceIcon } from './components/ChessPieceIcon';
import { sound } from './utils/sound';

type ActiveModal = 'none' | 'levels' | 'custom' | 'rules';

interface HoverPreviewState {
  color: ColorId;
  type: PieceType;
  centerX: number;
  topY: number;
  key: number;
}

const DUMMY_5X5_GRID: CellRegion[][] = Array.from({ length: 5 }, () =>
  Array.from({ length: 5 }, () => 'green' as CellRegion),
);

export default function App() {
  const blueprints = useMemo(() => getLevelBlueprints(), []);

  // Persistent progress in localStorage
  const [completedLevelIds, setCompletedLevelIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('chessdoku_completed_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [currentLevel, setCurrentLevel] = useState<ChessdokuLevel>(() =>
    getCampaignLevel(1),
  );
  const [selectedWorldTab, setSelectedWorldTab] = useState<number>(1);
  const [placedPieces, setPlacedPieces] = useState<PlacedPiece[]>([]);
  const [manualXMarks, setManualXMarks] = useState<boolean[][]>([]);
  const [autoShowX, setAutoShowX] = useState<boolean>(true);
  const [markXMode, setMarkXMode] = useState<boolean>(false);
  const [selectedDockPiece, setSelectedDockPiece] = useState<{
    color: ColorId;
    type: PieceType;
  } | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<DraggingPieceState | null>(
    null,
  );
  const [hoverPreview, setHoverPreview] = useState<HoverPreviewState | null>(
    null,
  );
  const hoverTimerRef = useRef<number | null>(null);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('angled');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [hearts, setHearts] = useState<number>(3);
  const [statusBanner, setStatusBanner] = useState<{
    text: string;
    tone: 'info' | 'warning' | 'success';
  } | null>(null);
  const [hintCell, setHintCell] = useState<{
    row: number;
    col: number;
    color: ColorId;
  } | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [levelWon, setLevelWon] = useState<boolean>(false);

  const clearHoverPreview = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoverPreview(null);
  }, []);

  const showPieceHoverPreview = useCallback(
    (color: ColorId, type: PieceType, targetEl: HTMLElement) => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      const rect = targetEl.getBoundingClientRect();
      const clampedX = Math.max(
        115,
        Math.min(window.innerWidth - 115, rect.left + rect.width / 2),
      );
      setHoverPreview({
        color,
        type,
        centerX: clampedX,
        topY: rect.top,
        key: Date.now(),
      });

      // Automatically disappear after 3 seconds (3000ms)
      hoverTimerRef.current = window.setTimeout(() => {
        setHoverPreview(null);
        hoverTimerRef.current = null;
      }, 3000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  // Initialize board state whenever `currentLevel` changes
  const initLevel = useCallback((lvl: ChessdokuLevel) => {
    const initialPlaced: PlacedPiece[] = lvl.pieces
      .filter((p) => p.locked)
      .map((p) => ({
        color: p.color,
        type: p.type,
        row: p.solutionRow,
        col: p.solutionCol,
        locked: true,
      }));

    setPlacedPieces(initialPlaced);
    setManualXMarks(
      Array.from({ length: lvl.size }, () =>
        Array.from({ length: lvl.size }, () => false),
      ),
    );

    const firstUnplaced = lvl.pieces.find((p) => !p.locked);
    setSelectedDockPiece(
      firstUnplaced
        ? { color: firstUnplaced.color, type: firstUnplaced.type }
        : null,
    );
    setDraggingPiece(null);
    setHintCell(null);
    setHearts(3);
    setLevelWon(false);
    setStatusBanner({
      text: lvl.subtitle,
      tone: 'info',
    });
  }, []);

  useEffect(() => {
    initLevel(currentLevel);
    if (currentLevel.id >= 1 && currentLevel.id <= 100) {
      setSelectedWorldTab(Math.floor((currentLevel.id - 1) / 20) + 1);
    }
  }, [currentLevel, initLevel]);

  // Compute active conflicts on the board
  const conflicts = useMemo(
    () => findAllConflicts(placedPieces, currentLevel.size, currentLevel.grid),
    [placedPieces, currentLevel],
  );

  // Compute 5x5 mini-board attacked cells when hovering a piece in the toolbox
  const hoverAttackedSet = useMemo(() => {
    if (!hoverPreview) return new Set<string>();
    const cells = getAttackedCells(
      hoverPreview.type,
      2,
      2,
      5,
      DUMMY_5X5_GRID,
    );
    return new Set(cells.map((c) => `${c.row},${c.col}`));
  }, [hoverPreview]);

  // Check victory condition: all pieces placed in their matching color regions and 0 conflicts
  useEffect(() => {
    if (levelWon) return;
    if (
      placedPieces.length === currentLevel.pieces.length &&
      conflicts.length === 0 &&
      currentLevel.pieces.length > 0
    ) {
      setLevelWon(true);
      sound.playWin();
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
      });

      setCompletedLevelIds((prev) => {
        if (prev.includes(currentLevel.id)) return prev;
        const next = [...prev, currentLevel.id];
        try {
          localStorage.setItem('chessdoku_completed_v1', JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    }
  }, [placedPieces, conflicts, currentLevel, levelWon]);

  // Keyboard shortcut 'H' to collapse/expand bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setActiveModal('none');
        setSelectedDockPiece(null);
        clearHoverPreview();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearHoverPreview]);

  // Global pointer tracking while dragging a piece from the dock or board
  useEffect(() => {
    if (!draggingPiece) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = Math.abs(e.clientX - draggingPiece.clientX);
      const dy = Math.abs(e.clientY - draggingPiece.clientY);
      if (dx > 8 || dy > 8) {
        clearHoverPreview();
      }
      setDraggingPiece((prev) =>
        prev ? { ...prev, clientX: e.clientX, clientY: e.clientY } : null,
      );
    };

    const handlePointerUp = () => {
      setDraggingPiece(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingPiece, clearHoverPreview]);

  // Handler: Place a piece onto (row, col)
  const handlePlacePiece = useCallback(
    (color: ColorId, type: PieceType, row: number, col: number) => {
      if (levelWon) return;
      const cellRegion = currentLevel.grid[row][col];
      if (cellRegion !== color) {
        sound.playConflict();
        const theme = COLOR_THEMES[color];
        setStatusBanner({
          text: `The ${theme.name} ${PIECE_LABELS[type].name} can only be placed on ${theme.name} squares!`,
          tone: 'warning',
        });
        return;
      }

      const occupiedOther = placedPieces.find(
        (p) => p.row === row && p.col === col && p.color !== color,
      );
      if (occupiedOther) {
        sound.playConflict();
        return;
      }

      const nextPlaced: PlacedPiece[] = [
        ...placedPieces.filter((p) => p.color !== color),
        { color, type, row, col },
      ];

      const nextConflicts = findAllConflicts(
        nextPlaced,
        currentLevel.size,
        currentLevel.grid,
      );

      setPlacedPieces(nextPlaced);
      setHintCell(null);

      setManualXMarks((prev) => {
        if (!prev[row]?.[col]) return prev;
        const copy = prev.map((r) => [...r]);
        copy[row][col] = false;
        return copy;
      });

      if (nextConflicts.length > 0) {
        sound.playConflict();
        setHearts((h) => Math.max(0, h - 1));
        const conf = nextConflicts[0];
        const attName = `${COLOR_THEMES[conf.attacker.color].name} ${PIECE_LABELS[conf.attacker.type].name}`;
        const vicName = `${COLOR_THEMES[conf.victim.color].name} ${PIECE_LABELS[conf.victim.type].name}`;
        setStatusBanner({
          text: `Conflict! ${attName} attacks ${vicName}. Move one to a safe square!`,
          tone: 'warning',
        });
      } else {
        sound.playPlace();
        const placedColors = new Set(nextPlaced.map((p) => p.color));
        const nextUnplaced = currentLevel.pieces.find(
          (p) => !placedColors.has(p.color),
        );
        setSelectedDockPiece(
          nextUnplaced
            ? { color: nextUnplaced.color, type: nextUnplaced.type }
            : null,
        );
        setStatusBanner({
          text: `${COLOR_THEMES[color].name} ${PIECE_LABELS[type].name} placed safely!`,
          tone: 'success',
        });
      }
    },
    [currentLevel, placedPieces, levelWon],
  );

  // Handler: Wrong color region drop feedback
  const handleWrongColorDrop = useCallback(
    (pieceColor: ColorId, targetColor: ColorId | 'brick') => {
      sound.playConflict();
      const pieceTheme = COLOR_THEMES[pieceColor];
      const pieceObj = currentLevel.pieces.find((p) => p.color === pieceColor);
      const pieceName = pieceObj ? PIECE_LABELS[pieceObj.type].name : 'Piece';
      if (targetColor === 'brick') {
        setStatusBanner({
          text: `Brick walls block attacks and cannot hold pieces! Place the ${pieceTheme.name} ${pieceName} on a ${pieceTheme.name} tile.`,
          tone: 'warning',
        });
      } else {
        const targetTheme = COLOR_THEMES[targetColor];
        setStatusBanner({
          text: `Color mismatch! The ${pieceTheme.name} ${pieceName} must go in the ${pieceTheme.name} region, not ${targetTheme.name}.`,
          tone: 'warning',
        });
      }
    },
    [currentLevel],
  );

  // Handler: Remove an unlocked piece from the board back to the dock
  const handleRemovePiece = useCallback(
    (color: ColorId) => {
      if (levelWon) return;
      const target = placedPieces.find((p) => p.color === color);
      if (!target || target.locked) return;
      sound.playRemove();
      setPlacedPieces((prev) => prev.filter((p) => p.color !== color));
      setSelectedDockPiece({ color: target.color, type: target.type });
      setStatusBanner({
        text: `Returned ${COLOR_THEMES[color].name} ${PIECE_LABELS[target.type].name} to the tray.`,
        tone: 'info',
      });
    },
    [placedPieces, levelWon],
  );

  // Handler: Start dragging an already-placed piece on the 3D board
  const handleStartBoardDrag = useCallback(
    (color: ColorId, type: PieceType, clientX: number, clientY: number) => {
      if (levelWon) return;
      clearHoverPreview();
      sound.playPickup();
      setPlacedPieces((prev) => prev.filter((p) => p.color !== color));
      setSelectedDockPiece({ color, type });
      setDraggingPiece({ color, type, clientX, clientY });
    },
    [levelWon, clearHoverPreview],
  );

  // Handler: Toggle manual 'X' elimination mark on (row, col)
  const handleToggleXMark = useCallback(
    (row: number, col: number) => {
      if (levelWon) return;
      if (currentLevel.grid[row][col] === 'brick') return;
      if (placedPieces.some((p) => p.row === row && p.col === col)) return;

      sound.playMarkX();
      setManualXMarks((prev) => {
        const copy = prev.map((r) => [...r]);
        copy[row][col] = !copy[row][col];
        return copy;
      });
    },
    [currentLevel, placedPieces, levelWon],
  );

  // Handler: Reveal a smart Hint for the next unplaced (or wrongly placed) piece
  const handleHint = useCallback(() => {
    if (levelWon) return;
    const targetPiece = currentLevel.pieces.find((lp) => {
      const placed = placedPieces.find((p) => p.color === lp.color);
      return (
        !placed ||
        placed.row !== lp.solutionRow ||
        placed.col !== lp.solutionCol
      );
    });

    if (!targetPiece) return;
    sound.playHint();
    setSelectedDockPiece({ color: targetPiece.color, type: targetPiece.type });
    setHintCell({
      row: targetPiece.solutionRow,
      col: targetPiece.solutionCol,
      color: targetPiece.color,
    });
    const theme = COLOR_THEMES[targetPiece.color];
    setStatusBanner({
      text: `Hint: Place the ${theme.name} ${PIECE_LABELS[targetPiece.type].name} on the highlighted gold ring at Row ${targetPiece.solutionRow + 1}, Col ${targetPiece.solutionCol + 1}!`,
      tone: 'info',
    });
  }, [currentLevel, placedPieces, levelWon]);

  // Handler: Advance to next level or previous level
  const handleStepLevel = useCallback(
    (delta: number) => {
      if (currentLevel.id >= 1 && currentLevel.id <= 100) {
        const nextId = Math.max(1, Math.min(100, currentLevel.id + delta));
        setCurrentLevel(getCampaignLevel(nextId));
      } else {
        setCurrentLevel(generateCustomLevel(currentLevel.size));
      }
    },
    [currentLevel],
  );

  useEffect(() => {
    sound.ensureMusicPlaying();
  }, []);

  const toggleMute = () => {
    const nextMuted = !muted;
    sound.muted = nextMuted;
    setMuted(nextMuted);
  };

  const completedCount = completedLevelIds.length;
  const nextUnlockLabel =
    completedCount < 20
      ? 'World 2: Brick Citadel'
      : completedCount < 40
        ? 'World 3: Royal Gardens'
        : completedCount < 60
          ? 'World 4: Prismatic Kingdom'
          : 'World 5: Grandmaster Arena';

  const worldBlueprints = useMemo(
    () => blueprints.filter((bp) => bp.world === selectedWorldTab),
    [blueprints, selectedWorldTab],
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky-100 text-slate-800 select-none flex flex-col">
      {/* Cheerful Daylight Top Navigation Bar — Shows all 4 nav links on both Mobile and Desktop */}
      <header className="relative z-20 shrink-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-1.5 px-3 sm:px-6 py-2 sm:py-2.5 bg-amber-50/95 border-b border-amber-200 shadow-sm">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveModal('none');
          }}
          className="text-base sm:text-xl font-extrabold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 flex items-center gap-1"
        >
          <span className="text-emerald-600">CHESS</span>
          <span className="text-amber-500">DOKU</span>
          <span className="text-blue-600">3D</span>
        </a>

        {/* Zone 2: 4 Concise Single-Line Text Nav Links (Always visible on both Mobile and Desktop!) */}
        <nav className="order-3 md:order-2 w-full md:w-auto flex items-center justify-around md:justify-center gap-2 sm:gap-6 pt-1.5 md:pt-0 border-t border-amber-200/80 md:border-t-0 text-xs sm:text-sm font-medium text-slate-600">
          <button
            onClick={() => setActiveModal('none')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-0.5 ${
              activeModal === 'none'
                ? 'text-amber-700 font-bold underline underline-offset-4'
                : ''
            }`}
          >
            Active Board
          </button>
          <button
            onClick={() => setActiveModal('levels')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-0.5 ${
              activeModal === 'levels'
                ? 'text-amber-700 font-bold underline underline-offset-4'
                : ''
            }`}
          >
            100 Levels
          </button>
          <button
            onClick={() => setActiveModal('custom')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-0.5 ${
              activeModal === 'custom'
                ? 'text-amber-700 font-bold underline underline-offset-4'
                : ''
            }`}
          >
            Custom Arena
          </button>
          <button
            onClick={() => setActiveModal('rules')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-0.5 ${
              activeModal === 'rules'
                ? 'text-amber-700 font-bold underline underline-offset-4'
                : ''
            }`}
          >
            Piece Rules
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action CTA */}
        <div className="order-2 md:order-3 flex items-center shrink-0">
          <button
            onClick={handleHint}
            className="px-3 sm:px-3.5 py-1 sm:py-1.5 text-xs font-bold text-slate-950 bg-amber-400 border border-amber-500/40 rounded-lg hover:bg-amber-300 shadow-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hint</span>
          </button>
        </div>
      </header>

      {/* Main 3D Viewport Area */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <ChessdokuCanvas3D
          level={currentLevel}
          placedPieces={placedPieces}
          manualXMarks={manualXMarks}
          autoShowX={autoShowX}
          selectedDockPiece={selectedDockPiece}
          draggingPiece={draggingPiece}
          markXMode={markXMode}
          cameraPreset={cameraPreset}
          hintCell={hintCell}
          conflicts={conflicts}
          onPlacePiece={handlePlacePiece}
          onRemovePiece={handleRemovePiece}
          onToggleXMark={handleToggleXMark}
          onStartBoardDrag={handleStartBoardDrag}
          onWrongColorDrop={handleWrongColorDrop}
        />

        {/* Compact Top-Center Level Spec & Hearts Banner (Cheerful Daylight White/Cream Card) */}
        <div className="absolute inset-x-0 top-2 z-10 pointer-events-none flex flex-col items-center gap-1 px-3 sm:px-4">
          <div className="pointer-events-auto flex items-center justify-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3.5 py-1 rounded-xl bg-white/95 border border-amber-200 shadow-md text-[11px] sm:text-xs text-slate-600 font-mono-num max-w-[calc(100vw-20px)]">
            {currentLevel.id <= 100 && (
              <button
                onClick={() => handleStepLevel(-1)}
                disabled={currentLevel.id <= 1}
                className="p-0.5 rounded-md hover:bg-amber-100 text-slate-500 hover:text-slate-900 disabled:opacity-30 shrink-0"
                title="Previous Level"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}

            <span className="font-bold text-slate-900 font-sans truncate max-w-[140px] sm:max-w-none">
              Lv {currentLevel.id}: {currentLevel.title}
            </span>
            <span aria-hidden="true" className="shrink-0">
              ·
            </span>
            <span className="whitespace-nowrap shrink-0">
              {currentLevel.size}×{currentLevel.size}
            </span>
            <span aria-hidden="true" className="hidden sm:inline shrink-0">
              ·
            </span>
            <span className="hidden sm:inline whitespace-nowrap shrink-0">
              {currentLevel.difficulty}
            </span>
            <span aria-hidden="true" className="shrink-0">
              ·
            </span>
            <span className="whitespace-nowrap shrink-0">
              {placedPieces.length}/{currentLevel.pieces.length}
              <span className="hidden sm:inline"> Placed</span>
            </span>
            <span aria-hidden="true" className="shrink-0">
              ·
            </span>
            <span
              className="flex items-center gap-0.5 sm:gap-1 shrink-0"
              title="Lives remaining"
            >
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                    i < hearts
                      ? 'text-rose-500 fill-rose-500'
                      : 'text-slate-300 fill-slate-200'
                  }`}
                />
              ))}
            </span>

            {currentLevel.id <= 100 && (
              <button
                onClick={() => handleStepLevel(1)}
                disabled={currentLevel.id >= 100}
                className="p-0.5 rounded-md hover:bg-amber-100 text-slate-500 hover:text-slate-900 disabled:opacity-30 shrink-0"
                title="Next Level"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Interactive Feedback / Rule Banner — Wraps cleanly inside mobile screen width without clipping left/right */}
          {statusBanner && (
            <div
              className={`w-fit max-w-[calc(100vw-24px)] sm:max-w-xl px-3 py-1 rounded-lg text-[11px] sm:text-xs font-medium border shadow-sm transition-colors text-center leading-snug break-words ${
                statusBanner.tone === 'warning'
                  ? 'bg-rose-50/95 border-rose-300 text-rose-800'
                  : statusBanner.tone === 'success'
                    ? 'bg-emerald-50/95 border-emerald-300 text-emerald-800'
                    : 'bg-white/95 border-amber-200 text-slate-700'
              }`}
            >
              {statusBanner.text}
            </div>
          )}
        </div>
      </main>

      {/* Cheerful Daylight Bottom Toolbox & Controls Dock — Compact single row on mobile (Icon-only pieces on mobile, names shown in hover popover) */}
      <footer className="relative z-20 shrink-0 w-full bg-amber-50/95 border-t border-amber-200 shadow-lg flex flex-col items-center">
        {/* Collapse / Expand Toggle Tab */}
        <div className="flex justify-center -mt-5">
          <button
            onClick={() => {
              clearHoverPreview();
              setDockCollapsed((c) => !c);
            }}
            className="px-3 py-0.5 rounded-t-lg bg-amber-50/95 border border-b-0 border-amber-200 text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 whitespace-nowrap shrink-0 shadow-sm"
            title="Toggle Toolbox & Controls (Shortcut: H)"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3 h-3" />
                <span>Show Toolbox</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        {!dockCollapsed && (
          <div className="w-full max-w-4xl px-2 sm:px-4 pt-1.5 pb-2 flex flex-col gap-1.5 sm:gap-2">
            {/* Row 1: Colored Chess Piece Toolbox — Icon-only on mobile, Icon + Name on desktop */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 py-0.5">
              {currentLevel.pieces.map((piece) => {
                const theme = COLOR_THEMES[piece.color];
                const placed = placedPieces.find(
                  (p) => p.color === piece.color,
                );
                const isSelected =
                  selectedDockPiece?.color === piece.color && !placed;
                const isConflicting = conflicts.some(
                  (c) =>
                    c.attacker.color === piece.color ||
                    c.victim.color === piece.color,
                );

                return (
                  <div
                    key={piece.color}
                    onMouseEnter={(e) => {
                      if (!draggingPiece) {
                        showPieceHoverPreview(
                          piece.color,
                          piece.type,
                          e.currentTarget,
                        );
                      }
                    }}
                    onMouseLeave={clearHoverPreview}
                    onPointerDown={(e) => {
                      // Show the 5x5 preview with piece name on mobile touch as well (auto-hides in 3s or when dragging moves)
                      showPieceHoverPreview(
                        piece.color,
                        piece.type,
                        e.currentTarget,
                      );
                      if (piece.locked) return;
                      e.preventDefault();
                      if (placed) {
                        handleRemovePiece(piece.color);
                        return;
                      }
                      sound.playPickup();
                      setMarkXMode(false);
                      setSelectedDockPiece({
                        color: piece.color,
                        type: piece.type,
                      });
                      setDraggingPiece({
                        color: piece.color,
                        type: piece.type,
                        clientX: e.clientX,
                        clientY: e.clientY,
                      });
                    }}
                    className={`relative flex flex-col items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:min-w-[80px] p-1 sm:px-3 sm:py-1.5 rounded-xl border transition-all cursor-grab active:cursor-grabbing shrink-0 ${
                      placed
                        ? isConflicting
                          ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500'
                          : 'bg-slate-100/90 border-slate-200 opacity-75 hover:opacity-100'
                        : isSelected
                          ? 'bg-amber-100/90 border-amber-500 ring-2 ring-amber-400 shadow-md'
                          : 'bg-white border-amber-200/90 hover:border-amber-400 hover:bg-amber-50/60 shadow-sm'
                    }`}
                    style={{
                      borderBottomWidth: '4px',
                      borderBottomColor: theme.tileHex,
                    }}
                  >
                    {/* Status Badge Positioned Cleanly Inside Top-Right Corner */}
                    {placed && (
                      <span
                        className={`absolute top-0.5 right-0.5 sm:top-1.5 sm:right-1.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center text-white shadow ${
                          isConflicting ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        title={
                          piece.locked
                            ? 'Locked starter piece'
                            : 'Placed on board (click to recall)'
                        }
                      >
                        {piece.locked ? (
                          <Lock className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                        ) : (
                          <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                        )}
                      </span>
                    )}

                    <div className="flex items-center justify-center">
                      <ChessPieceIcon
                        type={piece.type}
                        color={piece.color}
                        size={32}
                      />
                    </div>

                    {/* Desktop-only labels; hidden on mobile view so only chess pieces appear in mobile dock */}
                    <span className="hidden sm:block mt-0.5 text-[11px] font-bold text-slate-800 whitespace-nowrap leading-tight">
                      {PIECE_LABELS[piece.type].name}
                    </span>
                    <span
                      className="hidden sm:block text-[10px] font-semibold whitespace-nowrap leading-tight"
                      style={{ color: theme.badgeText }}
                    >
                      {theme.name}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Row 2: Compact Single-Row Utility & Camera Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-amber-200/80 text-[11px] sm:text-xs">
              {/* Left Group: X-Marker Tools */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setAutoShowX((v) => !v)}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 border ${
                    autoShowX
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                      : 'bg-white border-amber-200 text-slate-600 hover:text-slate-900'
                  }`}
                  title="Automatically mark squares attacked by placed pieces with 3D X tokens"
                >
                  <X className="w-3 h-3" />
                  <span>Auto-X: {autoShowX ? 'On' : 'Off'}</span>
                </button>

                <button
                  onClick={() => {
                    setMarkXMode((m) => !m);
                    if (!markXMode) setSelectedDockPiece(null);
                  }}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 border ${
                    markXMode
                      ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                      : 'bg-white border-amber-200 text-slate-600 hover:text-slate-900'
                  }`}
                  title="Tap any empty square on the 3D board to toggle a manual X marker"
                >
                  <span>Mark X</span>
                </button>
              </div>

              {/* Center Group: 3D Camera Angle Presets including Side View */}
              <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-amber-200 shadow-xs">
                <Compass className="w-3.5 h-3.5 text-amber-600 ml-1 mr-0.5 hidden md:inline" />
                {(
                  [
                    ['angled', '3D Tilt'],
                    ['side', 'Side View'],
                    ['top', 'Top'],
                    ['dramatic', 'Iso'],
                  ] as Array<[CameraPreset, string]>
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    onClick={() => setCameraPreset(preset)}
                    className={`px-2 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      cameraPreset === preset
                        ? 'bg-amber-400 text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Right Group: Reset, Levels, Rules, Audio */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => initLevel(currentLevel)}
                  className="px-2 sm:px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-slate-600 hover:text-slate-900 hover:bg-amber-50 font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
                  title="Reset current board"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>

                <button
                  onClick={() => setActiveModal('levels')}
                  className="px-2 sm:px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-slate-600 hover:text-slate-900 hover:bg-amber-50 font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Levels
                </button>

                <button
                  onClick={() => setActiveModal('rules')}
                  className="p-1 rounded-lg bg-white border border-amber-200 text-slate-600 hover:text-slate-900 hover:bg-amber-50 transition-colors"
                  title="Chess Piece Attack Rules"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={toggleMute}
                  className="p-1 rounded-lg bg-white border border-amber-200 text-slate-600 hover:text-slate-900 hover:bg-amber-50 transition-colors"
                  title={muted ? 'Unmute Audio' : 'Mute Audio'}
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </footer>

      {/* 5×5 Mini Movement Preview Popover on Toolbox Piece Hover (Shows piece name + 5x5 moves, disappears after 3s) */}
      {hoverPreview && !draggingPiece && (
        <div
          key={hoverPreview.key}
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full pb-2.5"
          style={{
            left: hoverPreview.centerX,
            top: hoverPreview.topY,
          }}
        >
          <div className="w-56 bg-white border-2 border-amber-200 rounded-2xl p-3 shadow-2xl flex flex-col items-center">
            {/* Prominent Piece Name & Color Header (Crucial for Mobile Icon-Only Dock!) */}
            <div className="flex items-center justify-between w-full text-xs mb-2 pb-1.5 border-b border-amber-100">
              <span
                className="font-bold text-sm"
                style={{ color: COLOR_THEMES[hoverPreview.color].badgeText }}
              >
                {COLOR_THEMES[hoverPreview.color].name}{' '}
                {PIECE_LABELS[hoverPreview.type].name}
              </span>
              <span className="text-[10px] text-slate-500 font-mono-num">
                5×5 Move Area
              </span>
            </div>

            {/* 5×5 Mini Chessboard Grid */}
            <div className="grid grid-cols-5 gap-1 p-1.5 bg-amber-50/80 rounded-xl border border-amber-200/80">
              {Array.from({ length: 5 }).map((_, r) =>
                Array.from({ length: 5 }).map((__, c) => {
                  const isCenter = r === 2 && c === 2;
                  const isAttacked = hoverAttackedSet.has(`${r},${c}`);
                  const theme = COLOR_THEMES[hoverPreview.color];

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold border transition-colors ${
                        isCenter
                          ? 'shadow-sm'
                          : isAttacked
                            ? ''
                            : (r + c) % 2 === 0
                              ? 'bg-white border-amber-100'
                              : 'bg-amber-100/50 border-amber-200/50'
                      }`}
                      style={
                        isCenter
                          ? {
                              backgroundColor: theme.tileHex,
                              borderColor: '#FFFFFF',
                            }
                          : isAttacked
                            ? {
                                backgroundColor: theme.badgeBg,
                                borderColor: theme.tileHex,
                                color: theme.badgeText,
                              }
                            : undefined
                      }
                    >
                      {isCenter ? (
                        <ChessPieceIcon
                          type={hoverPreview.type}
                          color={hoverPreview.color}
                          size={22}
                        />
                      ) : isAttacked ? (
                        <span>×</span>
                      ) : null}
                    </div>
                  );
                }),
              )}
            </div>

            {/* Concise Rule Description */}
            <p className="text-[10px] text-slate-600 text-center mt-2 leading-snug">
              {PIECE_LABELS[hoverPreview.type].rule}
            </p>
          </div>
        </div>
      )}

      {/* Floating 2D Drag Ghost Icon when dragging a piece with pointer/touch (No name or box blocking the board) */}
      {draggingPiece && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center drop-shadow-xl"
          style={{
            left: draggingPiece.clientX,
            top: draggingPiece.clientY,
          }}
        >
          <ChessPieceIcon
            type={draggingPiece.type}
            color={draggingPiece.color}
            size={48}
          />
        </div>
      )}

      {/* Level Complete Victory Modal ("Checkmate energy!") */}
      {levelWon && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border-2 border-amber-200 rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-600 mb-3">
              <Trophy className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 font-display">
              Checkmate Energy!
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Level {currentLevel.id} ({currentLevel.title}) Complete — every
              colored piece stands undefeated in its own territory!
            </p>

            {/* Next Item Unlock Progress Bar */}
            <div className="w-full mt-5 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-left">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                <span className="font-semibold text-slate-900">
                  Next Milestone: {nextUnlockLabel}
                </span>
                <span className="font-mono-num font-bold text-amber-700">
                  {((completedCount - 1) % 20) + 1}/20
                </span>
              </div>
              <div className="w-full h-2.5 bg-amber-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${((((completedCount - 1) % 20) + 1) / 20) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 w-full mt-6">
              <button
                onClick={() => initLevel(currentLevel)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Replay
              </button>
              <button
                onClick={() => handleStepLevel(1)}
                className="flex-1 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-sm font-bold text-white shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                Next Level
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: 100 Campaign Levels Selector across 5 Worlds (Wider box & Zero Scrollbars!) */}
      {activeModal === 'levels' && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-5xl bg-white border-2 border-amber-200 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col max-h-[92vh] no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-amber-100">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
                  100 Chessdoku Campaign Levels
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                  {completedLevelIds.filter((id) => id <= 100).length}/100
                  Levels Solved · 5 Worlds from 3×3 Starter Park to 8×8
                  Grandmaster Arena
                </p>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-slate-600 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 5 World Filter Tabs — Clean 5-column grid with zero scrollbars */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 pb-2">
              {[
                { world: 1, name: 'World 1: Starter (1–20)' },
                { world: 2, name: 'World 2: Citadel (21–40)' },
                { world: 3, name: 'World 3: Gardens (41–60)' },
                { world: 4, name: 'World 4: Kingdom (61–80)' },
                { world: 5, name: 'World 5: Grandmaster (81–100)' },
              ].map((tab) => (
                <button
                  key={tab.world}
                  onClick={() => setSelectedWorldTab(tab.world)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors text-center truncate border ${
                    selectedWorldTab === tab.world
                      ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-xs'
                      : 'bg-amber-50/70 border-amber-200 text-slate-600 hover:text-slate-900 hover:bg-amber-100/70'
                  }`}
                >
                  {tab.name}
                </button>
              ))}
            </div>

            {/* 20 Levels of Selected World in 5-Column Grid (Fits cleanly with no scrollbar) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 overflow-y-auto no-scrollbar py-2">
              {worldBlueprints.map((bp) => {
                const isDone = completedLevelIds.includes(bp.id);
                const isCurrent = currentLevel.id === bp.id;
                return (
                  <button
                    key={bp.id}
                    onClick={() => {
                      setCurrentLevel(getCampaignLevel(bp.id));
                      setActiveModal('none');
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-colors flex flex-col justify-between ${
                      isCurrent
                        ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400'
                        : isDone
                          ? 'bg-emerald-50/60 border-emerald-300 hover:border-emerald-500'
                          : 'bg-slate-50/80 border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-num">
                        <span>
                          #{bp.id} · {bp.size}×{bp.size}
                        </span>
                        {isDone && (
                          <span className="text-emerald-600 font-sans font-bold flex items-center gap-0.5">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                        {bp.title}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-200/80 text-[10px] text-slate-500">
                      <span>{bp.difficulty}</span>
                      <span>{bp.numColors} Colors</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Custom Procedural Board Generator */}
      {activeModal === 'custom' && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border-2 border-amber-200 rounded-2xl p-6 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-amber-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900 font-display">
                  Custom Chessdoku Generator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Procedurally generate an unlimited number of guaranteed
                  unique-solution 3D puzzles.
                </p>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-slate-600 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
              {[
                {
                  size: 3,
                  label: '3×3 Mini',
                  desc: '3 Colors · Fast warm-up',
                },
                {
                  size: 4,
                  label: '4×4 Classic',
                  desc: '4 Colors · 1 Brick Wall',
                },
                {
                  size: 5,
                  label: '5×5 Tactical',
                  desc: '5 Colors · 2 Brick Walls',
                },
                {
                  size: 6,
                  label: '6×6 Royal',
                  desc: '6 Colors · 3 Brick Walls',
                },
                {
                  size: 7,
                  label: '7×7 Master',
                  desc: '7 Colors · 5 Brick Walls',
                },
                {
                  size: 8,
                  label: '8×8 Grand',
                  desc: '8 Colors · 7 Brick Walls',
                },
              ].map((opt) => (
                <button
                  key={opt.size}
                  onClick={() => {
                    setCurrentLevel(generateCustomLevel(opt.size));
                    setActiveModal('none');
                  }}
                  className="p-4 rounded-xl bg-amber-50/60 hover:bg-amber-100/70 border border-amber-200 hover:border-amber-400 text-left transition-all flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-slate-900 font-display group-hover:text-amber-700">
                      {opt.label}
                    </span>
                    <Shuffle className="w-3.5 h-3.5 text-amber-600 group-hover:text-amber-800" />
                  </div>
                  <span className="text-xs text-slate-600 mt-1.5">
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Chessdoku Piece Rules & Color Territory Guide (Wider 3-column layout, Zero Scrollbars!) */}
      {activeModal === 'rules' && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-4xl bg-white border-2 border-amber-200 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-amber-100">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
                  How to Play Chessdoku 3D
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hover or touch any piece in the bottom tray to inspect its 5×5
                  move area for 3 seconds!
                </p>
              </div>
              <button
                onClick={() => setActiveModal('none')}
                className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-slate-600 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Core Rules in a Wider 3-Column Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3 text-xs text-slate-600">
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-slate-900 mb-1">
                  1. One Piece Per Color Territory
                </div>
                Every color region has its own assigned chess piece in the bottom
                tray. Drag or tap to place the Green piece in the Green territory,
                Yellow in Yellow, and so on.
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-slate-900 mb-1">
                  2. Zero Mutual Attacks
                </div>
                No placed piece is allowed to attack any other placed piece on the
                board! Even if a Pawn cannot attack backwards, a Queen or Bishop
                still cannot attack that Pawn.
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-slate-900 mb-1">
                  3. Brick Walls & X-Markers
                </div>
                3D brick walls block sliding attacks from Rooks, Bishops, and
                Queens (Knights jump over walls). Use Auto-X or Mark X to cross
                out impossible squares.
              </div>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-4 mb-2">
              Chess Piece Attack Patterns
            </h3>

            {/* 6 Pieces in a 3-Column Grid so everything fits on screen with zero scrollbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  ['king', 'green'],
                  ['queen', 'red'],
                  ['rook', 'blue'],
                  ['bishop', 'yellow'],
                  ['knight', 'purple'],
                  ['pawn', 'orange'],
                ] as Array<[PieceType, ColorId]>
              ).map(([type, sampleColor]) => (
                <div
                  key={type}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="shrink-0">
                    <ChessPieceIcon type={type} color={sampleColor} size={34} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {PIECE_LABELS[type].name}
                    </div>
                    <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                      {PIECE_LABELS[type].rule}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
