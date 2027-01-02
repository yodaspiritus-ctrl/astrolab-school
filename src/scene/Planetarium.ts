import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { bodies, type BodyId, type CelestialBody, type ViewId } from '../data/bodies';
import {
  TAU,
  degToRad,
  visualOrbitPeriodSeconds,
  visualSpinRadiansPerSecond,
} from '../domain/motion';
import {
  realOrbitAngularSpeed,
  realSpinAngularSpeed,
  type TimeMode,
} from '../domain/time';
import { getLocalizedBodyName } from '../i18n/content';
import { t } from '../i18n/translate';
import { createStarField, type StarField } from './starfield';
import {
  createNearbyConstellations,
  type NearbyConstellationDebugState,
  type NearbyConstellations,
} from './nearbyConstellations';
import { createSunGlow } from './sunGlow';
import {
  createDeepSkyObjects,
  type DeepSkyObjectDebugState,
  type DeepSkyObjects,
} from './deepSkyObjects';

interface PlanetariumOptions {
  reducedMotion: boolean;
  onPickBody: (id: BodyId) => void;
  onPickConstellation?: (id: string | null) => void;
  onPickDeepSky?: (id: string | null) => void;
  onPhotoModeRequest?: () => void;
}

interface BodyView {
  body: CelestialBody;
  anchor: THREE.Object3D;
  mesh: THREE.Mesh;
  label: CSS2DObject;
  orbitLine: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial> | null;
  orbitMaterial: THREE.LineBasicMaterial | null;
  extentRadius: number;
}

interface CameraTransition {
  viewId: ViewId;
  startedAt: number;
  duration: number;
  fromCamera: THREE.Vector3;
  fromTarget: THREE.Vector3;
}

interface FocusPose {
  camera: THREE.Vector3;
  target: THREE.Vector3;
}

const RING_INNER_RADIUS = 1.25;
const RING_OUTER_RADIUS = 2.3;
const ORBIT_DEFAULT_OPACITY = 0.2;
const ORBIT_SELECTED_OPACITY = 0.62;
const OVERVIEW_ELEVATION_DEG = 24;
/**
 * The near-star shell is turned so the Big Dipper sits above the default
 * Solar System view instead of directly behind the Sun. Relative directions
 * inside the sky stay exact; only the whole shell's orientation is chosen.
 */
const NEARBY_SKY_FRAMING_TILT_DEG = 16;

