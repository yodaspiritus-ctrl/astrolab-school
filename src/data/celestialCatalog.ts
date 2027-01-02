/**
 * Canonical catalog for the Celestial Objects Compendium.
 *
 * Descriptions, highlights, and numeric facts for the Sun and planets live in
 * `src/data/bodies.ts` and `src/domain/facts.ts` (already localized on the four
 * interface languages). This file adds the parts that exist only for the art
 * pipeline: English AI-image prompts, output specifications, and deterministic
 * procedural recipes used by the code path.
 *
 * Batch 1: Sun + eight planets. Batch 2 (Moon and deep-sky objects) will be
 * appended here through the same schema.
 */
import type { BodyId } from './bodies';

export type CatalogObjectId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export type CatalogPromptStyle = 'equirectangular-map';

/** Shared prompt wrapper that keeps every planet map in one visual family. */
export const EQUIRECTANGULAR_MAP_STYLE =
  'Flat rectangular equirectangular (2:1) surface map of a celestial body’s full sphere, 360 degrees of longitude and 180 degrees of latitude, north pole at the top and south pole at the bottom, left and right edges designed to wrap seamlessly, evenly lit with no baked terminator or cast shadows, no starfield or space background, rich natural color, extremely detailed, scientifically informed illustration, no globe and no perspective.';

/** Shared negative prompt for every equirectangular map. */
export const SHARED_NEGATIVE_PROMPT =
  'sphere, globe, circular disc, perspective view, black space background, stars, nebula, vignette, half-lit planet, dramatic side lighting, cast shadow, text, labels, captions, watermark, signature, border, frame, cartoon, flat vector, low resolution, blurred, seam line, duplicated feature at left or right edge, moons, spacecraft, people';

export interface CelestialObjectPrompt {
  readonly style: CatalogPromptStyle;
  readonly subject: string;
  readonly output: string;
  readonly negativeExtra?: string;
}

export interface CelestialObjectRecipe {
  readonly maps: string;
  readonly geometryMaterial: string;
  readonly palette: readonly string[];
  readonly layers: readonly string[];
  readonly animation: string;
  readonly performance: string;
  readonly fallback: string;
}

export interface CelestialCatalogEntry {
  readonly id: CatalogObjectId;
  readonly kindLabel: string;
  readonly location: string;
  readonly prompt: CelestialObjectPrompt;
  readonly recipe: CelestialObjectRecipe;
}

const OUTPUT_SPEC =
  'Master 4096 × 2048 px equirectangular map (2:1, sRGB); runtime derivative 2048 × 1024 px WebP. No alpha channel for the surface map.';
const STANDARD_MATERIAL =
  'UV SphereGeometry (48 × 32 segments), MeshStandardMaterial with roughness 0.92 and metalness 0; rotation driven by the catalog rotation period.';
const STANDARD_PERFORMANCE =
  'One 2048 × 1024 sRGB albedo texture at runtime; no displacement or realtime normal-map animation; share one material per object.';

