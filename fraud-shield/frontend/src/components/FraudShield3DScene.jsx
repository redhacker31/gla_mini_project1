import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Pause,
  Play,
  Shield,
  X,
} from 'lucide-react';

const GATEWAY_NODES = [
  {
    id: 'UPI_APP',
    label: 'UPI App Gateway',
    angle: Math.PI * 0.25,
    accent: '#D4A373',
    description: 'Primary mobile UPI P2P & merchant intent channel (< ₹1,000)',
  },
  {
    id: 'QR_SCAN',
    label: 'Dynamic QR Ingress',
    angle: Math.PI * 0.75,
    accent: '#10B981',
    description: 'Static & dynamic merchant QR code payment terminal traffic',
  },
  {
    id: 'COLLECT_REQ',
    label: 'Collect Request Relay',
    angle: Math.PI * 1.25,
    accent: '#F59E0B',
    description: 'Inbound pull-payment collect requests monitored for social engineering',
  },
  {
    id: 'P2P_INTENT',
    label: 'Instant P2P Bridge',
    angle: Math.PI * 1.75,
    accent: '#DC2626',
    description: 'High-velocity peer-to-peer VPA micro-transfer routing node',
  },
];

const CAMERA_PRESETS = {
  overview: { label: 'Overview', pos: [11.2, 7.6, 11.4], target: [0, 1.3, 0] },
  core: { label: 'Sentinel Core', pos: [4.6, 3.6, 5.2], target: [0, 1.85, 0] },
  ring: { label: 'Gateway Ring', pos: [14.5, 4.4, 3.2], target: [0, 1.2, 0] },
  tactical: { label: 'Top Tactical', pos: [0.1, 16.5, 6.2], target: [0, 0.4, 0] },
};

function createCyberFloorTexture(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  grad.addColorStop(0, '#1A1A1E');
  grad.addColorStop(0.55, '#121215');
  grad.addColorStop(1, '#09090B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural floor grid (neutral graphite)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Concentric bronze telemetry perimeter rings
  ctx.strokeStyle = 'rgba(212, 163, 115, 0.22)';
  ctx.lineWidth = 2;
  [115, 220, 320, 420].forEach((r) => {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Cardinal crosshair hairlines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 8; k++) {
    const theta = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(theta) * 115, 512 + Math.sin(theta) * 115);
    ctx.lineTo(512 + Math.cos(theta) * 440, 512 + Math.sin(theta) * 440);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBrushedMetalTexture(baseHex, streakHex, anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    const y = Math.random() * 512;
    ctx.fillStyle = streakHex;
    ctx.globalAlpha = 0.05 + Math.random() * 0.08;
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function buildSentinelCoreGroup(titaniumTex, obsidianTex, shadowTex) {
  const group = new THREE.Group();
  group.name = 'SentinelCore';

  const titaniumMat = new THREE.MeshStandardMaterial({
    map: titaniumTex,
    color: 0x71717a,
    metalness: 0.86,
    roughness: 0.24,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    map: obsidianTex,
    color: 0x1c1c20,
    metalness: 0.55,
    roughness: 0.42,
  });

  const bronzeAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    emissive: 0x92400e,
    emissiveIntensity: 0.32,
    metalness: 0.78,
    roughness: 0.24,
  });

  const coreEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.15,
    metalness: 0.25,
    roughness: 0.18,
  });

  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4e4e7,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  group.add(contactShadow);

  const lowerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.95, 0.34, 8), obsidianMat);
  lowerPlinth.position.y = 0.17;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;
  group.add(lowerPlinth);

  const upperPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.38, 0.26, 8), obsidianMat);
  upperPlinth.position.y = 0.47;
  upperPlinth.castShadow = true;
  upperPlinth.receiveShadow = true;
  group.add(upperPlinth);

  const collarPoints = [
    new THREE.Vector2(1.52, 0.58),
    new THREE.Vector2(1.98, 0.60),
    new THREE.Vector2(2.06, 0.74),
    new THREE.Vector2(1.86, 0.88),
    new THREE.Vector2(1.56, 0.88),
    new THREE.Vector2(1.48, 0.72),
  ];
  const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarPoints, 32), titaniumMat);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  group.add(collarMesh);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.78), obsidianMat);
    fin.position.set(Math.cos(angle) * 2.02, 0.62, Math.sin(angle) * 2.02);
    fin.rotation.y = -angle + Math.PI / 2;
    fin.castShadow = true;
    fin.receiveShadow = true;
    group.add(fin);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 2.58, 0.26, Math.sin(angle) * 2.58),
      new THREE.Vector3(Math.cos(angle) * 2.28, 0.92, Math.sin(angle) * 2.28),
      new THREE.Vector3(Math.cos(angle) * 1.66, 1.04, Math.sin(angle) * 1.66),
    ]);
    const conduit = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.052, 8, false), bronzeAlloyMat);
    conduit.castShadow = true;
    group.add(conduit);
  }

  const coreCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 1), coreEmissiveMat);
  coreCrystal.position.y = 1.92;
  coreCrystal.castShadow = true;
  group.add(coreCrystal);

  const innerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 14, 48), titaniumMat);
  innerGyro.position.y = 1.92;
  innerGyro.castShadow = true;
  group.add(innerGyro);

  const outerGyro = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.04, 14, 56), bronzeAlloyMat);
  outerGyro.position.y = 1.92;
  outerGyro.castShadow = true;
  group.add(outerGyro);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.66, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    domeMat
  );
  dome.position.y = 0.86;
  group.add(dome);

  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.036, 12, 48), bronzeAlloyMat);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.position.y = 0.88;
  group.add(crownHalo);

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData = { entityType: 'sentinel', id: 'SENTINEL_CORE' };
    }
  });

  return { group, coreCrystal, coreEmissiveMat, innerGyro, outerGyro };
}

