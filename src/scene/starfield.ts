import * as THREE from 'three';
import {
  METEOR_SETTINGS,
  STAR_LAYERS,
  generateStarLayer,
  nextMeteorDelay,
  type StarLayerSpec,
} from '../domain/starfield';
import { mulberry32 } from '../domain/random';

const STAR_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  attribute vec3 aColor;
  attribute float aSize;
  attribute vec3 aTwinkle;
  attribute float aProfile;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vProfile;

  void main() {
    vColor = aColor;
    vProfile = aProfile;
    float shimmer = 1.0 + aTwinkle.z * sin(uTime * aTwinkle.y + aTwinkle.x);
    vTwinkle = shimmer;
    gl_PointSize = max(1.0, aSize);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vProfile;

  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float radius = length(point) * 2.0;
    if (radius > 1.0) discard;

    // A tight core on a wide, faint halo. Soft patches keep the halo only,
    // which gives the galactic band a little depth between the sharp stars.
    float core = exp(-radius * radius * 64.0) * 1.45;
    float halo =
      exp(-radius * radius * 4.5) * 0.42 +
      pow(max(0.0, 1.0 - radius), 3.0) * 0.12;
    float intensity = mix(core + halo, halo, vProfile);
    intensity *= max(0.0, vTwinkle);

    gl_FragColor = vec4(vColor * intensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const METEOR_SEGMENTS = 12;
const METEOR_SEED = 8675309;
const METEOR_COLORS: readonly (readonly [number, number, number])[] = [
  [0.78, 0.88, 1],
  [0.9, 0.95, 1],
  [1, 0.9, 0.78],
  [0.82, 0.92, 1],
];
const X_AXIS = new THREE.Vector3(1, 0, 0);

interface MeteorTrack {
  readonly line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  readonly start: THREE.Vector3;
  readonly direction: THREE.Vector3;
  pathLength: number;
  tailLength: number;
  life: number;
  age: number;
  maxOpacity: number;
  active: boolean;
}

export interface StarFieldDebugState {
  readonly timeSeconds: number;
  readonly meteorsSpawned: number;
  readonly activeMeteors: number;
}

export interface StarField {
  readonly group: THREE.Group;
  /** Advance the sky only while the scene is running (paused/reduced motion = 0). */
  update(deltaSeconds: number, camera: THREE.Camera): void;
  /** Test hook: release a meteor now instead of waiting for the quiet schedule. */
  debugSpawnMeteor(camera: THREE.Camera): boolean;
  debugState(): StarFieldDebugState;
}

function createStarMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

function createStarLayer(
  layer: StarLayerSpec,
  material: THREE.ShaderMaterial,
  pixelRatio: number,
): THREE.Points {
  const data = generateStarLayer(layer);
  const sizes = new Float32Array(data.sizes.length);
  for (let index = 0; index < data.sizes.length; index += 1) {
    sizes[index] = (data.sizes[index] ?? 1) * pixelRatio;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aTwinkle', new THREE.BufferAttribute(data.twinkle, 3));
  geometry.setAttribute('aProfile', new THREE.BufferAttribute(data.profile, 1));

  const points = new THREE.Points(geometry, material);
  points.name = `Stars: ${layer.id}`;
  points.frustumCulled = false;
  if (layer.band) {
    points.rotation.x = THREE.MathUtils.degToRad(66);
    points.rotation.z = THREE.MathUtils.degToRad(-28);
  }
  return points;
}

function createMeteorPool(): MeteorTrack[] {
  return Array.from({ length: METEOR_SETTINGS.maxActive }, () => {
    const positions = new Float32Array(METEOR_SEGMENTS * 3);
    const colors = new Float32Array(METEOR_SEGMENTS * 3);
    for (let index = 0; index < METEOR_SEGMENTS; index += 1) {
      const t = index / (METEOR_SEGMENTS - 1);
      positions[index * 3] = t - 1;
      colors[index * 3] = t;
      colors[index * 3 + 1] = t;
      colors[index * 3 + 2] = t;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const line = new THREE.Line(geometry, material);
    line.name = 'Distant meteor';
    line.frustumCulled = false;
    line.visible = false;
    return {
      line,
      start: new THREE.Vector3(),
      direction: new THREE.Vector3(),
      pathLength: 0,
      tailLength: 0,
      life: 1,
      age: 0,
      maxOpacity: 0,
      active: false,
    };
  });
}

/**
 * Build a layered procedural star field: far dust, a diagonal galactic band
 * with soft glow patches, and a small number of brighter, closer lights. A
 * quiet pool of distant meteors adds life without pulling focus from the Sun.
 */
export function createStarField(pixelRatio: number): StarField {
  const group = new THREE.Group();
  group.name = 'Procedural star field';

  const sky = new THREE.Group();
  sky.name = 'Layered star sky';
  group.add(sky);

  const starMaterial = createStarMaterial();
  for (const layer of STAR_LAYERS) {
    sky.add(createStarLayer(layer, starMaterial, pixelRatio));
  }

  const meteorRandom = mulberry32(METEOR_SEED);
  const meteors = createMeteorPool();
  const meteorGroup = new THREE.Group();
  meteorGroup.name = 'Distant meteor field';
  for (const meteor of meteors) meteorGroup.add(meteor.line);
  group.add(meteorGroup);

  let timeSeconds = 0;
  let meteorsSpawned = 0;
  let meteorTimer = nextMeteorDelay(meteorRandom, true);

  function activeMeteorCount(): number {
    let active = 0;
    for (const meteor of meteors) {
      if (meteor.active) active += 1;
    }
    return active;
  }

  function spawnMeteor(camera: THREE.Camera, startProgress = 0): boolean {
    const active = activeMeteorCount();
    if (active >= METEOR_SETTINGS.maxActive) return false;
    const track = meteors.find((meteor) => !meteor.active);
    if (!track) return false;

    camera.updateMatrixWorld();
    const startX = (meteorRandom() * 2 - 1) * 0.52;
    const startY = 0.04 + meteorRandom() * 0.48;
    const horizontalSign = meteorRandom() < 0.5 ? -1 : 1;
    let dx = horizontalSign * (0.55 + meteorRandom() * 0.35);
    let dy = -(0.35 + meteorRandom() * 0.45);
    if (meteorRandom() < 0.22) dy *= -1;
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    const pathNdc = 0.16 + meteorRandom() * 0.16;
    const endX = startX + dx * pathNdc;
    const endY = startY + dy * pathNdc;

    // Unprojecting near the far plane keeps every streak behind the planets
    // and stars, so it reads as a distant spark rather than a foreground prop.
    const start = new THREE.Vector3(
      startX,
      startY,
      METEOR_SETTINGS.ndcDepth,
    ).unproject(camera);
    const end = new THREE.Vector3(
      endX,
      endY,
      METEOR_SETTINGS.ndcDepth,
    ).unproject(camera);
    track.start.copy(start);
    track.direction.copy(end).sub(start);
    track.pathLength = track.direction.length();
    if (track.pathLength < 1e-3) return false;
    track.direction.normalize();
    track.tailLength =
      track.pathLength *
      (METEOR_SETTINGS.tailFractionMin +
        meteorRandom() *
          (METEOR_SETTINGS.tailFractionMax - METEOR_SETTINGS.tailFractionMin));
    track.life =
      METEOR_SETTINGS.lifetimeMin +
      meteorRandom() * (METEOR_SETTINGS.lifetimeMax - METEOR_SETTINGS.lifetimeMin);
    track.maxOpacity =
      METEOR_SETTINGS.opacityMin +
      meteorRandom() * (METEOR_SETTINGS.opacityMax - METEOR_SETTINGS.opacityMin);
    track.age = 0;
    track.active = true;
    track.line.visible = true;
    track.line.position.copy(track.start);
    track.line.quaternion.setFromUnitVectors(X_AXIS, track.direction);
    track.line.scale.set(track.tailLength, 1, 1);
    track.line.material.opacity = 0;

    const base =
      METEOR_COLORS[Math.floor(meteorRandom() * METEOR_COLORS.length)] ??
      METEOR_COLORS[0];
    const colorAttribute = track.line.geometry.getAttribute('color') as
      | THREE.BufferAttribute
      | undefined;
    if (colorAttribute) {
      for (let index = 0; index < METEOR_SEGMENTS; index += 1) {
        const t = index / (METEOR_SEGMENTS - 1);
        const fade = Math.pow(t, 2.6);
        colorAttribute.setXYZ(
          index,
          (base?.[0] ?? 1) * fade,
          (base?.[1] ?? 1) * fade,
          (base?.[2] ?? 1) * fade,
        );
      }
      colorAttribute.needsUpdate = true;
    }

    // Test captures can start part-way through the fade so a single static
    // frame shows the streak even when the scene is paused.
    if (startProgress > 0) {
      track.age = track.life * startProgress;
      updateMeteor(track, 0);
    }

    meteorsSpawned += 1;
    return true;
  }

  function updateMeteor(track: MeteorTrack, deltaSeconds: number): void {
    if (!track.active) return;
    track.age += deltaSeconds;
    const progress = track.age / track.life;
    if (progress >= 1) {
      track.active = false;
      track.line.visible = false;
      track.line.material.opacity = 0;
      return;
    }
    const fadeIn = THREE.MathUtils.smoothstep(progress, 0, 0.18);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.58, 1);
    track.line.material.opacity = track.maxOpacity * fadeIn * fadeOut;
    track.line.position
      .copy(track.start)
      .addScaledVector(track.direction, track.pathLength * progress);
  }

  return {
    group,
    update(deltaSeconds: number, camera: THREE.Camera): void {
      if (deltaSeconds <= 0) return;
      timeSeconds += deltaSeconds;
      starMaterial.uniforms.uTime.value = timeSeconds;
      sky.rotation.y += deltaSeconds * 0.002;
      sky.rotation.x += deltaSeconds * 0.0004;

      for (const meteor of meteors) updateMeteor(meteor, deltaSeconds);

      meteorTimer -= deltaSeconds;
      if (meteorTimer <= 0) {
        if (spawnMeteor(camera)) {
          meteorTimer = nextMeteorDelay(meteorRandom);
        } else {
          // Both slots are busy; try again shortly instead of bunching more.
          meteorTimer = 1.2 + meteorRandom() * 1.8;
        }
      }
    },
    debugSpawnMeteor(camera: THREE.Camera): boolean {
      if (!spawnMeteor(camera, 0.32)) return false;
      meteorTimer = nextMeteorDelay(meteorRandom);
      return true;
    },
    debugState(): StarFieldDebugState {
      return {
        timeSeconds,
        meteorsSpawned,
        activeMeteors: activeMeteorCount(),
      };
    },
  };
}
