# AstroLab School

> Astronomy you can touch — even if your hands are on the other side of the planet.

**AstroLab School** is a free, interactive astronomy learning web application for students in grades 5–11. It turns flat textbook pages into a hands-on planetarium: explore the Solar System in 3D, experiment with orbits, discover why eclipses happen, and complete short lessons with low-stakes quizzes.

The application is intended to run in any modern browser, with no installation and no account required. Open source, open educational content, zero ads, and zero tracking.

> **Project status:** v0.1 is implemented on `main`: the first playable 3D
> planetarium is ready to run locally and is not yet publicly deployed. Orbit
> experiments, Moon phases and eclipses, lessons, quizzes, and progress are
> planned for later milestones.

![AstroLab School v0.1: the desktop 3D planetarium](docs/screenshots/desktop-overview.jpg)

*Desktop overview. Sizes, distances, positions, and motion are schematic; the
open fact card uses NASA reference data.*

## Why AstroLab School?

Astronomy is one of the most visual subjects in school, yet it is often taught through static pictures and formulas. Textbooks cannot easily convey scale, motion, or cause and effect: teachers lack the time and tools to build interactives, students lack the motivation to dig into formulas, and parents lack a clear way to help.

As a result, topics from Moon phases to Kepler's laws can become a list of facts to memorize instead of a living picture of the world. AstroLab School aims to make that picture interactive and accessible.

## What you can do in v0.1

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
- **Pause and resume motion** — stop or restart orbital and axial motion while
  keeping camera controls active.
- **Turn on a calm soundtrack** — the **Music** button in the header fades in
  an optional generative space-ambient soundscape (warm pads, a low drone, soft
  air, and sparse bells). Everything is synthesized in the browser with the Web
  Audio API: no audio files, downloads, or network requests. Music is off by
  default and starts only after you press the button.
- **Use it on desktop and mobile** — the interface includes a collapsible fact
  card, touch targets, keyboard-accessible controls, and reduced-motion
  support.

The planetarium is a **schematic learning model, not a scale replica or a live
ephemeris**: scene radii, distances, initial positions, and animation rates
are compressed for clarity. Motion is unhurried — one Earth year is shown in
about 36 seconds and one Earth day in about 48 seconds on screen — with
pause/resume available at any time. The fact cards and their NASA reference
values are kept separate from those visual choices.

## Try it locally

Requirements: **Node.js 22.13 or newer** and **pnpm 11**.

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite (normally <http://localhost:5173>). No
backend, API key, account, or analytics service is needed. Texture files are
served locally from `assets/`.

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

The unit suite covers the reference dataset, display formatting, motion
helpers, the seeded generator, and the ambient harmony definitions. The
Playwright suite runs the built app in desktop and mobile Chromium, checks the
3D scene, keyboard selection, the fact card, deep links, motion pause/resume,
direct canvas picking, and the opt-in music toggle with its audio state.

## Under the hood

The first milestone is a dependency-light static web application: **Vite** for
development and building, **TypeScript** for application code, **Three.js** for
the WebGL scene, and plain DOM/CSS for the interface. There is no backend, no
tracking script, and no runtime API call. The star field is generated
procedurally in the browser; celestial-body textures are local files from
`assets/textures`.

Reference values in the fact cards come from the NASA NSSDCA
[Planetary Fact Sheet (metric)](https://nssdc.gsfc.nasa.gov/planetary/factsheet/),
the [Sun Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html),
and the [Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html),
retrieved 30 December 2026. The local dataset is in
[`src/data/bodies.ts`](src/data/bodies.ts).

The main modules are:

| Path | Responsibility |
|---|---|
| [`src/data/bodies.ts`](src/data/bodies.ts) | Scientific reference values and schematic scene parameters |
| [`src/domain/`](src/domain) | Formatting facts and illustrative motion helpers |
| [`src/scene/Planetarium.ts`](src/scene/Planetarium.ts) | Three.js scene, labels, camera choreography, picking, animation |
| [`src/scene/starfield.ts`](src/scene/starfield.ts) | Seeded procedural star field |
| [`src/scene/sunGlow.ts`](src/scene/sunGlow.ts) | Procedural solar halo |
| [`src/audio/ambientMusic.ts`](src/audio/ambientMusic.ts) | Generative Web Audio space-ambient soundtrack |
| [`src/ui/app.ts`](src/ui/app.ts) | Navigation, info card, motion/music controls, loading/fallback states |
| [`tests/unit/`](tests/unit) | Vitest checks for data and pure helpers |
| [`tests/e2e/`](tests/e2e) | Playwright browser scenarios |

The later product vision includes an orbit simulator, Moon phases and
eclipses, mini-lessons, quizzes, and optional local progress and badges.
Everything is intended to stay in one browser tab, on any device, without
installation, accounts, ads, or tracking.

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
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks | Planned |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks | Planned |
| **v1.0** | Gamification, progress, mobile layout | 4 weeks | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for the full list of goals. Estimates are plans, not delivery commitments.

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
│   ├── data/                 NASA reference data and scene definitions
│   ├── domain/               Fact formatting and illustrative motion helpers
│   ├── scene/                Three.js planetarium, stars, Sun glow
│   ├── ui/                   Accessible interface state and rendering
│   ├── main.ts               Browser entry point
│   └── styles.css            Responsive visual system
├── tests/
│   ├── unit/                 Vitest data and helper tests
│   └── e2e/                  Playwright desktop/mobile scenarios
└── docs/
    ├── PROJECT_BRIEF.md      Full project description and mission
    ├── ROADMAP.md            Short-term, mid-term, and long-term goals
    └── screenshots/          Interface screenshots used in the docs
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
