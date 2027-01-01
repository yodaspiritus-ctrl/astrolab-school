import { describe, expect, it } from 'vitest';
import { starTwinkle } from '../../src/scene/canvasSupport';

describe('twinkling canvas backdrop', () => {
  it('keeps stars at their base brightness at a zero phase', () => {
    expect(starTwinkle(0, 0, 0.8, 0.3)).toBe(1);
    expect(starTwinkle(7, 0, 0.8, 0)).toBe(1);
  });

  it('oscillates within its amplitude and repeats after one period', () => {
    const phase = 0.7;
    const speed = 0.9;
    const amplitude = 0.3;
    const period = (Math.PI * 2) / speed;
    expect(starTwinkle(period, phase, speed, amplitude)).toBeCloseTo(
      starTwinkle(0, phase, speed, amplitude),
      12,
    );
    const samples = Array.from({ length: 24 }, (_, index) =>
      starTwinkle((index / 24) * period, phase, speed, amplitude),
    );
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(1 - amplitude);
    expect(Math.max(...samples)).toBeLessThanOrEqual(1 + amplitude);
    expect(new Set(samples.map((value) => value.toFixed(3))).size).toBeGreaterThan(10);
  });
});
