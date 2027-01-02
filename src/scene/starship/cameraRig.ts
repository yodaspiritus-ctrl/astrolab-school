/**
 * View definitions and the lightweight camera rig for the Starship.
 *
 * The cockpit is decorative UI over the sky, so this rig only produces small,
 * cheap offsets (look angles, gentle bob, roll, and shake) that the scene can
 * apply without a physics simulation. A future WebXR renderer can drive the
 * same yaw/pitch angles.
 */
import type { FlightMode } from '../../domain/flight';

export type ShipView = 'cockpit' | 'left' | 'right';
export const STARSHIP_VIEWS: readonly ShipView[] = ['cockpit', 'left', 'right'];

export interface StarshipViewSpec {
  readonly id: ShipView;
  /** Camera yaw relative to the ship's forward direction, in degrees. */
  readonly yawDeg: number;
  readonly labelKey: string;
  readonly ariaKey: string;
}

const VIEW_SPECS: Record<ShipView, StarshipViewSpec> = {
  cockpit: {
    id: 'cockpit',
    yawDeg: 0,
    labelKey: 'starship.view.cockpit',
    ariaKey: 'starship.view.cockpitAria',
  },
  left: {
    id: 'left',
    yawDeg: -90,
    labelKey: 'starship.view.left',
    ariaKey: 'starship.view.leftAria',
  },
  right: {
    id: 'right',
    yawDeg: 90,
    labelKey: 'starship.view.right',
    ariaKey: 'starship.view.rightAria',
  },
};

export function getViewSpec(view: ShipView): StarshipViewSpec {
  return VIEW_SPECS[view];
}

export function viewYawDegrees(view: ShipView): number {
  return VIEW_SPECS[view].yawDeg;
}

export function isShipView(value: string | null | undefined): value is ShipView {
  return value === 'cockpit' || value === 'left' || value === 'right';
}

/** Normalize an angle to (-180, 180]. */
export function normalizeYaw(degrees: number): number {
  let value = ((degrees + 180) % 360 + 360) % 360 - 180;
  if (value === -180) value = 180;
  return value;
}

export function clampPitch(degrees: number): number {
  return Math.min(38, Math.max(-38, degrees));
}

export interface LookAngles {
  readonly yawDeg: number;
  readonly pitchDeg: number;
}

/** Apply a pointer drag to the current look angles. */
export function addLook(
  look: LookAngles,
  deltaX: number,
  deltaY: number,
  sensitivity = 0.14,
): LookAngles {
  return {
    yawDeg: normalizeYaw(look.yawDeg + deltaX * sensitivity),
    pitchDeg: clampPitch(look.pitchDeg - deltaY * sensitivity),
  };
}

export interface DriftInput {
  readonly timeSeconds: number;
  readonly mode: FlightMode;
  readonly throttle: number;
  readonly overdriveActive: boolean;
  readonly comfort: boolean;
}

export interface DriftState {
  readonly bobX: number;
  readonly bobY: number;
  readonly rollDeg: number;
  /** 0..1 pseudo-random vibration used only when not in comfort mode. */
  readonly shake: number;
}

/**
 * Gentle, deterministic camera motion. Hover is never static: even with zero
 * throttle the pilot's seat breathes slowly. Comfort mode makes the cockpit
 * perfectly steady and leaves the relative motion to the passing sky.
 */
export function cameraDrift(input: DriftInput): DriftState {
  if (input.comfort) {
    return { bobX: 0, bobY: 0, rollDeg: 0, shake: 0 };
  }
  const t = input.timeSeconds;
  if (input.mode === 'hover') {
    return {
      bobX: Math.sin(t * 0.23) * 2.2 + Math.sin(t * 0.11) * 0.8,
      bobY: Math.cos(t * 0.17) * 1.4,
      rollDeg: Math.sin(t * 0.09) * 0.5,
      shake: 0,
    };
  }
  if (input.overdriveActive) {
    const throttle = Math.min(1, Math.max(0, input.throttle));
    return {
      bobX: Math.sin(t * 13.1) * 3.2 * throttle,
      bobY: Math.cos(t * 17.3) * 2.4 * throttle,
      rollDeg: Math.sin(t * 9.1) * 1.1 * throttle,
      shake: 0.55 + Math.abs(Math.sin(t * 29.7)) * 0.45,
    };
  }
  return {
    bobX: Math.sin(t * 0.9) * 1.1,
    bobY: Math.cos(t * 0.7) * 0.7,
    rollDeg: Math.sin(t * 0.35) * 0.25,
    shake: 0.08 + Math.abs(Math.sin(t * 7.3)) * 0.07,
  };
}
