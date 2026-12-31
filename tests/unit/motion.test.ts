import { describe, expect, it } from 'vitest';
import {
  TAU,
  VISUAL_ORBIT_BASE_SECONDS,
  VISUAL_SPIN_BASE_SECONDS,
  compressOrbitRadius,
  degToRad,
  visualOrbitPeriodSeconds,
  visualSpinRadiansPerSecond,
} from '../../src/domain/motion';

describe('illustrative motion helpers', () => {
  it('turns degrees into radians', () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI);
    expect(degToRad(360)).toBeCloseTo(TAU);
  });

  it('keeps planetary orbital periods in the correct order', () => {
    const periods = [88, 224.7, 365.2, 687, 4331, 10747, 30589, 59800].map(
      visualOrbitPeriodSeconds,
    );
    for (let index = 1; index < periods.length; index += 1) {
      expect(periods[index]).toBeGreaterThan(periods[index - 1] ?? 0);
    }
    expect(periods[0]).toBeGreaterThan(4);
  });

  it('compresses periods so outer planets remain visibly animated', () => {
    expect(visualOrbitPeriodSeconds(4331)).toBeLessThan(180);
    expect(visualOrbitPeriodSeconds(59800)).toBeLessThan(360);
    expect(visualOrbitPeriodSeconds(88) / visualOrbitPeriodSeconds(59800)).toBeGreaterThan(
      0.05,
    );
  });

  it('keeps the visual pace unhurried: 36 s per Earth year and 48 s per Earth day', () => {
    expect(visualOrbitPeriodSeconds(365.25)).toBeCloseTo(VISUAL_ORBIT_BASE_SECONDS);
    expect(visualOrbitPeriodSeconds(365.2)).toBeCloseTo(36, 1);
    expect(visualSpinRadiansPerSecond(24)).toBeCloseTo(
      TAU / VISUAL_SPIN_BASE_SECONDS,
      6,
    );
    expect(VISUAL_ORBIT_BASE_SECONDS).toBeGreaterThanOrEqual(36);
    expect(VISUAL_SPIN_BASE_SECONDS).toBeGreaterThanOrEqual(48);
  });

  it('rejects invalid orbital periods', () => {
    expect(() => visualOrbitPeriodSeconds(0)).toThrow(RangeError);
    expect(() => visualOrbitPeriodSeconds(-3)).toThrow(RangeError);
    expect(() => visualOrbitPeriodSeconds(Number.NaN)).toThrow(RangeError);
  });

  it('keeps longer rotation periods slower and ignores retrograde sign here', () => {
    const fast = visualSpinRadiansPerSecond(9.9);
    const earth = visualSpinRadiansPerSecond(23.9);
    const slow = visualSpinRadiansPerSecond(1407.6);
    expect(fast).toBeGreaterThan(earth);
    expect(earth).toBeGreaterThan(slow);
    expect(visualSpinRadiansPerSecond(-17.2)).toBeCloseTo(
      visualSpinRadiansPerSecond(17.2),
    );
    expect(visualSpinRadiansPerSecond(0)).toBe(0);
  });

  it('compresses orbits monotonically so all planets fit one scene', () => {
    const radii = [0.387, 0.723, 1, 1.524, 5.203, 9.537, 19.191, 30.069].map(
      compressOrbitRadius,
    );
    for (let index = 1; index < radii.length; index += 1) {
      expect(radii[index]).toBeGreaterThan(radii[index - 1] ?? 0);
    }
    expect(radii[0]).toBeGreaterThan(6);
    expect(radii[radii.length - 1]).toBeLessThan(30);
    expect(radii[radii.length - 1]).toBeGreaterThan(24);
    // The breathing room between the inner planets' orbits is larger than
    // the old 4× log compression, so labels have more canvas space.
    expect(radii[1]! - radii[0]!).toBeGreaterThan(1);
    expect(() => compressOrbitRadius(0)).toThrow(RangeError);
  });
});
