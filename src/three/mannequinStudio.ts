import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ExerciseId } from '../types/calisthenics';
import { applyExercisePose, EXERCISE_POSE_META } from './exercisePoses';
import { createMannequinRig, MannequinRig } from './mannequinRig';

export interface ViewportSnapshot {
  exerciseId: ExerciseId;
  animated: boolean;
  paused: boolean;
  tempoMs: number;
  visible: boolean;
  yawOffset: number;
}

interface ViewportEntry {
  id: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  getState: () => ViewportSnapshot;
  startTime: number | null;
  pausedProgress: number;
  dirty: boolean;
  lastExerciseId: ExerciseId | null;
  lastYaw: number;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camOffset = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createExerciseMatMesh(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();

  // Midnight Obsidian studio floor plane
  const floorGeo = new THREE.PlaneGeometry(14, 14);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d13,
    roughness: 0.94,
    metalness: 0.05,
    envMapIntensity: 0.35,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.018;
  floor.receiveShadow = true;
  group.add(floor);

  // Rounded-corner 3D studio exercise mat (top surface exactly at y = 0.0)
  const w = 0.56; // half-width -> 1.12m wide
  const l = 1.04; // half-length -> 2.08m long
  const r = 0.05;
  const matShape = new THREE.Shape();
  matShape.moveTo(-w + r, -l);
  matShape.lineTo(w - r, -l);
  matShape.quadraticCurveTo(w, -l, w, -l + r);
  matShape.lineTo(w, l - r);
  matShape.quadraticCurveTo(w, l, w - r, l);
  matShape.lineTo(-w + r, l);
  matShape.quadraticCurveTo(-w, l, -w, l - r);
  matShape.lineTo(-w, -l + r);
  matShape.quadraticCurveTo(-w, -l, -w + r, -l);

  const matGeo = new THREE.ExtrudeGeometry(matShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  matGeo.rotateX(Math.PI / 2);
  matGeo.translate(0, -0.004, 0);

  const matMaterial = new THREE.MeshStandardMaterial({
    color: 0x262b35,
    roughness: 0.86,
    metalness: 0.06,
    envMapIntensity: 0.55,
  });
  const matMesh = new THREE.Mesh(matGeo, matMaterial);
  matMesh.receiveShadow = true;
  group.add(matMesh);

  // Subtle floor framing trim
  const trimGeo = new THREE.PlaneGeometry(1.06, 2.02);
  trimGeo.rotateX(-Math.PI / 2);
  const trimMat = new THREE.MeshBasicMaterial({
    color: 0x3b4252,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = -0.017;
  group.add(trimMesh);

  return {
    group,
    dispose: () => {
      floorGeo.dispose();
      floorMat.dispose();
      matGeo.dispose();
      matMaterial.dispose();
      trimGeo.dispose();
      trimMat.dispose();
    },
  };
}

class MannequinStudioEngine {
  private initialized = false;
  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private rig!: MannequinRig;
  private envMap: THREE.Texture | null = null;
  private matGroupDispose: (() => void) | null = null;

  private entries = new Map<number, ViewportEntry>();
  private nextId = 1;
  private frameId = 0;
  private running = false;
  private rrCursor = 0;
  private renderWidth = 640;
  private renderHeight = 440;

  private ensureInit(): boolean {
    if (this.initialized) return true;
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.renderWidth, this.renderHeight, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0d13);
    this.scene.fog = new THREE.FogExp2(0x0b0d13, 0.14);

    // Mandatory studio environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      36,
      this.renderWidth / this.renderHeight,
      0.1,
      30
    );

    // Midnight Studio 3-Point Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdce6ff, 0x161922, 0.78);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.35);
    keyLight.position.set(-2.2, 3.9, 2.3);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1536;
    keyLight.shadow.mapSize.height = 1536;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 1.6;
    keyLight.shadow.camera.bottom = -1.6;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa4c4ff, 1.55);
    rimLight.position.set(2.3, 2.6, -2.3);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xd4e0f7, 0.62);
    fillLight.position.set(2.0, 1.4, 1.8);
    this.scene.add(fillLight);

    const studioMat = createExerciseMatMesh();
    this.scene.add(studioMat.group);
    this.matGroupDispose = studioMat.dispose;

    this.rig = createMannequinRig();
    this.scene.add(this.rig.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.initialized = true;
    return true;
  }

  public registerViewport(
    canvas: HTMLCanvasElement,
    getState: () => ViewportSnapshot
  ): () => void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    const id = this.nextId++;
    this.entries.set(id, {
      id,
      canvas,
      ctx,
      getState,
      startTime: null,
      pausedProgress: 0.45,
      dirty: true,
      lastExerciseId: null,
      lastYaw: 0,
    });

    this.ensureLoop();

    return () => {
      this.entries.delete(id);
      if (this.entries.size === 0) {
        this.stopLoop();
      }
    };
  }

