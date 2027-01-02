/**
 * Pure Starflight model: three flight modes, a shared warp charge, and the
 * honest conversion between the real route and the compressed game route.
 *
 * Nothing here touches the DOM, so the model, the HUD, and the unit tests all
 * use the same numbers.
 */
import type { StarshipSpec } from '../data/starships';
import { destinationDistanceKm, destinationDistanceLy } from '../data/destinations';

export type FlightMode = 'hover' | 'flagship' | 'overdrive';
export const FLIGHT_MODES: readonly FlightMode[] = ['hover', 'flagship', 'overdrive'];

export const HOVER_RECHARGE_FACTOR = 0.5;
export const OVERDRIVE_RECHARGE_FACTOR = 0.35;
export const FLAGSHIP_RECHARGE_FACTOR = 1;
export const OVERDRIVE_COOLDOWN_SECONDS = 2;
export const THROTTLE_ACCEL_PER_SECOND = 1.6;
export const THROTTLE_DECEL_PER_SECOND = 0.9;
export const SECONDS_PER_YEAR = 365.25 * 24 * 60 * 60;

/** Radial route compression used for the game distance, in game units. */
export const ROUTE_COMPRESSION_KM = 50_000;
export const ROUTE_COMPRESSION_FACTOR = 6;

export interface FlightState {
  readonly mode: FlightMode;
  /** 0 = settled, 1 = full throttle. */
  readonly throttle: number;
  /** Warp charge, 0..1. */
  readonly charge: number;
  readonly overdriveActive: boolean;
  readonly cooldownSeconds: number;
}

export interface FlightInput {
  /** True while the warp plaque is pressed and held. */
  readonly warpHeld: boolean;
}

