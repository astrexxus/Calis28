import * as THREE from 'three';
import {
  appendSculptedFoot,
  appendSculptedHand,
  SkinnedAppendTarget,
} from './handFootBuilder';
import { BONE_INDEX, BoneName, REST_JOINTS } from './humanSkeleton';

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  rA: number,
  rB: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const dotBA = bax * bax + bay * bay + baz * baz || 1e-6;
  let h = (pax * bax + pay * bay + paz * baz) / dotBA;
  if (h < 0) h = 0;
  else if (h > 1) h = 1;
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = rA + (rB - rA) * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number
): number {
  const qx = (px - cx) / rx;
  const qy = (py - cy) / ry;
  const qz = (pz - cz) / rz;
  const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.sqrt(
    (qx / rx) * (qx / rx) + (qy / ry) * (qy / ry) + (qz / rz) * (qz / rz)
  );
  return (k0 * (k0 - 1.0)) / k1;
}

/**
 * Evaluates the continuous anatomical signed-distance field (in meters, rest pose).
 * Negative = inside body, 0 = surface, positive = outside.
 */
function evalBodySDF(x: number, y: number, z: number): number {
  const ax = Math.abs(x);

  // 1. SLEEK SCULPTURAL HEAD & JAWLINE (clean featureless athletic form, y = 1.53 .. 1.77)
  let dHead = 10;
  if (y > 1.48) {
    const cranium = sdEllipsoid(x, y, z, 0, 1.66, -0.008, 0.075, 0.098, 0.092);
    const jaw = sdEllipsoid(x, y, z, 0, 1.602, 0.022, 0.055, 0.065, 0.066);
    const chin = sdTaperedCapsule(x, y, z, 0, 1.568, 0.036, 0, 1.555, 0.055, 0.025, 0.021);
    dHead = smin(cranium, jaw, 0.028);
    dHead = smin(dHead, chin, 0.022);
  }

  // 2. NECK & TRAPEZIUS (y = 1.34 .. 1.58)
  let dNeck = 10;
  if (y > 1.3 && y < 1.64) {
    const col = sdTaperedCapsule(x, y, z, 0, 1.42, -0.012, 0, 1.56, 0.004, 0.056, 0.048);
    const scm = sdTaperedCapsule(ax, y, z, 0.048, 1.535, -0.008, 0.012, 1.395, 0.068, 0.016, 0.012);
    const trap = sdTaperedCapsule(ax, y, z, 0.045, 1.49, -0.025, 0.165, 1.39, -0.024, 0.036, 0.028);
    dNeck = smin(col, scm, 0.014);
    dNeck = smin(dNeck, trap, 0.022);
  }

  // 3. TORSO: RIBCAGE, PECTORALS, 6-PACK ABS, BACK, PELVIS & GLUTES (y = 0.80 .. 1.46)
  let dTorso = 10;
  if (y > 0.76 && y < 1.5) {
    const ribcage = sdEllipsoid(x, y, z, 0, 1.27, -0.005, 0.158, 0.168, 0.105);
    const waist = sdEllipsoid(x, y, z, 0, 1.04, 0.002, 0.132, 0.145, 0.092);
    const pelvis = sdEllipsoid(x, y, z, 0, 0.90, -0.006, 0.156, 0.095, 0.102);

    dTorso = smin(ribcage, waist, 0.055);
    dTorso = smin(dTorso, pelvis, 0.045);

    // Pectoralis major fan lobes + sternal cleft
    const pec = sdEllipsoid(ax, y, z, 0.072, 1.305, 0.072, 0.068, 0.056, 0.042);
    const pecInsert = sdTaperedCapsule(ax, y, z, 0.11, 1.31, 0.068, 0.19, 1.36, 0.01, 0.034, 0.022);
    dTorso = smin(dTorso, pec, 0.02);
    dTorso = smin(dTorso, pecInsert, 0.022);

    // Subtractive sternal cleft & under-pec contour
    const sternalCleft = sdTaperedCapsule(x, y, z, 0, 1.24, 0.118, 0, 1.37, 0.112, 0.016, 0.016);
    dTorso = smax(dTorso, -sternalCleft, 0.01);

    // 6-pack Rectus Abdominis (3 distinct pairs) + Linea Alba furrow
    if (y > 0.94 && y < 1.24 && z > 0.02) {
      const ab1 = sdEllipsoid(ax, y, z, 0.034, 1.155, 0.084, 0.028, 0.024, 0.02);
      const ab2 = sdEllipsoid(ax, y, z, 0.033, 1.088, 0.086, 0.027, 0.024, 0.02);
      const ab3 = sdEllipsoid(ax, y, z, 0.03, 1.022, 0.082, 0.026, 0.024, 0.02);
      dTorso = smin(dTorso, ab1, 0.012);
      dTorso = smin(dTorso, ab2, 0.012);
      dTorso = smin(dTorso, ab3, 0.012);
      const lineaAlba = sdTaperedCapsule(x, y, z, 0, 0.97, 0.106, 0, 1.21, 0.106, 0.011, 0.011);
      dTorso = smax(dTorso, -lineaAlba, 0.008);
    }

    // External Oblique flanks
    const oblique = sdTaperedCapsule(ax, y, z, 0.115, 1.15, 0.028, 0.132, 0.96, 0.02, 0.034, 0.032);
    dTorso = smin(dTorso, oblique, 0.025);

    // Latissimus Dorsi & Erector Spinae + spinal furrow
    const lat = sdEllipsoid(ax, y, z, 0.102, 1.245, -0.056, 0.068, 0.095, 0.048);
    const erector = sdTaperedCapsule(ax, y, z, 0.034, 0.96, -0.072, 0.038, 1.24, -0.074, 0.026, 0.028);
    dTorso = smin(dTorso, lat, 0.028);
    dTorso = smin(dTorso, erector, 0.02);
    const spineFurrow = sdTaperedCapsule(x, y, z, 0, 0.92, -0.105, 0, 1.36, -0.105, 0.014, 0.014);
    dTorso = smax(dTorso, -spineFurrow, 0.012);

    // Gluteus Maximus lobes + clean gluteal cleft & lower fold (anatomical ecorché, no clothes)
    const glute = sdEllipsoid(ax, y, z, 0.068, 0.875, -0.068, 0.066, 0.078, 0.064);
    const hipFlexor = sdTaperedCapsule(ax, y, z, 0.128, 0.985, 0.032, 0.058, 0.89, 0.068, 0.026, 0.022);
    dTorso = smin(dTorso, glute, 0.024);
    dTorso = smin(dTorso, hipFlexor, 0.022);
    const gluteCleft = sdTaperedCapsule(x, y, z, 0, 0.80, -0.105, 0, 0.94, -0.105, 0.013, 0.012);
    dTorso = smax(dTorso, -gluteCleft, 0.01);
  }

  // 4. ARMS (Deltoid -> Bicep/Tricep -> Elbow -> Forearm -> Wrist cuff at y=0.85)
  let dArm = 10;
  if (ax > 0.11 && y > 0.80 && y < 1.48) {
    const sh = REST_JOINTS.shoulderL;
    const el = REST_JOINTS.elbowL;
    const wr = REST_JOINTS.wristL;

    // 3-head deltoid cap wrapping shoulder cleanly
    const delt = sdEllipsoid(ax, y, z, sh.x, sh.y - 0.015, sh.z, 0.058, 0.072, 0.058);
    const upperArm = sdTaperedCapsule(ax, y, z, sh.x, sh.y, sh.z, el.x, el.y, el.z, 0.05, 0.037);
    const bicepPeak = sdEllipsoid(ax, y, z, (sh.x + el.x) * 0.5, (sh.y + el.y) * 0.52, 0.016, 0.038, 0.068, 0.04);
    const tricep = sdEllipsoid(ax, y, z, (sh.x + el.x) * 0.5, (sh.y + el.y) * 0.54, -0.034, 0.038, 0.068, 0.036);

    // Forearm tapers down cleanly to wrist cuff (y=0.848)
    const forearm = sdTaperedCapsule(ax, y, z, el.x, el.y, el.z, wr.x, wr.y - 0.004, wr.z, 0.038, 0.024);
    const brachio = sdEllipsoid(ax, y, z, el.x + 0.01, el.y - 0.065, 0.004, 0.042, 0.062, 0.038);

    dArm = smin(delt, upperArm, 0.022);
    dArm = smin(dArm, bicepPeak, 0.02);
    dArm = smin(dArm, tricep, 0.02);
    dArm = smin(dArm, forearm, 0.02);
    dArm = smin(dArm, brachio, 0.02);
  }

  // 5. LEGS (Hip -> Thigh/Quads/Hamstrings -> Knee Patella -> Calf Gastrocnemius -> Ankle cuff at y=0.075)
  let dLeg = 10;
  if (y < 0.98) {
    const hip = REST_JOINTS.hipL;
    const kn = REST_JOINTS.kneeL;
    const an = REST_JOINTS.ankleL;

    const thigh = sdTaperedCapsule(ax, y, z, hip.x, hip.y, hip.z, kn.x, kn.y, kn.z, 0.084, 0.052);
    const quadSweep = sdEllipsoid(ax, y, z, hip.x + 0.012, (hip.y + kn.y) * 0.54, 0.026, 0.068, 0.14, 0.062);
    const vastusMed = sdEllipsoid(ax, y, z, kn.x - 0.016, kn.y + 0.085, 0.028, 0.044, 0.065, 0.044);
    const patella = sdEllipsoid(ax, y, z, kn.x, kn.y, 0.032, 0.036, 0.038, 0.034);

    // Shin stops smoothly at ankle cuff (y = 0.068) to weld into parametric 5-toe foot
    const shin = sdTaperedCapsule(ax, y, z, kn.x, kn.y, kn.z, an.x, an.y - 0.012, an.z, 0.05, 0.032);
    const calf = sdEllipsoid(ax, y, z, kn.x, kn.y - 0.115, -0.028, 0.054, 0.095, 0.056);

    dLeg = smin(thigh, quadSweep, 0.03);
    dLeg = smin(dLeg, vastusMed, 0.024);
    dLeg = smin(dLeg, patella, 0.018);
    dLeg = smin(dLeg, shin, 0.02);
    dLeg = smin(dLeg, calf, 0.024);
  }

  let d = smin(dHead, dNeck, 0.02);
  d = smin(d, dTorso, 0.028);
  d = smin(d, dArm, 0.026);
  d = smin(d, dLeg, 0.032);
  return d;
}

