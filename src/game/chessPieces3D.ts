import * as THREE from 'three';
import { COLOR_THEMES, ColorId, PieceType } from './chessdokuLogic';

/**
 * Builds a high-craft multi-part 3D chess piece (5 to 10 distinct parts)
 * using LatheGeometry profiles, extruded crowns/knights, and metallic trim rings.
 * Bottom-center pivot at y = 0.
 */
export function createChessPiece3D(
  type: PieceType,
  colorId: ColorId,
  isGhost = false,
): THREE.Group {
  const group = new THREE.Group();
  const theme = COLOR_THEMES[colorId];

  // Primary ceramic/lacquered piece material (smooth glossy finish)
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.tileHex),
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: isGhost,
    opacity: isGhost ? 0.72 : 1.0,
  });

  // Secondary darker shade for recessed collars & bases (varied roughness >= 0.25 delta)
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.pieceHex),
    roughness: 0.48,
    metalness: 0.15,
    transparent: isGhost,
    opacity: isGhost ? 0.72 : 1.0,
  });

  // Accent metallic gold/champagne trim ring (high metalness, low roughness)
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FDE047'),
    roughness: 0.2,
    metalness: 0.88,
    transparent: isGhost,
    opacity: isGhost ? 0.75 : 1.0,
  });

  // White enamel base pedestal ring (matches the white sticker border feel in Chessdoku)
  const whitePedestalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F8FAFC'),
    roughness: 0.35,
    metalness: 0.05,
    transparent: isGhost,
    opacity: isGhost ? 0.65 : 1.0,
  });

  // 1. White Enamel Outer Base Cushion (Part 1)
  const cushionGeo = new THREE.CylinderGeometry(0.36, 0.39, 0.06, 28);
  const cushionMesh = new THREE.Mesh(cushionGeo, whitePedestalMat);
  cushionMesh.position.y = 0.03;
  cushionMesh.castShadow = !isGhost;
  cushionMesh.receiveShadow = !isGhost;
  group.add(cushionMesh);

  // 2. Turned Base Plinth using LatheGeometry (Part 2)
  const basePoints = [
    new THREE.Vector2(0.0, 0.06),
    new THREE.Vector2(0.33, 0.06),
    new THREE.Vector2(0.31, 0.13),
    new THREE.Vector2(0.24, 0.17),
    new THREE.Vector2(0.26, 0.21),
    new THREE.Vector2(0.2, 0.24),
  ];
  const baseGeo = new THREE.LatheGeometry(basePoints, 28);
  const baseMesh = new THREE.Mesh(baseGeo, secondaryMat);
  baseMesh.castShadow = !isGhost;
  baseMesh.receiveShadow = !isGhost;
  group.add(baseMesh);

  // 3. Lower Gold Trim Ring (Part 3)
  const lowerRingGeo = new THREE.TorusGeometry(0.22, 0.022, 12, 28);
  lowerRingGeo.rotateX(Math.PI / 2);
  const lowerRingMesh = new THREE.Mesh(lowerRingGeo, trimMat);
  lowerRingMesh.position.y = 0.23;
  group.add(lowerRingMesh);

  switch (type) {
    case 'pawn': {
      // Turned stem (Part 4)
      const stemPts = [
        new THREE.Vector2(0.2, 0.24),
        new THREE.Vector2(0.13, 0.42),
        new THREE.Vector2(0.11, 0.56),
        new THREE.Vector2(0.17, 0.6),
        new THREE.Vector2(0.0, 0.6),
      ];
      const stemMesh = new THREE.Mesh(new THREE.LatheGeometry(stemPts, 28), primaryMat);
      stemMesh.castShadow = !isGhost;
      group.add(stemMesh);

      // Collar ring (Part 5)
      const collarGeo = new THREE.TorusGeometry(0.145, 0.022, 12, 24);
      collarGeo.rotateX(Math.PI / 2);
      const collarMesh = new THREE.Mesh(collarGeo, trimMat);
      collarMesh.position.y = 0.59;
      group.add(collarMesh);

      // Spherical head (Part 6)
      const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 20), primaryMat);
      headMesh.position.y = 0.77;
      headMesh.castShadow = !isGhost;
      group.add(headMesh);

      // Top finial pip (Part 7)
      const pipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), trimMat);
      pipMesh.position.y = 0.96;
      group.add(pipMesh);
      break;
    }

    case 'rook': {
      // Turned tower column (Part 4)
      const towerPts = [
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.18, 0.52),
        new THREE.Vector2(0.17, 0.7),
        new THREE.Vector2(0.24, 0.76),
        new THREE.Vector2(0.24, 0.84),
        new THREE.Vector2(0.16, 0.84),
        new THREE.Vector2(0.0, 0.84),
      ];
      const towerMesh = new THREE.Mesh(new THREE.LatheGeometry(towerPts, 28), primaryMat);
      towerMesh.castShadow = !isGhost;
      group.add(towerMesh);

      // Upper Gold Neck Ring (Part 5)
      const neckGeo = new THREE.TorusGeometry(0.19, 0.022, 12, 24);
      neckGeo.rotateX(Math.PI / 2);
      const neckMesh = new THREE.Mesh(neckGeo, trimMat);
      neckMesh.position.y = 0.72;
      group.add(neckMesh);

      // 6 Castle Battlement Merlons around the top rim (Parts 6..11)
      const merlonGeo = new THREE.BoxGeometry(0.085, 0.12, 0.075);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI * 2) / 6;
        const merlon = new THREE.Mesh(merlonGeo, i % 2 === 0 ? primaryMat : secondaryMat);
        merlon.position.set(Math.cos(angle) * 0.19, 0.89, Math.sin(angle) * 0.19);
        merlon.rotation.y = -angle;
        merlon.castShadow = !isGhost;
        group.add(merlon);
      }
      break;
    }

    case 'bishop': {
      // Tall tapered body (Part 4)
      const bodyPts = [
        new THREE.Vector2(0.21, 0.24),
        new THREE.Vector2(0.14, 0.48),
        new THREE.Vector2(0.12, 0.66),
        new THREE.Vector2(0.18, 0.7),
        new THREE.Vector2(0.0, 0.7),
      ];
      const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 28), primaryMat);
      bodyMesh.castShadow = !isGhost;
      group.add(bodyMesh);

      // Gold collar (Part 5)
      const collarGeo = new THREE.TorusGeometry(0.155, 0.024, 12, 24);
      collarGeo.rotateX(Math.PI / 2);
      const collarMesh = new THREE.Mesh(collarGeo, trimMat);
      collarMesh.position.y = 0.69;
      group.add(collarMesh);

      // Miter Helmet Dome (Part 6)
      const miterPts = [
        new THREE.Vector2(0.0, 0.7),
        new THREE.Vector2(0.15, 0.72),
        new THREE.Vector2(0.19, 0.84),
        new THREE.Vector2(0.13, 0.98),
        new THREE.Vector2(0.04, 1.07),
        new THREE.Vector2(0.0, 1.09),
      ];
      const miterMesh = new THREE.Mesh(new THREE.LatheGeometry(miterPts, 28), primaryMat);
      miterMesh.castShadow = !isGhost;
      group.add(miterMesh);

      // Diagonal Miter Sash Inlay (Part 7)
      const sashGeo = new THREE.TorusGeometry(0.155, 0.018, 10, 24);
      const sashMesh = new THREE.Mesh(sashGeo, trimMat);
      sashMesh.position.set(0, 0.88, 0.02);
      sashMesh.rotation.x = Math.PI / 4;
      group.add(sashMesh);

      // Top Finial Orb (Part 8)
      const orbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), trimMat);
      orbMesh.position.y = 1.12;
      group.add(orbMesh);
      break;
    }

    case 'knight': {
      // Turned Staunton pedestal collar (Part 4)
      const neckBasePts = [
        new THREE.Vector2(0.21, 0.24),
        new THREE.Vector2(0.17, 0.31),
        new THREE.Vector2(0.19, 0.37),
        new THREE.Vector2(0.0, 0.37),
      ];
      const stepMesh = new THREE.Mesh(
        new THREE.LatheGeometry(neckBasePts, 28),
        primaryMat,
      );
      stepMesh.castShadow = !isGhost;
      stepMesh.receiveShadow = !isGhost;
      group.add(stepMesh);

      // Upper pedestal gold collar ring (Part 5)
      const knightCollarGeo = new THREE.TorusGeometry(0.185, 0.02, 12, 28);
      knightCollarGeo.rotateX(Math.PI / 2);
      const knightCollarMesh = new THREE.Mesh(knightCollarGeo, trimMat);
      knightCollarMesh.position.y = 0.365;
      group.add(knightCollarMesh);

      // Wrapper group for the sculpted horse head sitting at y = 0.365
      const horseGroup = new THREE.Group();
      horseGroup.position.set(0, 0.365, 0);
      // Slight 3/4 turn toward the camera so both the profile and the 3D eyes/muzzle are prominent
      horseGroup.rotation.y = 0.14;

      // Anatomical Staunton Horse Head, Muscular Chest, Undercut Jaw, Mouth Cleft & Muzzle (Part 6)
      const shape = new THREE.Shape();
      shape.moveTo(-0.15, 0.0);
      shape.lineTo(0.15, 0.0);
      // Proudly curved stallion chest up to the throat latch undercut
      shape.bezierCurveTo(0.22, 0.1, 0.21, 0.25, 0.07, 0.36);
      // Lower jawbone sweeping forward to the chin
      shape.bezierCurveTo(0.14, 0.33, 0.22, 0.29, 0.28, 0.31);
      // Carved Staunton open-mouth cleft between lower lip and upper muzzle
      shape.lineTo(0.22, 0.35);
      shape.lineTo(0.3, 0.37);
      // Rounded muzzle & nose tip
      shape.bezierCurveTo(0.34, 0.39, 0.34, 0.44, 0.29, 0.47);
      // Classical nasal bridge up to the forehead
      shape.bezierCurveTo(0.22, 0.51, 0.15, 0.56, 0.08, 0.63);
      // Poll / crown between the ears
      shape.bezierCurveTo(0.03, 0.67, -0.04, 0.67, -0.09, 0.63);
      // Sweeping arched stallion neck down to the pedestal
      shape.bezierCurveTo(-0.22, 0.54, -0.24, 0.33, -0.18, 0.14);
      shape.bezierCurveTo(-0.16, 0.06, -0.15, 0.02, -0.15, 0.0);

      // With depth = 0.10 and bevelThickness = 0.045, total Z span is [-0.045, 0.145] (center = 0.05, half-thickness = 0.095)
      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        steps: 1,
        depth: 0.1,
        curveSegments: 28,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.038,
        bevelSegments: 6,
      };
      const horseGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      horseGeo.translate(0, 0, -0.05);
      const horseMesh = new THREE.Mesh(horseGeo, primaryMat);
      horseMesh.castShadow = !isGhost;
      horseMesh.receiveShadow = !isGhost;
      horseGroup.add(horseMesh);

      // Sculpted Wavy Gold Mane Crest wrapping the arched back of the neck (Part 7)
      const maneShape = new THREE.Shape();
      maneShape.moveTo(-0.07, 0.64);
      maneShape.bezierCurveTo(-0.16, 0.66, -0.25, 0.6, -0.23, 0.51);
      maneShape.bezierCurveTo(-0.28, 0.47, -0.28, 0.39, -0.24, 0.34);
      maneShape.bezierCurveTo(-0.28, 0.29, -0.27, 0.21, -0.22, 0.16);
      maneShape.bezierCurveTo(-0.25, 0.11, -0.23, 0.04, -0.15, 0.02);
      maneShape.lineTo(-0.12, 0.04);
      maneShape.bezierCurveTo(-0.16, 0.22, -0.15, 0.46, -0.05, 0.61);
      maneShape.closePath();

      const maneGeo = new THREE.ExtrudeGeometry(maneShape, {
        steps: 1,
        depth: 0.09,
        curveSegments: 20,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.022,
        bevelSegments: 4,
      });
      maneGeo.translate(0, 0, -0.045);
      const maneMesh = new THREE.Mesh(maneGeo, trimMat);
      maneMesh.castShadow = !isGhost;
      horseGroup.add(maneMesh);

      // 3D Anatomical Cheekbones (Masseter Jowls) emerging past z = ±0.095 (Parts 8 & 9)
      const cheekGeo = new THREE.SphereGeometry(0.086, 20, 16);
      cheekGeo.scale(1.15, 0.98, 0.62);
      const leftCheek = new THREE.Mesh(cheekGeo, primaryMat);
      leftCheek.position.set(0.04, 0.44, 0.068);
      const rightCheek = new THREE.Mesh(cheekGeo, primaryMat);
      rightCheek.position.set(0.04, 0.44, -0.068);
      horseGroup.add(leftCheek, rightCheek);

      // Supraorbital Brow Ridges above the Eyes (Parts 10 & 11)
      const browGeo = new THREE.SphereGeometry(0.036, 14, 12);
      browGeo.scale(1.35, 0.55, 0.65);
      const leftBrow = new THREE.Mesh(browGeo, primaryMat);
      leftBrow.position.set(0.088, 0.558, 0.092);
      leftBrow.rotation.z = -0.35;
      const rightBrow = new THREE.Mesh(browGeo, primaryMat);
      rightBrow.position.set(0.088, 0.558, -0.092);
      rightBrow.rotation.z = -0.35;
      horseGroup.add(leftBrow, rightBrow);

      // Realistic Multi-Part 3D Horse Eyes (Parts 12..17):
      // 1) Ivory Sclera / Eyelid Socket Ring clearly visible outside the head surface (z = ±0.095)
      const scleraGeo = new THREE.CylinderGeometry(0.036, 0.038, 0.022, 20);
      scleraGeo.rotateX(Math.PI / 2);
      const leftSclera = new THREE.Mesh(scleraGeo, whitePedestalMat);
      leftSclera.position.set(0.092, 0.525, 0.092);
      const rightSclera = new THREE.Mesh(scleraGeo, whitePedestalMat);
      rightSclera.position.set(0.092, 0.525, -0.092);
      horseGroup.add(leftSclera, rightSclera);

      // 2) Glossy Dark Obsidian Eyeball (Iris & Pupil) protruding out to z = ±0.125
      const pupilMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0F172A'),
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1.0,
        transparent: isGhost,
        opacity: isGhost ? 0.85 : 1.0,
      });
      const eyeGeo = new THREE.SphereGeometry(0.027, 16, 16);
      const leftEye = new THREE.Mesh(eyeGeo, pupilMat);
      leftEye.position.set(0.095, 0.525, 0.102);
      const rightEye = new THREE.Mesh(eyeGeo, pupilMat);
      rightEye.position.set(0.095, 0.525, -0.102);
      horseGroup.add(leftEye, rightEye);

      // 3) Bright Specular Eye Catchlight Dot
      const glintGeo = new THREE.SphereGeometry(0.01, 10, 10);
      const leftGlint = new THREE.Mesh(glintGeo, whitePedestalMat);
      leftGlint.position.set(0.103, 0.533, 0.122);
      const rightGlint = new THREE.Mesh(glintGeo, whitePedestalMat);
      rightGlint.position.set(0.103, 0.533, -0.122);
      horseGroup.add(leftGlint, rightGlint);

      // Twin Alert Pointed 3D Horse Ears with Recessed Inner Ear Hollows (Parts 18..21)
      const earGeo = new THREE.ConeGeometry(0.046, 0.16, 18);
      const innerEarGeo = new THREE.ConeGeometry(0.025, 0.11, 14);

      const leftEar = new THREE.Mesh(earGeo, primaryMat);
      leftEar.position.set(0.015, 0.7, 0.062);
      leftEar.rotation.z = -0.3;
      leftEar.rotation.x = 0.16;
      leftEar.castShadow = !isGhost;

      const leftInnerEar = new THREE.Mesh(innerEarGeo, secondaryMat);
      leftInnerEar.position.set(0.028, 0.7, 0.062);
      leftInnerEar.rotation.z = -0.3;
      leftInnerEar.rotation.x = 0.16;

      const rightEar = new THREE.Mesh(earGeo, primaryMat);
      rightEar.position.set(0.015, 0.7, -0.062);
      rightEar.rotation.z = -0.3;
      rightEar.rotation.x = -0.16;
      rightEar.castShadow = !isGhost;

      const rightInnerEar = new THREE.Mesh(innerEarGeo, secondaryMat);
      rightInnerEar.position.set(0.028, 0.7, -0.062);
      rightInnerEar.rotation.z = -0.3;
      rightInnerEar.rotation.x = -0.16;

      horseGroup.add(leftEar, leftInnerEar, rightEar, rightInnerEar);

      // Flared Sculpted Nostrils protruding on both sides of the Muzzle (Parts 22 & 23)
      const nostrilGeo = new THREE.SphereGeometry(0.022, 14, 14);
      const leftNostril = new THREE.Mesh(nostrilGeo, secondaryMat);
      leftNostril.position.set(0.255, 0.425, 0.082);
      const rightNostril = new THREE.Mesh(nostrilGeo, secondaryMat);
      rightNostril.position.set(0.255, 0.425, -0.082);
      horseGroup.add(leftNostril, rightNostril);

      group.add(horseGroup);
      break;
    }

    case 'queen': {
      // Graceful tall body (Part 4)
      const queenPts = [
        new THREE.Vector2(0.22, 0.24),
        new THREE.Vector2(0.14, 0.5),
        new THREE.Vector2(0.12, 0.74),
        new THREE.Vector2(0.2, 0.82),
        new THREE.Vector2(0.23, 0.96),
        new THREE.Vector2(0.14, 0.96),
        new THREE.Vector2(0.0, 0.92),
      ];
      const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(queenPts, 32), primaryMat);
      bodyMesh.castShadow = !isGhost;
      group.add(bodyMesh);

      // Dual Gold Collar Rings (Parts 5 & 6)
      const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.022, 12, 28).rotateX(Math.PI / 2),
        trimMat,
      );
      ring1.position.y = 0.76;
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.018, 12, 28).rotateX(Math.PI / 2),
        trimMat,
      );
      ring2.position.y = 0.95;
      group.add(ring1, ring2);

      // Central Velvet Dome inside Coronet (Part 7)
      const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), secondaryMat);
      domeMesh.position.y = 0.96;
      group.add(domeMesh);

      // 8 Coronet Spikes & Pearls (Parts 8..15)
      const pearlGeo = new THREE.SphereGeometry(0.032, 12, 12);
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI * 2) / 8;
        const pearl = new THREE.Mesh(pearlGeo, trimMat);
        pearl.position.set(Math.cos(angle) * 0.2, 1.03, Math.sin(angle) * 0.2);
        group.add(pearl);
      }

      // Top Royal Tiara Pearl (Part 16)
      const topPearl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), trimMat);
      topPearl.position.y = 1.11;
      group.add(topPearl);
      break;
    }

    case 'king': {
      // Sovereign tall pillar (Part 4)
      const kingPts = [
        new THREE.Vector2(0.23, 0.24),
        new THREE.Vector2(0.15, 0.54),
        new THREE.Vector2(0.13, 0.78),
        new THREE.Vector2(0.21, 0.86),
        new THREE.Vector2(0.22, 1.02),
        new THREE.Vector2(0.0, 1.04),
      ];
      const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(kingPts, 32), primaryMat);
      bodyMesh.castShadow = !isGhost;
      group.add(bodyMesh);

      // Royal Collar & Crown Band (Parts 5 & 6)
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.025, 12, 28).rotateX(Math.PI / 2),
        trimMat,
      );
      collar.position.y = 0.8;
      const crownRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.022, 12, 28).rotateX(Math.PI / 2),
        trimMat,
      );
      crownRim.position.y = 1.01;
      group.add(collar, crownRim);

      // Royal Cross Pedestal Orb (Part 7)
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), secondaryMat);
      orb.position.y = 1.08;
      group.add(orb);

      // Vertical & Horizontal Sovereign Cross Bars (Parts 8 & 9)
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.055), trimMat);
      vBar.position.y = 1.21;
      vBar.castShadow = !isGhost;
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.055), trimMat);
      hBar.position.y = 1.23;
      hBar.castShadow = !isGhost;
      group.add(vBar, hBar);
      break;
    }
  }

  // Give 3D chess pieces a proud, tall Staunton side profile on the board
  group.scale.set(1.06, 1.24, 1.06);
  return group;
}

