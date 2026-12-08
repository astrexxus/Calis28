import * as THREE from 'three';
import { ExerciseId } from '../types/calisthenics';
import {
  aimBoneWorld,
  BoneName,
  REST_JOINTS,
  SKELETON_LENGTHS,
} from './humanSkeleton';
import { MannequinRig, MuscleTarget, solveTwoBoneIK } from './mannequinRig';

export interface ExercisePoseMeta {
  activeMuscles: MuscleTarget[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export const EXERCISE_POSE_META: Record<ExerciseId, ExercisePoseMeta> = {
  'push-ups': {
    activeMuscles: ['chest', 'arms', 'shoulders'],
    cameraPos: [-1.52, 0.72, 1.12],
    cameraTarget: [0.0, 0.28, 0.06],
  },
  'wide-push-ups': {
    activeMuscles: ['chest', 'shoulders'],
    cameraPos: [-1.28, 0.84, 1.44],
    cameraTarget: [0.0, 0.28, 0.12],
  },
  'diamond-push-ups': {
    activeMuscles: ['arms', 'chest'],
    cameraPos: [-1.24, 0.82, 1.46],
    cameraTarget: [0.0, 0.28, 0.14],
  },
  'pike-push-ups': {
    activeMuscles: ['shoulders', 'arms'],
    cameraPos: [-1.58, 0.86, 1.04],
    cameraTarget: [0.0, 0.42, 0.04],
  },
  'superman-back-extension': {
    activeMuscles: ['back', 'glutes'],
    cameraPos: [-1.62, 0.68, 1.04],
    cameraTarget: [0.0, 0.22, 0.06],
  },
  'reverse-snow-angels': {
    activeMuscles: ['back', 'shoulders'],
    cameraPos: [-0.62, 1.85, -1.12],
    cameraTarget: [0.0, 0.12, 0.08],
  },
  'bodyweight-squats': {
    activeMuscles: ['quads', 'glutes'],
    cameraPos: [-1.32, 1.04, 1.82],
    cameraTarget: [0.0, 0.78, 0.0],
  },
  'reverse-lunges': {
    activeMuscles: ['quads', 'glutes'],
    cameraPos: [-1.72, 1.02, 1.24],
    cameraTarget: [0.0, 0.78, 0.0],
  },
  'glute-bridges': {
    activeMuscles: ['glutes', 'quads'],
    cameraPos: [-1.58, 0.65, 1.04],
    cameraTarget: [0.0, 0.26, 0.0],
  },
  'calf-raises': {
    activeMuscles: ['calves'],
    cameraPos: [-1.22, 0.92, 1.82],
    cameraTarget: [0.0, 0.76, 0.0],
  },
  'dead-bug': {
    activeMuscles: ['abs'],
    cameraPos: [-1.58, 0.82, 1.06],
    cameraTarget: [0.0, 0.34, 0.02],
  },
  'plank-shoulder-taps': {
    activeMuscles: ['abs', 'shoulders'],
    cameraPos: [-1.24, 0.92, 1.48],
    cameraTarget: [0.0, 0.36, 0.12],
  },
  'forearm-plank': {
    activeMuscles: ['abs', 'shoulders'],
    cameraPos: [-1.58, 0.66, 1.1],
    cameraTarget: [0.0, 0.26, 0.08],
  },
  'high-knee-march': {
    activeMuscles: ['abs', 'quads'],
    cameraPos: [-1.18, 1.02, 1.88],
    cameraTarget: [0.0, 0.86, 0.0],
  },
  'mountain-climbers': {
    activeMuscles: ['abs', 'quads'],
    cameraPos: [-1.62, 0.72, 1.04],
    cameraTarget: [0.0, 0.3, 0.06],
  },
  'burpees-step-back': {
    activeMuscles: ['quads', 'chest', 'abs'],
    cameraPos: [-1.64, 0.94, 1.38],
    cameraTarget: [0.0, 0.68, 0.0],
  },
};

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

// Pre-allocated scratch vectors (Zero GC)
const _pelvisPos = new THREE.Vector3();
const _sp1Pos = new THREE.Vector3();
const _sp2Pos = new THREE.Vector3();
const _neckPos = new THREE.Vector3();
const _headPos = new THREE.Vector3();
const _clavL = new THREE.Vector3();
const _clavR = new THREE.Vector3();
const _shL = new THREE.Vector3();
const _shR = new THREE.Vector3();
const _shTargetL = new THREE.Vector3();
const _shTargetR = new THREE.Vector3();
const _elbowL = new THREE.Vector3();
const _elbowR = new THREE.Vector3();
const _wristL = new THREE.Vector3();
const _wristR = new THREE.Vector3();
const _hipL = new THREE.Vector3();
const _hipR = new THREE.Vector3();
const _kneeL = new THREE.Vector3();
const _kneeR = new THREE.Vector3();
const _ankleL = new THREE.Vector3();
const _ankleR = new THREE.Vector3();
const _ballL = new THREE.Vector3();
const _ballR = new THREE.Vector3();

const _poleElbowL = new THREE.Vector3();
const _poleElbowR = new THREE.Vector3();
const _poleKneeL = new THREE.Vector3();
const _poleKneeR = new THREE.Vector3();

const _dirTmp = new THREE.Vector3();
const _antTmp = new THREE.Vector3();
const _torsoRight = new THREE.Vector3();
const _torsoUp = new THREE.Vector3();
const _torsoFwd = new THREE.Vector3();
const _handFwdL = new THREE.Vector3();
const _handPalmL = new THREE.Vector3();
const _handFwdR = new THREE.Vector3();
const _handPalmR = new THREE.Vector3();
const _footDirL = new THREE.Vector3();
const _footUpL = new THREE.Vector3();
const _footDirR = new THREE.Vector3();
const _footUpR = new THREE.Vector3();
const _toesDirL = new THREE.Vector3();
const _toesDirR = new THREE.Vector3();
const _armAntL = new THREE.Vector3();
const _armAntR = new THREE.Vector3();
const _legAntL = new THREE.Vector3();
const _legAntR = new THREE.Vector3();

/**
 * Sets realistic finger curl & spread for Left or Right hand.
 * curl: 0 = flat open hand (push-ups/mat), 0.35 = relaxed natural curve, 0.85 = soft fist
 * spread: 0 = fingers together, 1 = splayed flat on floor mat
 */
function setFingerPose(
  rig: MannequinRig,
  side: 'L' | 'R',
  curl: number,
  spread: number
) {
  const sign = side === 'L' ? 1 : -1;
  const { bones } = rig.skelRig;

  // On Left hand (+X side): palm faces -X, so flexing toward palm is negative Z rotation (-sign * angle)
  // When splayed flat on the floor mat (spread > 0.4, curl ~ 0), slightly flatten fingers out of rest inward tilt
  const flatExtend = spread * Math.max(0, 1 - curl * 2.5);
  const fingerCurl = -sign * (curl - 0.075 * flatExtend);
  const fingers: Array<{ name: 'index' | 'middle' | 'ring' | 'pinky'; splay: number; curlScale: number }> = [
    { name: 'index', splay: -0.14, curlScale: 0.9 },
    { name: 'middle', splay: -0.03, curlScale: 1.0 },
    { name: 'ring', splay: 0.08, curlScale: 1.06 },
    { name: 'pinky', splay: 0.2, curlScale: 1.12 },
  ];

  for (const f of fingers) {
    const b1 = bones[`${f.name}1${side}` as BoneName];
    const b2 = bones[`${f.name}2${side}` as BoneName];
    b1.rotation.set(f.splay * spread, 0, fingerCurl * f.curlScale * 0.65);
    b2.rotation.set(0, 0, fingerCurl * f.curlScale * 0.9);
  }

  // Thumb: abducts forward/inward along mat plane when splayed, opposes palm when curled
  const t1 = bones[`thumb1${side}` as BoneName];
  const t2 = bones[`thumb2${side}` as BoneName];
  t1.rotation.set(
    0.26 * spread - 0.15 * curl,
    0.15 * sign * curl,
    -sign * (0.28 * curl - 0.22 * flatExtend)
  );
  t2.rotation.set(0, 0, -sign * (0.45 * curl - 0.06 * flatExtend));
}

function solveSpineAndNeck(
  rig: MannequinRig,
  pelvisPos: THREE.Vector3,
  neckTarget: THREE.Vector3,
  torsoFwdHint: THREE.Vector3,
  headLookDir: THREE.Vector3,
  headUpDir: THREE.Vector3,
  clavicleForwardLift = 0.0
) {
  const skel = rig.skelRig;
  _torsoUp.subVectors(neckTarget, pelvisPos).normalize();
  _torsoRight.crossVectors(_torsoUp, torsoFwdHint).normalize();
  _torsoFwd.crossVectors(_torsoRight, _torsoUp).normalize();

  // Segment spine evenly using exact rest spine lengths
  const totalRestSpine =
    SKELETON_LENGTHS.spineLower +
    SKELETON_LENGTHS.spineMid +
    SKELETON_LENGTHS.spineUpper;

  _sp1Pos.copy(pelvisPos).addScaledVector(_torsoUp, SKELETON_LENGTHS.spineLower);
  _sp2Pos
    .copy(_sp1Pos)
    .addScaledVector(_torsoUp, SKELETON_LENGTHS.spineMid);
  _neckPos
    .copy(_sp2Pos)
    .addScaledVector(_torsoUp, SKELETON_LENGTHS.spineUpper);

  // Subtle thoracic curvature
  _sp1Pos.addScaledVector(_torsoFwd, totalRestSpine * 0.01);
  _sp2Pos.addScaledVector(_torsoFwd, -totalRestSpine * 0.005);

  skel.bones.hips.position.copy(pelvisPos);
  skel.bones.hips.updateMatrixWorld(true);

  _dirTmp.subVectors(_sp1Pos, pelvisPos);
  aimBoneWorld(skel, 'hips', _dirTmp, _torsoFwd);

  _dirTmp.subVectors(_sp2Pos, _sp1Pos);
  aimBoneWorld(skel, 'spine1', _dirTmp, _torsoFwd);

  _dirTmp.subVectors(_neckPos, _sp2Pos);
  aimBoneWorld(skel, 'spine2', _dirTmp, _torsoFwd);

  // Neck & Head
  _headPos.copy(_neckPos).addScaledVector(headUpDir, SKELETON_LENGTHS.neck);
  _dirTmp.subVectors(_headPos, _neckPos);
  aimBoneWorld(skel, 'neck', _dirTmp, headLookDir);
  aimBoneWorld(skel, 'head', headUpDir, headLookDir);

  // Clavicles: naturally protract/elevate slightly depending on exercise
  skel.bones.clavicleL.getWorldPosition(_clavL);
  skel.bones.clavicleR.getWorldPosition(_clavR);

  // Compute natural shoulder positions slightly adjusted by clavicleForwardLift
  _shTargetL
    .copy(_clavL)
    .addScaledVector(_torsoRight, 0.155)
    .addScaledVector(_torsoFwd, -0.02 + clavicleForwardLift * 0.04)
    .addScaledVector(_torsoUp, Math.abs(clavicleForwardLift) * 0.025);
  _shTargetR
    .copy(_clavR)
    .addScaledVector(_torsoRight, -0.155)
    .addScaledVector(_torsoFwd, -0.02 + clavicleForwardLift * 0.04)
    .addScaledVector(_torsoUp, Math.abs(clavicleForwardLift) * 0.025);

  _dirTmp.subVectors(_shTargetL, _clavL);
  aimBoneWorld(skel, 'clavicleL', _dirTmp, _torsoFwd);
  _dirTmp.subVectors(_shTargetR, _clavR);
  aimBoneWorld(skel, 'clavicleR', _dirTmp, _torsoFwd);

  skel.bones.upperArmL.getWorldPosition(_shL);
  skel.bones.upperArmR.getWorldPosition(_shR);
  skel.bones.thighL.getWorldPosition(_hipL);
  skel.bones.thighR.getWorldPosition(_hipR);
}

function finalizeLimbsAndExtremities(
  rig: MannequinRig,
  curlL: number,
  spreadL: number,
  curlR: number,
  spreadR: number
) {
  const skel = rig.skelRig;

  // Arms IK -> Bones
  solveTwoBoneIK(
    _shL,
    _wristL,
    SKELETON_LENGTHS.upperArm,
    SKELETON_LENGTHS.forearm,
    _poleElbowL,
    _elbowL
  );
  solveTwoBoneIK(
    _shR,
    _wristR,
    SKELETON_LENGTHS.upperArm,
    SKELETON_LENGTHS.forearm,
    _poleElbowR,
    _elbowR
  );

  _dirTmp.subVectors(_elbowL, _shL);
  aimBoneWorld(skel, 'upperArmL', _dirTmp, _armAntL);
  _dirTmp.subVectors(_wristL, _elbowL);
  aimBoneWorld(skel, 'forearmL', _dirTmp, _armAntL);
  aimBoneWorld(skel, 'handL', _handFwdL, _handPalmL);
  setFingerPose(rig, 'L', curlL, spreadL);

  _dirTmp.subVectors(_elbowR, _shR);
  aimBoneWorld(skel, 'upperArmR', _dirTmp, _armAntR);
  _dirTmp.subVectors(_wristR, _elbowR);
  aimBoneWorld(skel, 'forearmR', _dirTmp, _armAntR);
  aimBoneWorld(skel, 'handR', _handFwdR, _handPalmR);
  setFingerPose(rig, 'R', curlR, spreadR);

  // Legs IK -> Bones
  solveTwoBoneIK(
    _hipL,
    _ankleL,
    SKELETON_LENGTHS.thigh,
    SKELETON_LENGTHS.shin,
    _poleKneeL,
    _kneeL
  );
  solveTwoBoneIK(
    _hipR,
    _ankleR,
    SKELETON_LENGTHS.thigh,
    SKELETON_LENGTHS.shin,
    _poleKneeR,
    _kneeR
  );

  _dirTmp.subVectors(_kneeL, _hipL);
  aimBoneWorld(skel, 'thighL', _dirTmp, _legAntL);
  _dirTmp.subVectors(_ankleL, _kneeL);
  aimBoneWorld(skel, 'shinL', _dirTmp, _legAntL);
  aimBoneWorld(skel, 'footL', _footDirL, _footUpL);
  aimBoneWorld(skel, 'toesL', _toesDirL, new THREE.Vector3(0, 1, 0));

  _dirTmp.subVectors(_kneeR, _hipR);
  aimBoneWorld(skel, 'thighR', _dirTmp, _legAntR);
  _dirTmp.subVectors(_ankleR, _kneeR);
  aimBoneWorld(skel, 'shinR', _dirTmp, _legAntR);
  aimBoneWorld(skel, 'footR', _footDirR, _footUpR);
  aimBoneWorld(skel, 'toesR', _toesDirR, new THREE.Vector3(0, 1, 0));

  skel.bones.hips.updateMatrixWorld(true);
}

function updateContactShadows(
  rig: MannequinRig,
  showHands: boolean,
  showFeet: boolean,
  bodyX = 0,
  bodyZ = 0,
  bodyScale = 1
) {
  rig.shadowHandL.visible = showHands && _wristL.y < 0.22;
  rig.shadowHandR.visible = showHands && _wristR.y < 0.22;
  rig.shadowHandL.position.set(_wristL.x, 0.002, _wristL.z + 0.06);
  rig.shadowHandR.position.set(_wristR.x, 0.002, _wristR.z + 0.06);

  rig.shadowFootL.visible = showFeet && _ballL.y < 0.2;
  rig.shadowFootR.visible = showFeet && _ballR.y < 0.2;
  rig.shadowFootL.position.set(_ballL.x, 0.002, _ballL.z + 0.03);
  rig.shadowFootR.position.set(_ballR.x, 0.002, _ballR.z + 0.03);

  rig.shadowBody.position.set(bodyX, 0.0015, bodyZ);
  rig.shadowBody.scale.setScalar(bodyScale);
}

/**
 * Shared helper for prone Push-ups & Planks:
 * - Balls of both feet & all 5 toes rest firmly on the mat (y=0.022)
 * - Both wrist heels sit at y=0.020 while palms & splayed 5 fingers press flat on the mat!
 */
function applyPushupPlankPose(
  rig: MannequinRig,
  depth: number,
  handSpreadX: number,
  elbowFlareX: number,
  handZ: number,
  handYawIn = 0
) {
  const ballZ = -0.78;
  _ballL.set(0.11, 0.022, ballZ);
  _ballR.set(-0.11, 0.022, ballZ);
  // Ankle sits behind and slightly above the ball of the foot so toes flex cleanly on the floor
  _ankleL.set(0.11, 0.135, ballZ - 0.072);
  _ankleR.set(-0.11, 0.135, ballZ - 0.072);

  _footDirL.subVectors(_ballL, _ankleL).normalize();
  _footDirR.subVectors(_ballR, _ankleR).normalize();
  _footUpL.set(0, 0.55, 0.83).normalize();
  _footUpR.set(0, 0.55, 0.83).normalize();
  _toesDirL.set(0, 0, 1);
  _toesDirR.set(0, 0, 1);

  const neckY = THREE.MathUtils.lerp(0.51, 0.21, depth);
  const pelvisY = THREE.MathUtils.lerp(0.32, 0.16, depth);
  _pelvisPos.set(0, pelvisY, -0.02);
  _antTmp.set(0, neckY, 0.49); // neck target

  solveSpineAndNeck(
    rig,
    _pelvisPos,
    _antTmp,
    new THREE.Vector3(0, -1, 0.25).normalize(),
    new THREE.Vector3(0, -0.75, 0.66).normalize(),
    new THREE.Vector3(0, 0.66, 0.75).normalize(),
    0.45
  );

  // Wrist heel rests ~2.3cm above floor so palm & splayed fingers rest flush on mat!
  _wristL.set(handSpreadX, 0.023, handZ);
  _wristR.set(-handSpreadX, 0.023, handZ);

  _poleElbowL.set(elbowFlareX, 0.45, -0.75);
  _poleElbowR.set(-elbowFlareX, 0.45, -0.75);
  _poleKneeL.set(0.11, -1, 0.15);
  _poleKneeR.set(-0.11, -1, 0.15);

  _armAntL.set(0, -0.25, -1).normalize();
  _armAntR.set(0, -0.25, -1).normalize();
  _legAntL.set(0, -1, 0.15).normalize();
  _legAntR.set(0, -1, 0.15).normalize();

  // Fingers forward (+Z) or rotated inward (diamond) / outward (wide), palms straight DOWN (-Y)
  _handFwdL.set(-Math.sin(handYawIn), 0, Math.cos(handYawIn)).normalize();
  _handFwdR.set(Math.sin(handYawIn), 0, Math.cos(handYawIn)).normalize();
  _handPalmL.set(0, -1, 0);
  _handPalmR.set(0, -1, 0);

  finalizeLimbsAndExtremities(rig, 0.02, 0.9, 0.02, 0.9);
  updateContactShadows(rig, true, true, 0, 0.02, 1.15);
}

export function applyExercisePose(
  rig: MannequinRig,
  exerciseId: ExerciseId,
  cycleProgress: number
): void {
  const pingPong =
    cycleProgress < 0.5
      ? easeInOutSine(cycleProgress * 2)
      : easeInOutSine((1 - cycleProgress) * 2);
  const signed = Math.sin(cycleProgress * Math.PI * 2);

  switch (exerciseId) {
    case 'push-ups': {
      applyPushupPlankPose(rig, pingPong, 0.23, 0.55, 0.49, -0.08);
      break;
    }

    case 'wide-push-ups': {
      applyPushupPlankPose(rig, pingPong, 0.37, 0.85, 0.48, -0.22);
      break;
    }

    case 'diamond-push-ups': {
      // Thumbs and index fingers angled inward to form real diamond under sternum
      applyPushupPlankPose(rig, pingPong, 0.085, 0.45, 0.5, 0.48);
      break;
    }

    case 'pike-push-ups': {
      const ballZ = -0.52;
      _ballL.set(0.14, 0.022, ballZ);
      _ballR.set(-0.14, 0.022, ballZ);
      _ankleL.set(0.14, 0.12, ballZ - 0.08);
      _ankleR.set(-0.14, 0.12, ballZ - 0.08);
      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 0.72, 0.68).normalize();
      _footUpR.set(0, 0.72, 0.68).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      const hipY = THREE.MathUtils.lerp(0.68, 0.62, pingPong);
      const neckY = THREE.MathUtils.lerp(0.45, 0.21, pingPong);
      const neckZ = THREE.MathUtils.lerp(0.35, 0.42, pingPong);
      _pelvisPos.set(0, hipY, -0.04);
      _antTmp.set(0, neckY, neckZ);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -0.78, -0.62).normalize(),
        new THREE.Vector3(0, -0.5, -0.86).normalize(),
        new THREE.Vector3(0, -0.65, 0.75).normalize(),
        0.5
      );

      _wristL.set(0.22, 0.023, 0.4);
      _wristR.set(-0.22, 0.023, 0.4);
      _poleElbowL.set(0.45, 0.55, -0.65);
      _poleElbowR.set(-0.45, 0.55, -0.65);
      _poleKneeL.set(0.14, 0.2, 0.95);
      _poleKneeR.set(-0.14, 0.2, 0.95);

      _armAntL.set(0, 0.25, -1).normalize();
      _armAntR.set(0, 0.25, -1).normalize();
      _legAntL.set(0, -0.35, 0.92).normalize();
      _legAntR.set(0, -0.35, 0.92).normalize();

      _handFwdL.set(0.08, 0, 0.99).normalize();
      _handFwdR.set(-0.08, 0, 0.99).normalize();
      _handPalmL.set(0, -1, 0);
      _handPalmR.set(0, -1, 0);

      finalizeLimbsAndExtremities(rig, 0.02, 0.9, 0.02, 0.9);
      updateContactShadows(rig, true, true, 0, 0.0, 0.95);
      break;
    }

