export type OrbitPresetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'comet';

export interface OrbitPreset {
  id: OrbitPresetId;
  name: string;
  /** Semi-major axis in AU. */
  aAu: number;
  /** Orbital eccentricity (dimensionless). */
  eccentricity: number;
  accent: string;
  texture: string | null;
  example?: boolean;
}

/**
 * Mercury–Mars use approximate NASA NSSDCA reference elements. The comet is an
 * illustrative lab example, not a specific real object.
 */
export const ORBIT_PRESETS: readonly OrbitPreset[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    aAu: 0.387,
    eccentricity: 0.206,
    accent: '#b9b4ab',
    texture: 'mercury.jpg',
  },
  {
    id: 'venus',
    name: 'Venus',
    aAu: 0.723,
    eccentricity: 0.007,
    accent: '#e7c482',
    texture: 'venus.jpg',
  },
  {
    id: 'earth',
    name: 'Earth',
    aAu: 1,
    eccentricity: 0.017,
    accent: '#8fe3ff',
    texture: 'earth.jpg',
  },
  {
    id: 'mars',
    name: 'Mars',
    aAu: 1.524,
    eccentricity: 0.094,
    accent: '#ef8059',
    texture: 'mars.jpg',
  },
  {
    id: 'comet',
    name: 'Comet',
    aAu: 2.5,
    eccentricity: 0.8,
    accent: '#c6b4ff',
    texture: null,
    example: true,
  },
];

export const DEFAULT_ORBIT_PRESET_ID: OrbitPresetId = 'earth';

export function getOrbitPreset(id: OrbitPresetId): OrbitPreset {
  const preset = ORBIT_PRESETS.find((item) => item.id === id);
  if (!preset) throw new Error(`Unknown orbit preset: ${id}`);
  return preset;
}
