# AstroLab School — Next stages plan

Baseline: **v0.14.1 Nebula** (commit `6831501`, backup tag `v0.14.1-lite`).
This document is the agreed planning frame for the three next stages and for
the development structure leading to a public launch. The stages are built one
at a time; nothing described here is implemented yet.

## 1. Where the project stands

- Four Solar System labs (Planetarium, Orbit lab, Moon phases, Eclipses) and
  the complete Lessons section (10 mini-lessons, 3 unit quizzes, progress,
  streaks, 10 achievements) in English, Spanish, Russian, and Turkish.
- A curated nearby-sky catalog: 68 named stars, 8 constellations, 9 deep-sky
  objects (nebulae and the Pleiades), with hover labels and fact cards.
- A living WebGL star field shared by every tab, a photo mode that hides the
  whole interface, the atlas figure lines, and the planet/Moon orbit lines,
  and a VR button that honestly explains that an external headset is required.
- Local-only progress, no backend, no accounts, no tracking; the app is not
  publicly deployed; 120 unit checks, 46 browser scenarios, 460 layout states,
  28 publication screenshots.

## 2. Design principles for the next stages

1. **One source of truth.** Descriptions, facts, prompts, and visual recipes
   live in one structured catalog; the Markdown compendium and the in-app
   panels are generated from it so they cannot drift apart.
2. **Code first, AI-assisted.** Every object has a deterministic procedural
   recipe (Canvas 2D / shaders / Three.js geometry). AI-rendered images are an
   optional, higher-detail layer loaded through a manifest; the app must work
   and look complete without them.
3. **Honest science.** Real coordinates, distances, and sizes are shown where
   known; where the interactive scene compresses, exaggerates, or stylizes
   something, the interface says so. Prompts must not invent discoveries,
   missions, or features of a body.
4. **Web performance is a feature.** Any new WebGL layer is lazy, capped in
   frame rate, and downgraded for software renderers. The main screen must not
   pay for features it is not using.
5. **Calm, inclusive gamification.** Rewards come from exploration and
   learning, never from scarcity timers, purchases, or loss streaks. Progress
   stays in the browser. Flight and VR effects respect reduced motion, offer
   comfort settings, and never block access to the learning content.
6. **VR-ready, not VR-blocked.** Camera rigs, view switching, and input are
   designed so a WebXR stereo renderer can be added later without rewriting
   the content or the ship scene.

## 3. Overall development structure

| Release | Theme | Main outcome | Estimate |
|---|---|---|---|
| **v0.14.1** | Nebula | Current baseline, clean photo mode, backup (`v0.14.1-lite`) | done |
| **v0.15.0** | Compendium | Celestial object catalog, prompts for AI image generation, procedural recipes, asset manifest and preview | done |
| **v0.16.0** | Starflight | Starship mode: cockpit and left/right porthole views, three flight modes, HUD, energy, navigation | done |
| **v0.16.x** | Starflight+ | Missions and local flight progress; expeditions tied to lessons and the sky atlas | missions done, deeper quests next |
| **v0.17.0** | Starfleet | Flight/exploration achievements, artifacts, 3–4 unlockable ships, hangar | 2–4 days |
| **v0.18.0** | VR bridge | WebXR stereo views, head tracking, controller input, in-world UI; full-screen projector mode | 1–2 weeks |
| **v1.0** | Launch | Public deployment, teacher pilot, methodology materials, final QA | 4 weeks |

Each release follows the same quality gate: `typecheck`, unit tests, build, the
full Playwright suite, the four-language layout matrix, docs link/screenshot
validation, refreshed changelog/roadmap/screenshots, and a fresh `*-lite`
backup tag before the next risky stage.

## 4. Stage 1 — Celestial Compendium (v0.15.0)

### 4.1 Scope

One entry for every celestial object the app already shows, excluding stars
and the schematic orbit presets:

- **Sun and Major planets:** Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn,
  Uranus, Neptune.
