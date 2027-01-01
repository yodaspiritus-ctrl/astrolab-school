/**
 * Convert the equatorial catalog into 3D positions around the Sun.
 *
 * Directions (right ascension / declination) are kept exact, so the stick
 * figures look correct on the sky from any viewpoint near the Sun. Distances
 * are compressed monotonically onto a thin shell between the Solar System
 * orbits and the procedural backdrop, preserving the depth ordering of the
 * real stars: nearer stars sit closer to the Sun and appear larger.
 */
import {
  CONSTELLATIONS,
  NEARBY_STARS,
  type Constellation,
  type NearbyStar,
  type NearbyStarTint,
} from '../data/nearbySky';

export const NEARBY_SKY_RADIUS_MIN = 106;
export const NEARBY_SKY_RADIUS_MAX = 156;
/** Near distance of the logarithmic depth curve, about Proxima Centauri. */
const NEARBY_SKY_DEPTH_SCALE = 4.2;
/** Upper end of the curve, about the farthest supergiants in the catalog. */
const NEARBY_SKY_FAR_LY = 2000;

const TAU = Math.PI * 2;

/** Slow breathing rhythm shared by all constellation figures. */
export const CONSTELLATION_PULSE_PERIOD_SECONDS = 9;
export const CONSTELLATION_PULSE_MIN_OPACITY = 0.015;
export const CONSTELLATION_PULSE_MAX_OPACITY = 0.2;

/**
 * Deterministic opacity for a constellation figure: it breathes slowly
 * between nearly invisible and clearly outlined, then fades again.
 */
export function constellationLineOpacity(timeSeconds: number, phase: number): number {
  const wave =
    0.5 +
    0.5 *
      Math.sin(
        (timeSeconds * TAU) / CONSTELLATION_PULSE_PERIOD_SECONDS + phase,
      );
  return (
    CONSTELLATION_PULSE_MIN_OPACITY +
    (CONSTELLATION_PULSE_MAX_OPACITY - CONSTELLATION_PULSE_MIN_OPACITY) *
      wave
  );
}

/** Smallest colour fraction a marker keeps so distant stars still read warm. */
export const NEARBY_SKY_TINT: Record<NearbyStarTint, readonly [number, number, number]> = {
  blue: [0.72, 0.84, 1],
  white: [0.97, 0.985, 1],
  yellow: [1, 0.94, 0.78],
  orange: [1, 0.8, 0.55],
};

export interface SkyVector {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export function equatorialDirection(source: {
  readonly raHours: number;
  readonly decDeg: number;
}): SkyVector {
  const ra = (source.raHours / 24) * TAU;
  const dec = (source.decDeg * Math.PI) / 180;
  const cosDec = Math.cos(dec);
  return {
    x: cosDec * Math.cos(ra),
    y: Math.sin(dec),
    z: cosDec * Math.sin(ra),
  };
}

/**
 * Monotonic logarithmic compression of a light-year distance onto the
 * nearby-sky shell. Nearby stars keep a visible lead over distant ones,
 * while a 2000-light-year supergiant still fits inside the scene.
 */
export function nearbySkyRadius(distanceLy: number): number {
  const clamped = Math.max(0, distanceLy);
  const scaled = Math.log1p(clamped / NEARBY_SKY_DEPTH_SCALE);
  // Anchor the inner edge at the scale distance itself (about Proxima).
  const minimum = Math.log1p(1);
  const maximum = Math.log1p(NEARBY_SKY_FAR_LY / NEARBY_SKY_DEPTH_SCALE);
  const fraction = Math.min(1, Math.max(0, (scaled - minimum) / (maximum - minimum)));
  return (
    NEARBY_SKY_RADIUS_MIN +
    (NEARBY_SKY_RADIUS_MAX - NEARBY_SKY_RADIUS_MIN) * fraction
  );
}

export interface NearbySkyStar {
  readonly star: NearbyStar;
  readonly position: SkyVector;
  readonly tint: readonly [number, number, number];
}

export interface NearbySkyEdge {
  readonly from: NearbySkyStar;
  readonly to: NearbySkyStar;
}

export interface NearbySkyConstellation {
  readonly constellation: Constellation;
  readonly members: readonly NearbySkyStar[];
  readonly edges: readonly NearbySkyEdge[];
  /** Average of the member positions; used to anchor the name label. */
  readonly centroid: SkyVector;
}

export interface NearbySkyLayout {
  readonly starById: ReadonlyMap<string, NearbySkyStar>;
  readonly constellations: readonly NearbySkyConstellation[];
}

export function buildNearbySkyLayout(): NearbySkyLayout {
  const starById = new Map<string, NearbySkyStar>();
  for (const star of NEARBY_STARS) {
    const direction = equatorialDirection(star);
    const radius = nearbySkyRadius(star.distanceLy);
    starById.set(star.id, {
      star,
      position: {
        x: direction.x * radius,
        y: direction.y * radius,
        z: direction.z * radius,
      },
      tint: NEARBY_SKY_TINT[star.tint] ?? NEARBY_SKY_TINT.white,
    });
  }

  const constellations = CONSTELLATIONS.map((constellation) => {
    const members = constellation.stars
      .map((id) => starById.get(id))
      .filter((star): star is NearbySkyStar => star !== undefined);
    const edges = constellation.edges
      .map(([fromId, toId]) => {
        const from = starById.get(fromId);
        const to = starById.get(toId);
        return from && to ? { from, to } : null;
      })
      .filter((edge): edge is NearbySkyEdge => edge !== null);
    const centroid = members.reduce(
      (sum, member) => ({
        x: sum.x + member.position.x / members.length,
        y: sum.y + member.position.y / members.length,
        z: sum.z + member.position.z / members.length,
      }),
      { x: 0, y: 0, z: 0 },
    );
    return { constellation, members, edges, centroid };
  });

  return { starById, constellations };
}

export interface ConstellationSummary {
  readonly id: string;
  readonly starCount: number;
  readonly brightest: NearbyStar | null;
  readonly distanceMinLy: number;
  readonly distanceMaxLy: number;
}

/** Compact facts for the constellation info panel, derived from the catalog. */
export function getConstellationSummary(id: string): ConstellationSummary | null {
  const constellation = CONSTELLATIONS.find((item) => item.id === id);
  if (!constellation) return null;
  const stars = constellation.stars
    .map((starId) => NEARBY_STARS.find((star) => star.id === starId))
    .filter((star): star is NearbyStar => star !== undefined);
  const first = stars[0];
  if (!first) {
    return {
      id,
      starCount: 0,
      brightest: null,
      distanceMinLy: 0,
      distanceMaxLy: 0,
    };
  }
  let brightest = first;
  let distanceMinLy = first.distanceLy;
  let distanceMaxLy = first.distanceLy;
  for (const star of stars) {
    if (star.magnitude < brightest.magnitude) brightest = star;
    if (star.distanceLy < distanceMinLy) distanceMinLy = star.distanceLy;
    if (star.distanceLy > distanceMaxLy) distanceMaxLy = star.distanceLy;
  }
  return {
    id,
    starCount: stars.length,
    brightest,
    distanceMinLy,
    distanceMaxLy,
  };
}
