import * as THREE from 'three';

export const BONE_NAMES = [
  'hips',
  'spine1',
  'spine2',
  'neck',
  'head',
  'clavicleL',
  'upperArmL',
  'forearmL',
  'handL',
  'thumb1L',
  'thumb2L',
  'index1L',
  'index2L',
  'middle1L',
  'middle2L',
  'ring1L',
  'ring2L',
  'pinky1L',
  'pinky2L',
  'clavicleR',
  'upperArmR',
  'forearmR',
  'handR',
  'thumb1R',
  'thumb2R',
  'index1R',
  'index2R',
  'middle1R',
  'middle2R',
  'ring1R',
  'ring2R',
  'pinky1R',
  'pinky2R',
  'thighL',
  'shinL',
  'footL',
  'toesL',
  'thighR',
  'shinR',
  'footR',
  'toesR',
] as const;

export type BoneName = (typeof BONE_NAMES)[number];

export const BONE_INDEX: Record<BoneName, number> = Object.fromEntries(
  BONE_NAMES.map((name, idx) => [name, idx])
) as Record<BoneName, number>;

/**
 * Canonical standing rest-pose joint coordinates (in meters, floor = 0, facing +Z, +X = athlete's LEFT).
 * Note: In right-handed coordinates facing +Z, +X is athlete's LEFT side and -X is athlete's RIGHT side.
 * Let's stick consistently to +X = left side of character, -X = right side of character.
 */
export const REST_JOINTS = {
  hips: new THREE.Vector3(0, 0.92, 0),
  spine1: new THREE.Vector3(0, 1.07, 0.005),
  spine2: new THREE.Vector3(0, 1.24, 0.0),
  neck: new THREE.Vector3(0, 1.44, -0.01),
  head: new THREE.Vector3(0, 1.54, 0.005),
  headTop: new THREE.Vector3(0, 1.75, 0.005),

  clavicleL: new THREE.Vector3(0.05, 1.38, 0.01),
  shoulderL: new THREE.Vector3(0.205, 1.38, -0.01),
  elbowL: new THREE.Vector3(0.255, 1.1, -0.02),
  wristL: new THREE.Vector3(0.285, 0.85, 0.0),

  clavicleR: new THREE.Vector3(-0.05, 1.38, 0.01),
  shoulderR: new THREE.Vector3(-0.205, 1.38, -0.01),
  elbowR: new THREE.Vector3(-0.255, 1.1, -0.02),
  wristR: new THREE.Vector3(-0.285, 0.85, 0.0),

  hipL: new THREE.Vector3(0.098, 0.89, 0.0),
  kneeL: new THREE.Vector3(0.108, 0.48, 0.01),
  ankleL: new THREE.Vector3(0.112, 0.078, -0.02),
  ballL: new THREE.Vector3(0.112, 0.022, 0.105),
  toeTipL: new THREE.Vector3(0.112, 0.015, 0.185),

  hipR: new THREE.Vector3(-0.098, 0.89, 0.0),
  kneeR: new THREE.Vector3(-0.108, 0.48, 0.01),
  ankleR: new THREE.Vector3(-0.112, 0.078, -0.02),
  ballR: new THREE.Vector3(-0.112, 0.022, 0.105),
  toeTipR: new THREE.Vector3(-0.112, 0.015, 0.185),
} as const;

export const SKELETON_LENGTHS = {
  spineLower: REST_JOINTS.spine1.distanceTo(REST_JOINTS.hips),
  spineMid: REST_JOINTS.spine2.distanceTo(REST_JOINTS.spine1),
  spineUpper: REST_JOINTS.neck.distanceTo(REST_JOINTS.spine2),
  neck: REST_JOINTS.head.distanceTo(REST_JOINTS.neck),
  clavicle: REST_JOINTS.shoulderL.distanceTo(REST_JOINTS.clavicleL),
  upperArm: REST_JOINTS.elbowL.distanceTo(REST_JOINTS.shoulderL),
  forearm: REST_JOINTS.wristL.distanceTo(REST_JOINTS.elbowL),
  thigh: REST_JOINTS.kneeL.distanceTo(REST_JOINTS.hipL),
  shin: REST_JOINTS.ankleL.distanceTo(REST_JOINTS.kneeL),
  footArch: REST_JOINTS.ballL.distanceTo(REST_JOINTS.ankleL),
  toesLen: REST_JOINTS.toeTipL.distanceTo(REST_JOINTS.ballL),
} as const;

