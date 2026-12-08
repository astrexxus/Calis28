import * as THREE from 'three';
import {
  BONE_INDEX,
  BoneName,
  LEFT_FINGER_SPECS,
  REST_JOINTS,
} from './humanSkeleton';

export interface SkinnedAppendTarget {
  positions: number[];
  colors: number[];
  skinIndices: number[];
  skinWeights: number[];
  muscleMasks0: number[]; // x:chest, y:shoulders, z:arms, w:back
  muscleMasks1: number[]; // x:abs, y:glutes, z:quads, w:calves
  indices: number[];
}

function pushSkinnedVertex(
  out: SkinnedAppendTarget,
  x: number,
  y: number,
  z: number,
  ao: number,
  b0: number,
  w0: number,
  b1 = 0,
  w1 = 0,
  m0: [number, number, number, number] = [0, 0, 0, 0],
  m1: [number, number, number, number] = [0, 0, 0, 0]
): number {
  const idx = out.positions.length / 3;
  out.positions.push(x, y, z);
  out.colors.push(ao, ao, ao);
  out.skinIndices.push(b0, b1, 0, 0);
  const sum = w0 + w1 || 1;
  out.skinWeights.push(w0 / sum, w1 / sum, 0, 0);
  out.muscleMasks0.push(m0[0], m0[1], m0[2], m0[3]);
  out.muscleMasks1.push(m1[0], m1[1], m1[2], m1[3]);
  return idx;
}

/**
 * Appends a tapered lofted finger with realistic knuckle swells, PIP ridge, rounded fingertip,
 * and smooth skin weights across hand -> proximal phalanx -> distal phalanx.
 */
function appendFinger(
  out: SkinnedAppendTarget,
  knuckleWorld: THREE.Vector3,
  dir: THREE.Vector3,
  palmInward: THREE.Vector3,
  proxLen: number,
  distLen: number,
  baseRadius: number,
  handBoneIdx: number,
  b1Idx: number,
  b2Idx: number
) {
  const totalLen = proxLen + distLen;
  const rings = 12;
  const radSegs = 12;

  const axisY = dir.clone().normalize();
  const axisX = new THREE.Vector3().crossVectors(axisY, palmInward).normalize();
  const axisZ = new THREE.Vector3().crossVectors(axisX, axisY).normalize(); // points toward dorsal back of finger

  const ringStarts: number[] = [];
  const p = new THREE.Vector3();

  for (let ir = 0; ir <= rings; ir++) {
    const t = ir / rings;
    const distAlong = t * totalLen;
    const midRatio = proxLen / totalLen;

    // Anatomical profile: slightly wider knuckle at t=0.08, PIP swell at midRatio, rounded tip at t=1
    let rx = baseRadius * (1 - t * 0.28);
    let rz = baseRadius * 0.88 * (1 - t * 0.28);

    const mcpSwell = Math.exp(-Math.pow((t - 0.08) * 9, 2)) * 0.14;
    const pipSwell = Math.exp(-Math.pow((t - midRatio) * 10, 2)) * 0.12;
    const dipSwell = Math.exp(-Math.pow((t - (midRatio + 0.28)) * 12, 2)) * 0.08;
    const tipCap = t > 0.86 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((t - 0.86) / 0.14, 2))) : 1;

    rx = rx * (1 + mcpSwell + pipSwell + dipSwell) * tipCap;
    rz = rz * (1 + mcpSwell * 0.7 + pipSwell * 1.1 + dipSwell) * tipCap;

    // Subtle skin crease AO at knuckle & PIP joints
    const jointCrease =
      1 -
      0.16 * Math.exp(-Math.pow((t - midRatio) * 16, 2)) -
      0.12 * Math.exp(-Math.pow((t - 0.04) * 16, 2));

    // Smooth bone weights along finger
    let boneA = b1Idx;
    let boneB = b2Idx;
    let wA = 1;
    let wB = 0;
    if (t < 0.18) {
      boneA = handBoneIdx;
      boneB = b1Idx;
      const k = THREE.MathUtils.smoothstep(t, 0.0, 0.18);
      wA = 1 - k;
      wB = k;
    } else {
      boneA = b1Idx;
      boneB = b2Idx;
      const k = THREE.MathUtils.smoothstep(t, midRatio - 0.12, midRatio + 0.12);
      wA = 1 - k;
      wB = k;
    }

    ringStarts.push(out.positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      const cx = Math.cos(th) * rx;
      const cz = Math.sin(th) * rz;
      // Flatten palmar underside slightly for natural ground contact
      const flatZ = Math.sin(th) < 0 ? cz * 0.82 : cz;

      p.copy(knuckleWorld)
        .addScaledVector(axisY, distAlong)
        .addScaledVector(axisX, cx)
        .addScaledVector(axisZ, flatZ);

      pushSkinnedVertex(out, p.x, p.y, p.z, jointCrease, boneA, wA, boneB, wB);
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < rings; ir++) {
    for (let is = 0; is < radSegs; is++) {
      const a = ringStarts[ir] + is;
      const b = a + 1;
      const c = ringStarts[ir + 1] + is;
      const d = c + 1;
      out.indices.push(a, c, b);
      out.indices.push(b, c, d);
    }
  }

  // Tip cap
  const tipCenter = new THREE.Vector3()
    .copy(knuckleWorld)
    .addScaledVector(axisY, totalLen + baseRadius * 0.15);
  const tipIdx = pushSkinnedVertex(
    out,
    tipCenter.x,
    tipCenter.y,
    tipCenter.z,
    0.96,
    b2Idx,
    1,
    b1Idx,
    0
  );
  const lastRing = ringStarts[rings];
  for (let is = 0; is < radSegs; is++) {
    out.indices.push(lastRing + is, tipIdx, lastRing + is + 1);
  }
}

