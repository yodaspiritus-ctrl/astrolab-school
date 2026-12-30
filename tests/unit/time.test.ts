import { describe, expect, it } from 'vitest';
import {
  MOON_CYCLE_SECONDS,
  SYNODIC_MONTH_DAYS,
} from '../../src/domain/moonPhases';
import { TAU, visualOrbitPeriodSeconds } from '../../src/domain/motion';
import {
  realMeanAnomalyPerSecond,
  realMoonPhaseDaysPerSecond,
  realOrbitAngularSpeed,
  realSpinAngularSpeed,
} from '../../src/domain/time';

describe('real-time pace', () => {
  it('completes one Earth orbit in one real year', () => {
    const speed = realOrbitAngularSpeed(365.25);
    expect(speed).toBeCloseTo(TAU / (365.25 * 86_400), 15);
    expect(speed * 365.25 * 86_400).toBeCloseTo(TAU, 10);
    expect(speed).toBeLessThan(
      TAU / visualOrbitPeriodSeconds(365.25) / 1000,
    );
  });

  it('completes one Earth rotation in one real day', () => {
    const speed = realSpinAngularSpeed(23.9345);
    expect(speed * 23.9345 * 3600).toBeCloseTo(TAU, 10);
    expect(realSpinAngularSpeed(-17.2)).toBeCloseTo(
      realSpinAngularSpeed(17.2),
      15,
    );
    expect(realSpinAngularSpeed(0)).toBe(0);
    expect(() => realSpinAngularSpeed(Number.NaN)).toThrow(RangeError);
  });

  it("matches Kepler's mean motion for the Orbit lab", () => {
    const earthYear = 365.25 * 86_400;
    expect(realMeanAnomalyPerSecond(1)).toBeCloseTo(TAU / earthYear, 15);
    const mercuryPeriodSeconds = Math.pow(0.387, 1.5) * 365.25 * 86_400;
    expect(realMeanAnomalyPerSecond(0.387) * mercuryPeriodSeconds).toBeCloseTo(
      TAU,
      10,
    );
    expect(() => realOrbitAngularSpeed(0)).toThrow(RangeError);
    expect(() => realOrbitAngularSpeed(-4)).toThrow(RangeError);
  });

  it('advances lunar phase by one real day per real day, far slower than the overview', () => {
    const realRate = realMoonPhaseDaysPerSecond();
    expect(realRate).toBeCloseTo(1 / 86_400, 15);
    expect(realRate * SYNODIC_MONTH_DAYS * 86_400).toBeCloseTo(
      SYNODIC_MONTH_DAYS,
      10,
    );
    const simulationRate = SYNODIC_MONTH_DAYS / MOON_CYCLE_SECONDS;
    expect(simulationRate / realRate).toBeGreaterThan(1000);
  });
});
