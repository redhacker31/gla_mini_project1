import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

/* ============================================================================
 * RealRobot3D — Realistic Articulated Industrial Humanoid Robot (Three.js PBR)
 *
 * Engineered with real-world next-gen robotics aesthetics (ceramic pearl-white
 * armor shells, forged carbon-fiber chassis, CNC-machined brushed titanium
 * harmonic-drive rotary joints, copper electromagnetic servo coils, chrome
 * hydraulic pistons, curved smoked-obsidian optical visor with dual stereoscopic
 * camera lenses, articulated neck, torso, arms, and fingers).
 * 100% procedural geometries & canvas PBR textures (zero external asset deps).
 * ============================================================================ */

// Pre-allocated scratch helpers (zero GC inside the animation loop)
const _dummy = new THREE.Object3D();

// 1. Procedural Satin Ceramic Shell Texture (micro-grain + recessed CAD panel seams + subtle serial markings)
function createCeramicArmorTextures(anisotropy) {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');

  // Satin pearl-ceramic gradient base
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#F6F8FB');
  grad.addColorStop(0.5, '#E9EEF5');
  grad.addColorStop(1, '#DCE4EE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle ceramic micro-grain
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (((i * 1103515245 + 12345) >>> 16) & 0xff) / 255 - 0.5;
    const delta = n * 4.5;
    d[i] = Math.max(0, Math.min(255, d[i] + delta));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + delta));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + delta));
  }
  ctx.putImageData(imgData, 0, 0);

  // Crisp precision CAD panel seam lines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(size, 128);
  ctx.moveTo(0, 384);
  ctx.lineTo(size, 384);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, size);
  ctx.stroke();

  // Subtle chamfer highlight next to panel seams
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 130);
  ctx.lineTo(size, 130);
  ctx.moveTo(0, 386);
  ctx.lineTo(size, 386);
  ctx.stroke();

  // Technical micro-stencil markings
  ctx.fillStyle = 'rgba(51, 65, 85, 0.34)';
  ctx.font = '700 13px monospace';
  ctx.fillText('FS-04 // SENTINEL', 24, 114);
  ctx.fillText('ACTUATOR REV.4.2', 278, 370);

  // Linear bump map for seams & micro-texture
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 2.5;
  bCtx.beginPath();
  bCtx.moveTo(0, 128);
  bCtx.lineTo(size, 128);
  bCtx.moveTo(0, 384);
  bCtx.lineTo(size, 384);
  bCtx.moveTo(256, 0);
  bCtx.lineTo(256, size);
  bCtx.stroke();

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = anisotropy;

  return { albedo, bump };
}

// 2. Procedural Woven Carbon-Fiber Texture (for inner skeleton, neck column, waist, joint sleeves)
function createCarbonFiberTextures(anisotropy) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#151B23';
  ctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x / cell + y / cell) % 2) === 0;
      const g = ctx.createLinearGradient(
        x,
        y,
        diag ? x + cell : x,
        diag ? y : y + cell
      );
      g.addColorStop(0, '#10151C');
      g.addColorStop(0.5, '#283240');
      g.addColorStop(1, '#10151C');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell - 0.5, cell - 0.5);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(6, 6);
  bump.anisotropy = anisotropy;

  return { map, bump };
}

// 3. Procedural Brushed Titanium Metal Texture (fine anisotropic CNC machining grain)
function createBrushedMetalTexture(anisotropy) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#B8C2CE';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 168 + Math.round((Math.sin(y * 1.9) * 0.5 + ((y * 37) % 19) / 19 - 0.5) * 26);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

