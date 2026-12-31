# AstroLab School

> Astronomy you can touch — even if your hands are on the other side of the planet.

**AstroLab School** is a free, interactive astronomy learning web application for students in grades 5–11. It turns flat textbook pages into a hands-on Solar System lab: explore the planets in 3D, shape a Keplerian orbit and watch its speed respond, see why the Moon has phases, and start short guided mini-lessons with low-stakes checks.

The application is intended to run in any modern browser, with no installation and no account required. Open source, open educational content, zero ads, and zero tracking.

> **Project status:** **v0.3.1 Solar System labs** is implemented on `main`. The
> planetarium, Orbit lab, Moon phases, and Eclipses labs are playable locally;
> the full set of ten mini-lessons is available in the new **Lessons** tab.
> The project is not yet publicly deployed. The **v0.2** roadmap scope is
> complete; three unit quizzes and expanded progress features are planned for
> the rest of v0.3 and v1.0.

![AstroLab School v0.3: the desktop 3D planetarium](docs/screenshots/showcase/hero-overview.jpg)

*The 3D planetarium. Sizes, distances, positions, and motion are schematic; the
open fact card uses NASA reference data.*

## The learning flow

Four labs, one loop: choose a world, change a variable, observe the result, then explain the science. The **Lessons** tab turns this loop into short guided mini-lessons.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/showcase/explore-earth.jpg" alt="3D planetarium focused on Earth with the fact card open" width="100%">
      <br><br>
      <strong>1 · Explore</strong> — Fly to any world and read its NASA reference card.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/showcase/experiment-orbit.jpg" alt="Orbit lab showing a comet orbit with equal-area wedges" width="100%">
      <br><br>
      <strong>2 · Experiment</strong> — Stretch an orbit and watch speed and period respond.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/showcase/observe-moon.jpg" alt="Moon phases lab at first quarter with the Earth-view inset" width="100%">
      <br><br>
      <strong>3 · Observe</strong> — Step through the lunar month from new moon to full.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/showcase/explain-eclipses.jpg" alt="Eclipse lab showing solar eclipse geometry, shadow cones, and the node line" width="100%">
      <br><br>
      <strong>4 · Explain</strong> — Tilt the lunar orbit and find the eclipse season.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/showcase/mobile-overview.jpg" alt="AstroLab School on mobile: the 3D overview" width="24%">
  <img src="docs/screenshots/showcase/mobile-orbit.jpg" alt="Orbit lab on mobile" width="24%">
  <img src="docs/screenshots/showcase/mobile-moon.jpg" alt="Moon phases on mobile" width="24%">
  <img src="docs/screenshots/showcase/mobile-eclipses.jpg" alt="Eclipses on mobile" width="24%">
</p>

*Every lab adapts to phones and classroom tablets: panels become a scrollable bottom sheet, and the Canvas 2D labs keep working when WebGL is unavailable.*

## Why AstroLab School?

Astronomy is one of the most visual subjects in school, yet it is often taught through static pictures and formulas. Textbooks cannot easily convey scale, motion, or cause and effect: teachers lack the time and tools to build interactives, students lack the motivation to dig into formulas, and parents lack a clear way to help.

As a result, topics from Moon phases to Kepler's laws can become a list of facts to memorize instead of a living picture of the world. AstroLab School aims to make that picture interactive and accessible.

## What you can do in v0.3

Use the tabs under the header to move between the four labs and the guided **Lessons** section.

### Planetarium

- **Explore the Solar System in 3D** — the Sun, eight planets, and Earth's Moon
  appear as textured spheres; Saturn also has its ring system.
- **Look around** — drag to orbit, scroll or pinch to zoom, or use the arrow
  keys and `+` / `-` when the 3D view is focused.
- **Choose a world** — pick it from the accessible world list, or click/tap it
  directly in the scene. The camera glides to the sunlit side and follows the
  body as it moves.
- **Read a short fact card** — each world includes a plain-language
  description, NASA reference values (diameter, distance, periods, tilt), and a
  "Did you know?" highlight.
- **See the whole system** — the schematic orbit scale keeps extra breathing
  room between neighboring planets, and the overview frames all eight orbits.
  Labels that would collide are hidden in favor of the selected world, Earth,
  and the Sun, so the sky stays readable on a phone.

### Orbit lab

- **Start from a real-world anchor** — presets for Mercury, Venus, Earth, and
  Mars use approximate NASA reference elements; a clearly labeled illustrative
  comet adds a strongly eccentric example.
