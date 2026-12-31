import { getLocale, type Locale } from '../i18n/locale';
import { translate } from '../i18n/translate';

/**
 * Geometry for the eclipse lab. Radii and distances are real physical values
 * in km. The lunar orbit is inclined by about 5.15° to Earth's orbital plane
 * (the ecliptic). At new moon or full moon the Moon can pass near a node only
 * if the node line points close to the Sun–Earth line: this is the "eclipse
 * season", which the node-angle slider explores.
 */

export const SUN_RADIUS_KM = 695_700;
export const EARTH_RADIUS_KM = 6_371;
export const MOON_RADIUS_KM = 1_737.4;
export const EARTH_MOON_DISTANCE_KM = 384_400;
export const EARTH_SUN_DISTANCE_KM = 149_597_870.7;

/** Mean inclination of the Moon's orbit to the ecliptic. */
export const MOON_ORBIT_INCLINATION_DEG = 5.145;

/**
 * Approximate half-width of the eclipse season in node-phase angle. A lunar
 * eclipse can happen roughly when the node is within about 12° of the
 * Sun–Earth line and a solar eclipse slightly closer (about 10°). These are
 * practical screening values for the teaching model, not precise limits.
 */
export const SOLAR_ECLIPSE_NODE_HALF_WIDTH_DEG = 10;
export const LUNAR_ECLIPSE_NODE_HALF_WIDTH_DEG = 12;

export type EclipseKind = 'none' | 'partial' | 'annular' | 'total';

export interface EclipseGeometry {
  /** Angle (rad) between the node line and the Sun–Earth line at the moment of syzygy. */
  nodePhaseRad: number;
  /** Signed inclination of the node line relative to the ecliptic, deg. */
  signedDeg: number;
  /** Direction of the Moon's node line and the tilted lunar orbit in the plane. */
  nodeVector: { x: number; z: number };
  /** Whether the Moon at syzygy lies close enough to a node for an eclipse. */
  nodeAligned: boolean;
  /** Angular separation between Sun and Moon centers at syzygy (rad). */
  angularSeparationRad: number;
  /** Angular radius of Sun and Moon as seen from Earth (rad). */
  sunAngularRadiusRad: number;
  moonAngularRadiusRad: number;
  /** Angular half-width of Earth's umbra at the Moon's distance (rad). */
  umbraAngularRadiusRad: number;
  /** Human-readable labels for the interface. */
  nodePhaseLabel: string;
}

export interface SolarEclipse {
  kind: EclipseKind;
  /** Fraction (0...1) of the Sun's disc area covered by the Moon. */
  coverageFraction: number;
  description: string;
}

export interface LunarEclipse {
  kind: EclipseKind;
  /** Fraction of the Moon's disc inside the umbra, 0...1. */
  umbraCoverageFraction: number;
  description: string;
}

export interface NodeSeparation {
  /** Angle between the nearest node and the Sun–Earth line, in degrees. */
  separationDeg: number;
}

/** Angular radius of a sphere seen from a distance (rad). */
export function angularRadiusRad(radiusKm: number, distanceKm: number): number {
  if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
    throw new RangeError('Radius must be positive');
  }
  if (!Number.isFinite(distanceKm) || distanceKm <= radiusKm) {
    throw new RangeError('Distance must exceed the radius');
  }
  return Math.asin(radiusKm / distanceKm);
}

/**
 * Direction of the Moon's node line for a node phase angle `nodePhase` and
 * an orbit inclination. The phase is measured from the Sun–Earth line, so
 * phase = 0 means a new moon at a node and phase = π a full moon at a node.
 * The returned vector lies in the ecliptic plane; its tilt is the signed
 * inclination angle of the lunar orbit around that line.
 */