// 4. Soft Radial Contact Grounding Shadow Texture
function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(6, 17, 33, 0.34)');
  g.addColorStop(0.52, 'rgba(6, 17, 33, 0.14)');
  g.addColorStop(1, 'rgba(6, 17, 33, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

// Helper: Sculpted ergonomic robotic helmet shell (tapered aerodynamic skull profile)
function createHelmetShellGeo() {
  const geo = new THREE.SphereGeometry(0.62, 56, 44);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / 0.62;
    const ny = v.y / 0.62;
    const nz = v.z / 0.62;

    // Humanoid cranium aspect ratio: narrow sleek cheeks, deeper occiput, sculpted jawline
    let x = v.x * 0.86;
    let y = v.y * 1.12;
    let z = v.z * 1.04;

    // Taper lower mandible smoothly into a realistic robotic chin
    if (ny < 0.05) {
      const t = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
      x *= 1.0 - Math.pow(t, 1.35) * 0.38;
      if (nz > 0) {
        z *= 1.0 - t * 0.12;
      }
    }

    // Swept aerodynamic back cranium
    if (nz < 0) {
      z *= 1.12 + Math.max(0, ny) * 0.08;
    }

    // Defined brow hood above visor
    if (nz > 0.25 && ny > 0.06 && ny < 0.34) {
      const brow = Math.exp(-Math.pow((ny - 0.2) / 0.085, 2)) * Math.exp(-Math.pow(nx / 0.72, 2));
      z += brow * 0.055;
    }

    // Flatten slightly at the front visor cavity so the curved obsidian faceplate seats cleanly
    if (nz > 0.48 && ny > -0.46 && ny < 0.24 && Math.abs(nx) < 0.72) {
      const cavity =
        THREE.MathUtils.smoothstep(nz, 0.48, 0.72) *
        (1.0 - THREE.MathUtils.smoothstep(Math.abs(nx), 0.52, 0.72)) *
        THREE.MathUtils.smoothstep(ny, -0.46, -0.32) *
        (1.0 - THREE.MathUtils.smoothstep(ny, 0.12, 0.24));
      z -= cavity * 0.065;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Helper: Curved smoked-obsidian optical faceplate visor matching helmet curvature
function createVisorFaceplateGeo() {
  const geo = new THREE.SphereGeometry(
    0.585,
    48,
    36,
    -Math.PI * 0.36,
    Math.PI * 0.72,
    Math.PI * 0.32,
    Math.PI * 0.41
  );
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ny = v.y / 0.585;
    // Rotate sphere patch so it faces +Z (SphereGeometry phi=0 is +X; our phiStart -0.36PI centers on +X -> swap)
    const rx = -v.z;
    const rz = v.x;

    let x = rx * 0.87;
    let y = v.y * 1.1;
    let z = rz * 1.045;

    if (ny < 0.05) {
      const t = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
      x *= 1.0 - Math.pow(t, 1.35) * 0.36;
      z *= 1.0 - t * 0.1;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Helper: Build an articulated realistic mechanical arm (shoulder + bicep + pistons + elbow + forearm + hand + fingers)
function buildMechanicalArm(side, mats, boltPositions) {
  const armPivot = new THREE.Group();
  // Pivot right inside the harmonic-drive shoulder joint socket
  armPivot.position.set(side * 1.06, 0.44, 0.0);

  // 1. Shoulder Harmonic-Drive Rotary Drum (CNC brushed titanium + exposed copper servo ring)
  const shoulderDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.26, 28),
    mats.brushedTitanium
  );
  shoulderDrum.rotation.z = Math.PI / 2;
  armPivot.add(shoulderDrum);

  const shoulderCopperCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.032, 12, 28),
    mats.copperCoil
  );
  shoulderCopperCoil.rotation.y = Math.PI / 2;
  shoulderCopperCoil.position.x = side * 0.08;
  armPivot.add(shoulderCopperCoil);

  const shoulderInnerJoint = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 24, 20),
    mats.darkGunmetal
  );
  shoulderInnerJoint.position.set(side * 0.16, -0.02, 0);
  armPivot.add(shoulderInnerJoint);

  // 2. Sculpted Pearl-White Ceramic Deltoid Shoulder Pauldron Armor
  const pauldronGeo = new THREE.SphereGeometry(0.37, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58);
  pauldronGeo.scale(0.84, 1.16, 1.02);
  const pauldron = new THREE.Mesh(pauldronGeo, mats.ceramicWhite);
  pauldron.position.set(side * 0.22, 0.07, 0.01);
  pauldron.rotation.z = -side * 0.66;
  armPivot.add(pauldron);

  // Subtle dark-slate inner pauldron liner & cyan status light strip
  const pauldronTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 8, 28, Math.PI * 0.72),
    mats.darkGunmetal
  );
  pauldronTrim.position.set(side * 0.18, 0.04, 0.08);
  pauldronTrim.rotation.y = side * 0.85;
  pauldronTrim.rotation.z = side * 0.32;
  armPivot.add(pauldronTrim);

  const shoulderLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.032), mats.cyanEmissive);
  shoulderLed.position.set(side * 0.44, -0.05, 0.1);
  shoulderLed.rotation.z = side * 0.22;
  shoulderLed.rotation.y = side * 0.35;
  armPivot.add(shoulderLed);

  // 3. Upper Arm (Carbon-fiber skeleton strut + twin chrome hydraulic pistons + ceramic outer shell)
  const upperArmGroup = new THREE.Group();
  upperArmGroup.position.set(side * 0.2, -0.1, 0);

  const bicepCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.1, 0.72, 20),
    mats.carbonFiber
  );
  bicepCore.position.y = -0.36;
  upperArmGroup.add(bicepCore);

  // Chrome hydraulic actuator rod along inner bicep
  const bicepPistonRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.56, 14),
    mats.chromePiston
  );
  bicepPistonRod.position.set(-side * 0.075, -0.36, 0.095);
  upperArmGroup.add(bicepPistonRod);

  const bicepPistonSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.26, 14),
    mats.darkGunmetal
  );
  bicepPistonSleeve.position.set(-side * 0.075, -0.24, 0.095);
  upperArmGroup.add(bicepPistonSleeve);

  // Sculpted outer pearl-white ceramic bicep armor plate
  const bicepPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.14, 0.54, 24, 1, false, -Math.PI * 0.35, Math.PI * 1.1),
    mats.ceramicWhite
  );
  bicepPlate.position.set(side * 0.02, -0.35, 0);
  bicepPlate.rotation.y = side > 0 ? 0 : Math.PI * 0.85;
  upperArmGroup.add(bicepPlate);

  // 4. Articulated CNC Elbow Rotary Joint + Forearm + Articulated Hand
  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, -0.76, 0);

  const elbowDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.125, 0.22, 24),
    mats.brushedTitanium
  );
  elbowDrum.rotation.z = Math.PI / 2;
  forearmPivot.add(elbowDrum);

  const elbowCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.245, 16),
    mats.copperCoil
  );
  elbowCap.rotation.z = Math.PI / 2;
  forearmPivot.add(elbowCap);

  // Tapered ceramic forearm gauntlet over dark carbon core
  const forearmCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.078, 0.68, 20),
    mats.carbonFiber
  );
  forearmCore.position.y = -0.36;
  forearmPivot.add(forearmCore);

  const forearmShellPts = [
    new THREE.Vector2(0.092, -0.66),
    new THREE.Vector2(0.118, -0.52),
    new THREE.Vector2(0.148, -0.18),
    new THREE.Vector2(0.132, -0.06),
  ];
  const forearmShell = new THREE.Mesh(
    new THREE.LatheGeometry(forearmShellPts, 28),
    mats.ceramicWhite
  );
  forearmShell.scale.set(0.92, 1.0, 1.06);
  forearmPivot.add(forearmShell);

  // Dark gunmetal forearm dorsal rail & subtle cyan wrist telemetry strip
  const forearmRail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.44, 0.045), mats.darkGunmetal);
  forearmRail.position.set(side * 0.115, -0.34, 0.03);
  forearmPivot.add(forearmRail);

  const wristLed = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.024), mats.cyanEmissive);
  wristLed.position.set(side * 0.128, -0.48, 0.045);
  forearmPivot.add(wristLed);

  // 5. Articulated Mechanical Wrist & 5-Finger Hand
  const handGroup = new THREE.Group();
  handGroup.position.set(0, -0.72, 0);

  const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), mats.brushedTitanium);
  handGroup.add(wristBall);

  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.075, 0);
  palmShape.lineTo(0.075, 0);
  palmShape.lineTo(0.088, -0.15);
  palmShape.lineTo(0.068, -0.19);
  palmShape.lineTo(-0.068, -0.19);
  palmShape.lineTo(-0.088, -0.15);
  palmShape.closePath();

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  palmGeo.translate(0, 0, -0.028);
  const palmMesh = new THREE.Mesh(palmGeo, mats.ceramicWhite);
  palmMesh.position.y = -0.04;
  palmMesh.rotation.y = side * 0.18;
  handGroup.add(palmMesh);

  // Four articulated mechanical fingers (proximal + distal phalanges)
  const fingers = [];
  const fingerOffsets = [-0.058, -0.02, 0.019, 0.056];
  const fingerLengths = [0.092, 0.104, 0.098, 0.082];
  fingerOffsets.forEach((fx, idx) => {
    const fPivot = new THREE.Group();
    fPivot.position.set(fx, -0.225, 0.005);
    const len = fingerLengths[idx];

    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.013, len * 0.52, 4, 8),
      mats.darkGunmetal
    );
    seg1.position.y = -len * 0.34;
    fPivot.add(seg1);

    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), mats.brushedTitanium);
    knuckle.position.y = -len * 0.66;
    fPivot.add(knuckle);

    const seg2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, len * 0.44, 4, 8),
      mats.ceramicWhite
    );
    seg2.position.set(0, -len * 0.94, 0.016);
    seg2.rotation.x = -0.34;
    fPivot.add(seg2);

    fPivot.rotation.x = -0.22 - idx * 0.05;
    handGroup.add(fPivot);
    fingers.push(fPivot);
  });

  // Opposable mechanical thumb
  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-side * 0.084, -0.12, 0.032);
  thumbPivot.rotation.z = side * 0.52;
  thumbPivot.rotation.x = -0.28;
  const thumbSeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.015, 0.072, 4, 8),
    mats.darkGunmetal
  );
  thumbSeg.position.y = -0.048;
  thumbPivot.add(thumbSeg);
  handGroup.add(thumbPivot);

  forearmPivot.add(handGroup);
  upperArmGroup.add(forearmPivot);
  armPivot.add(upperArmGroup);

  // Record decorative CNC fastener bolt coordinates around shoulder collar
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + 0.4;
    boltPositions.push({
      parent: armPivot,
      pos: new THREE.Vector3(side * 0.135, Math.cos(a) * 0.145, Math.sin(a) * 0.145),
    });
  }

  return { armPivot, upperArmGroup, forearmPivot, handGroup, fingers, side };
}

