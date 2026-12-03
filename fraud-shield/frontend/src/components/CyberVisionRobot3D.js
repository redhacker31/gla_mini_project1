import * as THREE from 'three';

const ROBOT_IMAGE_URL = '/assets/aistudio/image_c5d823c9.png';

// Exact symmetrical silhouette half-width profile (in normalized image U units)
// measured directly from /assets/aistudio/image_c5d823c9.png (1376 x 768, center u = 0.500)
const SILHOUETTE_PROFILE = [
  [0.030, 0.002],
  [0.040, 0.036],
  [0.056, 0.056],
  [0.082, 0.074],
  [0.109, 0.087],
  [0.138, 0.097],
  [0.184, 0.104],
  [0.240, 0.106],
  [0.295, 0.109],
  [0.340, 0.114],
  [0.382, 0.108],
  [0.430, 0.103],
  [0.476, 0.091],
  [0.522, 0.083],
  [0.558, 0.077],
  [0.596, 0.079],
  [0.626, 0.126],
  [0.658, 0.170],
  [0.692, 0.218],
  [0.728, 0.278],
  [0.764, 0.305],
  [0.808, 0.321],
  [0.862, 0.333],
  [0.922, 0.339],
  [0.996, 0.338],
];

function sampleHalfWidthU(v) {
  if (v <= SILHOUETTE_PROFILE[0][0]) return SILHOUETTE_PROFILE[0][1];
  const last = SILHOUETTE_PROFILE[SILHOUETTE_PROFILE.length - 1];
  if (v >= last[0]) return last[1];

  for (let i = 0; i < SILHOUETTE_PROFILE.length - 1; i++) {
    const [v0, w0] = SILHOUETTE_PROFILE[i];
    const [v1, w1] = SILHOUETTE_PROFILE[i + 1];
    if (v >= v0 && v <= v1) {
      const t = (v - v0) / Math.max(1e-5, v1 - v0);
      const s = t * t * (3 - 2 * t);
      return w0 + (w1 - w0) * s;
    }
  }
  return last[1];
}

