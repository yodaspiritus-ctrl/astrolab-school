# Object Visual Prompt Guide

This guide covers how AstroLab School asks image models for celestial-object
assets, and how those assets enter the codebase. The per-object prompts live in
[`src/data/celestialCatalog.ts`](../src/data/celestialCatalog.ts) and are rendered
into [`CELESTIAL_OBJECTS.md`](CELESTIAL_OBJECTS.md); do not edit prompts in the
Markdown by hand.

## Standalone visual prompts (no repository access)

[`OBJECT_VISUAL_PROMPTS.md`](OBJECT_VISUAL_PROMPTS.md) is the copy-paste file
for image-generation models. It does not mention GitHub, branches, or a local
working folder: each object has its exact master and runtime size, file names,
image prompt, negative prompt, and palette hint. Use it when the visual model
only needs the picture, not a coding agent.

## Agent hand-off (one prompt per object, two variants)

To delegate an object to an AI agent, open
[`OBJECT_AGENT_PROMPTS.md`](OBJECT_AGENT_PROMPTS.md) and pick the variant that
matches how the agent is run:

- **Local** — [`agent-prompts/local/<id>.md`](agent-prompts/local/) for an
  agent opened in your local checkout with access to this working folder. It
  reads files from disk, saves everything on disk, and never touches git.
- **GitHub** — [`agent-prompts/github/<id>.md`](agent-prompts/github/) for a
  cloud agent that clones the public/private repository, works on its own
  `art/<id>` branch, commits, pushes, and opens a pull request against `main`
  (without merging). It must not embed or print tokens or credentials.

Each block is self-contained: it names the object and then tells the agent to
read the object's entry in this compendium, the style guide, and the catalog,
so the full style text and description live in one place. The prompt works with
image-capable and code-capable agents: if the agent lacks an image-generation
tool it must render the procedural recipe with code instead of stopping. It
writes the master, `manifest.json`, and `report.md` under
`art-source/objects/<id>/` and only the runtime asset under
`assets/objects/<id>/`, then stops.

## Goal

Two visual layers, one catalog:

1. **Code path (always available).** Deterministic procedural maps and materials
   described by each object's “Procedural recipe (code)”. The app must look
   complete with no AI images.
2. **AI path (optional upgrade).** High-detail maps generated from the prompt
   below, loaded through an asset manifest. A missing or rejected image simply
   leaves the procedural layer in place.

## Formats

| Object class | Target asset | Master size | Runtime asset |
|---|---|---|---|
| Sun, planets, and Moon | Flat 2:1 equirectangular surface map, full 360° × 180°, seamless left/right, north pole at the top | 4096 × 2048 px | 2048 × 1024 WebP |
| Sun corona (optional) | Soft square sprite on transparent/black | 1024 × 1024 px | 512 × 512 WebP |
| Deep-sky objects | Soft square sprite on a pure black background, centered, additive in the app | 2048 × 2048 px | 1024 × 1024 WebP |
| Ships (Stage 2) | Three-quarter beauty render plus a clean side profile on transparent/black; prompts are in [`STARSHIPS.md`](STARSHIPS.md) | 2048 × 2048 px | WebP + SVG emblem |

Equirectangular maps are **flat rectangular texture maps**, not pictures of a
sphere: no black space, no terminator, no vignette, no moons or rings painted
into the surface. Planets with rings get a separate ring texture.

## Shared style

The style wrapper for Batch 1 is `EQUIRECTANGULAR_MAP_STYLE` in the catalog:

> Flat rectangular equirectangular (2:1) surface map of a celestial body’s full
> sphere, 360 degrees of longitude and 180 degrees of latitude, north pole at the
> top and south pole at the bottom, left and right edges designed to wrap
> seamlessly, evenly lit with no baked terminator or cast shadows, no starfield
> or space background, rich natural color, extremely detailed, scientifically
> informed illustration, no globe and no perspective.

Each object adds a “Subject” paragraph with its distinguishing science and
colors, then an output line with size and aspect ratio.

