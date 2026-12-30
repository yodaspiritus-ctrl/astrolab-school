import { AU_KM } from '../data/bodies';

/** Seconds in one mean Earth day. */
export const SECONDS_PER_DAY = 86_400;
/** Seconds in one Julian Earth year (365.25 days). */
export const SECONDS_PER_YEAR = 365.25 * SECONDS_PER_DAY;

/**
 * Gravitational parameter of the Sun in AU³ / year². For a planet much lighter
 * than the Sun this gives Kepler's third law T² = a³ (years, AU).
 */
export const MU_SUN_AU3_YEAR2 = 4 * Math.PI * Math.PI;

/**
 * The orbit lab is a teaching model: one Earth year takes 36 seconds on screen,
 * like the planetarium's visual year. Real ratios between periods are kept.
 */
export const ORBIT_LAB_SECONDS_PER_EARTH_YEAR = 36;

export const MIN_SEMI_MAJOR_AU = 0.3;
export const MAX_SEMI_MAJOR_AU = 3;
export const MIN_ECCENTRICITY = 0;
export const MAX_ECCENTRICITY = 0.85;

export interface OrbitState {
  /** Position relative to the Sun at one focus; perihelion lies on +x. */
  xAu: number;
  yAu: number;
  meanAnomalyRad: number;
  eccentricAnomalyRad: number;
  trueAnomalyRad: number;
  distanceAu: number;
  speedKmS: number;
  periodYears: number;
  perihelionAu: number;
  aphelionAu: number;
}

export interface OrbitPoint {
  xAu: number;
  yAu: number;
}

function validateElements(aAu: number, eccentricity: number): void {
  if (!Number.isFinite(aAu) || aAu <= 0) {
    throw new RangeError('Semi-major axis must be a positive number of AU');
  }
  if (!Number.isFinite(eccentricity) || eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError('Eccentricity must be in the range [0, 1) for an ellipse');
  }
}

/** Kepler's third law for a test planet around a one-solar-mass star. */
export function orbitPeriodYears(aAu: number): number {
  if (!Number.isFinite(aAu) || aAu <= 0) {
    throw new RangeError('Semi-major axis must be a positive number of AU');
  }
  return Math.pow(aAu, 1.5);
}

/** Normalize an angle in radians to [0, 2π). */
export function normalizeMeanAnomaly(meanAnomalyRad: number): number {
  if (!Number.isFinite(meanAnomalyRad)) {
    throw new RangeError('Mean anomaly must be a finite angle in radians');
  }
  const tau = 2 * Math.PI;
  return ((meanAnomalyRad % tau) + tau) % tau;
}

/**
 * Solve Kepler's equation M = E − e·sin(E) for the eccentric anomaly.
 * Newton iteration converges quickly for the range of eccentricities exposed
 * by the lab (0 ≤ e ≤ 0.85).
 */
export function solveEccentricAnomaly(
  meanAnomalyRad: number,
  eccentricity: number,
): number {
  if (!Number.isFinite(eccentricity) || eccentricity < 0 || eccentricity >= 1) {
    throw new RangeError('Eccentricity must be in the range [0, 1) for an ellipse');
  }
  if (!Number.isFinite(meanAnomalyRad)) {
    throw new RangeError('Mean anomaly must be a finite angle in radians');
  }
  const tau = 2 * Math.PI;
  // Reduce to [-π, π] for symmetry and numerical comfort.
  const reduced = ((((meanAnomalyRad + Math.PI) % tau) + tau) % tau) - Math.PI;
  let eccentricAnomaly =
    eccentricity < 0.8
      ? reduced
      : reduced + 0.85 * eccentricity * Math.sign(Math.sin(reduced));
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const residual =
      eccentricAnomaly -
      eccentricity * Math.sin(eccentricAnomaly) -
      reduced;
    const derivative = 1 - eccentricity * Math.cos(eccentricAnomaly);
    const step = residual / derivative;
    eccentricAnomaly -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return eccentricAnomaly;
}

/**
 * Compute the position and speed for a Keplerian ellipse at a given mean
 * anomaly. The Sun is at one focus (origin); perihelion is on +x.
 */
export function orbitStateFromMeanAnomaly(
  aAu: number,
  eccentricity: number,
  meanAnomalyRad: number,
): OrbitState {
  validateElements(aAu, eccentricity);
  if (!Number.isFinite(meanAnomalyRad)) {
    throw new RangeError('Mean anomaly must be a finite angle in radians');
  }
  const eccentricAnomaly = solveEccentricAnomaly(meanAnomalyRad, eccentricity);
  const cosE = Math.cos(eccentricAnomaly);
  const sinE = Math.sin(eccentricAnomaly);
  const semiMinor = aAu * Math.sqrt(1 - eccentricity * eccentricity);
  const xAu = aAu * (cosE - eccentricity);
  const yAu = semiMinor * sinE;
  const distanceAu = aAu * (1 - eccentricity * cosE);
  const velocityAuPerYear = Math.sqrt(
    MU_SUN_AU3_YEAR2 * (2 / distanceAu - 1 / aAu),
  );
  const speedKmS = (velocityAuPerYear * AU_KM) / SECONDS_PER_YEAR;
  return {
    xAu,
    yAu,
    meanAnomalyRad: normalizeMeanAnomaly(meanAnomalyRad),
    eccentricAnomalyRad: eccentricAnomaly,
    trueAnomalyRad: Math.atan2(yAu, xAu),
    distanceAu,
    speedKmS,
    periodYears: orbitPeriodYears(aAu),
    perihelionAu: aAu * (1 - eccentricity),
    aphelionAu: aAu * (1 + eccentricity),
  };
}

/** How much mean anomaly passes per real second in the lab animation. */
export function meanAnomalyPerSecond(aAu: number): number {
  return (2 * Math.PI) / (orbitPeriodYears(aAu) * ORBIT_LAB_SECONDS_PER_EARTH_YEAR);
}

/**
 * Polygon (Sun followed by sampled orbit positions) for the area swept in an
 * equal interval of mean anomaly. Equal mean-anomaly intervals are equal time
 * intervals under Kepler's second law, so these two polygons have equal area.
 */
export function equalAreaSectorPoints(
  aAu: number,
  eccentricity: number,
  centerMeanAnomalyRad: number,
  fractionOfPeriod: number,
  samples = 32,
): OrbitPoint[] {
  validateElements(aAu, eccentricity);
  if (
    !Number.isFinite(fractionOfPeriod) ||
    fractionOfPeriod <= 0 ||
    fractionOfPeriod >= 1
  ) {
    throw new RangeError('Sector fraction must be between 0 and 1');
  }
  if (!Number.isInteger(samples) || samples < 2) {
    throw new RangeError('Sector samples must be an integer of at least 2');
  }
  const delta = 2 * Math.PI * fractionOfPeriod;
  const points: OrbitPoint[] = [{ xAu: 0, yAu: 0 }];
  for (let index = 0; index <= samples; index += 1) {
    const meanAnomaly =
      centerMeanAnomalyRad - delta / 2 + (delta * index) / samples;
    const state = orbitStateFromMeanAnomaly(aAu, eccentricity, meanAnomaly);
    points.push({ xAu: state.xAu, yAu: state.yAu });
  }
  return points;
}
