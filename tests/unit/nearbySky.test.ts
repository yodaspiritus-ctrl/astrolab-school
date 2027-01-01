import { describe, expect, it } from 'vitest';
import { CONSTELLATIONS, NEARBY_STARS } from '../../src/data/nearbySky';
import {
  NEARBY_SKY_RADIUS_MAX,
  NEARBY_SKY_RADIUS_MIN,
  buildNearbySkyLayout,
  equatorialDirection,
  nearbySkyRadius,
} from '../../src/domain/nearbySky';
import en from '../../src/i18n/locales/en.json';
import es from '../../src/i18n/locales/es.json';
import ru from '../../src/i18n/locales/ru.json';
import tr from '../../src/i18n/locales/tr.json';

describe('nearby star catalog', () => {
  it('has unique star ids and plausible catalog values', () => {
    const ids = NEARBY_STARS.map((star) => star.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const star of NEARBY_STARS) {
      expect(star.raHours).toBeGreaterThanOrEqual(0);
      expect(star.raHours).toBeLessThan(24);
      expect(star.decDeg).toBeGreaterThanOrEqual(-90);
      expect(star.decDeg).toBeLessThanOrEqual(90);
      expect(star.distanceLy).toBeGreaterThan(0);
      expect(star.magnitude).toBeGreaterThan(-2);
      expect(star.magnitude).toBeLessThan(4);
      expect(star.proper.trim().length).toBeGreaterThan(0);
    }
  });

  it('keeps a complete, connected figure for each constellation', () => {
    const byId = new Map(NEARBY_STARS.map((star) => [star.id, star]));
    const ids = CONSTELLATIONS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const constellation of CONSTELLATIONS) {
      expect(constellation.stars.length).toBeGreaterThanOrEqual(4);
      expect(new Set(constellation.stars).size).toBe(constellation.stars.length);
      const members = new Set(constellation.stars);
      for (const starId of members) expect(byId.has(starId)).toBe(true);
      for (const [fromId, toId] of constellation.edges) {
        expect(members.has(fromId)).toBe(true);
        expect(members.has(toId)).toBe(true);
        expect(fromId).not.toBe(toId);
      }
      // Every member must touch at least one edge, otherwise it is a stray dot.
      const touched = new Set(constellation.edges.flat());
      for (const starId of members) expect(touched.has(starId)).toBe(true);
    }
  });

  it('has the classic Big Dipper, Cassiopeia W, and Orion hourglass figures', () => {
    const figure = (id: string) => CONSTELLATIONS.find((item) => item.id === id);
    expect(figure('ur-major')?.stars).toHaveLength(7);
    expect(figure('ur-major')?.edges).toHaveLength(7);
    expect(figure('ur-major')?.edges).toContainEqual(['megrez', 'alioth']);
    expect(figure('ur-major')?.edges).toContainEqual(['phecda', 'merak']);
    expect(figure('cassiopeia')?.stars).toHaveLength(5);
    expect(figure('cassiopeia')?.edges).toHaveLength(4);
    expect(figure('orion')?.stars).toHaveLength(7);
    expect(figure('orion')?.edges).toHaveLength(8);
    expect(figure('orion')?.edges).toContainEqual(['betelgeuse', 'alnitak']);
    expect(figure('orion')?.edges).toContainEqual(['mintaka', 'rigel']);
  });

  it('has localized names in all four interface languages', () => {
    const dictionaries: Record<string, string>[] = [
      en as Record<string, string>,
      es as Record<string, string>,
      ru as Record<string, string>,
      tr as Record<string, string>,
    ];
    for (const constellation of CONSTELLATIONS) {
      const key = `constellation.${constellation.id}`;
      for (const dictionary of dictionaries) {
        expect(dictionary[key]?.trim().length ?? 0).toBeGreaterThan(0);
      }
    }
  });
});