## Negative prompt

`SHARED_NEGATIVE_PROMPT` excludes globes, black backgrounds, terminator lighting,
labels/watermarks, cartoon/vector styling, seams, and unrelated objects. Each
object can add exclusions such as “oceans on Mars”, “rings in Saturn’s surface
map”, or “Green or purple cast on Neptune”.

## Prompt-writing rules

- Describe the **surface or cloud tops**, not a full scene: no “planet in space”,
  no starfield, no lens flare, no spacecraft.
- Keep the real scale/color relationships: Mercury is grey and cratered, Venus
  is a cloud-covered cream-gold world, Mars is rust and butterscotch, Jupiter
  has belts and the Great Red Spot, Saturn is hazier and paler, Uranus is a
  smooth pale cyan ice giant, Neptune is deep cobalt with faint cirrus.
- Do not invent named features, missions, or moons. Where a map is
  illustrative (for example Earth’s continent placement from a diffusion
  model), label the asset as illustrative and keep the existing real NASA/CC
  texture as the default until it is reviewed.
- Keep the subject paragraph stable and readable; test one variable at a time
  (detail, color, or a specific feature) and record the version.
- Image text is always excluded; all labels are rendered by the app.

## File naming and manifest

Masters live **outside the Vite public folder** under
`art-source/objects/<id>/` (not shipped to the browser); only the runtime
derivative goes under `assets/objects/<id>/`. The generated agent prompts use
these exact names:

```
art-source/objects/sun/sun-photosphere-master-4096x2048.png
assets/objects/sun/sun-photosphere-runtime-2048x1024.webp
art-source/objects/jupiter/jupiter-albedo-master-4096x2048.png
assets/objects/jupiter/jupiter-albedo-runtime-2048x1024.webp
art-source/objects/moon/moon-albedo-master-4096x2048.png
art-source/objects/m42/m42-sprite-master-2048x2048.png
assets/objects/m42/m42-sprite-runtime-1024x1024.webp
art-source/objects/<id>/manifest.json
art-source/objects/<id>/report.md
```

Each manifest records the asset type, source (`procedural`, `ai`, or
`existing-cc`), model/tool and version, the exact prompt and seed, generation
date, license, reviewer, and runtime path, with repository-relative paths for
the master and runtime files. AI images are not added to the repo until their
source and license are recorded. The runtime loader prefers an approved
manifest entry and falls back to the procedural recipe otherwise.

## Running the validator

`pnpm assets:validate` checks every `art-source/objects/<id>/manifest.json`
that exists: required fields, the exact master and runtime file names,
dimensions and format (master PNG, runtime WebP), the runtime size budget
(1.5 MB), and the source value. It then writes the compact runtime index
`assets/objects/manifest.json` that the app reads; `pnpm assets:validate:check`
fails if that index is stale. Objects without a manifest are listed as pending
and simply keep their built-in preview in the app. The index currently ships
empty (`{"version": 1, "objects": {}}`) because no generated asset has been
added yet.

## Validation checklist

- Dimensions exactly match the table; 2:1 aspect for surface maps and square
  for deep-sky sprites.
- Surface maps: left and right strips are visually continuous when wrapped; no
  duplicated continents on both edges; no black background, terminator, or
  stars.
- Deep-sky sprites: pure black background, object centered with an even margin,
  soft fade, no frame, telescope, unrelated stars, planets, or spacecraft.
- No text, watermark, border, or lens flare anywhere.
- Color and value stay within the object’s palette (no fantasy neon).
- The corner cases from the object’s negative prompt are absent.
- Runtime WebP stays within the performance budget; masters are not shipped.
- The compendium and in-app preview show the new map as soon as the manifest is
  updated, with the procedural fallback still tested.

## Existing assets

The current Sun and planet textures in `assets/textures/` come from Solar
System Scope (INOVE) under CC BY 4.0 and remain the default fallback. Their
attribution is in [`assets/textures/ATTRIBUTION.md`](../assets/textures/ATTRIBUTION.md).