/**
 * Appends a sculpted palm + 5 individual articulated fingers seamlessly welded at the wrist cuff.
 */
export function appendSculptedHand(
  out: SkinnedAppendTarget,
  side: 'L' | 'R'
): void {
  const sign = side === 'L' ? 1 : -1;
  const wrist = side === 'L' ? REST_JOINTS.wristL : REST_JOINTS.wristR;
  const forearmBoneIdx = BONE_INDEX[`forearm${side}` as BoneName];
  const handBoneIdx = BONE_INDEX[`hand${side}` as BoneName];

  // Loft Palm from slightly above wrist (y=+0.014) down to metacarpal knuckle arch (y=-0.092)
  // Rest pose: palm normal faces inward (-X for Left, +X for Right), thumb forward (+Z)
  const palmStations = [
    { y: 0.016, rx: 0.019, rz: 0.025, offX: 0.0, offZ: 0.0 }, // overlaps cleanly inside SDF wrist cuff
    { y: 0.0, rx: 0.018, rz: 0.028, offX: 0.0, offZ: 0.002 },
    { y: -0.028, rx: 0.017, rz: 0.036, offX: -0.003 * sign, offZ: 0.006 }, // thenar thumb eminence flare
    { y: -0.058, rx: 0.015, rz: 0.041, offX: -0.004 * sign, offZ: 0.002 },
    { y: -0.088, rx: 0.013, rz: 0.039, offX: -0.004 * sign, offZ: -0.002 },
    { y: -0.095, rx: 0.008, rz: 0.035, offX: -0.004 * sign, offZ: -0.002 },
  ];

  const radSegs = 22;
  const ringStarts: number[] = [];

  for (let ir = 0; ir < palmStations.length; ir++) {
    const st = palmStations[ir];
    const t = ir / (palmStations.length - 1);
    const wHand = THREE.MathUtils.smoothstep(t, 0.0, 0.35);
    const wForearm = 1 - wHand;

    ringStarts.push(out.positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);

      // Subtle palmar hollow on inward side + dorsal tendon relief
      const inwardSign = cosT * sign;
      const hollow = inwardSign < -0.2 && t > 0.35 && t < 0.85 ? 0.85 : 1.0;

      const lx = st.offX + cosT * st.rx * hollow;
      const lz = st.offZ + sinT * st.rz;
      const ao = inwardSign < -0.2 && t > 0.3 ? 0.86 : 0.96;

      pushSkinnedVertex(
        out,
        wrist.x + lx,
        wrist.y + st.y,
        wrist.z + lz,
        ao,
        handBoneIdx,
        wHand,
        forearmBoneIdx,
        wForearm
      );
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < palmStations.length - 1; ir++) {
    for (let is = 0; is < radSegs; is++) {
      const a = ringStarts[ir] + is;
      const b = a + 1;
      const c = ringStarts[ir + 1] + is;
      const d = c + 1;
      if (side === 'L') {
        out.indices.push(a, b, c);
        out.indices.push(b, d, c);
      } else {
        out.indices.push(a, b, c);
        out.indices.push(b, d, c);
      }
    }
  }

  // Cap knuckle edge cleanly
  const lastPalmRing = ringStarts[palmStations.length - 1];
  const endCenter = pushSkinnedVertex(
    out,
    wrist.x - 0.004 * sign,
    wrist.y - 0.095,
    wrist.z - 0.002,
    0.88,
    handBoneIdx,
    1
  );
  for (let is = 0; is < radSegs; is++) {
    out.indices.push(lastPalmRing + is, lastPalmRing + is + 1, endCenter);
  }

  // Append 5 individual articulated fingers!
  const palmInward = new THREE.Vector3(-sign, 0, 0);
  for (const f of LEFT_FINGER_SPECS) {
    const knucklePos = new THREE.Vector3(
      wrist.x + f.knuckleOffset[0] * sign,
      wrist.y + f.knuckleOffset[1],
      wrist.z + f.knuckleOffset[2]
    );
    const dir = new THREE.Vector3(f.proxDir[0] * sign, f.proxDir[1], f.proxDir[2]);
    const b1Idx = BONE_INDEX[`${f.name}1${side}` as BoneName];
    const b2Idx = BONE_INDEX[`${f.name}2${side}` as BoneName];
    appendFinger(
      out,
      knucklePos,
      dir,
      palmInward,
      f.proxLen,
      f.distLen,
      f.radius,
      handBoneIdx,
      b1Idx,
      b2Idx
    );
  }
}