describe('nearby sky coordinates', () => {
  it('converts right ascension and declination into unit directions', () => {
    const vernal = equatorialDirection({ raHours: 0, decDeg: 0 });
    expect(vernal.x).toBeCloseTo(1, 10);
    expect(vernal.y).toBeCloseTo(0, 10);
    expect(vernal.z).toBeCloseTo(0, 10);

    const sixHours = equatorialDirection({ raHours: 6, decDeg: 0 });
    expect(sixHours.x).toBeCloseTo(0, 10);
    expect(sixHours.z).toBeCloseTo(1, 10);

    const northPole = equatorialDirection({ raHours: 12.3, decDeg: 90 });
    expect(northPole.y).toBeCloseTo(1, 10);
    expect(Math.hypot(northPole.x, northPole.y, northPole.z)).toBeCloseTo(1, 10);

    for (const star of NEARBY_STARS) {
      const direction = equatorialDirection(star);
      expect(Math.hypot(direction.x, direction.y, direction.z)).toBeCloseTo(1, 10);
    }
  });

  it('compresses light-years monotonically onto the nearby shell', () => {
    expect(nearbySkyRadius(0)).toBe(NEARBY_SKY_RADIUS_MIN);
    expect(nearbySkyRadius(4.2)).toBeCloseTo(NEARBY_SKY_RADIUS_MIN, 6);
    expect(nearbySkyRadius(10)).toBeGreaterThan(nearbySkyRadius(4.2));
    expect(nearbySkyRadius(80)).toBeLessThan(nearbySkyRadius(1000));
    expect(nearbySkyRadius(2000)).toBeCloseTo(NEARBY_SKY_RADIUS_MAX, 6);
    expect(nearbySkyRadius(50_000)).toBe(NEARBY_SKY_RADIUS_MAX);
    for (const star of NEARBY_STARS) {
      const radius = nearbySkyRadius(star.distanceLy);
      expect(radius).toBeGreaterThan(NEARBY_SKY_RADIUS_MIN);
      expect(radius).toBeLessThanOrEqual(NEARBY_SKY_RADIUS_MAX);
    }
  });

  it('builds a complete layout with real member directions and depth', () => {
    const layout = buildNearbySkyLayout();
    expect(layout.starById.size).toBe(NEARBY_STARS.length);
    expect(layout.constellations).toHaveLength(CONSTELLATIONS.length);

    for (const star of NEARBY_STARS) {
      const entry = layout.starById.get(star.id);
      expect(entry).toBeDefined();
      if (!entry) continue;
      const distance = Math.hypot(entry.position.x, entry.position.y, entry.position.z);
      expect(distance).toBeCloseTo(nearbySkyRadius(star.distanceLy), 8);
      const direction = equatorialDirection(star);
      expect(entry.position.x / distance).toBeCloseTo(direction.x, 10);
      expect(entry.position.y / distance).toBeCloseTo(direction.y, 10);
      expect(entry.position.z / distance).toBeCloseTo(direction.z, 10);
    }

    for (const constellation of layout.constellations) {
      const expected = CONSTELLATIONS.find(
        (item) => item.id === constellation.constellation.id,
      );
      expect(constellation.members).toHaveLength(expected?.stars.length ?? -1);
      expect(constellation.edges).toHaveLength(expected?.edges.length ?? -1);
      const average = constellation.members.reduce(
        (sum, member) => ({
          x: sum.x + member.position.x / constellation.members.length,
          y: sum.y + member.position.y / constellation.members.length,
          z: sum.z + member.position.z / constellation.members.length,
        }),
        { x: 0, y: 0, z: 0 },
      );
      expect(constellation.centroid.x).toBeCloseTo(average.x, 8);
      expect(constellation.centroid.y).toBeCloseTo(average.y, 8);
      expect(constellation.centroid.z).toBeCloseTo(average.z, 8);
    }
  });

  it('keeps the Big Dipper bowl on the west side of its handle in equatorial space', () => {
    const layout = buildNearbySkyLayout();
    const entry = (id: string) => {
      const star = layout.starById.get(id);
      if (!star) throw new Error(`Missing ${id}`);
      return star;
    };
    const megrez = entry('megrez').position;
    const alkaid = entry('alkaid').position;
    const dubhe = entry('dubhe').position;
    const phecda = entry('phecda').position;
    // The handle runs from Megrez near the bowl out to Alkaid; the bowl's
    // upper rim (Dubhe) sits higher in declination than its lower rim (Phecda).
    expect(alkaid.x).toBeLessThan(megrez.x);
    expect(dubhe.y).toBeGreaterThan(phecda.y);
  });
});
