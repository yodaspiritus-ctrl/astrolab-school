/**
 * Canonical catalog for the Celestial Objects Compendium.
 *
 * Descriptions, highlights, and numeric facts for the Sun and planets live in
 * `src/data/bodies.ts` and `src/domain/facts.ts` (already localized on the four
 * interface languages). This file adds the parts that exist only for the art
 * pipeline: English AI-image prompts, output specifications, and deterministic
 * procedural recipes used by the code path.
 *
 * Complete Batch 1+2: Sun, eight planets, the Moon, and the nine deep-sky
 * objects. Body entries reuse the localized facts from `bodies.ts`/`facts.ts`;
 * deep-sky entries reuse the catalog in `deepSky.ts` and the English
 * descriptions from the locale files.
 */
import type { BodyId } from './bodies';

export type DeepSkyCatalogId =
  | 'm42'
  | 'm1'
  | 'm45'
  | 'm8'
  | 'm16'
  | 'm17'
  | 'm57'
  | 'm27'
  | 'm97';

export type CatalogObjectId = BodyId | DeepSkyCatalogId;

export type CatalogPromptStyle = 'equirectangular-map' | 'deep-sky-sprite';

/** Shared prompt wrapper that keeps every planet map in one visual family. */
export const EQUIRECTANGULAR_MAP_STYLE =
  'Flat rectangular equirectangular (2:1) surface map of a celestial body’s full sphere, 360 degrees of longitude and 180 degrees of latitude, north pole at the top and south pole at the bottom, left and right edges designed to wrap seamlessly, evenly lit with no baked terminator or cast shadows, no starfield or space background, rich natural color, extremely detailed, scientifically informed illustration, no globe and no perspective.';

/** Shared negative prompt for every equirectangular map. */
export const SHARED_NEGATIVE_PROMPT =
  'sphere, globe, circular disc, perspective view, black space background, stars, nebula, vignette, half-lit planet, dramatic side lighting, cast shadow, text, labels, captions, watermark, signature, border, frame, cartoon, flat vector, low resolution, blurred, seam line, duplicated feature at left or right edge, moons, spacecraft, people';

/** Shared prompt wrapper for the square deep-sky sprites (nebulae, cluster). */
export const DEEP_SKY_SPRITE_STYLE =
  'Square deep-space atlas sprite for a planetarium background: the object centered on a pure black background with a generous even margin, filling roughly 75–80% of the frame, soft luminous gas and dust with smooth fade to black at the edges, deep natural color with fine internal structure, delicate glow, no frame, no border, no telescope, no labels, no text, no watermark, scientifically informed but softly illustrative, designed for additive blending over a star field.';