export const CELESTIAL_CATALOG: readonly CelestialCatalogEntry[] = [
  {
    id: 'sun',
    kindLabel: 'G-type main-sequence star',
    location: 'Planetarium — Sun',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Full-surface photosphere map of the Sun: fine boiled-rice granulation across the entire disc, slowly varying bright faculae, a few modest sunspot groups on the equatorial and mid-latitude belts, warm yellow-white to amber-orange plasma with subtle darker convection lanes between bright granules; no corona, no prominences, no solar flare, no black space and no visible limb; natural high-detail color with bright active regions and quiet darker areas.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'corona, prominences, solar flare, black space, eclipse, limb glow, orange photo filter, dark spots covering the whole surface',
    },
    recipe: {
      maps: 'Equirectangular photosphere albedo (sRGB); optional procedural granulation overlay in a shader.',
      geometryMaterial:
        'Sphere radius 2.3 scene units, MeshBasicMaterial (self-luminous) with the photosphere map; additive procedural corona sprite behind the disc.',
      palette: ['#fff3cf', '#ffd27a', '#ffab3d', '#ff7a1f', '#c94a10'],
      layers: [
        'Base warm yellow-white gradient with subtle latitude variation.',
        'Fine granulation: tileable value noise at three octaves, warped slowly in UV.',
        'Larger convection cells: low-frequency noise blending bright and dark plasma.',
        'Faculae: soft bright patches clustered near active latitudes.',
        'A few sunspot groups: dark umbra cores with softer penumbra rings.',
        'Limb darkening in the shader using view-angle falloff; keep the map itself evenly lit.',
      ],
      animation:
        'Slow differential rotation driven by the catalog rotation period; subtle UV shimmer of the granulation (paused with the motion control and under reduced motion). Corona pulse at ±1–2% only.',
      performance:
        'One 2048 × 1024 photosphere map plus a small procedural corona sprite; no extra lighting pass; keep shader noise to three octaves.',
      fallback: 'Existing CC BY 4.0 texture `assets/textures/sun.jpg` with the current procedural sun glow.',
    },
  },
  {
    id: 'mercury',
    kindLabel: 'Terrestrial planet',
    location: 'Planetarium — Mercury',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped albedo map of Mercury’s heavily cratered, airless rocky surface: dense impact craters from tiny pits to large basins with bright ejecta rays, smooth volcanic plains, subtle lobate scarps, warm neutral greys with faint bluish-grey fresh ejecta; no clouds, no atmosphere, no surface water and no exaggerated color saturation; craters and ray systems distributed over the full sphere.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'clouds, atmosphere halo, blue oceans, vegetation, rivers, glowing lava, rings, moons, atmospheric haze',
    },
    recipe: {
      maps: 'Albedo (sRGB) + optional roughness map; crater relief suggested in albedo, no realtime displacement.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#b8b1a7', '#948d84', '#6b645c', '#d8d2c6', '#3e3934'],
      layers: [
        'Warm-grey base with low-frequency albedo variation.',
        'Crater field: seeded circles and ellipses with dark floors and bright rims, wrapped across the longitude seam.',
        'Bright ejecta rays around 4–6 young craters.',
        'Smooth plains patches at mid-latitudes; subtle lobate scarps as thin curved highlights.',
        'Very sparse small pits; keep the contrast lower near the poles.',
      ],
      animation: 'Only the catalog axial rotation; no texture animation.',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/mercury.jpg`.',
    },
  },
  {
    id: 'venus',
    kindLabel: 'Terrestrial planet',
    location: 'Planetarium — Venus',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-deck map of Venus: thick pale yellow, cream and ochre sulfuric-acid clouds, long east–west zonal streaks stretched around the full longitude, gentle chevron-shaped wave patterns near the equator, soft polar vortices and subtle darker ochre bands; no solid surface visible, no craters, no blue sky, no dark night side and no labels.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'continents, oceans, craters, blue sky, Earth-like clouds, sharp hurricane spiral, night side, solid surface relief',
    },
    recipe: {
      maps: 'Albedo (sRGB); optional low-contrast roughness variation for the cloud tops.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#f4e4b8', '#e8c983', '#d2a05a', '#b9803c', '#fff4d6'],
      layers: [
        'Pale cream-gold base with subtle equator-to-pole tint.',
        'Long zonal bands: noise stretched strongly along longitude.',
        'Chevron waves around the equator curving gently toward the poles.',
        'Soft polar cloud swirls and darker ochre streaks.',
        'Keep the contrast low: the thick cloud deck hides all surface relief.',
      ],
      animation:
        'Slow retrograde atmospheric rotation; the albedo bands may drift 1–2° per second relative to the mesh at most (paused with motion).',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/venus.jpg`.',
    },
  },
  {
    id: 'earth',
    kindLabel: 'Terrestrial planet',
    location: 'Planetarium — Earth',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-free albedo map of Earth: deep blue oceans with subtle depth variation, realistic-looking continents (Africa, Europe, Asia, the Americas, Australia, Antarctica) with green forests, tawny deserts, brown-grey mountains, bright white polar ice; no political borders, no city lights, no text and no baked clouds — clouds will be rendered on a separate layer.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'baked clouds, night lights, political borders, country names, duplicate continents, imaginary geography, glowing oceans, atmosphere ring, moons',
    },
    recipe: {
      maps: 'Albedo (sRGB) + optional separate cloud-alpha map and ocean roughness map; cloud layer 2048 × 1024 alpha.',
      geometryMaterial:
        'Sphere radius 0.5, MeshStandardMaterial with roughness map (oceans ~0.35, land ~0.9); optional thin cloud shell and atmospheric rim shader.',
      palette: ['#123a6b', '#1d5fa6', '#2e7cc4', '#2f6b3a', '#6f8f45', '#a98a5c', '#c7a26a', '#f3f7ff'],
      layers: [
        'Latitude-aware ocean base with lighter shelf water around continents.',
        'Continent mask from multi-octave noise (or a hand-authored coastline mask) with a thresholded land fill.',
        'Biome coloring by latitude and elevation: forests, grasslands, deserts, mountain greys.',
        'Ice caps and high-latitude snow; small mountain snow caps.',
        'Separate optional cloud layer: translucent white noise swirls drifting slowly eastward.',
        'Ocean specular highlight via roughness map and a subtle Fresnel atmosphere rim in the shader.',
      ],
      animation:
        'Rotation driven by Earth’s catalog period; optional cloud layer drifts slowly relative to the surface; rim and clouds pause under reduced motion.',
      performance:
        'Albedo 2048 × 1024; optional cloud alpha map 2048 × 1024 and roughness 2048 × 1024 only when the enhancement is active; avoid extra post-processing.',
      fallback: 'Existing CC BY 4.0 texture `assets/textures/earth.jpg`.',
    },
  },
  {
    id: 'mars',
    kindLabel: 'Terrestrial planet',
    location: 'Planetarium — Mars',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped albedo map of Mars: rust-red, ochre and butterscotch dust plains, dark basaltic regions like Syrtis Major, ancient river valleys and canyon systems, great shield volcanoes including Olympus Mons and the Tharsis rise, bright dusty basins, thin whitish water-ice polar caps and frost at both poles; no oceans, no vegetation, no artificial canals and no clouds.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'oceans, blue lakes, vegetation, cities, artificial canals, thick clouds, rings, moons, Earth-like continents',
    },
    recipe: {
      maps: 'Albedo (sRGB) + optional height/bump map for relief; equirectangular.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#c65a34', '#d97b4b', '#9a3f2b', '#6b3a2d', '#e7b58b', '#f4efe6'],
      layers: [
        'Rust-red to butterscotch base with low-frequency dust variation.',
        'Dark basaltic regions as large soft albedo patches.',
        'Long canyon system (Valles Marineris) and river valleys as darker curved lines.',
        'Shield volcanoes via subtle bright/dark cones and summit caldera highlights.',
        'Bright water-ice polar caps and frost edges; optional raised-relief bump map.',
      ],
      animation: 'Catalog axial rotation only; no texture animation.',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/mars.jpg`.',
    },
  },
  {
    id: 'jupiter',
    kindLabel: 'Gas giant',
    location: 'Planetarium — Jupiter',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-top map of Jupiter: alternating cream, tan, caramel, rust and white zonal belts and zones stretching horizontally around the full longitude, turbulent eddies, festoons and curling shear waves at belt–zone boundaries, the Great Red Spot as a large salmon-rust oval storm with a pale rim and spiralling cloud structure in the southern hemisphere, a few smaller white ovals and dark barges; no solid surface, no rings, no moons and no stars.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'solid ground, continents, oceans, extra rings, moons, straight geometric stripes without turbulence, multiple red spots larger than the Great Red Spot',
    },
    recipe: {
      maps: 'Albedo (sRGB); optional fine normal map for cloud relief when zoomed in.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#f2e3c8', '#d9b98c', '#b78458', '#8a5336', '#b65a3d', '#fff3dd'],
      layers: [
        'Latitudinal belt/zone base from a sum of smoothly placed bands.',
        'Domain-warped fBm turbulence along each belt; curl eddies at the boundaries.',
        'Great Red Spot: salmon-rust oval with a pale rim and a spiralling inner swirl.',
        'Smaller white ovals and dark barges; subtle blue-grey polar haze.',
        'Do not paint a solid surface: the belt colors are cloud tops only.',
      ],
      animation:
        'Fast axial rotation; optionally drift turbulence slowly in longitude to suggest differential winds (paused with motion).',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/jupiter.jpg`.',
    },
  },
  {
    id: 'saturn',
    kindLabel: 'Gas giant',
    location: 'Planetarium — Saturn',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-top map of Saturn: soft pale gold, cream, butterscotch and honey bands, subtler and hazier than Jupiter, gentle horizontal streaks, a faint bluish-grey northern hexagon hint near the pole; no Great Red Spot, no solid surface, no rings inside this map, no moons and no stars; smooth high-detail atmosphere.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'rings in the map, Great Red Spot, sharp vortices, solid surface, strong saturated bands, moons, bright neon colors',
    },
    recipe: {
      maps: 'Albedo (sRGB) for the planet; separate procedural ring texture (radial strip, 2048 × 64 or 1024 × 1024, transparent) for the ring geometry.',
      geometryMaterial:
        'Sphere radius 1.1 with the same standard material; separate ring geometry from inner radius 1.25 to outer radius 2.3 scene units, tilted 26.7° and mapped radially.',
      palette: ['#efe0b5', '#d8c08c', '#bfa46e', '#f5ecd0', '#8f7a55', '#b9a17a', '#f0e5cc'],
      layers: [
        'Pale honey base with low-contrast zonal bands.',
        'Soft turbulence and hazy blending; much lower contrast than Jupiter.',
        'Subtle bluish-grey polar hood with a faint hexagon waveform near the north pole.',
        'Ring layer: concentric light/dark bands, Cassini division gap, gentle transparency falloff at the inner and outer edges.',
      ],
      animation:
        'Axial rotation; optional very slow drift of the ring plane shimmer highlighting; no aggressive storm animation.',
      performance:
        'One 2048 × 1024 planet map + one small radial ring texture; ring uses a single transparent mesh with alphaTest; no extra lighting.',
      fallback: 'Existing CC BY 4.0 textures `assets/textures/saturn.jpg` and `assets/textures/saturn-ring.png`.',
    },
  },
  {
    id: 'uranus',
    kindLabel: 'Ice giant',
    location: 'Planetarium — Uranus',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-top map of Uranus: extremely smooth pale cyan and aquamarine haze, very low-contrast horizontal banding, a subtle brighter polar hood, faint methane-ice wisps, almost featureless disc; no strong storms, no Great Red Spot, no rings in the map, no moons and no text.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'strong bands, large storms, Earth-like clouds, solid surface, deep navy blue, bright rings, moons, heavy texture contrast',
    },
    recipe: {
      maps: 'Albedo (sRGB); optional very subtle roughness variation.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#d6f1f3', '#b9e4e8', '#93cdd6', '#e9fbfb', '#7fb6c4'],
      layers: [
        'Pale cyan base with a slow pole-to-equator gradient.',
        'Very low-contrast stretched band noise; keep most of the map smooth.',
        'Brighter polar hood on the hemisphere tipped toward the Sun by the 97.8° tilt.',
        'A few faint lighter methane wisps; no sharp storms.',
      ],
      animation: 'Catalog rotation only; optional faint haze drift (paused with motion).',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/uranus.jpg`.',
    },
  },
  {
    id: 'neptune',
    kindLabel: 'Ice giant',
    location: 'Planetarium — Neptune',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped cloud-top map of Neptune: rich cobalt and ultramarine blue, deep azure base with lighter cyan-white methane cirrus streaks and feathery bands, a darker Great Dark Spot oval in the southern hemisphere, subtle fast-moving bright cloud streaks; no rings, no moons, no solid surface and no text.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'green, purple, Earth-like continents, solid surface, strong stripes, sharp bright rings, moons, glowing neon, warm orange clouds',
    },
    recipe: {
      maps: 'Albedo (sRGB); optional roughness variation for cloud tops.',
      geometryMaterial: STANDARD_MATERIAL,
      palette: ['#1f3fa3', '#2b55c9', '#4f7be8', '#9fc0ff', '#cfe1ff', '#0f1f5c'],
      layers: [
        'Deep azure base with subtle equatorial brightening.',
        'Low-contrast zonal bands from stretched noise.',
        'Great Dark Spot: a darker oval in the southern hemisphere with a soft edge.',
        'Bright cyan-white methane cirrus streaks and feathery wisps.',
        'Keep colors in the blue family; no green or purple cast.',
      ],
      animation: 'Fast catalog rotation; optional slow drift of the cirrus streaks (paused with motion).',
      performance: STANDARD_PERFORMANCE,
      fallback: 'Existing CC BY 4.0 texture `assets/textures/neptune.jpg`.',
    },
  },
] as const;

export const CELESTIAL_CATALOG_IDS: readonly CatalogObjectId[] = CELESTIAL_CATALOG.map(
  (entry) => entry.id,
);

export function getCatalogEntry(id: CatalogObjectId): CelestialCatalogEntry {
  const entry = CELESTIAL_CATALOG.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown compendium object: ${id}`);
  return entry;
}

/** A copy-ready prompt: shared wrapper + object subject + output specification. */
export function getFullPrompt(entry: CelestialCatalogEntry): string {
  return [
    EQUIRECTANGULAR_MAP_STYLE,
    '',
    `Subject: ${entry.prompt.subject}`,
    '',
    `Output: ${entry.prompt.output}`,
  ].join('\n');
}

/** Shared negative prompt plus any object-specific exclusions. */
export function getNegativePrompt(entry: CelestialCatalogEntry): string {
  return entry.prompt.negativeExtra
    ? `${SHARED_NEGATIVE_PROMPT}, ${entry.prompt.negativeExtra}`
    : SHARED_NEGATIVE_PROMPT;
}

/** Guard used by tests and generators: every catalog id must be a known body. */
export function asBodyId(id: CatalogObjectId): BodyId {
  return id;
}