- **Natural satellite:** Moon.
- **Deep-sky objects:** Orion Nebula (M42), Crab Nebula (M1), Pleiades (M45),
  Lagoon Nebula (M8), Eagle Nebula (M16), Omega Nebula (M17), Ring Nebula
  (M57), Dumbbell Nebula (M27), Owl Nebula (M97).

That is **19 entries**. Dwarf planets (Pluto, Ceres), comets, and galaxies such
as M31 can be added later through the same schema; they are deliberately not
part of this first pass. Stars and constellations stay in their own atlas
catalog.

**Implementation order:** Batch 1 (the first delivery) covers the **Sun and the
eight planets**; Batch 2 adds the Moon and the nine deep-sky objects. Prompts
are written in English; the in-app descriptions remain available in all four
languages, and Russian summaries can be duplicated in chat for review.

### 4.2 Deliverables

1. **`docs/CELESTIAL_OBJECTS.md`** — the human-readable compendium. Every entry
   has the same fields:
   - id, display name, class, where it appears in the app;
   - a short plain-language description and a longer factual description
     (composition, atmosphere/geology, key numbers, how we observe or explore
     it);
   - **one copy-ready AI image prompt** plus a shared negative prompt, style
     guide, aspect ratio, output size, and file name;
   - **one code recipe** (geometry, texture maps, procedural noise/shader
     layers, color palette, animation, fallback behavior);
   - integration notes: which in-app view uses it, what happens if the asset
     is missing, and suggested performance tier.
2. **`src/data/celestialCatalog.ts`** — the typed single source of truth for
   descriptions, facts, prompts, procedural parameters, and asset hooks.
3. **`scripts/generate-celestial-doc.mjs`** — regenerates the Markdown from the
   catalog, so prompts and descriptions have one home and the doc is never
   edited by hand.
4. **`docs/OBJECT_PROMPT_GUIDE.md`** — the shared style guide for AI imagery:
   camera language, palette, background, lighting, illustration level, no
   text/watermarks, negative prompts, licensing/record-keeping, and how to
   request pseudo-equirectangular planet maps for later wrapping on spheres.
5. **Asset folder and manifest** — `art-source/objects/<id>/` (masters, not
   shipped) plus `assets/objects/<id>/` (runtime only), and a small manifest
   consumed by the theme/renderer. Initially empty of AI images; procedural
   recipes provide the default visuals.
6. **Agent hand-off prompts, two variants** — `docs/OBJECT_AGENT_PROMPTS.md`
   and `docs/agent-prompts/local/<id>.md` + `docs/agent-prompts/github/<id>.md`:
   one self-contained task prompt per object for each way of running the
   agent. The local variant works with a local checkout and touches the disk
   only; the GitHub variant clones the repository, works on an `art/<id>`
   branch, commits, pushes, and opens a pull request without merging. Both name
   the object, tell the agent to read the compendium/guide/catalog itself, and
   specify the image-or-code requirement, output paths (master under
   `art-source/objects/<id>/`, runtime under `assets/objects/<id>/`), manifest,
   validation, and a strict STOP CONDITION.

### 4.3 Image prompt format

Prompts are written in English (image models follow English best) and stored
in the catalog, one per object. The shared wrapper supplies style consistency;
the per-object prompt supplies the science and composition. Example shape
(abbreviated):

```
Style: cinematic space-illustration atlas plate, deep navy background,
scientific accuracy, soft volumetric light, no text, no UI, no stars in front.
Subject: [object-specific description, colors, structure, orientation].
Composition: [centered / full frame / equirectangular strip], [aspect ratio].
Output: [2048x1024 equirectangular map | 2048x2048 soft square sprite].
Negative: text, watermark, signature, cartoon, oversaturated colors, extra
rings, misspelled labels, ...
```

