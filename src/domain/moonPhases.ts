import { getLocale, type Locale } from '../i18n/locale';
import { translate } from '../i18n/translate';

export const TAU = Math.PI * 2;

/** Mean new-moon-to-new-moon period, in days. */
export const SYNODIC_MONTH_DAYS = 29.530588853;
/** Mean sidereal orbital period of the Moon around Earth, in days. */
export const SIDEREAL_MONTH_DAYS = 27.321661;

/** How long one complete phase cycle takes when the lab auto-plays. */
export const MOON_CYCLE_SECONDS = 48;

export const MOON_PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
] as const;

export type MoonPhaseName = (typeof MOON_PHASE_NAMES)[number];

const MOON_PHASE_KEYS = [
  'moon.phase.newMoon',
  'moon.phase.waxingCrescent',
  'moon.phase.firstQuarter',
  'moon.phase.waxingGibbous',
  'moon.phase.fullMoon',
  'moon.phase.waningGibbous',
  'moon.phase.lastQuarter',
  'moon.phase.waningCrescent',
] as const;

export interface MoonPhaseInfo {
  /** Day since new moon, wrapped to [0, synodic month). */
  day: number;
  /** Sun–Earth–Moon elongation from the Sun: 0 new, π full. */
  phaseAngleRad: number;
  /** Fraction of the visible disc that is illuminated, [0, 1]. */
  illuminationFraction: number;
  /** Rounded percentage for display. */
  illuminationPercent: number;
  phaseName: string;
  isWaxing: boolean;
}

export interface MoonPhaseMilestone {
  id: 'new' | 'first-quarter' | 'full' | 'last-quarter';
  name: string;
  day: number;
}

export const MOON_PHASE_MILESTONES: readonly MoonPhaseMilestone[] = [
  { id: 'new', name: 'New', day: 0 },
  { id: 'first-quarter', name: 'First quarter', day: SYNODIC_MONTH_DAYS / 4 },
  { id: 'full', name: 'Full', day: SYNODIC_MONTH_DAYS / 2 },
  { id: 'last-quarter', name: 'Last quarter', day: (SYNODIC_MONTH_DAYS * 3) / 4 },
];

/** Normalize a day count to the current synodic month. */
export function normalizeMoonDay(day: number): number {
  if (!Number.isFinite(day)) {
    throw new RangeError('Moon day must be a finite number of days');
  }
  return ((day % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
}

/** Phase angle for a day since new moon, in [0, 2π). */
export function phaseAngleForDay(day: number): number {
  return (normalizeMoonDay(day) / SYNODIC_MONTH_DAYS) * TAU;
}

/**
 * Describe the Moon's phase for a given day since new moon. The eight named
 * phases occupy 45° bins centred on the exact new, quarter, and full moments.
 */
export function moonPhaseForDay(
  day: number,
  locale: Locale = getLocale(),
): MoonPhaseInfo {
  const normalizedDay = normalizeMoonDay(day);
  const phaseAngleRad = (normalizedDay / SYNODIC_MONTH_DAYS) * TAU;
  const illuminationFraction = (1 - Math.cos(phaseAngleRad)) / 2;
  const bin = Math.round(phaseAngleRad / (Math.PI / 4)) % 8;
  const phaseName = translate(
    locale,
    MOON_PHASE_KEYS[bin] ?? MOON_PHASE_KEYS[0],
  );
  return {
    day: normalizedDay,
    phaseAngleRad,
    illuminationFraction,
    illuminationPercent: Math.round(illuminationFraction * 100),
    phaseName,
    isWaxing: phaseAngleRad > 0 && phaseAngleRad < Math.PI,
  };
}

/** Find the nearest principal phase milestone for a given day. */
export function nearestMoonPhaseMilestone(day: number): MoonPhaseMilestone {
  const normalizedDay = normalizeMoonDay(day);
  let best = MOON_PHASE_MILESTONES[0]!;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const milestone of MOON_PHASE_MILESTONES) {
    const direct = Math.abs(normalizedDay - milestone.day);
    const wrapped = Math.min(direct, SYNODIC_MONTH_DAYS - direct);
    if (wrapped < bestDistance) {
      bestDistance = wrapped;
      best = milestone;
    }
  }
  return best;
}
