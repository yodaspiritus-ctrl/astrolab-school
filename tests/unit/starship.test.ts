import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  STARSHIPS,
  STARSHIP_NEGATIVE,
  STARSHIP_SIDE_STYLE,
  getStarship,
  isStarshipId,
} from '../../src/data/starships';
import {
  DESTINATIONS,
  DEFAULT_DESTINATION_ID,
  destinationDistanceKm,
  destinationDistanceLy,
  getDestination,
  isDestinationId,
} from '../../src/data/destinations';
import { MINI_QUIZZES } from '../../src/data/quizzes';
import {
  OVERDRIVE_COOLDOWN_SECONDS,
  SECONDS_PER_YEAR,
  THROTTLE_ACCEL_PER_SECOND,
  compressedRouteUnits,
  emptyFlightState,
  flightReadout,
  gameRouteUnits,
  isOverdriveReady,
  realTravelSeconds,
  setFlightMode,
  stepFlight,
  type FlightState,
} from '../../src/domain/flight';
import {
  STARSHIP_MISSIONS,
  defaultDestinationFor,
  emptyFlightProgress,
  getActiveMission,
  parseFlightProgress,
  recordArrival,
  serializeFlightProgress,
  withComfort,
  withShip,
} from '../../src/domain/missions';
import {
  hasPassedAnyQuiz,
  isStarshipUnlocked,
} from '../../src/domain/starshipAccess';
import {
  emptyQuizProgress,
  recordQuizAttempt,
} from '../../src/domain/quizzes';
import {
  cameraDrift,
  addLook,
  clampPitch,
  getViewSpec,
  normalizeYaw,
  viewYawDegrees,
} from '../../src/scene/starship/cameraRig';
import {
  engineGlowLevel,
  warpStreakIntensity,
} from '../../src/scene/starship/engineEffects';

const wayfarer = getStarship('wayfarer');

function hold(state: FlightState, seconds: number, ship = wayfarer): FlightState {
  let next = state;
  const steps = Math.round(seconds / 0.05);
  for (let i = 0; i < steps; i += 1) {
    next = stepFlight(next, { warpHeld: true }, 0.05, ship);
  }
  return next;
}

function release(state: FlightState, seconds: number, ship = wayfarer): FlightState {
  let next = state;
  const steps = Math.round(seconds / 0.05);
  for (let i = 0; i < steps; i += 1) {
    next = stepFlight(next, { warpHeld: false }, 0.05, ship);
  }
  return next;
}

const starshipsDoc = readFileSync(
  fileURLToPath(new URL('../../docs/STARSHIPS.md', import.meta.url)),
  'utf8',
);