export interface HumanSkeletonRig {
  rootBone: THREE.Bone;
  bones: Record<BoneName, THREE.Bone>;
  boneList: THREE.Bone[];
  skeleton: THREE.Skeleton;
  restWorldQuats: Record<BoneName, THREE.Quaternion>;
  restBoneDirs: Record<BoneName, THREE.Vector3>;
  restBoneAnts: Record<BoneName, THREE.Vector3>;
}

/**
 * Finger rest offsets relative to the wrist bone (in world space of rest pose).
 * In rest pose, wrist is at (0.285, 0.85, 0) for Left hand:
 * - Palm hangs downward (-Y), palm faces inward (-X for Left hand, +X for Right hand), thumb points forward (+Z).
 */
export interface FingerSpec {
  name: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
  knuckleOffset: [number, number, number]; // relative to wrist (for Left hand; mirror X for Right)
  proxDir: [number, number, number];
  proxLen: number;
  distLen: number;
  radius: number;
}

export const LEFT_FINGER_SPECS: FingerSpec[] = [
  {
    name: 'thumb',
    knuckleOffset: [-0.012, -0.028, 0.036],
    proxDir: [-0.12, -0.82, 0.56],
    proxLen: 0.034,
    distLen: 0.028,
    radius: 0.0095,
  },
  {
    name: 'index',
    knuckleOffset: [-0.004, -0.088, 0.028],
    proxDir: [-0.04, -0.99, 0.09],
    proxLen: 0.042,
    distLen: 0.036,
    radius: 0.0082,
  },
  {
    name: 'middle',
    knuckleOffset: [-0.005, -0.092, 0.006],
    proxDir: [-0.03, -0.998, 0.01],
    proxLen: 0.047,
    distLen: 0.039,
    radius: 0.0086,
  },
  {
    name: 'ring',
    knuckleOffset: [-0.004, -0.089, -0.016],
    proxDir: [-0.04, -0.995, -0.06],
    proxLen: 0.043,
    distLen: 0.035,
    radius: 0.008,
  },
  {
    name: 'pinky',
    knuckleOffset: [-0.002, -0.082, -0.036],
    proxDir: [-0.05, -0.985, -0.14],
    proxLen: 0.034,
    distLen: 0.028,
    radius: 0.007,
  },
];