function buildGatewayNodeGroup(nodeSpec, radius, titaniumTex, obsidianTex, shadowTex) {
  const group = new THREE.Group();
  const x = Math.cos(nodeSpec.angle) * radius;
  const z = Math.sin(nodeSpec.angle) * radius;
  group.position.set(x, 0, z);
  group.name = `Gateway_${nodeSpec.id}`;

  const accentColor = new THREE.Color(nodeSpec.accent);

  const baseMat = new THREE.MeshStandardMaterial({
    map: obsidianTex,
    color: 0x1d1d22,
    metalness: 0.5,
    roughness: 0.42,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    map: titaniumTex,
    color: 0x71717a,
    metalness: 0.82,
    roughness: 0.26,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.0,
    metalness: 0.25,
    roughness: 0.2,
  });

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f4f5,
    roughness: 0.1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  group.add(shadowPlane);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.04, 0.28, 6), baseMat);
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const shaftProfile = [
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.42, 0.56),
    new THREE.Vector2(0.32, 1.25),
    new THREE.Vector2(0.46, 1.46),
    new THREE.Vector2(0.38, 1.56),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 12), baseMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
  crystal.position.y = 1.94;
  group.add(crystal);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.72, 16, 1, true), sleeveMat);
  sleeve.position.y = 1.94;
  group.add(sleeve);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 10, 24), trimMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 2.32;
  group.add(crown);

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData = { entityType: 'gateway', id: nodeSpec.id };
    }
  });

  return { group, crystal, beaconMat, position: new THREE.Vector3(x, 1.94, z) };
}