For the Sun, planets, and the Moon the target is a flat **2:1 equirectangular
map** that can be wrapped onto a sphere (seam-safe, poles not visible in the
prompt as caps); for the deep-sky objects it is a square soft sprite on a pure
black background. Every generated file records prompt text, model,
seed/version, and license in the manifest.

### 4.4 Code path

- Each object gets a deterministic procedural recipe in
  `src/domain/objectVisuals.ts` (or a small `src/scene/objects/` folder):
  noise craters and maria for Mercury and the Moon, cloud decks for Venus, a
  continent/cloud/ocean stack for Earth, turbulent bands and the Great Red Spot
  for Jupiter, pale bands plus a ringed disc for Saturn, smooth ice-giant
  gradients for Uranus and Neptune, granulation and limb glow for the Sun, and
  soft multi-blob/ring/haze recipes for the deep-sky objects.
- The runtime resolver chooses an AI texture from the manifest when present,
  otherwise the procedural texture; a test forces both paths.
- The in-app object view (a new "Compendium" panel or card reachable from the
  existing fact cards) shows description, facts, and a live preview rendered by
  the same resolver, so an AI image and a procedural fallback are directly
  comparable.

### 4.5 Validation

- A unit test enumerates all 19 entries and checks required fields, IDs,
  unique asset names, at least one prompt per object, and that every object has
  a procedural recipe.
- The doc generator check fails if `CELESTIAL_OBJECTS.md` is stale.
- An asset validator checks image dimensions, aspect ratio, transparency where
  required, file size, and manifest completeness; screenshots of the compendium
  enter the showcase set.

### 4.6 Progress

- **Delivered (2 January 2027):** both batches — Sun, eight planets, Moon, and
  nine deep-sky objects — in the canonical catalog
  (`src/data/celestialCatalog.ts`), the generated
  `docs/CELESTIAL_OBJECTS.md`, `docs/OBJECT_PROMPT_GUIDE.md`,
  `docs/OBJECT_AGENT_PROMPTS.md` plus 38 per-object files in
  `docs/agent-prompts/local/` and `docs/agent-prompts/github/`, the Vite-backed
  generator
  (`scripts/generate-celestial-doc.mjs`, `pnpm docs:objects` and
  `docs:objects:check`), and seven unit checks. The unit suite is at 127 checks.
- **Next for Stage 1:** the in-app Compendium view, the asset
  manifest/validator, and the procedural object generators that render the
  code recipes in the app.
- **Delivered (2 January 2027, second pass):** the in-app **Compendium** tab
  (`src/ui/CompendiumView.ts`, `#compendium-<id>` deep links) with all 19
  objects, live previews, localized facts, the AI prompt with copy button,
  negative prompt, recipe, and asset paths; the runtime manifest schema and
  validator (`src/domain/objectAssets.ts`, `src/domain/imageSize.ts`,
  `scripts/validate-assets.mjs`, `pnpm assets:validate` and
  `assets:validate:check`) with an empty `assets/objects/manifest.json` index;
  the shared `src/domain/nebulaPainter.ts`; nine asset unit checks (136 total)
  and a new browser scenario (48 total).
- **Standalone visual prompt file (2 January 2027):**
  `docs/OBJECT_VISUAL_PROMPTS.md` carries every image prompt, negative prompt,
  exact master/runtime size, file name, and palette hint for all 19 objects,
  with no GitHub or local-workspace instructions. It is generated by the same
  script as the compendium and checked by the unit suite (137 checks).
- **Next for Stage 1:** the procedural object generators that render the code
  recipes in the app (the previews currently use the existing textures and the
  deep-sky painter), and generated screenshots of the Compendium.

### 5.6 Progress

- **Refinement (2 January 2027):** the Starship HUD moved into a translucent
  glass dock at the bottom, leaving the centre of the view open (slim struts,
  soft canopy shade, low dashboard sill, porthole ring in the side views); the
  dock collapses behind a Flight controls toggle on phones. Destination
  selection is now a star-chart dialog with 22 route points on three lanes
  ordered nearest to farthest and a drawn route line from the current
  location. Two showcase screenshots document the new view and chart.
