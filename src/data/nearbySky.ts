/**
 * A curated catalog of real nearby stars and the stick figures of eight
 * well-known constellations, so the Planetarium can place actual sky landmarks
 * around the Sun instead of relying only on the procedural backdrop.
 *
 * Coordinates are equatorial: right ascension in hours (0–24), declination in
 * degrees (−90..+90), and an approximate distance in light-years that drives a
 * subtle 3D depth offset. The Big Dipper, the Cassiopeia "W", and the Orion
 * hourglass use the classic IAU figures. The five other figures (Leo, Cygnus,
 * Lyra, Canis Major, Scorpius) follow the modern Stellarium stick figures from
 * the d3-celestial dataset; positions and magnitudes come from the Hipparcos
 * star catalog in the same dataset. Distances are approximate educational
 * values.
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

  // --- Leo (the Lion) ---
  { id: 'regulus', raHours: 10.1395, decDeg: 11.967, magnitude: 1.36, distanceLy: 79.3, proper: 'Regulus', tint: 'blue' },
  { id: 'al-jabhah', raHours: 10.1222, decDeg: 16.763, magnitude: 3.48, distanceLy: 126, proper: 'Al Jabhah', tint: 'blue' },
  { id: 'algieba', raHours: 10.3329, decDeg: 19.841, magnitude: 2.01, distanceLy: 130, proper: 'Algieba', tint: 'orange' },
  { id: 'zosma', raHours: 11.2351, decDeg: 20.524, magnitude: 2.56, distanceLy: 58.4, proper: 'Zosma', tint: 'white' },
  { id: 'denebola', raHours: 11.8177, decDeg: 14.572, magnitude: 2.14, distanceLy: 35.9, proper: 'Denebola', tint: 'white' },
  { id: 'chertan', raHours: 11.2373, decDeg: 15.430, magnitude: 3.33, distanceLy: 165, proper: 'Chertan', tint: 'blue' },
  { id: 'adhafera', raHours: 10.2782, decDeg: 23.417, magnitude: 3.43, distanceLy: 274, proper: 'Adhafera', tint: 'white' },
  { id: 'rasalas', raHours: 9.8794, decDeg: 26.007, magnitude: 3.88, distanceLy: 124, proper: 'Rasalas', tint: 'orange' },
  { id: 'algenubi', raHours: 9.7642, decDeg: 23.774, magnitude: 2.97, distanceLy: 247, proper: 'Algenubi', tint: 'yellow' },

  // --- Cygnus (the Swan) ---
  { id: 'zeta-cygni', raHours: 21.2156, decDeg: 30.227, magnitude: 3.21, distanceLy: 151, proper: 'Zeta Cygni', tint: 'orange' },
  { id: 'aljanah', raHours: 20.7702, decDeg: 33.970, magnitude: 2.48, distanceLy: 72.7, proper: 'Aljanah', tint: 'orange' },
  { id: 'sadr', raHours: 20.3705, decDeg: 40.257, magnitude: 2.23, distanceLy: 1800, proper: 'Sadr', tint: 'yellow' },
  { id: 'fawaris', raHours: 19.7496, decDeg: 45.131, magnitude: 2.86, distanceLy: 165, proper: 'Fawaris', tint: 'blue' },
  { id: 'iota-cygni', raHours: 19.4951, decDeg: 51.730, magnitude: 3.76, distanceLy: 120, proper: 'Iota Cygni', tint: 'white' },
  { id: 'kappa-cygni', raHours: 19.2850, decDeg: 53.368, magnitude: 3.8, distanceLy: 124, proper: 'Kappa Cygni', tint: 'orange' },
  { id: 'deneb', raHours: 20.6905, decDeg: 45.280, magnitude: 1.25, distanceLy: 2615, proper: 'Deneb', tint: 'white' },
  { id: 'eta-cygni', raHours: 19.9384, decDeg: 35.083, magnitude: 3.89, distanceLy: 139, proper: 'Eta Cygni', tint: 'orange' },
  { id: 'albireo', raHours: 19.5120, decDeg: 27.960, magnitude: 3.05, distanceLy: 430, proper: 'Albireo', tint: 'orange' },

  // --- Lyra (the Lyre) ---
  { id: 'nasr-alwaki', raHours: 18.7462, decDeg: 37.605, magnitude: 4.34, distanceLy: 154, proper: 'Nasr Alwaki', tint: 'white' },
  { id: 'epsilon-lyrae', raHours: 18.7397, decDeg: 39.613, magnitude: 4.59, distanceLy: 162, proper: 'Epsilon Lyrae', tint: 'white' },
  { id: 'vega', raHours: 18.6156, decDeg: 38.784, magnitude: 0.03, distanceLy: 25.0, proper: 'Vega', tint: 'blue' },
  { id: 'delta-lyrae', raHours: 18.9084, decDeg: 36.899, magnitude: 4.22, distanceLy: 900, proper: 'Delta Lyrae', tint: 'orange' },
  { id: 'sulafat', raHours: 18.9824, decDeg: 32.690, magnitude: 3.25, distanceLy: 620, proper: 'Sulafat', tint: 'blue' },
  { id: 'sheliak', raHours: 18.8347, decDeg: 33.363, magnitude: 3.52, distanceLy: 960, proper: 'Sheliak', tint: 'blue' },

  // --- Canis Major (the Great Dog) ---
  { id: 'mirzam', raHours: 6.3783, decDeg: -17.956, magnitude: 1.98, distanceLy: 500, proper: 'Mirzam', tint: 'blue' },
  { id: 'sirius', raHours: 6.7525, decDeg: -16.716, magnitude: -1.44, distanceLy: 8.6, proper: 'Sirius', tint: 'blue' },
  { id: 'al-zara', raHours: 7.0504, decDeg: -23.833, magnitude: 3.02, distanceLy: 2566, proper: 'Al Zara', tint: 'blue' },
  { id: 'wezen', raHours: 7.1399, decDeg: -26.393, magnitude: 1.83, distanceLy: 1600, proper: 'Wezen', tint: 'yellow' },
  { id: 'unurgunite', raHours: 7.0287, decDeg: -27.935, magnitude: 3.49, distanceLy: 1120, proper: 'Unurgunite', tint: 'orange' },
  { id: 'adhara', raHours: 6.9771, decDeg: -28.972, magnitude: 1.5, distanceLy: 430, proper: 'Adhara', tint: 'blue' },
  { id: 'furud', raHours: 6.3386, decDeg: -30.063, magnitude: 3.02, distanceLy: 362, proper: 'Furud', tint: 'blue' },
  { id: 'aludra', raHours: 7.4016, decDeg: -29.303, magnitude: 2.45, distanceLy: 3201, proper: 'Aludra', tint: 'blue' },
  { id: 'iota-canis-majoris', raHours: 6.9356, decDeg: -17.054, magnitude: 4.36, distanceLy: 95, proper: 'Iota Canis Majoris', tint: 'blue' },
  { id: 'muliphein', raHours: 7.0626, decDeg: -15.633, magnitude: 4.11, distanceLy: 402, proper: 'Muliphein', tint: 'blue' },
  { id: 'theta-canis-majoris', raHours: 6.9032, decDeg: -12.039, magnitude: 4.08, distanceLy: 262, proper: 'Theta Canis Majoris', tint: 'orange' },

  // --- Scorpius (the Scorpion) ---
  { id: 'fang', raHours: 15.9809, decDeg: -26.114, magnitude: 2.89, distanceLy: 590, proper: 'Fang', tint: 'blue' },
  { id: 'dschubba', raHours: 16.0056, decDeg: -22.622, magnitude: 2.29, distanceLy: 491, proper: 'Dschubba', tint: 'blue' },
  { id: 'acrab', raHours: 16.0906, decDeg: -19.805, magnitude: 2.56, distanceLy: 404, proper: 'Acrab', tint: 'blue' },
  { id: 'alniyat', raHours: 16.3531, decDeg: -25.593, magnitude: 2.9, distanceLy: 696, proper: 'Alniyat', tint: 'white' },
  { id: 'antares', raHours: 16.4901, decDeg: -26.432, magnitude: 1.06, distanceLy: 550, proper: 'Antares', tint: 'orange' },
  { id: 'paikauhale', raHours: 16.5980, decDeg: -28.216, magnitude: 2.82, distanceLy: 472, proper: 'Paikauhale', tint: 'blue' },
  { id: 'larawag', raHours: 16.8361, decDeg: -34.293, magnitude: 2.29, distanceLy: 63.7, proper: 'Larawag', tint: 'orange' },
  { id: 'xamidimura', raHours: 16.8645, decDeg: -38.047, magnitude: 3, distanceLy: 820, proper: 'Xamidimura', tint: 'blue' },
  { id: 'grafias', raHours: 16.9097, decDeg: -42.361, magnitude: 3.62, distanceLy: 570, proper: 'Grafias', tint: 'orange' },
  { id: 'eta-scorpii', raHours: 17.2026, decDeg: -43.239, magnitude: 3.32, distanceLy: 72, proper: 'Eta Scorpii', tint: 'yellow' },
  { id: 'sargas', raHours: 17.6220, decDeg: -42.998, magnitude: 1.86, distanceLy: 330, proper: 'Sargas', tint: 'yellow' },
  { id: 'girtab', raHours: 17.7931, decDeg: -40.127, magnitude: 2.99, distanceLy: 1920, proper: 'Girtab', tint: 'yellow' },
  { id: 'mula', raHours: 17.7081, decDeg: -39.030, magnitude: 2.39, distanceLy: 480, proper: 'Mula', tint: 'blue' },
  { id: 'shaula', raHours: 17.5601, decDeg: -37.104, magnitude: 1.62, distanceLy: 570, proper: 'Shaula', tint: 'blue' },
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
  {
    id: 'leo',
    stars: ['regulus', 'al-jabhah', 'algieba', 'zosma', 'denebola', 'chertan', 'adhafera', 'rasalas', 'algenubi'],
    edges: [
      ['regulus', 'al-jabhah'],
      ['al-jabhah', 'algieba'],
      ['algieba', 'zosma'],
      ['zosma', 'denebola'],
      ['denebola', 'chertan'],
      ['chertan', 'regulus'],
      ['algieba', 'adhafera'],
      ['adhafera', 'rasalas'],
      ['rasalas', 'algenubi'],
    ],
  },
  {
    id: 'cygnus',
    stars: ['zeta-cygni', 'aljanah', 'sadr', 'fawaris', 'iota-cygni', 'kappa-cygni', 'deneb', 'eta-cygni', 'albireo'],
    edges: [
      ['zeta-cygni', 'aljanah'],
      ['aljanah', 'sadr'],
      ['sadr', 'fawaris'],
      ['fawaris', 'iota-cygni'],
      ['iota-cygni', 'kappa-cygni'],
      ['deneb', 'sadr'],
      ['sadr', 'eta-cygni'],
      ['eta-cygni', 'albireo'],
    ],
  },
  {
    id: 'lyra',
    stars: ['nasr-alwaki', 'epsilon-lyrae', 'vega', 'delta-lyrae', 'sulafat', 'sheliak'],
    edges: [
      ['nasr-alwaki', 'epsilon-lyrae'],
      ['epsilon-lyrae', 'vega'],
      ['vega', 'nasr-alwaki'],
      ['nasr-alwaki', 'delta-lyrae'],
      ['delta-lyrae', 'sulafat'],
      ['sulafat', 'sheliak'],
      ['sheliak', 'nasr-alwaki'],
    ],
  },
  {
    id: 'canis-major',
    stars: ['mirzam', 'sirius', 'al-zara', 'wezen', 'unurgunite', 'adhara', 'furud', 'aludra', 'iota-canis-majoris', 'muliphein', 'theta-canis-majoris'],
    edges: [
      ['mirzam', 'sirius'],
      ['sirius', 'al-zara'],
      ['al-zara', 'wezen'],
      ['wezen', 'unurgunite'],
      ['unurgunite', 'adhara'],
      ['adhara', 'furud'],
      ['aludra', 'wezen'],
      ['sirius', 'iota-canis-majoris'],
      ['iota-canis-majoris', 'muliphein'],
      ['muliphein', 'theta-canis-majoris'],
      ['theta-canis-majoris', 'iota-canis-majoris'],
    ],
  },
  {
    id: 'scorpius',
    stars: ['fang', 'dschubba', 'acrab', 'alniyat', 'antares', 'paikauhale', 'larawag', 'xamidimura', 'grafias', 'eta-scorpii', 'sargas', 'girtab', 'mula', 'shaula'],
    edges: [
      ['fang', 'dschubba'],
      ['dschubba', 'acrab'],
      ['dschubba', 'alniyat'],
      ['alniyat', 'antares'],
      ['antares', 'paikauhale'],
      ['paikauhale', 'larawag'],
      ['larawag', 'xamidimura'],
      ['xamidimura', 'grafias'],
      ['grafias', 'eta-scorpii'],
      ['eta-scorpii', 'sargas'],
      ['sargas', 'girtab'],
      ['girtab', 'mula'],
      ['mula', 'shaula'],
    ],
  },
] as const;
