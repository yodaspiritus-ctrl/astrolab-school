/**
 * Flight destinations for the Starship, derived from the same catalogs the
 * app already shows (planets, Moon, deep-sky objects) plus three outer-sky
 * waypoints.
 *
 * `distanceLy` is a radial, illustrative "distance from Earth" used for route
 * compression and the honest readout. For planets it is the difference between
 * the planet's heliocentric distance and Earth's orbit; for the Moon it is its
 * real Earth distance; for deep-sky objects and waypoints it is their distance
 * from Earth. The interactive flight compresses these distances, and the HUD
 * always shows the real figure next to the game value.
 */
import { AU_KM, bodies, type BodyId } from './bodies';
import type { DeepSkyCatalogId } from './celestialCatalog';
import { DEEP_SKY_OBJECTS } from './deepSky';

export const LIGHT_YEAR_KM = 9_460_730_472_580.8;
const AU_LY = AU_KM / LIGHT_YEAR_KM;

export type WaypointId = 'vega' | 'sirius' | 'betelgeuse';
export type DestinationId = BodyId | DeepSkyCatalogId | WaypointId;
export type DestinationKind = 'body' | 'deepSky' | 'waypoint';

export interface Destination {
  readonly id: DestinationId;
  readonly kind: DestinationKind;
  /** The matching compendium object id, or null for outer-sky waypoints. */
  readonly catalogId: BodyId | DeepSkyCatalogId | null;
  /** Radial illustrative distance from Earth, in light-years. */
  readonly distanceLy: number;
  readonly accent: string;
  /** Body texture file, when the destination is a body. */
  readonly texture?: string;
  /** Deep-sky catalog id, when the destination is a deep-sky object. */
  readonly deepSkyId?: DeepSkyCatalogId;
}

const EARTH_DISTANCE_KM =
  bodies.find((body) => body.id === 'earth')?.distance?.km ??
  AU_KM;

function bodyDistanceFromEarthLy(body: (typeof bodies)[number]): number {
  if (body.id === 'earth') return 0;
  if (body.id === 'moon') {
    return (body.distance?.km ?? 384_400) / LIGHT_YEAR_KM;
  }
  if (body.id === 'sun') {
    return EARTH_DISTANCE_KM / LIGHT_YEAR_KM;
  }
  if (body.distance?.reference === 'sun') {
    return (Math.abs(body.distance.km - EARTH_DISTANCE_KM) / AU_KM) * AU_LY;
  }
  return 0;
}

const BODY_DESTINATIONS: readonly Destination[] = bodies.map((body) => ({
  id: body.id,
  kind: 'body',
  catalogId: body.id,
  distanceLy: bodyDistanceFromEarthLy(body),
  accent: body.accent,
  texture: body.texture,
}));

const DEEP_SKY_DESTINATIONS: readonly Destination[] = DEEP_SKY_OBJECTS.map((object) => ({
  id: object.id as DeepSkyCatalogId,
  kind: 'deepSky',
  catalogId: object.id as DeepSkyCatalogId,
  distanceLy: object.distanceLy,
  accent: object.colors[0],
  deepSkyId: object.id as DeepSkyCatalogId,
}));

const WAYPOINT_DESTINATIONS: readonly Destination[] = [
  {
    id: 'vega',
    kind: 'waypoint',
    catalogId: null,
    distanceLy: 25,
    accent: '#cfe2ff',
  },
  {
    id: 'sirius',
    kind: 'waypoint',
    catalogId: null,
    distanceLy: 8.6,
    accent: '#dbe8ff',
  },
  {
    id: 'betelgeuse',
    kind: 'waypoint',
    catalogId: null,
    distanceLy: 548,
    accent: '#ffb07a',
  },
];

export const DESTINATIONS: readonly Destination[] = [
  ...BODY_DESTINATIONS,
  ...DEEP_SKY_DESTINATIONS,
  ...WAYPOINT_DESTINATIONS,
];

export const DEFAULT_DESTINATION_ID: DestinationId = 'moon';

const DESTINATION_IDS = new Set<string>(DESTINATIONS.map((item) => item.id));

export function isDestinationId(value: string | null | undefined): value is DestinationId {
  return typeof value === 'string' && DESTINATION_IDS.has(value);
}

export function getDestination(id: DestinationId): Destination {
  const destination = DESTINATIONS.find((item) => item.id === id);
  if (!destination) throw new Error(`Unknown destination: ${id}`);
  return destination;
}

/** Real radial distance between two destinations, in light-years. */
export function destinationDistanceLy(a: DestinationId, b: DestinationId): number {
  if (a === b) return 0;
  return Math.abs(getDestination(a).distanceLy - getDestination(b).distanceLy);
}

/** Real radial distance between two destinations, in kilometres. */
export function destinationDistanceKm(a: DestinationId, b: DestinationId): number {
  return destinationDistanceLy(a, b) * LIGHT_YEAR_KM;
}