function evalSurfaceAO(x: number, y: number, z: number): number {
  const ax = Math.abs(x);
  let shadow = 0;

  // Pectoral sternal cleft & under-pec shadow
  if (y > 1.22 && y < 1.38 && z > 0.05) {
    shadow += 0.18 * Math.exp(-Math.pow(ax / 0.018, 2));
    shadow += 0.12 * Math.exp(-Math.pow((y - 1.245) / 0.018, 2)) * Math.min(1, ax / 0.06);
  }
  // 6-pack abs crease shadows (linea alba + 3 horizontal tendinous intersections)
  if (y > 0.96 && y < 1.21 && z > 0.04 && ax < 0.09) {
    shadow += 0.16 * Math.exp(-Math.pow(ax / 0.014, 2));
    for (const rowY of [1.185, 1.12, 1.055, 0.99]) {
      shadow += 0.12 * Math.exp(-Math.pow((y - rowY) / 0.011, 2));
    }
  }
  // Subtle sculptural contour shading (smooth athletic form, no harsh pits)
  if (y > 1.24 && y < 1.40 && ax > 0.12 && ax < 0.19 && z > -0.02) {
    shadow += 0.12 * Math.exp(-Math.pow((ax - 0.155) / 0.018, 2));
  }
  if (y > 0.85 && y < 0.99 && z > 0.02 && ax > 0.03 && ax < 0.14) {
    const vLineY = 0.88 + (ax - 0.04) * 1.15;
    shadow += 0.1 * Math.exp(-Math.pow((y - vLineY) / 0.016, 2));
  }
  if (y > 0.92 && y < 1.38 && z < -0.04) {
    shadow += 0.12 * Math.exp(-Math.pow(ax / 0.02, 2));
  }
  return THREE.MathUtils.clamp(1.0 - shadow * 0.55, 0.82, 1.0);
}

