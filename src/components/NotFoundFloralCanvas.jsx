import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createVisibilityGate, observeResize } from '../utils/canvasLifecycle';
import { prefersReducedMotion } from '../utils/motion';
import { expDamp, getPerfProfile, getWebglDpr } from '../utils/perfProfile';

/**
 * Builds a tapered organic Three.js TubeGeometry along a CatmullRomCurve3.
 */
function createTaperedBranchGeometry(
  curve,
  tubularSegments,
  baseRadius,
  tipRadius,
  radialSegments = 8
) {
  const geo = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    baseRadius,
    radialSegments,
    false
  );
  const posAttr = geo.attributes.position;
  const center = new THREE.Vector3();
  const vert = new THREE.Vector3();
  const ringStride = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const desiredRadius =
      tipRadius + (baseRadius - tipRadius) * Math.pow(Math.max(0, 1 - t), 0.85);
    const scale = desiredRadius / Math.max(1e-5, baseRadius);

    for (let j = 0; j < ringStride; j++) {
      const idx = i * ringStride + j;
      vert.fromBufferAttribute(posAttr, idx);
      vert.sub(center).multiplyScalar(scale).add(center);
      posAttr.setXYZ(idx, vert.x, vert.y, vert.z);
    }
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted 3D botanical leaf blade with longitudinal arch,
 * cupped V-shaped midrib crease, and twilight vertex color gradient.
 */
function createBotanicalLeafGeometry({
  length = 0.72,
  width = 0.23,
  arch = 0.085,
  cup = 0.075,
} = {}) {
  const segU = 14;
  const segV = 4;
  const cols = segV + 1;
  const vertCount = (segU + 1) * cols;

  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const baseColor = new THREE.Color('#0B1E30');
  const midColor = new THREE.Color('#1B4163');
  const tipColor = new THREE.Color('#4F82B8');
  const tmpColor = new THREE.Color();

  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    const widthProfile =
      Math.pow(Math.max(0, Math.sin(Math.pow(u, 0.7) * Math.PI)), 0.88) *
      (1.0 - 0.16 * u);
    const y = u * length;
    const baseZ =
      arch * Math.sin(u * Math.PI * 0.9) - Math.pow(u, 2.2) * length * 0.14;

    tmpColor.copy(baseColor).lerp(midColor, Math.min(1, u * 1.35));
    if (u > 0.55) {
      tmpColor.lerp(tipColor, (u - 0.55) * 1.15);
    }

    for (let j = 0; j <= segV; j++) {
      const vNorm = (j / segV) * 2 - 1;
      const idx = i * cols + j;

      const x = vNorm * width * 0.5 * widthProfile;
      const creaseZ = Math.abs(vNorm) * cup * Math.sin(u * Math.PI);
      const edgeRipple =
        Math.abs(vNorm) > 0.7
          ? Math.sin(u * Math.PI * 3.0) * 0.01 * widthProfile
          : 0;
      const z = baseZ + creaseZ + edgeRipple;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      const edgeLight = Math.abs(vNorm) * 0.09;
      colors[idx * 3] = Math.min(1, tmpColor.r + edgeLight * 0.5);
      colors[idx * 3 + 1] = Math.min(1, tmpColor.g + edgeLight * 0.75);
      colors[idx * 3 + 2] = Math.min(1, tmpColor.b + edgeLight);

      uvs[idx * 2] = j / segV;
      uvs[idx * 2 + 1] = u;
    }
  }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = (i + 1) * cols + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a softly rounded, concave obovate flower petal with subtle tip recurve.
 */
