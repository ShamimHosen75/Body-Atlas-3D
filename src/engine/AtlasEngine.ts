import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { fetchChunk, type Atlas } from '../data/atlas';
import { SYSTEM_BY_ID, type SystemId } from '../data/systems';
import { packInventory } from './layout';
import {
  atlasFragment,
  atlasVertex,
  dustFragment,
  dustVertex,
  floorFragment,
  floorVertex,
  pickFragment,
  pickVertex,
} from './shaders';

export type View = 'three-quarter' | 'front' | 'side' | 'back';

export type EngineEvents = {
  onProgress?: (loaded: number, total: number) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
  onHover?: (part: number | null, x: number, y: number) => void;
  onPick?: (part: number | null) => void;
  onInteract?: () => void;
};

const ACCENT = hex('#3ef0d0');
const ACCENT_2 = hex('#8f7bff');
const BODY_CENTER = new THREE.Vector3(0, 0.88, 0);
const BODY_HEIGHT = 1.9;
const BODY_WIDTH = 0.8;
const FOV = 32;
const VIEW_AZIMUTH: Record<View, number> = {
  front: 0,
  'three-quarter': Math.PI * 0.2,
  side: Math.PI / 2,
  back: Math.PI,
};
const TAP_SLOP = 6;

function hex(value: string): [number, number, number] {
  const n = parseInt(value.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
/** Frame-rate independent approach toward a target. */
const approach = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

type CameraTween = {
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  from: THREE.Spherical;
  to: THREE.Spherical;
  t: number;
  duration: number;
};

export class AtlasEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private pickScene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private frame = 0;
  private disposed = false;
  private abort = new AbortController();
  private resizeObserver: ResizeObserver;

  private atlas: Atlas | null = null;
  private count = 0;
  private offsetData = new Float32Array(4);
  private centerData = new Float32Array(4);
  private offsetTex!: THREE.DataTexture;
  private centerTex!: THREE.DataTexture;
  private colorTex!: THREE.DataTexture;

  // Per-piece animated state.
  private rest = new Float32Array(0); // xyz centres
  private visCur = new Float32Array(0);
  private visTarget = new Float32Array(0);
  private visDelay = new Float32Array(0);
  private selCur = new Float32Array(0);
  private selTarget = new Float32Array(0);
  private slotCur = new Float32Array(0); // xy inventory slot (animated)
  private slotTarget = new Float32Array(0);
  private stagger = new Float32Array(0);
  private inventorySize = { width: 1, height: 1 };

  private systemsOn = new Set<SystemId>();
  private selection: number[] = [];
  private isolate = false;
  private explodeTarget = 0;
  private explodeCur = 0;
  private focusCur = 0;
  private revealCur = -0.2;
  private revealStart = -1;
  private readyFlag = false;

  private atlasMaterial: THREE.ShaderMaterial;
  private pickMaterial: THREE.ShaderMaterial;
  private floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pickTarget = new THREE.WebGLRenderTarget(1, 1);
  private pickPixel = new Uint8Array(4);

  private tween: CameraTween | null = null;
  private view: View = 'front';
  private pointer = { x: 0, y: 0, inside: false, dirty: false, downX: 0, downY: 0, downAt: 0, down: false };
  private lastHoverPick = 0;
  private hovered = -1;
  private events: EngineEvents;

  constructor(private container: HTMLElement, events: EngineEvents = {}) {
    this.events = events;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.className = 'stage-canvas';
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 60);
    this.camera.position.set(2.4, 1.4, 5.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(BODY_CENTER);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 0.12;
    this.controls.maxDistance = 14;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.addEventListener('start', () => {
      this.tween = null;
      this.events.onInteract?.();
    });

    const uniforms = {
      tOffset: { value: null as THREE.Texture | null },
      tCenter: { value: null as THREE.Texture | null },
      tColor: { value: null as THREE.Texture | null },
      uTexSize: { value: 1 },
      uHover: { value: -1 },
      uTime: { value: 0 },
      uFocus: { value: 0 },
      uReveal: { value: -0.2 },
      uAccent: { value: new THREE.Vector3(...ACCENT) },
      uAccent2: { value: new THREE.Vector3(...ACCENT_2) },
    };
    this.atlasMaterial = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: atlasVertex,
      fragmentShader: atlasFragment,
      side: THREE.DoubleSide,
    });
    this.pickMaterial = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: pickVertex,
      fragmentShader: pickFragment,
      side: THREE.DoubleSide,
    });

    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: uniforms.uTime,
          uOpacity: { value: 0 },
          uAccent: uniforms.uAccent,
          uAccent2: uniforms.uAccent2,
        },
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -0.002;
    this.floor.renderOrder = -1;
    this.scene.add(this.floor);

    this.dust = this.createDust(uniforms.uTime, uniforms.uAccent);
    this.scene.add(this.dust);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.handlePointerMove);
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('pointerleave', this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.setView('front', false);
    // Start the intro camera further out and to the side; it glides in once loaded.
    const s = new THREE.Spherical(this.fitBodyDistance() * 1.9, Math.PI * 0.38, -0.9);
    this.camera.position.setFromSpherical(s).add(BODY_CENTER);
    this.controls.update();
    this.loop();
    // Handy for automated browser checks: open the page with ?debug.
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __atlasEngine?: AtlasEngine }).__atlasEngine = this;
  }

  // ───────────────────────── Loading ─────────────────────────

  async load(atlas: Atlas) {
    this.atlas = atlas;
    const n = (this.count = atlas.parts.length);
    const size = Math.ceil(Math.sqrt(n));
    this.offsetData = new Float32Array(size * size * 4);
    this.centerData = new Float32Array(size * size * 4);
    const colorData = new Float32Array(size * size * 4);
    this.rest = new Float32Array(n * 3);
    this.visCur = new Float32Array(n);
    this.visTarget = new Float32Array(n);
    this.visDelay = new Float32Array(n);
    this.selCur = new Float32Array(n);
    this.selTarget = new Float32Array(n);
    this.slotCur = new Float32Array(n * 2);
    this.slotTarget = new Float32Array(n * 2);
    this.stagger = new Float32Array(n);

    atlas.parts.forEach((p, i) => {
      const [min, max] = p.bounds;
      for (let k = 0; k < 3; k++) {
        this.rest[i * 3 + k] = (min[k] + max[k]) / 2;
        this.centerData[i * 4 + k] = this.rest[i * 3 + k];
      }
      const [r, g, b] = hex(SYSTEM_BY_ID[p.system]?.tissue ?? '#cccccc');
      const jitter = 0.93 + pseudoRandom(i) * 0.14;
      colorData[i * 4] = r * jitter;
      colorData[i * 4 + 1] = g * jitter;
      colorData[i * 4 + 2] = b * jitter;
      colorData[i * 4 + 3] = 1;
      // Explode wave travels outward from the chest, with a little noise.
      const dy = (this.rest[i * 3 + 1] - 1.25) / 1.3;
      const dx = this.rest[i * 3] / 0.4;
      this.stagger[i] = clamp01(Math.sqrt(dx * dx + dy * dy) * 0.7 + pseudoRandom(i + 7) * 0.3);
    });

    const makeTex = (data: Float32Array) => {
      const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.FloatType);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
      return tex;
    };
    this.offsetTex = makeTex(this.offsetData);
    this.centerTex = makeTex(this.centerData);
    this.colorTex = makeTex(colorData);
    const u = this.atlasMaterial.uniforms;
    u.tOffset.value = this.offsetTex;
    u.tCenter.value = this.centerTex;
    u.tColor.value = this.colorTex;
    u.uTexSize.value = size;

    this.applyVisibility(true);

    // Group pieces by chunk so each chunk becomes one merged draw call.
    const byChunk = atlas.chunks.map(() => [] as number[]);
    atlas.parts.forEach((p, i) => byChunk[p.chunk].push(i));

    let loaded = 0;
    this.events.onProgress?.(0, atlas.chunks.length);
    let cursor = 0;
    const worker = async () => {
      while (cursor < atlas.chunks.length) {
        const ci = cursor++;
        const buffer = await fetchChunk(atlas.chunks[ci], this.abort.signal);
        if (this.disposed) return;
        this.addChunk(buffer, byChunk[ci]);
        loaded++;
        this.events.onProgress?.(loaded, atlas.chunks.length);
      }
    };
    try {
      await Promise.all(Array.from({ length: 4 }, worker));
      if (this.disposed) return;
      this.readyFlag = true;
      this.revealStart = this.clock.elapsedTime;
      this.flyTo(this.viewGoal(this.view), 2.6);
      this.events.onReady?.();
    } catch (error) {
      if (this.disposed || (error instanceof DOMException && error.name === 'AbortError')) return;
      this.events.onError?.(error instanceof Error ? error.message : 'The anatomy could not be loaded.');
    }
  }

  private addChunk(buffer: ArrayBuffer, partIndices: number[]) {
    const atlas = this.atlas!;
    let vertexTotal = 0;
    let indexTotal = 0;
    for (const i of partIndices) {
      vertexTotal += atlas.parts[i].vertexCount;
      indexTotal += atlas.parts[i].indexCount;
    }
    const positions = new Float32Array(vertexTotal * 3);
    const normals = new Int16Array(vertexTotal * 3);
    const ids = new Float32Array(vertexTotal);
    const indices = new Uint32Array(indexTotal);
    let v = 0;
    let x = 0;
    for (const i of partIndices) {
      const p = atlas.parts[i];
      positions.set(new Float32Array(buffer, p.positions, p.vertexCount * 3), v * 3);
      normals.set(new Int16Array(buffer, p.normals, p.vertexCount * 3), v * 3);
      ids.fill(i, v, v + p.vertexCount);
      const src = new Uint32Array(buffer, p.indices, p.indexCount);
      for (let k = 0; k < src.length; k++) indices[x + k] = src[k] + v;
      v += p.vertexCount;
      x += p.indexCount;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
    geometry.setAttribute('partId', new THREE.BufferAttribute(ids, 1));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mesh = new THREE.Mesh(geometry, this.atlasMaterial);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const pickMesh = new THREE.Mesh(geometry, this.pickMaterial);
    pickMesh.frustumCulled = false;
    this.pickScene.add(pickMesh);
  }

  private createDust(time: { value: number }, accent: { value: THREE.Vector3 }) {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 0.35 + Math.sqrt(pseudoRandom(i * 3 + 1)) * 1.6;
      const a = pseudoRandom(i * 3 + 2) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = pseudoRandom(i * 3 + 3) * 2.6;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = pseudoRandom(i * 5 + 11);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: time,
          uAccent: accent,
          uOpacity: { value: 0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
        },
        vertexShader: dustVertex,
        fragmentShader: dustFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    return points;
  }

  // ───────────────────────── Public API ─────────────────────────

  setSystems(systems: Iterable<SystemId>) {
    this.systemsOn = new Set(systems);
    this.applyVisibility();
  }

  setSelection(parts: number[], options: { focus?: boolean } = {}) {
    this.selection = parts;
    this.selTarget.fill(0);
    for (const i of parts) this.selTarget[i] = 1;
    if (this.isolate) this.applyVisibility();
    if (options.focus && parts.length) this.focusSelection();
  }

  setIsolate(isolate: boolean) {
    if (this.isolate === isolate) return;
    this.isolate = isolate;
    this.applyVisibility();
    if (isolate && this.selection.length) this.focusSelection(true);
    else if (!isolate) this.flyTo(this.viewGoal(this.view), 1.2);
  }

  setExplode(amount: number) {
    const next = clamp01(amount);
    if (Math.abs(next - this.explodeTarget) < 1e-4) return;
    this.explodeTarget = next;
    const pan = next >= 0.5;
    this.controls.enableRotate = !pan;
    this.controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    this.controls.screenSpacePanning = true;
    if (pan) this.controls.autoRotate = false;
    if (this.readyFlag) this.flyTo(this.viewGoal(next > 0.02 ? 'front' : this.view), 0.9);
  }

  setView(view: View, animate = true) {
    this.view = view;
    const goal = this.viewGoal(view);
    if (animate) this.flyTo(goal, 1.1);
    else {
      this.controls.target.copy(goal.target);
      this.camera.position.setFromSpherical(goal.sph).add(goal.target);
      this.controls.update();
    }
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on && this.explodeTarget < 0.5;
  }

  resetCamera() {
    this.flyTo(this.viewGoal(this.view), 1.1);
  }

  /** Where a piece is on screen right now, in CSS pixels relative to the canvas. */
  partScreenPosition(part: number) {
    const p = new THREE.Vector3(
      this.rest[part * 3] + this.offsetData[part * 4],
      this.rest[part * 3 + 1] + this.offsetData[part * 4 + 1],
      this.rest[part * 3 + 2] + this.offsetData[part * 4 + 2],
    ).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.handlePointerMove);
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('pointerup', this.handlePointerUp);
    el.removeEventListener('pointerleave', this.handlePointerLeave);
    this.controls.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose();
    });
    this.atlasMaterial.dispose();
    this.pickMaterial.dispose();
    this.floor.material.dispose();
    this.dust.material.dispose();
    this.offsetTex?.dispose();
    this.centerTex?.dispose();
    this.colorTex?.dispose();
    this.pickTarget.dispose();
    this.renderer.dispose();
    el.remove();
  }

  // ───────────────────────── Visibility & layout ─────────────────────────

  private applyVisibility(immediate = false) {
    if (!this.atlas) return;
    const parts = this.atlas.parts;
    const selected = new Set(this.selection);
    const visible: number[] = [];
    const now = this.clock.elapsedTime;
    for (let i = 0; i < this.count; i++) {
      const on = this.isolate && selected.size ? selected.has(i) : this.systemsOn.has(parts[i].system);
      const target = on ? 1 : 0;
      if (this.visTarget[i] !== target) {
        this.visTarget[i] = target;
        this.visDelay[i] = immediate ? 0 : now + pseudoRandom(i + 3) * 0.35;
      }
      if (immediate) this.visCur[i] = target;
      if (on) visible.push(i);
    }
    this.relayout(visible, immediate);
  }

  private relayout(visible = this.visibleParts(), immediate = false) {
    if (!this.atlas) return;
    const { cells, width, height } = packInventory(this.atlas.parts, visible, this.camera.aspect * 0.85);
    this.inventorySize = { width: Math.max(width, 0.4), height: Math.max(height, 0.4) };
    for (const [i, cell] of cells) {
      this.slotTarget[i * 2] = cell.x;
      this.slotTarget[i * 2 + 1] = cell.y;
      if (immediate || (this.visCur[i] < 0.01 && this.visTarget[i] === 1)) {
        this.slotCur[i * 2] = cell.x;
        this.slotCur[i * 2 + 1] = cell.y;
      }
    }
  }

  private visibleParts() {
    const out: number[] = [];
    for (let i = 0; i < this.count; i++) if (this.visTarget[i] === 1) out.push(i);
    return out;
  }

  // ───────────────────────── Camera ─────────────────────────

  private fitBodyDistance() {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const byHeight = BODY_HEIGHT / 2 / tan;
    const byWidth = BODY_WIDTH / 2 / (tan * Math.max(this.camera.aspect, 0.2));
    // Narrow screens lose more height to the header and dock.
    return Math.max(byHeight, byWidth) * (this.camera.aspect < 0.8 ? 1.5 : 1.2);
  }

  private fitInventoryDistance() {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const { width, height } = this.inventorySize;
    return Math.max(height / 2 / tan, width / 2 / (tan * Math.max(this.camera.aspect, 0.2))) * 1.3;
  }

  private viewGoal(view: View) {
    const e = easeInOutCubic(this.explodeTarget);
    const distance = THREE.MathUtils.lerp(this.fitBodyDistance(), this.fitInventoryDistance(), e);
    const azimuth = e > 0.01 ? 0 : VIEW_AZIMUTH[view];
    const polar = Math.PI / 2 - 0.04 * (1 - e);
    // Lift the subject a little so the explode dock never covers the feet.
    const lift = distance * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * THREE.MathUtils.lerp(this.camera.aspect < 0.8 ? 0.1 : 0.19, 0.05, e);
    const target = BODY_CENTER.clone().setY(BODY_CENTER.y - lift);
    return { target, sph: new THREE.Spherical(distance, polar, azimuth) };
  }

  /**
   * Frames whatever is visible. Specimen presets that show a small region (brain, digestive
   * tract…) get a close-up; presets that span most of the body keep the standard full view.
   */
  frameVisible() {
    const parts = this.visibleParts();
    if (!parts.length) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const i of parts) {
      const b = this.atlas!.parts[i].bounds;
      minY = Math.min(minY, b[0][1]);
      maxY = Math.max(maxY, b[1][1]);
    }
    if (maxY - minY > BODY_HEIGHT * 0.7) this.flyTo(this.viewGoal(this.view), 1.1);
    else this.fitParts(parts, false);
  }

  private focusSelection(tight = false) {
    this.fitParts(this.selection, tight);
  }

  private fitParts(parts: number[], tight: boolean) {
    if (!parts.length) return;
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    const explode = this.explodeTarget > 0.5;
    for (const i of parts) {
      const part = this.atlas!.parts[i];
      const center = new THREE.Vector3(this.rest[i * 3], this.rest[i * 3 + 1], this.rest[i * 3 + 2]);
      const target = explode
        ? new THREE.Vector3(this.slotTarget[i * 2], BODY_CENTER.y + this.slotTarget[i * 2 + 1], 0)
        : center;
      const half = new THREE.Vector3().fromArray(part.bounds[1]).sub(new THREE.Vector3().fromArray(part.bounds[0])).multiplyScalar(0.5);
      box.expandByPoint(p.copy(target).add(half));
      box.expandByPoint(p.copy(target).sub(half));
    }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = Math.max(this.camera.aspect, 0.3);
    const radius = Math.max(sphere.radius, 0.04);
    const distance = (radius / Math.min(tan, tan * aspect)) * (tight ? 1.45 : 1.9);
    const current = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    this.flyTo({ target: sphere.center, sph: new THREE.Spherical(distance, current.phi, current.theta) }, 1.1);
  }

  private flyTo(goal: { target: THREE.Vector3; sph: THREE.Spherical }, duration: number) {
    const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    const to = goal.sph.clone();
    // Take the short way around.
    let delta = to.theta - from.theta;
    delta = ((delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    to.theta = from.theta + delta;
    this.tween = { fromTarget: this.controls.target.clone(), toTarget: goal.target.clone(), from, to, t: 0, duration };
  }

  private stepTween(dt: number) {
    const tw = this.tween;
    if (!tw) return;
    tw.t = Math.min(1, tw.t + dt / tw.duration);
    const k = easeInOutCubic(tw.t);
    const target = tw.fromTarget.clone().lerp(tw.toTarget, k);
    const sph = new THREE.Spherical(
      THREE.MathUtils.lerp(tw.from.radius, tw.to.radius, k),
      THREE.MathUtils.lerp(tw.from.phi, tw.to.phi, k),
      THREE.MathUtils.lerp(tw.from.theta, tw.to.theta, k),
    );
    this.controls.target.copy(target);
    this.camera.position.setFromSpherical(sph).add(target);
    if (tw.t >= 1) this.tween = null;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.atlas) this.relayout();
  }

  // ───────────────────────── Pointer ─────────────────────────

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
    this.pointer.inside = true;
    this.pointer.dirty = true;
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointer.down = true;
    this.pointer.downX = e.clientX;
    this.pointer.downY = e.clientY;
    this.pointer.downAt = performance.now();
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.pointer.down) return;
    this.pointer.down = false;
    const moved = Math.hypot(e.clientX - this.pointer.downX, e.clientY - this.pointer.downY);
    if (moved > TAP_SLOP || performance.now() - this.pointer.downAt > 650) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const hit = this.pick(e.clientX - rect.left, e.clientY - rect.top);
    this.events.onPick?.(hit);
  };

  private handlePointerLeave = () => {
    this.pointer.inside = false;
    this.pointer.down = false;
    this.setHovered(-1);
  };

  private setHovered(index: number) {
    if (index === this.hovered && index === -1) return;
    this.hovered = index;
    this.atlasMaterial.uniforms.uHover.value = index;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.events.onHover?.(index < 0 ? null : index, rect.left + this.pointer.x, rect.top + this.pointer.y);
  }

  private pick(x: number, y: number): number | null {
    if (!this.readyFlag) return null;
    const dpr = this.renderer.getPixelRatio();
    const size = this.renderer.getSize(new THREE.Vector2());
    this.camera.setViewOffset(size.x * dpr, size.y * dpr, Math.floor(x * dpr), Math.floor(y * dpr), 1, 1);
    this.renderer.setRenderTarget(this.pickTarget);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
    this.renderer.render(this.pickScene, this.camera);
    this.renderer.readRenderTargetPixels(this.pickTarget, 0, 0, 1, 1, this.pickPixel);
    this.renderer.setRenderTarget(null);
    this.camera.clearViewOffset();
    const [r, g, b] = this.pickPixel;
    const id = r + g * 256 + b * 65536 - 1;
    return id >= 0 && id < this.count ? id : null;
  }

  // ───────────────────────── Frame loop ─────────────────────────

  private loop = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.25);
    const now = this.clock.elapsedTime;
    const u = this.atlasMaterial.uniforms;
    u.uTime.value = now;

    this.stepTween(dt);
    this.controls.update();

    if (this.atlas) this.stepParts(dt, now);

    // Intro reveal and ambient layers.
    if (this.readyFlag) {
      const t = clamp01((now - this.revealStart) / 2.4);
      this.revealCur = -0.05 + easeOutCubic(t) * 2.0;
      if (t >= 1) this.revealCur = 99;
    }
    u.uReveal.value = this.revealCur;
    const hasFocus = this.selection.length > 0 && !this.isolate ? 1 : 0;
    this.focusCur = approach(this.focusCur, hasFocus, 5, dt);
    u.uFocus.value = this.focusCur;
    const ambient = this.readyFlag ? 1 - easeInOutCubic(this.explodeCur) : 0.4;
    const floorMat = this.floor.material.uniforms;
    floorMat.uOpacity.value = approach(floorMat.uOpacity.value, ambient * (this.isolate ? 0.35 : 1), 3, dt);
    const dustMat = this.dust.material.uniforms;
    dustMat.uOpacity.value = approach(dustMat.uOpacity.value, this.readyFlag ? 0.4 + ambient * 0.6 : 0.5, 2, dt);

    if (this.pointer.dirty && this.pointer.inside && !this.pointer.down && now - this.lastHoverPick > 0.05) {
      this.pointer.dirty = false;
      this.lastHoverPick = now;
      const hit = this.pick(this.pointer.x, this.pointer.y);
      this.setHovered(hit ?? -1);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private stepParts(dt: number, now: number) {
    this.explodeCur = approach(this.explodeCur, this.explodeTarget, 4.2, dt);
    if (Math.abs(this.explodeCur - this.explodeTarget) < 1e-4) this.explodeCur = this.explodeTarget;
    const ex = this.explodeCur;
    const K = 0.45;
    const off = this.offsetData;
    const cen = this.centerData;
    const visStep = dt / 0.32;
    for (let i = 0; i < this.count; i++) {
      // Visibility pop, staggered per piece.
      const vt = this.visTarget[i];
      let vc = this.visCur[i];
      if (vc !== vt && now >= this.visDelay[i]) {
        vc = vt > vc ? Math.min(vt, vc + visStep) : Math.max(vt, vc - visStep * 1.4);
        this.visCur[i] = vc;
      }
      // Slots glide when the inventory reflows.
      const sx = (this.slotCur[i * 2] = approach(this.slotCur[i * 2], this.slotTarget[i * 2], 6, dt));
      const sy = (this.slotCur[i * 2 + 1] = approach(this.slotCur[i * 2 + 1], this.slotTarget[i * 2 + 1], 6, dt));

      const local = clamp01(ex * (1 + K) - this.stagger[i] * K);
      const e = easeInOutCubic(local);
      const arc = Math.sin(local * Math.PI);
      const rx = this.rest[i * 3];
      const ry = this.rest[i * 3 + 1];
      const rz = this.rest[i * 3 + 2];
      off[i * 4] = (sx - rx) * e + rx * arc * 0.35;
      off[i * 4 + 1] = (BODY_CENTER.y + sy - ry) * e + arc * 0.06;
      off[i * 4 + 2] = -rz * e + arc * (0.35 + this.stagger[i] * 0.5);
      off[i * 4 + 3] = vc;

      const st = this.selTarget[i];
      const sc = this.selCur[i];
      cen[i * 4 + 3] = this.selCur[i] = Math.abs(st - sc) < 0.002 ? st : approach(sc, st, 7, dt);
    }
    this.offsetTex.needsUpdate = true;
    this.centerTex.needsUpdate = true;
  }
}

function pseudoRandom(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
