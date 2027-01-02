/**
 * A curated catalog of nine real deep-sky objects — emission nebulae,
 * planetary nebulae, a supernova remnant, and the Pleiades cluster with its
 * reflection haze. Equatorial coordinates and approximate distances are used
 * to place them in the same sky shell as the nearby stars; apparent sizes are
 * exaggerated so the objects remain visible at this illustrative scale.
 *
 * The soft images are procedural, generated at runtime from the color and
 * shape hints below; no external nebula imagery is bundled.
 */

export type DeepSkyKind = 'emission' | 'planetary' | 'remnant' | 'cluster';
export type DeepSkyShape = 'cloud' | 'ring' | 'lobes' | 'cluster' | 'filaments';

export interface DeepSkyObject {
  readonly id: string;
  /** Catalog designation, e.g. "M42". */
  readonly catalog: string;
  readonly kind: DeepSkyKind;
  readonly shape: DeepSkyShape;
  /** Right ascension in hours (0–24). */
  readonly raHours: number;
  /** Declination in degrees (−90..+90). */
  readonly decDeg: number;
  /** Approximate distance in light-years (depth cue only). */
  readonly distanceLy: number;
  /** Approximate apparent diameter in arcminutes. */
  readonly angularSizeArcMin: number;
  /** Soft RGB colors used by the procedural glow. */
  readonly colors: readonly [string, string, string];
  /** Deterministic seed for the procedural texture. */
  readonly seed: number;
}

export const DEEP_SKY_OBJECTS: readonly DeepSkyObject[] = [
  {
    id: 'm42',
    catalog: 'M42',
    kind: 'emission',
    shape: 'cloud',
    raHours: 5.5881,
    decDeg: -5.3911,
    distanceLy: 1344,
    angularSizeArcMin: 65,
    colors: ['#7ff0d6', '#ff9ad1', '#b6c8ff'],
    seed: 4201,
  },
  {
    id: 'm1',
    catalog: 'M1',
    kind: 'remnant',
    shape: 'filaments',
    raHours: 5.5755,
    decDeg: 22.0145,
    distanceLy: 6500,
    angularSizeArcMin: 6,
    colors: ['#ff8a5c', '#ffcf7a', '#8fd0ff'],
    seed: 1101,
  },
  {
    id: 'm45',
    catalog: 'M45',
    kind: 'cluster',
    shape: 'cluster',
    raHours: 3.7917,
    decDeg: 24.1167,
    distanceLy: 444,
    angularSizeArcMin: 110,
    colors: ['#bcd7ff', '#dbe8ff', '#8fb8ff'],
    seed: 4501,
  },
  {
    id: 'm8',
    catalog: 'M8',
    kind: 'emission',
    shape: 'cloud',
    raHours: 18.0600,
    decDeg: -24.3833,
    distanceLy: 4100,
    angularSizeArcMin: 90,
    colors: ['#ff7ab8', '#ff9ad1', '#7fd7ff'],
    seed: 8011,
  },
  {
    id: 'm16',
    catalog: 'M16',
    kind: 'emission',
    shape: 'cloud',
    raHours: 18.3133,
    decDeg: -13.7833,
    distanceLy: 7000,
    angularSizeArcMin: 35,
    colors: ['#9be08a', '#ff9b7a', '#ffd28a'],
    seed: 1601,
  },
  {
    id: 'm17',
    catalog: 'M17',
    kind: 'emission',
    shape: 'cloud',
    raHours: 18.3464,
    decDeg: -16.1833,
    distanceLy: 5500,
    angularSizeArcMin: 46,
    colors: ['#ff8f7a', '#ffb37a', '#7fd7ff'],
    seed: 1701,
  },
  {
    id: 'm57',
    catalog: 'M57',
    kind: 'planetary',
    shape: 'ring',
    raHours: 18.8933,
    decDeg: 33.0292,
    distanceLy: 2570,
    angularSizeArcMin: 1.4,
    colors: ['#8fe3ff', '#b7ffb0', '#ff9a8a'],
    seed: 5701,
  },
  {
    id: 'm27',
    catalog: 'M27',
    kind: 'planetary',
    shape: 'lobes',
    raHours: 19.9933,
    decDeg: 22.7211,
    distanceLy: 1360,
    angularSizeArcMin: 8,
    colors: ['#8fe6c0', '#ffb07a', '#6fb7ff'],
    seed: 2701,
  },
  {
    id: 'm97',
    catalog: 'M97',
    kind: 'planetary',
    shape: 'ring',
    raHours: 11.2467,
    decDeg: 55.0194,
    distanceLy: 2600,
    angularSizeArcMin: 3.4,
    colors: ['#8fe3d0', '#7fb8ff', '#ffd08a'],
    seed: 9701,
  },
] as const;