describe('starship catalog', () => {
  it('has the three named ships with the agreed trade-offs', () => {
    expect(STARSHIPS.map((ship) => ship.name)).toEqual([
      'Vesper',
      'Wayfarer',
      'Leviathan',
    ]);
    const [vesper, , leviathan] = STARSHIPS;
    expect(vesper.cruiseSpeedC).toBeGreaterThan(wayfarer.cruiseSpeedC);
    expect(leviathan.cruiseSpeedC).toBeLessThan(wayfarer.cruiseSpeedC);
    expect(vesper.warpSpeedC).toBeGreaterThan(wayfarer.warpSpeedC);
    expect(vesper.warpBurnSeconds).toBeLessThan(wayfarer.warpBurnSeconds);
    expect(leviathan.warpBurnSeconds).toBeGreaterThan(wayfarer.warpBurnSeconds);
    expect(vesper.rechargePerSecond).toBeGreaterThan(leviathan.rechargePerSecond);
    expect(vesper.turnRateDegPerSecond).toBeGreaterThan(leviathan.turnRateDegPerSecond);
    expect(isStarshipId('wayfarer')).toBe(true);
    expect(isStarshipId('unknown')).toBe(false);
    for (const ship of STARSHIPS) {
      expect(ship.prompt.style.length).toBeGreaterThan(40);
      expect(ship.prompt.subject.length).toBeGreaterThan(80);
      expect(ship.prompt.sideStyle).toBe(STARSHIP_SIDE_STYLE);
      expect(ship.prompt.negative).toContain(STARSHIP_NEGATIVE);
      expect(ship.prompt.sideNegative).toContain('watermark');
      expect(ship.palette.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('derives destinations from the app catalogs plus outer-sky waypoints', () => {
    expect(DESTINATIONS.length).toBe(19 + 3);
    expect(isDestinationId(DEFAULT_DESTINATION_ID)).toBe(true);
    expect(getDestination('earth').distanceLy).toBe(0);
    expect(getDestination('moon').distanceLy).toBeLessThan(getDestination('mars').distanceLy);
    expect(getDestination('mars').distanceLy).toBeLessThan(getDestination('m42').distanceLy);
    expect(getDestination('m42').catalogId).toBe('m42');
    expect(getDestination('vega').catalogId).toBeNull();
    expect(getDestination('vega').distanceLy).toBeGreaterThan(0);
    expect(destinationDistanceLy('earth', 'earth')).toBe(0);
    expect(destinationDistanceKm('earth', 'moon')).toBeGreaterThan(300_000);
    expect(destinationDistanceKm('earth', 'moon')).toBeLessThan(450_000);
    expect(isDestinationId('not-a-destination')).toBe(false);
  });
});

describe('starship fleet documentation', () => {
  it('describes all three ships with exact art sizes and both prompts', () => {
    expect(starshipsDoc).toContain('# Starship Fleet');
    expect(starshipsDoc).toContain('2048 × 2048 px PNG');
    expect(starshipsDoc).toContain('1024 × 1024 px WebP');
    for (const ship of STARSHIPS) {
      expect(starshipsDoc).toContain(`### ${ship.name}`);
      expect(starshipsDoc).toContain(ship.prompt.style);
      expect(starshipsDoc).toContain(ship.prompt.subject);
      expect(starshipsDoc).toContain(ship.prompt.negative);
      expect(starshipsDoc).toContain(ship.prompt.sideStyle);
      expect(starshipsDoc).toContain(ship.prompt.sideSubject);
      expect(starshipsDoc).toContain(ship.prompt.sideNegative);
    }
  });
});

describe('flight model', () => {
  it('hovers without main-engine energy and recovers slowly', () => {
    let state = emptyFlightState();
    const before = state.charge;
    state = hold(state, 1);
    const readout = flightReadout(state, wayfarer);
    expect(state.mode).toBe('hover');
    expect(readout.speedC).toBe(wayfarer.hoverSpeedC);
    expect(readout.gameSpeed).toBe(wayfarer.gameHoverSpeed);
    expect(state.charge).toBeGreaterThanOrEqual(before);
    expect(state.throttle).toBe(0);
    expect(isOverdriveReady(state, wayfarer)).toBe(false);
  });

  it('accelerates to Flagship speed on hold, drains steadily, then settles', () => {
    let state = setFlightMode(emptyFlightState(), 'flagship');
    state = hold(state, 1.5);
    expect(state.throttle).toBeCloseTo(1, 5);
    expect(state.charge).toBeLessThan(1);
    expect(state.charge).toBeGreaterThan(0.7);
    const readout = flightReadout(state, wayfarer);
    expect(readout.speedC).toBeCloseTo(wayfarer.cruiseSpeedC, 5);
    expect(readout.gameSpeed).toBeCloseTo(wayfarer.gameCruiseSpeed, 5);

    const released = release(state, 1.5);
    expect(released.throttle).toBe(0);
    expect(released.overdriveActive).toBe(false);
    expect(released.charge).toBeGreaterThan(state.charge);
    expect(THROTTLE_ACCEL_PER_SECOND).toBeGreaterThan(0);
  });

  it('engages Overdrive only above the threshold and with no cooldown', () => {
    let state = setFlightMode(emptyFlightState(), 'overdrive');
    state = { ...state, charge: wayfarer.overdriveThreshold - 0.01 };
    state = hold(state, 0.5);
    expect(state.overdriveActive).toBe(false);
    expect(state.charge).toBeGreaterThanOrEqual(wayfarer.overdriveThreshold - 0.01);

    state = { ...state, charge: 0.9, cooldownSeconds: 0 };
    state = hold(state, 0.7);
    expect(state.overdriveActive).toBe(true);
    const readout = flightReadout(state, wayfarer);
    expect(readout.speedC).toBeGreaterThan(wayfarer.warpSpeedC * 0.5);
    expect(readout.speedC).toBeLessThanOrEqual(wayfarer.warpSpeedC);
  });

  it('cuts Overdrive at zero charge, sets a cooldown, and blocks an immediate restart', () => {
    let state = setFlightMode(emptyFlightState(), 'overdrive');
    state = hold(state, wayfarer.warpBurnSeconds + 1);
    expect(state.overdriveActive).toBe(false);
    expect(state.charge).toBe(0);
    expect(state.cooldownSeconds).toBeGreaterThan(OVERDRIVE_COOLDOWN_SECONDS - 1.2);
    expect(state.cooldownSeconds).toBeLessThanOrEqual(OVERDRIVE_COOLDOWN_SECONDS);
    expect(isOverdriveReady(state, wayfarer)).toBe(false);

    state = hold(state, OVERDRIVE_COOLDOWN_SECONDS + 0.2);
    expect(state.overdriveActive).toBe(false);
    expect(state.cooldownSeconds).toBe(0);
    expect(state.charge).toBe(0);
    expect(isOverdriveReady(state, wayfarer)).toBe(false);
  });

  it('recharges overdrive slower than flagship', () => {
    const flagship = release(
      { ...setFlightMode(emptyFlightState(), 'flagship'), charge: 0.5 },
      1,
    );
    const overdrive = release(
      { ...setFlightMode(emptyFlightState(), 'overdrive'), charge: 0.5 },
      1,
    );
    expect(flagship.charge).toBeCloseTo(0.5 + wayfarer.rechargePerSecond, 2);
    expect(overdrive.charge).toBeLessThan(flagship.charge);
  });

  it('converts real travel time honestly and compresses game routes monotonically', () => {
    expect(realTravelSeconds(1, 1)).toBeCloseTo(SECONDS_PER_YEAR, 5);
    expect(realTravelSeconds(0, 1)).toBe(0);
    expect(realTravelSeconds(1, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(realTravelSeconds(4.37, 0.1)).toBeCloseTo(43.7 * SECONDS_PER_YEAR, 5);

    expect(compressedRouteUnits(0)).toBe(0);
    const moon = compressedRouteUnits(destinationDistanceKm('earth', 'moon'));
    const mars = compressedRouteUnits(destinationDistanceKm('earth', 'mars'));
    const orion = compressedRouteUnits(destinationDistanceKm('earth', 'm42'));
    expect(moon).toBeGreaterThan(0);
    expect(mars).toBeGreaterThan(moon);
    expect(orion).toBeGreaterThan(mars);
    expect(gameRouteUnits('earth', 'moon')).toBeCloseTo(moon, 8);
    expect(gameRouteUnits('earth', 'earth')).toBe(0);
  });

  it('gives different ships their intended reserves and speeds', () => {
    const vesper = getStarship('vesper');
    const leviathan = getStarship('leviathan');
    const vesperAfter = hold(
      setFlightMode(emptyFlightState(), 'overdrive'),
      1,
      vesper,
    );
    const leviathanAfter = hold(
      setFlightMode(emptyFlightState(), 'overdrive'),
      1,
      leviathan,
    );
    expect(vesperAfter.charge).toBeLessThan(leviathanAfter.charge);
    expect(flightReadout(vesperAfter, vesper).gameSpeed).toBeGreaterThan(
      flightReadout(leviathanAfter, leviathan).gameSpeed,
    );
  });
});

describe('starship missions and progress', () => {
  it('starts at Earth and points at the first mission', () => {
    const progress = emptyFlightProgress();
    expect(progress.currentLocation).toBe('earth');
    expect(progress.visited).toEqual([]);
    expect(getActiveMission(progress)?.id).toBe('first-flight');
    expect(defaultDestinationFor(progress)).toBe('moon');
    expect(progress.shipId).toBe('wayfarer');
  });

  it('records arrivals, completes matching missions, and does not duplicate visits', () => {
    let progress = emptyFlightProgress();
    const first = recordArrival(progress, 'moon');
    progress = first.progress;
    expect(first.completedMissionIds).toEqual(['first-flight']);
    expect(progress.visited).toEqual(['moon']);
    expect(progress.currentLocation).toBe('moon');
    expect(getActiveMission(progress)?.id).toBe('red-frontier');

    const again = recordArrival(progress, 'moon');
    expect(again.completedMissionIds).toEqual([]);
    expect(again.progress.visited).toEqual(['moon']);

    const mars = recordArrival(progress, 'mars');
    expect(mars.completedMissionIds).toEqual(['red-frontier']);
    expect(mars.progress.visited).toEqual(['moon', 'mars']);
  });

  it('completes a later mission even when an earlier one is still open', () => {
    const result = recordArrival(emptyFlightProgress(), 'm42');
    expect(result.completedMissionIds).toEqual(['star-nursery']);
    expect(result.progress.completedMissions).toEqual(['star-nursery']);
    expect(getActiveMission(result.progress)?.id).toBe('first-flight');
  });

  it('round-trips progress and drops malformed or unknown entries', () => {
    const progress = withComfort(withShip(emptyFlightProgress(), 'vesper'), true);
    expect(parseFlightProgress(serializeFlightProgress(progress))).toEqual(progress);
    expect(parseFlightProgress(null)).toEqual(emptyFlightProgress());
    expect(parseFlightProgress('not json')).toEqual(emptyFlightProgress());
    expect(parseFlightProgress('{"version":99}')).toEqual(emptyFlightProgress());
    const parsed = parseFlightProgress(
      JSON.stringify({
        version: 1,
        visited: ['moon', 'not-a-place', 'moon'],
        completedMissions: ['first-flight', 'unknown'],
        currentLocation: 'not-a-place',
        shipId: 'not-a-ship',
        comfortMode: 'yes',
      }),
    );
    expect(parsed.visited).toEqual(['moon']);
    expect(parsed.completedMissions).toEqual(['first-flight']);
    expect(parsed.currentLocation).toBe('earth');
    expect(parsed.shipId).toBe('wayfarer');
    expect(parsed.comfortMode).toBe(false);
    expect(STARSHIP_MISSIONS.length).toBe(4);
  });
});

describe('starship unlock rule', () => {
  it('requires at least one fully passed quiz when the preview override is off', () => {
    const quiz = MINI_QUIZZES[0]!;
    const empty = emptyQuizProgress();
    expect(hasPassedAnyQuiz(empty)).toBe(false);
    expect(isStarshipUnlocked(empty, false)).toBe(false);

    const perfect = recordQuizAttempt(
      empty,
      quiz,
      quiz.questions.map((question) => question.correctIndex),
    );
    expect(hasPassedAnyQuiz(perfect)).toBe(true);
    expect(isStarshipUnlocked(perfect, false)).toBe(true);

    const partialAnswers = quiz.questions.map(() => 0);
    const partial = recordQuizAttempt(empty, quiz, partialAnswers);
    if (partialAnswers.some((answer, index) => answer !== quiz.questions[index]!.correctIndex)) {
      expect(hasPassedAnyQuiz(partial)).toBe(false);
      expect(isStarshipUnlocked(partial, false)).toBe(false);
    }
    expect(isStarshipUnlocked(empty, true)).toBe(true);
  });
});

describe('starship camera and engine effects', () => {
  it('maps the three views to forward, left, and right', () => {
    expect(viewYawDegrees('cockpit')).toBe(0);
    expect(viewYawDegrees('left')).toBe(-90);
    expect(viewYawDegrees('right')).toBe(90);
    expect(getViewSpec('left').yawDeg).toBe(-90);
    expect(normalizeYaw(270)).toBe(-90);
    expect(normalizeYaw(-270)).toBe(90);
    expect(clampPitch(100)).toBe(38);
    expect(clampPitch(-100)).toBe(-38);
    expect(addLook({ yawDeg: 0, pitchDeg: 0 }, 0, -100).pitchDeg).toBeCloseTo(14, 6);
  });

  it('keeps hover alive with gentle drift but zeroes the cockpit in comfort mode', () => {
    const hovering = cameraDrift({
      timeSeconds: 3,
      mode: 'hover',
      throttle: 0,
      overdriveActive: false,
      comfort: false,
    });
    expect(Math.abs(hovering.bobX) + Math.abs(hovering.bobY)).toBeGreaterThan(0.5);
    expect(hovering.rollDeg).toBeLessThan(2);
    const comfort = cameraDrift({
      timeSeconds: 3,
      mode: 'overdrive',
      throttle: 1,
      overdriveActive: true,
      comfort: true,
    });
    expect(comfort).toEqual({ bobX: 0, bobY: 0, rollDeg: 0, shake: 0 });
    const warp = cameraDrift({
      timeSeconds: 1.2,
      mode: 'overdrive',
      throttle: 1,
      overdriveActive: true,
      comfort: false,
    });
    expect(warp.shake).toBeGreaterThan(0.4);
  });

  it('turns warp streaks and engine glow off in comfort mode', () => {
    const state = hold(setFlightMode(emptyFlightState(), 'overdrive'), 1);
    const readout = flightReadout(state, wayfarer);
    expect(readout.overdriveActive).toBe(true);
    expect(warpStreakIntensity(readout, false)).toBeGreaterThan(0.5);
    expect(warpStreakIntensity(readout, true)).toBe(0);
    expect(engineGlowLevel(readout)).toBeGreaterThan(0.5);
    const hover = flightReadout(emptyFlightState(), wayfarer);
    expect(warpStreakIntensity(hover, false)).toBe(0);
    expect(engineGlowLevel(hover)).toBeGreaterThan(0);
    expect(engineGlowLevel(hover)).toBeLessThan(0.5);
  });
});