  public notifyUpdate(): void {
    this.entries.forEach((entry) => {
      entry.dirty = true;
    });
    this.ensureLoop();
  }

  private ensureLoop(): void {
    if (this.running || this.entries.size === 0) return;
    if (!this.ensureInit()) return;
    this.running = true;
    this.scheduleNextTick();
  }

  private stopLoop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private scheduleNextTick(): void {
    if (!this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        this.frameId = requestAnimationFrame(this.tick);
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.running) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private renderEntry(entry: ViewportEntry, now: number): void {
    const state = entry.getState();
    const meta = EXERCISE_POSE_META[state.exerciseId];

    // Match aspect ratio dynamically if canvas size changed
    const targetW = Math.max(240, Math.min(840, entry.canvas.width || 640));
    const targetH = Math.max(165, Math.min(580, entry.canvas.height || 440));
    if (targetW !== this.renderWidth || targetH !== this.renderHeight) {
      this.renderWidth = targetW;
      this.renderHeight = targetH;
      this.renderer.setSize(targetW, targetH, false);
      this.camera.aspect = targetW / targetH;
      this.camera.updateProjectionMatrix();
    }

    if (state.exerciseId !== entry.lastExerciseId) {
      entry.lastExerciseId = state.exerciseId;
      entry.startTime = now;
      entry.pausedProgress = 0.45;
    }

    let progress = entry.pausedProgress;
    if (state.animated && !state.paused) {
      if (entry.startTime === null) entry.startTime = now;
      const elapsed = now - entry.startTime;
      progress = (elapsed % state.tempoMs) / state.tempoMs;
      entry.pausedProgress = progress;
    } else if (state.paused) {
      entry.startTime = now - entry.pausedProgress * state.tempoMs;
    }

    this.rig.setActiveMuscles(meta.activeMuscles);
    applyExercisePose(this.rig, state.exerciseId, progress);

    // Apply optional camera yaw orbit around lookAt target
    _camTarget.set(meta.cameraTarget[0], meta.cameraTarget[1], meta.cameraTarget[2]);
    _camPos.set(meta.cameraPos[0], meta.cameraPos[1], meta.cameraPos[2]);
    if (Math.abs(state.yawOffset) > 0.001) {
      _camOffset.subVectors(_camPos, _camTarget);
      const cosY = Math.cos(state.yawOffset);
      const sinY = Math.sin(state.yawOffset);
      const rx = _camOffset.x * cosY - _camOffset.z * sinY;
      const rz = _camOffset.x * sinY + _camOffset.z * cosY;
      _camPos.set(_camTarget.x + rx, _camPos.y, _camTarget.z + rz);
    }
    this.camera.position.copy(_camPos);
    this.camera.lookAt(_camTarget);

    this.renderer.render(this.scene, this.camera);

    // Synchronously copy WebGL buffer into the viewport's 2D canvas
    entry.ctx.drawImage(
      this.renderer.domElement,
      0,
      0,
      entry.canvas.width,
      entry.canvas.height
    );
    entry.dirty = false;
    entry.lastYaw = state.yawOffset;
  }

  private tick = (now: number): void => {
    if (!this.running) return;

    const activeList: ViewportEntry[] = [];
    const dirtyList: ViewportEntry[] = [];

    this.entries.forEach((entry) => {
      const s = entry.getState();
      if (
        entry.dirty ||
        s.exerciseId !== entry.lastExerciseId ||
        Math.abs(s.yawOffset - entry.lastYaw) > 0.001
      ) {
        dirtyList.push(entry);
      } else if (s.visible && s.animated && !s.paused) {
        activeList.push(entry);
      }
    });

    // Always flush any dirty (initial/paused/switched) visible viewports first
    for (let i = 0; i < Math.min(dirtyList.length, 4); i++) {
      this.renderEntry(dirtyList[i], now);
    }

    // Render live animating visible viewports (cap batch per tick on software WebGL)
    if (activeList.length > 0) {
      const maxPerTick = this.isSoftwareGl ? 2 : 6;
      const count = Math.min(activeList.length, maxPerTick);
      for (let i = 0; i < count; i++) {
        const idx = (this.rrCursor + i) % activeList.length;
        this.renderEntry(activeList[idx], now);
      }
      this.rrCursor = (this.rrCursor + count) % activeList.length;
    }

    this.scheduleNextTick();
  };

  public dispose(): void {
    this.stopLoop();
    if (!this.initialized) return;
    this.rig.dispose();
    this.matGroupDispose?.();
    this.envMap?.dispose();
    this.renderer.dispose();
    this.initialized = false;
  }
}

export const mannequinStudio = new MannequinStudioEngine();
