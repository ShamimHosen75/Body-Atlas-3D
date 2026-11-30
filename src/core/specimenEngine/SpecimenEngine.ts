import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Specimen, ViewId } from '../types';
import type { ViewerState } from '../viewerState';
import { visibleStructureIds } from '../viewerState';
import { explosionOffsets, type ExplodeNode, type Vec3 } from '../explosion';
import { bodyAxisFor, clipPlane, type BodyAxis } from '../clipping';
import { ENVIRONMENT_BY_ID, type EnvironmentPreset } from '../environments';
import { fetchModel } from '../modelLoader/fetchModel';
import { PROCEDURAL_BUILDERS } from '../procedural';
import { dustFragment, dustVertex, floorFragment, floorVertex } from '../../engine/shaders';

export type SpecimenEngineEvents = {
  /** fraction 0–1, or null while the size is unknown. */
  onProgress?: (fraction: number | null) => void;
  onLoaded?: (info: LoadedInfo) => void;
  onError?: (message: string, specimenId: string) => void;
  onHover?: (structureId: string | null, x: number, y: number) => void;
  onPick?: (structureId: string | null) => void;
  onMeasure?: (points: number, modelDistance: number | null) => void;
  onContextLost?: (lost: boolean) => void;
};

export type LoadedInfo = {
  specimenId: string;
  meshCount: number;
  triangles: number;
  /** Meshes in the file that no registry structure claims (shown with their raw identifier). */
  unmapped: string[];
  loadMs: number;
  clips: string[];
};

type MeshRecord = {
  mesh: THREE.Mesh;
  structureId: string;
  systemColor: THREE.Color;
  working: THREE.Material[];
  baseOpacity: number[];
  original: THREE.Material | THREE.Material[];
  restPosition: THREE.Vector3;
  restWorld: THREE.Vector3;
};

type Loaded = {
  specimen: Specimen;
  root: THREE.Group;
  records: MeshRecord[];
  byStructure: Map<string, MeshRecord[]>;
  structureIds: string[];
  explodeNodes: ExplodeNode[];
  center: THREE.Vector3;
  radius: number;
  box: THREE.Box3;
  /** Engine units per model unit (for measurement calibration). */
  normScale: number;
  mixer: THREE.AnimationMixer | null;
  clips: THREE.AnimationClip[];
  wire: Map<string, THREE.MeshBasicMaterial>;
  xray: Map<string, THREE.MeshBasicMaterial>;
};

const FOV = 34;
const ACCENT = new THREE.Color('#2dd4bf');
const VIEW_DIRS: Record<ViewId, THREE.Vector3> = {
  front: new THREE.Vector3(0, 0.08, 1),
  back: new THREE.Vector3(0, 0.08, -1),
  left: new THREE.Vector3(-1, 0.08, 0),
  right: new THREE.Vector3(1, 0.08, 0),
  top: new THREE.Vector3(0, 1, 0.0001),
  bottom: new THREE.Vector3(0, -1, 0.0001),
  iso: new THREE.Vector3(1, 0.7, 1),
};

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const sanitize = (name: string) => THREE.PropertyBinding.sanitizeNodeName(name);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const approach = (c: number, t: number, rate: number, dt: number) => c + (t - c) * (1 - Math.exp(-rate * dt));
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The universal viewer for GLB and procedural specimens. It is entirely driven by the specimen
 * manifest and a ViewerState: no species-specific code lives here.
 */
