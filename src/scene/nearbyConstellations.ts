import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import {
  buildNearbySkyLayout,
  constellationLineOpacity,
  type NearbySkyConstellation,
  type NearbySkyLayout,
  type NearbySkyStar,
} from '../domain/nearbySky';
import { t } from '../i18n/translate';

const STAR_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aShimmer;
  varying vec3 vColor;
  varying float vIntensity;

  void main() {
    vColor = aColor;
    vIntensity = 1.0 - aShimmer * (0.5 + 0.5 * sin(uTime * 0.72 + aPhase));
    gl_PointSize = max(1.0, aSize * uPixelRatio);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vIntensity;

  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float radius = length(point) * 2.0;
    if (radius > 1.0) discard;

    float core = exp(-radius * radius * 30.0) * 1.4;
    float halo =
      exp(-radius * radius * 3.4) * 0.34 +
      pow(max(0.0, 1.0 - radius), 3.0) * 0.1;
    float intensity = (core + halo) * vIntensity * uOpacity;

    gl_FragColor = vec4(vColor * intensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const LINE_BASE_COLOR = 0xa8c0ff;
const LINE_HOVER_COLOR = 0xffd7a0;
const LINE_REDUCED_MOTION_OPACITY = 0.16;
const LINE_HOVER_OPACITY = 0.72;
const LABEL_OFFSET = 14;
const GLOW_COLOR = new THREE.Color(1, 0.84, 0.58);
/** The constellation that defines the default orientation of the sky shell. */
const FRAMING_CONSTELLATION = 'ur-major';
const FRAMING_BOWL_STAR = 'megrez';
const FRAMING_TIP_STAR = 'alkaid';

export interface NearbyConstellationsOptions {
  readonly pixelRatio: number;
  readonly reducedMotion: boolean;
  /**
   * Direction from the Sun toward the chosen background point for the initial
   * view. The whole equatorial shell is rotated to bring the Big Dipper there;
   * its internal directions and the other constellations stay unchanged.
   */
  readonly framingDirection: THREE.Vector3;
}

export interface NearbyConstellationMember {
  readonly id: string;
  readonly worldPosition: THREE.Vector3;
}

export interface NearbyConstellationGeometry {
  readonly id: string;
  readonly centroid: THREE.Vector3;
  readonly members: readonly NearbyConstellationMember[];
  readonly edges: readonly (readonly [THREE.Vector3, THREE.Vector3])[];
}

export interface NearbyConstellationDebugState {
  readonly hovered: string | null;
  readonly pinned: string | null;
  readonly timeSeconds: number;
  /** False in photo mode, where the schematic figures are hidden. */
  readonly linesVisible: boolean;
  readonly constellations: readonly {
    readonly id: string;
    readonly lineOpacity: number;
    readonly glowOpacity: number;
    readonly labelVisible: boolean;
    readonly labelText: string;
  }[];
}

export interface NearbyConstellations {
  readonly group: THREE.Group;
  readonly geometries: readonly NearbyConstellationGeometry[];
  readonly hovered: string | null;
  readonly pinned: string | null;
  setHovered(id: string | null): void;
  setPinned(id: string | null): void;
  /** Hide the schematic lines, glow, and labels while keeping the stars. */
  setPhotoMode(active: boolean): void;
  /** Advance the twinkle clock and hover fades; the flag pauses the sky clock. */
  update(deltaSeconds: number, animateSky: boolean): void;
  debugState(): NearbyConstellationDebugState;
}

interface ConstellationView {
  readonly data: NearbySkyConstellation;
  readonly line: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  readonly glow: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly label: CSS2DObject;
  readonly labelElement: HTMLSpanElement;
  readonly pulsePhase: number;
  lineOpacity: number;
  glowOpacity: number;
}

function starSize(magnitude: number): number {
  return THREE.MathUtils.clamp(7.0 - magnitude * 1.15, 3.4, 7.0);
}

function glowSize(magnitude: number): number {
  return starSize(magnitude) * 2.3 + 3.2;
}

function hashUnit(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function toVector(star: NearbySkyStar): THREE.Vector3 {
  return new THREE.Vector3(star.position.x, star.position.y, star.position.z);
}

function createStarMaterial(pixelRatio: number, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: opacity },
    },
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

/**
 * Build the orientation that maps the Big Dipper's centroid to the target
 * background direction and lays its handle horizontally to the right. The
 * bowl's topside then stays above the handle, matching the familiar sky view.
 */
export function buildFramingQuaternion(
  layout: NearbySkyLayout,
  targetDirection: THREE.Vector3,
): THREE.Quaternion {
  const framing =
    layout.constellations.find(
      (item) => item.constellation.id === FRAMING_CONSTELLATION,
    ) ?? layout.constellations[0];
  if (!framing) return new THREE.Quaternion();

  const centroid = new THREE.Vector3(
    framing.centroid.x,
    framing.centroid.y,
    framing.centroid.z,
  ).normalize();
  const bowl = framing.members.find((member) => member.star.id === FRAMING_BOWL_STAR);
  const tip = framing.members.find((member) => member.star.id === FRAMING_TIP_STAR);
  const handle = new THREE.Vector3();
  if (bowl && tip) {
    handle.copy(toVector(tip)).sub(toVector(bowl));
  } else {
    const first = framing.members[0];
    const second = framing.members[framing.members.length - 1];
    if (first && second) handle.copy(toVector(second)).sub(toVector(first));
  }
  // Remove the radial part so the handle lies in the tangent plane.
  handle.addScaledVector(centroid, -handle.dot(centroid));
  if (handle.lengthSq() < 1e-8) {
    handle.set(1, 0, 0).addScaledVector(centroid, -centroid.x);
  }
  handle.normalize();
  const normal = new THREE.Vector3().crossVectors(centroid, handle).normalize();

  const target = targetDirection.clone().normalize();
  const right = new THREE.Vector3(1, 0, 0).addScaledVector(target, -target.x);
  if (right.lengthSq() < 1e-8) {
    right.set(0, 1, 0).addScaledVector(target, -target.y);
  }
  right.normalize();
  const targetNormal = new THREE.Vector3().crossVectors(target, right).normalize();

  const fromBasis = new THREE.Matrix4().makeBasis(handle, normal, centroid);
  const toBasis = new THREE.Matrix4().makeBasis(right, targetNormal, target);
  const rotation = toBasis.multiply(fromBasis.transpose());
  return new THREE.Quaternion().setFromRotationMatrix(rotation);
}

/**
 * Build the near-star shell: a small catalog of real bright stars placed at
 * equatorial directions with logarithmically compressed distances, connected
 * by the familiar stick figures. Hovering a figure brightens its lines and
 * stars and fades in a quiet localized name label.
 */
export function createNearbyConstellations(
  options: NearbyConstellationsOptions,
): NearbyConstellations {
  const layout = buildNearbySkyLayout();
  const group = new THREE.Group();
  group.name = 'Nearby constellations';
  group.quaternion.copy(buildFramingQuaternion(layout, options.framingDirection));

  const starMaterial = createStarMaterial(options.pixelRatio, 1);
  const starPoints = createConstellationStars(layout, starMaterial);
  group.add(starPoints);

  const worldUpInLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(
    group.quaternion.clone().invert(),
  );
  const views = new Map<string, ConstellationView>();
  const geometries: NearbyConstellationGeometry[] = [];

  for (const [index, constellation] of layout.constellations.entries()) {
    const view = createConstellationView(
      constellation,
      group,
      worldUpInLocal,
      options.pixelRatio,
      0.4 + index * 1.3,
    );
    views.set(view.data.constellation.id, view);
    group.add(view.line);
    group.add(view.glow);
    group.add(view.label);

    geometries.push({
      id: constellation.constellation.id,
      centroid: new THREE.Vector3(
        constellation.centroid.x,
        constellation.centroid.y,
        constellation.centroid.z,
      ).applyQuaternion(group.quaternion),
      members: constellation.members.map((member) => ({
        id: member.star.id,
        worldPosition: toVector(member).applyQuaternion(group.quaternion),
      })),
      edges: constellation.edges.map(
        (edge) =>
          [
            toVector(edge.from).applyQuaternion(group.quaternion),
            toVector(edge.to).applyQuaternion(group.quaternion),
          ] as const,
      ),
    });
  }

  let hoveredId: string | null = null;
  let pinnedId: string | null = null;
  let timeSeconds = 0;
  let photoMode = false;

  function setHovered(id: string | null): void {
    hoveredId = !photoMode && id !== null && views.has(id) ? id : null;
  }

  function setPinned(id: string | null): void {
    pinnedId = !photoMode && id !== null && views.has(id) ? id : null;
  }

  function setPhotoMode(active: boolean): void {
    if (photoMode === active) return;
    photoMode = active;
    if (active) {
      hoveredId = null;
      pinnedId = null;
    }
  }

  function update(deltaSeconds: number, animateSky: boolean): void {
    const delta = Math.max(0, deltaSeconds);
    if (animateSky && !options.reducedMotion) {
      timeSeconds += delta;
      starMaterial.uniforms.uTime.value = timeSeconds;
    }
    const step = options.reducedMotion ? 1 : 1 - Math.exp(-delta * 14);
    for (const view of views.values()) {
      const id = view.data.constellation.id;
      const active = id === hoveredId || id === pinnedId;
      const targetLine = active
        ? LINE_HOVER_OPACITY
        : options.reducedMotion
          ? LINE_REDUCED_MOTION_OPACITY
          : constellationLineOpacity(timeSeconds, view.pulsePhase);
      view.lineOpacity += (targetLine - view.lineOpacity) * step;
      view.line.material.opacity = view.lineOpacity;
      view.line.visible = !photoMode;
      const color = active ? LINE_HOVER_COLOR : LINE_BASE_COLOR;
      if (view.line.material.color.getHex() !== color) {
        view.line.material.color.setHex(color);
      }

      const targetGlow = active ? 1 : 0;
      view.glowOpacity += (targetGlow - view.glowOpacity) * step;
      view.glow.material.uniforms.uOpacity.value = view.glowOpacity;
      view.glow.visible = !photoMode && view.glowOpacity > 0.005;

      view.label.visible = !photoMode && active;
      view.labelElement.classList.toggle('is-visible', !photoMode && active);
    }
  }

  function debugState(): NearbyConstellationDebugState {
    return {
      hovered: hoveredId,
      pinned: pinnedId,
      timeSeconds,
      linesVisible: !photoMode,
      constellations: [...views.values()].map((view) => ({
        id: view.data.constellation.id,
        lineOpacity: view.lineOpacity,
        glowOpacity: view.glowOpacity,
        labelVisible: view.label.visible,
        labelText: view.labelElement.textContent ?? '',
      })),
    };
  }

  return {
    group,
    geometries,
    get hovered() {
      return hoveredId;
    },
    get pinned() {
      return pinnedId;
    },
    setHovered,
    setPinned,
    setPhotoMode,
    update,
    debugState,
  };
}

function createConstellationStars(
  layout: NearbySkyLayout,
  material: THREE.ShaderMaterial,
): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const stars = [...layout.starById.values()];
  const positions = new Float32Array(stars.length * 3);
  const colors = new Float32Array(stars.length * 3);
  const sizes = new Float32Array(stars.length);
  const phases = new Float32Array(stars.length);
  const shimmers = new Float32Array(stars.length);

  stars.forEach((entry, index) => {
    positions[index * 3 + 0] = entry.position.x;
    positions[index * 3 + 1] = entry.position.y;
    positions[index * 3 + 2] = entry.position.z;
    colors[index * 3 + 0] = entry.tint[0];
    colors[index * 3 + 1] = entry.tint[1];
    colors[index * 3 + 2] = entry.tint[2];
    sizes[index] = starSize(entry.star.magnitude);
    const seed = hashUnit(entry.star.id);
    phases[index] = seed * Math.PI * 2;
    shimmers[index] = 0.08 + seed * 0.1;
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aShimmer', new THREE.BufferAttribute(shimmers, 1));

  const points = new THREE.Points(geometry, material);
  points.name = 'Nearby catalog stars';
  points.frustumCulled = false;
  return points;
}

function createConstellationView(
  data: NearbySkyConstellation,
  group: THREE.Group,
  worldUpInLocal: THREE.Vector3,
  pixelRatio: number,
  pulsePhase: number,
): ConstellationView {
  const id = data.constellation.id;

  const edgePositions: number[] = [];
  for (const edge of data.edges) {
    edgePositions.push(
      edge.from.position.x,
      edge.from.position.y,
      edge.from.position.z,
      edge.to.position.x,
      edge.to.position.y,
      edge.to.position.z,
    );
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(edgePositions, 3),
  );
  const lineMaterial = new THREE.LineBasicMaterial({
    color: LINE_BASE_COLOR,
    transparent: true,
    opacity: LINE_REDUCED_MOTION_OPACITY,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const line = new THREE.LineSegments(lineGeometry, lineMaterial);
  line.name = `Constellation figure: ${id}`;
  line.frustumCulled = false;

  const glowPositions: number[] = [];
  const glowColors: number[] = [];
  const glowSizes: number[] = [];
  const glowPhases: number[] = [];
  const glowShimmers: number[] = [];
  data.members.forEach((member) => {
    glowPositions.push(member.position.x, member.position.y, member.position.z);
    glowColors.push(GLOW_COLOR.r, GLOW_COLOR.g, GLOW_COLOR.b);
    glowSizes.push(glowSize(member.star.magnitude));
    glowPhases.push(0);
    glowShimmers.push(0);
  });
  const glowGeometry = new THREE.BufferGeometry();
  glowGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(glowPositions, 3),
  );
  glowGeometry.setAttribute('aColor', new THREE.Float32BufferAttribute(glowColors, 3));
  glowGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(glowSizes, 1));
  glowGeometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(glowPhases, 1));
  glowGeometry.setAttribute('aShimmer', new THREE.Float32BufferAttribute(glowShimmers, 1));
  const glowMaterial = createStarMaterial(pixelRatio, 0);
  const glow = new THREE.Points(glowGeometry, glowMaterial);
  glow.name = `Constellation glow: ${id}`;
  glow.frustumCulled = false;
  glow.visible = false;

  const labelElement = document.createElement('span');
  labelElement.className = 'constellation-label';
  labelElement.dataset.constellation = id;
  labelElement.textContent = t(`constellation.${id}`);
  const label = new CSS2DObject(labelElement);
  label.name = `Constellation label: ${id}`;
  label.center.set(0.5, 1);
  label.position
    .set(data.centroid.x, data.centroid.y, data.centroid.z)
    .addScaledVector(worldUpInLocal, LABEL_OFFSET);
  label.visible = false;
  group.add(label);

  return {
    data,
    line,
    glow,
    label,
    labelElement,
    pulsePhase,
    lineOpacity: LINE_REDUCED_MOTION_OPACITY,
    glowOpacity: 0,
  };
}
