import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BODY_BY_ID,
  bodies,
  getBody,
  isBodyId,
  planetIds,
} from '../../src/data/bodies';

describe('Solar System dataset', () => {
  it('contains the Sun, Moon, and exactly eight planets', () => {
    expect(bodies).toHaveLength(10);
    expect(new Set(bodies.map((body) => body.id)).size).toBe(10);
    expect(planetIds).toHaveLength(8);
    expect(bodies.filter((body) => body.kind === 'star')).toHaveLength(1);
    expect(bodies.filter((body) => body.kind === 'moon')).toHaveLength(1);
    expect(BODY_BY_ID.earth).toBe(getBody('earth'));
    expect(isBodyId('saturn')).toBe(true);
    expect(isBodyId('pluto')).toBe(false);
  });

  it('has a texture file for every body and for the Saturn rings', () => {
    const texturesDirectory = resolve(process.cwd(), 'assets/textures');
    for (const body of bodies) {
      expect(existsSync(resolve(texturesDirectory, body.texture)), body.texture).toBe(true);
    }
    expect(existsSync(resolve(texturesDirectory, 'saturn-ring.png'))).toBe(true);
  });

  it('orders planets by real distance and by scene orbit radius', () => {
    const planets = bodies.filter((body) => body.kind === 'planet');
    for (let index = 1; index < planets.length; index += 1) {
      const previous = planets[index - 1]!;
      const current = planets[index]!;
      expect(current.distance!.km).toBeGreaterThan(previous.distance!.km);
      expect(current.visual.orbitRadius!).toBeGreaterThan(previous.visual.orbitRadius!);
      expect(current.orbitalPeriodDays!).toBeGreaterThan(previous.orbitalPeriodDays!);
    }
    const neptune = BODY_BY_ID.neptune;
    expect(neptune.visual.orbitRadius).toBeGreaterThan(24);
    expect(neptune.visual.orbitRadius).toBeLessThan(30);
    expect(BODY_BY_ID.mercury.visual.orbitRadius).toBeGreaterThan(6);
    expect(BODY_BY_ID.earth.visual.orbitRadius! - BODY_BY_ID.venus.visual.orbitRadius!).toBeGreaterThan(
      0.8,
    );
  });

  it('places the Moon in orbit around Earth', () => {
    const moon = BODY_BY_ID.moon;
    expect(moon.parentId).toBe('earth');
    expect(moon.distance).toEqual({ reference: 'earth', km: 384_400 });
    expect(BODY_BY_ID.earth.parentId).toBe('sun');
  });

  it('keeps the largest visual bodies recognisable by relative size', () => {
    expect(BODY_BY_ID.jupiter.visual.radius).toBeGreaterThan(BODY_BY_ID.earth.visual.radius);
    expect(BODY_BY_ID.earth.visual.radius).toBeGreaterThan(BODY_BY_ID.mercury.visual.radius);
    expect(BODY_BY_ID.jupiter.visual.radius).toBeLessThan(BODY_BY_ID.sun.visual.radius);
    expect(BODY_BY_ID.moon.visual.radius).toBeLessThan(BODY_BY_ID.earth.visual.radius);
  });
});