export class SpecimenEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private frame = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  private hemi = new THREE.HemisphereLight(0xffffff, 0x1a2233, 0.6);
  private key = new THREE.DirectionalLight(0xffffff, 2.2);
  private fill = new THREE.DirectionalLight(0xbfe9ff, 0.8);
  private rim = new THREE.DirectionalLight(0x7ff0d0, 1.2);
  private floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private env: EnvironmentPreset = ENVIRONMENT_BY_ID['dark-holographic'];

  private current: Loaded | null = null;
  private loadToken = 0;
  private abort: AbortController | null = null;
  private state: ViewerState | null = null;
  private body: BodyAxis = 'vertical';

  private clip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  private clipHelper: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private boxHelper: THREE.Box3Helper | null = null;
  private explodeCur = 0;
  private explodeTarget = 0;
  private explodeIntensity = 1;
  private reveal = 1;

  private tween: { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number; d: number } | null = null;
  private view: ViewId = 'iso';
  private pointer = { x: 0, y: 0, inside: false, dirty: false, down: false, downX: 0, downY: 0, downAt: 0 };
  private raycaster = new THREE.Raycaster();
  private lastHover = 0;
  private hovered: string | null = null;
  private measurePoints: THREE.Vector3[] = [];
  private measureGroup = new THREE.Group();
  private frameTimes: number[] = [];
  private lowPower = false;

  constructor(private container: HTMLElement, private events: SpecimenEngineEvents = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.targetPixelRatio());
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.localClippingEnabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.domElement.className = 'stage-canvas';
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 100);
    this.camera.position.set(3, 2, 3);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.75;
    this.controls.minDistance = 0.15;
    this.controls.maxDistance = 20;
    this.controls.autoRotateSpeed = 1.1;
    this.controls.addEventListener('start', () => (this.tween = null));

    this.key.position.set(2.5, 4, 3);
    this.fill.position.set(-3, 1.5, 2);
    this.rim.position.set(-1.5, 2.5, -3.5);
    this.scene.add(this.hemi, this.key, this.fill, this.rim, this.measureGroup);

    const time = { value: 0 };
    const accent = { value: new THREE.Vector3(ACCENT.r, ACCENT.g, ACCENT.b) };
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.ShaderMaterial({
        uniforms: { uTime: time, uOpacity: { value: 1 }, uAccent: accent, uAccent2: { value: new THREE.Vector3(0.51, 0.55, 0.97) } },
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -0.003;
    this.floor.renderOrder = -1;
    this.scene.add(this.floor);
    this.dust = this.createDust(time, accent);
    this.scene.add(this.dust);

    this.clipHelper = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.clipHelper.visible = false;
    this.clipHelper.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.7 })));
    this.scene.add(this.clipHelper);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointerleave', this.onPointerLeave);
    el.addEventListener('webglcontextlost', this.onContextLost);
    el.addEventListener('webglcontextrestored', this.onContextRestored);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.loop();
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __specimenEngine?: SpecimenEngine }).__specimenEngine = this;
  }

  // ───────────────────────── Loading ─────────────────────────

  /**
   * Loads a specimen. Older in-flight loads are aborted and their results discarded; the current
   * model stays on screen until the new one is ready, then it is swapped and its GPU resources
   * released.
   */
  async load(specimen: Specimen, state: ViewerState): Promise<void> {
    const token = ++this.loadToken;
    this.abort?.abort();
    const abort = (this.abort = new AbortController());
    const started = performance.now();
    this.events.onProgress?.(0);
    try {
      if (!specimen.model || specimen.status !== 'available') throw new Error('This specimen has no integrated model.');
      const colors = Object.fromEntries(specimen.structures.filter((s) => s.color).map((s) => [s.id, s.color!]));
      let object: THREE.Object3D;
      let clips: THREE.AnimationClip[] = [];
      if (specimen.model.format === 'glb') {
        const buffer = await fetchModel(specimen.model.path, abort.signal, (l, t) => this.events.onProgress?.(t ? l / t : null));
        if (token !== this.loadToken) return;
        const gltf = await gltfLoader.parseAsync(buffer, '');
        object = gltf.scene;
        clips = gltf.animations;
      } else if (specimen.model.format === 'procedural') {
        const build = PROCEDURAL_BUILDERS[specimen.model.path];
        if (!build) throw new Error(`No procedural generator named "${specimen.model.path}".`);
        object = build(colors);
        this.events.onProgress?.(1);
      } else {
        throw new Error(`Format ${specimen.model.format} is not handled by the specimen engine.`);
      }
      if (token !== this.loadToken || this.disposed) {
        disposeObject(object);
        return;
      }
      const loaded = this.prepare(specimen, object, clips);
      const previous = this.current;
      this.current = loaded;
      this.scene.add(loaded.root);
      if (previous) this.release(previous);
      this.body = bodyAxisFor(specimen.atlasId);
      this.setEnvironment(specimen.environment ?? 'dark-holographic');
      this.explodeCur = this.explodeTarget = 0;
      this.clearMeasure();
      // The UI may have changed state while the model downloaded; use the newest state.
      const latest = this.state?.specimenId === specimen.id ? this.state : state;
      this.state = null;
      this.apply(latest);
      this.reveal = reducedMotion() ? 1 : 0;
      this.view = specimen.defaultView ?? 'iso';
      this.flyToView(this.view, previous ? 1.1 : 0);
      const info: LoadedInfo = {
        specimenId: specimen.id,
        meshCount: loaded.records.length,
        triangles: loaded.records.reduce((n, r) => n + triangleCount(r.mesh.geometry), 0),
        unmapped: loaded.structureIds.filter((id) => id.startsWith('mesh:')).map((id) => id.slice(5)),
        loadMs: Math.round(performance.now() - started),
        clips: clips.map((c) => c.name),
      };
      this.events.onLoaded?.(info);
    } catch (error) {
      if (token !== this.loadToken || abort.signal.aborted) return;
      this.events.onError?.(error instanceof Error ? error.message : 'The model could not be loaded.', specimen.id);
    }
  }

  /** Normalises scale and position, maps meshes to structures and clones working materials. */
  private prepare(specimen: Specimen, object: THREE.Object3D, clips: THREE.AnimationClip[]): Loaded {
    const inner = new THREE.Group();
    inner.add(object);
    const rot = specimen.model?.rotation;
    if (rot) inner.rotation.set(...(rot.map((d) => THREE.MathUtils.degToRad(d)) as [number, number, number]));
    const root = new THREE.Group();
    root.add(inner);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner, true);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const normScale = 1 / Math.max(sphere.radius, 1e-9);
    inner.scale.setScalar(normScale);
    // Centre on the floor ring with the base resting on it.
    const size = box.getSize(new THREE.Vector3()).multiplyScalar(normScale);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(normScale);
    inner.position.set(-c.x, -c.y + size.y / 2, -c.z);
    root.updateMatrixWorld(true);

    const meshToStructure = new Map<string, string>();
    for (const st of specimen.structures) for (const m of st.meshNames) meshToStructure.set(sanitize(m), st.id);
    const systemColor = new Map(specimen.systems.map((s) => [s.id, new THREE.Color(s.color)]));
    const structureById = new Map(specimen.structures.map((s) => [s.id, s]));

    const records: MeshRecord[] = [];
    object.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      let structureId: string | undefined;
      for (let p: THREE.Object3D | null = mesh; p && p !== inner && !structureId; p = p.parent) {
        structureId = meshToStructure.get(sanitize(p.name)) ?? meshToStructure.get(p.name);
      }
      structureId ??= `mesh:${mesh.name || mesh.uuid.slice(0, 8)}`;
      const st = structureById.get(structureId);
      const original = mesh.material;
      const working = (Array.isArray(original) ? original : [original]).map((m) => {
        const w = m.clone();
        if (st?.color && 'color' in w) (w as THREE.MeshStandardMaterial).color = new THREE.Color(st.color);
        return w;
      });
      mesh.material = working.length === 1 ? working[0] : working;
      mesh.frustumCulled = !(mesh as THREE.SkinnedMesh).isSkinnedMesh;
      records.push({
        mesh,
        structureId,
        systemColor: systemColor.get(st?.systemId ?? '') ?? new THREE.Color('#94a3b8'),
        working,
        baseOpacity: working.map((w) => w.opacity),
        original,
        restPosition: mesh.position.clone(),
        restWorld: mesh.getWorldPosition(new THREE.Vector3()),
      });
    });

    const byStructure = new Map<string, MeshRecord[]>();
    for (const r of records) {
      const list = byStructure.get(r.structureId) ?? [];
      list.push(r);
      byStructure.set(r.structureId, list);
    }
    const structureIds = [...byStructure.keys()];
    const worldBox = new THREE.Box3().setFromObject(root, true);
    const center = worldBox.getCenter(new THREE.Vector3());
    const indexOf = new Map(structureIds.map((id, i) => [id, i]));
    const explodeNodes: ExplodeNode[] = structureIds.map((id) => {
      const b = new THREE.Box3();
      for (const r of byStructure.get(id)!) b.expandByObject(r.mesh, true);
      const parentId = structureById.get(id)?.parentId;
      return { center: b.getCenter(new THREE.Vector3()).toArray() as Vec3, parent: parentId ? (indexOf.get(parentId) ?? -1) : -1 };
    });

    const mixer = clips.length ? new THREE.AnimationMixer(object) : null;
    return {
      specimen,
      root,
      records,
      byStructure,
      structureIds,
      explodeNodes,
      center,
      radius: worldBox.getBoundingSphere(new THREE.Sphere()).radius,
      box: worldBox,
      normScale,
      mixer,
      clips,
      wire: new Map(),
      xray: new Map(),
    };
  }

  private release(l: Loaded) {
    l.mixer?.stopAllAction();
    this.scene.remove(l.root);
    for (const r of l.records) {
      for (const w of r.working) w.dispose();
      const originals = Array.isArray(r.original) ? r.original : [r.original];
      for (const m of originals) disposeMaterial(m);
    }
    l.wire.forEach((m) => m.dispose());
    l.xray.forEach((m) => m.dispose());
    disposeObject(l.root);
    if (this.boxHelper) {
      this.scene.remove(this.boxHelper);
      this.boxHelper.dispose();
      this.boxHelper = null;
    }
  }

  // ───────────────────────── State ─────────────────────────

  /** Applies a viewer state. Cheap enough to call on every change. */
  apply(state: ViewerState) {
    const l = this.current;
    const prev = this.state;
    this.state = state;
    if (!l || l.specimen.id !== state.specimenId) return;
    const visible = new Set(visibleStructureIds(l.specimen, state));
    const known = new Set(l.specimen.structures.map((s) => s.id));
    const systemOf = new Map(l.specimen.structures.map((s) => [s.id, s.systemId]));
    const focus = !!state.selected && !state.isolate;

    for (const r of l.records) {
      // Meshes with no registry entry stay visible unless everything is hidden by isolation.
      const isVisible = known.has(r.structureId) ? visible.has(r.structureId) : !state.isolate || state.selected === r.structureId;
      r.mesh.visible = isVisible;
      const selected = state.selected === r.structureId;
      const systemOpacity = state.opacity[systemOf.get(r.structureId) ?? ''] ?? 1;
      const dim = focus && !selected ? 0.28 : 1;
      let mats: THREE.Material[];
      if (state.mode === 'wireframe') {
        mats = [this.modeMaterial(l.wire, r, 'wire')];
      } else if (state.mode === 'xray') {
        mats = [this.modeMaterial(l.xray, r, 'xray')];
      } else {
        mats = r.working;
      }
      if (state.mode === 'original') {
        r.working.forEach((w, i) => {
          const opacity = r.baseOpacity[i] * systemOpacity * dim;
          w.opacity = opacity;
          w.transparent = opacity < 0.999 || r.baseOpacity[i] < 0.999 || (w as THREE.MeshPhysicalMaterial).transmission > 0;
          w.depthWrite = !w.transparent || r.baseOpacity[i] >= 0.999;
          const e = (w as THREE.MeshStandardMaterial).emissive;
          if (e) e.copy(selected ? ACCENT : new THREE.Color(0, 0, 0)).multiplyScalar(selected ? 0.35 : 0);
        });
      }
      r.mesh.material = mats.length === 1 ? mats[0] : mats;
      for (const m of mats) {
        m.clippingPlanes = state.clip.axis === 'none' ? null : [this.clip];
        m.clipShadows = false;
        if (m.userData.mode) {
          const basic = m as THREE.MeshBasicMaterial;
          basic.opacity = (m.userData.mode === 'xray' ? (selected ? 0.55 : 0.16) : selected ? 1 : 0.55) * systemOpacity * dim;
          basic.color.copy(selected ? ACCENT : r.systemColor);
        }
        m.needsUpdate = true;
      }
    }

    this.explodeTarget = state.explode / 100;

    if (state.clip.axis !== 'none') {
      const b = l.box;
      const p = clipPlane(state.clip.axis, this.body, state.clip.position, state.clip.inverted, b.min.toArray() as Vec3, b.max.toArray() as Vec3);
      this.clip.normal.set(...p.normal);
      this.clip.constant = p.constant;
      const size = b.getSize(new THREE.Vector3());
      const ctr = b.getCenter(new THREE.Vector3());
      const n = this.clip.normal.clone();
      const onPlane = ctr.clone().sub(n.clone().multiplyScalar(this.clip.distanceToPoint(ctr)));
      this.clipHelper.position.copy(onPlane);
      this.clipHelper.lookAt(onPlane.clone().add(n));
      const span = Math.max(size.x, size.y, size.z) * 1.15;
      this.clipHelper.scale.set(span, span, 1);
      this.clipHelper.visible = true;
    } else {
      this.clipHelper.visible = false;
    }

    if (state.boundingBox !== !!this.boxHelper) {
      if (state.boundingBox) {
        this.boxHelper = new THREE.Box3Helper(l.box.clone(), new THREE.Color('#f59e0b'));
        this.scene.add(this.boxHelper);
      } else if (this.boxHelper) {
        this.scene.remove(this.boxHelper);
        this.boxHelper.dispose();
        this.boxHelper = null;
      }
    }

    if (!state.measuring) this.clearMeasure();
    if (prev?.animation !== state.animation) this.playClip(state.animation);
    if (state.selected && state.selected !== prev?.selected && prev?.specimenId === state.specimenId) this.focusStructure(state.selected);
    if (prev && prev.isolate !== state.isolate && !state.isolate) this.flyToView(this.view, 0.9);
  }

  private modeMaterial(cache: Map<string, THREE.MeshBasicMaterial>, r: MeshRecord, mode: 'wire' | 'xray') {
    const key = r.mesh.uuid;
    let m = cache.get(key);
    if (!m) {
      m =
        mode === 'wire'
          ? new THREE.MeshBasicMaterial({ color: r.systemColor, wireframe: true, transparent: true, opacity: 0.55 })
          : new THREE.MeshBasicMaterial({ color: r.systemColor, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      m.userData.mode = mode;
      cache.set(key, m);
    }
    return m;
  }

  private playClip(name: string | null) {
    const l = this.current;
    if (!l?.mixer) return;
    l.mixer.stopAllAction();
    if (!name) return;
    const clip = l.clips.find((c) => c.name === name);
    if (clip) l.mixer.clipAction(clip).reset().fadeIn(0.25).play();
  }

  setExplodeIntensity(k: number) {
    this.explodeIntensity = Math.max(0.25, Math.min(2, k));
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on && !reducedMotion();
  }

  setView(view: ViewId) {
    this.view = view;
    this.flyToView(view, 1);
  }

  resetCamera() {
    this.flyToView(this.view, 1);
  }

  setEnvironment(id: EnvironmentPreset['id']) {
    const e = (this.env = ENVIRONMENT_BY_ID[id] ?? this.env);
    this.hemi.intensity = e.ambient;
    this.key.intensity = e.key;
    this.key.color.set(e.keyColor);
    this.fill.color.set(e.fillColor);
    this.rim.color.set(e.rimColor);
    this.floor.visible = e.floor;
    this.dust.visible = e.particles && !this.lowPower && !reducedMotion();
    this.scene.fog = e.fog ? new THREE.FogExp2(e.fog.color, e.fog.density) : null;
  }

  /** Model-space distance between the two measurement points, or null. */
  measuredDistance(): number | null {
    const l = this.current;
    if (!l || this.measurePoints.length < 2) return null;
    return this.measurePoints[0].distanceTo(this.measurePoints[1]) / l.normScale;
  }

  structureScreenPosition(id: string) {
    const recs = this.current?.byStructure.get(id);
    if (!recs) return null;
    const b = new THREE.Box3();
    for (const r of recs) b.expandByObject(r.mesh, true);
    const p = b.getCenter(new THREE.Vector3()).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
  }

  dispose() {
    this.disposed = true;
    this.abort?.abort();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('pointerleave', this.onPointerLeave);
    el.removeEventListener('webglcontextlost', this.onContextLost);
    el.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.current) this.release(this.current);
    this.current = null;
    this.clearMeasure();
    disposeObject(this.scene);
    this.controls.dispose();
    this.renderer.dispose();
    el.remove();
  }

  // ───────────────────────── Camera ─────────────────────────

  private fitDistance(radius: number) {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = Math.max(this.camera.aspect, 0.3);
    const byV = radius / tan;
    const byH = radius / (tan * aspect);
    // The top bar and tool dock cover roughly a third of the height, so leave room for them.
    return Math.max(byV * 1.45, byH * 1.25) * (this.camera.aspect < 0.8 ? 1.15 : 1);
  }

  private flyToView(view: ViewId, duration: number) {
    const l = this.current;
    if (!l) return;
    const distance = this.fitDistance(l.radius);
    // Lift the specimen so the bottom tool dock never covers it.
    const lift = distance * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (this.camera.aspect < 0.8 ? 0.22 : 0.2);
    const target = l.center.clone().setY(l.center.y - lift);
    const dir = VIEW_DIRS[view].clone().normalize();
    const pos = target.clone().add(dir.multiplyScalar(distance));
    this.flyTo(pos, target, duration);
  }

  private focusStructure(id: string) {
    const recs = this.current?.byStructure.get(id);
    if (!recs) return;
    const b = new THREE.Box3();
    for (const r of recs) b.expandByObject(r.mesh, true);
    if (b.isEmpty()) return;
    const s = b.getBoundingSphere(new THREE.Sphere());
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const dist = Math.max(this.fitDistance(Math.max(s.radius, 0.08)) * 1.3, 0.4);
    this.flyTo(s.center.clone().add(dir.multiplyScalar(dist)), s.center, 1);
  }

  private flyTo(pos: THREE.Vector3, target: THREE.Vector3, duration: number) {
    if (duration <= 0 || reducedMotion()) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.tween = null;
      return;
    }
    this.tween = { from: this.camera.position.clone(), to: pos, fromT: this.controls.target.clone(), toT: target.clone(), t: 0, d: duration };
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private targetPixelRatio() {
    const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    return Math.min(window.devicePixelRatio || 1, this.lowPower ? 1 : coarse ? 1.5 : 1.75);
  }

  // ───────────────────────── Pointer ─────────────────────────

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
    this.pointer.inside = true;
    this.pointer.dirty = true;
  };

  private onPointerDown = (e: PointerEvent) => {
    Object.assign(this.pointer, { down: true, downX: e.clientX, downY: e.clientY, downAt: performance.now() });
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointer.down) return;
    this.pointer.down = false;
    if (Math.hypot(e.clientX - this.pointer.downX, e.clientY - this.pointer.downY) > 6 || performance.now() - this.pointer.downAt > 650) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const hit = this.raycast(e.clientX - rect.left, e.clientY - rect.top);
    if (this.state?.measuring) {
      if (hit) this.addMeasurePoint(hit.point);
      return;
    }
    this.events.onPick?.(hit?.structureId ?? null);
  };

  private onPointerLeave = () => {
    this.pointer.inside = false;
    this.pointer.down = false;
    if (this.hovered !== null) {
      this.hovered = null;
      this.events.onHover?.(null, 0, 0);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frame);
    this.events.onContextLost?.(true);
  };

  private onContextRestored = () => {
    this.events.onContextLost?.(false);
    const l = this.current;
    const state = this.state;
    // GPU resources are gone; rebuild the specimen from cached bytes.
    if (l && state) {
      this.current = null;
      this.scene.remove(l.root);
      void this.load(l.specimen, state);
    }
    this.loop();
  };

  private raycast(x: number, y: number): { structureId: string; point: THREE.Vector3 } | null {
    const l = this.current;
    if (!l) return null;
    const ndc = new THREE.Vector2((x / this.container.clientWidth) * 2 - 1, -(y / this.container.clientHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = l.records.filter((r) => r.mesh.visible).map((r) => r.mesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    const clipping = this.state && this.state.clip.axis !== 'none';
    for (const h of hits) {
      if (clipping && this.clip.distanceToPoint(h.point) < 0) continue;
      const rec = l.records.find((r) => r.mesh === h.object);
      if (rec) return { structureId: rec.structureId, point: h.point.clone() };
    }
    return null;
  }

  private addMeasurePoint(p: THREE.Vector3) {
    if (this.measurePoints.length >= 2) this.clearMeasure();
    this.measurePoints.push(p);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: '#f59e0b', depthTest: false }));
    dot.position.copy(p);
    dot.renderOrder = 10;
    this.measureGroup.add(dot);
    if (this.measurePoints.length === 2) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(this.measurePoints),
        new THREE.LineBasicMaterial({ color: '#f59e0b', depthTest: false }),
      );
      line.renderOrder = 10;
      this.measureGroup.add(line);
    }
    this.events.onMeasure?.(this.measurePoints.length, this.measuredDistance());
  }

  private clearMeasure() {
    if (!this.measurePoints.length) return;
    this.measurePoints = [];
    disposeObject(this.measureGroup);
    this.measureGroup.clear();
    this.events.onMeasure?.(0, null);
  }

  private createDust(time: { value: number }, accent: { value: THREE.Vector3 }) {
    const count = matchMedia('(pointer: coarse)').matches ? 160 : 320;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    let s = 1;
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < count; i++) {
      const r = 0.6 + Math.sqrt(rand()) * 1.8;
      const a = rand() * Math.PI * 2;
      pos.set([Math.cos(a) * r, rand() * 2.6, Math.sin(a) * r], i * 3);
      seed[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: time, uAccent: accent, uOpacity: { value: 0.7 }, uPixelRatio: { value: this.renderer.getPixelRatio() } },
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

  // ───────────────────────── Frame loop ─────────────────────────

  private loop = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.25);
    const now = this.clock.elapsedTime;
    this.floor.material.uniforms.uTime.value = now;
    this.trackPerformance(dt);

    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.d);
      const k = easeInOut(tw.t);
      this.camera.position.lerpVectors(tw.from, tw.to, k);
      this.controls.target.lerpVectors(tw.fromT, tw.toT, k);
      if (tw.t >= 1) this.tween = null;
    }
    this.controls.update();

    const l = this.current;
    if (l) {
      l.mixer?.update(dt);
      if (this.reveal < 1) {
        this.reveal = Math.min(1, this.reveal + dt / 0.6);
        const k = easeInOut(this.reveal);
        l.root.scale.setScalar(0.94 + 0.06 * k);
      }
      if (Math.abs(this.explodeCur - this.explodeTarget) > 1e-4) {
        this.explodeCur = approach(this.explodeCur, this.explodeTarget, 5, dt);
        if (Math.abs(this.explodeCur - this.explodeTarget) < 1e-3) this.explodeCur = this.explodeTarget;
        this.applyExplode(l);
      }
    }

    if (this.pointer.dirty && this.pointer.inside && !this.pointer.down && now - this.lastHover > 0.06) {
      this.pointer.dirty = false;
      this.lastHover = now;
      const hit = this.raycast(this.pointer.x, this.pointer.y);
      const id = hit?.structureId ?? null;
      if (id !== this.hovered || id) {
        this.hovered = id;
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.events.onHover?.(id, rect.left + this.pointer.x, rect.top + this.pointer.y);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };

  private applyExplode(l: Loaded) {
    const offsets = explosionOffsets(l.explodeNodes, l.center.toArray() as Vec3, l.radius, this.explodeCur, this.explodeIntensity);
    const world = new THREE.Vector3();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    l.structureIds.forEach((id, i) => {
      const o = offsets[i];
      for (const r of l.byStructure.get(id)!) {
        const parent = r.mesh.parent!;
        world.copy(r.restWorld);
        a.copy(world);
        parent.worldToLocal(a);
        b.copy(world).add(new THREE.Vector3(o[0], o[1], o[2]));
        parent.worldToLocal(b);
        r.mesh.position.copy(r.restPosition).add(b.sub(a));
      }
    });
  }

  private trackPerformance(dt: number) {
    if (this.lowPower) return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 120) return;
    const avg = this.frameTimes.reduce((x, y) => x + y, 0) / this.frameTimes.length;
    this.frameTimes = [];
    // Sustained < ~22 fps: drop resolution and ambient particles.
    if (avg > 0.045) {
      this.lowPower = true;
      this.renderer.setPixelRatio(this.targetPixelRatio());
      this.dust.visible = false;
    }
  }
}

function triangleCount(g: THREE.BufferGeometry) {
  return Math.round((g.index ? g.index.count : g.attributes.position.count) / 3);
}

function disposeMaterial(m: THREE.Material) {
  for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
  m.dispose();
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (mat) (Array.isArray(mat) ? mat : [mat]).forEach(disposeMaterial);
  });
}