- **Delivered (2 January 2027):** Starflight v0.16.0 — the separate **Starship**
  tab (`#starship`) with cockpit and left/right porthole views, Hover /
  Flagship / Overdrive modes, the hold-to-burn warp plaque, 22 destinations,
  four missions with browser-local flight progress and log, three ships
  (Vesper, Wayfarer, Leviathan), comfort mode and reduced-motion support, the
  Canvas 2D parallax scene, and the hover/focus unlock tooltip (preview active
  now, quiz gate ready to enable). `docs/STARSHIPS.md` and its generator
  document the ships and English art prompts. The unit suite is at 155 checks
  and the browser suite at 50 scenarios. Next: Stage 3 (Starfleet rewards,
  artifacts, hangar) and the optional ship-art hand-off.

## 5. Stage 2 — Starflight (v0.16.0)

### 5.1 Experience

A new **Starship** tab (recommended: a separate mode next to the labs, so the
Planetarium stays a quiet atlas). The pilot can:

- choose a destination from the sky atlas (planets, Moon, nebulae, or general
  "outer sky" waypoints);
- switch between **cockpit** and **left / right porthole** views;
- switch between three flight modes and watch the speed, energy, and external
  view respond;
- receive a short mission brief and log arrival at a destination;
- return to the atlas, compendium, or a related lesson at any time.

**Unlock condition:** the tab is locked until the student has **passed at least
one unit quiz** (using the existing pass rule). Hovering or focusing the locked
tab shows a short tooltip explaining the condition and that the Starship opens
new quests and missions. For the current test/preview build the tab is active
immediately so the flight can be tried, while the same tooltip still explains
the future unlock condition.

### 5.2 Views

| View | Camera | What the pilot sees |
|---|---|---|
| Cockpit | forward from the pilot seat | cockpit frame, dashboard/HUD, forward sky and destination |
| Left porthole | turned roughly 90° left | side window frame, passing star field and nearby bodies |
| Right porthole | turned roughly 90° right | mirrored side window frame and sky |

The HUD stays readable and consistent across views; switching is available by
keyboard, touch buttons, and (later) controller/VR button. The cockpit is
decorative UI/3D over the existing WebGL sky, not a separate game engine.

### 5.3 Three flight modes

| Mode | Idea | Power/energy | Visual language | Gameplay role |
|---|---|---|---|---|
| **Hover / drifting** | passive flight without an internal power source: coasting on gravity and light pressure, attitude jets only | no main-engine energy; slow or no recharge | serene, slow parallax, almost still stars | observation, lining up a lesson or scanning an object |
| **Flagship speed** | conventional high cruise, a fraction of light speed in the story | steady energy draw, efficient | stretching stars, gentle acceleration, engine hum | travel between nearby targets; trade-off between time and charge |
| **Overdrive (warp / plasma)** | superluminal or plasma-sheath breakthrough | high energy draw, charge threshold, cooldown | star streaks, plasma bloom, mild lensing, cockpit vibration | long jumps and dramatic arrivals; not usable at zero charge |

Hovering must never feel static: the ship and the sky move relative to each
other through inexpensive visual parallax (slow rotation/drift of the existing
star field and atlas shell, a gentle cockpit bob), without running a heavy new
physics simulation. The warp energy is shown as a **warp-engine plaque/button**:
pressing and holding it accelerates the ship and drains the warp charge;
releasing lets the ship settle. The hold duration is tuned in playtesting,
starting around 3–4 seconds of full-charge burn, and may vary with the space
between bodies.

The real distances are shown honestly. Because the browser scene compresses
interstellar distances, the HUD presents both the real-light-year figure and
the game travel time, and a note explains the compression. Exact story speeds
are tuning decisions to confirm in playtesting (for example a cruise fraction
of light speed versus a large warp multiplier); the educational readout always
shows the conversion.

### 5.4 Controls, accessibility, and VR readiness