/** Shared negative prompt for the square deep-sky sprites. */
export const SHARED_DEEP_SKY_NEGATIVE_PROMPT =
  'text, labels, captions, watermark, signature, border, frame, telescope, eyepiece, square crop of a larger scene, cartoon, flat vector, hard outline, neon oversaturation, lens flare, planets, moons, spacecraft, people, unrelated star field, tiny object in an empty frame, completely black frame, duplicate object';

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
const DEEP_SKY_OUTPUT_SPEC =
  'Master 2048 × 2048 px square sprite (sRGB) on a pure black background, object centered with an even margin; runtime derivative 1024 × 1024 px WebP for additive blending.';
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
  {
    id: 'moon',
    kindLabel: 'Natural satellite',
    location: 'Planetarium — Moon',
    prompt: {
      style: 'equirectangular-map',
      subject:
        'Unwrapped albedo map of the Moon covering the full 360 degrees of longitude, including both the familiar near side and the heavily cratered far side: bright feldspathic highlands, dark grey basaltic maria concentrated on the near side, dense overlapping impact craters with bright rims and ejecta rays (including Tycho and Copernicus), the huge South Pole–Aitken basin on the far side, subtle warm-grey and blue-grey color differences; no atmosphere, no clouds, no oceans, no color saturation and no Earth in the background.',
      output: OUTPUT_SPEC,
      negativeExtra:
        'Earth continents, atmosphere, clouds, oceans, color tint, only one hemisphere, Earth in background, star field, glowing lava',
    },
    recipe: {
      maps: 'Albedo (sRGB) for the full sphere + optional height/bump map for crater relief; equirectangular.',
      geometryMaterial:
        'Sphere radius 0.18 scene units, MeshStandardMaterial roughness 0.97, metalness 0; rotation driven by the catalog period; no atmosphere shell.',
      palette: ['#dedbd4', '#b8b4ad', '#8a8782', '#5a5754', '#f0eee8'],
      layers: [
        'Light grey highlands base with low-frequency albedo variation.',
        'Dark basalt maria as soft-edged patches concentrated on the near side.',
        'Dense crater field with bright rims and a few bright ejecta-ray systems (Tycho, Copernicus), wrapped across the longitude seam.',
        'South Pole–Aitken basin and heavily cratered far-side terrain.',
        'Optional bump/height map from crater depth and basin relief.',
      ],
      animation: 'Catalog axial rotation only; the Moon is tidally locked in the app; no texture animation.',
      performance:
        'One 2048 × 1024 albedo map at runtime; optional 1024 × 512 bump only for close views; no atmosphere pass.',
      fallback: 'Existing CC BY 4.0 texture `assets/textures/moon.jpg`.',
    },
  },
  {
    id: 'm42',
    kindLabel: 'Emission nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Orion Nebula (M42): a luminous stellar nursery with a bright compact core and soft diagonal wings, turquoise-cyan and pale green-white emission around the heart, pink-magenta hydrogen clouds billowing outward, blue-violet reflection haze, a few dark dust lanes near the core, and a smooth fade into black; centered, no stars in front of the cloud.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'hard core, black hole, only one color, stars covering the cloud, sharp cutout',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime) generated procedurally in Canvas or shader; black transparent background.',
      geometryMaterial:
        'THREE.Sprite billboard on the deep-sky shell (159–175 units), additive blending, depthWrite false, depthTest true, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#7ff0d6', '#ff9ad1', '#b6c8ff', '#ffffff', '#102a44'],
      layers: [
        'Large faint teal-blue haze blobs forming the outer wings.',
        'Pink-magenta emission clouds layered around the centre.',
        'Bright pale green-white core with a few tiny hot-star glints.',
        'A subtle dark dust lane crossing near the core.',
        'Soft additive falloff to transparent black at the sprite edge.',
      ],
      animation:
        'No rotation; slow brightness shimmer (~0.32 rad/s with a per-object phase); hover/pin boosts opacity in the app; pauses with motion and under reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry or post-processing.',
      fallback:
        'Existing procedural sprite `m42` in `src/scene/deepSkyObjects.ts` (seed 4201).',
    },
  },
  {
    id: 'm1',
    kindLabel: 'Supernova remnant',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Crab Nebula (M1): a ragged oval supernova remnant, a dense web of orange, red and amber filaments surrounding a bluish-white synchrotron interior, fine wispy threads around the rim, a soft outer haze and no smooth ring; centered on black with a smooth fade.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'perfectly smooth ring, only blue, missing orange filaments, clean geometric oval',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#ff8a5c', '#ffcf7a', '#8fd0ff', '#ffffff', '#3b1a10'],
      layers: [
        'Soft blue-white interior glow with a slightly brighter centre.',
        'Warm orange-red filament network drawn as many small soft streaks and blobs.',
        'Yellow-amber hot spots near the inner rim.',
        'Faint outer halo and irregular ragged edge.',
        'Additive falloff to transparent black.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m1` in `src/scene/deepSkyObjects.ts` (seed 1101).',
    },
  },
  {
    id: 'm45',
    kindLabel: 'Open star cluster',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Pleiades (M45): a young open star cluster with roughly 14 bright blue-white stars in a loose dipper-like grouping, each with a tiny soft core, embedded in delicate blue reflection wisps and faint silky haze; only the cluster stars appear, with black space between them and an even margin.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'dense Milky Way star field, bright nebulosity covering all stars, more than 20 bright stars, colored stars, sharp diffraction spikes',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#bcd7ff', '#dbe8ff', '#8fb8ff', '#ffffff', '#233a66'],
      layers: [
        'Faint blue reflection haze built from soft overlapping blobs.',
        'Delicate wispy streaks around the brightest stars.',
        'About 14 bright blue-white stellar cores with small halos, loosely arranged like a tiny dipper.',
        'Black gaps between the stars and a smooth falloff to black at the edge.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m45` in `src/scene/deepSkyObjects.ts` (seed 4501).',
    },
  },
  {
    id: 'm8',
    kindLabel: 'Emission nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Lagoon Nebula (M8): a broad pink-magenta emission nebula split by a dark diagonal dust lane, a bright compact central core, teal-blue fringes and soft tendrils, expansive glowing gas filling most of the frame, smooth fade into black.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'no dark dust lane, uniform pink blob, blue sky, hard cutout shape',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#ff7ab8', '#ff9ad1', '#7fd7ff', '#ffffff', '#3a1030'],
      layers: [
        'Large pale pink outer emission clouds.',
        'Brighter magenta hydrogen regions around the centre.',
        'A dark diagonal dust lane cutting through the glow.',
        'Teal-blue edge wisps and a bright compact core.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m8` in `src/scene/deepSkyObjects.ts` (seed 8011).',
    },
  },
  {
    id: 'm16',
    kindLabel: 'Emission nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Eagle Nebula (M16): a green-teal emission cloud with tall dark dust columns rising near the centre, warm red-orange rims along the pillars, pink-red surrounding gas, a bright star-forming core and soft wispy edges fading into black.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'tall pillars missing, only smooth cloud, green stars, hard cutout',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#9be08a', '#ff9b7a', '#ffd28a', '#ffffff', '#243a1c'],
      layers: [
        'Green-teal base emission clouds.',
        'Warm red-orange glowing rims around the central region.',
        'Three dark, soft-edged dust pillars rising through the centre with backlit edges.',
        'Bright small star-forming knots and a smooth outer fade.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m16` in `src/scene/deepSkyObjects.ts` (seed 1601).',
    },
  },
  {
    id: 'm17',
    kindLabel: 'Emission nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Omega Nebula (M17): a bright red-orange emission nebula with a curved swan or omega silhouette, a luminous central bar, teal outer fringes, dark dust bays and soft glowing gas fading into black; centred with an even margin.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'circular ring, no swan shape, no dark dust, uniform red blob',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#ff8f7a', '#ffb37a', '#7fd7ff', '#ffffff', '#3a1a12'],
      layers: [
        'Warm red-orange outer gas clouds.',
        'Brighter orange-yellow curved central bar.',
        'Teal-blue edge fringes and dark dust bays.',
        'Soft wispy tendrils and additive falloff to black.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m17` in `src/scene/deepSkyObjects.ts` (seed 1701).',
    },
  },
  {
    id: 'm57',
    kindLabel: 'Planetary nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Ring Nebula (M57): a small elliptical smoke-ring nebula, blue-green inner ring with a red-orange outer rim, a darker hollow centre containing a tiny white dwarf, a very faint outer halo and soft outer fade into black; no solid fill in the middle.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'filled bright centre, hard ring outline, spherical 3D ball, solid disc',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#8fe3ff', '#b7ffb0', '#ff9a8a', '#ffffff', '#16344a'],
      layers: [
        'Faint large outer halo.',
        'Elliptical ring gradient: dark centre, blue-green inner ring, red-orange outer rim.',
        'Subtle brightness variation around the ring.',
        'Tiny white-dwarf core glow in the dark centre.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m57` in `src/scene/deepSkyObjects.ts` (seed 5701).',
    },
  },
  {
    id: 'm27',
    kindLabel: 'Planetary nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Dumbbell Nebula (M27): a two-lobed apple-core or dumbbell-shaped nebula, turquoise-green inner lobes, orange-red outer rims, faint extended wings, a tiny central white dwarf and soft outer glow fading smoothly into black.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'round single blob, no twin lobes, bright uniform centre, hard outline',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#8fe6c0', '#ffb07a', '#6fb7ff', '#ffffff', '#173b33'],
      layers: [
        'Faint outer oval haze and wings.',
        'Two bright overlapping lobes (apple-core/dumbbell silhouette) in turquoise-green.',
        'Warm orange-red outer rims along the lobes.',
        'Small white-dwarf core and soft additive edge.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m27` in `src/scene/deepSkyObjects.ts` (seed 2701).',
    },
  },
  {
    id: 'm97',
    kindLabel: 'Planetary nebula',
    location: 'Planetarium — deep-sky layer',
    prompt: {
      style: 'deep-sky-sprite',
      subject:
        'Owl Nebula (M97): a round faint planetary nebula, soft teal-blue-green bubble with two dark circular hollows like owl eyes, subtle brightness variation around the rim, a tiny central white dwarf and a faint outer halo fading smoothly into black.',
      output: DEEP_SKY_OUTPUT_SPEC,
      negativeExtra:
        'filled centre, no dark eyes, sharp hard ring, blue planet, crisp cutout',
    },
    recipe: {
      maps: 'Square additive sprite texture (1024 × 1024 runtime), procedural Canvas/shader.',
      geometryMaterial:
        'THREE.Sprite billboard, additive blending, depthWrite false, toneMapped false; opacity shimmer 0.88–1.0.',
      palette: ['#8fe3d0', '#7fb8ff', '#ffd08a', '#ffffff', '#163a44'],
      layers: [
        'Soft circular outer halo.',
        'Teal-blue-green bubble with a gentle rim gradient.',
        'Two dark circular hollows offset left and right of centre (owl eyes).',
        'Small white-dwarf central glow and smooth additive fade.',
      ],
      animation: 'Slow brightness shimmer; pauses with motion and reduced motion.',
      performance: 'One 1024 × 1024 sprite texture; no extra geometry.',
      fallback:
        'Existing procedural sprite `m97` in `src/scene/deepSkyObjects.ts` (seed 9701).',
    },
  },
] as const;