// Anatomical 3D sculptural depth Z(s, v) for the front photorealistic relief shell
function computeSculptedDepth(s, v, hwU) {
  const absS = Math.abs(s);
  const cyl = Math.sqrt(Math.max(0, 1.0 - absS * absS * 0.985));

  // Head/face zone vs neck vs chest/shoulders blend weights
  const headBlend = 1.0 - THREE.MathUtils.smoothstep(v, 0.545, 0.635);
  const neckDip =
    Math.exp(-Math.pow((v - 0.615) / 0.055, 2)) * (1.0 - absS * absS * 0.6);
  const torsoBlend = THREE.MathUtils.smoothstep(v, 0.60, 0.72);

  // 1. Cranium & Face Volume
  const headRadiusZ = Math.min(0.92, 0.36 + hwU * 4.8);
  let zHead = cyl * headRadiusZ;

  // Anatomical facial landmarks matching image_c5d823c9.png exactly
  const faceMask = THREE.MathUtils.smoothstep(cyl, 0.25, 0.72) * headBlend;
  if (faceMask > 0.001) {
    // Raised hexagonal Mind Stone crystal boss (v = 0.168)
    const ms = Math.exp(-Math.pow(s / 0.14, 2) - Math.pow((v - 0.168) / 0.038, 2));
    // Sculpted silver V-crown ridge
    const crown = Math.exp(-Math.pow((v - 0.14) / 0.075, 2)) * Math.exp(-Math.pow(s / 0.45, 2));
    // Bold angled brow ridge (v = 0.275)
    const brow = Math.exp(-Math.pow((v - 0.278) / 0.026, 2)) * Math.exp(-Math.pow(s / 0.64, 2));
    // Recessed orbital eye sockets (v = 0.327, s = +/-0.41)
    const eyeL = Math.exp(-Math.pow((s + 0.41) / 0.19, 2) - Math.pow((v - 0.327) / 0.032, 2));
    const eyeR = Math.exp(-Math.pow((s - 0.41) / 0.19, 2) - Math.pow((v - 0.327) / 0.032, 2));
    // Sculpted nose bridge & tip (v = 0.32..0.44)
    const noseBridge =
      Math.exp(-Math.pow(s / 0.12, 2)) *
      THREE.MathUtils.smoothstep(v, 0.29, 0.34) *
      (1.0 - THREE.MathUtils.smoothstep(v, 0.41, 0.46));
    const noseTip = Math.exp(-Math.pow(s / 0.14, 2) - Math.pow((v - 0.422) / 0.028, 2));
    // Sculpted cheekbones (v = 0.395, s = +/-0.55)
    const cheekL = Math.exp(-Math.pow((s + 0.54) / 0.22, 2) - Math.pow((v - 0.395) / 0.045, 2));
    const cheekR = Math.exp(-Math.pow((s - 0.54) / 0.22, 2) - Math.pow((v - 0.395) / 0.045, 2));
    // Calm sculpted upper/lower lips & crease (v = 0.495)
    const mouthW = Math.exp(-Math.pow(s / 0.30, 2));
    const upperLip = Math.exp(-Math.pow((v - 0.492) / 0.014, 2)) * mouthW;
    const mouthCrease = Math.exp(-Math.pow((v - 0.506) / 0.008, 2)) * mouthW;
    const lowerLip = Math.exp(-Math.pow((v - 0.520) / 0.015, 2)) * mouthW;
    // Defined metallic chin notch (v = 0.578)
    const chin = Math.exp(-Math.pow(s / 0.28, 2) - Math.pow((v - 0.568) / 0.036, 2));

    zHead +=
      faceMask *
      (ms * 0.065 +
        crown * 0.03 +
        brow * 0.072 -
        (eyeL + eyeR) * 0.088 +
        noseBridge * 0.115 +
        noseTip * 0.085 +
        (cheekL + cheekR) * 0.055 +
        upperLip * 0.045 -
        mouthCrease * 0.03 +
        lowerLip * 0.042 +
        chin * 0.082);
  }

  // 2. Armored Torso, Collar Yoke & Curved Crimson Shoulders
  const torsoCyl = Math.sqrt(Math.max(0, 1.0 - absS * absS * 0.95));
  let zTorso = torsoCyl * 0.98;

  // Raised brushed titanium collar yoke ridges (v = 0.73..0.82)
  const collarArch =
    Math.exp(-Math.pow((v - 0.775 + Math.abs(s) * 0.04) / 0.048, 2)) *
    THREE.MathUtils.smoothstep(absS, 0.14, 0.34) *
    (1.0 - THREE.MathUtils.smoothstep(absS, 0.62, 0.84));
  // Raised central crimson sternum V-plate (|s| < 0.22, v > 0.78)
  const sternum =
    Math.exp(-Math.pow(s / 0.17, 2)) * THREE.MathUtils.smoothstep(v, 0.76, 0.85);
  // Swept-back curved shoulder pauldrons (|s| > 0.66)
  const pauldronRoll = THREE.MathUtils.smoothstep(absS, 0.64, 0.96) * 0.16;

  zTorso += collarArch * 0.13 + sternum * 0.10 - pauldronRoll;

  const baseZ = zHead * headBlend + zTorso * torsoBlend - neckDip * 0.19;
  return Math.max(0.0, baseZ);
}