- Keyboard: throttle, turn/strafe, mode keys, view keys, jump/confirm; pointer
  drag to look; touch joystick/buttons; optional gamepad later.
- A **comfort mode** keeps the cockpit static and turns off warp streaks and
  camera shake; `prefers-reduced-motion` follows it by default. Every mode and
  destination is reachable without holding a key.
- Input and camera are abstracted (`FlightInput`, `CameraRig`) so a WebXR
  stereo renderer can drive the same rig; the HUD is available in 3D-friendly
  form so it can move into the headset later. Real WebXR support is Stage 4,
  not this stage.

### 5.5 Architecture and milestones

- `src/domain/flight.ts` — flight modes, speed/energy model, travel-time
  conversion, pure and unit-tested.
- `src/data/destinations.ts` — destinations derived from the celestial and sky
  catalogs, with mission metadata.
- `src/scene/starship/` — sky composition (reusing the star field, nearby
  stars, and deep-sky objects), camera rig, cockpit/porthole frames, engine
  effects.
- `src/ui/StarshipView.ts` — HUD, mode/view/destination controls, announcements.
- `src/domain/missions.ts` — mission objectives and local completion state.
- Milestones: **S1** scene skeleton + three views; **S2** three flight modes
  with energy and honest readouts; **S3** navigation + first missions;
  **S4** sound, comfort, accessibility, tests, screenshots.

## 6. Stage 3 — Starfleet rewards (v0.17.0)

### 6.1 Reward system

Keep the existing 10 learning achievements untouched, and add an **Explorer**
family driven by Starship and Compendium activity. A reward is one of:

- **Artifact** — a small collectible model or emblem shown on the achievement
  board and in a Hangar; examples: Star Compass, Nebula Shard, Comet Core,
  Helix Relic (4 artifacts).
- **Starship** — one of **three** unlockable simple ships with distinct
  silhouettes, palettes, and trade-offs: a **light** ship (small, fast, low
  warp reserve), a **medium** ship (balanced), and a **heavy** ship (large,
  slower, large warp reserve). Draft names: *Vesper* (light), *Wayfarer*
  (medium), *Leviathan* (heavy). Each starts as a lightweight procedural 3D
  model built from Three.js primitives plus an SVG emblem; GLB upgrades are a
  later polish step. The ships also get their own `docs/STARSHIPS.md` with
  descriptions and English visual-AI prompts, the same way the planets do.
- **Badge** — a traditional achievement tile for milestones and streaks.

Ships and artifacts are earned through play, never bought; bonuses are small,
cosmetic-leaning, or convenience-only (for example slightly gentler warp
charge), never gate access to lessons.

### 6.2 Example progression

First flight → unlock Vega Skiff; visit three destinations → Star Compass;
reach and scan three nebulae → Nebula Shard; first overdrive jump → Comet Core;
complete the flight mission chain → Cygnus Voyager; finish the
constellation/compendium set → Helix Relic + Atlas Flagship. Exact thresholds
will be tuned to avoid grind.

### 6.3 Data and UI

- `src/data/rewards.ts` — ship and artifact definitions, model recipes, unlock
  conditions, localization keys.
- Extend `src/domain/achievements.ts` with flight/compendium progress fields and
  a versioned local-progress migration; never lose existing lesson/quiz data.
- `src/ui/HangarView.ts` (or a Hangar section inside Starship): select an
  owned ship, preview it, view artifacts, see next unlocks.
- Achievement board and unlock notices extended; the progress dashboard keeps
  one unified view of learning and exploration.
- Tests: unlock rules, migration, persistence after reload, hangar selection,
  and the existing learning achievements (regression).

## 7. Stage 4 — VR bridge and projector (v0.18.0)

This is the honest VR step after the scene, flight, and rewards are ready:

- WebXR session with stereoscopic rendering, head tracking, and controller
  input; the starship camera rig and view switching drive the head pose.