export const CELESTIAL_CATALOG_IDS: readonly CatalogObjectId[] = CELESTIAL_CATALOG.map(
  (entry) => entry.id,
);

const DEEP_SKY_IDS = new Set<string>([
  'm42',
  'm1',
  'm45',
  'm8',
  'm16',
  'm17',
  'm57',
  'm27',
  'm97',
]);

export function isDeepSkyCatalogId(id: CatalogObjectId): id is DeepSkyCatalogId {
  return DEEP_SKY_IDS.has(id);
}

export function isCatalogObjectId(value: string): value is CatalogObjectId {
  return (CELESTIAL_CATALOG_IDS as readonly string[]).includes(value);
}

export function getCatalogEntry(id: CatalogObjectId): CelestialCatalogEntry {
  const entry = CELESTIAL_CATALOG.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown compendium object: ${id}`);
  return entry;
}

/** A copy-ready prompt: shared wrapper + object subject + output specification. */
export function getFullPrompt(entry: CelestialCatalogEntry): string {
  return [
    entry.prompt.style === 'deep-sky-sprite'
      ? DEEP_SKY_SPRITE_STYLE
      : EQUIRECTANGULAR_MAP_STYLE,
    '',
    `Subject: ${entry.prompt.subject}`,
    '',
    `Output: ${entry.prompt.output}`,
  ].join('\n');
}

/** Shared negative prompt plus any object-specific exclusions. */
export function getNegativePrompt(entry: CelestialCatalogEntry): string {
  const shared =
    entry.prompt.style === 'deep-sky-sprite'
      ? SHARED_DEEP_SKY_NEGATIVE_PROMPT
      : SHARED_NEGATIVE_PROMPT;
  return entry.prompt.negativeExtra
    ? `${shared}, ${entry.prompt.negativeExtra}`
    : shared;
}

/** Stable master/runtime file names used by the agent hand-off prompts. */
export function getAssetFileNames(entry: CelestialCatalogEntry): {
  readonly master: string;
  readonly runtime: string;
  readonly prefix: string;
} {
  if (entry.prompt.style === 'deep-sky-sprite') {
    const prefix = `${entry.id}-sprite`;
    return {
      prefix,
      master: `${prefix}-master-2048x2048.png`,
      runtime: `${prefix}-runtime-1024x1024.webp`,
    };
  }
  const prefix = entry.id === 'sun' ? 'sun-photosphere' : `${entry.id}-albedo`;
  return {
    prefix,
    master: `${prefix}-master-4096x2048.png`,
    runtime: `${prefix}-runtime-2048x1024.webp`,
  };
}