/**
 * Appends a single sculpted toe at the forefoot ball, skinned smoothly to foot -> toes.
 */
function appendToe(
  out: SkinnedAppendTarget,
  basePos: THREE.Vector3,
  length: number,
  radius: number,
  footBoneIdx: number,
  toesBoneIdx: number
) {
  const rings = 7;
  const radSegs = 10;
  const ringStarts: number[] = [];

  for (let ir = 0; ir <= rings; ir++) {
    const t = ir / rings;
    const z = basePos.z + t * length;
    const tipCap = t > 0.72 ? Math.sqrt(Math.max(0.03, 1 - Math.pow((t - 0.72) / 0.28, 2))) : 1;
    const padSwell = Math.exp(-Math.pow((t - 0.6) * 5, 2)) * 0.14;
    const rx = radius * (1 + padSwell * 0.5) * tipCap;
    const ry = radius * 0.85 * (1 + padSwell * 0.3) * tipCap;
    const wToes = THREE.MathUtils.smoothstep(t, 0.0, 0.28);

    ringStarts.push(out.positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const yOff = sinT < 0 ? sinT * ry * 0.65 : sinT * ry;
      const ao = t < 0.2 ? 0.82 : 0.94;
      pushSkinnedVertex(
        out,
        basePos.x + cosT * rx,
        Math.max(0.002, basePos.y + yOff),
        z,
        ao,
        toesBoneIdx,
        wToes,
        footBoneIdx,
        1 - wToes
      );
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < rings; ir++) {
    for (let is = 0; is < radSegs; is++) {
      const a = ringStarts[ir] + is;
      const b = a + 1;
      const c = ringStarts[ir + 1] + is;
      const d = c + 1;
      out.indices.push(a, b, c);
      out.indices.push(b, d, c);
    }
  }

  const tipIdx = pushSkinnedVertex(
    out,
    basePos.x,
    basePos.y - radius * 0.1,
    basePos.z + length + radius * 0.2,
    0.95,
    toesBoneIdx,
    1
  );
  const lastRing = ringStarts[rings];
  for (let is = 0; is < radSegs; is++) {
    out.indices.push(lastRing + is, lastRing + is + 1, tipIdx);
  }
}

/**
 * Appends an anatomically sculpted foot (ankle cuff -> heel -> plantar arch -> metatarsal ball -> 5 distinct toes)
 */
export function appendSculptedFoot(
  out: SkinnedAppendTarget,
  side: 'L' | 'R'
): void {
  const sign = side === 'L' ? 1 : -1;
  const ankle = side === 'L' ? REST_JOINTS.ankleL : REST_JOINTS.ankleR;
  const ball = side === 'L' ? REST_JOINTS.ballL : REST_JOINTS.ballR;
  const shinBoneIdx = BONE_INDEX[`shin${side}` as BoneName];
  const footBoneIdx = BONE_INDEX[`foot${side}` as BoneName];
  const toesBoneIdx = BONE_INDEX[`toes${side}` as BoneName];

  // Ankle-to-heel vertical cuff transitioning smoothly onto the sole
  // Plus sagittal foot loft from heel (z=-0.068) to metatarsal heads (z=+0.125)
  const radSegs = 22;
  const footSlices = [
    // { z, yCenter, rx, ryTop, ryBot, offX, wShin, wFoot, wToes }
    { z: ankle.z - 0.048, y: 0.032, rx: 0.026, ryTop: 0.028, ryBot: 0.028, offX: 0, wS: 0.1, wT: 0 },
    { z: ankle.z - 0.02, y: 0.046, rx: 0.032, ryTop: 0.056, ryBot: 0.044, offX: 0, wS: 0.48, wT: 0 },
    { z: ankle.z + 0.025, y: 0.046, rx: 0.034, ryTop: 0.054, ryBot: 0.042, offX: 0, wS: 0.42, wT: 0 },
    { z: ankle.z + 0.068, y: 0.032, rx: 0.036, ryTop: 0.03, ryBot: 0.028, offX: -0.002 * sign, wS: 0.05, wT: 0 },
    { z: ball.z - 0.015, y: 0.021, rx: 0.044, ryTop: 0.022, ryBot: 0.02, offX: -0.003 * sign, wS: 0, wT: 0.15 },
    { z: ball.z + 0.018, y: 0.016, rx: 0.046, ryTop: 0.017, ryBot: 0.015, offX: -0.003 * sign, wS: 0, wT: 0.6 },
    { z: ball.z + 0.032, y: 0.014, rx: 0.041, ryTop: 0.013, ryBot: 0.012, offX: -0.003 * sign, wS: 0, wT: 0.85 },
  ];

  const ringStarts: number[] = [];
  for (let ir = 0; ir < footSlices.length; ir++) {
    const sl = footSlices[ir];
    ringStarts.push(out.positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);

      const x = ankle.x + sl.offX + cosT * sl.rx;
      const rawY = sl.y + (sinT >= 0 ? sinT * sl.ryTop : sinT * sl.ryBot);
      // Flatten sole onto y = 0.002 (with slight medial arch lift on inner side)
      const isArch = ir >= 2 && ir <= 4 && cosT * sign < -0.2 && sinT < -0.2;
      const y = Math.max(0.002, rawY + (isArch ? 0.008 : 0));

      const ao = sinT < -0.5 ? 0.78 : 0.95;
      let b0 = footBoneIdx;
      let b1 = shinBoneIdx;
      let w0 = 1 - sl.wS;
      let w1 = sl.wS;
      if (sl.wT > 0) {
        b1 = toesBoneIdx;
        w0 = 1 - sl.wT;
        w1 = sl.wT;
      }
      pushSkinnedVertex(out, x, y, sl.z, ao, b0, w0, b1, w1);
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < footSlices.length - 1; ir++) {
    for (let is = 0; is < radSegs; is++) {
      const a = ringStarts[ir] + is;
      const b = a + 1;
      const c = ringStarts[ir + 1] + is;
      const d = c + 1;
      out.indices.push(a, b, c);
      out.indices.push(b, d, c);
    }
  }

  // Cap heel back & forefoot ball front cleanly
  const heelCenter = pushSkinnedVertex(
    out,
    ankle.x,
    0.03,
    ankle.z - 0.056,
    0.9,
    footBoneIdx,
    1
  );
  for (let is = 0; is < radSegs; is++) {
    out.indices.push(ringStarts[0] + is + 1, ringStarts[0] + is, heelCenter);
  }

  const lastRing = ringStarts[footSlices.length - 1];
  const ballFront = pushSkinnedVertex(
    out,
    ankle.x - 0.003 * sign,
    0.014,
    ball.z + 0.036,
    0.85,
    toesBoneIdx,
    0.85,
    footBoneIdx,
    0.15
  );
  for (let is = 0; is < radSegs; is++) {
    out.indices.push(lastRing + is, lastRing + is + 1, ballFront);
  }

  // Ankle bridge collar rising cleanly into shin SDF (y = 0.048 .. 0.095)
  const collarRings = 3;
  const collarStarts: number[] = [];
  for (let ic = 0; ic <= collarRings; ic++) {
    const t = ic / collarRings;
    const y = THREE.MathUtils.lerp(0.052, 0.095, t);
    const rx = THREE.MathUtils.lerp(0.034, 0.032, t);
    const rz = THREE.MathUtils.lerp(0.042, 0.035, t);
    const wShin = THREE.MathUtils.lerp(0.25, 0.92, t);
    collarStarts.push(out.positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      pushSkinnedVertex(
        out,
        ankle.x + Math.cos(th) * rx,
        y,
        ankle.z + Math.sin(th) * rz,
        0.95,
        shinBoneIdx,
        wShin,
        footBoneIdx,
        1 - wShin
      );
    }
  }
  for (let ic = 0; ic < collarRings; ic++) {
    for (let is = 0; is < radSegs; is++) {
      const a = collarStarts[ic] + is;
      const b = a + 1;
      const c = collarStarts[ic + 1] + is;
      const d = c + 1;
      out.indices.push(a, c, b);
      out.indices.push(b, c, d);
    }
  }

  // Append 5 individual anatomically proportioned toes (Big toe -> Pinky toe)!
  // Innermost (big toe) is toward -sign * X! Wait: Left foot (+X), inner side is closer to X=0 (i.e. -X).
  const toesSpec = [
    { offsetInward: 0.028, zOff: 0.022, len: 0.054, rad: 0.0118 }, // Big toe (hallux)
    { offsetInward: 0.008, zOff: 0.025, len: 0.052, rad: 0.0082 }, // 2nd toe
    { offsetInward: -0.009, zOff: 0.021, len: 0.046, rad: 0.0076 }, // 3rd toe
    { offsetInward: -0.025, zOff: 0.014, len: 0.039, rad: 0.007 }, // 4th toe
    { offsetInward: -0.039, zOff: 0.005, len: 0.031, rad: 0.0062 }, // Pinky toe
  ];

  for (const tSpec of toesSpec) {
    const basePos = new THREE.Vector3(
      ball.x - tSpec.offsetInward * sign,
      0.013,
      ball.z + tSpec.zOff
    );
    appendToe(out, basePos, tSpec.len, tSpec.rad, footBoneIdx, toesBoneIdx);
  }
}

/**
 * Builds sculpted dark athletic compression shorts skinned cleanly to hips, thighL, thighR
 * so the fabric bends and stretches naturally at the hips without seams.
 */
export function buildSkinnedShortsGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const hipsIdx = BONE_INDEX.hips;
  const spine1Idx = BONE_INDEX.spine1;
  const thighLIdx = BONE_INDEX.thighL;
  const thighRIdx = BONE_INDEX.thighR;

  const addV = (
    x: number,
    y: number,
    z: number,
    b0: number,
    w0: number,
    b1 = 0,
    w1 = 0
  ) => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    skinIndices.push(b0, b1, 0, 0);
    const s = w0 + w1 || 1;
    skinWeights.push(w0 / s, w1 / s, 0, 0);
    return idx;
  };

  // Waistband + pelvis shell (y = 0.84 .. 1.02)
  const radSegs = 32;
  const waistSlices = [
    { y: 1.015, rx: 0.146, rzF: 0.106, rzB: 0.108, wSpine: 0.35 },
    { y: 0.985, rx: 0.152, rzF: 0.11, rzB: 0.115, wSpine: 0.2 },
    { y: 0.935, rx: 0.168, rzF: 0.116, rzB: 0.132, wSpine: 0.05 },
    { y: 0.885, rx: 0.175, rzF: 0.118, rzB: 0.144, wSpine: 0 },
    { y: 0.84, rx: 0.166, rzF: 0.112, rzB: 0.134, wSpine: 0 },
  ];

  const rings: number[] = [];
  for (let ir = 0; ir < waistSlices.length; ir++) {
    const sl = waistSlices[ir];
    rings.push(positions.length / 3);
    for (let is = 0; is <= radSegs; is++) {
      const th = (is / radSegs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const x = cosT * sl.rx;
      const z = sinT >= 0 ? sinT * sl.rzF : sinT * sl.rzB - 0.008;

      if (sl.y < 0.91 && Math.abs(x) > 0.03) {
        const thighBone = x > 0 ? thighLIdx : thighRIdx;
        const wThigh = THREE.MathUtils.clamp((0.91 - sl.y) / 0.09, 0, 0.45);
        addV(x, sl.y, z, hipsIdx, 1 - wThigh, thighBone, wThigh);
      } else {
        addV(x, sl.y, z, hipsIdx, 1 - sl.wSpine, spine1Idx, sl.wSpine);
      }
    }
  }

  const stride = radSegs + 1;
  for (let ir = 0; ir < waistSlices.length - 1; ir++) {
    for (let is = 0; is < radSegs; is++) {
      const a = rings[ir] + is;
      const b = a + 1;
      const c = rings[ir + 1] + is;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // Left & Right Thigh Compression Cuffs (y = 0.89 down to 0.70)
  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? 1 : -1;
    const thighIdx = side === 'L' ? thighLIdx : thighRIdx;
    const hip = side === 'L' ? REST_JOINTS.hipL : REST_JOINTS.hipR;
    const cuffSlices = [
      { t: 0.0, y: 0.9, r: 0.096 },
      { t: 0.35, y: 0.83, r: 0.093 },
      { t: 0.7, y: 0.76, r: 0.087 },
      { t: 1.0, y: 0.7, r: 0.081 },
    ];
    const cuffRings: number[] = [];
    for (let ir = 0; ir < cuffSlices.length; ir++) {
      const cs = cuffSlices[ir];
      const cx = hip.x + sign * 0.004 * cs.t;
      const wThigh = THREE.MathUtils.lerp(0.55, 1.0, cs.t);
      cuffRings.push(positions.length / 3);
      for (let is = 0; is <= 24; is++) {
        const th = (is / 24) * Math.PI * 2;
        const cosT = Math.cos(th);
        const sinT = Math.sin(th);
        addV(
          cx + cosT * cs.r,
          cs.y,
          sinT * cs.r * 1.06 - 0.004,
          thighIdx,
          wThigh,
          hipsIdx,
          1 - wThigh
        );
      }
    }
    for (let ir = 0; ir < cuffSlices.length - 1; ir++) {
      for (let is = 0; is < 24; is++) {
        const a = cuffRings[ir] + is;
        const b = a + 1;
        const c = cuffRings[ir + 1] + is;
        const d = c + 1;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