export function createHumanSkeleton(): HumanSkeletonRig {
  const bones = {} as Record<BoneName, THREE.Bone>;
  for (const name of BONE_NAMES) {
    const b = new THREE.Bone();
    b.name = name;
    bones[name] = b;
  }

  const setRel = (
    child: BoneName,
    parent: BoneName | null,
    worldPos: THREE.Vector3,
    parentWorldPos?: THREE.Vector3
  ) => {
    if (parent && parentWorldPos) {
      bones[parent].add(bones[child]);
      bones[child].position.copy(worldPos).sub(parentWorldPos);
    } else {
      bones[child].position.copy(worldPos);
    }
  };

  // Spine & Head
  setRel('hips', null, REST_JOINTS.hips);
  setRel('spine1', 'hips', REST_JOINTS.spine1, REST_JOINTS.hips);
  setRel('spine2', 'spine1', REST_JOINTS.spine2, REST_JOINTS.spine1);
  setRel('neck', 'spine2', REST_JOINTS.neck, REST_JOINTS.spine2);
  setRel('head', 'neck', REST_JOINTS.head, REST_JOINTS.neck);

  // Left Arm & 5 Fingers
  setRel('clavicleL', 'spine2', REST_JOINTS.clavicleL, REST_JOINTS.spine2);
  setRel('upperArmL', 'clavicleL', REST_JOINTS.shoulderL, REST_JOINTS.clavicleL);
  setRel('forearmL', 'upperArmL', REST_JOINTS.elbowL, REST_JOINTS.shoulderL);
  setRel('handL', 'forearmL', REST_JOINTS.wristL, REST_JOINTS.elbowL);

  // Right Arm & 5 Fingers
  setRel('clavicleR', 'spine2', REST_JOINTS.clavicleR, REST_JOINTS.spine2);
  setRel('upperArmR', 'clavicleR', REST_JOINTS.shoulderR, REST_JOINTS.clavicleR);
  setRel('forearmR', 'upperArmR', REST_JOINTS.elbowR, REST_JOINTS.shoulderR);
  setRel('handR', 'forearmR', REST_JOINTS.wristR, REST_JOINTS.elbowR);

  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? 1 : -1;
    const handName = `hand${side}` as BoneName;
    for (const f of LEFT_FINGER_SPECS) {
      const b1Name = `${f.name}1${side}` as BoneName;
      const b2Name = `${f.name}2${side}` as BoneName;
      bones[handName].add(bones[b1Name]);
      bones[b1Name].position.set(
        f.knuckleOffset[0] * sign,
        f.knuckleOffset[1],
        f.knuckleOffset[2]
      );
      bones[b1Name].add(bones[b2Name]);
      const dir = new THREE.Vector3(
        f.proxDir[0] * sign,
        f.proxDir[1],
        f.proxDir[2]
      ).normalize();
      bones[b2Name].position.copy(dir).multiplyScalar(f.proxLen);
    }
  }

  // Left & Right Legs + Feet + Toes
  setRel('thighL', 'hips', REST_JOINTS.hipL, REST_JOINTS.hips);
  setRel('shinL', 'thighL', REST_JOINTS.kneeL, REST_JOINTS.hipL);
  setRel('footL', 'shinL', REST_JOINTS.ankleL, REST_JOINTS.kneeL);
  setRel('toesL', 'footL', REST_JOINTS.ballL, REST_JOINTS.ankleL);

  setRel('thighR', 'hips', REST_JOINTS.hipR, REST_JOINTS.hips);
  setRel('shinR', 'thighR', REST_JOINTS.kneeR, REST_JOINTS.hipR);
  setRel('footR', 'shinR', REST_JOINTS.ankleR, REST_JOINTS.kneeR);
  setRel('toesR', 'footR', REST_JOINTS.ballR, REST_JOINTS.ankleR);

  bones.hips.updateMatrixWorld(true);

  const boneList = BONE_NAMES.map((n) => bones[n]);
  const skeleton = new THREE.Skeleton(boneList);

  const restWorldQuats = {} as Record<BoneName, THREE.Quaternion>;
  const restBoneDirs = {} as Record<BoneName, THREE.Vector3>;
  const restBoneAnts = {} as Record<BoneName, THREE.Vector3>;

  for (const name of BONE_NAMES) {
    restWorldQuats[name] = new THREE.Quaternion();
    bones[name].getWorldQuaternion(restWorldQuats[name]);
    restBoneDirs[name] = new THREE.Vector3(0, 1, 0);
    restBoneAnts[name] = new THREE.Vector3(0, 0, 1);
  }

  // Canonical rest-pose direction vector (from bone origin to child) and anterior reference vector
  const setDir = (name: BoneName, from: THREE.Vector3, to: THREE.Vector3, ant: THREE.Vector3) => {
    restBoneDirs[name].subVectors(to, from).normalize();
    restBoneAnts[name].copy(ant).normalize();
  };

  setDir('hips', REST_JOINTS.hips, REST_JOINTS.spine1, new THREE.Vector3(0, 0, 1));
  setDir('spine1', REST_JOINTS.spine1, REST_JOINTS.spine2, new THREE.Vector3(0, 0, 1));
  setDir('spine2', REST_JOINTS.spine2, REST_JOINTS.neck, new THREE.Vector3(0, 0, 1));
  setDir('neck', REST_JOINTS.neck, REST_JOINTS.head, new THREE.Vector3(0, 0, 1));
  setDir('head', REST_JOINTS.head, REST_JOINTS.headTop, new THREE.Vector3(0, 0, 1));

  setDir('clavicleL', REST_JOINTS.clavicleL, REST_JOINTS.shoulderL, new THREE.Vector3(0, 0, 1));
  setDir('upperArmL', REST_JOINTS.shoulderL, REST_JOINTS.elbowL, new THREE.Vector3(0, 0, 1));
  setDir('forearmL', REST_JOINTS.elbowL, REST_JOINTS.wristL, new THREE.Vector3(0, 0, 1));
  // Left hand hangs along -Y with palm normal pointing -X (inward) and thumb forward +Z
  restBoneDirs.handL.set(0, -1, 0);
  restBoneAnts.handL.set(-1, 0, 0);

  setDir('clavicleR', REST_JOINTS.clavicleR, REST_JOINTS.shoulderR, new THREE.Vector3(0, 0, 1));
  setDir('upperArmR', REST_JOINTS.shoulderR, REST_JOINTS.elbowR, new THREE.Vector3(0, 0, 1));
  setDir('forearmR', REST_JOINTS.elbowR, REST_JOINTS.wristR, new THREE.Vector3(0, 0, 1));
  restBoneDirs.handR.set(0, -1, 0);
  restBoneAnts.handR.set(1, 0, 0);

  setDir('thighL', REST_JOINTS.hipL, REST_JOINTS.kneeL, new THREE.Vector3(0, 0, 1));
  setDir('shinL', REST_JOINTS.kneeL, REST_JOINTS.ankleL, new THREE.Vector3(0, 0, 1));
  setDir('footL', REST_JOINTS.ankleL, REST_JOINTS.ballL, new THREE.Vector3(0, 1, 0));
  setDir('toesL', REST_JOINTS.ballL, REST_JOINTS.toeTipL, new THREE.Vector3(0, 1, 0));

  setDir('thighR', REST_JOINTS.hipR, REST_JOINTS.kneeR, new THREE.Vector3(0, 0, 1));
  setDir('shinR', REST_JOINTS.kneeR, REST_JOINTS.ankleR, new THREE.Vector3(0, 0, 1));
  setDir('footR', REST_JOINTS.ankleR, REST_JOINTS.ballR, new THREE.Vector3(0, 1, 0));
  setDir('toesR', REST_JOINTS.ballR, REST_JOINTS.toeTipR, new THREE.Vector3(0, 1, 0));

  return {
    rootBone: bones.hips,
    bones,
    boneList,
    skeleton,
    restWorldQuats,
    restBoneDirs,
    restBoneAnts,
  };
}

