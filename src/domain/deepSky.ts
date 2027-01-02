/**
 * Place the deep-sky catalog around the Sun using the same equatorial
 * directions as the nearby stars. Distances are compressed logarithmically
 * onto a shell just outside the nearby-star shell, so nebulae sit behind the
 * foreground stars but still far inside the procedural backdrop.
 */
import { DEEP_SKY_OBJECTS, type DeepSkyObject } from '../data/deepSky';
import { equatorialDirection, type SkyVector } from './nearbySky';

export const DEEP_SKY_RADIUS_MIN = 159;
export const DEEP_SKY_RADIUS_MAX = 175;
/** Distance range mapped onto the deep-sky shell. */
export const DEEP_SKY_NEAR_LY = 300;
export const DEEP_SKY_FAR_LY = 10000;
/** One degree on the deep-sky shell, in scene units. */
const DEGREES_TO_SCENE_UNITS = 2.9;
/** Illustrative enlargement so even small planetary nebulae can be seen. */
const VISUAL_SIZE_BOOST = 3;
export const DEEP_SKY_SIZE_MIN = 4.5;
export const DEEP_SKY_SIZE_MAX = 18;

export interface DeepSkyLayoutItem {
  readonly object: DeepSkyObject;
  readonly position: SkyVector;
  readonly radius: number;
  /** World-space diameter of the procedural glow. */
  readonly visualSize: number;
}

/** Monotonic logarithmic compression of light-years onto the deep-sky shell. */
export function deepSkyRadius(distanceLy: number): number {
  const clamped = Math.max(0, distanceLy);
  const near = Math.log1p(DEEP_SKY_NEAR_LY);
  const far = Math.log1p(DEEP_SKY_FAR_LY);
  const scaled = Math.log1p(clamped);
  const fraction = Math.min(1, Math.max(0, (scaled - near) / (far - near)));
  return (
    DEEP_SKY_RADIUS_MIN +
    (DEEP_SKY_RADIUS_MAX - DEEP_SKY_RADIUS_MIN) * fraction
  );
}

/**
 * Apparent diameter in arcminutes converted to a drawable world size. Real
 * angular sizes are exaggerated three times and given a small floor so the
 * objects are recognizable in an illustrative Solar System scale scene.
 */
export function deepSkyVisualSize(angularSizeArcMin: number): number {
  const raw = (angularSizeArcMin / 60) * DEGREES_TO_SCENE_UNITS * VISUAL_SIZE_BOOST;
  return Math.min(DEEP_SKY_SIZE_MAX, Math.max(DEEP_SKY_SIZE_MIN, raw));
}

export function buildDeepSkyLayout(): readonly DeepSkyLayoutItem[] {
  return DEEP_SKY_OBJECTS.map((object) => {
    const direction = equatorialDirection(object);
    const radius = deepSkyRadius(object.distanceLy);
    return {
      object,
      radius,
      position: {
        x: direction.x * radius,
        y: direction.y * radius,
        z: direction.z * radius,
      },
      visualSize: deepSkyVisualSize(object.angularSizeArcMin),
    };
  });
}

export function getDeepSkyObject(id: string): DeepSkyObject | undefined {
  return DEEP_SKY_OBJECTS.find((object) => object.id === id);
}