export default function FraudShield3DScene({ transactions = [], metrics = null }) {
  const containerRef = useRef(null);
  const transactionsRef = useRef(transactions);
  const metricsRef = useRef(metrics);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activePreset, setActivePreset] = useState('overview');
  const [selectedEntity, setSelectedEntity] = useState(null);

  const pausedRef = useRef(false);
  const presetTargetRef = useRef(null);

  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const applyCameraPreset = (presetKey) => {
    const preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    setActivePreset(presetKey);
    presetTargetRef.current = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
      active: true,
    };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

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
      alpha: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0B0D');
    scene.fog = new THREE.FogExp2('#0B0B0D', 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.68;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();

    const handleUserControlStart = () => {
      if (presetTargetRef.current) {
        presetTargetRef.current.active = false;
      }
    };
    controls.addEventListener('start', handleUserControlStart);

    // Neutral Photographic Studio Lighting (Zero Blue)
    const hemiLight = new THREE.HemisphereLight('#F5F5F4', '#18181B', 0.74);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.45);
    keyLight.position.set(10, 15, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#D4A373', 1.15);
    rimLight.position.set(-11, 7, -10);
    scene.add(rimLight);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);
    const floorTex = createCyberFloorTexture(maxAniso);
    const titaniumTex = createBrushedMetalTexture('#52525B', '#D4D4D8', maxAniso);
    const obsidianTex = createBrushedMetalTexture('#1C1C20', '#3F3F46', maxAniso);
    const shadowTex = createContactShadowTexture();

    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(24, 64),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.8,
        metalness: 0.2,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const sentinel = buildSentinelCoreGroup(titaniumTex, obsidianTex, shadowTex);
    scene.add(sentinel.group);

    const gatewayRadius = 6.4;
    const gatewayMap = {};
    const conduitCurves = [];
    const conduitLineMat = new THREE.LineBasicMaterial({
      color: 0xd4a373,
      transparent: true,
      opacity: 0.32,
    });

    GATEWAY_NODES.forEach((spec) => {
      const built = buildGatewayNodeGroup(spec, gatewayRadius, titaniumTex, obsidianTex, shadowTex);
      scene.add(built.group);
      gatewayMap[spec.id] = { ...spec, ...built };

      const start = built.position.clone();
      const end = new THREE.Vector3(0, 1.92, 0);
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 2.25;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      conduitCurves.push({ id: spec.id, curve });

      const pts = curve.getPoints(32);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(lineGeo, conduitLineMat);
      scene.add(line);
    });

    const PACKET_COUNT = 36;
    const packetGeo = new THREE.OctahedronGeometry(0.16, 1);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.25,
      emissive: 0x3f3f46,
      emissiveIntensity: 0.45,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, PACKET_COUNT);
    packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(packetMesh);

    const packets = Array.from({ length: PACKET_COUNT }, (_, idx) => ({
      curveIndex: idx % conduitCurves.length,
      t: (idx / PACKET_COUNT) % 1,
      speed: 0.22 + (idx % 5) * 0.045,
      scale: 0.78 + (idx % 3) * 0.18,
    }));

    const scratchPos = new THREE.Vector3();
    const scratchQuat = new THREE.Quaternion();
    const scratchScale = new THREE.Vector3();
    const scratchMat = new THREE.Matrix4();
    const scratchColor = new THREE.Color();
    const colorLow = new THREE.Color('#10B981');
    const colorMed = new THREE.Color('#F59E0B');
    const colorHigh = new THREE.Color('#EF4444');
    const upAxis = new THREE.Vector3(0, 1, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (ev) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const interactables = [sentinel.group, ...Object.values(gatewayMap).map((g) => g.group)];
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData?.entityType === 'sentinel') {
          setSelectedEntity({ type: 'sentinel', id: 'SENTINEL_CORE' });
        } else if (hitData?.entityType === 'gateway') {
          setSelectedEntity({ type: 'gateway', id: hitData.id });
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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
    let rafId = 0;
    let timeoutId = 0;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const afterDraw = (fn) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(fn);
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
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(fn, 80);
          }
        };
        poll();
      } else {
        timeoutId = window.setTimeout(fn, 80);
      }
    };

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);

      if (presetTargetRef.current && presetTargetRef.current.active) {
        const targetPos = presetTargetRef.current.pos;
        const targetLook = presetTargetRef.current.target;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 5.5, dt);
        if (camera.position.distanceTo(targetPos) < 0.06) {
          presetTargetRef.current.active = false;
        }
      }

      if (!pausedRef.current) {
        elapsed += dt;

        const m = metricsRef.current;
        const blocked = m?.blocked_count || 0;
        const challenged = m?.challenge_count || 0;
        const total = Math.max(1, m?.total_transactions || 1);
        const threatRatio = (blocked * 1.5 + challenged * 0.6) / total;

        if (threatRatio > 0.35) {
          scratchColor.copy(colorHigh);
        } else if (threatRatio > 0.14) {
          scratchColor.copy(colorMed);
        } else {
          scratchColor.copy(colorLow);
        }
        sentinel.coreEmissiveMat.color.lerp(scratchColor, 0.06);
        sentinel.coreEmissiveMat.emissive.lerp(scratchColor, 0.06);

        sentinel.coreCrystal.rotation.y = elapsed * 0.72;
        sentinel.coreCrystal.rotation.x = Math.sin(elapsed * 0.65) * 0.22;
        sentinel.coreCrystal.position.y = 1.92 + Math.sin(elapsed * 1.6) * 0.06;

        sentinel.innerGyro.rotation.x = elapsed * 0.85;
        sentinel.innerGyro.rotation.y = elapsed * 0.45;
        sentinel.outerGyro.rotation.y = -elapsed * 0.62;
        sentinel.outerGyro.rotation.z = elapsed * 0.52;

        Object.values(gatewayMap).forEach((gw, idx) => {
          gw.crystal.rotation.y = elapsed * 1.15 + idx;
          gw.crystal.position.y = 1.94 + Math.sin(elapsed * 2.0 + idx) * 0.05;
        });

        const liveTxns = transactionsRef.current || [];
        for (let i = 0; i < PACKET_COUNT; i++) {
          const p = packets[i];
          p.t = (p.t + dt * p.speed) % 1.0;

          const txn = liveTxns.length > 0 ? liveTxns[i % liveTxns.length] : null;
          const tier = txn?.risk_tier || (i % 7 === 0 ? 'HIGH' : i % 3 === 0 ? 'MEDIUM' : 'LOW');

          const conduit = conduitCurves[p.curveIndex];
          conduit.curve.getPoint(p.t, scratchPos);
          scratchQuat.setFromAxisAngle(upAxis, elapsed * 2.4 + i);

          const pulseBoost = tier === 'HIGH' ? 1.32 : tier === 'MEDIUM' ? 1.1 : 0.92;
          const s = p.scale * pulseBoost;
          scratchScale.set(s, s, s);
          scratchMat.compose(scratchPos, scratchQuat, scratchScale);
          packetMesh.setMatrixAt(i, scratchMat);

          if (tier === 'HIGH') {
            packetMesh.setColorAt(i, colorHigh);
          } else if (tier === 'MEDIUM') {
            packetMesh.setColorAt(i, colorMed);
          } else {
            packetMesh.setColorAt(i, colorLow);
          }
        }
        packetMesh.instanceMatrix.needsUpdate = true;
        if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleUserControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      floorTex.dispose();
      titaniumTex.dispose();
      obsidianTex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const getInspectedSummary = () => {
    if (!selectedEntity) return null;
    if (selectedEntity.type === 'sentinel') {
      return {
        title: 'Fraud Shield Sentinel Core',
        subtitle: 'Hybrid Isolation Forest + Heuristic Risk Engine',
        stats: [
          { label: 'Total Evaluated', value: metrics?.total_transactions ?? transactions.length },
          { label: 'Approved', value: metrics?.approved_count ?? 0 },
          { label: 'Step-Up OTP', value: metrics?.challenge_count ?? 0 },
          { label: 'Blocked', value: metrics?.blocked_count ?? 0 },
        ],
      };
    }
    const gw = GATEWAY_NODES.find((g) => g.id === selectedEntity.id);
    const matching = transactions.filter((t) => (t.channel || 'UPI_APP') === selectedEntity.id);
    const highCount = matching.filter((t) => t.risk_tier === 'HIGH').length;
    const medCount = matching.filter((t) => t.risk_tier === 'MEDIUM').length;
    return {
      title: gw?.label || selectedEntity.id,
      subtitle: gw?.description || 'UPI payment ingress relay',
      stats: [
        { label: 'Channel Traffic', value: matching.length },
        { label: 'High Risk', value: highCount },
        { label: 'Step-Up OTP', value: medCount },
        { label: 'Low Risk', value: Math.max(0, matching.length - highCount - medCount) },
      ],
    };
  };

  const inspectedSummary = getInspectedSummary();

  return (
    <section
      style={
        isFullscreen
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              background: '#0B0B0D',
              display: 'flex',
              flexDirection: 'column',
            }
          : {
              position: 'relative',
              width: '100%',
              height: 'calc(100vh - 220px)',
              minHeight: '540px',
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid #27272A',
              background: '#0B0B0D',
            }
      }
    >
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          cursor: 'grab',
        }}
      />

      {/* Minimal Top-Left Dark HUD Label */}
      <div
        style={{
          position: 'absolute',
          top: '1rem',
          left: '1rem',
          background: 'rgba(17, 17, 20, 0.94)',
          border: '1px solid #27272A',
          borderRadius: '8px',
          padding: '0.55rem 0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          pointerEvents: 'auto',
        }}
      >
        <Shield size={16} color="#DC2626" />
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#F4F4F5', lineHeight: 1.2 }}>
            3D UPI Threat Topology Vault
          </div>
          <div style={{ fontSize: '0.7rem', color: '#A1A1AA' }}>
            Drag to orbit · Scroll to zoom · Click any pylon or core to inspect
          </div>
        </div>
      </div>

      {/* Top-Right Legend & Fullscreen Toggle */}
      <div
        style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: 'rgba(17, 17, 20, 0.94)',
            border: '1px solid #27272A',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#E4E4E7',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10B981' }} />
            Low
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#F59E0B' }} />
            Step-Up
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#DC2626' }} />
            Blocked
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen((v) => !v)}
          className="btn btn-outline btn-sm"
          style={{ background: 'rgba(17, 17, 20, 0.94)', color: '#E4E4E7' }}
          title={isFullscreen ? 'Exit Fullscreen' : 'Expand Fullscreen'}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          <span>{isFullscreen ? 'Exit' : 'Expand'}</span>
        </button>
      </div>

      {/* Raycast Inspection Popover */}
      {inspectedSummary && (
        <div
          style={{
            position: 'absolute',
            top: '4.75rem',
            right: '1rem',
            width: '272px',
            background: 'rgba(17, 17, 20, 0.96)',
            border: '1px solid #38383E',
            borderRadius: '10px',
            padding: '0.95rem',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FAFAFA' }}>
                {inspectedSummary.title}
              </div>
              <div style={{ fontSize: '0.73rem', color: '#A1A1AA', marginTop: '0.15rem' }}>
                {inspectedSummary.subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEntity(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#A1A1AA',
                padding: '0.15rem',
              }}
              aria-label="Close node inspector"
            >
              <X size={15} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.45rem',
              marginTop: '0.75rem',
            }}
          >
            {inspectedSummary.stats.map((st) => (
              <div
                key={st.label}
                style={{
                  background: '#111113',
                  border: '1px solid #27272A',
                  borderRadius: '6px',
                  padding: '0.48rem 0.6rem',
                }}
              >
                <div style={{ fontSize: '0.68rem', color: '#A1A1AA', fontWeight: 500 }}>{st.label}</div>
                <div className="mono" style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F4F4F5' }}>
                  {st.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div
        style={{
          position: 'absolute',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(17, 17, 20, 0.94)',
          border: '1px solid #27272A',
          borderRadius: '10px',
          padding: dockOpen ? '0.55rem 0.85rem' : '0.35rem 0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          maxWidth: '94%',
          pointerEvents: 'auto',
        }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="btn btn-outline btn-sm"
          style={{ padding: '0.28rem 0.55rem' }}
        >
          {dockOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          <span>Controls</span>
        </button>

        {dockOpen && (
          <>
            {Object.entries(CAMERA_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyCameraPreset(key)}
                className={`btn btn-sm ${activePreset === key ? 'btn-primary' : 'btn-outline'}`}
              >
                {preset.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="btn btn-outline btn-sm"
            >
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedEntity(null);
                applyCameraPreset('overview');
              }}
              className="btn btn-outline btn-sm"
              title="Reset camera view"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}