// Builds BOTH the sculpted photorealistic front 3D shell AND the seamless solid rear/side backing shell
function createVolumetricRobotGeometries() {
  const NX = 112;
  const NY = 116;
  const imgAspect = 1376 / 768;
  const worldHeight = 4.18;
  const worldWidth = worldHeight * imgAspect;
  const vMin = 0.030;
  const vMax = 0.996;
  const yCenterV = 0.515;

  const buildShell = (isBack) => {
    const vertCount = (NX + 1) * (NY + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    // vec4(headWeight, torsoWeight, breathWeight, bottomAlphaFade)
    const rigWeights = new Float32Array(vertCount * 4);

    let pIdx = 0;
    let uvIdx = 0;
    let rIdx = 0;

    for (let iy = 0; iy <= NY; iy++) {
      const ty = iy / NY;
      const v = vMin + (vMax - vMin) * ty;
      const hwU = sampleHalfWidthU(v);
      const y = (yCenterV - v) * worldHeight;

      // Smooth skeletal articulation weights (zero seam between head & neck)
      const headW = 1.0 - THREE.MathUtils.smoothstep(v, 0.555, 0.655);
      const torsoW = 1.0 - headW;
      const breathW =
        THREE.MathUtils.smoothstep(v, 0.63, 0.78) *
        (1.0 - THREE.MathUtils.smoothstep(v, 0.94, 1.0) * 0.35);

      for (let ix = 0; ix <= NX; ix++) {
        const tx = ix / NX;
        const s = tx * 2 - 1;
        // Inset UV by 0.8% inside exact measured rim so zero dark server-room pixel ever leaks in
        const uImg = 0.5 + s * hwU * 0.992;
        const x = (uImg - 0.5) * worldWidth;

        const absS = Math.abs(s);
        const cyl = Math.sqrt(Math.max(0, 1.0 - absS * absS * 0.985));
        const z = isBack
          ? -cyl * (0.48 * headW + 0.56 * torsoW)
          : computeSculptedDepth(s, v, hwU);

        positions[pIdx++] = x;
        positions[pIdx++] = y;
        positions[pIdx++] = z;

        uvs[uvIdx++] = uImg;
        uvs[uvIdx++] = 1.0 - v;

        // Curved architectural bottom fade so lower torso dissolves cleanly above the hero CTA
        const fadeStart = 0.885 - absS * absS * 0.045;
        const bottomFade = 1.0 - THREE.MathUtils.smoothstep(v, fadeStart, 0.994);
        // Subtle 1.5% outer silhouette anti-alias edge softness on front shell
        const edgeSoft = isBack ? bottomFade : bottomFade * (1.0 - THREE.MathUtils.smoothstep(absS, 0.972, 1.0) * 0.18);

        rigWeights[rIdx++] = headW;
        rigWeights[rIdx++] = torsoW;
        rigWeights[rIdx++] = breathW;
        rigWeights[rIdx++] = edgeSoft;
      }
    }

    const indices = [];
    for (let iy = 0; iy < NY; iy++) {
      for (let ix = 0; ix < NX; ix++) {
        const a = iy * (NX + 1) + ix;
        const b = a + 1;
        const c = a + (NX + 1);
        const d = c + 1;
        if (isBack) {
          indices.push(a, b, c);
          indices.push(b, d, c);
        } else {
          indices.push(a, c, b);
          indices.push(b, c, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aRigWeights', new THREE.BufferAttribute(rigWeights, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  return {
    frontGeo: buildShell(false),
    backGeo: buildShell(true),
    neckPivotY: (yCenterV - 0.605) * worldHeight,
  };
}

// Bakes crisp PBR Albedo, Sobel Normal, Roughness, and Emissive maps directly from image_c5d823c9.png
function bakePhotorealRobotMaps(img, anisotropy) {
  const sw = img.naturalWidth || 1376;
  const sh = img.naturalHeight || 768;

  // 1. High-resolution Albedo (clean brightness/contrast lift for bright porcelain hero)
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = sw;
  albedoCanvas.height = sh;
  const aCtx = albedoCanvas.getContext('2d');
  aCtx.filter = 'brightness(1.09) contrast(1.05) saturate(1.06)';
  aCtx.drawImage(img, 0, 0, sw, sh);
  aCtx.filter = 'none';

  // Downsampled working buffer (688 x 384) for instant Sobel normal, roughness & emissive bake (~8ms)
  const mw = 688;
  const mh = 384;
  const workCanvas = document.createElement('canvas');
  workCanvas.width = mw;
  workCanvas.height = mh;
  const wCtx = workCanvas.getContext('2d');
  wCtx.drawImage(img, 0, 0, mw, mh);
  const src = wCtx.getImageData(0, 0, mw, mh).data;

  const lum = new Float32Array(mw * mh);
  for (let i = 0; i < mw * mh; i++) {
    const p = i * 4;
    lum[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }

  const normCanvas = document.createElement('canvas');
  normCanvas.width = mw;
  normCanvas.height = mh;
  const nCtx = normCanvas.getContext('2d');
  const nImg = nCtx.createImageData(mw, mh);
  const nPx = nImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = mw;
  roughCanvas.height = mh;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(mw, mh);
  const rPx = rImg.data;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = mw;
  emCanvas.height = mh;
  const eCtx = emCanvas.getContext('2d');
  const eImg = eCtx.createImageData(mw, mh);
  const ePx = eImg.data;

  const strength = 2.4;

  for (let y = 0; y < mh; y++) {
    const ym1 = Math.max(0, y - 1);
    const yp1 = Math.min(mh - 1, y + 1);
    const v = y / (mh - 1);

    for (let x = 0; x < mw; x++) {
      const xm1 = Math.max(0, x - 1);
      const xp1 = Math.min(mw - 1, x + 1);
      const u = x / (mw - 1);
      const idx = y * mw + x;
      const p = idx * 4;

      // Sobel gradient for engraved gold filigree & metallic panel bevels
      const tl = lum[ym1 * mw + xm1];
      const tc = lum[ym1 * mw + x];
      const tr = lum[ym1 * mw + xp1];
      const ml = lum[y * mw + xm1];
      const mr = lum[y * mw + xp1];
      const bl = lum[yp1 * mw + xm1];
      const bc = lum[yp1 * mw + x];
      const br = lum[yp1 * mw + xp1];

      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const gy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const invLen = 1.0 / Math.hypot(gx, gy, 1.0);

      nPx[p] = Math.round(((-gx * invLen) * 0.5 + 0.5) * 255);
      nPx[p + 1] = Math.round(((gy * invLen) * 0.5 + 0.5) * 255);
      nPx[p + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nPx[p + 3] = 255;

      // Physical Roughness variation: metallic silver/gold trim = glossy (0.24), crimson = satin (0.36), dark carbon = matte (0.58)
      const r = src[p];
      const g = src[p + 1];
      const b = src[p + 2];
      const l = lum[idx];
      const roughVal = THREE.MathUtils.clamp(0.56 - l * 0.34, 0.22, 0.62);
      const roughByte = Math.round(roughVal * 255);
      rPx[p] = roughByte;
      rPx[p + 1] = roughByte;
      rPx[p + 2] = roughByte;
      rPx[p + 3] = 255;

      // Emissive extraction strictly at the exact glowing hardware landmarks!
      let er = 0;
      let eg = 0;
      let eb = 0;

      // 1. Golden Hexagonal Mind Stone (u = 0.4994, v = 0.1685)
      const dMs = Math.hypot((u - 0.4994) * 34, (v - 0.1685) * 19);
      if (dMs < 1.35 && r > 150 && g > 130) {
        const k = Math.exp(-dMs * dMs * 1.65);
        er = Math.max(er, Math.min(255, Math.round(255 * k)));
        eg = Math.max(eg, Math.min(255, Math.round(218 * k)));
        eb = Math.max(eb, Math.min(255, Math.round(84 * k)));
      }

      // 2. Mechanical Ice-Cyan Eyes (L: 0.4538, R: 0.5462, v = 0.3272)
      const dEyeL = Math.hypot((u - 0.4538) * 44, (v - 0.3272) * 36);
      const dEyeR = Math.hypot((u - 0.5462) * 44, (v - 0.3272) * 36);
      const dEye = Math.min(dEyeL, dEyeR);
      if (dEye < 1.15 && g > 95 && b > 95) {
        const k = Math.exp(-dEye * dEye * 2.0) * 0.85;
        er = Math.max(er, Math.round(145 * k));
        eg = Math.max(eg, Math.round(238 * k));
        eb = Math.max(eb, Math.round(255 * k));
      }

      // 3. Dual Emerald-Green Collar LEDs (L: 0.3312, R: 0.6724, v = 0.7955)
      const dLedL = Math.hypot((u - 0.3312) * 38, (v - 0.795) * 34);
      const dLedR = Math.hypot((u - 0.6724) * 38, (v - 0.796) * 34);
      const dLed = Math.min(dLedL, dLedR);
      if (dLed < 1.35 && g > 125 && g > r * 1.12) {
        const k = Math.exp(-dLed * dLed * 1.45);
        er = Math.max(er, Math.round(64 * k));
        eg = Math.max(eg, Math.round(255 * k));
        eb = Math.max(eb, Math.round(168 * k));
      }

      // 4. Dual Electric-Cyan Shoulder Vents (L: 0.1907, R: 0.8166, v = 0.868)
      const dVentL = Math.hypot((u - 0.1907) * 40, (v - 0.8666) * 18);
      const dVentR = Math.hypot((u - 0.8166) * 40, (v - 0.8702) * 18);
      const dVent = Math.min(dVentL, dVentR);
      if (dVent < 1.35 && b > 125 && g > 110) {
        const k = Math.exp(-dVent * dVent * 1.45);
        er = Math.max(er, Math.round(48 * k));
        eg = Math.max(eg, Math.round(225 * k));
        eb = Math.max(eb, Math.round(255 * k));
      }

      ePx[p] = er;
      ePx[p + 1] = eg;
      ePx[p + 2] = eb;
      ePx[p + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  eCtx.putImageData(eImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = anisotropy;

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = anisotropy;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = anisotropy;

  return { albedoMap, normalMap, roughnessMap, emissiveMap };
}

// Attaches GPU skeletal articulation (head yaw/pitch/roll, body counter-rotation, breathing & natural eye blink)
// directly onto MeshPhysicalMaterial so Three.js preserves full studio PBR lighting & RoomEnvironment reflections!
function applySkeletalPBRShader(material, uniforms, includeFrontEffects) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHeadYaw = uniforms.uHeadYaw;
    shader.uniforms.uHeadPitch = uniforms.uHeadPitch;
    shader.uniforms.uHeadRoll = uniforms.uHeadRoll;
    shader.uniforms.uBodyYaw = uniforms.uBodyYaw;
    shader.uniforms.uBreath = uniforms.uBreath;
    shader.uniforms.uNeckPivotY = uniforms.uNeckPivotY;
    shader.uniforms.uBlink = uniforms.uBlink;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aRigWeights;
        uniform float uHeadYaw;
        uniform float uHeadPitch;
        uniform float uHeadRoll;
        uniform float uBodyYaw;
        uniform float uBreath;
        uniform float uNeckPivotY;
        varying float vBottomFade;
        varying vec2 vRobotUv;

        mat3 fsRotY(float a) {
          float c = cos(a); float s = sin(a);
          return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
        }
        mat3 fsRotX(float a) {
          float c = cos(a); float s = sin(a);
          return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
        }
        mat3 fsRotZ(float a) {
          float c = cos(a); float s = sin(a);
          return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
        }`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float _hw = aRigWeights.x;
        float _tw = aRigWeights.y;
        mat3 _headMat = fsRotY(uHeadYaw * _hw) * fsRotX(uHeadPitch * _hw) * fsRotZ(uHeadRoll * _hw);
        mat3 _bodyMat = fsRotY(uBodyYaw * _tw);
        objectNormal = normalize(_bodyMat * (_headMat * objectNormal));`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBottomFade = aRigWeights.w;
        #ifdef USE_UV
          vRobotUv = uv;
        #else
          vRobotUv = vec2(0.5);
        #endif
        vec3 _pivot = vec3(0.0, uNeckPivotY, 0.14);
        vec3 _p = transformed - _pivot;
        _p = _headMat * _p;
        _p += _pivot;
        _p = _bodyMat * _p;
        // Organic chest & shoulder breathing expansion
        float _bw = aRigWeights.z;
        _p.z += uBreath * 0.042 * _bw;
        _p.y += uBreath * 0.028 * _bw;
        _p.x *= 1.0 + uBreath * 0.012 * _bw;
        transformed = _p;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uBlink;
        varying float vBottomFade;
        varying vec2 vRobotUv;`
      )
      .replace(
        '#include <dithering_fragment>',
        `${
          includeFrontEffects
            ? `
        // Seamless metallic crimson eyelid blink over exact eye landmarks (v = 1 - 0.3272 = 0.6728)
        if (uBlink > 0.01) {
          vec2 dL = (vRobotUv - vec2(0.4538, 0.6728)) * vec2(38.0, 62.0);
          vec2 dR = (vRobotUv - vec2(0.5462, 0.6728)) * vec2(38.0, 62.0);
          float eyeMask = max(exp(-dot(dL, dL) * 1.15), exp(-dot(dR, dR) * 1.15));
          vec3 lidTone = vec3(0.24, 0.06, 0.09);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, lidTone, clamp(eyeMask * uBlink * 0.96, 0.0, 0.96));
        }`
            : ''
        }
        gl_FragColor.a *= vBottomFade;
        if (gl_FragColor.a < 0.01) discard;
        #include <dithering_fragment>`
      );
  };
}

export function createCyberVisionRobot3D(anisotropy) {
  const root = new THREE.Group();
  root.name = 'CyberVisionRobot3D';
  root.position.set(0, -0.06, 0);

  const { frontGeo, backGeo, neckPivotY } = createVolumetricRobotGeometries();

  const rigUniforms = {
    uHeadYaw: { value: 0 },
    uHeadPitch: { value: 0 },
    uHeadRoll: { value: 0 },
    uBodyYaw: { value: 0 },
    uBreath: { value: 0 },
    uNeckPivotY: { value: neckPivotY },
    uBlink: { value: 0 },
  };

  // Front Photorealistic Sculpted PBR Armor Material
  const frontMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 1.6,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.42,
    roughness: 0.42,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  applySkeletalPBRShader(frontMat, rigUniforms, true);

  // Seamless Solid Brushed-Gunmetal/Crimson Rear 3D Armor Shell
  const backMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d2530,
    metalness: 0.82,
    roughness: 0.34,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  applySkeletalPBRShader(backMat, rigUniforms, false);

  const frontMesh = new THREE.Mesh(frontGeo, frontMat);
  frontMesh.renderOrder = 2;
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.renderOrder = 1;

  const bustGroup = new THREE.Group();
  bustGroup.add(backMesh);
  bustGroup.add(frontMesh);
  root.add(bustGroup);

  // Warm Golden Mind Stone 3D PointLight casting real gold sheen on forehead & silver V-crown
  const mindStoneLight = new THREE.PointLight('#FFD166', 4.6, 3.6, 1.8);
  mindStoneLight.position.set(0, 1.48, 1.35);
  root.add(mindStoneLight);

  // Subtle 3D Holographic Cyber-Defense Orbital Rings & Floating Telemetry Nodes
  // Passing BOTH behind and in front of his shoulders in true 3D depth!
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.06, 0.05);

  const cyanRingMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.32,
  });
  const goldRingMat = new THREE.MeshBasicMaterial({
    color: 0xd4af37,
    transparent: true,
    opacity: 0.28,
  });

  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.42, 0.0085, 10, 112),
    cyanRingMat
  );
  ringOuter.rotation.x = Math.PI * 0.46;
  ringOuter.rotation.y = 0.18;
  haloGroup.add(ringOuter);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(2.04, 0.007, 10, 96, Math.PI * 1.42),
    goldRingMat
  );
  ringInner.rotation.x = -Math.PI * 0.39;
  ringInner.rotation.y = -0.22;
  haloGroup.add(ringInner);
  root.add(haloGroup);

  const orbCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.0,
    metalness: 0.2,
    roughness: 0.2,
  });
  const orbEmeraldMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 2.0,
    metalness: 0.2,
    roughness: 0.2,
  });
  const orbGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    metalness: 0.4,
    roughness: 0.2,
  });

  const orbNodes = [];
  const orbGeo = new THREE.OctahedronGeometry(0.044, 0);
  for (let i = 0; i < 6; i++) {
    const mat = i % 3 === 0 ? orbEmeraldMat : i % 2 === 0 ? orbCyanMat : orbGoldMat;
    const orb = new THREE.Mesh(orbGeo, mat);
    orb.userData = {
      angle: (i / 6) * Math.PI * 2,
      radius: 2.08 + (i % 2) * 0.36,
      yBase: ((i % 3) - 1) * 0.56 + 0.12,
      speed: 0.22 + (i % 3) * 0.06,
    };
    orbNodes.push(orb);
    root.add(orb);
  }

  // Load high-res photorealistic robot image & bake full PBR maps
  const bakedTextures = [];
  let cancelled = false;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (cancelled) return;
    const maps = bakePhotorealRobotMaps(img, anisotropy);
    bakedTextures.push(maps.albedoMap, maps.normalMap, maps.roughnessMap, maps.emissiveMap);

    frontMat.map = maps.albedoMap;
    frontMat.normalMap = maps.normalMap;
    frontMat.roughnessMap = maps.roughnessMap;
    frontMat.emissiveMap = maps.emissiveMap;
    frontMat.opacity = 1;
    frontMat.needsUpdate = true;

    backMat.opacity = 1;
    backMat.needsUpdate = true;
  };
  img.src = ROBOT_IMAGE_URL;

  return {
    root,
    bustGroup,
    frontMat,
    rigUniforms,
    mindStoneLight,
    ringOuter,
    ringInner,
    orbNodes,
    dispose: () => {
      cancelled = true;
      bakedTextures.forEach((t) => t.dispose());
    },
  };
}
