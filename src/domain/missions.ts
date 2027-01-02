/**
 * Starflight missions and the browser-local flight log.
 *
 * Missions are deliberately forgiving: arriving at a mission's destination
 * completes it even if earlier missions are still open. The active mission is
 * simply the first mission not yet completed, so the HUD always points at a
 * clear next goal. All state stays in the browser.
 */
import {
  DEFAULT_STARSHIP_ID,
  isStarshipId,
  type StarshipId,
} from '../data/starships';
import {
  isDestinationId,
  DEFAULT_DESTINATION_ID,
  type DestinationId,
} from '../data/destinations';

export const STARSHIP_PROGRESS_KEY = 'astrolab-school.starship-progress.v1';
export const STARSHIP_PROGRESS_VERSION = 1 as const;

export interface MissionDefinition {
  readonly id: string;
  readonly destinationId: DestinationId;
  /** i18n keys for the mission title and short brief. */
  readonly titleKey: string;
  readonly briefKey: string;
  /** Optional follow-up hint shown after arrival. */
  readonly doneKey: string;
}

export const STARSHIP_MISSIONS: readonly MissionDefinition[] = [
  {
    id: 'first-flight',
    destinationId: 'moon',
    titleKey: 'starship.mission.firstFlight.title',
    briefKey: 'starship.mission.firstFlight.brief',
    doneKey: 'starship.mission.firstFlight.done',
  },
  {
    id: 'red-frontier',
    destinationId: 'mars',
    titleKey: 'starship.mission.redFrontier.title',
    briefKey: 'starship.mission.redFrontier.brief',
    doneKey: 'starship.mission.redFrontier.done',
  },
  {
    id: 'star-nursery',
    destinationId: 'm42',
    titleKey: 'starship.mission.starNursery.title',
    briefKey: 'starship.mission.starNursery.brief',
    doneKey: 'starship.mission.starNursery.done',
  },
  {
    id: 'ring-runner',
    destinationId: 'm57',
    titleKey: 'starship.mission.ringRunner.title',
    briefKey: 'starship.mission.ringRunner.brief',
    doneKey: 'starship.mission.ringRunner.done',
  },
];

export interface FlightProgress {
  readonly version: typeof STARSHIP_PROGRESS_VERSION;
  readonly visited: readonly DestinationId[];
  readonly completedMissions: readonly string[];
  /** Where the ship currently is; starts at Earth. */
  readonly currentLocation: DestinationId;
  readonly shipId: StarshipId;
  readonly comfortMode: boolean;
}

export function emptyFlightProgress(options: {
  readonly shipId?: StarshipId;
  readonly comfortMode?: boolean;
} = {}): FlightProgress {
  return {
    version: STARSHIP_PROGRESS_VERSION,
    visited: [],
    completedMissions: [],
    currentLocation: 'earth',
    shipId: options.shipId ?? DEFAULT_STARSHIP_ID,
    comfortMode: options.comfortMode ?? false,
  };
}

export function parseFlightProgress(raw: string | null): FlightProgress {
  const empty = emptyFlightProgress();
  if (!raw) return empty;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return empty;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return empty;
  }
  const record = value as Record<string, unknown>;
  if (record.version !== STARSHIP_PROGRESS_VERSION) return empty;
  const visited = Array.isArray(record.visited)
    ? record.visited.filter((id): id is DestinationId => isDestinationId(id))
    : [];
  const knownMissions = new Set(STARSHIP_MISSIONS.map((mission) => mission.id));
  const completedMissions = Array.isArray(record.completedMissions)
    ? record.completedMissions.filter(
        (id): id is string => typeof id === 'string' && knownMissions.has(id),
      )
    : [];
  return {
    version: STARSHIP_PROGRESS_VERSION,
    visited: [...new Set(visited)],
    completedMissions: [...new Set(completedMissions)],
    currentLocation:
      typeof record.currentLocation === 'string' &&
      isDestinationId(record.currentLocation)
        ? record.currentLocation
        : empty.currentLocation,
    shipId:
      typeof record.shipId === 'string' && isStarshipId(record.shipId)
        ? record.shipId
        : empty.shipId,
    comfortMode:
      typeof record.comfortMode === 'boolean' ? record.comfortMode : false,
  };
}

export function serializeFlightProgress(progress: FlightProgress): string {
  return JSON.stringify({
    version: STARSHIP_PROGRESS_VERSION,
    visited: progress.visited,
    completedMissions: progress.completedMissions,
    currentLocation: progress.currentLocation,
    shipId: progress.shipId,
    comfortMode: progress.comfortMode,
  });
}

export function getActiveMission(
  progress: FlightProgress,
): MissionDefinition | null {
  return (
    STARSHIP_MISSIONS.find(
      (mission) => !progress.completedMissions.includes(mission.id),
    ) ?? null
  );
}

export function isMissionComplete(progress: FlightProgress, missionId: string): boolean {
  return progress.completedMissions.includes(missionId);
}

export interface ArrivalResult {
  readonly progress: FlightProgress;
  readonly completedMissionIds: readonly string[];
}

/** Log an arrival and complete every mission whose destination matches. */
export function recordArrival(
  progress: FlightProgress,
  destinationId: DestinationId,
): ArrivalResult {
  const completedMissionIds = STARSHIP_MISSIONS.filter(
    (mission) =>
      mission.destinationId === destinationId &&
      !progress.completedMissions.includes(mission.id),
  ).map((mission) => mission.id);
  const visited = progress.visited.includes(destinationId)
    ? progress.visited
    : [...progress.visited, destinationId];
  return {
    progress: {
      ...progress,
      visited,
      completedMissions: [
        ...progress.completedMissions,
        ...completedMissionIds,
      ],
      currentLocation: destinationId,
    },
    completedMissionIds,
  };
}

export function withShip(progress: FlightProgress, shipId: StarshipId): FlightProgress {
  return { ...progress, shipId };
}

export function withComfort(progress: FlightProgress, comfortMode: boolean): FlightProgress {
  return { ...progress, comfortMode };
}

/** Default destination of the first incomplete mission, or the Moon. */
export function defaultDestinationFor(progress: FlightProgress): DestinationId {
  return getActiveMission(progress)?.destinationId ?? DEFAULT_DESTINATION_ID;
}