function createPetalGeometry({
  length = 0.27,
  width = 0.2,
  cup = 0.042,
  curl = 0.055,
} = {}) {
  const segU = 12;
  const segV = 4;
  const cols = segV + 1;
  const vertCount = (segU + 1) * cols;

  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const innerTone = new THREE.Color('#7C4E18');
  const midTone = new THREE.Color('#DEB165');
  const tipTone = new THREE.Color('#FBE3B5');
  const tmpColor = new THREE.Color();

  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    // Fuller obovate petal silhouette (broad near outer 65%, softly rounded tip)
    const silhouette =
      Math.pow(Math.max(0, Math.sin(Math.pow(u, 0.78) * Math.PI)), 0.56) *
      (0.24 + 0.76 * Math.pow(u, 0.42));
    const y = u * length;
    const bend =
      Math.sin(u * Math.PI * 0.78) * 0.032 -
      Math.pow(Math.max(0, u - 0.62), 1.8) * curl;

    tmpColor.copy(innerTone).lerp(midTone, Math.min(1, Math.pow(u, 0.85) * 1.25));
    if (u > 0.58) {
      tmpColor.lerp(tipTone, Math.min(1, (u - 0.58) * 2.1));
    }

    for (let j = 0; j <= segV; j++) {
      const vNorm = (j / segV) * 2 - 1;
      const idx = i * cols + j;
      const x = vNorm * width * 0.5 * silhouette;
      const z = bend + (1 - vNorm * vNorm) * cup * Math.sin(u * Math.PI);

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      colors[idx * 3] = tmpColor.r;
      colors[idx * 3 + 1] = tmpColor.g;
      colors[idx * 3 + 2] = tmpColor.b;
    }
  }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = (i + 1) * cols + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSeededRandom(seedInit) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Assemble a layered 3D wildflower blossom or cupped bud.
 */
function buildBlossomCluster({
  assets,
  rand,
  scale = 1.0,
  isBud = false,
  petalCount = 5,
}) {
  const flowerGroup = new THREE.Group();
  flowerGroup.scale.setScalar(scale);

  const calyxMesh = new THREE.Mesh(assets.calyxGeo, assets.stemMat);
  calyxMesh.scale.set(1, 0.85, 1);
  calyxMesh.position.y = -0.02;
  flowerGroup.add(calyxMesh);

  const sepalCount = 5;
  for (let s = 0; s < sepalCount; s++) {
    const angle = (s / sepalCount) * Math.PI * 2 + 0.25;
    const sepalHolder = new THREE.Group();
    sepalHolder.rotation.z = angle;
    const sepalMesh = new THREE.Mesh(assets.sepalGeo, assets.leafMat);
    sepalMesh.rotation.x = isBud ? 0.56 : 1.16;
    sepalHolder.add(sepalMesh);
    flowerGroup.add(sepalHolder);
  }

  if (isBud) {
    for (let p = 0; p < 5; p++) {
      const angle = (p / 5) * Math.PI * 2;
      const petalHolder = new THREE.Group();
      petalHolder.rotation.z = angle;
      const petal = new THREE.Mesh(assets.petalInnerGeo, assets.petalGoldMat);
      petal.rotation.x = 0.36 + rand() * 0.1;
      petalHolder.add(petal);
      flowerGroup.add(petalHolder);
    }
    const core = new THREE.Mesh(assets.stamenCoreGeo, assets.stamenMat);
    core.scale.setScalar(0.8);
    core.position.z = 0.04;
    flowerGroup.add(core);
    return flowerGroup;
  }

  // Outer softly cupped champagne petals
  for (let p = 0; p < petalCount; p++) {
    const angle = (p / petalCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const petalHolder = new THREE.Group();
    petalHolder.rotation.z = angle;

    const petal = new THREE.Mesh(assets.petalOuterGeo, assets.petalChampagneMat);
    petal.rotation.x = 0.96 + (rand() - 0.5) * 0.12;
    petal.rotation.y = (rand() - 0.5) * 0.1;
    const s = 0.94 + rand() * 0.12;
    petal.scale.set(s, s, s);
    petalHolder.add(petal);
    flowerGroup.add(petalHolder);
  }

  // Inner overlapping warm amber crown
  const innerCount = Math.max(4, petalCount - 1);
  for (let p = 0; p < innerCount; p++) {
    const angle =
      ((p + 0.5) / innerCount) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const petalHolder = new THREE.Group();
    petalHolder.rotation.z = angle;

    const petal = new THREE.Mesh(assets.petalInnerGeo, assets.petalGoldMat);
    petal.rotation.x = 0.62 + (rand() - 0.5) * 0.1;
    petal.position.z = 0.025;
    petalHolder.add(petal);
    flowerGroup.add(petalHolder);
  }

  // Deep golden stamen center + anther tips
  const core = new THREE.Mesh(assets.stamenCoreGeo, assets.stamenMat);
  core.position.z = 0.042;
  flowerGroup.add(core);

  const filamentCount = 7;
  for (let f = 0; f < filamentCount; f++) {
    const fAng = (f / filamentCount) * Math.PI * 2 + rand() * 0.25;
    const anther = new THREE.Mesh(assets.antherGeo, assets.stamenMat);
    const radius = 0.05 + rand() * 0.016;
    anther.position.set(
      Math.cos(fAng) * radius,
      Math.sin(fAng) * radius,
      0.065 + rand() * 0.018
    );
    flowerGroup.add(anther);
  }

  return flowerGroup;
}

function orientToTangent(object, tangent, rollAngle = 0) {
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    up,
    tangent.clone().normalize()
  );
  object.quaternion.copy(quat);
  if (rollAngle !== 0) {
    object.rotateY(rollAngle);
  }
}