export function eclipseGeometry(
  nodePhaseRad: number,
  inclinationDeg = MOON_ORBIT_INCLINATION_DEG,
  locale: Locale = getLocale(),
): EclipseGeometry {
  if (!Number.isFinite(nodePhaseRad)) {
    throw new RangeError('Node phase must be a finite angle');
  }
  if (!Number.isFinite(inclinationDeg) || inclinationDeg < 0 || inclinationDeg > 30) {
    throw new RangeError('Inclination must be a finite angle between 0 and 30 degrees');
  }
  // Reduce to [-π, π].
  const tau = 2 * Math.PI;
  const phase =
    ((((nodePhaseRad + Math.PI) % tau) + tau) % tau) - Math.PI;
  const absPhase = Math.abs(phase);
  const nodeAligned = absPhase <= (SOLAR_ECLIPSE_NODE_HALF_WIDTH_DEG * Math.PI) / 180;

  const sunAngularRadiusRad = angularRadiusRad(SUN_RADIUS_KM, EARTH_SUN_DISTANCE_KM);
  const moonAngularRadiusRad = angularRadiusRad(
    MOON_RADIUS_KM,
    EARTH_MOON_DISTANCE_KM,
  );
  // The Sun is on the far side of Earth from the Moon. Seen from the Moon's
  // orbit, the Sun's center lies beyond Earth at distance S + D, while Earth
  // is at distance D; the umbra is the angular radius of Earth's disc minus
  // the angular radius of the Sun.
  const umbraAngularRadiusRad = Math.max(
    0,
    angularRadiusRad(EARTH_RADIUS_KM, EARTH_MOON_DISTANCE_KM) -
      angularRadiusRad(
        SUN_RADIUS_KM,
        EARTH_MOON_DISTANCE_KM + EARTH_SUN_DISTANCE_KM,
      ),
  );

  // The angular separation of Moon and Sun at syzygy grows with the
  // inclination multiplied by the sine of the node phase: the farther the
  // node line is from the Sun–Earth line, the higher or lower the Moon sits
  // relative to the ecliptic.
  const inclinationRad = (inclinationDeg * Math.PI) / 180;
  const angularSeparationRad =
    Math.asin(Math.sin(inclinationRad) * Math.abs(Math.sin(phase)));

  const signedDeg =
    Math.abs(Math.sin(phase)) < 1e-9
      ? 0
      : (inclinationDeg * Math.sin(phase)) / Math.abs(Math.sin(phase));

  return {
    nodePhaseRad: phase,
    signedDeg,
    nodeVector: { x: Math.cos(phase), z: Math.sin(phase) },
    nodeAligned,
    angularSeparationRad,
    sunAngularRadiusRad,
    moonAngularRadiusRad,
    umbraAngularRadiusRad,
    nodePhaseLabel: translate(
      locale,
      nodeAligned ? 'eclipse.nodePhaseAligned' : 'eclipse.nodePhaseFar',
    ),
  };
}

/** How far the nearest node is from the Sun–Earth line for a node phase. */
export function nodeSeparationFromSyzygy(nodePhaseRad: number): NodeSeparation {
  const tau = 2 * Math.PI;
  const phase =
    ((((nodePhaseRad + Math.PI) % tau) + tau) % tau) - Math.PI;
  const limited = Math.min(Math.abs(phase), Math.PI - Math.abs(phase));
  return { separationDeg: (limited * 180) / Math.PI };
}

/**
 * Classify a solar eclipse for a given node phase, inclination and lunar
 * distance. Total or annular eclipses need the Moon centered on the Sun and
 * its apparent size large enough; as the node phase moves away from zero the
 * eclipse becomes partial, then disappears past the solar eclipse limit.
 */
