import { AU_KM, type CelestialBody } from '../data/bodies';
import { EARTH_YEAR_DAYS } from './motion';

export interface Fact {
  label: string;
  value: string;
}

function compactNumber(value: number, maximumFractionDigits: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits,
  }).format(value);
}

function fixedNumber(value: number, digits: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function formatDistance(body: CelestialBody): Fact | null {
  if (!body.distance) return null;

  if (body.distance.reference === 'earth') {
    return {
      label: 'Distance from Earth',
      value: `${compactNumber(body.distance.km, 0)} km`,
    };
  }

  const km = body.distance.km;
  const au = km / AU_KM;
  const auText = au.toFixed(au >= 10 ? 1 : 2);
  const kmText =
    km >= 1_000_000_000
      ? `${fixedNumber(km / 1_000_000_000, 2)} billion km`
      : `${fixedNumber(km / 1_000_000, 1)} million km`;

  return {
    label: 'Distance from Sun',
    value: `${kmText} (${auText} AU)`,
  };
}

function formatOrbitalPeriod(body: CelestialBody): Fact | null {
  if (body.orbitalPeriodDays === null) return null;
  const days = body.orbitalPeriodDays;
  const dayText = compactNumber(days, 2);
  if (days >= 365) {
    const years = days / EARTH_YEAR_DAYS;
    const roundedYears = Number(years.toFixed(2));
    const unit = roundedYears === 1 ? 'year' : 'years';
    return {
      label: 'Orbital period',
      value: `${dayText} days (${years.toFixed(2)} ${unit})`,
    };
  }
  return { label: 'Orbital period', value: `${dayText} days` };
}

function formatRotation(body: CelestialBody): Fact | null {
  if (body.rotationPeriodHours === null) return null;
  const retrograde = body.rotationPeriodHours < 0;
  const hours = Math.abs(body.rotationPeriodHours);
  let value: string;
  if (hours >= 72) {
    value = `${(hours / 24).toFixed(1)} days`;
  } else {
    value = `${hours.toFixed(1)} hours`;
  }
  if (retrograde) value += ', retrograde';
  return { label: 'Rotation period', value };
}

function formatTilt(body: CelestialBody): Fact | null {
  if (body.axialTiltDeg === null) return null;
  const decimals = Math.abs(body.axialTiltDeg) < 1 ? 2 : 1;
  return {
    label: 'Axial tilt',
    value: `${body.axialTiltDeg.toFixed(decimals)}°`,
  };
}

/** Build the short fact list displayed in the body information card. */
export function getFacts(body: CelestialBody): Fact[] {
  const candidates: Array<Fact | null> = [
    {
      label: 'Diameter',
      value: `${compactNumber(body.diameterKm, 0)} km`,
    },
    formatDistance(body),
    formatOrbitalPeriod(body),
    formatRotation(body),
    formatTilt(body),
  ];
  return candidates.filter((fact): fact is Fact => fact !== null);
}