    case 'superman-back-extension': {
      const lift = pingPong;
      _pelvisPos.set(0, 0.11, -0.06);
      const neckY = THREE.MathUtils.lerp(0.12, 0.28, lift);
      _antTmp.set(0, neckY, 0.44);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -1, 0.25).normalize(),
        new THREE.Vector3(0, -0.45, 0.89).normalize(),
        new THREE.Vector3(0, 0.89, 0.45).normalize(),
        0.15
      );

      _wristL.set(
        THREE.MathUtils.lerp(0.22, 0.34, lift),
        THREE.MathUtils.lerp(0.12, 0.35, lift),
        THREE.MathUtils.lerp(0.84, 0.54, lift)
      );
      _wristR.set(
        THREE.MathUtils.lerp(-0.22, -0.34, lift),
        THREE.MathUtils.lerp(0.12, 0.35, lift),
        THREE.MathUtils.lerp(0.84, 0.54, lift)
      );
      _poleElbowL.set(0.85, 0.45, -0.2);
      _poleElbowR.set(-0.85, 0.45, -0.2);

      const legLift = THREE.MathUtils.lerp(0.06, 0.21, lift);
      _ankleL.set(0.12, legLift, -0.86);
      _ankleR.set(-0.12, legLift, -0.86);
      _ballL.set(0.12, legLift - 0.04, -0.96);
      _ballR.set(-0.12, legLift - 0.04, -0.96);
      _poleKneeL.set(0.12, -1, 0);
      _poleKneeR.set(-0.12, -1, 0);

      _armAntL.set(0, -1, 0);
      _armAntR.set(0, -1, 0);
      _legAntL.set(0, -1, 0);
      _legAntR.set(0, -1, 0);

      _handFwdL.set(0, 0.2, 0.98).normalize();
      _handFwdR.set(0, 0.2, 0.98).normalize();
      _handPalmL.set(0, -1, 0.2).normalize();
      _handPalmR.set(0, -1, 0.2).normalize();

      _footDirL.set(0, -0.35, -0.94).normalize();
      _footDirR.set(0, -0.35, -0.94).normalize();
      _footUpL.set(0, -0.94, 0.35).normalize();
      _footUpR.set(0, -0.94, 0.35).normalize();
      _toesDirL.copy(_footDirL);
      _toesDirR.copy(_footDirR);

      finalizeLimbsAndExtremities(rig, 0.15, 0.25, 0.15, 0.25);
      updateContactShadows(rig, false, false, 0, -0.05, 1.3);
      break;
    }

    case 'reverse-snow-angels': {
      const sweep = pingPong;
      _pelvisPos.set(0, 0.11, -0.1);
      _antTmp.set(0, 0.19, 0.4);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -1, 0.15).normalize(),
        new THREE.Vector3(0, -0.92, 0.38).normalize(),
        new THREE.Vector3(0, 0.38, 0.92).normalize(),
        0.1
      );

      const angle = THREE.MathUtils.lerp(-0.95, 1.05, sweep);
      const armReach = 0.51;
      _wristL.set(0.21 + Math.cos(angle) * armReach, 0.26, 0.38 + Math.sin(angle) * armReach);
      _wristR.set(-0.21 - Math.cos(angle) * armReach, 0.26, 0.38 + Math.sin(angle) * armReach);
      _poleElbowL.set(0.5, 1, 0);
      _poleElbowR.set(-0.5, 1, 0);

      _ankleL.set(0.12, 0.06, -0.88);
      _ankleR.set(-0.12, 0.06, -0.88);
      _ballL.set(0.12, 0.025, -0.98);
      _ballR.set(-0.12, 0.025, -0.98);
      _poleKneeL.set(0.12, -1, 0);
      _poleKneeR.set(-0.12, -1, 0);

      _armAntL.set(0, -1, 0);
      _armAntR.set(0, -1, 0);
      _legAntL.set(0, -1, 0);
      _legAntR.set(0, -1, 0);

      _handFwdL.subVectors(_wristL, _shL).normalize();
      _handFwdR.subVectors(_wristR, _shR).normalize();
      _handPalmL.set(0, -1, 0);
      _handPalmR.set(0, -1, 0);

      _footDirL.set(0, -0.35, -0.94).normalize();
      _footDirR.set(0, -0.35, -0.94).normalize();
      _footUpL.set(0, -0.94, 0.35).normalize();
      _footUpR.set(0, -0.94, 0.35).normalize();
      _toesDirL.copy(_footDirL);
      _toesDirR.copy(_footDirR);

      finalizeLimbsAndExtremities(rig, 0.1, 0.2, 0.1, 0.2);
      updateContactShadows(rig, false, false, 0, 0.0, 1.25);
      break;
    }

    case 'bodyweight-squats': {
      const d = pingPong;
      // Feet flat on floor mat (y=0.078 ankle, ball at y=0.022)
      _ankleL.set(0.18, 0.078, -0.02);
      _ankleR.set(-0.18, 0.078, -0.02);
      _ballL.set(0.2, 0.022, 0.105);
      _ballR.set(-0.2, 0.022, 0.105);
      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 1, 0);
      _footUpR.set(0, 1, 0);
      _toesDirL.set(0.16, 0, 0.98).normalize();
      _toesDirR.set(-0.16, 0, 0.98).normalize();

      const hipY = THREE.MathUtils.lerp(0.92, 0.52, d);
      const hipZ = THREE.MathUtils.lerp(0.0, -0.18, d);
      const neckY = hipY + THREE.MathUtils.lerp(0.52, 0.44, d);
      const neckZ = THREE.MathUtils.lerp(0.0, 0.12, d);

      _pelvisPos.set(0, hipY, hipZ);
      _antTmp.set(0, neckY, neckZ);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -0.28 * d, 1).normalize(),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0),
        d * 0.25
      );

      // Arms reach smoothly forward for balance with natural relaxed wrists & curled fingers
      _wristL.set(
        THREE.MathUtils.lerp(0.25, 0.16, d),
        THREE.MathUtils.lerp(0.84, 0.94, d),
        THREE.MathUtils.lerp(0.12, 0.48, d)
      );
      _wristR.set(
        THREE.MathUtils.lerp(-0.25, -0.16, d),
        THREE.MathUtils.lerp(0.84, 0.94, d),
        THREE.MathUtils.lerp(0.12, 0.48, d)
      );
      _poleElbowL.set(0.45, -0.5, -0.45);
      _poleElbowR.set(-0.45, -0.5, -0.45);
      _poleKneeL.set(0.32, 0.18, 0.95);
      _poleKneeR.set(-0.32, 0.18, 0.95);

      _armAntL.set(0, 0.1, 1);
      _armAntR.set(0, 0.1, 1);
      _legAntL.set(0.16, 0, 1).normalize();
      _legAntR.set(-0.16, 0, 1).normalize();

      _handFwdL.set(-0.15, THREE.MathUtils.lerp(-0.92, -0.1, d), THREE.MathUtils.lerp(0.38, 0.98, d)).normalize();
      _handFwdR.set(0.15, THREE.MathUtils.lerp(-0.92, -0.1, d), THREE.MathUtils.lerp(0.38, 0.98, d)).normalize();
      _handPalmL.set(-1, -0.2 * d, 0).normalize();
      _handPalmR.set(1, -0.2 * d, 0).normalize();

      finalizeLimbsAndExtremities(rig, 0.42, 0.1, 0.42, 0.1);
      updateContactShadows(rig, false, true, 0, -0.02, 0.8);
      break;
    }

    case 'reverse-lunges': {
      const rightBack = signed >= 0;
      const d = Math.abs(signed);

      const frontAnkleZ = THREE.MathUtils.lerp(-0.02, 0.24, d);
      const backBallZ = THREE.MathUtils.lerp(0.1, -0.52, d);

      if (rightBack) {
        _ankleL.set(0.12, 0.078, frontAnkleZ);
        _ballL.set(0.12, 0.022, frontAnkleZ + 0.125);
        _footDirL.subVectors(_ballL, _ankleL).normalize();
        _footUpL.set(0, 1, 0);
        _toesDirL.set(0, 0, 1);

        _ballR.set(-0.12, 0.022, backBallZ);
        _ankleR.set(-0.12, THREE.MathUtils.lerp(0.078, 0.14, d), backBallZ - 0.125 + 0.045 * d);
        _footDirR.subVectors(_ballR, _ankleR).normalize();
        _footUpR.set(0, 1, 0.6 * d).normalize();
        _toesDirR.set(0, 0, 1);
      } else {
        _ankleR.set(-0.12, 0.078, frontAnkleZ);
        _ballR.set(-0.12, 0.022, frontAnkleZ + 0.125);
        _footDirR.subVectors(_ballR, _ankleR).normalize();
        _footUpR.set(0, 1, 0);
        _toesDirR.set(0, 0, 1);

        _ballL.set(0.12, 0.022, backBallZ);
        _ankleL.set(0.12, THREE.MathUtils.lerp(0.078, 0.14, d), backBallZ - 0.125 + 0.045 * d);
        _footDirL.subVectors(_ballL, _ankleL).normalize();
        _footUpL.set(0, 1, 0.6 * d).normalize();
        _toesDirL.set(0, 0, 1);
      }

      const hipY = THREE.MathUtils.lerp(0.92, 0.55, d);
      const hipZ = THREE.MathUtils.lerp(0.0, -0.1, d);
      _pelvisPos.set(0, hipY, hipZ);
      _antTmp.set(0, hipY + 0.52, hipZ + 0.03);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );

      _wristL.set(0.16, hipY + 0.34, hipZ + 0.28);
      _wristR.set(-0.16, hipY + 0.34, hipZ + 0.28);
      _poleElbowL.set(0.35, -0.7, -0.35);
      _poleElbowR.set(-0.35, -0.7, -0.35);
      _poleKneeL.set(0.12, 0.1, 1);
      _poleKneeR.set(-0.12, 0.1, 1);

      _armAntL.set(0, 0, 1);
      _armAntR.set(0, 0, 1);
      _legAntL.set(0, 0, 1);
      _legAntR.set(0, 0, 1);

      _handFwdL.set(-0.25, 0.45, 0.85).normalize();
      _handFwdR.set(0.25, 0.45, 0.85).normalize();
      _handPalmL.set(-1, 0, 0);
      _handPalmR.set(1, 0, 0);

      finalizeLimbsAndExtremities(rig, 0.55, 0.05, 0.55, 0.05);
      updateContactShadows(rig, false, true, 0, hipZ, 0.85);
      break;
    }

    case 'glute-bridges': {
      const lift = pingPong;
      _ankleL.set(0.13, 0.078, 0.42);
      _ankleR.set(-0.13, 0.078, 0.42);
      _ballL.set(0.13, 0.022, 0.545);
      _ballR.set(-0.13, 0.022, 0.545);
      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 1, 0);
      _footUpR.set(0, 1, 0);
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      const hipY = THREE.MathUtils.lerp(0.11, 0.39, lift);
      _pelvisPos.set(0, hipY, 0.02);
      _antTmp.set(0, 0.12, -0.45);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, 1, 0.2).normalize(),
        new THREE.Vector3(0, 0.96, 0.28).normalize(),
        new THREE.Vector3(0, 0.28, -0.96).normalize()
      );

      // Palms & fingers pressed flat on mat along sides
      _wristL.set(0.26, 0.023, 0.05);
      _wristR.set(-0.26, 0.023, 0.05);
      _poleElbowL.set(0.32, -1, 0);
      _poleElbowR.set(-0.32, -1, 0);
      _poleKneeL.set(0.14, 1, 0.15);
      _poleKneeR.set(-0.14, 1, 0.15);

      _armAntL.set(0, 1, 0);
      _armAntR.set(0, 1, 0);
      _legAntL.set(0, 0.6, 0.8).normalize();
      _legAntR.set(0, 0.6, 0.8).normalize();

      _handFwdL.set(0.05, 0, 1).normalize();
      _handFwdR.set(-0.05, 0, 1).normalize();
      _handPalmL.set(0, -1, 0);
      _handPalmR.set(0, -1, 0);

      finalizeLimbsAndExtremities(rig, 0.02, 0.55, 0.02, 0.55);
      updateContactShadows(rig, true, true, 0, -0.1, 1.15);
      break;
    }

    case 'calf-raises': {
      const lift = pingPong;
      // Balls of feet & all 5 toes stay anchored firmly at y=0.022 while heels & ankles lift!
      _ballL.set(0.13, 0.022, 0.105);
      _ballR.set(-0.13, 0.022, 0.105);
      const ankleY = THREE.MathUtils.lerp(0.078, 0.136, lift);
      const archDz = Math.sqrt(
        Math.max(0.0004, SKELETON_LENGTHS.footArch * SKELETON_LENGTHS.footArch - (ankleY - 0.022) * (ankleY - 0.022))
      );
      const ankleZ = 0.105 - archDz;
      _ankleL.set(0.13, ankleY, ankleZ);
      _ankleR.set(-0.13, ankleY, ankleZ);

      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 1, 0.35 * lift).normalize();
      _footUpR.set(0, 1, 0.35 * lift).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      const hipY = 0.92 + (ankleY - 0.078);
      _pelvisPos.set(0, hipY, 0.01);
      _antTmp.set(0, hipY + 0.52, 0.01);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );

      _wristL.set(0.28, hipY - 0.07, 0.02);
      _wristR.set(-0.28, hipY - 0.07, 0.02);
      _poleElbowL.set(0.35, 0, -0.8);
      _poleElbowR.set(-0.35, 0, -0.8);
      _poleKneeL.set(0.13, 0, 1);
      _poleKneeR.set(-0.13, 0, 1);

      _armAntL.set(0, 0, 1);
      _armAntR.set(0, 0, 1);
      _legAntL.set(0, 0, 1);
      _legAntR.set(0, 0, 1);

      _handFwdL.set(-0.06, -0.99, 0.1).normalize();
      _handFwdR.set(0.06, -0.99, 0.1).normalize();
      _handPalmL.set(-1, 0, 0);
      _handPalmR.set(1, 0, 0);

      finalizeLimbsAndExtremities(rig, 0.38, 0.08, 0.38, 0.08);
      updateContactShadows(rig, false, true, 0, 0, 0.72);
      break;
    }

    case 'dead-bug': {
      const extL = Math.max(0, signed);
      const extR = Math.max(0, -signed);

      _pelvisPos.set(0, 0.11, 0.16);
      _antTmp.set(0, 0.13, -0.35);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, 1, 0.05).normalize(),
        new THREE.Vector3(0, 0.96, 0.28).normalize(),
        new THREE.Vector3(0, 0.28, -0.96).normalize()
      );

      _wristL.set(0.2, THREE.MathUtils.lerp(0.62, 0.18, extR), THREE.MathUtils.lerp(-0.28, -0.78, extR));
      _wristR.set(-0.2, THREE.MathUtils.lerp(0.62, 0.18, extL), THREE.MathUtils.lerp(-0.28, -0.78, extL));
      _poleElbowL.set(0.25, 0.5, -0.5);
      _poleElbowR.set(-0.25, 0.5, -0.5);

      _ankleL.set(0.12, THREE.MathUtils.lerp(0.54, 0.18, extL), THREE.MathUtils.lerp(0.54, 0.94, extL));
      _ankleR.set(-0.12, THREE.MathUtils.lerp(0.54, 0.18, extR), THREE.MathUtils.lerp(0.54, 0.94, extR));
      _ballL.copy(_ankleL).add(new THREE.Vector3(0, 0.1, 0.06));
      _ballR.copy(_ankleR).add(new THREE.Vector3(0, 0.1, 0.06));
      _poleKneeL.set(0.12, 1, -0.3);
      _poleKneeR.set(-0.12, 1, -0.3);

      _armAntL.set(0, 0, 1);
      _armAntR.set(0, 0, 1);
      _legAntL.set(0, 1, 0);
      _legAntR.set(0, 1, 0);

      _handFwdL.subVectors(_wristL, _elbowL).normalize();
      _handFwdR.subVectors(_wristR, _elbowR).normalize();
      _handPalmL.set(-1, 0, 0);
      _handPalmR.set(1, 0, 0);

      _footDirL.set(0, 0.85, 0.52).normalize();
      _footDirR.set(0, 0.85, 0.52).normalize();
      _footUpL.set(0, 0.52, -0.85).normalize();
      _footUpR.set(0, 0.52, -0.85).normalize();
      _toesDirL.copy(_footDirL);
      _toesDirR.copy(_footDirR);

      finalizeLimbsAndExtremities(rig, 0.25, 0.1, 0.25, 0.1);
      updateContactShadows(rig, false, false, 0, -0.08, 1.15);
      break;
    }

    case 'plank-shoulder-taps': {
      const tapL = Math.max(0, signed);
      const tapR = Math.max(0, -signed);
      const ballZ = -0.78;
      _ballL.set(0.16, 0.022, ballZ);
      _ballR.set(-0.16, 0.022, ballZ);
      _ankleL.set(0.16, 0.135, ballZ - 0.072);
      _ankleR.set(-0.16, 0.135, ballZ - 0.072);
      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 0.55, 0.83).normalize();
      _footUpR.set(0, 0.55, 0.83).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      _pelvisPos.set(0, 0.33, -0.02);
      _antTmp.set(0, 0.51, 0.49);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -1, 0.22).normalize(),
        new THREE.Vector3(0, -0.82, 0.56).normalize(),
        new THREE.Vector3(0, 0.56, 0.82).normalize(),
        0.45
      );

      _wristL.set(
        THREE.MathUtils.lerp(0.19, -0.14, tapL),
        THREE.MathUtils.lerp(0.023, 0.46, tapL),
        THREE.MathUtils.lerp(0.5, 0.48, tapL)
      );
      _wristR.set(
        THREE.MathUtils.lerp(-0.19, 0.14, tapR),
        THREE.MathUtils.lerp(0.023, 0.46, tapR),
        THREE.MathUtils.lerp(0.5, 0.48, tapR)
      );
      _poleElbowL.set(0.38, 0.3, -0.8);
      _poleElbowR.set(-0.38, 0.3, -0.8);
      _poleKneeL.set(0.16, -1, 0.2);
      _poleKneeR.set(-0.16, -1, 0.2);

      _armAntL.set(0, -0.3, -1).normalize();
      _armAntR.set(0, -0.3, -1).normalize();
      _legAntL.set(0, -1, 0);
      _legAntR.set(0, -1, 0);

      _handFwdL.set(0, tapL * 0.5, 1 - tapL * 0.3).normalize();
      _handFwdR.set(0, tapR * 0.5, 1 - tapR * 0.3).normalize();
      _handPalmL.set(-tapL, -1 + tapL * 0.5, 0).normalize();
      _handPalmR.set(tapR, -1 + tapR * 0.5, 0).normalize();

      finalizeLimbsAndExtremities(
        rig,
        0.02 + tapL * 0.35,
        0.9 - tapL * 0.7,
        0.02 + tapR * 0.35,
        0.9 - tapR * 0.7
      );
      updateContactShadows(rig, true, true, 0, 0.04, 1.1);
      break;
    }

    case 'forearm-plank': {
      const brace = pingPong * 0.02;
      const ballZ = -0.78;
      _ballL.set(0.11, 0.022, ballZ);
      _ballR.set(-0.11, 0.022, ballZ);
      _ankleL.set(0.11, 0.135, ballZ - 0.072);
      _ankleR.set(-0.11, 0.135, ballZ - 0.072);
      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 0.55, 0.83).normalize();
      _footUpR.set(0, 0.55, 0.83).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      _pelvisPos.set(0, 0.25 + brace, -0.02);
      _antTmp.set(0, 0.29 + brace, 0.48);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -1, 0.1).normalize(),
        new THREE.Vector3(0, -0.85, 0.52).normalize(),
        new THREE.Vector3(0, 0.52, 0.85).normalize(),
        0.35
      );

      // Forearms rest flat along the mat; hands closed in soft athletic fists
      _wristL.set(0.18, 0.032, 0.72);
      _wristR.set(-0.18, 0.032, 0.72);
      _poleElbowL.set(0.22, -0.95, -0.25);
      _poleElbowR.set(-0.22, -0.95, -0.25);
      _poleKneeL.set(0.11, -1, 0.2);
      _poleKneeR.set(-0.11, -1, 0.2);

      _armAntL.set(0, -0.2, -1).normalize();
      _armAntR.set(0, -0.2, -1).normalize();
      _legAntL.set(0, -1, 0);
      _legAntR.set(0, -1, 0);

      _handFwdL.set(-0.1, 0, 1).normalize();
      _handFwdR.set(0.1, 0, 1).normalize();
      _handPalmL.set(-1, -0.2, 0).normalize();
      _handPalmR.set(1, -0.2, 0).normalize();

      finalizeLimbsAndExtremities(rig, 0.85, 0.05, 0.85, 0.05);
      updateContactShadows(rig, true, true, 0, 0.04, 1.2);
      break;
    }

    case 'high-knee-march': {
      const liftL = Math.max(0, signed);
      const liftR = Math.max(0, -signed);
      const bounce = (liftL + liftR) * 0.02;

      _pelvisPos.set(0, 0.92 + bounce, 0);
      _antTmp.set(0, 1.44 + bounce, 0);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );

      _wristL.set(0.24, THREE.MathUtils.lerp(0.88, 1.2, liftR), THREE.MathUtils.lerp(-0.14, 0.34, liftR));
      _wristR.set(-0.24, THREE.MathUtils.lerp(0.88, 1.2, liftL), THREE.MathUtils.lerp(-0.14, 0.34, liftL));
      _poleElbowL.set(0.32, -0.6, -0.7);
      _poleElbowR.set(-0.32, -0.6, -0.7);

      _ankleL.set(0.12, THREE.MathUtils.lerp(0.078, 0.58, liftL), THREE.MathUtils.lerp(-0.02, 0.24, liftL));
      _ankleR.set(-0.12, THREE.MathUtils.lerp(0.078, 0.58, liftR), THREE.MathUtils.lerp(-0.02, 0.24, liftR));
      _ballL.set(0.12, _ankleL.y - 0.056 - 0.03 * liftL, _ankleL.z + 0.125 - 0.02 * liftL);
      _ballR.set(-0.12, _ankleR.y - 0.056 - 0.03 * liftR, _ankleR.z + 0.125 - 0.02 * liftR);
      _poleKneeL.set(0.12, 0.2, 1);
      _poleKneeR.set(-0.12, 0.2, 1);

      _armAntL.set(0, 0.1, 1);
      _armAntR.set(0, 0.1, 1);
      _legAntL.set(0, 0.1, 1);
      _legAntR.set(0, 0.1, 1);

      _handFwdL.set(-0.1, THREE.MathUtils.lerp(-0.8, 0.5, liftR), THREE.MathUtils.lerp(0.4, 0.85, liftR)).normalize();
      _handFwdR.set(0.1, THREE.MathUtils.lerp(-0.8, 0.5, liftL), THREE.MathUtils.lerp(0.4, 0.85, liftL)).normalize();
      _handPalmL.set(-1, 0, 0);
      _handPalmR.set(1, 0, 0);

      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 1, 0.25 * liftL).normalize();
      _footUpR.set(0, 1, 0.25 * liftR).normalize();
      _toesDirL.set(0, -0.25 * liftL, 1).normalize();
      _toesDirR.set(0, -0.25 * liftR, 1).normalize();

      finalizeLimbsAndExtremities(rig, 0.65, 0.05, 0.65, 0.05);
      updateContactShadows(rig, false, true, 0, 0, 0.78);
      break;
    }

    case 'mountain-climbers': {
      const driveL = Math.max(0, signed);
      const driveR = Math.max(0, -signed);

      _pelvisPos.set(0, 0.34, -0.02);
      _antTmp.set(0, 0.51, 0.49);

      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -1, 0.22).normalize(),
        new THREE.Vector3(0, -0.82, 0.56).normalize(),
        new THREE.Vector3(0, 0.56, 0.82).normalize(),
        0.45
      );

      _wristL.set(0.22, 0.023, 0.5);
      _wristR.set(-0.22, 0.023, 0.5);
      _poleElbowL.set(0.28, 0.3, -0.8);
      _poleElbowR.set(-0.28, 0.3, -0.8);

      _ballL.set(0.13, THREE.MathUtils.lerp(0.022, 0.09, driveL), THREE.MathUtils.lerp(-0.78, -0.1, driveL));
      _ballR.set(-0.13, THREE.MathUtils.lerp(0.022, 0.09, driveR), THREE.MathUtils.lerp(-0.78, -0.1, driveR));
      _ankleL.set(0.13, _ballL.y + 0.11, _ballL.z - 0.075);
      _ankleR.set(-0.13, _ballR.y + 0.11, _ballR.z - 0.075);
      _poleKneeL.set(0.13, -0.35, 0.9);
      _poleKneeR.set(-0.13, -0.35, 0.9);

      _armAntL.set(0, -0.3, -1).normalize();
      _armAntR.set(0, -0.3, -1).normalize();
      _legAntL.set(0, -0.8, 0.5).normalize();
      _legAntR.set(0, -0.8, 0.5).normalize();

      _handFwdL.set(0, 0, 1);
      _handFwdR.set(0, 0, 1);
      _handPalmL.set(0, -1, 0);
      _handPalmR.set(0, -1, 0);

      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, 0.55, 0.83).normalize();
      _footUpR.set(0, 0.55, 0.83).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      finalizeLimbsAndExtremities(rig, 0.02, 0.9, 0.02, 0.9);
      updateContactShadows(rig, true, true, 0, 0.04, 1.1);
      break;
    }

    case 'burpees-step-back': {
      let squat = 0;
      let plank = 0;
      let reach = 0;
      if (cycleProgress < 0.25) {
        squat = easeInOutSine(cycleProgress / 0.25);
      } else if (cycleProgress < 0.5) {
        squat = 1;
        plank = easeInOutSine((cycleProgress - 0.25) / 0.25);
      } else if (cycleProgress < 0.75) {
        squat = 1;
        plank = 1 - easeInOutSine((cycleProgress - 0.5) / 0.25);
      } else {
        const up = easeInOutSine((cycleProgress - 0.75) / 0.25);
        squat = 1 - up;
        reach = Math.sin(up * Math.PI);
      }

      const ballZ = THREE.MathUtils.lerp(0.105, -0.78, plank);
      _ballL.set(0.15, 0.022, ballZ);
      _ballR.set(-0.15, 0.022, ballZ);
      _ankleL.set(0.15, THREE.MathUtils.lerp(0.078, 0.135, plank), ballZ - THREE.MathUtils.lerp(0.125, 0.072, plank));
      _ankleR.set(-0.15, THREE.MathUtils.lerp(0.078, 0.135, plank), ballZ - THREE.MathUtils.lerp(0.125, 0.072, plank));

      _footDirL.subVectors(_ballL, _ankleL).normalize();
      _footDirR.subVectors(_ballR, _ankleR).normalize();
      _footUpL.set(0, THREE.MathUtils.lerp(1, 0.55, plank), plank * 0.83).normalize();
      _footUpR.set(0, THREE.MathUtils.lerp(1, 0.55, plank), plank * 0.83).normalize();
      _toesDirL.set(0, 0, 1);
      _toesDirR.set(0, 0, 1);

      const hipY = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.92, 0.39, squat), 0.33, plank);
      const hipZ = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.0, -0.18, squat), -0.02, plank);
      const neckY = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.44, 0.52, squat), 0.51, plank);
      const neckZ = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.0, 0.25, squat), 0.49, plank);

      _pelvisPos.set(0, hipY, hipZ);
      _antTmp.set(0, neckY, neckZ);

      const pitchDown = Math.max(squat * 0.72, plank);
      solveSpineAndNeck(
        rig,
        _pelvisPos,
        _antTmp,
        new THREE.Vector3(0, -pitchDown, 1 - pitchDown * 0.45).normalize(),
        new THREE.Vector3(0, -pitchDown * 0.78, 1).normalize(),
        new THREE.Vector3(0, 1 - pitchDown * 0.4, pitchDown * 0.8).normalize(),
        pitchDown * 0.4
      );

      _wristL.set(
        0.22,
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.85, 0.023, squat), 0.023, plank) + reach * 0.94,
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.06, 0.34, squat), 0.5, plank)
      );
      _wristR.set(
        -0.22,
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.85, 0.023, squat), 0.023, plank) + reach * 0.94,
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.06, 0.34, squat), 0.5, plank)
      );
      _poleElbowL.set(0.35, -0.3 + plank * 0.6, -0.7);
      _poleElbowR.set(-0.35, -0.3 + plank * 0.6, -0.7);
      _poleKneeL.set(0.2, 0.1 - plank, 0.95);
      _poleKneeR.set(-0.2, 0.1 - plank, 0.95);

      _armAntL.set(0, -0.3 * plank, 1 - 2 * plank).normalize();
      _armAntR.set(0, -0.3 * plank, 1 - 2 * plank).normalize();
      _legAntL.set(0, -plank, 1 - plank).normalize();
      _legAntR.set(0, -plank, 1 - plank).normalize();

      const onMat = Math.max(squat * (1 - reach), plank);
      _handFwdL.set(0, THREE.MathUtils.lerp(-1 + reach * 2, 0, onMat), onMat).normalize();
      _handFwdR.set(0, THREE.MathUtils.lerp(-1 + reach * 2, 0, onMat), onMat).normalize();
      _handPalmL.set(-1 + onMat, -onMat, 0).normalize();
      _handPalmR.set(1 - onMat, -onMat, 0).normalize();

      const curl = THREE.MathUtils.lerp(0.35, 0.02, onMat);
      const spread = THREE.MathUtils.lerp(0.1, 0.85, onMat);
      finalizeLimbsAndExtremities(rig, curl, spread, curl, spread);
      updateContactShadows(rig, squat > 0.7 || plank > 0.2, true, 0, 0.02, 0.95 + plank * 0.2);
      break;
    }
  }
}
