/**
 * A small, curated catalog of real nearby stars and the stick figures of a few
 * well-known constellations, so the Planetarium can place actual sky landmarks
 * around the Sun instead of relying only on the procedural backdrop.
 *
 * Coordinates are equatorial: right ascension in hours (0–24), declination in
 * degrees (−90..+90), and an approximate distance in light-years that drives a
 * subtle 3D depth offset. The shapes come from the classic IAU figures: the
 * Big Dipper, the Cassiopeia "W", and the Orion hourglass.
 */

export type NearbyStarTint = 'blue' | 'white' | 'yellow' | 'orange';

export interface NearbyStar {
  /** Stable id, e.g. `merak`. */
  readonly id: string;
  /** Right ascension in hours (0–24). */
  readonly raHours: number;
  /** Declination in degrees (−90..+90). */
  readonly decDeg: number;
  /** Approximate distance in light-years (depth cue only). */
  readonly distanceLy: number;
  /** Apparent visual magnitude (smaller is brighter). */
  readonly magnitude: number;
  /** Proper name, e.g. "Merak". */
  readonly proper: string;
  /** A rough colour hint for the marker. */
  readonly tint: NearbyStarTint;
}

export interface Constellation {
  readonly id: string;
  /** Member star ids; each must exist in NEARBY_STARS. */
  readonly stars: readonly string[];
  /** Stick-figure edges as pairs of member star ids. */
  readonly edges: readonly (readonly [string, string])[];
}

export const NEARBY_STARS: readonly NearbyStar[] = [
  // --- Ursa Major (the Big Dipper) ---
  { id: 'merak', raHours: 11.0307, decDeg: 56.3824, magnitude: 2.37, distanceLy: 79.7, proper: 'Merak', tint: 'white' },
  { id: 'dubhe', raHours: 11.0621, decDeg: 61.751, magnitude: 1.79, distanceLy: 123, proper: 'Dubhe', tint: 'yellow' },
  { id: 'phecda', raHours: 11.8972, decDeg: 53.6948, magnitude: 2.44, distanceLy: 83.2, proper: 'Phecda', tint: 'white' },
  { id: 'megrez', raHours: 12.2571, decDeg: 57.0326, magnitude: 3.31, distanceLy: 81.4, proper: 'Megrez', tint: 'white' },
  { id: 'alioth', raHours: 12.9005, decDeg: 55.9598, magnitude: 1.77, distanceLy: 82.6, proper: 'Alioth', tint: 'white' },
  { id: 'mizar', raHours: 13.3988, decDeg: 54.9254, magnitude: 2.23, distanceLy: 82.8, proper: 'Mizar', tint: 'white' },
  { id: 'alkaid', raHours: 13.7923, decDeg: 49.3133, magnitude: 1.86, distanceLy: 103.9, proper: 'Alkaid', tint: 'white' },

  // --- Cassiopeia (the W) ---
  { id: 'caph', raHours: 0.1534, decDeg: 59.1498, magnitude: 2.27, distanceLy: 54.5, proper: 'Caph', tint: 'white' },
  { id: 'schedar', raHours: 0.6746, decDeg: 56.5374, magnitude: 2.24, distanceLy: 228, proper: 'Schedar', tint: 'orange' },
  { id: 'gamma-cas', raHours: 0.9451, decDeg: 60.7168, magnitude: 2.15, distanceLy: 613, proper: 'Gamma Cassiopeiae', tint: 'blue' },
  { id: 'ruchbah', raHours: 1.4303, decDeg: 60.2354, magnitude: 2.68, distanceLy: 99, proper: 'Ruchbah', tint: 'white' },
  { id: 'segin', raHours: 1.9067, decDeg: 63.6701, magnitude: 3.35, distanceLy: 410, proper: 'Segin', tint: 'blue' },

  // --- Orion (the hourglass) ---
  { id: 'betelgeuse', raHours: 5.9195, decDeg: 7.4071, magnitude: 0.5, distanceLy: 548, proper: 'Betelgeuse', tint: 'orange' },
  { id: 'rigel', raHours: 5.2423, decDeg: -8.2017, magnitude: 0.13, distanceLy: 863, proper: 'Rigel', tint: 'blue' },
  { id: 'bellatrix', raHours: 5.4189, decDeg: 6.3497, magnitude: 1.64, distanceLy: 243, proper: 'Bellatrix', tint: 'blue' },
  { id: 'mintaka', raHours: 5.5334, decDeg: -0.2991, magnitude: 2.25, distanceLy: 916, proper: 'Mintaka', tint: 'blue' },
  { id: 'alnilam', raHours: 5.6036, decDeg: -1.2019, magnitude: 1.69, distanceLy: 1340, proper: 'Alnilam', tint: 'blue' },
  { id: 'alnitak', raHours: 5.6793, decDeg: -1.9428, magnitude: 1.77, distanceLy: 1260, proper: 'Alnitak', tint: 'blue' },
  { id: 'saiph', raHours: 5.7959, decDeg: -9.6696, magnitude: 2.06, distanceLy: 720, proper: 'Saiph', tint: 'blue' },
] as const;

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: 'ur-major',
    stars: ['merak', 'dubhe', 'megrez', 'phecda', 'alioth', 'mizar', 'alkaid'],
    edges: [
      ['merak', 'dubhe'],
      ['dubhe', 'megrez'],
      ['megrez', 'phecda'],
      ['phecda', 'merak'],
      ['megrez', 'alioth'],
      ['alioth', 'mizar'],
      ['mizar', 'alkaid'],
    ],
  },
  {
    id: 'cassiopeia',
    stars: ['caph', 'schedar', 'gamma-cas', 'ruchbah', 'segin'],
    edges: [
      ['caph', 'schedar'],
      ['schedar', 'gamma-cas'],
      ['gamma-cas', 'ruchbah'],
      ['ruchbah', 'segin'],
    ],
  },
  {
    id: 'orion',
    stars: ['betelgeuse', 'bellatrix', 'mintaka', 'alnilam', 'alnitak', 'rigel', 'saiph'],
    edges: [
      ['betelgeuse', 'bellatrix'],
      ['bellatrix', 'mintaka'],
      ['mintaka', 'rigel'],
      ['betelgeuse', 'alnitak'],
      ['alnitak', 'saiph'],
      ['mintaka', 'alnilam'],
      ['alnilam', 'alnitak'],
      ['saiph', 'rigel'],
    ],
  },
] as const;