// Pre-allocated scratch helpers (Zero GC in render loop)
const _curX = new THREE.Vector3();
const _curY = new THREE.Vector3();
const _curZ = new THREE.Vector3();
const _restX = new THREE.Vector3();
const _restY = new THREE.Vector3();
const _restZ = new THREE.Vector3();
const _matTarget = new THREE.Matrix4();
const _matRest = new THREE.Matrix4();
const _qTargetWorld = new THREE.Quaternion();
const _qParentWorld = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();

/**
 * Sets a bone's local quaternion so that in world space its `restBoneDirs[name]` vector aligns
 * with `targetDir` and its `restBoneAnts[name]` vector aligns as closely as possible with `targetAnt`.
 * Assumes parent bone's matrixWorld is already up to date.
 */
export function aimBoneWorld(
  rig: HumanSkeletonRig,
  name: BoneName,
  targetDir: THREE.Vector3,
  targetAnt: THREE.Vector3
): void {
  const bone = rig.bones[name];
  const restDir = rig.restBoneDirs[name];
  const restAnt = rig.restBoneAnts[name];

  // Build rest orthonormal basis
  _restY.copy(restDir).normalize();
  _restZ.copy(restAnt).addScaledVector(_restY, -restAnt.dot(_restY));
  if (_restZ.lengthSq() < 1e-6) _restZ.set(0, 0, 1);
  _restZ.normalize();
  _restX.crossVectors(_restY, _restZ).normalize();
  _restZ.crossVectors(_restX, _restY).normalize();
  _matRest.makeBasis(_restX, _restY, _restZ);

  // Build desired target orthonormal basis
  _curY.copy(targetDir).normalize();
  _curZ.copy(targetAnt).addScaledVector(_curY, -targetAnt.dot(_curY));
  if (_curZ.lengthSq() < 1e-6) {
    _curZ.set(0, 0, 1).addScaledVector(_curY, -_curY.z);
    if (_curZ.lengthSq() < 1e-6) _curZ.set(1, 0, 0);
  }
  _curZ.normalize();
  _curX.crossVectors(_curY, _curZ).normalize();
  _curZ.crossVectors(_curX, _curY).normalize();
  _matTarget.makeBasis(_curX, _curY, _curZ);

  // World delta rotation: M_target * M_rest^T
  _matRest.transpose();
  _matTarget.multiply(_matRest);
  _qTargetWorld.setFromRotationMatrix(_matTarget);

  if (bone.parent) {
    bone.parent.getWorldQuaternion(_qParentWorld);
    _qLocal.copy(_qParentWorld).invert().multiply(_qTargetWorld);
    bone.quaternion.copy(_qLocal);
  } else {
    bone.quaternion.copy(_qTargetWorld);
  }
  bone.updateMatrixWorld(true);
}