- **Shape the orbit** — move the semi-major axis (`a`, 0.30–3.00 AU) and
  eccentricity (`e`, 0–0.85) sliders and watch the ellipse, perihelion,
  aphelion, period, and speed update.
- **Read the physics live** — current distance and orbital speed change as the
  planet moves; the panel also shows the orbital period and the Kepler check
  `T² = a³`.
- **See the area law** — switch on equal-area wedges to compare the area swept
  in the same time span near perihelion and aphelion.
- **Reset or pause** — return to the selected preset with one click, or pause
  and resume the simulation from the header.

Deep link: add `#orbit-lab` to the local preview URL.

### Moon phases

- **Look down on the Earth–Moon system** — sunlight arrives from the left.
  The Moon's sunlit half always faces the Sun, while an inset shows the phase
  an observer on Earth would see.
- **Read the sunlight arrows** — the three warm arrows at the left are a
  deliberate explanatory label showing the direction of sunlight, not orbit
  objects or a rendering glitch. They fade toward Earth and stop before it.
- **Move through the month** — choose New, First quarter, Full, or Last quarter,
  or drag the "Days since new moon" slider. Selecting a phase or dragging the
  slider pauses the automatic cycle so you can inspect it.
- **Watch the cycle** — with motion running, one synodic month plays in 48
  seconds and the phase name, illumination percentage, and day readout update
  live.
- **Connect sidereal and synodic time** — the note explains why the 29.53-day
  phase month is longer than the Moon's 27.32-day orbit around Earth.

Deep link: add `#moon-phases` to the local preview URL.

### Eclipses

- **Compare solar and lunar** — the **Solar** view puts the Moon between the
  Sun and Earth at new moon; the **Lunar** view puts it on the far side at full
  moon. The Sun sits on the left, Earth at the center and the Moon on its
  designed lunar orbit.
- **Slide the node-line angle** (0–60°) to rotate the Moon's line of nodes
  relative to the Sun–Earth line. The two amber node points, tilted lunar
  orbit, Moon offset, and shadow cones move together: the eclipse turns
  partial and then vanishes outside the eclipse season.
- **Change the lunar orbit inclination** (0–10°, default 5.145°) to see why a
  flat orbit would line up for eclipses every month while the real 5.1° tilt
  limits eclipses to the seasons.
- **Read the result live** — No eclipse, Partial, Annular, or Total, a
  coverage percentage, a "nodes aligned · eclipse season" indicator, and a
  plain-language explanation.

Deep link: add `#eclipses` to the local preview URL.

### Lessons

![The first mini-lesson, with the Idea step open](docs/screenshots/showcase/lesson-idea.jpg)

- **Follow a short guided path** — each mini-lesson moves through four steps:
  **Goal**, **Idea**, **Try it**, and **Check**. All ten lessons are available
  now: Moon phases, solar and lunar eclipses, all three of Kepler's laws, a
  tour of the Solar System and its scale, Earth's day, year, and tilt, and
  rocky versus giant planets.
- **Try the idea in a lab** — every lesson opens a lab with its task ready. The
  Moon lesson starts in Moon lab paused at First Quarter, the eclipse lessons
  start in Solar and Lunar mode, the Kepler lessons use Orbit lab presets and
  equal-area wedges, and the planetarium lessons open on the overview, Earth,
  or Jupiter with motion paused or running as needed. Learners return through
  the **Lessons** tab, and the lesson remembers the step they were on.
- **Check what you noticed** — three low-stakes questions give immediate
  feedback and an explanation. A wrong answer can be tried again, and the
  lesson is marked complete once all three checks are solved.
- **Keep progress privately** — completed checks are stored only in the
  browser using `localStorage`. There is no account, no tracking, and nothing
  leaves the device.

Deep links: add `#lessons` to open the lesson hub, or
`#lesson-moon-phases` to open the first lesson directly.

### Across all labs

- **Choose the time scale** — the highlighted **Speed** pill offers
  **Simulation** for an accelerated, quick overview and **Real time** for a
  1:1 pace: one elapsed second advances the model by one real second.
  Switching changes only the rate; orbits, spins, and the Moon phase continue
  from their current state without jumping. Real orbital motion is extremely
  slow, so use Simulation for a tour. Real time is a pace mode, not an
  ephemeris lookup for today's sky positions.
- **A calm glass interface** — frosted translucent panels, soft edge
  highlights, and the blue-accented Speed control keep the layout legible
  without competing with the sky.