function buildFloralCluster({
  assets,
  rand,
  mainPoints,
  twigSpecs = [],
  leafPlacements = [],
  blossomPlacements = [],
  stemRadius = 0.026,
}) {
  const root = new THREE.Group();
  const swayTargets = [];
  const disposableGeos = [];

  const mainCurve = new THREE.CatmullRomCurve3(mainPoints, false, 'centripetal');
  const mainGeo = createTaperedBranchGeometry(
    mainCurve,
    42,
    stemRadius,
    stemRadius * 0.2,
    8
  );
  disposableGeos.push(mainGeo);
  const mainMesh = new THREE.Mesh(mainGeo, assets.stemMat);
  root.add(mainMesh);

  const subCurves = [];
  for (let i = 0; i < twigSpecs.length; i++) {
    const spec = twigSpecs[i];
    const startPt = mainCurve.getPointAt(spec.t);
    const pts = [startPt].concat(
      spec.offsets.map((off) => startPt.clone().add(off))
    );
    const twigCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    subCurves.push(twigCurve);

    const twigGeo = createTaperedBranchGeometry(
      twigCurve,
      24,
      stemRadius * (spec.radiusScale || 0.54),
      stemRadius * 0.14,
      6
    );
    disposableGeos.push(twigGeo);
    const twigMesh = new THREE.Mesh(twigGeo, assets.stemMat);
    root.add(twigMesh);
  }

  for (let i = 0; i < leafPlacements.length; i++) {
    const lp = leafPlacements[i];
    const targetCurve =
      lp.curveIdx !== undefined && subCurves[lp.curveIdx]
        ? subCurves[lp.curveIdx]
        : mainCurve;
    const pos = targetCurve.getPointAt(lp.t);
    const tan = targetCurve.getTangentAt(lp.t);

    const leafPivot = new THREE.Group();
    leafPivot.position.copy(pos);
    orientToTangent(leafPivot, tan, lp.roll || 0);
    leafPivot.rotateZ(lp.tiltZ || 0.72);
    leafPivot.rotateX(lp.tiltX || 0.18);

    const leafGeo = lp.slender ? assets.slenderLeafGeo : assets.broadLeafGeo;
    const leafMesh = new THREE.Mesh(leafGeo, assets.leafMat);
    const lScale = lp.scale || 1.0;
    leafMesh.scale.setScalar(lScale);
    leafPivot.add(leafMesh);
    root.add(leafPivot);

    swayTargets.push({
      node: leafPivot,
      baseRotZ: leafPivot.rotation.z,
      baseRotX: leafPivot.rotation.x,
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.3,
      ampZ: 0.028 + rand() * 0.018,
      ampX: 0.018 + rand() * 0.012,
    });
  }

  for (let i = 0; i < blossomPlacements.length; i++) {
    const bp = blossomPlacements[i];
    const targetCurve =
      bp.curveIdx !== undefined && subCurves[bp.curveIdx]
        ? subCurves[bp.curveIdx]
        : mainCurve;
    const pos = targetCurve.getPointAt(bp.t);
    const tan = targetCurve.getTangentAt(bp.t);

    const blossomPivot = new THREE.Group();
    blossomPivot.position.copy(pos);

    const blossom = buildBlossomCluster({
      assets,
      rand,
      scale: bp.scale || 1.0,
      isBud: !!bp.isBud,
      petalCount: bp.petals || 5,
    });

    const faceDir = new THREE.Vector3(
      bp.aimX !== undefined ? bp.aimX : -tan.y * 0.35,
      bp.aimY !== undefined ? bp.aimY : tan.x * 0.25,
      bp.aimZ !== undefined ? bp.aimZ : 1.0
    ).normalize();
    blossom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), faceDir);
    blossom.rotateZ(bp.spin || 0);

    blossomPivot.add(blossom);
    root.add(blossomPivot);

    swayTargets.push({
      node: blossomPivot,
      baseRotZ: blossomPivot.rotation.z,
      baseRotX: blossomPivot.rotation.x,
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 0.22,
      ampZ: 0.022 + rand() * 0.012,
      ampX: 0.015 + rand() * 0.01,
    });
  }

  return { root, swayTargets, disposableGeos };
}