/**
 * Creates a multi-part 3D terracotta brick wall block with mortar joints.
 * Bottom-center pivot at y = 0.
 */
export function createBrickObstacle3D(): THREE.Group {
  const group = new THREE.Group();

  // Recessed warm mortar core block (strictly smaller than the outer brick courses on all axes including top Y)
  const mortarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E7E5E4'),
    roughness: 0.75,
    metalness: 0.02,
    envMapIntensity: 0.2,
  });
  const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.46, 0.84), mortarMat);
  coreMesh.position.y = 0.23;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // Two rich terracotta brick shades for masonry courses
  const brickMatA = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C2410C'),
    roughness: 0.52,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const brickMatB = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#EA580C'),
    roughness: 0.48,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });

  // 3 stacked courses of individual bricks (top course reaches y = 0.50, covering the top cleanly)
  const courseHeights = [0.08, 0.25, 0.42];
  courseHeights.forEach((y, cIdx) => {
    const isOffset = cIdx % 2 === 1;
    if (!isOffset) {
      // 4 bricks arranged in 2 rows with visible mortar seam
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.41), brickMatA);
      b1.position.set(-0.22, y, -0.22);
      b1.castShadow = true;
      b1.receiveShadow = true;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.41), brickMatB);
      b2.position.set(0.22, y, -0.22);
      b2.castShadow = true;
      b2.receiveShadow = true;
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.41), brickMatB);
      b3.position.set(-0.22, y, 0.22);
      b3.castShadow = true;
      b3.receiveShadow = true;
      const b4 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.41), brickMatA);
      b4.position.set(0.22, y, 0.22);
      b4.castShadow = true;
      b4.receiveShadow = true;
      group.add(b1, b2, b3, b4);
    } else {
      // Interlocked offset course
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.41), brickMatB);
      b1.position.set(0, y, -0.22);
      b1.castShadow = true;
      b1.receiveShadow = true;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.41), brickMatA);
      b2.position.set(0, y, 0.22);
      b2.castShadow = true;
      b2.receiveShadow = true;
      group.add(b1, b2);
    }
  });

  return group;
}

/**
 * Creates a crisp 3D 'X' elimination token that sits cleanly on a board square.
 */
export function createXMarker3D(isManual: boolean): THREE.Group {
  const group = new THREE.Group();

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isManual ? '#FFFFFF' : '#F8FAFC'),
    roughness: 0.25,
    metalness: 0.05,
    transparent: !isManual,
    opacity: isManual ? 0.96 : 0.78,
  });

  const barGeo = new THREE.BoxGeometry(0.48, 0.045, 0.12);
  const bar1 = new THREE.Mesh(barGeo, mat);
  bar1.rotation.y = Math.PI / 4;
  bar1.position.y = 0.025;

  const bar2 = new THREE.Mesh(barGeo, mat);
  bar2.rotation.y = -Math.PI / 4;
  bar2.position.y = 0.025;

  group.add(bar1, bar2);
  return group;
}
