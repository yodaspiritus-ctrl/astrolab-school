/**
 * The three Starship variants for the Starflight stage.
 *
 * Trade-offs are intentional and mirrored by the flight model:
 * - Vesper (light): fastest cruise and warp, but the smallest warp reserve.
 * - Wayfarer (medium): balanced speeds and reserve.
 * - Leviathan (heavy): slowest, but the largest warp reserve.
 *
 * `warpBurnSeconds` is how long a full warp charge lasts while holding the
 * plaque in Overdrive. `rechargePerSecond` is the charge recovered per second
 * while not burning in Flagship mode; hover and overdrive recover more slowly.
 */
export type StarshipId = 'vesper' | 'wayfarer' | 'leviathan';

export interface StarshipSpec {
  readonly id: StarshipId;
  /** Proper name, shown without translation. */
  readonly name: string;
  /** i18n key for the class label (light / medium / heavy). */
  readonly classKey: string;
  /** i18n key for the one-line tagline. */
  readonly taglineKey: string;
  /** i18n key for the longer description. */
  readonly descriptionKey: string;
  readonly accent: string;
  readonly palette: readonly string[];
  /** Fraction of light speed at full Flagship throttle. */
  readonly cruiseSpeedC: number;
  /** Multiple of light speed at full Overdrive throttle. */
  readonly warpSpeedC: number;
  /** Seconds of full warp burn from a full charge. */
  readonly warpBurnSeconds: number;
  /** Charge recovered per second while not burning (Flagship rate). */
  readonly rechargePerSecond: number;
  /** Fraction of the warp charge needed to engage Overdrive. */
  readonly overdriveThreshold: number;
  /** Fraction of the warp charge drained per second in Flagship mode. */
  readonly cruiseDrainPerSecond: number;
  /** Hover cruising fraction of light speed (no main-engine energy). */
  readonly hoverSpeedC: number;
  /** Game units per second at full Flagship throttle. */
  readonly gameCruiseSpeed: number;
  /** Game units per second at full Overdrive throttle. */
  readonly gameWarpSpeed: number;
  readonly gameHoverSpeed: number;
  /** Game units per second while not moving (prevents stalls). */
  readonly gameMinSpeed: number;
  /** Visual look controls for the flight model. */
  readonly turnRateDegPerSecond: number;
  readonly prompt: StarshipPrompt;
}

export interface StarshipPrompt {
  /** Shared style wrapper for the three-quarter beauty render. */
  readonly style: string;
  readonly subject: string;
  readonly negative: string;
  /** Wrapper for the clean side-elevation shot. */
  readonly sideStyle: string;
  readonly sideSubject: string;
  readonly sideNegative: string;
}

export const STARSHIP_PROMPT_STYLE =
  'Three-quarter beauty render of a single science-fiction starship, full ship visible and centered, soft studio lighting with a warm key light and cool rim light, rich material detail, slightly worn surface panels, clean silhouette readable at thumbnail size, on a transparent or pure black background, no star field, no planet, no nebula, no text, no logo, no watermark, no frame, no border, no people, no crew, no spacecraft other than this ship, no perspective distortion, game-ready ship-design illustrative render.';

export const STARSHIP_SIDE_STYLE =
  'Clean side elevation (exact profile) of a single science-fiction starship, nose pointing right, full ship visible, orthographic-looking flat side view, even neutral studio lighting, crisp readable silhouette, on a transparent or pure black background, no star field, no planet, no nebula, no text, no logo, no watermark, no frame, no border, no people, no crew, no spacecraft other than this ship.';

export const STARSHIP_NEGATIVE =
  'text, labels, captions, logo, watermark, signature, border, frame, star field, planet, nebula, explosion, space battle, crew, people, astronaut, second ship, fleet, perspective warp, blurry, low resolution, cartoon, flat vector, neon oversaturation, lens flare, cropped ship, cut-off engines, extra wings, asymmetric breakdown, lens distortion, duplicated ship';

export const STARSHIP_SIDE_NEGATIVE =
  'text, labels, captions, logo, watermark, signature, border, frame, three-quarter view, top-down view, star field, planet, nebula, explosion, crew, people, second ship, blurry, low resolution, cartoon, flat vector, neon oversaturation, crop, cut-off ship, asymmetric silhouette, duplicate ship';

