import { describe, expect, it } from 'vitest';
import {
  EARTH_MOON_DISTANCE_KM,
  EARTH_RADIUS_KM,
  EARTH_SUN_DISTANCE_KM,
  LUNAR_ECLIPSE_NODE_HALF_WIDTH_DEG,
  MOON_ORBIT_INCLINATION_DEG,
  MOON_RADIUS_KM,
  SUN_RADIUS_KM,
  angularRadiusRad,
  eclipseGeometry,
  isEclipseSeason,
  lunarEclipseAt,
  nodeSeparationFromSyzygy,
  overlapArea,
  solarEclipseAt,
} from '../../src/domain/eclipses';

const DEG = Math.PI / 180;

describe('eclipse angular geometry', () => {
  it('computes the apparent sizes of the Sun and Moon from Earth', () => {
    const sun = angularRadiusRad(SUN_RADIUS_KM, EARTH_SUN_DISTANCE_KM);
    const moon = angularRadiusRad(MOON_RADIUS_KM, EARTH_MOON_DISTANCE_KM);
    expect(sun / DEG).toBeCloseTo(0.2665, 3);
    expect(moon / DEG).toBeCloseTo(0.259, 2);
    expect(moon).toBeLessThan(sun);
    expect(() => angularRadiusRad(0, 10)).toThrow(RangeError);
    expect(() => angularRadiusRad(10, 5)).toThrow(RangeError);
  });

  it('computes an umbra radius at the Moon of about 0.7 degrees', () => {
    const geometry = eclipseGeometry(0);
    expect(geometry.umbraAngularRadiusRad / DEG).toBeCloseTo(0.7, 1);
    expect(EARTH_RADIUS_KM).toBeLessThan(EARTH_MOON_DISTANCE_KM);
  });

  it('aligns the node line with the Sun at node phase zero', () => {
    const geometry = eclipseGeometry(0);
    expect(geometry.nodeAligned).toBe(true);
    expect(geometry.angularSeparationRad).toBeCloseTo(0, 12);
    expect(geometry.nodeVector.x).toBeCloseTo(1, 12);
    expect(geometry.nodeVector.z).toBeCloseTo(0, 12);
    expect(geometry.nodePhaseLabel).toBe('Nodes aligned with the Sun');
  });

  it('moves the node away from the Sun with the phase angle', () => {
    const geometry = eclipseGeometry(45 * DEG);
    expect(geometry.nodeAligned).toBe(false);
    expect(geometry.angularSeparationRad / DEG).toBeGreaterThan(3);
    expect(geometry.angularSeparationRad / DEG).toBeLessThan(4);
    expect(nodeSeparationFromSyzygy(45 * DEG).separationDeg).toBeCloseTo(45, 6);
    expect(nodeSeparationFromSyzygy((180 - 20) * DEG).separationDeg).toBeCloseTo(20, 6);
    expect(nodeSeparationFromSyzygy(-30 * DEG).separationDeg).toBeCloseTo(30, 6);
  });

  it('rejects invalid inputs', () => {
    expect(() => eclipseGeometry(Number.NaN)).toThrow(RangeError);
    expect(() => eclipseGeometry(0, 45)).toThrow(RangeError);
    expect(() => solarEclipseAt(0, MOON_ORBIT_INCLINATION_DEG, -1)).toThrow(RangeError);
  });
});

describe('solar eclipses', () => {
  it('produces a total eclipse when the nodes are aligned and the Moon is near perigee', () => {
    const eclipse = solarEclipseAt(0, MOON_ORBIT_INCLINATION_DEG, 360_000);
    expect(eclipse.kind).toBe('total');
    expect(eclipse.coverageFraction).toBe(1);
  });

  it('produces an annular eclipse when the Moon is near apogee', () => {
    const eclipse = solarEclipseAt(0, MOON_ORBIT_INCLINATION_DEG, 405_000);
    expect(eclipse.kind).toBe('annular');
    expect(eclipse.coverageFraction).toBeLessThan(1);
    expect(eclipse.coverageFraction).toBeGreaterThan(0.85);
  });

  it('creates a shallow partial eclipse after a minor node offset', () => {
    const eclipse = solarEclipseAt(3 * DEG, MOON_ORBIT_INCLINATION_DEG, 384_400);
    expect(eclipse.kind).toBe('partial');
    expect(eclipse.coverageFraction).toBeGreaterThan(0);
    expect(eclipse.coverageFraction).toBeLessThan(1);
  });

  it('misses the Sun entirely when the nodes are far from the Sun line', () => {
    const eclipse = solarEclipseAt(45 * DEG);
    expect(eclipse.kind).toBe('none');
    expect(eclipse.coverageFraction).toBe(0);
  });

  it('treats the eclipse season as symmetric around the node', () => {
    expect(isEclipseSeason(0)).toBe(true);
    expect(isEclipseSeason(9 * DEG)).toBe(true);
    expect(isEclipseSeason(-9 * DEG)).toBe(true);
    expect(isEclipseSeason(11 * DEG)).toBe(false);
    expect(isEclipseSeason(11 * DEG, true)).toBe(true);
    expect(LUNAR_ECLIPSE_NODE_HALF_WIDTH_DEG).toBeGreaterThan(10);
  });
});

describe('lunar eclipses', () => {
  it('produces a total lunar eclipse at an aligned full moon', () => {
    const eclipse = lunarEclipseAt(0);
    expect(eclipse.kind).toBe('total');
    expect(eclipse.umbraCoverageFraction).toBe(1);
  });

  it('produces a partial lunar eclipse for a small node offset', () => {
    // Total umbra coverage ends around 4.6° here; 5° gives a partial eclipse.
    const eclipse = lunarEclipseAt(5 * DEG);
    expect(eclipse.kind).toBe('partial');
    expect(eclipse.umbraCoverageFraction).toBeGreaterThan(0);
    expect(eclipse.umbraCoverageFraction).toBeLessThan(1);
  });

  it('misses the umbra when the nodes are far from the Sun line', () => {
    const eclipse = lunarEclipseAt(45 * DEG);
    expect(eclipse.kind).toBe('none');
    expect(eclipse.umbraCoverageFraction).toBe(0);
  });
});

describe('circular overlap area', () => {
  it('equals the smaller circle when one disc is fully inside the other', () => {
    expect(overlapArea(2, 1, 0.5)).toBeCloseTo(Math.PI, 12);
    expect(overlapArea(1, 2, 0.5)).toBeCloseTo(Math.PI, 12);
  });

  it('is zero for separated circles and symmetric when equal', () => {
    expect(overlapArea(2, 1, 3)).toBe(0);
    const lens = overlapArea(1, 1, 1);
    const expected = 2 * Math.acos(0.5) - 0.5 * Math.sqrt(3);
    expect(lens).toBeCloseTo(expected, 12);
  });
});