- **Pause and resume motion** — the header button is context-aware: orbital
  motion in the planetarium, the orbit simulation in Orbit lab, or the lunar
  cycle in Moon phases. Other controls remain usable while paused.
- **Turn on a calm soundtrack** — the **Music** button fades in an optional
  generative space-ambient soundscape (warm pads, a low drone, soft air, and
  sparse bells). Everything is synthesized in the browser with the Web Audio
  API: no audio files, downloads, or network requests. Music is off by default
  and starts only after you press the button.
- **Use it on desktop and mobile** — panels collapse into a scrollable bottom
  sheet, controls are keyboard accessible, touch targets are preserved, and
  reduced-motion preferences are respected. Orbit lab and Moon phases use the
  Canvas 2D API, so they remain available even if WebGL 2 cannot start.
- **Share a view** — the URL hash remembers the selected world or lab
  (`#earth`, `#orbit-lab`, `#moon-phases`, and so on).

High-resolution publication captures, including a 1280×640 GitHub social card,
live in [docs/screenshots/showcase](docs/screenshots/showcase); the full desktop
and mobile set is in [docs/screenshots](docs/screenshots).

## How the labs model the science

All four views are **schematic learning models, not scale replicas or live
ephemerides**. Their simplifications are deliberate and stated here so teachers
can plan around them.

- **Planetarium:** scene radii, distances, initial positions, and motion rates
  are compressed for clarity; even the widened orbit scale is schematic, not a
  physical distance ratio. One Earth year is shown in about 36 seconds and
  one Earth day in about 48 seconds on screen. Fact cards keep NASA NSSDCA
  reference values separate from these visual choices.
- **Orbit lab:** the planet follows an exact Keplerian ellipse with the Sun at
  one focus. The model assumes a planet much lighter than the Sun and uses
  `T² = a³` (period in Earth years, semi-major axis in AU) plus the vis-viva
  equation for speed in km/s. It ignores other planets' perturbations and the
  Sun's motion. Mercury–Mars values are approximate NASA reference elements;
  the comet is an illustrative example, not a named object. One Earth year
  plays in 36 seconds, with real period ratios preserved.
- **Moon phases:** a top view from above Earth's north pole with a circular
  lunar orbit and mean motion. Phase names use 45° bins centred on the exact
  new, quarter, and full moments; illumination is `(1 − cos θ) / 2`, where θ is
  the Sun–Earth–Moon elongation. The model uses the mean synodic month
  (29.530588853 days) for the phase cycle and lists the sidereal month
  (27.321661 days) for comparison. It does not yet model the Moon's elliptical
  orbit, the 5° orbital inclination, axial tilt, or eclipses, and its sizes and
  distances are not to scale. The "view from Earth" follows the northern
  hemisphere's convention.
- **Eclipses:** a schematic top view from above Earth's north pole. The Sun
  radius and Earth–Moon distances are real physical values for the angular
  geometry: Sun and Moon angular radii, umbra/penumbra cones, overlap-area
  classification (no eclipse, partial, annular, or total), and eclipse-season
  screening. The node-line angle models the slowly rotating line of nodes;
  the inclination slider encodes how far the Moon is displaced above or below
  the ecliptic at syzygy. The lab deliberately exaggerates the drawn tilt so
  the geometry is readable at classroom scale and does not simulate an
  ephemeris for a specific date. The angular sizes of the Sun, Earth, and
  Moon on screen are schematic.
- **Time scale:** **Simulation** uses the compressed rates described above
  (about 36 seconds per Earth year in the planetarium and Orbit lab, about 48
  seconds per Earth day in the planetarium, and one synodic month in 48 seconds
  in Moon phases). **Real time** uses one physical second per elapsed second
  for orbital motion, axial spin, and lunar phase; it continues from the
  current illustrative positions and does not align the scene to a calendar
  date or calculate a live ephemeris.

