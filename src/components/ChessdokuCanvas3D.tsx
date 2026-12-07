import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  COLOR_THEMES,
  ChessdokuLevel,
  ColorId,
  ConflictPair,
  PieceType,
  PlacedPiece,
  computeAutoMarkedGrid,
  doPiecesConflict,
  getAttackedCells,
} from '../game/chessdokuLogic';
import {
  createBrickObstacle3D,
  createChessPiece3D,
  createXMarker3D,
} from '../game/chessPieces3D';

export interface DraggingPieceState {
  color: ColorId;
  type: PieceType;
  clientX: number;
  clientY: number;
}

export type CameraPreset = 'angled' | 'side' | 'top' | 'dramatic';

interface ChessdokuCanvas3DProps {
  level: ChessdokuLevel;
  placedPieces: PlacedPiece[];
  manualXMarks: boolean[][];
  autoShowX: boolean;
  selectedDockPiece: { color: ColorId; type: PieceType } | null;
  draggingPiece: DraggingPieceState | null;
  markXMode: boolean;
  cameraPreset: CameraPreset;
  hintCell: { row: number; col: number; color: ColorId } | null;
  conflicts: ConflictPair[];
  onPlacePiece: (color: ColorId, type: PieceType, row: number, col: number) => void;
  onRemovePiece: (color: ColorId) => void;
  onToggleXMark: (row: number, col: number) => void;
  onStartBoardDrag: (color: ColorId, type: PieceType, clientX: number, clientY: number) => void;
  onWrongColorDrop: (pieceColor: ColorId, targetColor: ColorId | 'brick') => void;
}

// Module-scope reusable math helpers (Zero GC in render loop)
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);
const _intersectPt = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3(0, 0, 0);

// Detect software WebGL once from GPU renderer string
const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
})();

