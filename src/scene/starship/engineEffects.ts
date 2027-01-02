import type { FlightReadout } from '../../domain/flight';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Warp streak strength (0..1). Comfort mode disables streaks completely;
 * Overdrive fades them in with throttle and keeps them off below a threshold.
 */
export function warpStreakIntensity(
  readout: FlightReadout,
  comfort: boolean,
): number {
  if (comfort || !readout.overdriveActive) return 0;
  if (readout.throttle < 0.05) return 0;
  return clamp01(readout.throttle);
}

/** Engine glow strength (0..1), used for the dashboard light. */
export function engineGlowLevel(readout: FlightReadout): number {
  if (readout.mode === 'hover') return 0.12;
  const base = clamp01(readout.throttle);
  return readout.overdriveActive ? base : base * 0.45;
}
