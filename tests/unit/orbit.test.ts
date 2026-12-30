import { describe, expect, it } from 'vitest';
import {
  MAX_ECCENTRICITY,
  ORBIT_LAB_SECONDS_PER_EARTH_YEAR,
  equalAreaSectorPoints,
  meanAnomalyPerSecond,
  normalizeMeanAnomaly,
  orbitPeriodYears,
  orbitStateFromMeanAnomaly,
  solveEccentricAnomaly,
} from '../../src/domain/orbit';
import { ORBIT_PRESETS, getOrbitPreset } from '../../src/data/orbitPresets';

describe("Kepler's third law and orbital elements", () => {
  it('gives T = 1 year for Earth and a^1.5 for other semi-major axes', () => {
    expect(orbitPeriodYears(1)).toBe(1);
    expect(orbitPeriodYears(0.387)).toBeCloseTo(0.2407, 3);
    expect(orbitPeriodYears(1.524)).toBeCloseTo(1.881, 3);
    expect(orbitPeriodYears(2.5)).toBeCloseTo(3.9528, 3);
    expect(() => orbitPeriodYears(0)).toThrow(RangeError);
  });

  it('presets are inside the lab range and include Mercury–Mars real values', () => {
    expect(ORBIT_PRESETS.map((preset) => preset.id)).toEqual([
      'mercury',
      'venus',
      'earth',
      'mars',
      'comet',
    ]);
    for (const preset of ORBIT_PRESETS) {
      expect(preset.aAu).toBeGreaterThanOrEqual(0.3);
      expect(preset.aAu).toBeLessThanOrEqual(3);
      expect(preset.eccentricity).toBeGreaterThanOrEqual(0);
      expect(preset.eccentricity).toBeLessThanOrEqual(MAX_ECCENTRICITY);
    }
    expect(getOrbitPreset('earth')).toMatchObject({ aAu: 1, eccentricity: 0.017 });
  });
});

describe("Kepler's equation and motion", () => {
  it('solves Kepler\'s equation to high precision across the lab range', () => {
    for (const eccentricity of [0, 0.017, 0.206, 0.5, 0.8, 0.85]) {
      for (let index = 0; index < 72; index += 1) {
        const M = (index / 72) * 2 * Math.PI;
        const E = solveEccentricAnomaly(M, eccentricity);
        // The solver reduces M to [-π, π], where E is unique.
        const reduced = ((((M + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const residual = E - eccentricity * Math.sin(E) - reduced;
        expect(Math.abs(residual)).toBeLessThan(1e-11);
      }
    }
    expect(() => solveEccentricAnomaly(0, 1)).toThrow(RangeError);
  });

  it('reproduces Earth\'s mean orbital speed and the vis-viva law', () => {
    const earth = orbitStateFromMeanAnomaly(1, 0.017, 0);
    expect(earth.speedKmS).toBeCloseTo(30.29, 1);
    expect(earth.speedKmS).toBeGreaterThan(29.3);
    expect(earth.speedKmS).toBeLessThan(30.4);
    const circular = orbitStateFromMeanAnomaly(1, 0, 1.2);
    expect(circular.speedKmS).toBeCloseTo(29.785, 2);
    expect(circular.distanceAu).toBeCloseTo(1, 12);
  });

  it('moves faster at perihelion than at aphelion', () => {
    const highE = 0.8;
    const perihelion = orbitStateFromMeanAnomaly(2.5, highE, 0);
    const aphelion = orbitStateFromMeanAnomaly(2.5, highE, Math.PI);
    expect(perihelion.distanceAu).toBeCloseTo(2.5 * (1 - highE), 9);
    expect(aphelion.distanceAu).toBeCloseTo(2.5 * (1 + highE), 9);
    expect(perihelion.speedKmS).toBeGreaterThan(aphelion.speedKmS * 4);
    expect(perihelion.xAu).toBeGreaterThan(0);
    expect(aphelion.xAu).toBeLessThan(0);
  });

  it('normalizes mean anomaly and rejects invalid elements', () => {
    expect(normalizeMeanAnomaly(-Math.PI / 2)).toBeCloseTo(1.5 * Math.PI, 12);
    expect(normalizeMeanAnomaly(3 * Math.PI)).toBeCloseTo(Math.PI, 12);
    expect(() => orbitStateFromMeanAnomaly(0, 0.1, 0)).toThrow(RangeError);
    expect(() => orbitStateFromMeanAnomaly(1, -0.1, 0)).toThrow(RangeError);
    expect(() => orbitStateFromMeanAnomaly(1, 1, 0)).toThrow(RangeError);
  });

  it('keeps one Earth year at 36 seconds and scales periods by a^1.5', () => {
    expect(ORBIT_LAB_SECONDS_PER_EARTH_YEAR).toBe(36);
    expect(meanAnomalyPerSecond(1) * 36).toBeCloseTo(2 * Math.PI, 12);
    const mercury = meanAnomalyPerSecond(0.387);
    expect((2 * Math.PI) / mercury).toBeCloseTo(0.2407 * 36, 2);
  });
});

function polygonArea(points: Array<{ xAu: number; yAu: number }>): number {
  let twiceArea = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!;
    const next = points[(index + 1) % points.length]!;
    twiceArea += current.xAu * next.yAu - next.xAu * current.yAu;
  }
  return Math.abs(twiceArea) / 2;
}

describe("Kepler's second law: equal areas in equal times", () => {
  it('sweeps equal areas near perihelion and aphelion for equal time spans', () => {
    for (const eccentricity of [0.017, 0.5, 0.8]) {
      const aAu = 1.5;
      const perihelionSweep = equalAreaSectorPoints(aAu, eccentricity, 0, 0.1, 512);
      const aphelionSweep = equalAreaSectorPoints(
        aAu,
        eccentricity,
        Math.PI,
        0.1,
        512,
      );
      const perihelionArea = polygonArea(perihelionSweep);
      const aphelionArea = polygonArea(aphelionSweep);
      expect(perihelionArea).toBeGreaterThan(0);
      expect(aphelionArea / perihelionArea).toBeCloseTo(1, 4);
    }
  });

  it('rejects invalid sector parameters', () => {
    expect(() => equalAreaSectorPoints(1, 0.1, 0, 0)).toThrow(RangeError);
    expect(() => equalAreaSectorPoints(1, 0.1, 0, 0.1, 1)).toThrow(RangeError);
  });
});