export function solarEclipseAt(
  nodePhaseRad: number,
  inclinationDeg = MOON_ORBIT_INCLINATION_DEG,
  moonDistanceKm = EARTH_MOON_DISTANCE_KM,
  locale: Locale = getLocale(),
): SolarEclipse {
  if (!Number.isFinite(moonDistanceKm) || moonDistanceKm <= MOON_RADIUS_KM) {
    throw new RangeError('Moon distance must exceed the Moon radius');
  }
  const geometry = eclipseGeometry(nodePhaseRad, inclinationDeg, locale);
  const separation = geometry.angularSeparationRad;
  const sumRadii = geometry.sunAngularRadiusRad + geometry.moonAngularRadiusRad;
  const moonRad = angularRadiusRad(MOON_RADIUS_KM, moonDistanceKm);
  const diffRadii = Math.abs(geometry.sunAngularRadiusRad - moonRad);

  if (separation >= sumRadii) {
    return {
      kind: 'none',
      coverageFraction: 0,
      description: translate(locale, 'eclipse.desc.solar.none'),
    };
  }

  // The overlapping area of two discs as a fraction of the Sun's disc.
  const r1 = geometry.sunAngularRadiusRad;
  const r2 = moonRad;
  const d = Math.max(0, separation);
  const overlap = overlapArea(r1, r2, d);
  const coverageFraction = Math.min(1, overlap / (Math.PI * r1 * r1));

  if (d < diffRadii) {
    if (moonRad >= geometry.sunAngularRadiusRad) {
      return {
        kind: 'total',
        coverageFraction: 1,
        description: translate(locale, 'eclipse.desc.solar.total'),
      };
    }
    return {
      kind: 'annular',
      coverageFraction,
      description: translate(locale, 'eclipse.desc.solar.annular'),
    };
  }

  return {
    kind: 'partial',
    coverageFraction,
    description: translate(locale, 'eclipse.desc.solar.partial', {
      percent: Math.round(coverageFraction * 100),
    }),
  };
}

/** Area of the intersection of two circles. */
export function overlapArea(r1: number, r2: number, d: number): number {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) {
    const smaller = Math.min(r1, r2);
    return Math.PI * smaller * smaller;
  }
  const r1Squared = r1 * r1;
  const r2Squared = r2 * r2;
  const cos1 = Math.min(1, Math.max(-1, (d * d + r1Squared - r2Squared) / (2 * d * r1)));
  const cos2 = Math.min(1, Math.max(-1, (d * d + r2Squared - r1Squared) / (2 * d * r2)));
  const part1 = r1Squared * Math.acos(cos1);
  const part2 = r2Squared * Math.acos(cos2);
  const part3 = 0.5 * Math.sqrt(
    Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)),
  );
  return part1 + part2 - part3;
}

/**
 * Classify a lunar eclipse at full moon from the node phase and inclination.
 * At full moon the node separation is the same as at new moon, so the same
 * node angle drives whether the Moon's disc enters Earth's umbra.
 */
export function lunarEclipseAt(
  nodePhaseRad: number,
  inclinationDeg = MOON_ORBIT_INCLINATION_DEG,
  locale: Locale = getLocale(),
): LunarEclipse {
  const geometry = eclipseGeometry(nodePhaseRad, inclinationDeg, locale);
  const separation = geometry.angularSeparationRad;
  const umbra = geometry.umbraAngularRadiusRad;
  const moon = geometry.moonAngularRadiusRad;
  const sum = umbra + moon;
  const diff = Math.max(0, umbra - moon);

  if (separation >= sum) {
    return {
      kind: 'none',
      umbraCoverageFraction: 0,
      description: translate(locale, 'eclipse.desc.lunar.none'),
    };
  }

  const moonArea = Math.PI * moon * moon;
  const covered = overlapArea(moon, umbra, separation) / moonArea;
  if (separation < diff) {
    return {
      kind: 'total',
      umbraCoverageFraction: Math.min(1, covered),
      description: translate(locale, 'eclipse.desc.lunar.total'),
    };
  }
  return {
    kind: 'partial',
    umbraCoverageFraction: Math.min(1, covered),
    description: translate(locale, 'eclipse.desc.lunar.partial', {
      percent: Math.round(covered * 100),
    }),
  };
}

/** True when the node line is close enough to the Sun for an eclipse season. */
export function isEclipseSeason(nodePhaseRad: number, forLunar = false): boolean {
  const tau = 2 * Math.PI;
  const phase =
    ((((nodePhaseRad + Math.PI) % tau) + tau) % tau) - Math.PI;
  const separation = Math.min(Math.abs(phase), Math.PI - Math.abs(phase));
  const limit = forLunar ? LUNAR_ECLIPSE_NODE_HALF_WIDTH_DEG : SOLAR_ECLIPSE_NODE_HALF_WIDTH_DEG;
  return separation <= (limit * Math.PI) / 180;
}