Reference values in the planetarium fact cards and orbit presets come from the
NASA NSSDCA [Planetary Fact Sheet (metric)](https://nssdc.gsfc.nasa.gov/planetary/factsheet/),
the [Sun Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html),
and the [Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html),
retrieved 30 December 2026. The local datasets are in
[`src/data/bodies.ts`](src/data/bodies.ts) and
[`src/data/orbitPresets.ts`](src/data/orbitPresets.ts).

## Try it locally

Requirements: **Node.js 22.13 or newer** and **pnpm 11**.

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite (normally <http://localhost:5173>). No
backend, API key, account, or analytics service is needed. All textures are
served locally from `assets/`; both the star field and the ambient soundtrack
are generated in the browser.

Create an optimized static build with `pnpm build` and preview it with
`pnpm preview`.

Run the checks with:

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium   # first browser-test run only
pnpm test:e2e
```

The unit suite currently includes **67 checks**: the reference dataset, fact
formatting, illustrative motion, the seeded generator, ambient harmony, a
Kepler-equation solver, Kepler's third law, the vis-viva speed law, equal-area
sector comparison, the Moon phase model, the real-time pace helpers, and the
eclipse angular geometry (umbra, overlap area, solar/lunar classification,
eclipse season), plus mini-lesson content, answer validation, and browser-local
progress. The Playwright suite runs **20
scenarios** in desktop and mobile Chromium: the 3D scene and direct picking,
deep links, the music toggle and audio state, Orbit lab presets/sliders/live
readouts/sectors/pause-resume, Moon phases milestones/slider/auto-cycle, the
Simulation / Real time switch, and the Eclipse lab's solar/lunar views, node
and inclination sliders, eclipse-season status, and local pause control. It
also walks through the first mini-lesson: hub → lesson steps → Moon lab task →
checks → saved progress after a reload, and verifies that the eclipse, Kepler,
and planetarium lessons open their labs with the expected setup.

## Under the hood

AstroLab School is a dependency-light static web application: **Vite** for
development and building, **TypeScript** for application code, **Three.js** for
the 3D planetarium, and Canvas 2D plus plain DOM/CSS for the 2D labs and the
interface. There is no backend, no tracking script, and no runtime API call.

The main modules are:

| Path | Responsibility |
|---|---|
| [`src/data/bodies.ts`](src/data/bodies.ts) | NASA reference values and schematic planetarium parameters |
| [`src/data/orbitPresets.ts`](src/data/orbitPresets.ts) | Orbit lab presets and their comparison data |
| [`src/data/lessons.ts`](src/data/lessons.ts) | Authored mini-lesson content and the curriculum target |
| [`src/domain/`](src/domain) | Fact formatting, illustrative motion, Kepler solver, Moon-phase model, eclipse geometry, real-time pace helpers, lesson progress, seeded PRNG |
| [`src/scene/Planetarium.ts`](src/scene/Planetarium.ts) | Three.js scene, labels, camera choreography, picking, animation |
| [`src/scene/OrbitLab.ts`](src/scene/OrbitLab.ts) | Canvas 2D orbit diagram, Kepler motion, velocity arrow, equal-area wedges |
| [`src/scene/MoonPhases.ts`](src/scene/MoonPhases.ts) | Canvas 2D Earth–Moon geometry and Earth-view phase inset |
| [`src/scene/EclipseLab.ts`](src/scene/EclipseLab.ts) | Canvas 2D eclipse diagram: node line, inclined orbit, shadow cones |
| [`src/scene/canvasSupport.ts`](src/scene/canvasSupport.ts) | Shared canvas backdrop, labels, layout safety area, sphere drawing |
| [`src/scene/starfield.ts`](src/scene/starfield.ts) | Seeded procedural 3D star field |
| [`src/scene/sunGlow.ts`](src/scene/sunGlow.ts) | Procedural solar halo |
| [`src/audio/ambientMusic.ts`](src/audio/ambientMusic.ts) | Generative Web Audio space-ambient soundtrack |
| [`src/ui/app.ts`](src/ui/app.ts) | Lab modes, controls, readouts, URL state, loading/fallback states |
| [`src/ui/LessonsView.ts`](src/ui/LessonsView.ts) | Lesson hub, four-step player, checks, and local progress |
| [`tests/unit/`](tests/unit) | Vitest checks for data and pure helpers |
| [`tests/e2e/`](tests/e2e) | Playwright browser scenarios |

The later product vision includes the full ten-lesson curriculum, quizzes, and
optional local progress and badges. Everything is intended to stay in one
browser tab, on any device, without installation, accounts, ads, or tracking.

## Who it is for

- **Students in grades 5–11** who want to learn astronomy in a more visual way.
- **Astronomy and physics teachers** who need ready-to-use classroom interactives.
- **Parents** who want to explore astronomy together with their children.
- **Students and developers** who want to contribute to an open educational project.
- **Companies and organizations** that want to support accessible education.

## Principles

- **Open code and open content.** Code is licensed under MIT; educational content is licensed under CC BY-SA 4.0.
- **Free knowledge.** Educational materials should be accessible regardless of school, city, family budget, or connection quality.
- **Children are not a product.** No ads, no trackers, and no collection of students' personal data.
- **Teachers are partners.** Educators and methodologists help co-create lessons alongside developers.
- **Accessible by design.** The project aims for mobile support, strong contrast, keyboard navigation, and meaningful alternative text.
- **Transparent work.** Roadmap, issues, and pull requests are kept in this repository.

## Roadmap

| Version | Scope | Planning estimate | Status |
|---|---|---|---|
| **v0.1** | 3D planetarium, camera controls, star field | 3 weeks | Implemented on `main` |
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks | Implemented on `main` (completed in release 0.3.0) |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks | In progress: Lessons framework and all ten mini-lessons on `main` |
| **v1.0** | Gamification, progress, mobile layout | 4 weeks | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for the full list of goals and scientific
scope. Estimates are plans, not delivery commitments.

## Visual assets

The app renders the Sun, the Moon, all eight planets, and Saturn's rings from
the texture pack in [`assets/textures`](assets/textures). It includes ten
**2048 × 1024 equirectangular color textures** plus a transparent radial
Saturn-ring map: [`assets/textures/preview.jpg`](assets/textures/preview.jpg)
shows the ten body maps. See
[assets/textures/README.md](assets/textures/README.md) for file notes and
usage guidance, and
[assets/textures/ATTRIBUTION.md](assets/textures/ATTRIBUTION.md) for CC BY 4.0
credit and source details.

The star-field backgrounds and ambient soundtrack are generated in code and
do not add third-party media files.

## Project structure

```text
astrolab-school/
├── README.md                 Project overview and entry point
├── CONTRIBUTING.md           How to contribute, regardless of role
├── CHANGELOG.md              Release-by-release implementation notes
├── LICENSE                   MIT license for source code
├── CONTENT_LICENSE.md        CC BY-SA 4.0 statement for educational content
├── .gitignore                Dependencies, build output, environment files, OS junk
├── .gitattributes            Binary handling for media files
├── package.json              Scripts and dependencies
├── vite.config.ts            Vite build and Vitest configuration
├── playwright.config.ts      Desktop and mobile browser-test projects
├── assets/
│   ├── favicon.svg           Original project icon
│   └── textures/             CC BY 4.0 planet, ring, and moon maps
├── src/
│   ├── audio/               Generative Web Audio ambient soundtrack
│   ├── data/                NASA reference data, scene definitions, orbit presets, lessons
│   ├── domain/              Fact formatting, motion, Kepler orbits, Moon phases, eclipses, lesson progress
│   ├── scene/               Three.js planetarium and Canvas 2D labs
│   ├── ui/                  Accessible interface state, lesson player, rendering
│   ├── main.ts              Browser entry point
│   └── styles.css           Responsive visual system
├── tests/
│   ├── unit/                Vitest data and helper tests
│   └── e2e/                 Playwright desktop/mobile scenarios
└── docs/
    ├── PROJECT_BRIEF.md     Full project description and mission
    ├── ROADMAP.md           Short-term, mid-term, and long-term goals
    └── screenshots/         Interface screenshots used in the docs
```

The app source is under `src/`. The public visual library lives in `assets/`
and is published by Vite as static files; `dist/` is generated by the build and
is not committed.

## Project language

The repository, documentation, source code, and initial learning content are in English. Localization of the application is a later goal.

## Contributing

AstroLab School welcomes developers, teachers and methodologists, artists and designers, translators, and partner organizations. You can start with the contributor roles and ground rules in [CONTRIBUTING.md](CONTRIBUTING.md).

Project ideas and proposals should be discussed in an issue before large changes are made. Please read the project brief and roadmap first.

## License

- **Source code:** [MIT](LICENSE).
- **Educational content** — lesson texts, quiz questions, teacher guides, and other learning materials — is licensed under [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/). See [CONTENT_LICENSE.md](CONTENT_LICENSE.md).
- **Third-party visual assets** — the celestial-body and ring textures in `assets/textures` — are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with attribution in [assets/textures/ATTRIBUTION.md](assets/textures/ATTRIBUTION.md). Screenshots in `docs/screenshots` show the app and therefore include these textures; see [docs/screenshots/ATTRIBUTION.md](docs/screenshots/ATTRIBUTION.md).

AstroLab School is an education-only project. It does not collect personal data from students, display advertisements, or share student data with third parties.

---

**AstroLab School — astronomy you can touch. Free. Open. For everyone.**