// Master Procedural Builder: Real Articulated Industrial Humanoid Robot
function buildRealisticRobot(anisotropy, isSoftwareGl) {
  const root = new THREE.Group();
  root.name = 'RealHumanoidRobot3D';

  const ceramicTex = createCeramicArmorTextures(anisotropy);
  const carbonTex = createCarbonFiberTextures(anisotropy);
  const brushedTex = createBrushedMetalTexture(anisotropy);
  const shadowTex = createContactShadowTexture();

  // Carefully balanced PBR material library (distinct roughness & metalness contrast)
  const mats = {
    ceramicWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fb,
      map: ceramicTex.albedo,
      bumpMap: ceramicTex.bump,
      bumpScale: 0.008,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15,
    }),
    ceramicSlate: new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      bumpMap: ceramicTex.bump,
      bumpScale: 0.006,
      metalness: 0.24,
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
    }),
    carbonFiber: new THREE.MeshStandardMaterial({
      color: 0x1b222c,
      map: carbonTex.map,
      bumpMap: carbonTex.bump,
      bumpScale: 0.015,
      metalness: 0.32,
      roughness: 0.56,
    }),
    darkGunmetal: new THREE.MeshPhysicalMaterial({
      color: 0x26303d,
      metalness: 0.84,
      roughness: 0.3,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    }),
    brushedTitanium: new THREE.MeshPhysicalMaterial({
      color: 0xc8d2de,
      map: brushedTex,
      metalness: 0.94,
      roughness: 0.18,
      anisotropy: 0.8,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
    }),
    chromePiston: new THREE.MeshPhysicalMaterial({
      color: 0xe6edf5,
      metalness: 0.98,
      roughness: 0.07,
      clearcoat: 0.4,
      clearcoatRoughness: 0.06,
    }),
    copperCoil: new THREE.MeshPhysicalMaterial({
      color: 0xc97b43,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.65,
    }),
    obsidianVisor: new THREE.MeshPhysicalMaterial({
      color: 0x050a14,
      metalness: 0.15,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.62,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.72,
      depthWrite: false,
      envMapIntensity: 1.85,
    }),
    visorInnerBacking: new THREE.MeshStandardMaterial({
      color: 0x060b14,
      metalness: 0.5,
      roughness: 0.42,
    }),
    cyanEmissive: new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x00b8ff,
      emissiveIntensity: 2.6,
      metalness: 0.1,
      roughness: 0.15,
    }),
    amberMicroLed: new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      metalness: 0.1,
      roughness: 0.2,
    }),
    eyeLensGlass: new THREE.MeshPhysicalMaterial({
      color: 0x020617,
      metalness: 0.1,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      envMapIntensity: 2.2,
    }),
  };

  /* --------------------------------------------------------------------------
   * PART 1: Engineered Torso, Clavicle Yoke, Chest Reactor Core & Waist Spine
   * -------------------------------------------------------------------------- */
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, -0.78, 0);

  // Inner carbon-fiber structural ribcage core
  const innerTorsoPts = [
    new THREE.Vector2(0.01, -1.02),
    new THREE.Vector2(0.56, -0.96),
    new THREE.Vector2(0.66, -0.52),
    new THREE.Vector2(0.86, 0.04),
    new THREE.Vector2(0.92, 0.52),
    new THREE.Vector2(0.54, 0.76),
    new THREE.Vector2(0.32, 0.84),
  ];
  const innerTorso = new THREE.Mesh(new THREE.LatheGeometry(innerTorsoPts, 40), mats.carbonFiber);
  innerTorso.scale.set(1.06, 1.0, 0.62);
  torsoGroup.add(innerTorso);

  // Segmented abdominal titanium armor ribs + twin waist hydraulic actuators
  for (let r = 0; r < 3; r++) {
    const ry = -0.34 - r * 0.19;
    const rw = 0.68 - r * 0.055;
    const abRib = new THREE.Mesh(
      new THREE.CylinderGeometry(rw, rw * 0.94, 0.13, 28, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
      r === 1 ? mats.ceramicSlate : mats.ceramicWhite
    );
    abRib.position.set(0, ry, 0.08);
    abRib.scale.set(1.02, 1.0, 0.72);
    torsoGroup.add(abRib);
  }

  for (const side of [-1, 1]) {
    const waistPiston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.66, 14),
      mats.chromePiston
    );
    waistPiston.position.set(side * 0.58, -0.48, 0.14);
    waistPiston.rotation.z = side * 0.16;
    torsoGroup.add(waistPiston);

    const waistSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.28, 14),
      mats.darkGunmetal
    );
    waistSleeve.position.set(side * 0.61, -0.34, 0.14);
    waistSleeve.rotation.z = side * 0.16;
    torsoGroup.add(waistSleeve);
  }

  // Sculpted Left & Right Pearl-White Pectoral Chest Armor Shells (Beveled ExtrudeGeometry)
  for (const side of [-1, 1]) {
    const pecShape = new THREE.Shape();
    pecShape.moveTo(0.08, 0.56);
    pecShape.lineTo(0.84, 0.64);
    pecShape.lineTo(0.94, 0.26);
    pecShape.lineTo(0.76, -0.2);
    pecShape.lineTo(0.14, -0.22);
    pecShape.lineTo(0.06, 0.14);
    pecShape.closePath();

    const pecGeo = new THREE.ExtrudeGeometry(pecShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 4,
    });
    if (side < 0) {
      pecGeo.scale(-1, 1, 1);
      // Fix winding after negative X mirror
      const idx = pecGeo.index;
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) {
          const b = idx.getX(i + 1);
          idx.setX(i + 1, idx.getX(i + 2));
          idx.setX(i + 2, b);
        }
      } else {
        const posAttr = pecGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i += 3) {
          const x1 = posAttr.getX(i + 1), y1 = posAttr.getY(i + 1), z1 = posAttr.getZ(i + 1);
          posAttr.setXYZ(i + 1, posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
          posAttr.setXYZ(i + 2, x1, y1, z1);
        }
      }
      pecGeo.computeVertexNormals();
    }

    const pecMesh = new THREE.Mesh(pecGeo, mats.ceramicWhite);
    pecMesh.position.set(0, 0.04, 0.42);
    pecMesh.rotation.y = -side * 0.19;
    pecMesh.rotation.x = -0.08;
    torsoGroup.add(pecMesh);

    // Swept Brushed Titanium Clavicle Yoke Bar framing the collar
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 0.62, 0.48),
      new THREE.Vector3(side * 0.56, 0.72, 0.42),
      new THREE.Vector3(side * 0.94, 0.64, 0.14),
      new THREE.Vector3(side * 0.82, 0.68, -0.34),
    ]);
    const yokeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(yokeCurve, 28, 0.068, 12, false),
      mats.brushedTitanium
    );
    torsoGroup.add(yokeMesh);

    // Subtle recessed collarbone diagnostic LED bar
    const collarLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.024), mats.cyanEmissive);
    collarLed.position.set(side * 0.62, 0.69, 0.46);
    collarLed.rotation.y = side * 0.28;
    collarLed.rotation.z = -side * 0.08;
    torsoGroup.add(collarLed);
  }

  // Rear Dorsal Ceramic Backplate & Spine Cooling Fins (visible when dragged/rotated in 3D!)
  const backShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.64, 0.94, 28, 1, false, Math.PI * 0.68, Math.PI * 0.64),
    mats.ceramicWhite
  );
  backShell.position.set(0, 0.16, -0.06);
  backShell.scale.set(1.04, 1.0, 0.66);
  torsoGroup.add(backShell);

  for (let s = 0; s < 5; s++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.14), mats.darkGunmetal);
    fin.position.set(0, 0.46 - s * 0.15, -0.54);
    torsoGroup.add(fin);
  }

  // Central Recessed Sternum Telemetry Core Bay (CNC Titanium Bezel + Glowing Electric-Cyan Core)
  const coreHousing = new THREE.Group();
  coreHousing.position.set(0, 0.24, 0.61);

  const coreOuterRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.21, 0.09, 6),
    mats.darkGunmetal
  );
  coreOuterRing.rotation.x = Math.PI / 2;
  coreHousing.add(coreOuterRing);

  const coreBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.024, 12, 6),
    mats.brushedTitanium
  );
  coreBezel.position.z = 0.042;
  coreHousing.add(coreBezel);

  const coreGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.015, 10, 32),
    mats.cyanEmissive
  );
  coreGlowRing.position.z = 0.046;
  coreHousing.add(coreGlowRing);

  const coreLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.03, 24),
    mats.eyeLensGlass
  );
  coreLens.rotation.x = Math.PI / 2;
  coreLens.position.z = 0.04;
  coreHousing.add(coreLens);

  const coreCenterDot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), mats.cyanEmissive);
  coreCenterDot.position.z = 0.052;
  coreHousing.add(coreCenterDot);

  torsoGroup.add(coreHousing);

  // Subtle cyan chest core point light reflecting off inner collar & chin
  const chestCoreLight = new THREE.PointLight('#00C2FF', 2.4, 3.0, 2.0);
  chestCoreLight.position.set(0, 0.26, 0.92);
  torsoGroup.add(chestCoreLight);

  /* --------------------------------------------------------------------------
   * PART 2: Articulated Multi-Piston Mechanical Neck Assembly
   * -------------------------------------------------------------------------- */
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.78, 0.0);

  // Central flexible carbon-fiber cervical column
  const neckSpine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.24, 0.56, 24),
    mats.carbonFiber
  );
  neckSpine.position.y = 0.26;
  neckGroup.add(neckSpine);

  // CNC titanium cervical vertebrae rings
  for (let v = 0; v < 4; v++) {
    const vRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.215 - v * 0.008, 0.022, 10, 24),
      v % 2 === 0 ? mats.brushedTitanium : mats.darkGunmetal
    );
    vRing.rotation.x = Math.PI / 2;
    vRing.position.y = 0.1 + v * 0.11;
    neckGroup.add(vRing);
  }

  // 4 Hydraulic Neck Pistons + Braided Flex Cables sweeping down into the clavicle bay
  for (const side of [-1, 1]) {
    // Front angled hydraulic actuator strut
    const frontStrutCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * 0.29, -0.04, 0.2),
      new THREE.Vector3(side * 0.19, 0.48, 0.04)
    );
    neckGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(frontStrutCurve, 8, 0.026, 10, false), mats.chromePiston)
    );

    // Copper actuator collar at strut base
    const collarRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.08, 12),
      mats.copperCoil
    );
    collarRing.position.set(side * 0.26, 0.11, 0.15);
    collarRing.rotation.z = side * 0.2;
    collarRing.rotation.x = -0.25;
    neckGroup.add(collarRing);

    // Swept matte-black flexible power cable
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, -0.04, 0.06),
      new THREE.Vector3(side * 0.33, 0.22, -0.02),
      new THREE.Vector3(side * 0.24, 0.46, -0.06),
    ]);
    neckGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.022, 8, false), mats.carbonFiber)
    );
  }

  torsoGroup.add(neckGroup);

  /* --------------------------------------------------------------------------
   * PART 3: Sculpted Ceramic Head, Smoked-Obsidian Optical Visor & Real
   *         Stereoscopic 3D Camera Eyes + Rotary Titanium Ear Gimbals
   * -------------------------------------------------------------------------- */
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0.04);

  // Main satin pearl-white ceramic humanoid helmet shell
  const helmetMesh = new THREE.Mesh(createHelmetShellGeo(), mats.ceramicWhite);
  headGroup.add(helmetMesh);

  // Dorsal brushed-titanium sensor ridge crest running over top of cranium
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.44, 0.54),
    new THREE.Vector3(0, 0.69, 0.18),
    new THREE.Vector3(0, 0.66, -0.28),
    new THREE.Vector3(0, 0.34, -0.62),
  ]);
  const crestMesh = new THREE.Mesh(
    new THREE.TubeGeometry(crestCurve, 28, 0.042, 10, false),
    mats.darkGunmetal
  );
  crestMesh.scale.set(1.5, 0.65, 1.0);
  headGroup.add(crestMesh);

  // Subtle amber forehead lidar status micro-bar on brow crown
  const browSensor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.03), mats.cyanEmissive);
  browSensor.position.set(0, 0.41, 0.575);
  browSensor.rotation.x = -0.35;
  headGroup.add(browSensor);

  // Inner dark optical bay backing behind visor (so stereoscopic camera eyes sit inside a real housing)
  const innerBay = new THREE.Mesh(
    new THREE.SphereGeometry(0.515, 32, 24),
    mats.visorInnerBacking
  );
  innerBay.scale.set(0.84, 1.04, 0.96);
  innerBay.position.set(0, -0.02, 0.04);
  headGroup.add(innerBay);

  // Dual Real 3D Stereoscopic Mechanical Camera Eyes inside the Obsidian Visor!
  const eyes = [];
  for (const side of [-1, 1]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.195, 0.045, 0.475);

    // Outer CNC machined camera barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.095, 0.08, 24),
      mats.brushedTitanium
    );
    barrel.rotation.x = Math.PI / 2;
    eyePivot.add(barrel);

    // Glowing electric-cyan optical iris aperture ring
    const irisRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.013, 12, 28),
      mats.cyanEmissive
    );
    irisRing.position.z = 0.042;
    eyePivot.add(irisRing);

    // Secondary thin inner focus ring
    const focusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.006, 8, 20),
      mats.brushedTitanium
    );
    focusRing.position.z = 0.046;
    eyePivot.add(focusRing);

    // Convex dark sapphire optical lens dome
    const lensDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.eyeLensGlass
    );
    lensDome.rotation.x = Math.PI / 2;
    lensDome.position.z = 0.032;
    eyePivot.add(lensDome);

    // Crisp internal optical sensor pinpoint
    const pupilPin = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), mats.cyanEmissive);
    pupilPin.position.z = 0.048;
    eyePivot.add(pupilPin);

    headGroup.add(eyePivot);
    eyes.push({ pivot: eyePivot, irisRing, side });
  }

  // Subtle horizontal vocal/telemetry scan line below eyes inside visor
  const vocalBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.014), mats.cyanEmissive);
  vocalBar.position.set(0, -0.21, 0.51);
  headGroup.add(vocalBar);

  // Curved Glossy Smoked-Obsidian Optical Glass Visor (flush over the internal camera eyes!)
  const visorMesh = new THREE.Mesh(createVisorFaceplateGeo(), mats.obsidianVisor);
  visorMesh.renderOrder = 4;
  headGroup.add(visorMesh);

  // Sculpted Brushed-Titanium Visor Chin Frame & Cheek Mandible Guards
  for (const side of [-1, 1]) {
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.49, 0.14, 0.18),
      new THREE.Vector3(side * 0.42, -0.26, 0.3),
      new THREE.Vector3(side * 0.22, -0.54, 0.42),
      new THREE.Vector3(0, -0.6, 0.45),
    ]);
    headGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 24, 0.034, 10, false), mats.ceramicSlate)
    );

    // CNC Rotary Ear-Axis Audio & LiDAR Gimbal Pods on Left & Right Temples
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.535, 0.02, -0.02);
    earGroup.rotation.z = -side * Math.PI / 2;

    const earMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.185, 0.075, 24),
      mats.darkGunmetal
    );
    earGroup.add(earMount);

    const earRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.128, 0.016, 10, 28),
      mats.brushedTitanium
    );
    earRing.rotation.x = Math.PI / 2;
    earRing.position.y = 0.04;
    earGroup.add(earRing);

    const earLedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.008, 8, 28),
      mats.cyanEmissive
    );
    earLedRing.rotation.x = Math.PI / 2;
    earLedRing.position.y = 0.046;
    earGroup.add(earLedRing);

    const earCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.082, 0.092, 20),
      mats.ceramicWhite
    );
    earGroup.add(earCap);

    headGroup.add(earGroup);
  }

  // Small metallic acoustic chin vent
  const chinVent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), mats.darkGunmetal);
  chinVent.position.set(0, -0.56, 0.45);
  headGroup.add(chinVent);

  neckGroup.add(headGroup);

  /* --------------------------------------------------------------------------
   * PART 4: Both Articulated Left & Right Mechanical Arms + Hands
   * -------------------------------------------------------------------------- */
  const boltPositions = [];
  const leftArm = buildMechanicalArm(-1, mats, boltPositions);
  const rightArm = buildMechanicalArm(1, mats, boltPositions);
  // Natural confident humanoid standby posture (slight outward shoulder sweep & relaxed elbow bend)
  leftArm.armPivot.rotation.z = -0.14;
  rightArm.armPivot.rotation.z = 0.14;
  leftArm.forearmPivot.rotation.x = -0.34;
  rightArm.forearmPivot.rotation.x = -0.34;
  leftArm.forearmPivot.rotation.z = 0.12;
  rightArm.forearmPivot.rotation.z = -0.12;

  torsoGroup.add(leftArm.armPivot);
  torsoGroup.add(rightArm.armPivot);

  // Add CNC stainless hex fasteners as a single InstancedMesh per arm collar (draw call discipline!)
  const boltGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.025, 6);
  boltGeo.rotateZ(Math.PI / 2);
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.chromePiston, 24);
  let bIdx = 0;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      _dummy.position.set(side * 0.94, 0.44 + Math.cos(a) * 0.18, Math.sin(a) * 0.18);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, _dummy.matrix);
    }
    // Clavicle & chest armor fasteners
    const chestFasteners = [
      [side * 0.24, 0.52, 0.62],
      [side * 0.72, 0.46, 0.52],
      [side * 0.64, -0.06, 0.5],
      [side * 0.26, -0.08, 0.6],
      [side * 0.46, -0.34, 0.56],
      [side * 0.42, -0.53, 0.52],
    ];
    chestFasteners.forEach(([bx, by, bz]) => {
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.set(0, Math.PI / 2, 0);
      _dummy.scale.setScalar(0.85);
      _dummy.updateMatrix();
      boltInst.setMatrixAt(bIdx++, _dummy.matrix);
    });
  }
  boltInst.instanceMatrix.needsUpdate = true;
  boltInst.computeBoundingSphere();
  torsoGroup.add(boltInst);

  root.add(torsoGroup);

  /* --------------------------------------------------------------------------
   * PART 5: Soft Grounding Contact Shadow & Subtle Telemetry Calibration Arc
   * -------------------------------------------------------------------------- */
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.96, 0);
  root.add(shadowPlane);

  const textures = [
    ceramicTex.albedo,
    ceramicTex.bump,
    carbonTex.map,
    carbonTex.bump,
    brushedTex,
    shadowTex,
  ];

  return {
    root,
    torsoGroup,
    neckGroup,
    headGroup,
    leftArm,
    rightArm,
    eyes,
    vocalBar,
    coreGlowRing,
    chestCoreLight,
    cyanEmissive: mats.cyanEmissive,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}