interface MuscleMaskResult {
  m0: [number, number, number, number]; // chest, shoulders, arms, back
  m1: [number, number, number, number]; // abs, glutes, quads, calves
}

function evalMuscleMasks(x: number, y: number, z: number): MuscleMaskResult {
  const ax = Math.abs(x);
  const chest =
    THREE.MathUtils.smoothstep(y, 1.22, 1.27) *
    (1 - THREE.MathUtils.smoothstep(y, 1.36, 1.4)) *
    THREE.MathUtils.smoothstep(z, 0.02, 0.06) *
    (1 - THREE.MathUtils.smoothstep(ax, 0.13, 0.18));

  const shoulders =
    THREE.MathUtils.smoothstep(y, 1.26, 1.31) *
    (1 - THREE.MathUtils.smoothstep(y, 1.42, 1.46)) *
    THREE.MathUtils.smoothstep(ax, 0.155, 0.19);

  const arms =
    THREE.MathUtils.smoothstep(ax, 0.16, 0.2) *
    THREE.MathUtils.smoothstep(y, 0.94, 1.0) *
    (1 - THREE.MathUtils.smoothstep(y, 1.27, 1.32));

  const back =
    THREE.MathUtils.smoothstep(y, 1.08, 1.15) *
    (1 - THREE.MathUtils.smoothstep(y, 1.42, 1.47)) *
    (1 - THREE.MathUtils.smoothstep(z, -0.05, 0.01)) *
    (1 - THREE.MathUtils.smoothstep(ax, 0.15, 0.19));

  const abs =
    THREE.MathUtils.smoothstep(y, 0.96, 1.01) *
    (1 - THREE.MathUtils.smoothstep(y, 1.2, 1.24)) *
    THREE.MathUtils.smoothstep(z, 0.03, 0.07) *
    (1 - THREE.MathUtils.smoothstep(ax, 0.075, 0.115));

  const glutes =
    THREE.MathUtils.smoothstep(y, 0.81, 0.85) *
    (1 - THREE.MathUtils.smoothstep(y, 0.96, 1.01)) *
    (1 - THREE.MathUtils.smoothstep(z, -0.03, 0.02));

  const quads =
    THREE.MathUtils.smoothstep(y, 0.51, 0.56) *
    (1 - THREE.MathUtils.smoothstep(y, 0.84, 0.89));

  const calves =
    THREE.MathUtils.smoothstep(y, 0.14, 0.19) *
    (1 - THREE.MathUtils.smoothstep(y, 0.43, 0.47));

  return {
    m0: [chest, shoulders, arms, back],
    m1: [abs, glutes, quads, calves],
  };
}