function textureUrl(fileName: string): string {
  return `${import.meta.env.BASE_URL}textures/${fileName}`;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function pointToSegmentDistance(
  pointX: number,
  pointY: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): number {
  const dx = endX - startX;
  const dy = endY - startY;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(pointX - startX, pointY - startY);
  const progress = Math.max(
    0,
    Math.min(1, ((pointX - startX) * dx + (pointY - startY) * dy) / lengthSquared),
  );
  return Math.hypot(
    pointX - (startX + progress * dx),
    pointY - (startY + progress * dy),
  );
}

function forEachMaterial(
  material: THREE.Material | THREE.Material[],
  callback: (value: THREE.Material) => void,
): void {
  if (Array.isArray(material)) {
    material.forEach(callback);
  } else {
    callback(material);
  }
}

/**
 * The interactive Solar System scene. It owns Three.js resources, animation,
 * camera choreography, labels, and direct pointer picking. UI state is managed
 * by the caller; this class reports picks through `onPickBody`.
 */
export class Planetarium {
  private readonly container: HTMLElement;
  private readonly options: PlanetariumOptions;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 0.08, 450);
  private renderer!: THREE.WebGLRenderer;
  private labelRenderer!: CSS2DRenderer;
  private controls!: OrbitControls;
  private starField!: StarField;
  private constellations!: NearbyConstellations;
  private deepSkyObjects!: DeepSkyObjects;
  private hoveredConstellation: string | null = null;
  private hoveredDeepSky: string | null = null;
  private photoMode = false;
  private readonly loader = new THREE.TextureLoader();
  private readonly bodyViews = new Map<BodyId, BodyView>();
  private readonly worldPositions = new Map<BodyId, THREE.Vector3>();
  private readonly cleanup: Array<() => void> = [];
  private resizeObserver: ResizeObserver | null = null;
  private animationFrame: number | null = null;
  private transition: CameraTransition | null = null;
  private followingId: BodyId | null = null;
  private followingPosition = new THREE.Vector3();
  private selectedId: ViewId = 'overview';
  private elapsedSeconds = 0;
  private lastFrameTime: number | null = null;
  private photoZoomCheckUntil = 0;
  private running: boolean;
  private pointerStart: { x: number; y: number; id: number } | null = null;
  private destroyed = false;
  private active = true;
  private timeMode: TimeMode = 'simulation';
  private readonly orbitAngles = new Map<BodyId, number>();
  private readonly spinAngles = new Map<BodyId, number>();
  private readonly labelLayout = new Map<BodyId, { x: number; y: number; w: number; h: number }>();
  private width = 1;
  private height = 1;
  private readonly projection = new THREE.Vector3();
  private readonly cameraDirection = new THREE.Vector3();
  private readonly toPoint = new THREE.Vector3();

  constructor(container: HTMLElement, options: PlanetariumOptions) {
    this.container = container;
    this.options = options;
    this.running = !options.reducedMotion;
  }

  async init(): Promise<void> {
    this.setupRenderer();
    this.setupScene();
    await this.loadTextures();
    this.buildBodies();
    this.initializePhases();
    this.setupControls();
    this.bindEvents();
    this.resize();
    this.applyOverviewPoseImmediately();
    this.updateBodies(0);
    this.renderFrame();
    this.startLoop();
  }

  /** Change the active body and animate the camera toward the best view. */
  setSelected(viewId: ViewId): void {
    this.selectedId = viewId;
    this.updateOrbitHighlights();
    const now = performance.now();
    this.transition = {
      viewId,
      startedAt: now,
      duration: this.options.reducedMotion ? 0 : 1150,
      fromCamera: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
    };
    this.followingId = null;
    this.controls.enabled = false;
  }

  /** Pause or resume orbital and axial motion. Camera interaction stays live. */
  setRunning(running: boolean): void {
    this.running = running;
  }

  /** Switch the time scale without jumping to a different orbital phase. */
  setTimeMode(mode: TimeMode): void {
    this.timeMode = mode;
  }

  /** Show or hide the 3D planetarium and stop its render loop while hidden. */
  setActive(active: boolean): void {
    if (this.destroyed || this.active === active) return;
    this.active = active;
    this.renderer.domElement.hidden = !active;
    this.labelRenderer.domElement.hidden = !active;
    if (active) {
      this.resize();
      this.startLoop();
    } else {
      this.setHoveredConstellation(null);
      this.setHoveredDeepSky(null);
      this.stopLoop();
    }
  }

  /** Photo mode keeps the sky calm: no constellation hover labels. */
  setPhotoMode(active: boolean): void {
    this.photoMode = active;
    if (active) {
      this.setHoveredConstellation(null);
      this.setHoveredDeepSky(null);
    }
    // Photo mode is the realistic view: the schematic planet and Moon orbit
    // lines disappear together with the interface and the constellation lines.
    this.setOrbitLinesVisible(!active);
    this.constellations?.setPhotoMode(active);
    this.deepSkyObjects?.setPhotoMode(active);
  }

  private setOrbitLinesVisible(visible: boolean): void {
    for (const view of this.bodyViews.values()) {
      if (view.orbitLine) view.orbitLine.visible = visible;
    }
  }

  /** Keep a clicked constellation highlighted while its info panel is open. */
  setPinnedConstellation(id: string | null): void {
    this.constellations?.setPinned(id);
  }

  /** Keep a clicked nebula pinned while its fact card is open. */
  setPinnedDeepSky(id: string | null): void {
    this.deepSkyObjects?.setPinned(this.photoMode ? null : id);
  }

  isRunning(): boolean {
    return this.running;
  }

  isReducedMotion(): boolean {
    return this.options.reducedMotion;
  }

  dispose(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopLoop();
    this.resizeObserver?.disconnect();
    this.cleanup.forEach((remove) => remove());
    this.cleanup.length = 0;
    this.scene.traverse((object) => {
      const withGeometry = object as THREE.Object3D & { geometry?: THREE.BufferGeometry };
      withGeometry.geometry?.dispose();
      const withMaterial = object as THREE.Object3D & {
        material?: THREE.Material | THREE.Material[];
      };
      if (withMaterial.material) {
        forEachMaterial(withMaterial.material, (material) => material.dispose());
      }
    });
    this.controls?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.labelRenderer?.domElement.remove();
  }

  private setupRenderer(): void {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.className = 'planetarium-canvas';
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      t('planetarium.aria'),
    );
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute(
      'aria-keyshortcuts',
      'ArrowLeft ArrowRight ArrowUp ArrowDown + -',
    );
    this.container.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'label-layer';
    this.labelRenderer.domElement.setAttribute('aria-hidden', 'true');
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.inset = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.labelRenderer.domElement);
  }

  private setupScene(): void {
    this.scene.background = new THREE.Color('#02040c');
    this.camera.position.set(0, 15, 34);
    this.scene.add(this.camera);

    this.starField = createStarField(Math.min(window.devicePixelRatio || 1, 2));
    this.scene.add(this.starField.group);
    const framingDirection = this.getNearbySkyFramingDirection();
    this.constellations = createNearbyConstellations({
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      reducedMotion: this.options.reducedMotion,
      framingDirection,
    });
    this.scene.add(this.constellations.group);
    this.deepSkyObjects = createDeepSkyObjects({
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      reducedMotion: this.options.reducedMotion,
      framingDirection,
    });
    this.scene.add(this.deepSkyObjects.group);

    // A gentle ambient fill keeps the night sides readable in a classroom,
    // while the Sun remains the dominant light source.
    const ambient = new THREE.AmbientLight(0x7287ba, 0.58);
    this.scene.add(ambient);
    const sunlight = new THREE.PointLight(0xfff1de, 3.2, 0, 0);
    sunlight.name = 'Sunlight';
    this.scene.add(sunlight);
  }

  private async loadTextures(): Promise<void> {
    const names = new Set<string>(['saturn-ring.png']);
    bodies.forEach((body) => names.add(body.texture));
    const entries = await Promise.all(
      [...names].map(async (name) => {
        const texture = await this.loader.loadAsync(textureUrl(name));
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        texture.needsUpdate = true;
        return [name, texture] as const;
      }),
    );
    for (const [name, texture] of entries) {
      this.textures.set(name, texture);
    }
  }

  private readonly textures = new Map<string, THREE.Texture>();

  private buildBodies(): void {
    const sun = bodies.find((body) => body.id === 'sun');
    if (!sun) throw new Error('Sun definition is missing');

    const sunAnchor = new THREE.Group();
    sunAnchor.name = 'Sun anchor';
    this.scene.add(sunAnchor);
    const sunView = this.createBodyView(sun, sunAnchor, null, sun.visual.radius);
    this.bodyViews.set('sun', sunView);
    sunAnchor.add(createSunGlow());

    for (const body of bodies) {
      if (body.kind !== 'planet' || body.parentId !== 'sun') continue;
      if (body.visual.orbitRadius === null) {
        throw new Error(`Orbit radius for ${body.id} is missing`);
      }

      const plane = new THREE.Group();
      plane.name = `${body.name} orbital plane`;
      plane.rotation.x = degToRad(body.orbitalInclinationDeg);
      this.scene.add(plane);

      const anchor = new THREE.Group();
      anchor.name = `${body.name} anchor`;
      plane.add(anchor);

      const orbitMaterial = new THREE.LineBasicMaterial({
        color: new THREE.Color(body.accent),
        transparent: true,
        opacity: ORBIT_DEFAULT_OPACITY,
        depthWrite: false,
        toneMapped: false,
      });
      const orbitLine = this.createOrbitLoop(body.visual.orbitRadius, orbitMaterial);
      plane.add(orbitLine);

      let extentRadius = body.visual.radius;
      if (body.id === 'saturn') {
        extentRadius = RING_OUTER_RADIUS * body.visual.radius;
      }

      const view = this.createBodyView(body, anchor, orbitLine, extentRadius, orbitMaterial);
      this.bodyViews.set(body.id, view);

      if (body.id === 'earth') {
        this.buildMoonSystem(anchor);
      }
    }

    // Saturn's ring system uses a radial alpha texture, mapped along the ring
    // rather than across the longitude/latitude grid of the planet sphere.
    const saturn = this.bodyViews.get('saturn');
    if (saturn) {
      const ringTexture = this.textures.get('saturn-ring.png');
      if (!ringTexture) throw new Error('Saturn ring texture did not load');
      const ringGeometry = new THREE.RingGeometry(
        RING_INNER_RADIUS * saturn.body.visual.radius,
        RING_OUTER_RADIUS * saturn.body.visual.radius,
        192,
        1,
      );
      const positions = ringGeometry.getAttribute('position');
      const uvs = ringGeometry.getAttribute('uv');
      const inner = RING_INNER_RADIUS * saturn.body.visual.radius;
      const outer = RING_OUTER_RADIUS * saturn.body.visual.radius;
      for (let index = 0; index < positions.count; index += 1) {
        const x = positions.getX(index);
        const y = positions.getY(index);
        const radius = Math.sqrt(x * x + y * y);
        uvs.setXY(index, THREE.MathUtils.clamp((radius - inner) / (outer - inner), 0, 1), 0.5);
      }
      uvs.needsUpdate = true;
      const ringMaterial = new THREE.MeshBasicMaterial({
        map: ringTexture,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
        alphaTest: 0.01,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.name = 'Saturn rings';
      ring.rotation.x = -Math.PI / 2;
      // `tilt` sits below the mesh's anchor, but above the orbital anchor.
      const saturnAnchor = saturn.anchor;
      const tilt = saturnAnchor.children.find(
        (child) => child instanceof THREE.Group && child.name === 'Saturn axial tilt',
      );
      (tilt ?? saturnAnchor).add(ring);
    }
  }

  private buildMoonSystem(earthAnchor: THREE.Object3D): void {
    const moon = bodies.find((body) => body.id === 'moon');
    if (!moon) throw new Error('Moon definition is missing');
    if (moon.visual.orbitRadius === null) throw new Error('Moon orbit radius is missing');

    const moonPlane = new THREE.Group();
    moonPlane.name = 'Moon orbital plane';
    moonPlane.rotation.x = degToRad(moon.orbitalInclinationDeg);
    earthAnchor.add(moonPlane);

    const anchor = new THREE.Group();
    anchor.name = 'Moon anchor';
    moonPlane.add(anchor);

    const orbitMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(moon.accent),
      transparent: true,
      opacity: ORBIT_DEFAULT_OPACITY,
      depthWrite: false,
      toneMapped: false,
    });
    const orbitLine = this.createOrbitLoop(moon.visual.orbitRadius, orbitMaterial);
    moonPlane.add(orbitLine);

    const view = this.createBodyView(
      moon,
      anchor,
      orbitLine,
      moon.visual.radius,
      orbitMaterial,
    );
    this.bodyViews.set('moon', view);
  }

  private createBodyView(
    body: CelestialBody,
    anchor: THREE.Object3D,
    orbitLine: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial> | null,
    extentRadius: number,
    orbitMaterial: THREE.LineBasicMaterial | null = null,
  ): BodyView {
    const texture = this.textures.get(body.texture);
    if (!texture) throw new Error(`Texture for ${body.id} did not load`);

    const geometry = new THREE.SphereGeometry(body.visual.radius, 48, 32);
    let material: THREE.Material;
    if (body.kind === 'star') {
      material = new THREE.MeshBasicMaterial({
        map: texture,
        toneMapped: false,
      });
    } else {
      material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: body.id === 'earth' ? 0.78 : 0.92,
        metalness: 0,
      });
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${body.name} surface`;

    const tilt = new THREE.Group();
    tilt.name = `${body.name} axial tilt`;
    tilt.rotation.z = degToRad(body.axialTiltDeg ?? 0);
    tilt.add(mesh);
    anchor.add(tilt);

    const labelElement = document.createElement('span');
    labelElement.className = 'world-label';
    labelElement.textContent = getLocalizedBodyName(body.id);
    labelElement.style.setProperty('--world-accent', body.accent);
    const label = new CSS2DObject(labelElement);
    label.position.set(0, extentRadius + 0.28, 0);
    label.center.set(0.5, 1);
    anchor.add(label);

    return { body, anchor, mesh, label, orbitLine, orbitMaterial, extentRadius };
  }

  private createOrbitLoop(
    radius: number,
    material: THREE.LineBasicMaterial,
  ): THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial> {
    const points: THREE.Vector3[] = [];
    const segments = 160;
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * TAU;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return new THREE.LineLoop(geometry, material);
  }

  private setupControls(): void {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.55;
    this.controls.zoomSpeed = 0.8;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 220;
    this.controls.minPolarAngle = 0.05;
    this.controls.maxPolarAngle = Math.PI - 0.05;
    this.controls.target.set(0, 0, 0);
    this.controls.update();
    this.renderer.domElement.addEventListener('wheel', this.onWheelForPhoto, {
      passive: true,
    });
    this.cleanup.push(() =>
      this.renderer.domElement.removeEventListener('wheel', this.onWheelForPhoto),
    );
  }

  /** Remember a wheel zoom-out so the next frame can check the max distance. */
  private readonly onWheelForPhoto = (event: WheelEvent): void => {
    if (!this.controls.enabled || event.ctrlKey || event.metaKey) return;
    if (event.deltaY > 0) {
      this.photoZoomCheckUntil = performance.now() + 600;
    } else if (event.deltaY < 0) {
      this.photoZoomCheckUntil = 0;
    }
  };

  private checkPhotoZoomOut(now: number): void {
    if (this.photoZoomCheckUntil === 0) return;
    if (now > this.photoZoomCheckUntil) {
      this.photoZoomCheckUntil = 0;
      return;
    }
    if (
      this.controls.enabled &&
      this.controls.getDistance() >= this.controls.maxDistance - 0.01
    ) {
      this.photoZoomCheckUntil = 0;
      this.options.onPhotoModeRequest?.();
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    const onPointerDown = (event: PointerEvent) => {
      this.setHoveredConstellation(null);
      this.setHoveredDeepSky(null);
      this.pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
      canvas.style.cursor = 'grabbing';
    };
    const onPointerUp = (event: PointerEvent) => {
      canvas.style.cursor = 'grab';
      const start = this.pointerStart;
      this.pointerStart = null;
      if (!start || start.id !== event.pointerId) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 6) return;
      const picked = this.pickBody(event.clientX, event.clientY, event.pointerType);
      if (picked) {
        this.options.onPickBody(picked);
        return;
      }
      if (this.photoMode) return;
      const sky = this.resolveSkyPick(
        event.clientX,
        event.clientY,
        event.pointerType,
      );
      const deepSky = sky.deepSky;
      const constellation = sky.constellation;
      if (event.pointerType === 'touch' || !constellation) {
        this.setHoveredConstellation(null);
      }
      if (event.pointerType === 'touch' || !deepSky) {
        this.setHoveredDeepSky(null);
      }
      this.options.onPickDeepSky?.(deepSky);
      this.options.onPickConstellation?.(constellation);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      const picked = this.pickBody(event.clientX, event.clientY, event.pointerType);
      canvas.style.cursor = picked ? 'pointer' : 'grab';
      if (this.photoMode) return;
      if (picked) {
        this.setHoveredConstellation(null);
        this.setHoveredDeepSky(null);
        return;
      }
      const sky = this.resolveSkyPick(
        event.clientX,
        event.clientY,
        event.pointerType,
      );
      if (sky.deepSky || sky.constellation) {
        this.setHoveredDeepSky(sky.deepSky);
        this.setHoveredConstellation(sky.constellation);
        canvas.style.cursor = 'pointer';
        return;
      }
      this.setHoveredDeepSky(null);
      this.setHoveredConstellation(null);
      canvas.style.cursor = 'grab';
    };
    const onPointerCancel = () => {
      this.pointerStart = null;
      canvas.style.cursor = 'grab';
    };
    const onPointerLeave = (event: PointerEvent) => {
      // A touch pointer leaves the canvas right after its tap. Keep the
      // tapped constellation named until the next tap; only a mouse leaving
      // the canvas should clear a hover.
      if (event.pointerType !== 'mouse') return;
      this.pointerStart = null;
      canvas.style.cursor = 'grab';
      this.setHoveredConstellation(null);
      this.setHoveredDeepSky(null);
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      canvas.dispatchEvent(new CustomEvent('astrolab:context-lost', { bubbles: true }));
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (this.transition) return;
      let theta = 0;
      let phi = 0;
      let zoom = 1;
      switch (event.key) {
        case 'ArrowLeft':
          theta = -0.12;
          break;
        case 'ArrowRight':
          theta = 0.12;
          break;
        case 'ArrowUp':
          phi = -0.1;
          break;
        case 'ArrowDown':
          phi = 0.1;
          break;
        case '+':
        case '=':
          zoom = 0.88;
          break;
        case '-':
        case '_':
          zoom = 1.14;
          break;
        default:
          return;
      }
      event.preventDefault();
      this.orbitCamera(theta, phi, zoom);
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('keydown', onKeyDown);
    this.cleanup.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('keydown', onKeyDown);
    });

    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    this.cleanup.push(() => window.removeEventListener('resize', onResize));
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private resize(): void {
    if (this.destroyed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.labelRenderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private orbitCamera(thetaDelta: number, phiDelta: number, zoom: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += thetaDelta;
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi + phiDelta,
      this.controls.minPolarAngle,
      this.controls.maxPolarAngle,
    );
    spherical.radius = THREE.MathUtils.clamp(
      spherical.radius * zoom,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  private animate = (now: number): void => {
    if (this.destroyed) return;
    if (!this.active) {
      this.animationFrame = null;
      return;
    }
    this.animationFrame = requestAnimationFrame(this.animate);
    const delta =
      this.lastFrameTime === null
        ? 0
        : Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;
    if (this.running) {
      this.elapsedSeconds += delta;
    }
    this.starField.update(this.running ? delta : 0, this.camera);
    this.constellations.update(delta, this.running);
    this.deepSkyObjects.update(delta, this.running);
    this.updateBodies(this.running ? delta : 0);
    this.updateCamera(now);
    this.checkPhotoZoomOut(now);
    this.renderFrame();
  };

  private startLoop(): void {
    if (this.animationFrame !== null || this.destroyed || !this.active) return;
    this.lastFrameTime = null;
    this.animationFrame = requestAnimationFrame(this.animate);
  }

  private stopLoop(): void {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  private initializePhases(): void {
    for (const body of bodies) {
      this.orbitAngles.set(body.id, degToRad(body.visual.orbitStartAngleDeg));
      this.spinAngles.set(body.id, 0);
    }
  }

  private updateBodies(deltaSeconds: number): void {
    for (const body of bodies) {
      const view = this.bodyViews.get(body.id);
      if (!view) continue;
      const orbitRadius = body.visual.orbitRadius;
      let angle =
        this.orbitAngles.get(body.id) ?? degToRad(body.visual.orbitStartAngleDeg);

      if (orbitRadius !== null && body.orbitalPeriodDays !== null) {
        const angularSpeed =
          this.timeMode === 'real'
            ? realOrbitAngularSpeed(body.orbitalPeriodDays)
            : TAU / visualOrbitPeriodSeconds(body.orbitalPeriodDays);
        angle += angularSpeed * deltaSeconds;
        this.orbitAngles.set(body.id, angle);
        view.anchor.position.set(
          Math.cos(angle) * orbitRadius,
          0,
          Math.sin(angle) * orbitRadius,
        );
      }

      if (body.id === 'moon') {
        // Tidally locked: the Moon turns once per orbit, so its near side
        // keeps facing Earth while the pair travels around the Sun.
        view.mesh.rotation.y = angle + Math.PI / 2;
      } else if (body.rotationPeriodHours !== null) {
        const spinSpeed =
          this.timeMode === 'real'
            ? realSpinAngularSpeed(body.rotationPeriodHours)
            : visualSpinRadiansPerSecond(body.rotationPeriodHours);
        const spinAngle =
          (this.spinAngles.get(body.id) ?? 0) + spinSpeed * deltaSeconds;
        this.spinAngles.set(body.id, spinAngle);
        view.mesh.rotation.y = spinAngle;
      }
    }
    this.scene.updateMatrixWorld(true);
    for (const [id, view] of this.bodyViews) {
      const position = view.anchor.getWorldPosition(new THREE.Vector3());
      this.worldPositions.set(id, position);
    }
    this.updateLabelVisibility();
  }

  private updateLabelVisibility(): void {
    for (const [id, view] of this.bodyViews) {
      view.label.element.classList.toggle('world-label--selected', id === this.selectedId);
    }
  }

  private moonLabelShouldShow(): boolean {
    if (this.selectedId === 'moon' || this.selectedId === 'earth') return true;
    const moonPosition = this.worldPositions.get('moon');
    return (
      moonPosition !== undefined &&
      this.camera.position.distanceTo(moonPosition) < 13
    );
  }

  /**
   * CSS2D labels can crowd each other in the overview, especially on narrow
   * screens. CSS2DRenderer overwrites label visibility on every render, so
   * this pass runs right after it: it measures real screen-space rectangles
   * and hides any label that would collide with a higher-priority one
   * (selected body, Earth, Sun, then the remaining planets).
   */
  private resolveLabelLayout(): void {
    const candidates: Array<{
      id: BodyId;
      element: HTMLElement;
      priority: number;
    }> = [];
    for (const [id, view] of this.bodyViews) {
      const element = view.label.element;
      // The renderer has already hidden labels outside the camera frustum.
      if (element.style.display === 'none') {
        this.labelLayout.delete(id);
        continue;
      }
      if (id === 'moon' && !this.moonLabelShouldShow()) {
        element.style.display = 'none';
        this.labelLayout.delete(id);
        continue;
      }
      // Earth outranks the Sun: the Sun is unmistakable by its glow, while
      // the Earth label carries the story in the overview.
      const priority = id === this.selectedId ? 4 : id === 'earth' ? 3 : id === 'sun' ? 2 : 1;
      candidates.push({ id, element, priority });
    }
    candidates.sort((a, b) => b.priority - a.priority);

    const paddingX = 6;
    const paddingY = 3;
    const placed: DOMRect[] = [];
    for (const candidate of candidates) {
      const rect = candidate.element.getBoundingClientRect();
      const overlaps = placed.some(
        (other) =>
          rect.left < other.right + paddingX &&
          rect.right + paddingX > other.left &&
          rect.top < other.bottom + paddingY &&
          rect.bottom + paddingY > other.top,
      );
      if (overlaps) {
        candidate.element.style.display = 'none';
        this.labelLayout.delete(candidate.id);
      } else {
        placed.push(rect);
        this.labelLayout.set(candidate.id, {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height,
        });
      }
    }
  }

  private updateCamera(now: number): void {
    if (this.transition) {
      const elapsed = now - this.transition.startedAt;
      const progress =
        this.transition.duration <= 0
          ? 1
          : Math.min(1, Math.max(0, elapsed / this.transition.duration));
      const eased = easeInOutCubic(progress);
      const desired = this.getFocusPose(this.transition.viewId);
      this.camera.position.lerpVectors(
        this.transition.fromCamera,
        desired.camera,
        eased,
      );
      this.controls.target.lerpVectors(this.transition.fromTarget, desired.target, eased);
      this.camera.lookAt(this.controls.target);
      if (progress >= 1) {
        const completed = this.transition.viewId;
        this.transition = null;
        this.controls.enabled = true;
        this.followingId = completed === 'overview' ? null : completed;
        if (this.followingId) {
          const position = this.worldPositions.get(this.followingId);
          if (position) this.followingPosition.copy(position);
        }
        this.controls.update();
      }
      return;
    }

    if (this.followingId) {
      const position = this.worldPositions.get(this.followingId);
      if (position) {
        const delta = position.clone().sub(this.followingPosition);
        this.camera.position.add(delta);
        this.controls.target.copy(position);
        this.followingPosition.copy(position);
      }
    }
    this.controls.update();
  }

  private getOverviewPose(): FocusPose {
    const maxOrbit = Math.max(
      ...bodies
        .filter((body) => body.kind === 'planet')
        .map((body) => body.visual.orbitRadius ?? 0),
    );
    // On wide layouts the side panels sit over the canvas. Keep every orbit
    // inside the unobstructed central band instead of hiding Neptune behind
    // the information card. Narrow layouts use the bottom-sheet UI and keep
    // the full viewport width.
    let safeLeft = Math.min(28, this.width * 0.1);
    let safeRight = this.width - safeLeft;
    if (this.width > 1080) {
      const nav = document.getElementById('world-nav');
      const info = document.getElementById('info-panel');
      const navRight = nav?.getBoundingClientRect().right ?? 0;
      const infoLeft = info?.getBoundingClientRect().left ?? this.width;
      safeLeft = Math.min(this.width * 0.35, navRight + 28);
      safeRight = Math.max(this.width * 0.65, infoLeft - 28);
    }
    const safeWidth = Math.max(1, safeRight - safeLeft);
    const widthExpansion = this.width / safeWidth;
    const halfVerticalFov = degToRad(this.camera.fov / 2);
    const halfHorizontalFov = Math.atan(
      Math.tan(halfVerticalFov) * this.camera.aspect,
    );
    const elevation = degToRad(OVERVIEW_ELEVATION_DEG);
    const horizontalDistance =
      (maxOrbit / Math.tan(halfHorizontalFov)) * 1.1 * widthExpansion;
    const verticalDistance =
      (maxOrbit * Math.sin(elevation) / Math.tan(halfVerticalFov)) * 1.1;
    const distance = Math.max(horizontalDistance, verticalDistance, 34);
    const direction = new THREE.Vector3(
      0,
      Math.sin(elevation),
      Math.cos(elevation),
    ).normalize();
    const safeCenter = (safeLeft + safeRight) / 2;
    const desiredNdc = (safeCenter / this.width) * 2 - 1;
    const targetX = -desiredNdc * distance * Math.tan(halfHorizontalFov);
    const target = new THREE.Vector3(targetX, 0, 0);
    return {
      camera: target.clone().add(direction.multiplyScalar(distance)),
      target,
    };
  }

  private getFocusPose(viewId: ViewId): FocusPose {
    if (viewId === 'overview') return this.getOverviewPose();

    const view = this.bodyViews.get(viewId);
    const target =
      this.worldPositions.get(viewId)?.clone() ?? new THREE.Vector3(0, 0, 0);
    if (!view) return { camera: target.clone().add(new THREE.Vector3(0, 0, 10)), target };

    const halfVerticalFov = degToRad(this.camera.fov / 2);
    const halfHorizontalFov = Math.atan(
      Math.tan(halfVerticalFov) * this.camera.aspect,
    );
    const limitingHalfFov = Math.min(halfVerticalFov, halfHorizontalFov);
    const extent = view.extentRadius;
    const distance = Math.max((extent / Math.sin(limitingHalfFov)) * 1.42, 2.2);

    let direction: THREE.Vector3;
    if (viewId === 'sun') {
      direction = new THREE.Vector3(0.08, 0.24, 1).normalize();
    } else {
      // View from the sunlit side so the selected world shows its lit face.
      direction = target
        .clone()
        .multiplyScalar(-1)
        .add(new THREE.Vector3(0, 0.32, 0))
        .normalize();
    }
    return {
      camera: target.clone().addScaledVector(direction, distance),
      target,
    };
  }

  private applyOverviewPoseImmediately(): void {
    const pose = this.getOverviewPose();
    this.camera.position.copy(pose.camera);
    this.controls.target.copy(pose.target);
    this.camera.lookAt(pose.target);
    this.controls.update();
  }

  private updateOrbitHighlights(): void {
    for (const [id, view] of this.bodyViews) {
      if (!view.orbitMaterial) continue;
      const selected = id === this.selectedId;
      view.orbitMaterial.opacity = selected
        ? ORBIT_SELECTED_OPACITY
        : ORBIT_DEFAULT_OPACITY;
    }
  }

  private pickBody(
    clientX: number,
    clientY: number,
    pointerType: string,
  ): BodyId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointerX = clientX - rect.left;
    const pointerY = clientY - rect.top;
    const focalPixels =
      rect.height / (2 * Math.tan(degToRad(this.camera.fov) / 2));
    this.camera.getWorldDirection(this.cameraDirection);
    let picked: BodyId | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const [id, view] of this.bodyViews) {
      const position = this.worldPositions.get(id);
      if (!position) continue;
      this.toPoint.copy(position).sub(this.camera.position);
      if (this.toPoint.dot(this.cameraDirection) <= 0) continue;
      this.projection.copy(position).project(this.camera);
      const screenX = (this.projection.x * 0.5 + 0.5) * rect.width;
      const screenY = (-this.projection.y * 0.5 + 0.5) * rect.height;
      const distance = Math.hypot(pointerX - screenX, pointerY - screenY);
      const cameraDistance = position.distanceTo(this.camera.position);
      const projectedRadius = (view.extentRadius / cameraDistance) * focalPixels;
      const minimumTarget = pointerType === 'touch' ? 32 : 18;
      const threshold = Math.max(minimumTarget, projectedRadius + 8);
      const score = distance / threshold;
      if (score <= 1 && score < bestScore) {
        bestScore = score;
        picked = id;
      }
    }
    return picked;
  }

  private setHoveredConstellation(id: string | null): void {
    const next = this.photoMode ? null : id;
    if (this.hoveredConstellation === next) return;
    this.hoveredConstellation = next;
    this.constellations?.setHovered(next);
  }

  private setHoveredDeepSky(id: string | null): void {
    const next = this.photoMode ? null : id;
    if (this.hoveredDeepSky === next) return;
    this.hoveredDeepSky = next;
    this.deepSkyObjects?.setHovered(next);
  }

  private projectToViewport(position: THREE.Vector3): { x: number; y: number } | null {
    this.projection.copy(position).project(this.camera);
    if (
      !Number.isFinite(this.projection.x) ||
      !Number.isFinite(this.projection.y) ||
      this.projection.z < -1 ||
      this.projection.z > 1
    ) {
      return null;
    }
    return {
      x: (this.projection.x * 0.5 + 0.5) * this.width,
      y: (-this.projection.y * 0.5 + 0.5) * this.height,
    };
  }

  private scoreConstellation(
    clientX: number,
    clientY: number,
    pointerType: string,
  ): { id: string; score: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointerX = clientX - rect.left;
    const pointerY = clientY - rect.top;
    const limit = pointerType === 'touch' ? 34 : 16;
    let best = limit;
    let picked: string | null = null;
    for (const geometry of this.constellations.geometries) {
      for (const member of geometry.members) {
        const point = this.projectToViewport(member.worldPosition);
        if (!point) continue;
        const distance = Math.hypot(pointerX - point.x, pointerY - point.y);
        if (distance <= best) {
          best = distance;
          picked = geometry.id;
        }
      }
      for (const [from, to] of geometry.edges) {
        const start = this.projectToViewport(from);
        const end = this.projectToViewport(to);
        if (!start || !end) continue;
        const distance = pointToSegmentDistance(
          pointerX,
          pointerY,
          start.x,
          start.y,
          end.x,
          end.y,
        );
        if (distance <= best) {
          best = distance;
          picked = geometry.id;
        }
      }
    }
    return picked ? { id: picked, score: best / limit } : null;
  }

  private scoreDeepSkyObject(
    clientX: number,
    clientY: number,
    pointerType: string,
  ): { id: string; score: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointerX = clientX - rect.left;
    const pointerY = clientY - rect.top;
    const focalPixels =
      rect.height / (2 * Math.tan(degToRad(this.camera.fov) / 2));
    this.camera.getWorldDirection(this.cameraDirection);
    let picked: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const geometry of this.deepSkyObjects.geometries) {
      this.toPoint.copy(geometry.worldPosition).sub(this.camera.position);
      if (this.toPoint.dot(this.cameraDirection) <= 0) continue;
      const point = this.projectToViewport(geometry.worldPosition);
      if (!point) continue;
      const distance = Math.hypot(pointerX - point.x, pointerY - point.y);
      const cameraDistance = geometry.worldPosition.distanceTo(this.camera.position);
      const projectedRadius = (geometry.visualSize / 2 / cameraDistance) * focalPixels;
      const minimumTarget = pointerType === 'touch' ? 30 : 16;
      const threshold = Math.max(minimumTarget, projectedRadius + 6);
      const score = distance / threshold;
      if (score <= 1 && score < bestScore) {
        bestScore = score;
        picked = geometry.id;
      }
    }
    return picked ? { id: picked, score: bestScore } : null;
  }

  /**
   * Pick between a constellation and a deep-sky object by normalized
   * closeness, so a tap near a star keeps choosing the star while a tap on a
   * nebula chooses the nebula, even where their halos overlap on screen.
   */
  private resolveSkyPick(
    clientX: number,
    clientY: number,
    pointerType: string,
  ): { deepSky: string | null; constellation: string | null } {
    const deepSky = this.scoreDeepSkyObject(clientX, clientY, pointerType);
    const constellation = this.scoreConstellation(clientX, clientY, pointerType);
    if (deepSky && constellation) {
      return deepSky.score <= constellation.score
        ? { deepSky: deepSky.id, constellation: null }
        : { deepSky: null, constellation: constellation.id };
    }
    return {
      deepSky: deepSky?.id ?? null,
      constellation: constellation?.id ?? null,
    };
  }

  private getNearbySkyFramingDirection(): THREE.Vector3 {
    const elevation = degToRad(OVERVIEW_ELEVATION_DEG);
    const view = new THREE.Vector3(0, -Math.sin(elevation), -Math.cos(elevation));
    const screenUp = new THREE.Vector3(0, Math.cos(elevation), -Math.sin(elevation));
    const tilt = degToRad(NEARBY_SKY_FRAMING_TILT_DEG);
    return view
      .multiplyScalar(Math.cos(tilt))
      .addScaledVector(screenUp, Math.sin(tilt))
      .normalize();
  }

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
    // Clear the previous frame's overlap hiding before CSS2DRenderer decides
    // which labels face the camera, then declutter the fresh layout.
    for (const view of this.bodyViews.values()) {
      view.label.element.style.display = '';
    }
    this.labelRenderer.render(this.scene, this.camera);
    this.resolveLabelLayout();
  }

  /** Exposed for end-to-end checks without coupling the UI to Three.js. */
  debugProjectBody(id: BodyId): { x: number; y: number } | null {
    const position = this.worldPositions.get(id);
    if (!position) return null;
    const projected = position.clone().project(this.camera);
    return {
      x: (projected.x * 0.5 + 0.5) * this.width,
      y: (-projected.y * 0.5 + 0.5) * this.height,
    };
  }

  /** Test hooks for the distant star field and its rare meteor streaks. */
  debugSpawnMeteor(): boolean {
    return this.starField.debugSpawnMeteor(this.camera);
  }

  debugStarFieldState() {
    return this.starField.debugState();
  }

  /** Test hooks for the nearby-star constellation layer. */
  debugProjectConstellation(id: string): { x: number; y: number } | null {
    const geometry = this.constellations.geometries.find((item) => item.id === id);
    return geometry ? this.projectToViewport(geometry.centroid) : null;
  }

  debugProjectNearbyStar(starId: string): { x: number; y: number } | null {
    for (const geometry of this.constellations.geometries) {
      const member = geometry.members.find((item) => item.id === starId);
      if (member) return this.projectToViewport(member.worldPosition);
    }
    return null;
  }

  debugConstellationState(): NearbyConstellationDebugState | null {
    return this.constellations ? this.constellations.debugState() : null;
  }

  /** Test hooks for the procedural deep-sky nebula layer. */
  debugProjectDeepSky(id: string): { x: number; y: number } | null {
    const geometry = this.deepSkyObjects.geometries.find((item) => item.id === id);
    return geometry ? this.projectToViewport(geometry.worldPosition) : null;
  }

  debugDeepSkyState(): DeepSkyObjectDebugState | null {
    return this.deepSkyObjects ? this.deepSkyObjects.debugState() : null;
  }

  /** True when every planet and Moon orbit line is visible. */
  debugOrbitLinesVisible(): boolean {
    return [...this.bodyViews.values()].every(
      (view) => !view.orbitLine || view.orbitLine.visible,
    );
  }
}
