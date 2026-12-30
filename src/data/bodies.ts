import { compressOrbitRadius } from '../domain/motion';

export type BodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'moon';

export type ViewId = BodyId | 'overview';

export type BodyKind = 'star' | 'planet' | 'moon';

export interface CelestialBody {
  id: BodyId;
  name: string;
  kind: BodyKind;
  parentId: BodyId | null;
  texture: string;
  /** UI accent and orbit-line color. */
  accent: string;
  eyebrow: string;
  tagline: string;
  description: string;
  highlight: string;
  diameterKm: number;
  distance: {
    reference: 'sun' | 'earth';
    km: number;
  } | null;
  orbitalPeriodDays: number | null;
  /** NASA sign convention: negative values are retrograde. */
  rotationPeriodHours: number | null;
  axialTiltDeg: number | null;
  orbitalInclinationDeg: number;
  visual: {
    radius: number;
    /** Scene units from the Sun, or from the parent for a moon. */
    orbitRadius: number | null;
    orbitStartAngleDeg: number;
    /** Only used to place the Moon label without crowding the Earth label. */
    labelOffsetY?: number;
  };
}

export const AU_KM = 149_597_870.7;

function distanceFromSunAu(km: number): number {
  return km / AU_KM;
}

/**
 * Scientific reference values: NASA NSSDCA Planetary Fact Sheet (metric),
 * updated 13 November 2026; Sun and Moon Fact Sheets by the same source.
 * Scene radii are separate illustrative values and are not physical scales.
 */