export const ChessdokuCanvas3D: React.FC<ChessdokuCanvas3DProps> = ({
  level,
  placedPieces,
  manualXMarks,
  autoShowX,
  selectedDockPiece,
  draggingPiece,
  markXMode,
  cameraPreset,
  hintCell,
  conflicts,
  onPlacePiece,
  onRemovePiece,
  onToggleXMark,
  onStartBoardDrag,
  onWrongColorDrop,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store latest props in refs so event handlers & animation loop never use stale state
  const propsRef = useRef({
    level,
    placedPieces,
    manualXMarks,
    autoShowX,
    selectedDockPiece,
    draggingPiece,
    markXMode,
    cameraPreset,
    hintCell,
    conflicts,
    onPlacePiece,
    onRemovePiece,
    onToggleXMark,
    onStartBoardDrag,
    onWrongColorDrop,
  });
  propsRef.current = {
    level,
    placedPieces,
    manualXMarks,
    autoShowX,
    selectedDockPiece,
    draggingPiece,
    markXMode,
    cameraPreset,
    hintCell,
    conflicts,
    onPlacePiece,
    onRemovePiece,
    onToggleXMark,
    onStartBoardDrag,
    onWrongColorDrop,
  };

  // Three.js scene references
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    boardGroup: THREE.Group;
    piecesGroup: THREE.Group;
    xMarkersGroup: THREE.Group;
    previewGroup: THREE.Group;
    conflictsGroup: THREE.Group;
    tileMeshes: THREE.Mesh[];
    ghostPieceMesh: THREE.Group | null;
    ghostPieceKey: string;
    hoveredCell: { row: number; col: number } | null;
    cameraTransitioning: boolean;
    rebuildBoard: () => void;
    rebuildPiecesAndMarkers: () => void;
    updatePreview: () => void;
  } | null>(null);

  // Initialize WebGLRenderer & Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    // Procedural Cheerful Sunny Sky & Park Backdrop Texture
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = 512;
    bgCanvas.height = 512;
    const bgCtx = bgCanvas.getContext('2d')!;
    const skyGrad = bgCtx.createLinearGradient(0, 0, 0, 512);
    skyGrad.addColorStop(0.0, '#7DD3FC'); // Bright sky blue
    skyGrad.addColorStop(0.45, '#BAE6FD'); // Soft baby blue
    skyGrad.addColorStop(0.68, '#FEF9C3'); // Warm sunlit horizon
    skyGrad.addColorStop(0.72, '#BBF7D0'); // Sunny park lawn stripe
    skyGrad.addColorStop(1.0, '#FDE68A'); // Warm sandy park plaza
    bgCtx.fillStyle = skyGrad;
    bgCtx.fillRect(0, 0, 512, 512);

    // Fluffy white daytime clouds in the sky
    bgCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const drawCloud = (cx: number, cy: number, s: number) => {
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
      bgCtx.arc(cx + 18 * s, cy - 6 * s, 26 * s, 0, Math.PI * 2);
      bgCtx.arc(cx + 38 * s, cy, 20 * s, 0, Math.PI * 2);
      bgCtx.fill();
    };
    drawCloud(70, 95, 1.1);
    drawCloud(260, 65, 1.3);
    drawCloud(415, 110, 0.95);

    const bgTexture = new THREE.CanvasTexture(bgCanvas);
    bgTexture.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTexture;
    scene.fog = new THREE.FogExp2(0xfef3c7, 0.014);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 7.8, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio RoomEnvironment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-Point Cheerful Daylight Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xfef08a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    keyLight.position.set(6, 12, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    const d = 7.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // Soft warm contact shadow directly under the board plinth
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(120, 53, 15, 0.28)');
    grad.addColorStop(0.65, 'rgba(120, 53, 15, 0.1)');
    grad.addColorStop(1, 'rgba(120, 53, 15, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);
    contactShadowTex.colorSpace = THREE.SRGBColorSpace;
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      }),
    );
    contactShadowPlane.position.y = -0.31;
    scene.add(contactShadowPlane);

    // Cheerful Sunlit Sandy Park Plaza & Grassy Meadow Ring
    const plazaFloor = new THREE.Mesh(
      new THREE.CircleGeometry(10.5, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FDE68A'),
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.08,
      }),
    );
    plazaFloor.position.y = -0.33;
    plazaFloor.receiveShadow = !isSoftwareGl;
    scene.add(plazaFloor);

    const lawnFloor = new THREE.Mesh(
      new THREE.RingGeometry(10.4, 55, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#86EFAC'),
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.08,
      }),
    );
    lawnFloor.position.y = -0.34;
    lawnFloor.receiveShadow = !isSoftwareGl;
    scene.add(lawnFloor);

    // Stylized Cheerful 3D Park Trees around the outer park lawn
    const parkDecorGroup = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#92400E'),
      roughness: 0.75,
      envMapIntensity: 0.15,
    });
    const leavesMatA = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22C55E'),
      roughness: 0.65,
      envMapIntensity: 0.2,
    });
    const leavesMatB = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4ADE80'),
      roughness: 0.65,
      envMapIntensity: 0.2,
    });
    const treePositions = [
      [-9.5, -8.5, 1.1],
      [9.8, -8.2, 0.95],
      [-11.2, -3.5, 0.85],
      [11.0, -2.8, 1.05],
      [-8.8, 8.8, 0.9],
      [9.2, 8.6, 1.0],
    ];
    for (const [tx, tz, ts] of treePositions) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 1.1, 12),
        trunkMat,
      );
      trunk.position.y = 0.55;
      trunk.castShadow = !isSoftwareGl;
      tree.add(trunk);

      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 14), leavesMatA);
      c1.position.set(0, 1.35, 0);
      c1.castShadow = !isSoftwareGl;
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), leavesMatB);
      c2.position.set(0.35, 1.65, 0.2);
      c2.castShadow = !isSoftwareGl;
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 14), leavesMatB);
      c3.position.set(-0.32, 1.6, -0.2);
      c3.castShadow = !isSoftwareGl;
      tree.add(c1, c2, c3);

      tree.position.set(tx, -0.34, tz);
      tree.scale.setScalar(ts);
      parkDecorGroup.add(tree);
    }
    scene.add(parkDecorGroup);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    controls.target.copy(_targetLookAt);

    controls.addEventListener('start', () => {
      if (sceneRef.current) {
        sceneRef.current.cameraTransitioning = false;
      }
    });

    // Scene Layer Groups
    const boardGroup = new THREE.Group();
    const piecesGroup = new THREE.Group();
    const xMarkersGroup = new THREE.Group();
    const previewGroup = new THREE.Group();
    const conflictsGroup = new THREE.Group();
    scene.add(boardGroup, piecesGroup, xMarkersGroup, previewGroup, conflictsGroup);

    const tileMeshes: THREE.Mesh[] = [];

    // Helper to convert (row, col) to 3D world (x, z)
    const getCellWorldPos = (row: number, col: number, size: number) => {
      const offset = (size - 1) / 2;
      return {
        x: col - offset,
        z: row - offset,
      };
    };

    // Dispose helper
    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        child.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) {
              m.material.forEach((mat) => mat.dispose());
            } else {
              m.material?.dispose();
            }
          }
        });
      }
    };

    // Rebuild 3D Board Tiles, Borders, and Brick Walls
    const rebuildBoard = () => {
      clearGroup(boardGroup);
      tileMeshes.length = 0;

      const { level: curLevel } = propsRef.current;
      const { size, grid } = curLevel;

      // 1. Cheerful Warm Honey-Wood & White Board Plinth
      const boardOuterSize = size + 0.56;
      const plinthMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D97706'),
        roughness: 0.45,
        metalness: 0.08,
        envMapIntensity: 0.25,
      });
      const plinthMesh = new THREE.Mesh(
        new THREE.BoxGeometry(boardOuterSize, 0.3, boardOuterSize),
        plinthMat,
      );
      plinthMesh.position.y = -0.15;
      plinthMesh.receiveShadow = !isSoftwareGl;
      plinthMesh.castShadow = !isSoftwareGl;
      boardGroup.add(plinthMesh);

      // Crisp White inner frame cushion (just like the white rounded board border in the reference images!)
      const innerFrameMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFFFFF'),
        roughness: 0.3,
        metalness: 0.02,
        envMapIntensity: 0.2,
      });
      const innerFrameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(size + 0.22, 0.15, size + 0.22),
        innerFrameMat,
      );
      innerFrameMesh.position.y = -0.02;
      innerFrameMesh.receiveShadow = !isSoftwareGl;
      boardGroup.add(innerFrameMesh);

      // 4 Metallic Gold Corner Caps on the Plinth
      const cornerMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FACC15'),
        roughness: 0.22,
        metalness: 0.85,
      });
      const halfOuter = boardOuterSize / 2 - 0.08;
      for (const [cx, cz] of [
        [-halfOuter, -halfOuter],
        [halfOuter, -halfOuter],
        [-halfOuter, halfOuter],
        [halfOuter, halfOuter],
      ]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16), cornerMat);
        cap.position.set(cx, -0.14, cz);
        boardGroup.add(cap);
      }

      // 2. Colored Region Tiles & Brick Obstacles
      const tileGeo = new THREE.BoxGeometry(0.94, 0.14, 0.94);

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const region = grid[r][c];
          const { x, z } = getCellWorldPos(r, c, size);

          if (region === 'brick') {
            // Stone base tile + 3D Brick Wall Obstacle
            const stoneMat = new THREE.MeshStandardMaterial({
              color: new THREE.Color('#78716C'),
              roughness: 0.7,
              metalness: 0.05,
            });
            const tileMesh = new THREE.Mesh(tileGeo, stoneMat);
            tileMesh.position.set(x, 0.07, z);
            tileMesh.receiveShadow = !isSoftwareGl;
            tileMesh.userData = { row: r, col: c, region };
            boardGroup.add(tileMesh);
            tileMeshes.push(tileMesh);

            const brickWall = createBrickObstacle3D();
            brickWall.position.set(x, 0.14, z);
            boardGroup.add(brickWall);
          } else {
            const theme = COLOR_THEMES[region];
            // Alternate slight checkerboard luminance within the same color region
            const isAlt = (r + c) % 2 === 1;
            const tileMat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(isAlt ? theme.tileHex : theme.tileDarkHex),
              roughness: 0.62,
              metalness: 0.02,
              envMapIntensity: 0.14,
            });
            const tileMesh = new THREE.Mesh(tileGeo, tileMat);
            tileMesh.position.set(x, 0.07, z);
            tileMesh.receiveShadow = !isSoftwareGl;
            tileMesh.userData = { row: r, col: c, region };
            boardGroup.add(tileMesh);
            tileMeshes.push(tileMesh);
          }

          // 3. Raised White Region Boundary Lines between DIFFERENT color regions
          const borderMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color('#FFFFFF'),
            roughness: 0.3,
            metalness: 0.05,
          });
          // Right boundary
          if (c + 1 < size && grid[r][c + 1] !== region) {
            const vWall = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.165, 1.0), borderMat);
            vWall.position.set(x + 0.5, 0.08, z);
            boardGroup.add(vWall);
          }
          // Bottom boundary
          if (r + 1 < size && grid[r + 1][c] !== region) {
            const hWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.165, 0.065), borderMat);
            hWall.position.set(x, 0.08, z + 0.5);
            boardGroup.add(hWall);
          }
        }
      }
    };

    // Rebuild 3D Placed Chess Pieces, X-Markers, and Conflict Beams
    const rebuildPiecesAndMarkers = () => {
      clearGroup(piecesGroup);
      clearGroup(xMarkersGroup);
      clearGroup(conflictsGroup);

      const {
        level: curLevel,
        placedPieces: curPlaced,
        manualXMarks: curManualX,
        autoShowX: curAutoX,
        conflicts: curConflicts,
        hintCell: curHint,
      } = propsRef.current;
      const { size, grid } = curLevel;

      const occupiedMap = new Map<string, PlacedPiece>();
      const conflictColors = new Set<ColorId>();
      for (const conf of curConflicts) {
        conflictColors.add(conf.attacker.color);
        conflictColors.add(conf.victim.color);
      }

      // 1. Render Placed 3D Chess Pieces
      for (const p of curPlaced) {
        occupiedMap.set(`${p.row},${p.col}`, p);
        const { x, z } = getCellWorldPos(p.row, p.col, size);
        const pieceMesh = createChessPiece3D(p.type, p.color, false);
        pieceMesh.position.set(x, 0.14, z);
        pieceMesh.userData = { placedPiece: p };
        piecesGroup.add(pieceMesh);

        // If pre-placed locked clue piece, add a subtle metallic silver lock ring at its base
        if (p.locked) {
          const lockRing = new THREE.Mesh(
            new THREE.RingGeometry(0.39, 0.45, 28).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
              color: 0xfef08a,
              side: THREE.DoubleSide,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            }),
          );
          lockRing.position.set(x, 0.15, z);
          piecesGroup.add(lockRing);
        }

        // If piece is involved in an active conflict, add a red warning halo beneath it
        if (conflictColors.has(p.color)) {
          const warnRing = new THREE.Mesh(
            new THREE.RingGeometry(0.38, 0.47, 28).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
              color: 0xef4444,
              side: THREE.DoubleSide,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            }),
          );
          warnRing.position.set(x, 0.155, z);
          conflictsGroup.add(warnRing);
        }
      }

      // 2. Render Conflict Laser Beams between attacking/canceling pieces
      for (const conf of curConflicts) {
        const p1 = getCellWorldPos(conf.attacker.row, conf.attacker.col, size);
        const p2 = getCellWorldPos(conf.victim.row, conf.victim.col, size);
        const start = new THREE.Vector3(p1.x, 0.55, p1.z);
        const end = new THREE.Vector3(p2.x, 0.55, p2.z);
        const dist = start.distanceTo(end);
        const mid = start.clone().lerp(end, 0.5);

        const beamGeo = new THREE.CylinderGeometry(0.04, 0.04, dist, 12);
        beamGeo.rotateX(Math.PI / 2);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xff2222,
        });
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamMesh.position.copy(mid);
        beamMesh.lookAt(end);
        conflictsGroup.add(beamMesh);
      }

      // 3. Render 3D 'X' Elimination Markers (Manual + Auto-Attacked/Region-Occupied)
      const { attackedBy, regionOccupied } = computeAutoMarkedGrid(curPlaced, size, grid);

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === 'brick') continue;
          if (occupiedMap.has(`${r},${c}`)) continue;

          const isManual = Boolean(curManualX[r]?.[c]);
          const isAuto =
            curAutoX && (attackedBy[r][c].length > 0 || regionOccupied[r][c]);

          if (isManual || isAuto) {
            const { x, z } = getCellWorldPos(r, c, size);
            const xMesh = createXMarker3D(isManual);
            xMesh.position.set(x, 0.145, z);
            xMarkersGroup.add(xMesh);
          }
        }
      }

      // 4. Render Hint Cell Highlight if active
      if (curHint) {
        const { x, z } = getCellWorldPos(curHint.row, curHint.col, size);
        const hintRing = new THREE.Mesh(
          new THREE.RingGeometry(0.32, 0.44, 32).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: 0xfde047,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        );
        hintRing.position.set(x, 0.16, z);
        conflictsGroup.add(hintRing);
      }
    };

    // Update Hover / Drag Attack Preview & Ghost Piece
    const updatePreview = () => {
      if (!sceneRef.current) return;
      clearGroup(previewGroup);

      const {
        level: curLevel,
        placedPieces: curPlaced,
        selectedDockPiece: curSelected,
        draggingPiece: curDragging,
      } = propsRef.current;
      const { size, grid } = curLevel;

      const activePiece = curDragging || curSelected;
      const hovered = sceneRef.current.hoveredCell;

      // Update floating 3D ghost piece when dragging
      if (curDragging) {
        const key = `${curDragging.color}-${curDragging.type}`;
        if (sceneRef.current.ghostPieceKey !== key || !sceneRef.current.ghostPieceMesh) {
          if (sceneRef.current.ghostPieceMesh) {
            scene.remove(sceneRef.current.ghostPieceMesh);
          }
          sceneRef.current.ghostPieceMesh = createChessPiece3D(
            curDragging.type,
            curDragging.color,
            true,
          );
          sceneRef.current.ghostPieceKey = key;
          scene.add(sceneRef.current.ghostPieceMesh);
        }
        sceneRef.current.ghostPieceMesh.visible = true;
      } else if (sceneRef.current.ghostPieceMesh) {
        sceneRef.current.ghostPieceMesh.visible = false;
      }

      if (!hovered) return;
      const { row, col } = hovered;
      if (row < 0 || row >= size || col < 0 || col >= size) return;

      const targetRegion = grid[row][col];
      const { x, z } = getCellWorldPos(row, col, size);

      if (!activePiece) {
        // Subtle white hover frame when browsing the board
        const hoverFrame = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.45, 4).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        hoverFrame.position.set(x, 0.155, z);
        previewGroup.add(hoverFrame);
        return;
      }

      // Check if hovered tile matches the active piece's color region
      const isMatchingRegion = targetRegion === activePiece.color;

      // Check if placing at (row, col) would conflict with any other placed piece
      let hasConflict = false;
      for (const existing of curPlaced) {
        if (existing.color === activePiece.color) continue;
        if (
          doPiecesConflict(
            { type: activePiece.type, row, col },
            existing,
            size,
            grid,
          ).conflicts
        ) {
          hasConflict = true;
          break;
        }
      }

      const ringColor = !isMatchingRegion
        ? 0xef4444 // Wrong color region
        : hasConflict
          ? 0xf97316 // Warning: would attack or be attacked!
          : 0x4ade80; // Safe valid placement!

      const targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.34, 0.45, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      targetRing.position.set(x, 0.16, z);
      previewGroup.add(targetRing);

      // If hovered over a non-brick tile, preview all squares this piece would attack from (row, col)!
      if (targetRegion !== 'brick') {
        const attackedCells = getAttackedCells(activePiece.type, row, col, size, grid);
        const dotGeo = new THREE.RingGeometry(0.14, 0.24, 24).rotateX(-Math.PI / 2);
        const dotMat = new THREE.MeshBasicMaterial({
          color: isMatchingRegion ? 0xfef08a : 0xfca5a5,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });

        for (const cell of attackedCells) {
          const pos = getCellWorldPos(cell.row, cell.col, size);
          const dot = new THREE.Mesh(dotGeo, dotMat);
          dot.position.set(pos.x, 0.155, pos.z);
          previewGroup.add(dot);
        }
      }
    };

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      boardGroup,
      piecesGroup,
      xMarkersGroup,
      previewGroup,
      conflictsGroup,
      tileMeshes,
      ghostPieceMesh: null,
      ghostPieceKey: '',
      hoveredCell: null,
      cameraTransitioning: true,
      rebuildBoard,
      rebuildPiecesAndMarkers,
      updatePreview,
    };

    rebuildBoard();
    rebuildPiecesAndMarkers();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast helper from client coordinates
    const getBoardHitFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouse, camera);

      const hits = _raycaster.intersectObjects(tileMeshes, false);
      if (hits.length > 0) {
        const { row, col } = hits[0].object.userData as { row: number; col: number };
        return { row, col, point: hits[0].point };
      }

      // Fallback plane intersection for smooth ghost dragging near board edges
      if (_raycaster.ray.intersectPlane(_plane, _intersectPt)) {
        const { size } = propsRef.current.level;
        const offset = (size - 1) / 2;
        const col = Math.round(_intersectPt.x + offset);
        const row = Math.round(_intersectPt.z + offset);
        if (row >= 0 && row < size && col >= 0 && col < size) {
          return { row, col, point: _intersectPt.clone() };
        }
        return { row: -1, col: -1, point: _intersectPt.clone() };
      }
      return null;
    };

    // Canvas pointer down: check if user clicked/dragged a placed piece or a board tile
    let pointerDownPos: { x: number; y: number } | null = null;
    let pointerDownCell: { row: number; col: number } | null = null;

    const handleCanvasPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const hit = getBoardHitFromClient(e.clientX, e.clientY);
      if (!hit || hit.row < 0) return;

      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerDownCell = { row: hit.row, col: hit.col };

      // Check if there is an unlocked placed piece on this cell
      const existing = propsRef.current.placedPieces.find(
        (p) => p.row === hit.row && p.col === hit.col,
      );
      if (existing && !existing.locked) {
        // Temporarily disable OrbitControls rotation while dragging a piece on the board
        controls.enabled = false;
        propsRef.current.onStartBoardDrag(existing.color, existing.type, e.clientX, e.clientY);
      }
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      const hit = getBoardHitFromClient(e.clientX, e.clientY);
      const prevHovered = sceneRef.current?.hoveredCell;
      const nextHovered = hit && hit.row >= 0 ? { row: hit.row, col: hit.col } : null;

      // Move 3D ghost piece smoothly to pointer intersection
      if (sceneRef.current?.ghostPieceMesh && hit?.point) {
        const size = propsRef.current.level.size;
        if (nextHovered) {
          const snapped = getCellWorldPos(nextHovered.row, nextHovered.col, size);
          sceneRef.current.ghostPieceMesh.position.set(snapped.x, 0.34, snapped.z);
        } else {
          sceneRef.current.ghostPieceMesh.position.set(hit.point.x, 0.38, hit.point.z);
        }
      }

      if (
        prevHovered?.row !== nextHovered?.row ||
        prevHovered?.col !== nextHovered?.col
      ) {
        if (sceneRef.current) {
          sceneRef.current.hoveredCell = nextHovered;
          sceneRef.current.updatePreview();
        }
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      controls.enabled = true;
      const curDragging = propsRef.current.draggingPiece;
      const hit = getBoardHitFromClient(e.clientX, e.clientY);

      if (curDragging) {
        if (hit && hit.row >= 0) {
          const targetReg = propsRef.current.level.grid[hit.row][hit.col];
          if (targetReg === curDragging.color) {
            propsRef.current.onPlacePiece(
              curDragging.color,
              curDragging.type,
              hit.row,
              hit.col,
            );
          } else {
            propsRef.current.onWrongColorDrop(curDragging.color, targetReg);
          }
        }
        pointerDownPos = null;
        pointerDownCell = null;
        return;
      }

      // Check if it was a clean click/tap (not a camera orbit drag)
      if (pointerDownPos && pointerDownCell && hit && hit.row >= 0) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.hypot(dx, dy) < 10 && hit.row === pointerDownCell.row && hit.col === pointerDownCell.col) {
          const { row, col } = hit;
          const {
            level: curLevel,
            placedPieces: curPlaced,
            selectedDockPiece: curSelected,
            markXMode: curMarkX,
          } = propsRef.current;

          const existing = curPlaced.find((p) => p.row === row && p.col === col);
          if (existing) {
            if (!existing.locked) {
              propsRef.current.onRemovePiece(existing.color);
            }
          } else if (curMarkX) {
            propsRef.current.onToggleXMark(row, col);
          } else if (curSelected) {
            const targetReg = curLevel.grid[row][col];
            if (targetReg === curSelected.color) {
              propsRef.current.onPlacePiece(curSelected.color, curSelected.type, row, col);
            } else {
              propsRef.current.onWrongColorDrop(curSelected.color, targetReg);
            }
          } else {
            // If player taps a cell whose color piece isn't placed yet, or taps to toggle X mark
            propsRef.current.onToggleXMark(row, col);
          }
        }
      }

      pointerDownPos = null;
      pointerDownCell = null;
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', handleCanvasPointerDown);
    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);

    // Resize listener + ResizeObserver for dock collapse/expand
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Paced Animation Loop (supports software WebGL fenceSync via afterDraw)
    let frameId = 0;
    let isDisposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Smoothly damp camera toward active preset when cameraTransitioning is true
      if (sceneRef.current?.cameraTransitioning) {
        const size = propsRef.current.level.size;
        const aspectFactor = camera.aspect < 1 ? Math.min(1.38, 0.92 / camera.aspect) : 1.0;
        const distScale = (size * 0.78 + 3.3) * aspectFactor;
        const preset = propsRef.current.cameraPreset;
        if (preset === 'top') {
          _targetCamPos.set(0, distScale * 1.32, 0.35);
        } else if (preset === 'side') {
          _targetCamPos.set(0, distScale * 0.44, distScale * 1.06);
        } else if (preset === 'dramatic') {
          _targetCamPos.set(-distScale * 0.56, distScale * 0.68, distScale * 0.94);
        } else {
          // 'angled' default: rich 3D tilt showing both board squares and tall side profiles of pieces
          _targetCamPos.set(0, distScale * 0.78, distScale * 0.92);
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5, delta);
        controls.target.lerp(_targetLookAt, 1 - Math.exp(-6 * delta));

        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          sceneRef.current.cameraTransitioning = false;
        }
      }

      // Gentle hover bob on floating ghost piece if dragging
      if (sceneRef.current?.ghostPieceMesh && sceneRef.current.ghostPieceMesh.visible) {
        sceneRef.current.ghostPieceMesh.position.y = 0.34 + Math.sin(elapsed * 6) * 0.04;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      domElem.removeEventListener('pointerdown', handleCanvasPointerDown);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Trigger board geometry rebuild when level changes
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.cameraTransitioning = true;
    sceneRef.current.rebuildBoard();
    sceneRef.current.rebuildPiecesAndMarkers();
    sceneRef.current.updatePreview();
  }, [level]);

  // Trigger camera transition when cameraPreset or board size changes
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.cameraTransitioning = true;
  }, [cameraPreset]);

  // Trigger pieces & markers rebuild when placedPieces, manualXMarks, autoShowX, hintCell, or conflicts change
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.rebuildPiecesAndMarkers();
    sceneRef.current.updatePreview();
  }, [placedPieces, manualXMarks, autoShowX, hintCell, conflicts]);

  // Trigger preview update when selectedDockPiece or draggingPiece changes
  useEffect(() => {
    if (!sceneRef.current) return;
    if (draggingPiece && sceneRef.current.ghostPieceMesh) {
      // Update ghost position from draggingPiece client coords
      const rect = sceneRef.current.renderer.domElement.getBoundingClientRect();
      _mouse.x = ((draggingPiece.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((draggingPiece.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouse, sceneRef.current.camera);
      if (_raycaster.ray.intersectPlane(_plane, _intersectPt)) {
        sceneRef.current.ghostPieceMesh.position.set(_intersectPt.x, 0.36, _intersectPt.z);
      }
    }
    sceneRef.current.updatePreview();
  }, [selectedDockPiece, draggingPiece]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative cursor-grab active:cursor-grabbing"
      aria-label="3D CheckmateX Interactive Board"
    />
  );
};