export default function NotFoundFloralCanvas() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let disposed = false;
    let contextLost = false;
    const reduced = prefersReducedMotion();
    const perf = getPerfProfile();

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let dpr = getWebglDpr();

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#001220', 0.028);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const baseCamZ = 12.0;
    camera.position.set(0, 0, baseCamZ);
    camera.lookAt(0, 0, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !perf.isMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Nocturnal twilight lighting rig: subtle cool starlight rim + muted warm center lantern
    const hemiLight = new THREE.HemisphereLight('#5E94C8', '#020B16', 0.56);
    scene.add(hemiLight);

    const coolRimLeft = new THREE.DirectionalLight('#93C5FD', 1.35);
    coolRimLeft.position.set(-7.5, 6.0, -4.0);
    scene.add(coolRimLeft);

    const coolRimRight = new THREE.DirectionalLight('#60A5FA', 0.85);
    coolRimRight.position.set(7.0, -5.0, -3.5);
    scene.add(coolRimRight);

    const warmLanternPoint = new THREE.PointLight('#FFBE55', 1.45, 24, 1.45);
    warmLanternPoint.position.set(0, 0.25, 5.8);
    scene.add(warmLanternPoint);

    const warmFillDir = new THREE.DirectionalLight('#FDE6B8', 0.52);
    warmFillDir.position.set(2.5, 2.8, 7.2);
    scene.add(warmFillDir);

    // Shared sculptural botanical geometries & physical materials
    const broadLeafGeo = createBotanicalLeafGeometry({
      length: 0.72,
      width: 0.23,
      arch: 0.085,
      cup: 0.075,
    });
    const slenderLeafGeo = createBotanicalLeafGeometry({
      length: 0.6,
      width: 0.145,
      arch: 0.07,
      cup: 0.05,
    });
    const sepalGeo = createBotanicalLeafGeometry({
      length: 0.15,
      width: 0.06,
      arch: 0.02,
      cup: 0.02,
    });
    const petalOuterGeo = createPetalGeometry({
      length: 0.27,
      width: 0.195,
      cup: 0.042,
      curl: 0.055,
    });
    const petalInnerGeo = createPetalGeometry({
      length: 0.19,
      width: 0.135,
      cup: 0.036,
      curl: 0.032,
    });
    const calyxGeo = new THREE.SphereGeometry(0.045, 8, 6);
    const stamenCoreGeo = new THREE.IcosahedronGeometry(0.042, 1);
    const antherGeo = new THREE.SphereGeometry(0.014, 6, 6);

    const stemMat = new THREE.MeshPhysicalMaterial({
      color: '#112A40',
      roughness: 0.62,
      metalness: 0.08,
      clearcoat: 0.14,
      clearcoatRoughness: 0.45,
    });

    const leafMat = new THREE.MeshPhysicalMaterial({
      color: '#7DB5EB',
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.05,
      clearcoat: 0.22,
      clearcoatRoughness: 0.4,
      sheen: 0.44,
      sheenColor: new THREE.Color('#93C5FD'),
      sheenRoughness: 0.58,
      side: THREE.DoubleSide,
    });

    const petalChampagneMat = new THREE.MeshPhysicalMaterial({
      color: '#F5DFB0',
      vertexColors: true,
      emissive: '#291704',
      emissiveIntensity: 0.1,
      roughness: 0.44,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
      sheen: 0.65,
      sheenColor: new THREE.Color('#FFE8A3'),
      sheenRoughness: 0.55,
      side: THREE.DoubleSide,
    });

    const petalGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#EAC170',
      vertexColors: true,
      emissive: '#422606',
      emissiveIntensity: 0.14,
      roughness: 0.4,
      metalness: 0.05,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      side: THREE.DoubleSide,
    });

    const stamenMat = new THREE.MeshStandardMaterial({
      color: '#FFBE55',
      emissive: '#FFBE55',
      emissiveIntensity: 0.34,
      roughness: 0.34,
      metalness: 0.14,
    });

    const sharedAssets = {
      broadLeafGeo,
      slenderLeafGeo,
      sepalGeo,
      petalOuterGeo,
      petalInnerGeo,
      calyxGeo,
      stamenCoreGeo,
      antherGeo,
      stemMat,
      leafMat,
      petalChampagneMat,
      petalGoldMat,
      stamenMat,
    };

    const rand = createSeededRandom(20270215);
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Side-anchored upper branches clear the header bar cleanly across desktop & mobile
    const clusterDefs = [
      // Upper-left side botanical bough (seated below header bar)
      {
        cornerX: -1,
        anchorYRatio: 0.56,
        mobileAnchorYRatio: 0.71,
        z: 0.15,
        spec: {
          stemRadius: 0.025,
          mainPoints: [
            new THREE.Vector3(-0.35, 0.25, -0.35),
            new THREE.Vector3(0.42, -0.22, -0.08),
            new THREE.Vector3(1.18, -0.58, 0.14),
            new THREE.Vector3(1.88, -0.82, 0.28),
          ],
          twigSpecs: [
            {
              t: 0.42,
              radiusScale: 0.58,
              offsets: [
                new THREE.Vector3(0.45, 0.18, 0.14),
                new THREE.Vector3(0.88, 0.1, 0.24),
              ],
            },
            {
              t: 0.66,
              radiusScale: 0.5,
              offsets: [
                new THREE.Vector3(0.1, -0.45, 0.14),
                new THREE.Vector3(0.45, -0.74, 0.25),
              ],
            },
          ],
          leafPlacements: [
            { t: 0.24, tiltZ: -0.9, tiltX: 0.22, roll: 0.4, scale: 1.0 },
            { t: 0.38, tiltZ: 0.84, tiltX: -0.15, roll: -0.45, scale: 0.9, slender: true },
            { t: 0.56, tiltZ: -0.8, tiltX: 0.2, roll: 0.3, scale: 0.88 },
            { t: 0.78, tiltZ: 0.74, tiltX: 0.18, roll: -0.2, scale: 0.74, slender: true },
            { curveIdx: 0, t: 0.48, tiltZ: -0.78, tiltX: 0.22, scale: 0.7, slender: true },
            { curveIdx: 1, t: 0.5, tiltZ: 0.8, tiltX: 0.16, scale: 0.72 },
          ],
          blossomPlacements: [
            { t: 0.98, scale: 1.0, petals: 5, aimX: 0.12, aimY: -0.1, aimZ: 0.95, spin: 0.2 },
            { curveIdx: 0, t: 0.96, scale: 0.78, petals: 5, isBud: true, aimX: 0.2, aimY: 0.05, aimZ: 0.92 },
            { curveIdx: 1, t: 0.95, scale: 0.76, petals: 5, aimX: 0.1, aimY: -0.08, aimZ: 0.94, spin: 0.6 },
          ],
        },
      },

      // Upper-right side delicate blossom sprig (seated below Back to Home button)
      {
        cornerX: 1,
        anchorYRatio: 0.58,
        mobileAnchorYRatio: 0.72,
        z: 0.05,
        spec: {
          stemRadius: 0.024,
          mainPoints: [
            new THREE.Vector3(0.35, 0.22, -0.3),
            new THREE.Vector3(-0.38, -0.18, -0.08),
            new THREE.Vector3(-1.08, -0.54, 0.16),
            new THREE.Vector3(-1.68, -0.76, 0.24),
          ],
          twigSpecs: [
            {
              t: 0.52,
              radiusScale: 0.54,
              offsets: [
                new THREE.Vector3(-0.46, 0.15, 0.12),
                new THREE.Vector3(-0.88, 0.02, 0.22),
              ],
            },
          ],
          leafPlacements: [
            { t: 0.28, tiltZ: 0.88, tiltX: 0.2, roll: -0.35, scale: 0.92 },
            { t: 0.46, tiltZ: -0.82, tiltX: 0.18, roll: 0.4, scale: 0.84, slender: true },
            { t: 0.72, tiltZ: 0.72, tiltX: -0.14, roll: -0.2, scale: 0.74, slender: true },
            { curveIdx: 0, t: 0.55, tiltZ: 0.76, tiltX: 0.2, scale: 0.66 },
          ],
          blossomPlacements: [
            { t: 0.98, scale: 0.98, petals: 6, aimX: -0.18, aimY: -0.12, aimZ: 0.95, spin: 0.35 },
            { curveIdx: 0, t: 0.95, scale: 0.76, petals: 5, isBud: true, aimX: -0.2, aimY: 0.04, aimZ: 0.9 },
          ],
        },
      },

      // Bottom-left upward sweeping wildflower cluster
      {
        cornerX: -1,
        anchorYRatio: -0.99,
        mobileAnchorYRatio: -0.97,
        z: 0.2,
        spec: {
          stemRadius: 0.026,
          mainPoints: [
            new THREE.Vector3(-0.35, -0.35, -0.3),
            new THREE.Vector3(0.42, 0.4, -0.05),
            new THREE.Vector3(1.16, 0.94, 0.18),
            new THREE.Vector3(1.86, 1.32, 0.3),
          ],
          twigSpecs: [
            {
              t: 0.45,
              radiusScale: 0.56,
              offsets: [
                new THREE.Vector3(0.18, 0.52, 0.12),
                new THREE.Vector3(0.54, 0.92, 0.24),
              ],
            },
            {
              t: 0.68,
              radiusScale: 0.5,
              offsets: [
                new THREE.Vector3(0.5, -0.05, 0.15),
                new THREE.Vector3(0.92, 0.16, 0.24),
              ],
            },
          ],
          leafPlacements: [
            { t: 0.24, tiltZ: 0.86, tiltX: 0.18, roll: -0.3, scale: 1.0 },
            { t: 0.42, tiltZ: -0.8, tiltX: 0.2, roll: 0.38, scale: 0.9, slender: true },
            { t: 0.64, tiltZ: 0.78, tiltX: 0.15, roll: -0.25, scale: 0.84 },
            { t: 0.84, tiltZ: -0.7, tiltX: 0.14, roll: 0.2, scale: 0.7, slender: true },
            { curveIdx: 0, t: 0.48, tiltZ: -0.8, tiltX: 0.22, scale: 0.74 },
            { curveIdx: 1, t: 0.52, tiltZ: 0.76, tiltX: 0.18, scale: 0.66, slender: true },
          ],
          blossomPlacements: [
            { t: 0.98, scale: 1.05, petals: 5, aimX: 0.14, aimY: 0.18, aimZ: 0.95, spin: 0.1 },
            { curveIdx: 0, t: 0.96, scale: 0.88, petals: 5, aimX: 0.08, aimY: 0.22, aimZ: 0.94, spin: 0.75 },
            { curveIdx: 1, t: 0.95, scale: 0.74, petals: 5, isBud: true, aimX: 0.24, aimY: 0.08, aimZ: 0.92 },
          ],
        },
      },

      // Bottom-right graceful botanical arc
      {
        cornerX: 1,
        anchorYRatio: -0.99,
        mobileAnchorYRatio: -0.97,
        z: 0.12,
        spec: {
          stemRadius: 0.026,
          mainPoints: [
            new THREE.Vector3(0.35, -0.32, -0.35),
            new THREE.Vector3(-0.46, 0.45, -0.08),
            new THREE.Vector3(-1.24, 1.12, 0.16),
            new THREE.Vector3(-2.02, 1.54, 0.28),
          ],
          twigSpecs: [
            {
              t: 0.48,
              radiusScale: 0.56,
              offsets: [
                new THREE.Vector3(-0.22, 0.54, 0.14),
                new THREE.Vector3(-0.54, 0.92, 0.24),
              ],
            },
          ],
          leafPlacements: [
            { t: 0.22, tiltZ: -0.86, tiltX: 0.2, roll: 0.35, scale: 1.02 },
            { t: 0.4, tiltZ: 0.84, tiltX: 0.16, roll: -0.32, scale: 0.92, slender: true },
            { t: 0.62, tiltZ: -0.78, tiltX: 0.18, roll: 0.25, scale: 0.84 },
            { t: 0.8, tiltZ: 0.72, tiltX: -0.12, roll: -0.22, scale: 0.72, slender: true },
            { curveIdx: 0, t: 0.5, tiltZ: 0.78, tiltX: 0.18, scale: 0.7 },
          ],
          blossomPlacements: [
            { t: 0.98, scale: 1.02, petals: 6, aimX: -0.16, aimY: 0.16, aimZ: 0.95, spin: 0.48 },
            { curveIdx: 0, t: 0.95, scale: 0.8, petals: 5, isBud: true, aimX: -0.12, aimY: 0.2, aimZ: 0.92 },
          ],
        },
      },
    ];

    const builtClusters = [];
    const allSwayTargets = [];
    const clusterGeos = [];

    for (let i = 0; i < clusterDefs.length; i++) {
      const def = clusterDefs[i];
      const built = buildFloralCluster({
        assets: sharedAssets,
        rand,
        ...def.spec,
      });
      stageGroup.add(built.root);
      builtClusters.push({
        def,
        root: built.root,
        phase: rand() * Math.PI * 2,
      });
      allSwayTargets.push(...built.swayTargets);
      clusterGeos.push(...built.disposableGeos);
    }

    function layoutCornerClusters() {
      const aspect = Math.max(0.35, width / Math.max(1, height));
      const halfH = baseCamZ * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const halfW = halfH * aspect;
      const mobileScreen = width < 768;
      const scaleFactor = mobileScreen
        ? 0.52
        : width < 1100
          ? 0.76
          : 0.94;

      for (let i = 0; i < builtClusters.length; i++) {
        const { def, root } = builtClusters[i];
        root.scale.setScalar(scaleFactor);
        const edgeInsetX = mobileScreen ? 0.98 : 0.99;
        const yRatio = mobileScreen ? def.mobileAnchorYRatio : def.anchorYRatio;
        root.position.set(
          def.cornerX * halfW * edgeInsetX,
          halfH * yRatio,
          def.z
        );
      }
    }

    layoutCornerClusters();

    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerCurX = 0;
    let pointerCurY = 0;

    function onPointerMove(e) {
      if (reduced) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      pointerTargetX = (e.clientX / vw - 0.5) * 2;
      pointerTargetY = (e.clientY / vh - 0.5) * 2;
    }

    if (!reduced && typeof window !== 'undefined') {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    function renderFrame(elapsed, dt) {
      if (disposed || contextLost) return;

      const damp = expDamp(4.8, dt);
      pointerCurX += (pointerTargetX - pointerCurX) * damp;
      pointerCurY += (pointerTargetY - pointerCurY) * damp;

      camera.position.x = pointerCurX * 0.2;
      camera.position.y = -pointerCurY * 0.14;
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0, 0);

      warmLanternPoint.position.x = pointerCurX * 0.5;
      warmLanternPoint.position.y = 0.25 - pointerCurY * 0.3;

      if (!reduced) {
        for (let i = 0; i < builtClusters.length; i++) {
          const item = builtClusters[i];
          item.root.rotation.z =
            Math.sin(elapsed * 0.34 + item.phase) * 0.016;
          item.root.rotation.y =
            Math.cos(elapsed * 0.28 + item.phase) * 0.02;
        }

        for (let i = 0; i < allSwayTargets.length; i++) {
          const t = allSwayTargets[i];
          t.node.rotation.z =
            t.baseRotZ + Math.sin(elapsed * t.speed + t.phase) * t.ampZ;
          t.node.rotation.x =
            t.baseRotX +
            Math.cos(elapsed * (t.speed * 0.85) + t.phase) * t.ampX;
        }
      }

      renderer.render(scene, camera);
    }

    let rafId = 0;
    let isActive = false;
    let elapsedTime = 0;
    let lastStamp = 0;

    renderFrame(0, 0.016);

    function tick(now) {
      if (disposed || !isActive || reduced || contextLost) {
        rafId = 0;
        return;
      }
      if (!lastStamp) lastStamp = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastStamp) / 1000));
      lastStamp = now;
      elapsedTime += dt;
      renderFrame(elapsedTime, dt);
      rafId = requestAnimationFrame(tick);
    }

    const stopGate = reduced
      ? () => {}
      : createVisibilityGate(
          container,
          (active) => {
            isActive = active;
            if (active && !rafId && !disposed && !contextLost) {
              lastStamp = 0;
              rafId = requestAnimationFrame(tick);
            } else if (!active && rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          },
          { threshold: 0.01 }
        );

    const stopResize = observeResize(
      container,
      () => {
        if (disposed) return;
        const nextW = container.clientWidth || window.innerWidth;
        const nextH = container.clientHeight || window.innerHeight;
        if (!nextW || !nextH) return;
        width = nextW;
        height = nextH;
        dpr = getWebglDpr();
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height);
        layoutCornerClusters();
        renderFrame(elapsedTime, 0.016);
      },
      80
    );

    function onContextLost(ev) {
      ev.preventDefault();
      contextLost = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function onContextRestored() {
      contextLost = false;
      renderFrame(elapsedTime, 0.016);
      if (isActive && !reduced && !rafId) {
        lastStamp = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    return () => {
      disposed = true;
      stopGate();
      stopResize();
      if (rafId) cancelAnimationFrame(rafId);
      if (!reduced && typeof window !== 'undefined') {
        window.removeEventListener('pointermove', onPointerMove);
      }
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        onContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );

      const geos = new Set([
        broadLeafGeo,
        slenderLeafGeo,
        sepalGeo,
        petalOuterGeo,
        petalInnerGeo,
        calyxGeo,
        stamenCoreGeo,
        antherGeo,
        ...clusterGeos,
      ]);
      geos.forEach((g) => {
        if (g && g.dispose) g.dispose();
      });

      const mats = new Set([
        stemMat,
        leafMat,
        petalChampagneMat,
        petalGoldMat,
        stamenMat,
      ]);
      mats.forEach((m) => {
        if (m && m.dispose) m.dispose();
      });

      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
