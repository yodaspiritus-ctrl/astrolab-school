import { AU_KM, type CelestialBody } from '../data/bodies';
import { getLocale, type Locale } from '../i18n/locale';
import { formatCompact, formatFixed, translate } from '../i18n/translate';
import { EARTH_YEAR_DAYS } from './motion';

export interface Fact {
  label: string;
  value: string;
}

function formatDistance(body: CelestialBody, locale: Locale): Fact | null {
  if (!body.distance) return null;

  if (body.distance.reference === 'earth') {
    return {
      label: translate(locale, 'fact.distanceEarth'),
      value: `${formatCompact(body.distance.km, 0, locale)} ${translate(locale, 'unit.km')}`,
    };
  }

  const km = body.distance.km;
  const au = km / AU_KM;
  const auText = formatFixed(au, au >= 10 ? 1 : 2, locale);
  const kmText =
    km >= 1_000_000_000
      ? `${formatFixed(km / 1_000_000_000, 2, locale)} ${translate(locale, 'unit.billionKm')}`
      : `${formatFixed(km / 1_000_000, 1, locale)} ${translate(locale, 'unit.millionKm')}`;

  return {
    label: translate(locale, 'fact.distanceSun'),
    value: `${kmText} (${auText} ${translate(locale, 'unit.au')})`,
  };
}

function formatOrbitalPeriod(body: CelestialBody, locale: Locale): Fact | null {
  if (body.orbitalPeriodDays === null) return null;
  const days = body.orbitalPeriodDays;
  const dayText = formatCompact(days, 2, locale);
  const daysUnit = translate(locale, 'unit.days');
  if (days >= 365) {
    const years = days / EARTH_YEAR_DAYS;
    const roundedYears = Number(years.toFixed(2));
    const unit = translate(locale, roundedYears === 1 ? 'unit.year' : 'unit.years');
    return {
      label: translate(locale, 'fact.orbitalPeriod'),
      value: `${dayText} ${daysUnit} (${formatFixed(years, 2, locale)} ${unit})`,
    };
  }
  return { label: translate(locale, 'fact.orbitalPeriod'), value: `${dayText} ${daysUnit}` };
}

function formatRotation(body: CelestialBody, locale: Locale): Fact | null {
  if (body.rotationPeriodHours === null) return null;
  const retrograde = body.rotationPeriodHours < 0;
  const hours = Math.abs(body.rotationPeriodHours);
  let value: string;
  if (hours >= 72) {
    value = `${formatFixed(hours / 24, 1, locale)} ${translate(locale, 'unit.days')}`;
  } else {
    value = `${formatFixed(hours, 1, locale)} ${translate(locale, 'unit.hours')}`;
  }
  if (retrograde) value += `, ${translate(locale, 'unit.retrograde')}`;
  return { label: translate(locale, 'fact.rotationPeriod'), value };
}

function formatTilt(body: CelestialBody, locale: Locale): Fact | null {
  if (body.axialTiltDeg === null) return null;
  const decimals = Math.abs(body.axialTiltDeg) < 1 ? 2 : 1;
  return {
    label: translate(locale, 'fact.axialTilt'),
    value: `${formatFixed(body.axialTiltDeg, decimals, locale)}°`,
  };
}

/** Build the short fact list displayed in the body information card. */
export function getFacts(body: CelestialBody, locale: Locale = getLocale()): Fact[] {
  const candidates: Array<Fact | null> = [
    {
      label: translate(locale, 'fact.diameter'),
      value: `${formatCompact(body.diameterKm, 0, locale)} ${translate(locale, 'unit.km')}`,
    },
    formatDistance(body, locale),
    formatOrbitalPeriod(body, locale),
    formatRotation(body, locale),
    formatTilt(body, locale),
  ];
  return candidates.filter((fact): fact is Fact => fact !== null);
}
