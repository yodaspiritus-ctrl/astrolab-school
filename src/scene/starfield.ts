import * as THREE from 'three';
import { TAU } from '../domain/motion';

/** Small deterministic PRNG so the classroom sky is identical on every load. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type StarPalette = readonly [number, number, number];

const STAR_COLORS: readonly StarPalette[] = [
  [0.82, 0.88, 1.0],
  [1.0, 0.98, 0.92],
  [1.0, 0.9, 0.72],
  [1.0, 0.76, 0.57],
  [0.72, 0.85, 1.0],
  [0.96, 0.95, 1.0],
];

interface StarLayerOptions {
  count: number;
  seed: number;
  radiusMin: number;
  radiusMax: number;
  size: number;
  opacity: number;
  band?: boolean;
  bright?: boolean;
}

function createStarLayer({
  count,
  seed,
  radiusMin,
  radiusMax,
  size,
  opacity,
  band = false,
  bright = false,
}: StarLayerOptions): THREE.Points {
  const random = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let index = 0; index < count; index += 1) {
    const radius = radiusMin + random() * (radiusMax - radiusMin);
    let x: number;
    let y: number;
    let z: number;

    if (band) {
      // A concentrated belt of distant suns, rotated by the caller to form a
      // diagonal Milky Way-like band behind the Solar System.
      const longitude = random() * TAU;
      const spread = (random() + random() + random() - 1.5) * 0.24;
      y = spread * radius;
      const ring = Math.sqrt(Math.max(0, 1 - spread * spread)) * radius;
      x = Math.cos(longitude) * ring;
      z = Math.sin(longitude) * ring;
    } else {
      const yUnit = 2 * random() - 1;
      const longitude = random() * TAU;
      const ring = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
      x = Math.cos(longitude) * ring * radius;
      y = yUnit * radius;
      z = Math.sin(longitude) * ring * radius;
    }

    positions[index * 3] = x;
    positions[index * 3 + 1] = y;
    positions[index * 3 + 2] = z;

    const paletteIndex = bright
      ? Math.floor(random() * 3)
      : Math.floor(random() * STAR_COLORS.length);
    const color = STAR_COLORS[paletteIndex] ?? STAR_COLORS[0];
    const brightness = bright ? 0.95 + random() * 0.05 : 0.7 + random() * 0.3;
    colors[index * 3] = color[0] * brightness;
    colors[index * 3 + 1] = color[1] * brightness;
    colors[index * 3 + 2] = color[2] * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/**
 * Build a layered procedural star field: distant faint stars, a denser
 * diagonal galactic band, and a small number of brighter foreground lights.
 */
export function createStarField(pixelRatio: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Procedural star field';

  const distant = createStarLayer({
    count: 5200,
    seed: 2026,
    radiusMin: 75,
    radiusMax: 150,
    size: 1.2 * pixelRatio,
    opacity: 0.62,
  });
  group.add(distant);

  const band = createStarLayer({
    count: 4600,
    seed: 901,
    radiusMin: 85,
    radiusMax: 150,
    size: 0.95 * pixelRatio,
    opacity: 0.42,
    band: true,
  });
  band.rotation.x = THREE.MathUtils.degToRad(66);
  band.rotation.z = THREE.MathUtils.degToRad(-28);
  group.add(band);

  const bright = createStarLayer({
    count: 170,
    seed: 31415,
    radiusMin: 80,
    radiusMax: 155,
    size: 2.15 * pixelRatio,
    opacity: 0.92,
    bright: true,
  });
  group.add(bright);

  return group;
}