function distToSegment(
  px: number,
  py: number,
  pz: number,
  a: THREE.Vector3,
  b: THREE.Vector3
): number {
  const bax = b.x - a.x;
  const bay = b.y - a.y;
  const baz = b.z - a.z;
  const lenSq = bax * bax + bay * bay + baz * baz || 1e-6;
  let t = ((px - a.x) * bax + (py - a.y) * bay + (pz - a.z) * baz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = px - (a.x + bax * t);
  const dy = py - (a.y + bay * t);
  const dz = pz - (a.z + baz * t);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function computeBodySkinWeights(
  x: number,
  y: number,
  z: number
): { idx: [number, number, number, number]; w: [number, number, number, number] } {
  const candidates: Array<{ bone: BoneName; dist: number; sigma: number }> = [
    { bone: 'hips', dist: distToSegment(x, y, z, new THREE.Vector3(0, 0.82, 0), REST_JOINTS.spine1), sigma: 0.08 },
    { bone: 'spine1', dist: distToSegment(x, y, z, REST_JOINTS.spine1, REST_JOINTS.spine2), sigma: 0.085 },
    { bone: 'spine2', dist: distToSegment(x, y, z, REST_JOINTS.spine2, REST_JOINTS.neck), sigma: 0.09 },
    { bone: 'neck', dist: distToSegment(x, y, z, REST_JOINTS.neck, REST_JOINTS.head), sigma: 0.05 },
    { bone: 'head', dist: distToSegment(x, y, z, REST_JOINTS.head, REST_JOINTS.headTop), sigma: 0.075 },
  ];

  // Isolate arms from torso & isolate left/right legs cleanly
  if (x > 0.09 && y > 0.78) {
    candidates.push(
      { bone: 'clavicleL', dist: distToSegment(x, y, z, REST_JOINTS.clavicleL, REST_JOINTS.shoulderL), sigma: 0.065 },
      { bone: 'upperArmL', dist: distToSegment(x, y, z, REST_JOINTS.shoulderL, REST_JOINTS.elbowL), sigma: 0.065 },
      { bone: 'forearmL', dist: distToSegment(x, y, z, REST_JOINTS.elbowL, REST_JOINTS.wristL), sigma: 0.055 }
    );
  } else if (x < -0.09 && y > 0.78) {
    candidates.push(
      { bone: 'clavicleR', dist: distToSegment(x, y, z, REST_JOINTS.clavicleR, REST_JOINTS.shoulderR), sigma: 0.065 },
      { bone: 'upperArmR', dist: distToSegment(x, y, z, REST_JOINTS.shoulderR, REST_JOINTS.elbowR), sigma: 0.065 },
      { bone: 'forearmR', dist: distToSegment(x, y, z, REST_JOINTS.elbowR, REST_JOINTS.wristR), sigma: 0.055 }
    );
  }

  if (y < 0.93) {
    if (x >= 0) {
      candidates.push(
        { bone: 'thighL', dist: distToSegment(x, y, z, REST_JOINTS.hipL, REST_JOINTS.kneeL), sigma: 0.08 },
        { bone: 'shinL', dist: distToSegment(x, y, z, REST_JOINTS.kneeL, REST_JOINTS.ankleL), sigma: 0.065 }
      );
    } else {
      candidates.push(
        { bone: 'thighR', dist: distToSegment(x, y, z, REST_JOINTS.hipR, REST_JOINTS.kneeR), sigma: 0.08 },
        { bone: 'shinR', dist: distToSegment(x, y, z, REST_JOINTS.kneeR, REST_JOINTS.ankleR), sigma: 0.065 }
      );
    }
  }

  const scored = candidates
    .map((c) => ({
      idx: BONE_INDEX[c.bone],
      weight: Math.exp(-(c.dist * c.dist) / (2 * c.sigma * c.sigma)),
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4);

  while (scored.length < 4) scored.push({ idx: 0, weight: 0 });
  const sum = scored.reduce((acc, s) => acc + s.weight, 0) || 1;

  return {
    idx: [scored[0].idx, scored[1].idx, scored[2].idx, scored[3].idx],
    w: [
      scored[0].weight / sum,
      scored[1].weight / sum,
      scored[2].weight / sum,
      scored[3].weight / sum,
    ],
  };
}

/**
 * Generates the complete seamless sculpted SkinnedMesh anatomical muscle figure
 * (SDF Surface Nets + Taubin smoothing + 5-finger hands + 5-toe feet, zero clothing).
 */
export function buildHumanSkinnedGeometries(): {
  bodyGeo: THREE.BufferGeometry;
} {
  const h = 0.0085; // 8.5mm anatomical voxel resolution
  const minX = -0.35;
  const maxX = 0.35;
  const minY = 0.058; // meets ankle collar smoothly
  const maxY = 1.78;
  const minZ = -0.15;
  const maxZ = 0.16;

  const nx = Math.ceil((maxX - minX) / h) + 1;
  const ny = Math.ceil((maxY - minY) / h) + 1;
  const nz = Math.ceil((maxZ - minZ) / h) + 1;

  const gridStrideY = nx;
  const gridStrideZ = nx * ny;
  const sdfGrid = new Float32Array(nx * ny * nz);
  sdfGrid.fill(1.0);

  // Coarse 6x6x6 macro-block culling for fast SDF evaluation
  const blk = 6;
  const halfDiag = blk * h * 0.87 + 0.03;
  for (let bz = 0; bz < nz; bz += blk) {
    for (let by = 0; by < ny; by += blk) {
      for (let bx = 0; bx < nx; bx += blk) {
        const cx = minX + Math.min(nx - 1, bx + blk * 0.5) * h;
        const cy = minY + Math.min(ny - 1, by + blk * 0.5) * h;
        const cz = minZ + Math.min(nz - 1, bz + blk * 0.5) * h;
        const dCenter = evalBodySDF(cx, cy, cz);
        if (Math.abs(dCenter) > halfDiag) continue;

        const zEnd = Math.min(nz, bz + blk);
        const yEnd = Math.min(ny, by + blk);
        const xEnd = Math.min(nx, bx + blk);
        for (let iz = bz; iz < zEnd; iz++) {
          const pz = minZ + iz * h;
          const zOff = iz * gridStrideZ;
          for (let iy = by; iy < yEnd; iy++) {
            const py = minY + iy * h;
            const yOff = zOff + iy * gridStrideY;
            for (let ix = bx; ix < xEnd; ix++) {
              sdfGrid[yOff + ix] = evalBodySDF(minX + ix * h, py, pz);
            }
          }
        }
      }
    }
  }

  // Surface Nets vertex placement per mixed-sign cell
  const cxMax = nx - 1;
  const cyMax = ny - 1;
  const czMax = nz - 1;
  const cellVert = new Int32Array(cxMax * cyMax * czMax);
  cellVert.fill(-1);

  const verts: number[] = [];
  const edgeOffsets = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const cornerLocal = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const cornerVals = new Float32Array(8);

  for (let iz = 0; iz < czMax; iz++) {
    for (let iy = 0; iy < cyMax; iy++) {
      for (let ix = 0; ix < cxMax; ix++) {
        const base = iz * gridStrideZ + iy * gridStrideY + ix;
        cornerVals[0] = sdfGrid[base];
        cornerVals[1] = sdfGrid[base + 1];
        cornerVals[2] = sdfGrid[base + gridStrideY];
        cornerVals[3] = sdfGrid[base + gridStrideY + 1];
        cornerVals[4] = sdfGrid[base + gridStrideZ];
        cornerVals[5] = sdfGrid[base + gridStrideZ + 1];
        cornerVals[6] = sdfGrid[base + gridStrideZ + gridStrideY];
        cornerVals[7] = sdfGrid[base + gridStrideZ + gridStrideY + 1];

        let mask = 0;
        for (let c = 0; c < 8; c++) {
          if (cornerVals[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let sumX = 0;
        let sumY = 0;
        let sumZ = 0;
        let hits = 0;
        for (let e = 0; e < 12; e++) {
          const c0 = edgeOffsets[e][0];
          const c1 = edgeOffsets[e][1];
          const v0 = cornerVals[c0];
          const v1 = cornerVals[c1];
          if ((v0 < 0) === (v1 < 0)) continue;
          const t = v0 / (v0 - v1);
          sumX += cornerLocal[c0][0] + (cornerLocal[c1][0] - cornerLocal[c0][0]) * t;
          sumY += cornerLocal[c0][1] + (cornerLocal[c1][1] - cornerLocal[c0][1]) * t;
          sumZ += cornerLocal[c0][2] + (cornerLocal[c1][2] - cornerLocal[c0][2]) * t;
          hits++;
        }

        const vIdx = verts.length / 3;
        cellVert[iz * cxMax * cyMax + iy * cxMax + ix] = vIdx;
        verts.push(
          minX + (ix + sumX / hits) * h,
          minY + (iy + sumY / hits) * h,
          minZ + (iz + sumZ / hits) * h
        );
      }
    }
  }

  // Connect Surface Net quads for every crossing grid edge
  const sdfIndices: number[] = [];
  const getCell = (cx: number, cy: number, cz: number) =>
    cellVert[cz * cxMax * cyMax + cy * cxMax + cx];

  for (let iz = 1; iz < czMax; iz++) {
    for (let iy = 1; iy < cyMax; iy++) {
      for (let ix = 1; ix < cxMax; ix++) {
        const idx = iz * gridStrideZ + iy * gridStrideY + ix;
        const d0 = sdfGrid[idx];

        // +X edge
        if (ix < cxMax) {
          const d1 = sdfGrid[idx + 1];
          if ((d0 < 0) !== (d1 < 0)) {
            const a = getCell(ix, iy - 1, iz - 1);
            const b = getCell(ix, iy, iz - 1);
            const c = getCell(ix, iy, iz);
            const d = getCell(ix, iy - 1, iz);
            if (a >= 0 && b >= 0 && c >= 0 && d >= 0) {
              if (d0 < 0) sdfIndices.push(a, b, c, a, c, d);
              else sdfIndices.push(a, c, b, a, d, c);
            }
          }
        }
        // +Y edge
        if (iy < cyMax) {
          const d1 = sdfGrid[idx + gridStrideY];
          if ((d0 < 0) !== (d1 < 0)) {
            const a = getCell(ix - 1, iy, iz - 1);
            const b = getCell(ix - 1, iy, iz);
            const c = getCell(ix, iy, iz);
            const d = getCell(ix, iy, iz - 1);
            if (a >= 0 && b >= 0 && c >= 0 && d >= 0) {
              if (d0 < 0) sdfIndices.push(a, b, c, a, c, d);
              else sdfIndices.push(a, c, b, a, d, c);
            }
          }
        }
        // +Z edge
        if (iz < czMax) {
          const d1 = sdfGrid[idx + gridStrideZ];
          if ((d0 < 0) !== (d1 < 0)) {
            const a = getCell(ix - 1, iy - 1, iz);
            const b = getCell(ix, iy - 1, iz);
            const c = getCell(ix, iy, iz);
            const d = getCell(ix - 1, iy, iz);
            if (a >= 0 && b >= 0 && c >= 0 && d >= 0) {
              if (d0 < 0) sdfIndices.push(a, b, c, a, c, d);
              else sdfIndices.push(a, c, b, a, d, c);
            }
          }
        }
      }
    }
  }

  // 2 passes of non-shrinking Taubin smoothing (lambda=0.52, mu=-0.53)
  const vCount = verts.length / 3;
  const posArr = new Float32Array(verts);
  const nextArr = new Float32Array(verts.length);
  const adj: number[][] = Array.from({ length: vCount }, () => []);
  for (let i = 0; i < sdfIndices.length; i += 3) {
    const i0 = sdfIndices[i];
    const i1 = sdfIndices[i + 1];
    const i2 = sdfIndices[i + 2];
    adj[i0].push(i1, i2);
    adj[i1].push(i0, i2);
    adj[i2].push(i0, i1);
  }

  const smoothPass = (factor: number) => {
    for (let i = 0; i < vCount; i++) {
      const nb = adj[i];
      if (nb.length === 0) {
        nextArr[i * 3] = posArr[i * 3];
        nextArr[i * 3 + 1] = posArr[i * 3 + 1];
        nextArr[i * 3 + 2] = posArr[i * 3 + 2];
        continue;
      }
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (let j = 0; j < nb.length; j++) {
        const k = nb[j];
        sx += posArr[k * 3];
        sy += posArr[k * 3 + 1];
        sz += posArr[k * 3 + 2];
      }
      const inv = 1 / nb.length;
      const px = posArr[i * 3];
      const py = posArr[i * 3 + 1];
      const pz = posArr[i * 3 + 2];
      nextArr[i * 3] = px + (sx * inv - px) * factor;
      nextArr[i * 3 + 1] = py + (sy * inv - py) * factor;
      nextArr[i * 3 + 2] = pz + (sz * inv - pz) * factor;
    }
    posArr.set(nextArr);
  };

  smoothPass(0.55);
  smoothPass(-0.53);
  smoothPass(0.50);
  smoothPass(-0.48);
  smoothPass(0.42);
  smoothPass(-0.40);

  // Assemble unified SkinnedMesh arrays (SDF Body + Sculpted 5-Finger Hands + Sculpted 5-Toe Feet)
  const target: SkinnedAppendTarget = {
    positions: Array.from(posArr),
    colors: [],
    skinIndices: [],
    skinWeights: [],
    muscleMasks0: [],
    muscleMasks1: [],
    indices: sdfIndices,
  };

  for (let i = 0; i < vCount; i++) {
    const vx = posArr[i * 3];
    const vy = posArr[i * 3 + 1];
    const vz = posArr[i * 3 + 2];
    const ao = evalSurfaceAO(vx, vy, vz);
    target.colors.push(ao, ao, ao);

    const sw = computeBodySkinWeights(vx, vy, vz);
    target.skinIndices.push(sw.idx[0], sw.idx[1], sw.idx[2], sw.idx[3]);
    target.skinWeights.push(sw.w[0], sw.w[1], sw.w[2], sw.w[3]);

    const mm = evalMuscleMasks(vx, vy, vz);
    target.muscleMasks0.push(mm.m0[0], mm.m0[1], mm.m0[2], mm.m0[3]);
    target.muscleMasks1.push(mm.m1[0], mm.m1[1], mm.m1[2], mm.m1[3]);
  }

  // Merge high-detail 5-finger hands & 5-toe feet cleanly onto wrists and ankles
  appendSculptedHand(target, 'L');
  appendSculptedHand(target, 'R');
  appendSculptedFoot(target, 'L');
  appendSculptedFoot(target, 'R');

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(target.positions, 3));
  bodyGeo.setAttribute('aRestPos', new THREE.Float32BufferAttribute(target.positions, 3));
  bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(target.colors, 3));
  bodyGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(target.skinIndices, 4));
  bodyGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(target.skinWeights, 4));
  bodyGeo.setAttribute('aMuscle0', new THREE.Float32BufferAttribute(target.muscleMasks0, 4));
  bodyGeo.setAttribute('aMuscle1', new THREE.Float32BufferAttribute(target.muscleMasks1, 4));
  bodyGeo.setIndex(target.indices);
  bodyGeo.computeVertexNormals();

  return { bodyGeo };
}