export default function RealRobot3D({ pulseRef }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 640;

    // Software WebGL guard (matches Three.js skill directive)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Mandatory studio environment map for brushed titanium, chrome pistons & glossy visor
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.25;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / Math.max(1, height), 0.1, 100);
    camera.position.set(0, 0.16, 6.2);
    camera.lookAt(0, -0.22, 0);

    // Balanced 3-Point Warm/Cool Industrial Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#F2F9FF', '#334155', 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF9F0', 2.45);
    keyLight.position.set(3.8, 5.4, 5.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#DCEEFF', 1.05);
    fillLight.position.set(-4.2, 0.6, 4.4);
    scene.add(fillLight);

    const ceruleanRim = new THREE.PointLight('#00B8FF', 13, 14, 1.45);
    ceruleanRim.position.set(-3.4, 1.6, -1.2);
    scene.add(ceruleanRim);

    const warmRim = new THREE.PointLight('#FFE8CC', 9, 14, 1.45);
    warmRim.position.set(3.4, 1.2, -0.8);
    scene.add(warmRim);

    // Studio softbox panel (skipped on software WebGL for speed)
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#FFFFFF', 2.6, 3.6, 2.2);
      softbox.position.set(-1.6, 2.6, 3.8);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);
    const robot = buildRealisticRobot(maxAniso, isSoftwareGl);
    // Position cleanly in center of hero stage above footer CTA
    robot.root.position.set(0, 0.08, 0);
    robot.root.scale.setScalar(1.06);
    scene.add(robot.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer cursor tracking + interactive drag-to-inspect 360 rotation
    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    let pointerActive = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragYawOffset = 0;
    let smoothDragYaw = 0;

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointerNdc.y = THREE.MathUtils.clamp(-((e.clientY - rect.top) / rect.height) * 2 + 1, -1, 1);
      pointerActive = 1;

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        dragYawOffset = THREE.MathUtils.clamp(dx * 0.0085, -Math.PI * 0.72, Math.PI * 0.72);
      }
    };

    const onPointerDown = (e) => {
      isDragging = true;
      dragStartX = e.clientX - dragYawOffset / 0.0085;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb) => {
      if (!isSoftwareGl) {
        frameId = requestAnimationFrame(cb);
        return;
      }
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      if (pulseRef && pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 0.9);
      }
      if (pointerActive > 0 && !isDragging) {
        pointerActive = Math.max(0, pointerActive - dt * 0.14);
      }
      // Spring drag yaw gently back toward front when released
      if (!isDragging) {
        dragYawOffset = THREE.MathUtils.damp(dragYawOffset, 0, 2.4, dt);
      }
      smoothDragYaw = THREE.MathUtils.damp(smoothDragYaw, dragYawOffset, 7.5, dt);

      smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointerNdc.x, 4.5, dt);
      smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointerNdc.y, 4.5, dt);

      // 1. Natural mechanical breathing & poised body sway
      const breath = Math.sin(elapsed * 1.35);
      robot.torsoGroup.position.y = -0.78 + breath * 0.022;
      robot.root.rotation.y = smoothDragYaw;

      const autoHeadYaw = Math.sin(elapsed * 0.65) * 0.24 + Math.sin(elapsed * 1.4) * 0.04;
      const autoHeadPitch = Math.cos(elapsed * 0.52) * 0.065;
      const autoHeadRoll = Math.sin(elapsed * 0.44) * 0.045;

      const targetYaw = THREE.MathUtils.lerp(autoHeadYaw, smoothPointer.x * 0.46, pointerActive * 0.85);
      const targetPitch = THREE.MathUtils.lerp(autoHeadPitch, -smoothPointer.y * 0.2, pointerActive * 0.85);
      const targetRoll = THREE.MathUtils.lerp(autoHeadRoll, -smoothPointer.x * 0.075, pointerActive * 0.8);

      // 2. Coordinated humanoid kinematic chain: Torso -> Neck -> Head -> Optical Camera Eyes
      robot.torsoGroup.rotation.y = THREE.MathUtils.damp(
        robot.torsoGroup.rotation.y,
        targetYaw * 0.26,
        3.2,
        dt
      );
      robot.torsoGroup.rotation.x = THREE.MathUtils.damp(
        robot.torsoGroup.rotation.x,
        breath * 0.018 + targetPitch * 0.12,
        3.2,
        dt
      );

      robot.neckGroup.rotation.y = THREE.MathUtils.damp(
        robot.neckGroup.rotation.y,
        targetYaw * 0.34,
        4.6,
        dt
      );
      robot.neckGroup.rotation.x = THREE.MathUtils.damp(
        robot.neckGroup.rotation.x,
        targetPitch * 0.32,
        4.6,
        dt
      );

      robot.headGroup.rotation.y = THREE.MathUtils.damp(
        robot.headGroup.rotation.y,
        targetYaw * 0.52,
        5.5,
        dt
      );
      robot.headGroup.rotation.x = THREE.MathUtils.damp(
        robot.headGroup.rotation.x,
        targetPitch * 0.62,
        5.5,
        dt
      );
      robot.headGroup.rotation.z = THREE.MathUtils.damp(
        robot.headGroup.rotation.z,
        targetRoll,
        5.2,
        dt
      );

      // Internal stereoscopic optical lenses micro-track target + subtle focus aperture pulse
      const focusPulse = 1.0 + Math.sin(elapsed * 2.6) * 0.045;
      robot.eyes.forEach(({ pivot, irisRing }) => {
        pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, targetYaw * 0.28, 8.5, dt);
        pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, targetPitch * 0.28, 8.5, dt);
        irisRing.scale.setScalar(focusPulse);
      });

      // 3. Articulated Mechanical Arms & Fingers (living micro-servo posture)
      const armWave = Math.sin(elapsed * 1.35 - 0.5);
      const arms = [robot.leftArm, robot.rightArm];
      for (let i = 0; i < arms.length; i++) {
        const arm = arms[i];
        arm.armPivot.position.y = 0.44 + breath * 0.018;
        arm.armPivot.rotation.z = arm.side * (0.14 + breath * 0.025);
        arm.armPivot.rotation.x = armWave * 0.032 * arm.side;
        arm.forearmPivot.rotation.x = -0.34 + Math.sin(elapsed * 0.95 + i * 1.4) * 0.055;
        for (let f = 0; f < arm.fingers.length; f++) {
          arm.fingers[f].rotation.x =
            -0.22 - f * 0.05 + Math.sin(elapsed * 1.8 + f * 0.45 + i) * 0.07;
        }
      }

      // 4. Chest Reactor Core & Vocal Bar Telemetry Modulation
      const boost = pulseRef ? pulseRef.current * 1.5 : 0;
      const glow = Math.sin(elapsed * 2.4) * 0.35;
      robot.cyanEmissive.emissiveIntensity = 2.45 + glow + boost;
      robot.chestCoreLight.intensity = 2.2 + glow * 0.8 + boost * 1.4;
      robot.coreGlowRing.rotation.z += dt * 0.85;
      robot.vocalBar.scale.x = 0.82 + Math.abs(Math.sin(elapsed * 3.2)) * 0.34;

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      envTarget.dispose();
      robot.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [pulseRef]);

  return (
    <div
      ref={containerRef}
      className="fs-bendrio-canvas-stage"
      aria-label="Interactive 3D articulated humanoid security robot — drag to rotate"
    />
  );
}
