import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../src/domain/random';
import {
  METEOR_SETTINGS,
  STAR_LAYERS,
  generateStarLayer,
  nextMeteorDelay,
} from '../../src/domain/starfield';

describe('shared deterministic PRNG', () => {
  it('produces a repeatable sequence for a fixed seed', () => {
    const first = Array.from({ length: 8 }, mulberry32(2026));
    const second = Array.from({ length: 8 }, mulberry32(2026));
    expect(first).toEqual(second);
    expect(first).not.toEqual(Array.from({ length: 8 }, mulberry32(2027)));
  });

  it('stays inside the unit interval', () => {
    const random = mulberry32(42);
    for (let index = 0; index < 1000; index += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('procedural star field layers', () => {
  it('combines far dust, a galactic band with soft glows, and brighter nearby stars', () => {
    const ids = STAR_LAYERS.map((layer) => layer.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([
      'far-dust',
      'galactic-band',
      'band-glow',
      'mid-stars',
      'bright-stars',
    ]);
    expect(STAR_LAYERS.filter((layer) => layer.band)).toHaveLength(2);
    expect(STAR_LAYERS.filter((layer) => layer.soft)).toHaveLength(1);
    expect(STAR_LAYERS.reduce((total, layer) => total + layer.count, 0)).toBeGreaterThan(
      10_000,
    );
    const bright = STAR_LAYERS.find((layer) => layer.id === 'bright-stars');
    const dust = STAR_LAYERS.find((layer) => layer.id === 'far-dust');
    expect(bright?.sizeMax ?? 0).toBeGreaterThan((dust?.sizeMax ?? 0) * 3);
    expect(bright?.brightnessMin ?? 0).toBeGreaterThan(dust?.brightnessMax ?? 1);
  });

  it('generates deterministic star data with varied sizes, colours, and twinkle', () => {
    const layer = STAR_LAYERS.find((item) => item.id === 'mid-stars');
    if (!layer) throw new Error('mid-stars layer is missing');
    const first = generateStarLayer(layer);
    const second = generateStarLayer(layer);
    expect(first.positions).toEqual(second.positions);
    expect(first.colors).toEqual(second.colors);
    expect(first.sizes).toEqual(second.sizes);
    expect(first.twinkle).toEqual(second.twinkle);
    expect(first.positions).toHaveLength(layer.count * 3);
    expect(first.colors).toHaveLength(layer.count * 3);
    expect(first.sizes).toHaveLength(layer.count);
    expect(first.twinkle).toHaveLength(layer.count * 3);
    expect(first.profile).toHaveLength(layer.count);

    for (let index = 0; index < layer.count; index += 1) {
      const x = first.positions[index * 3] ?? 0;
      const y = first.positions[index * 3 + 1] ?? 0;
      const z = first.positions[index * 3 + 2] ?? 0;
      const radius = Math.hypot(x, y, z);
      expect(radius).toBeGreaterThanOrEqual(layer.radiusMin - 0.001);
      expect(radius).toBeLessThanOrEqual(layer.radiusMax + 0.001);
      expect(first.sizes[index]).toBeGreaterThan(0);
      expect(first.profile[index]).toBe(0);
      expect(first.twinkle[index * 3 + 2]).toBeGreaterThanOrEqual(0);
      expect(first.twinkle[index * 3 + 2]).toBeLessThanOrEqual(layer.twinkleAmplitude);
    }

    const sizes = Array.from(first.sizes);
    const colors = Array.from(first.colors);
    expect(new Set(sizes.map((value) => value.toFixed(2))).size).toBeGreaterThan(20);
    expect(new Set(colors.map((value) => value.toFixed(2))).size).toBeGreaterThan(40);
    const twinkling = Array.from(first.twinkle).filter(
      (_, index) => index % 3 === 2 && (_ ?? 0) > 0,
    );
    expect(twinkling.length).toBeGreaterThan(layer.count * 0.2);
    expect(twinkling.length).toBeLessThan(layer.count * 0.5);
  });

  it('keeps soft glow patches coreless inside the galactic band', () => {
    const layer = STAR_LAYERS.find((item) => item.id === 'band-glow');
    if (!layer) throw new Error('band-glow layer is missing');
    const data = generateStarLayer(layer);
    expect(data.profile.every((value) => value === 1)).toBe(true);
    expect(Math.min(...data.sizes)).toBeGreaterThan(4);
    expect(Math.max(...data.colors)).toBeLessThanOrEqual(layer.brightnessMax);
    for (let index = 0; index < layer.count; index += 1) {
      const x = data.positions[index * 3] ?? 0;
      const y = data.positions[index * 3 + 1] ?? 0;
      const z = data.positions[index * 3 + 2] ?? 0;
      const radius = Math.hypot(x, y, z);
      expect(Math.abs(y / radius)).toBeLessThan(0.26);
    }
  });
});

describe('distant meteor schedule', () => {
  it('keeps streaks rare, brief, and faint', () => {
    expect(METEOR_SETTINGS.intervalMin).toBeGreaterThanOrEqual(6);
    expect(METEOR_SETTINGS.lifetimeMax).toBeLessThanOrEqual(2);
    expect(METEOR_SETTINGS.opacityMax).toBeLessThanOrEqual(0.35);
    expect(METEOR_SETTINGS.maxActive).toBeLessThanOrEqual(2);
    expect(METEOR_SETTINGS.tailFractionMax).toBeLessThan(1);

    const random = mulberry32(123);
    for (let index = 0; index < 50; index += 1) {
      const initial = nextMeteorDelay(random, true);
      expect(initial).toBeGreaterThanOrEqual(METEOR_SETTINGS.initialDelayMin);
      expect(initial).toBeLessThanOrEqual(METEOR_SETTINGS.initialDelayMax);
      const regular = nextMeteorDelay(random);
      expect(regular).toBeGreaterThanOrEqual(METEOR_SETTINGS.intervalMin);
      expect(regular).toBeLessThanOrEqual(METEOR_SETTINGS.intervalMax);
    }
  });
});
