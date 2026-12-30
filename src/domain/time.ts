import { orbitPeriodYears, SECONDS_PER_DAY, SECONDS_PER_YEAR } from './orbit';

/**
 * Time scale used by every lab:
 * - `simulation` is compressed for a quick, readable overview;
 * - `real` uses the actual physical pace: one elapsed second advances the
 *   model by one real second.
 *
 * Switching modes only changes the rate; positions and phases continue from
 * their current state instead of jumping to a new configuration.
 */
export type TimeMode = 'simulation' | 'real';

const TAU = Math.PI * 2;

/** Real mean angular speed along a planetarium orbit, in rad/s. */
export function realOrbitAngularSpeed(orbitalPeriodDays: number): number {
  if (!Number.isFinite(orbitalPeriodDays) || orbitalPeriodDays <= 0) {
    throw new RangeError('Orbital period must be a positive number of days');
  }
  return TAU / (orbitalPeriodDays * SECONDS_PER_DAY);
}

/** Real axial spin speed, in rad/s. The sign is handled by axial tilt. */
export function realSpinAngularSpeed(rotationPeriodHours: number): number {
  if (!Number.isFinite(rotationPeriodHours)) {
    throw new RangeError('Rotation period must be a finite number of hours');
  }
  if (rotationPeriodHours === 0) return 0;
  return TAU / (Math.abs(rotationPeriodHours) * 3600);
}

/** Real mean-anomaly rate for an Orbit lab ellipse, in rad/s. */
export function realMeanAnomalyPerSecond(aAu: number): number {
  return TAU / (orbitPeriodYears(aAu) * SECONDS_PER_YEAR);
}

/** Real Moon-phase rate in days of synodic month per elapsed second. */
export function realMoonPhaseDaysPerSecond(): number {
  return 1 / SECONDS_PER_DAY;
}