export const bodies: readonly CelestialBody[] = [
  {
    id: 'sun',
    name: 'Sun',
    kind: 'star',
    parentId: null,
    texture: 'sun.jpg',
    accent: '#ffb24a',
    eyebrow: 'Star · G-type main sequence',
    tagline: 'The star that anchors the Solar System.',
    description:
      'The Sun is a middle-aged, G-type main-sequence star at the center of the Solar System. Its gravity holds the planets in orbit, and its light and heat drive almost every process we see on Earth.',
    highlight: 'More than 99.8% of the Solar System’s mass is in the Sun.',
    diameterKm: 1_392_700,
    distance: null,
    orbitalPeriodDays: null,
    rotationPeriodHours: 609.12,
    axialTiltDeg: 7.25,
    orbitalInclinationDeg: 0,
    visual: {
      radius: 2.3,
      orbitRadius: null,
      orbitStartAngleDeg: 0,
    },
  },
  {
    id: 'mercury',
    name: 'Mercury',
    kind: 'planet',
    parentId: 'sun',
    texture: 'mercury.jpg',
    accent: '#b9b4ab',
    eyebrow: 'Planet · First from the Sun',
    tagline: 'A small, sun-scorched world racing around the Sun.',
    description:
      'Mercury is the smallest planet and the closest to the Sun. Its cratered surface resembles the Moon’s, and it has almost no atmosphere to retain heat.',
    highlight: 'Mercury has no moons and almost no atmosphere.',
    diameterKm: 4_879,
    distance: { reference: 'sun', km: 57_900_000 },
    orbitalPeriodDays: 88.0,
    rotationPeriodHours: 1407.6,
    axialTiltDeg: 0.034,
    orbitalInclinationDeg: 7.0,
    visual: {
      radius: 0.34,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(57_900_000)),
      orbitStartAngleDeg: 40,
    },
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 'planet',
    parentId: 'sun',
    texture: 'venus.jpg',
    accent: '#e7c482',
    eyebrow: 'Planet · Second from the Sun',
    tagline: 'Earth’s hot, cloud-wrapped twin.',
    description:
      'Venus is similar in size to Earth but is wrapped in a thick carbon-dioxide atmosphere. A runaway greenhouse effect makes it the hottest planet in the Solar System.',
    highlight:
      'Venus rotates in the opposite direction to most planets, and its day is longer than its year.',
    diameterKm: 12_104,
    distance: { reference: 'sun', km: 108_200_000 },
    orbitalPeriodDays: 224.7,
    rotationPeriodHours: -5832.5,
    axialTiltDeg: 177.4,
    orbitalInclinationDeg: 3.4,
    visual: {
      radius: 0.48,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(108_200_000)),
      orbitStartAngleDeg: 135,
    },
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 'planet',
    parentId: 'sun',
    texture: 'earth.jpg',
    accent: '#63b3ff',
    eyebrow: 'Planet · Third from the Sun',
    tagline: 'The only known home of life.',
    description:
      'Earth is the only planet currently known to support life. Liquid water covers most of its surface, and a protective atmosphere and magnetic field help make it habitable.',
    highlight: 'About 71% of Earth’s surface is covered by water.',
    diameterKm: 12_756,
    distance: { reference: 'sun', km: 149_600_000 },
    orbitalPeriodDays: 365.2,
    rotationPeriodHours: 23.9,
    axialTiltDeg: 23.4,
    orbitalInclinationDeg: 0.0,
    visual: {
      radius: 0.5,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(149_600_000)),
      orbitStartAngleDeg: 220,
    },
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 'planet',
    parentId: 'sun',
    texture: 'mars.jpg',
    accent: '#ef8059',
    eyebrow: 'Planet · Fourth from the Sun',
    tagline: 'The red planet, shaped by ancient water and wind.',
    description:
      'Mars is a cold desert world with a thin carbon-dioxide-rich atmosphere. Its surface shows ancient river valleys, huge volcanoes, and polar ice caps.',
    highlight: 'Mars is home to Olympus Mons, the largest known volcano in the Solar System.',
    diameterKm: 6_792,
    distance: { reference: 'sun', km: 228_000_000 },
    orbitalPeriodDays: 687.0,
    rotationPeriodHours: 24.6,
    axialTiltDeg: 25.2,
    orbitalInclinationDeg: 1.8,
    visual: {
      radius: 0.4,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(228_000_000)),
      orbitStartAngleDeg: 320,
    },
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 'planet',
    parentId: 'sun',
    texture: 'jupiter.jpg',
    accent: '#d8b28d',
    eyebrow: 'Planet · Fifth from the Sun',
    tagline: 'The giant of the Solar System.',
    description:
      'Jupiter is the largest planet, a gas giant made mostly of hydrogen and helium. Its Great Red Spot is a giant storm larger than Earth.',
    highlight: 'Jupiter is more massive than all the other planets combined.',
    diameterKm: 142_984,
    distance: { reference: 'sun', km: 778_500_000 },
    orbitalPeriodDays: 4331,
    rotationPeriodHours: 9.9,
    axialTiltDeg: 3.1,
    orbitalInclinationDeg: 1.3,
    visual: {
      radius: 1.25,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(778_500_000)),
      orbitStartAngleDeg: 90,
    },
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kind: 'planet',
    parentId: 'sun',
    texture: 'saturn.jpg',
    accent: '#e5cb8a',
    eyebrow: 'Planet · Sixth from the Sun',
    tagline: 'The ringed jewel.',
    description:
      'Saturn is a gas giant famous for its bright ring system. The rings are made mostly of ice and rock and are incredibly thin compared with their width.',
    highlight: 'On average, Saturn is less dense than water.',
    diameterKm: 120_536,
    distance: { reference: 'sun', km: 1_432_000_000 },
    orbitalPeriodDays: 10747,
    rotationPeriodHours: 10.7,
    axialTiltDeg: 26.7,
    orbitalInclinationDeg: 2.5,
    visual: {
      radius: 1.1,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(1_432_000_000)),
      orbitStartAngleDeg: 185,
    },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 'planet',
    parentId: 'sun',
    texture: 'uranus.jpg',
    accent: '#9edbe3',
    eyebrow: 'Planet · Seventh from the Sun',
    tagline: 'The tilted ice giant.',
    description:
      'Uranus is an ice giant with a methane-rich atmosphere that gives it a pale cyan color. It rotates on its side, so its seasons are extreme.',
    highlight: 'Uranus rolls on its side, with an axial tilt of about 98 degrees.',
    diameterKm: 51_118,
    distance: { reference: 'sun', km: 2_867_000_000 },
    orbitalPeriodDays: 30589,
    rotationPeriodHours: -17.2,
    axialTiltDeg: 97.8,
    orbitalInclinationDeg: 0.8,
    visual: {
      radius: 0.78,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(2_867_000_000)),
      orbitStartAngleDeg: 270,
    },
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kind: 'planet',
    parentId: 'sun',
    texture: 'neptune.jpg',
    accent: '#768dff',
    eyebrow: 'Planet · Eighth from the Sun',
    tagline: 'The distant blue wind world.',
    description:
      'Neptune is the most distant planet and an ice giant with a deep blue atmosphere. It is a windy world discovered with mathematics before it was seen with a telescope.',
    highlight: 'Neptune takes almost 164 Earth years to make one orbit of the Sun.',
    diameterKm: 49_528,
    distance: { reference: 'sun', km: 4_515_000_000 },
    orbitalPeriodDays: 59800,
    rotationPeriodHours: 16.1,
    axialTiltDeg: 28.3,
    orbitalInclinationDeg: 1.8,
    visual: {
      radius: 0.76,
      orbitRadius: compressOrbitRadius(distanceFromSunAu(4_515_000_000)),
      orbitStartAngleDeg: 10,
    },
  },
  {
    id: 'moon',
    name: 'Moon',
    kind: 'moon',
    parentId: 'earth',
    texture: 'moon.jpg',
    accent: '#d8d7dd',
    eyebrow: 'Moon · Earth’s natural satellite',
    tagline: 'Earth’s constant companion.',
    description:
      'The Moon is Earth’s only large natural satellite. It formed from debris after a giant impact early in Earth’s history, and its gravity helps drive tides on Earth.',
    highlight: 'The same side of the Moon always faces Earth.',
    diameterKm: 3_475,
    distance: { reference: 'earth', km: 384_400 },
    orbitalPeriodDays: 27.3217,
    rotationPeriodHours: 655.7,
    axialTiltDeg: 6.68,
    orbitalInclinationDeg: 5.1,
    visual: {
      radius: 0.18,
      orbitRadius: 0.95,
      orbitStartAngleDeg: 70,
      labelOffsetY: 0.24,
    },
  },
];

export const BODY_BY_ID = Object.fromEntries(
  bodies.map((body) => [body.id, body]),
) as Record<BodyId, CelestialBody>;

export const planetIds: readonly BodyId[] = bodies
  .filter((body) => body.kind === 'planet')
  .map((body) => body.id);

export function isBodyId(value: string): value is BodyId {
  return value in BODY_BY_ID;
}

export function getBody(id: BodyId): CelestialBody {
  return BODY_BY_ID[id];
}
