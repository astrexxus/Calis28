import * as THREE from 'three';
import { buildHumanSkinnedGeometries } from './humanMeshBuilder';
import { createHumanSkeleton, HumanSkeletonRig } from './humanSkeleton';

export type MuscleTarget =
  | 'chest'
  | 'shoulders'
  | 'arms'
  | 'back'
  | 'abs'
  | 'glutes'
  | 'quads'
  | 'calves';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _vAxis = new THREE.Vector3();
const _vDiff = new THREE.Vector3();
const _vBend = new THREE.Vector3();

export function solveTwoBoneIK(
  root: THREE.Vector3,
  target: THREE.Vector3,
  len1: number,
  len2: number,
  poleHint: THREE.Vector3,
  outMid: THREE.Vector3
): void {
  _vDiff.subVectors(target, root);
  const rawDist = _vDiff.length();
  const minD = Math.abs(len1 - len2) + 0.025;
  const maxD = len1 + len2 - 0.004;
  const d = THREE.MathUtils.clamp(rawDist, minD, maxD);

  if (rawDist < 1e-5) {
    _vAxis.set(0, -1, 0);
  } else {
    _vAxis.copy(_vDiff).divideScalar(rawDist);
  }

  const cosA = THREE.MathUtils.clamp(
    (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d),
    -1,
    1
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  const proj = poleHint.dot(_vAxis);
  _vBend.copy(poleHint).addScaledVector(_vAxis, -proj);
  if (_vBend.lengthSq() < 1e-6) {
    _vBend.set(0, 0, 1);
    const p2 = _vBend.dot(_vAxis);
    _vBend.addScaledVector(_vAxis, -p2);
  }
  _vBend.normalize();

  outMid
    .copy(root)
    .addScaledVector(_vAxis, len1 * cosA)
    .addScaledVector(_vBend, len1 * sinA);
}

export interface MannequinRig {
  root: THREE.Group;
  skelRig: HumanSkeletonRig;
  bodyMesh: THREE.SkinnedMesh;
  shadowHandL: THREE.Mesh;
  shadowHandR: THREE.Mesh;
  shadowFootL: THREE.Mesh;
  shadowFootR: THREE.Mesh;
  shadowBody: THREE.Mesh;
  setActiveMuscles: (targets: MuscleTarget[]) => void;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMannequinRig(): MannequinRig {
  const root = new THREE.Group();
  const skelRig = createHumanSkeleton();
  const { bodyGeo } = buildHumanSkinnedGeometries();

  const activeUniform0 = { value: new THREE.Vector4(0, 0, 0, 0) };
  const activeUniform1 = { value: new THREE.Vector4(0, 0, 0, 0) };

  // Clean smooth minimalist sculptural 3D athletic figure (no clothes, no painted hair/face)
  // with subtle warm coral-amber highlight on working muscles inside the 3D studio stage.
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    sheen: 0.2,
    sheenColor: new THREE.Color(0xffffff),
    envMapIntensity: 0.85,
  });

  bodyMat.customProgramCacheKey = () => 'sculptural-minimal-v5';

  bodyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uActive0 = activeUniform0;
    shader.uniforms.uActive1 = activeUniform1;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aMuscle0;
        attribute vec4 aMuscle1;
        uniform vec4 uActive0;
        uniform vec4 uActive1;
        varying float vActiveMuscle;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vActiveMuscle = clamp(dot(aMuscle0, uActive0) + dot(aMuscle1, uActive1), 0.0, 1.0);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vActiveMuscle;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float softAo = mix(0.88, 1.0, vColor.r);
        vec3 baseTone = vec3(0.89, 0.87, 0.83) * softAo;
        vec3 activeAccent = vec3(0.95, 0.43, 0.21) * (0.9 + 0.1 * vColor.r);
        diffuseColor.rgb = mix(baseTone, activeAccent, smoothstep(0.12, 0.85, vActiveMuscle) * 0.56);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.18, 0.055, 0.015) * smoothstep(0.18, 0.85, vActiveMuscle);`
      );
  };

  const bodyMesh = new THREE.SkinnedMesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.frustumCulled = false;

  // Bind unified 41-bone skeleton directly to the continuous unclothed body
  bodyMesh.add(skelRig.rootBone);
  bodyMesh.bind(skelRig.skeleton);

  root.add(bodyMesh);

  // Dark studio contact shadow discs on mat (y = 0.002)
  const shadowTex = createContactShadowTexture();
  const makeShadowDisc = (radius: number, opacity = 0.52) => {
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 0.002;
    root.add(m);
    return m;
  };

  const shadowHandL = makeShadowDisc(0.16, 0.52);
  const shadowHandR = makeShadowDisc(0.16, 0.52);
  const shadowFootL = makeShadowDisc(0.19, 0.58);
  const shadowFootR = makeShadowDisc(0.19, 0.58);
  const shadowBody = makeShadowDisc(0.75, 0.34);

  const setActiveMuscles = (targets: MuscleTarget[]) => {
    const has = (m: MuscleTarget) => (targets.includes(m) ? 1 : 0);
    activeUniform0.value.set(
      has('chest'),
      has('shoulders'),
      has('arms'),
      has('back')
    );
    activeUniform1.value.set(
      has('abs'),
      has('glutes'),
      has('quads'),
      has('calves')
    );
  };

  return {
    root,
    skelRig,
    bodyMesh,
    shadowHandL,
    shadowHandR,
    shadowFootL,
    shadowFootR,
    shadowBody,
    setActiveMuscles,
    dispose: () => {
      bodyGeo.dispose();
      bodyMat.dispose();
      skelRig.skeleton.dispose();
      shadowTex.dispose();
      [shadowHandL, shadowHandR, shadowFootL, shadowFootR, shadowBody].forEach((s) => {
        s.geometry.dispose();
        (s.material as THREE.Material).dispose();
      });
    },
  };
}