- In-world HUD/panels instead of DOM overlays; a DOM fallback remains for
  browsers without WebXR.
- Comfort settings (snap turn, vignette, static cockpit, reduced streak
  intensity), performance tiers for standalone headsets, and 72–120 fps
  targeting.
- A dedicated full-screen projector/wall mode with large-display calibration
  and simple remote-friendly controls.
- Until this stage, the **VR** button continues to show the external-headset
  notice; it must never pretend a session exists.

## 8. Repository structure after all stages

```
src/data/          celestialCatalog.ts, deepSky.ts, nearbySky.ts,
                   starships.ts, artifacts.ts, missions.ts, rewards.ts
src/domain/        celestial (facts/prompts schema), flight.ts, missions.ts,
                   rewards.ts, achievements.ts, progress.ts, ...
src/scene/         existing labs + starship/ (rig, modes, views, effects)
src/ui/            app.ts + CompendiumView, StarshipView, HangarView
scripts/           generate-celestial-doc.mjs, validate-assets.mjs
art-source/objects/ <id>/ masters, manifest.json, report.md (not shipped)
assets/objects/    <id>/ runtime derivatives (webp) only
docs/              CELESTIAL_OBJECTS.md, OBJECT_PROMPT_GUIDE.md,
                   OBJECT_AGENT_PROMPTS.md, agent-prompts/{local,github}/,
                   NEXT_STAGES.md, ROADMAP.md, CHANGELOG.md
tests/unit/        catalog, flight model, missions, rewards, migration
tests/e2e/         compendium, starship modes/views, missions, hangar
```

## 9. Risks and mitigations

- **Scale versus fun:** interstellar distances are compressed for play; every
  number shown to a student includes the honest real-world conversion and a
  note that the scene is illustrative.
- **Performance on phones and software WebGL:** lazy creation, capped frame
  rates, half-resolution software tier, procedural fallbacks, and no second
  renderer on the main screen unless needed.
- **AI asset consistency and licensing:** one style guide, fixed output specs,
  recorded prompts/seeds/models/licenses, and procedural fallbacks that look
  acceptable even if AI images are absent or rejected.
- **Motion sickness in the ship and VR:** comfort mode, static cockpit option,
  reduced effects, FOV guidance, and accessible non-flight alternatives.
- **Content workload:** 19 objects × 4 languages is substantial; English
  descriptions/prompts and code recipes land first, then translation, with
  doc-generation checks preventing missing entries.
- **Scope creep:** each stage has a small MVP and a quality gate; features that
  are not in the release are deferred to the next one.
- **No real VR hardware test on every change:** architecture is made VR-ready
  first; WebXR work is scheduled as its own stage with a device checklist.

## 10. Confirmed decisions (2 January 2027)

1. **Start with the Sun and the planets.** Batch 1 of the compendium covers the
   Sun first, then the eight planets; the Moon and deep-sky objects follow in
   Batch 2.
2. **Languages.** The app keeps four interface/content languages; AI prompts
   are written in English; Russian summaries of the content can be duplicated
   in chat for review.
3. **Starship tab.** It is a separate tab, unlocked after passing at least one
   unit quiz. The locked state shows a hover/focus tooltip with the condition
   and mentions the new quests and missions; the current preview/test build
   keeps it active immediately so the flight can be tried.
4. **Hover and energy.** Hovering must show relative motion between the ship
   and the cosmos, using the cheapest visual approach (parallax/drift of the
   existing sky, no heavy simulation). Energy is a warp-engine plaque button
   held down to accelerate and drain the warp charge, starting around 3–4
   seconds of burn and tuned in playtesting between bodies.
5. **Ships.** Three variants — light (small, fast, small warp reserve),
   medium (balanced), and heavy (big, slower, large warp reserve). Working
   names: *Vesper*, *Wayfarer*, *Leviathan*. A `docs/STARSHIPS.md` with
   descriptions and English visual-AI prompts will accompany the models.
