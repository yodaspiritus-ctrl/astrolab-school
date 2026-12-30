import { describe, expect, it } from 'vitest';
import {
  MOON_CYCLE_SECONDS,
  MOON_PHASE_MILESTONES,
  SIDEREAL_MONTH_DAYS,
  SYNODIC_MONTH_DAYS,
  moonPhaseForDay,
  nearestMoonPhaseMilestone,
  normalizeMoonDay,
  phaseAngleForDay,
} from '../../src/domain/moonPhases';

describe('Moon phase model', () => {
  it('uses the mean synodic month for phases and keeps the sidereal month distinct', () => {
    expect(SYNODIC_MONTH_DAYS).toBeCloseTo(29.53, 2);
    expect(SIDEREAL_MONTH_DAYS).toBeCloseTo(27.32, 2);
    expect(SIDEREAL_MONTH_DAYS).toBeLessThan(SYNODIC_MONTH_DAYS);
    expect(MOON_CYCLE_SECONDS).toBe(48);
  });

  it('names the four principal phases with 0 / 50 / 100 / 50 % illumination', () => {
    const newMoon = moonPhaseForDay(0);
    expect(newMoon.phaseName).toBe('New Moon');
    expect(newMoon.illuminationPercent).toBe(0);
    expect(newMoon.illuminationFraction).toBeCloseTo(0, 10);

    const firstQuarter = moonPhaseForDay(SYNODIC_MONTH_DAYS / 4);
    expect(firstQuarter.phaseName).toBe('First Quarter');
    expect(firstQuarter.illuminationPercent).toBe(50);
    expect(firstQuarter.isWaxing).toBe(true);

    const full = moonPhaseForDay(SYNODIC_MONTH_DAYS / 2);
    expect(full.phaseName).toBe('Full Moon');
    expect(full.illuminationPercent).toBe(100);
    expect(full.phaseAngleRad).toBeCloseTo(Math.PI, 10);

    const lastQuarter = moonPhaseForDay((SYNODIC_MONTH_DAYS * 3) / 4);
    expect(lastQuarter.phaseName).toBe('Last Quarter');
    expect(lastQuarter.illuminationPercent).toBe(50);
    expect(lastQuarter.isWaxing).toBe(false);
  });

  it('walks through the eight named phases around the synodic month', () => {
    const names = Array.from({ length: 8 }, (_, index) =>
      moonPhaseForDay((index * SYNODIC_MONTH_DAYS) / 8).phaseName,
    );
    expect(names).toEqual([
      'New Moon',
      'Waxing Crescent',
      'First Quarter',
      'Waxing Gibbous',
      'Full Moon',
      'Waning Gibbous',
      'Last Quarter',
      'Waning Crescent',
    ]);
  });

  it('wraps days and phase angles cleanly', () => {
    expect(normalizeMoonDay(SYNODIC_MONTH_DAYS + 1)).toBeCloseTo(1, 10);
    expect(normalizeMoonDay(-1)).toBeCloseTo(SYNODIC_MONTH_DAYS - 1, 10);
    expect(phaseAngleForDay(SYNODIC_MONTH_DAYS)).toBeCloseTo(0, 12);
    expect(phaseAngleForDay(SYNODIC_MONTH_DAYS + SYNODIC_MONTH_DAYS / 2)).toBeCloseTo(
      Math.PI,
      10,
    );
    expect(() => normalizeMoonDay(Number.NaN)).toThrow(RangeError);
  });

  it('finds the nearest principal phase milestone', () => {
    expect(MOON_PHASE_MILESTONES).toHaveLength(4);
    expect(nearestMoonPhaseMilestone(0.2).id).toBe('new');
    expect(nearestMoonPhaseMilestone(SYNODIC_MONTH_DAYS / 4 + 0.5).id).toBe(
      'first-quarter',
    );
    expect(nearestMoonPhaseMilestone(SYNODIC_MONTH_DAYS / 2).id).toBe('full');
    expect(nearestMoonPhaseMilestone(SYNODIC_MONTH_DAYS - 0.2).id).toBe('new');
  });
});
