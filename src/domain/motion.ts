export const TAU = Math.PI * 2;

/** One Earth year in days, used only to derive human-friendly display values. */
export const EARTH_YEAR_DAYS = 365.25;

/**
 * Motion in the planetarium is intentionally illustrative. Real orbital-period
 * ratios would leave the outer planets almost still while Mercury races round
 * the Sun, so the ratios are compressed with a gentle power curve.
 *
 * The base periods are deliberately unhurried: one Earth year takes 36 seconds
 * on screen and one Earth day takes 48 seconds, which keeps the scene calm
 * enough to read the fact card while the planets are still visibly moving.
 */
export const VISUAL_ORBIT_BASE_SECONDS = 36;
export const VISUAL_ORBIT_EXPONENT = 0.38;
export const VISUAL_SPIN_BASE_SECONDS = 48;

/**
 * Convert an orbital period in Earth days into a visible period in seconds.
 * The ordering of periods is preserved: Mercury moves fastest and Neptune
 * slowest, but the numerical ratio between them is compressed.
 */
export function visualOrbitPeriodSeconds(orbitalPeriodDays: number): number {
  if (!Number.isFinite(orbitalPeriodDays) || orbitalPeriodDays <= 0) {
    throw new RangeError('Orbital period must be a positive number of days');
  }
  return (
    VISUAL_ORBIT_BASE_SECONDS *
    Math.pow(orbitalPeriodDays / EARTH_YEAR_DAYS, VISUAL_ORBIT_EXPONENT)
  );
}

/**
 * Visual spin is also illustrative, but relative order is kept: a shorter
 * rotation period produces a faster visible spin. The sign of the period is
 * not used here because axial tilt already carries retrograde orientation in
 * the 3D model.
 */
export function visualSpinRadiansPerSecond(rotationPeriodHours: number): number {
  if (!Number.isFinite(rotationPeriodHours) || rotationPeriodHours === 0) {
    return 0;
  }
  const hours = Math.abs(rotationPeriodHours);
  const visualPeriodSeconds =
    VISUAL_SPIN_BASE_SECONDS * Math.pow(hours / 24, 0.42);
  return TAU / visualPeriodSeconds;
}

/**
 * Compress the enormous range of Solar System distances so every planet can
 * be seen in one view while keeping more breathing room between the orbits
 * than the earlier compact layout. The resulting value is a scene unit, not
 * a physical distance.
 */
export const VISUAL_ORBIT_RADIUS_BASE = 4.4;
export const VISUAL_ORBIT_RADIUS_LOG_SCALE = 7;

export function compressOrbitRadius(distanceAu: number): number {
  if (!Number.isFinite(distanceAu) || distanceAu <= 0) {
    throw new RangeError('Orbital distance must be a positive number of AU');
  }
  return (
    VISUAL_ORBIT_RADIUS_BASE +
    VISUAL_ORBIT_RADIUS_LOG_SCALE * Math.log(1 + distanceAu)
  );
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