export const STARSHIPS: readonly StarshipSpec[] = [
  {
    id: 'vesper',
    name: 'Vesper',
    classKey: 'starship.class.light',
    taglineKey: 'starship.vesper.tagline',
    descriptionKey: 'starship.vesper.description',
    accent: '#7fe3ff',
    palette: ['#e8f1ff', '#9fc4e8', '#3b6f9e', '#ffc56b'],
    cruiseSpeedC: 0.28,
    warpSpeedC: 32,
    warpBurnSeconds: 2.6,
    rechargePerSecond: 0.045,
    overdriveThreshold: 0.2,
    cruiseDrainPerSecond: 0.17,
    hoverSpeedC: 0.0002,
    gameCruiseSpeed: 1.2,
    gameWarpSpeed: 4.8,
    gameHoverSpeed: 0.25,
    gameMinSpeed: 0.04,
    turnRateDegPerSecond: 70,
    prompt: {
      style: STARSHIP_PROMPT_STYLE,
      subject:
        'Vesper, a light reconnaissance starship: a slender dart-shaped fuselage with a sharp nose, a pair of swept winglets, a compact glass canopy near the front, one glowing cyan-teal engine at the tail, pale ceramic-white hull with light blue-grey panels and a few amber accent stripes, small and agile, fast-looking, clean silhouette.',
      negative: `${STARSHIP_NEGATIVE}, bulky hull, heavy armor, multiple large engines, dark grim military gunship`,
      sideStyle: STARSHIP_SIDE_STYLE,
      sideSubject:
        'Exact side elevation of Vesper, a light reconnaissance starship: slim pointed fuselage, swept winglets, compact forward canopy, single cyan-teal tail engine, pale ceramic-white and blue-grey hull with amber accents, nose pointing right, clean silhouette.',
      sideNegative: `${STARSHIP_SIDE_NEGATIVE}, bulky hull, heavy armor, multiple large engines, dark grim military gunship`,
    },
  },
  {
    id: 'wayfarer',
    name: 'Wayfarer',
    classKey: 'starship.class.medium',
    taglineKey: 'starship.wayfarer.tagline',
    descriptionKey: 'starship.wayfarer.description',
    accent: '#ffc56b',
    palette: ['#f4efe2', '#c9b48a', '#3d4f6e', '#7fe3ff'],
    cruiseSpeedC: 0.22,
    warpSpeedC: 24,
    warpBurnSeconds: 3.5,
    rechargePerSecond: 0.03,
    overdriveThreshold: 0.22,
    cruiseDrainPerSecond: 0.11,
    hoverSpeedC: 0.00015,
    gameCruiseSpeed: 1,
    gameWarpSpeed: 4,
    gameHoverSpeed: 0.2,
    gameMinSpeed: 0.04,
    turnRateDegPerSecond: 52,
    prompt: {
      style: STARSHIP_PROMPT_STYLE,
      subject:
        'Wayfarer, a medium long-range explorer starship: a balanced wedge-shaped hull with a raised central bridge, a ring-shaped sensor array behind the cockpit, two side engine nacelles with warm white-amber exhausts, a layered cream-and-sand hull with slate-blue panels and subtle brass trim, sturdy but elegant, balanced silhouette.',
      negative: `${STARSHIP_NEGATIVE}, tiny scout, oversized battleship, heavy armor plating`,
      sideStyle: STARSHIP_SIDE_STYLE,
      sideSubject:
        'Exact side elevation of Wayfarer, a medium long-range explorer starship: balanced wedge hull, raised central bridge, ring sensor array behind the cockpit, two side engine nacelles, cream-and-sand hull with slate-blue panels and brass trim, nose pointing right.',
      sideNegative: `${STARSHIP_SIDE_NEGATIVE}, tiny scout, oversized battleship, heavy armor plating`,
    },
  },
  {
    id: 'leviathan',
    name: 'Leviathan',
    classKey: 'starship.class.heavy',
    taglineKey: 'starship.leviathan.tagline',
    descriptionKey: 'starship.leviathan.description',
    accent: '#ff9a6b',
    palette: ['#3a3f4b', '#8b6a4c', '#c9a06a', '#ff9a6b'],
    cruiseSpeedC: 0.16,
    warpSpeedC: 18,
    warpBurnSeconds: 4.6,
    rechargePerSecond: 0.022,
    overdriveThreshold: 0.25,
    cruiseDrainPerSecond: 0.07,
    hoverSpeedC: 0.0001,
    gameCruiseSpeed: 0.8,
    gameWarpSpeed: 3.2,
    gameHoverSpeed: 0.15,
    gameMinSpeed: 0.03,
    turnRateDegPerSecond: 38,
    prompt: {
      style: STARSHIP_PROMPT_STYLE,
      subject:
        'Leviathan, a heavy deep-space cruiser: a broad long hull with thick structural ribs, a wide bridge section, three large engine pods at the rear with deep orange-copper exhausts, layered industrial plating in gunmetal grey, dark bronze and warm copper accents, reinforced cargo bays, massive and dependable, heavy silhouette.',
      negative: `${STARSHIP_NEGATIVE}, tiny fighter, sleek racing hull, single small engine`,
      sideStyle: STARSHIP_SIDE_STYLE,
      sideSubject:
        'Exact side elevation of Leviathan, a heavy deep-space cruiser: broad long hull, thick structural ribs, wide bridge section, three large rear engine pods with copper-orange exhausts, gunmetal grey and bronze plating with warm copper accents, nose pointing right.',
      sideNegative: `${STARSHIP_SIDE_NEGATIVE}, tiny fighter, sleek racing hull, single small engine`,
    },
  },
] as const;

export const DEFAULT_STARSHIP_ID: StarshipId = 'wayfarer';

export function getStarship(id: StarshipId): StarshipSpec {
  const ship = STARSHIPS.find((item) => item.id === id);
  if (!ship) throw new Error(`Unknown starship: ${id}`);
  return ship;
}

export function isStarshipId(value: string | null | undefined): value is StarshipId {
  return value === 'vesper' || value === 'wayfarer' || value === 'leviathan';
}
