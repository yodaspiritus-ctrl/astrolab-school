import { describe, expect, it } from 'vitest';
import { DEEP_SKY_OBJECTS, type DeepSkyKind } from '../../src/data/deepSky';
import {
  DEEP_SKY_RADIUS_MAX,
  DEEP_SKY_RADIUS_MIN,
  DEEP_SKY_SIZE_MAX,
  DEEP_SKY_SIZE_MIN,
  buildDeepSkyLayout,
  deepSkyRadius,
  deepSkyVisualSize,
  getDeepSkyObject,
} from '../../src/domain/deepSky';
import { equatorialDirection } from '../../src/domain/nearbySky';
import en from '../../src/i18n/locales/en.json';
import es from '../../src/i18n/locales/es.json';
import ru from '../../src/i18n/locales/ru.json';
import tr from '../../src/i18n/locales/tr.json';

describe('deep-sky catalog', () => {
  it('has nine unique, plausible real objects', () => {
    expect(DEEP_SKY_OBJECTS).toHaveLength(9);
    const ids = DEEP_SKY_OBJECTS.map((object) => object.id);
    expect(new Set(ids).size).toBe(ids.length);
    const catalogs = DEEP_SKY_OBJECTS.map((object) => object.catalog);
    expect(new Set(catalogs).size).toBe(catalogs.length);
    for (const object of DEEP_SKY_OBJECTS) {
      expect(object.raHours).toBeGreaterThanOrEqual(0);
      expect(object.raHours).toBeLessThan(24);
      expect(object.decDeg).toBeGreaterThanOrEqual(-90);
      expect(object.decDeg).toBeLessThanOrEqual(90);
      expect(object.distanceLy).toBeGreaterThan(300);
      expect(object.distanceLy).toBeLessThanOrEqual(10000);
      expect(object.angularSizeArcMin).toBeGreaterThan(0);
      expect(object.seed).toBeGreaterThan(0);
      for (const color of object.colors) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('includes the iconic nebulae and the visible Owl Nebula', () => {
    const kinds = new Map(DEEP_SKY_OBJECTS.map((object) => [object.id, object.kind]));
    expect(kinds.get('m42')).toBe('emission');
    expect(kinds.get('m1')).toBe('remnant');
    expect(kinds.get('m45')).toBe('cluster');
    expect(kinds.get('m57')).toBe('planetary');
    expect(kinds.get('m97')).toBe('planetary');
    expect(DEEP_SKY_OBJECTS.filter((object) => object.kind === 'emission')).toHaveLength(4);
    expect(DEEP_SKY_OBJECTS.filter((object) => object.kind === 'planetary')).toHaveLength(3);
    expect(getDeepSkyObject('m42')?.catalog).toBe('M42');
    expect(getDeepSkyObject('missing')).toBeUndefined();
  });

  it('localizes names, descriptions, highlights, and fact labels in all four languages', () => {
    const dictionaries: Record<string, string>[] = [
      en as Record<string, string>,
      es as Record<string, string>,
      ru as Record<string, string>,
      tr as Record<string, string>,
    ];
    const kinds: DeepSkyKind[] = ['emission', 'planetary', 'remnant', 'cluster'];
    const shared = [
      'deepSky.kicker',
      'deepSky.aria',
      'deepSky.close',
      'deepSky.fact.type',
      'deepSky.fact.distance',
      'deepSky.fact.size',
      'deepSky.fact.catalog',
      'deepSky.lightYears',
      'deepSky.arcMinutes',
      'deepSky.opened',
      'deepSky.closed',
    ];
    for (const dictionary of dictionaries) {
      for (const key of shared) {
        expect(dictionary[key]?.trim().length ?? 0).toBeGreaterThan(0);
      }
      for (const kind of kinds) {
        expect(dictionary[`deepSky.kind.${kind}`]?.trim().length ?? 0).toBeGreaterThan(0);
      }
      for (const object of DEEP_SKY_OBJECTS) {
        for (const suffix of ['', '.description', '.highlight']) {
          const value = dictionary[`deepSky.${object.id}${suffix}`];
          expect(value?.trim().length ?? 0).toBeGreaterThan(0);
        }
      }
    }
    const names = dictionaries.map((dictionary) => dictionary['deepSky.m42']);
    expect(new Set(names).size).toBe(4);
  });
});

describe('deep-sky coordinates and sizes', () => {
  it('compresses distances monotonically onto the outer sky shell', () => {
    expect(deepSkyRadius(0)).toBe(DEEP_SKY_RADIUS_MIN);
    expect(deepSkyRadius(300)).toBeCloseTo(DEEP_SKY_RADIUS_MIN, 8);
    expect(deepSkyRadius(2500)).toBeGreaterThan(deepSkyRadius(300));
    expect(deepSkyRadius(5000)).toBeLessThan(deepSkyRadius(9000));
    expect(deepSkyRadius(10000)).toBeCloseTo(DEEP_SKY_RADIUS_MAX, 8);
    expect(deepSkyRadius(500000)).toBe(DEEP_SKY_RADIUS_MAX);
    for (const object of DEEP_SKY_OBJECTS) {
      const radius = deepSkyRadius(object.distanceLy);
      expect(radius).toBeGreaterThan(DEEP_SKY_RADIUS_MIN);
      expect(radius).toBeLessThanOrEqual(DEEP_SKY_RADIUS_MAX);
    }
  });

  it('exaggerates apparent size but keeps the real ordering', () => {
    expect(deepSkyVisualSize(1)).toBe(DEEP_SKY_SIZE_MIN);
    expect(deepSkyVisualSize(500)).toBe(DEEP_SKY_SIZE_MAX);
    expect(deepSkyVisualSize(65)).toBeGreaterThan(deepSkyVisualSize(35));
    expect(deepSkyVisualSize(65)).toBeCloseTo(9.425, 2);
    for (const object of DEEP_SKY_OBJECTS) {
      const size = deepSkyVisualSize(object.angularSizeArcMin);
      expect(size).toBeGreaterThanOrEqual(DEEP_SKY_SIZE_MIN);
      expect(size).toBeLessThanOrEqual(DEEP_SKY_SIZE_MAX);
    }
  });

  it('places every object at its real direction and a derived radius', () => {
    const layout = buildDeepSkyLayout();
    expect(layout).toHaveLength(DEEP_SKY_OBJECTS.length);
    for (const item of layout) {
      const direction = equatorialDirection(item.object);
      const distance = Math.hypot(
        item.position.x,
        item.position.y,
        item.position.z,
      );
      expect(distance).toBeCloseTo(deepSkyRadius(item.object.distanceLy), 8);
      expect(item.position.x / distance).toBeCloseTo(direction.x, 10);
      expect(item.position.y / distance).toBeCloseTo(direction.y, 10);
      expect(item.position.z / distance).toBeCloseTo(direction.z, 10);
      expect(distance).toBeGreaterThan(156);
    }
  });
});