export interface FlightReadout {
  readonly mode: FlightMode;
  readonly throttle: number;
  readonly charge: number;
  readonly chargePercent: number;
  readonly speedC: number;
  readonly speedKmPerSecond: number;
  readonly gameSpeed: number;
  readonly overdriveActive: boolean;
  readonly overdriveReady: boolean;
  readonly cooldownSeconds: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function emptyFlightState(): FlightState {
  return {
    mode: 'hover',
    throttle: 0,
    charge: 1,
    overdriveActive: false,
    cooldownSeconds: 0,
  };
}

export function setFlightMode(state: FlightState, mode: FlightMode): FlightState {
  if (state.mode === mode) return state;
  return {
    ...state,
    mode,
    throttle: 0,
    overdriveActive: false,
  };
}

export function isOverdriveReady(state: FlightState, ship: StarshipSpec): boolean {
  return (
    state.mode === 'overdrive' &&
    state.cooldownSeconds <= 0 &&
    state.charge >= ship.overdriveThreshold
  );
}

/** Advance the model by one short, clamped step. */
export function stepFlight(
  state: FlightState,
  input: FlightInput,
  deltaSeconds: number,
  ship: StarshipSpec,
): FlightState {
  const dt = clamp(deltaSeconds, 0, 0.25);
  if (dt === 0) return state;

  let cooldownSeconds = Math.max(0, state.cooldownSeconds - dt);
  let charge = state.charge;
  let overdriveActive = state.overdriveActive;
  let throttle = state.throttle;

  const ready = isOverdriveReady(
    { ...state, charge, cooldownSeconds },
    ship,
  );
  if (overdriveActive && state.mode !== 'overdrive') overdriveActive = false;

  const engagingOverdrive =
    state.mode === 'overdrive' && input.warpHeld && (overdriveActive || ready);
  if (engagingOverdrive) overdriveActive = true;

  const wantThrottle =
    state.mode === 'hover'
      ? 0
      : input.warpHeld && (state.mode !== 'overdrive' || overdriveActive)
        ? 1
        : 0;

  if (wantThrottle > throttle) {
    throttle = Math.min(wantThrottle, throttle + THROTTLE_ACCEL_PER_SECOND * dt);
  } else {
    throttle = Math.max(wantThrottle, throttle - THROTTLE_DECEL_PER_SECOND * dt);
  }

  if (overdriveActive) {
    charge -= dt / ship.warpBurnSeconds;
    if (charge <= 0) {
      // The reserve is empty: the warp cuts out and the ship must recover.
      charge = 0;
      overdriveActive = false;
      cooldownSeconds = OVERDRIVE_COOLDOWN_SECONDS;
      throttle = 0;
    }
  } else if (
    state.mode === 'flagship' &&
    input.warpHeld &&
    throttle > 0
  ) {
    charge -= dt * ship.cruiseDrainPerSecond;
    if (charge <= 0) {
      charge = 0;
      throttle = 0;
    }
  } else {
    // Recharge while idle; hover is slow, overdrive waits on a small trickle.
    const recharging = state.mode === 'hover' || !input.warpHeld;
    if (recharging) {
      const factor =
        state.mode === 'hover'
          ? HOVER_RECHARGE_FACTOR
          : state.mode === 'overdrive'
            ? OVERDRIVE_RECHARGE_FACTOR
            : FLAGSHIP_RECHARGE_FACTOR;
      charge += dt * ship.rechargePerSecond * factor;
    }
  }

  charge = clamp(charge, 0, 1);
  throttle = clamp(throttle, 0, 1);

  return { mode: state.mode, throttle, charge, overdriveActive, cooldownSeconds };
}

function speedFromState(state: FlightState, ship: StarshipSpec): number {
  const drift = ship.hoverSpeedC;
  if (state.mode === 'hover') return drift;
  if (state.overdriveActive) {
    return drift + state.throttle * (ship.warpSpeedC - drift);
  }
  if (state.mode === 'flagship') {
    return drift + state.throttle * (ship.cruiseSpeedC - drift);
  }
  // Overdrive mode while settling after a burn: sub-light cruise.
  return drift + state.throttle * (ship.cruiseSpeedC - drift);
}

function gameSpeedFromState(state: FlightState, ship: StarshipSpec): number {
  const drift = ship.gameHoverSpeed;
  if (state.mode === 'hover') return drift;
  if (state.overdriveActive) {
    return drift + state.throttle * (ship.gameWarpSpeed - drift);
  }
  if (state.mode === 'flagship') {
    return drift + state.throttle * (ship.gameCruiseSpeed - drift);
  }
  return Math.max(ship.gameMinSpeed, drift + state.throttle * (ship.gameCruiseSpeed - drift));
}

export function flightReadout(state: FlightState, ship: StarshipSpec): FlightReadout {
  const speedC = speedFromState(state, ship);
  return {
    mode: state.mode,
    throttle: state.throttle,
    charge: state.charge,
    chargePercent: Math.round(state.charge * 100),
    speedC,
    speedKmPerSecond: speedC * 299_792.458,
    gameSpeed: gameSpeedFromState(state, ship),
    overdriveActive: state.overdriveActive,
    overdriveReady: isOverdriveReady(state, ship),
    cooldownSeconds: state.cooldownSeconds,
  };
}

/** Real light-travel time for a distance (light-years) at a speed in c. */
export function realTravelSeconds(distanceLy: number, speedC: number): number {
  if (distanceLy <= 0) return 0;
  if (speedC <= 0) return Number.POSITIVE_INFINITY;
  return (distanceLy / speedC) * SECONDS_PER_YEAR;
}

/** Real radial distance between two destinations, in light-years. */
export function routeDistanceLy(fromId: Parameters<typeof destinationDistanceLy>[0], toId: Parameters<typeof destinationDistanceLy>[1]): number {
  return destinationDistanceLy(fromId, toId);
}

/** Compress a real route (km) into a short game distance (game units). */
export function compressedRouteUnits(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 0;
  return ROUTE_COMPRESSION_FACTOR * Math.log10(1 + distanceKm / ROUTE_COMPRESSION_KM);
}

/** Compressed game route between two destinations. */
export function gameRouteUnits(
  fromId: Parameters<typeof destinationDistanceKm>[0],
  toId: Parameters<typeof destinationDistanceKm>[1],
): number {
  return compressedRouteUnits(destinationDistanceKm(fromId, toId));
}
