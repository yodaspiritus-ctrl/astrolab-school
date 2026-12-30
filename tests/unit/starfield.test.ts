import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../src/domain/random';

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
