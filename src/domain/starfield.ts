import { TAU } from './motion';
import { mulberry32 } from './random';

export type StarColor = readonly [number, number, number];

/**
 * Reference star colours, from hot blue-white to cool orange. Most stars stay
 * near white; the saturated tones are rare accents rather than a rainbow.
 */
export const STAR_COLORS: readonly StarColor[] = [
  [0.68, 0.8, 1.0],
  [0.82, 0.9, 1.0],
  [0.96, 0.98, 1.0],
  [1.0, 0.95, 0.85],
  [1.0, 0.86, 0.64],
  [1.0, 0.72, 0.5],
  [0.76, 0.78, 1.0],
  [0.9, 0.76, 1.0],
];

/** Deep, desaturated tints for the soft glow patches in the galactic band. */
export const NEBULA_COLORS: readonly StarColor[] = [
  [0.34, 0.48, 0.98],
  [0.5, 0.42, 0.92],
  [0.3, 0.62, 0.9],
  [0.68, 0.46, 0.86],
  [0.82, 0.5, 0.42],
  [0.48, 0.68, 1.0],
];

export interface StarLayerSpec {
  readonly id: string;
  readonly count: number;
  readonly seed: number;
  readonly radiusMin: number;
  readonly radiusMax: number;
  /** CSS pixels; the renderer scales these by the device pixel ratio. */
  readonly sizeMin: number;
  readonly sizeMax: number;
  readonly brightnessMin: number;
  readonly brightnessMax: number;
  readonly band?: boolean;
  /** Soft patches without a bright core, used for depth in the galactic band. */
  readonly soft?: boolean;
  readonly palette?: 'natural' | 'nebula';
  readonly twinkleChance: number;
  readonly twinkleAmplitude: number;
}

export interface StarLayerData {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly sizes: Float32Array;
  /** Per star: phase, angular speed, and brightness amplitude. */
  readonly twinkle: Float32Array;
  /** 0 for a crisp star, 1 for a soft halo patch. */
  readonly profile: Float32Array;
}

export const STAR_LAYERS: readonly StarLayerSpec[] = [
  {
    id: 'far-dust',
    count: 5600,
    seed: 2026,
    radiusMin: 100,
    radiusMax: 168,
    sizeMin: 0.75,
    sizeMax: 2.1,
    brightnessMin: 0.28,
    brightnessMax: 0.55,
    twinkleChance: 0.2,
    twinkleAmplitude: 0.2,
  },
  {
    id: 'galactic-band',
    count: 4600,
    seed: 901,
    radiusMin: 106,
    radiusMax: 172,
    sizeMin: 0.7,
    sizeMax: 1.9,
    brightnessMin: 0.24,
    brightnessMax: 0.5,
    band: true,
    twinkleChance: 0.18,
    twinkleAmplitude: 0.18,
  },
  {
    id: 'band-glow',
    count: 40,
    seed: 4401,
    radiusMin: 110,
    radiusMax: 176,
    sizeMin: 6.5,
    sizeMax: 21,
    brightnessMin: 0.1,
    brightnessMax: 0.24,
    band: true,
    soft: true,
    palette: 'nebula',
    twinkleChance: 0.4,
    twinkleAmplitude: 0.07,
  },
  {
    id: 'mid-stars',
    count: 1500,
    seed: 7331,
    radiusMin: 82,
    radiusMax: 150,
    sizeMin: 1,
    sizeMax: 2.6,
    brightnessMin: 0.5,
    brightnessMax: 0.82,
    twinkleChance: 0.35,
    twinkleAmplitude: 0.16,
  },
  {
    id: 'bright-stars',
    count: 105,
    seed: 31415,
    radiusMin: 74,
    radiusMax: 142,
    sizeMin: 3,
    sizeMax: 9,
    brightnessMin: 0.82,
    brightnessMax: 1,
    twinkleChance: 0.6,
    twinkleAmplitude: 0.06,
  },
];

/**
 * Generate one deterministic star layer. Sizes and brightness are biased by
 * distance so closer stars feel larger while the far dust recedes.
 */
export function generateStarLayer(layer: StarLayerSpec): StarLayerData {
  const random = mulberry32(layer.seed);
  const positions = new Float32Array(layer.count * 3);
  const colors = new Float32Array(layer.count * 3);
  const sizes = new Float32Array(layer.count);
  const twinkle = new Float32Array(layer.count * 3);
  const profile = new Float32Array(layer.count);
  const palette = layer.palette === 'nebula' ? NEBULA_COLORS : STAR_COLORS;
  const radiusSpan = layer.radiusMax - layer.radiusMin;
  const spreadWidth = layer.soft ? 0.17 : 0.24;

  for (let index = 0; index < layer.count; index += 1) {
    const radius = layer.radiusMin + random() * radiusSpan;
    let x: number;
    let y: number;
    let z: number;

    if (layer.band) {
      // A concentrated belt of distant suns, rotated by the caller to form a
      // diagonal Milky Way-like band behind the Solar System.
      const longitude = random() * TAU;
      const spread = (random() + random() + random() - 1.5) * spreadWidth;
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

    const offset = index * 3;
    positions[offset] = x;
    positions[offset + 1] = y;
    positions[offset + 2] = z;

    const depth = radiusSpan === 0 ? 0 : (radius - layer.radiusMin) / radiusSpan;
    const depthBrightness = 1 - depth * 0.24;
    const depthSize = 1.14 - depth * 0.3;
    const color = palette[Math.floor(random() * palette.length)] ?? palette[0];
    const brightness =
      (layer.brightnessMin + random() * (layer.brightnessMax - layer.brightnessMin)) *
      depthBrightness;
    colors[offset] = color[0] * brightness;
    colors[offset + 1] = color[1] * brightness;
    colors[offset + 2] = color[2] * brightness;

    sizes[index] =
      (layer.sizeMin + random() * (layer.sizeMax - layer.sizeMin)) * depthSize;
    profile[index] = layer.soft ? 1 : 0;

    const twinklePhase = random() * TAU;
    const twinkleSpeed = 0.18 + random() * 0.65;
    const twinkleAmount =
      random() < layer.twinkleChance
        ? layer.twinkleAmplitude * (0.3 + random() * 0.7)
        : 0;
    twinkle[offset] = twinklePhase;
    twinkle[offset + 1] = twinkleSpeed;
    twinkle[offset + 2] = twinkleAmount;
  }

  return { positions, colors, sizes, twinkle, profile };
}

export const METEOR_SETTINGS = {
  initialDelayMin: 3,
  initialDelayMax: 7,
  intervalMin: 8,
  intervalMax: 20,
  lifetimeMin: 0.85,
  lifetimeMax: 1.6,
  tailFractionMin: 0.26,
  tailFractionMax: 0.44,
  opacityMin: 0.16,
  opacityMax: 0.32,
  maxActive: 2,
  ndcDepth: 0.985,
} as const;

/**
 * A quiet schedule: a first distant meteor after a few seconds, then one
 * every eight to twenty seconds. A missing free slot retries gently rather
 * than bunching several streaks together.
 */
export function nextMeteorDelay(random: () => number, initial = false): number {
  const min = initial
    ? METEOR_SETTINGS.initialDelayMin
    : METEOR_SETTINGS.intervalMin;
  const max = initial
    ? METEOR_SETTINGS.initialDelayMax
    : METEOR_SETTINGS.intervalMax;
  return min + random() * (max - min);
}
