# AstroLab School

> Astronomy you can touch — even if your hands are on the other side of the planet.

**AstroLab School** is a free, interactive astronomy learning web application for students in grades 5–11. It turns flat textbook pages into a hands-on Solar System lab: explore the planets in 3D, shape a Keplerian orbit and watch its speed respond, see why the Moon has phases, and start short guided mini-lessons with low-stakes checks.

The application is intended to run in any modern browser, with no installation and no account required. Open source, open educational content, zero ads, and zero tracking.

> **Project status:** **v0.16.0 Starflight** is implemented on `main`. All four
> labs are playable locally, and the **Lessons** tab includes the full
> ten-lesson course and three unit quizzes in **English, Spanish, Russian, and
> Turkish**, with a unified progress summary, daily streaks, a confirmed reset,
> and ten achievement badges. The 2D lab backgrounds and the Lessons sky now
> share the Planetarium's twinkling, slowly drifting, meteor-crossed star field.
> A catalog of real nearby stars sits around the Sun; eight constellations are
> drawn as slowly breathing three-dimensional figures that glow on hover or tap
> and open a short fact card on click. Nine real deep-sky objects — including
> the Orion, Lagoon, Eagle, Omega, Ring, Dumbbell, Crab, and Owl nebulae and
> the Pleiades — appear as soft procedural glows with their own labels and fact
> cards. Photo mode hides the interface and the schematic constellation lines,
> leaving only stars and nebulae, and it enters automatically at maximum
> mouse-wheel zoom-out. The photo control is a labelled on/off switch, and a VR
> button explains that an external headset is required. The interface also
> offers a localized skip link, a main landmark, visible keyboard focus, and
> touch targets of at least 44 px with layouts checked down to 320 px. The
> project is not yet publicly deployed; **v1.0** is the public-launch and
> teacher-pilot milestone.

![AstroLab School: the desktop 3D planetarium](docs/screenshots/showcase/hero-overview.jpg)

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

## What you can do in v0.16.0

Use the tabs under the header to move between the four labs, the **Compendium**, the **Starship**, and the guided **Lessons** section.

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
- **Watch a living sky** — a layered procedural star field mixes tiny far dust,
  soft galactic glow patches, and brighter nearby stars in cool blue-white to
  warm orange tones. Some stars twinkle slowly, and a faint distant meteor
  crosses the background every 8–20 seconds. The sky pauses with the scene.
- **The same living sky on every tab** — Orbit lab, Moon phases, Eclipses, and
  Lessons now share the Planetarium's WebGL deep-sky background: the same star
  layers, slow drift, twinkle, galactic band, and rare meteors. The 2D labs
  draw only their diagrams over this sky, and the Lessons frame sits over it
  with its drifting asteroids. Pausing motion freezes the sky everywhere;
  `prefers-reduced-motion` shows a still sky. The shared background is created
  on demand for the tabs after the Planetarium, runs at 15 fps on a GPU, and
  drops to half resolution and 10 fps under software rendering.
- **See real nearby constellations** — sixty-eight named stars around the Sun
  use their real right ascension, declination, apparent magnitude, and
  approximate distance. Eight well-known figures — Ursa Major (the Big
  Dipper), Cassiopeia, Orion, Leo, Cygnus, Lyra, Canis Major, and Scorpius —
  are joined by faint three-dimensional lines that slowly breathe between
  almost invisible and clearly outlined. Hover a figure on desktop, or tap it
  on a touch screen, to brighten its lines and stars with a warm glow and
  reveal its localized name. Click or tap a figure to pin its glow and open a
  fact card with a short description, the number of stars in the figure, the
  brightest star, the distance range, and the best season to look for it.
  Close the card with its button, `Escape`, or a click on empty sky.
  Distances are logarithmically compressed onto a shell around the Solar
  System; directions and the relative placement of the constellations are
  real, while the whole shell is turned so the Big Dipper sits above the Solar
  System in the default view.
- **Observe real nebulae and a star cluster** — nine deep-sky objects sit on
  the outer sky shell at their real right ascension and declination: the Orion,
  Lagoon, Eagle, Omega, Ring, Dumbbell, and Owl nebulae, the Crab Nebula, and
  the Pleiades. Each is a soft procedural glow — emission clouds, hollow
  planetary rings, the Crab's warm filaments, or the Pleiades' blue haze and
  bright stars — so no external nebula imagery is needed. Hover or tap one to
  see its localized name; click or tap to pin it and open a fact card with the
  type, catalog number, distance, apparent size, description, and a short
  highlight. The Owl Nebula (M97) lies beside the Big Dipper and is visible in
  the default view; the others are found by orbiting the camera. Real angular
  sizes are exaggerated about three times, with a small minimum, so even tiny
  planetary nebulae remain visible at this illustrative scale.
- **Switch photo mode on or off** — the labelled **Photo mode** switch in the
  lower-right corner hides the top bar, navigation, fact cards, interaction
  hint, and scene labels, and it hides the schematic planet and Moon orbit
  lines, constellation lines, and glows, leaving real stars and nebulae against
  the dark sky. Scrolling out
  until the camera reaches its farthest distance turns it on automatically.
  The switch fades away with the rest of the scene controls and returns when
  the pointer moves, the screen is tapped, or a key is pressed; `Escape` turns
  photo mode off and returns the full interface.
- **VR mode explains what it needs** — the **VR** button next to the photo
  switch opens a small dialog explaining that VR mode requires an external VR
  headset connected. No headset is connected yet, and this web build does not
  start a VR session; the notice is an honest placeholder for a future WebXR
  renderer.

![The Planetarium in photo mode with all interface elements hidden](docs/screenshots/showcase/photo-mode.jpg)

*Photo mode leaves the 3D universe alone on screen; the switch and VR button
fade out and return when the pointer moves or the screen is tapped.*

![The Owl Nebula with its hover label near the Big Dipper](docs/screenshots/showcase/deep-sky-nebula.jpg)

*The Owl Nebula (M97) is a real planetary nebula beside the Big Dipper. Its
procedural glow is deliberately soft and illustrative; hovering shows its
localized name.*

![The Owl Nebula fact card](docs/screenshots/showcase/deep-sky-panel.jpg)

*Clicking a nebula pins its glow and opens a fact card with its type, catalog
number, distance, apparent size, and a short explanation.*

![The Big Dipper highlighted in the 3D planetarium](docs/screenshots/showcase/constellation-hover.jpg)

*Hovering the Big Dipper brightens its stars and stick figure and reveals its
name; leaving the figure or entering photo mode quiets the sky again.*

![The constellation fact card for Ursa Major](docs/screenshots/showcase/constellation-panel.jpg)

*Clicking a constellation pins its glow and opens a compact fact card; the
world card returns when the constellation card is closed.*

![The VR mode notice explaining that an external headset is required](docs/screenshots/showcase/vr-notice.jpg)

*VR mode is a placeholder: the notice states that an external headset is
needed and that the web build does not start a VR session yet.*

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

### Compendium

- **Browse all 19 celestial objects in one place** — the Sun, eight planets,
  the Moon, and nine deep-sky objects. Each entry shows a live preview (a
  generated runtime asset when one exists, otherwise a CC BY 4.0 texture or a
  procedural sprite), the localized description and facts, the copy-ready AI
  image prompt with a copy button, the negative prompt, the procedural recipe,
  and the master/runtime/agent-prompt paths.
- Deep links: `#compendium-mars`, `#compendium-m42`, and so on.

### Starship

- **A separate Starflight tab** — `#starship` opens the cockpit. The tab shows
  a hover/focus tooltip explaining that it will open after passing at least
  one unit quiz and that new quests and missions await; this preview build
  keeps it active immediately so the flight can be tried.
- **Three views** — cockpit, left porthole, and right porthole, switched by
  the on-screen buttons or `V`.
- **Three flight modes** — **Hover** drifts on gravity and light with no
  main-engine energy; **Flagship speed** is an efficient cruise; **Overdrive**
  is a warp burn that needs charge above the threshold and a short cooldown.
- **Hold-to-burn warp plaque** — hold it (mouse, touch, or Space/Enter on the
  plaque) to accelerate and drain the warp charge; release to settle. A full
  charge lasts about 2.6–4.6 seconds depending on the ship.
- **22 destinations** — the Sun, planets, and Moon from the Solar System,
  the nine deep-sky objects, and three outer-sky waypoints (Vega, Sirius,
  Betelgeuse).
- **Star chart** — open the destination chip to view every destination as a
  route point on three lanes (Solar System, deep-sky, outer sky), ordered from
  nearest to farthest. Hover or focus shows the name, the selected point is
  ringed, and a curved route line runs from the current location to the chosen
  destination. Click a point to set course; Escape or the backdrop closes the
  chart.
- **Missions and flight log** — First Flight (Moon), Red Frontier (Mars), Star
  Nursery (Orion Nebula), and Ring Runner (Ring Nebula). Arrivals, visited
  destinations, ship choice, and comfort preference stay in the browser.
- **Three ships** — **Vesper** (light scout: fastest, smallest warp reserve),
  **Wayfarer** (medium explorer: balanced), and **Leviathan** (heavy cruiser:
  slowest, largest reserve). Their specs and art prompts are in
  [`docs/STARSHIPS.md`](docs/STARSHIPS.md).
- **Honest readouts** — real distance in AU or light-years and real
  light-travel time at the current speed, next to the compressed game route
  time and a note explaining the compression.
- **Comfort mode** — keeps the cockpit still and turns off warp streaks and
  shake; `prefers-reduced-motion` follows it by default.
- **Controls** — click/tap the HUD; `H`/`F`/`O` select the flight mode, `V`
  cycles views, arrow keys or WASD look around, and dragging the view turns
  the camera.

![The Starship in Overdrive, with the warp plaque held, the glass bottom dock, and the destination preview](docs/screenshots/showcase/starship-overdrive.jpg)

*The Starship in Overdrive en route to the Orion Nebula. The centre stays open for observation; the HUD sits in a translucent glass dock along the bottom.*

![The Starship star chart: route points on three lanes with a curved route from Earth to the Orion Nebula](docs/screenshots/showcase/starship-chart.jpg)

*The star chart shows all 22 destinations as route points on three lanes, ordered nearest to farthest, with the selected route drawn from the current location.*

Deep link: `#starship`.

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

Deep links: add `#lessons` to open the lesson hub, `#lesson-moon-phases` to
open the first lesson, or `#quiz-moon-and-eclipses` to open a unit quiz
directly.

### Unit quizzes

![A unit quiz result with a 4 of 5 score, review items, and explanations](docs/screenshots/showcase/quiz-results.jpg)

- **Review each block** — three five-question quizzes follow the ten lessons:
  **Moon and eclipses** (lessons 1–3), **Orbits and Kepler** (lessons 4–6),
  and **The Solar System** (lessons 7–10). Each hub card shows the best score
  and a **Start quiz** or **Review quiz** action.
- **Answer at your own pace** — choose one answer per question and change any
  choice before checking. **Check answers** stays disabled until all five
  questions are answered, and there is no timer or penalty.
- **Learn from the result** — every quiz ends with a score, a
  question-by-question review, the correct answer for each mistake, and an
  explanation. **Try again** starts a fresh attempt while keeping the best
  score and attempt count.
- **Keep quiz progress separate** — best scores, attempts, and last answers
  are stored only in the browser under `astrolab-school.quiz-progress.v1`,
  separate from lesson progress. There is no account, tracking, or network
  request.

### Track progress

- **See one summary** — the Lessons hub opens with a progress dashboard: an
  overall percentage of finished items (completed lessons plus quizzes passed
  out of all thirteen), completed lessons out of ten, quizzes passed out of
  three, and how many quizzes were tried.
- **Keep a daily streak** — answering a lesson check or submitting a unit quiz
  marks that local calendar day in the browser. The dashboard shows the
  current streak and the best streak so far. A streak stays current while the
  latest practice was yesterday; a missed day breaks it.
- **Reset deliberately** — **Reset progress** asks for a second click, then
  clears lesson checks, quiz scores and attempts, and streak history together.
  **Cancel** leaves everything untouched.
- **Private by default** — progress lives only in this browser under
  versioned `localStorage` keys: `astrolab-school.lesson-progress.v1`,
  `astrolab-school.quiz-progress.v1`, and
  `astrolab-school.activity-progress.v1`. There is no account, tracking, or
  network request.

### Achievements

![Achievement badges in the Lessons hub, with progress toward locked badges](docs/screenshots/showcase/achievements.jpg)

- **Earn badges as you learn** — ten achievements cover lesson milestones
  (first lesson, five lessons, the whole curriculum), perfect quiz scores
  (first perfect score and all three quizzes), mastery of each unit (all its
  lessons plus its quiz), and practice streaks of three and seven days.
- **See what is next** — the Lessons hub shows every badge with its earned or
  locked state and a progress bar for the ones still in reach. Finishing a
  lesson or quiz that unlocks a badge shows a **Badge unlocked** notice on the
  completion screen.
- **No extra storage** — badges are calculated from the existing lesson, quiz,
  and activity records. Learners who already made progress receive their
  badges immediately, and **Reset progress** clears them along with the
  records they came from.

### Languages

The interface, all ten lessons, the three unit quizzes, fact cards, and
laboratory captions are available in **English, Spanish, Russian, and Turkish**.

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/screenshots/showcase/language-spanish.jpg" alt="AstroLab School in Spanish: the planetarium overview and fact card" width="100%">
      <br><br><strong>Español</strong>
    </td>
    <td width="33%" valign="top">
      <img src="docs/screenshots/showcase/language-russian.jpg" alt="AstroLab School in Russian: the planetarium overview and fact card" width="100%">
      <br><br><strong>Русский</strong>
    </td>
    <td width="33%" valign="top">
      <img src="docs/screenshots/showcase/language-turkish.jpg" alt="AstroLab School in Turkish: the planetarium overview and fact card" width="100%">
      <br><br><strong>Türkçe</strong>
    </td>
  </tr>
</table>

- **Switch from the header** — choose EN, ES, RU, or TR. The page reloads once,
  keeps the open lab or lesson in the URL hash, and remembers the choice in
  the browser.
- **Share a language** — add `?lang=es`, `?lang=ru`, or `?lang=tr` to the URL.
  On a first visit with no saved choice, the app follows the browser language
  when it is one of the four.
- **Localized read-outs** — numbers use the selected locale’s decimal and
  thousands separators, while numbers and answers in the data model stay
  language-independent. Lesson and quiz progress uses the same browser keys in
  every language.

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
  sheet, controls are keyboard accessible with a visible focus ring, and a
  skip link jumps straight to the main content. Touch targets are at least
  44 px on narrow screens, and reduced-motion preferences are respected. Orbit
  lab and Moon phases use the Canvas 2D API, so they remain available even if
  WebGL 2 cannot start.
- **A living sky across the labs** — Orbit lab, Moon phases, and Eclipses now
  share the planetarium's living backdrop: their Canvas star fields twinkle and
  pause with the motion control. In Lessons, five depth layers of twinkling
  stars and three slower asteroids sit behind the glass window, which now
  fades, lifts, and tilts into place and dissolves when you leave. Glass
  surfaces stay dense where text sits, so contrast holds; reduced-motion
  preferences are respected.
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
pnpm docs:objects                       # regenerate compendium + agent prompts
pnpm docs:objects:check                 # verify generated files are current
pnpm docs:starships                     # regenerate STARSHIPS.md from the ship data
pnpm docs:starships:check               # verify STARSHIPS.md is current
pnpm assets:validate                    # check art-source manifests and runtime assets
pnpm assets:validate:check              # verify the runtime asset index is current
```

The unit suite currently includes **155 checks**: the reference dataset, fact
formatting, illustrative motion, the seeded generator, ambient harmony, a
Kepler-equation solver, Kepler's third law, the vis-viva speed law, equal-area
sector comparison, the Moon phase model, the real-time pace helpers, and the
eclipse angular geometry (umbra, overlap area, solar/lunar classification,
eclipse season). It also covers the procedural star layers and meteor schedule,
the canvas star-twinkle helper, mini-lesson and quiz content, answer validation,
quiz scoring, browser-local progress for both, local-day activity and unified
progress summaries, achievement evaluation, and dictionary parity and
localized content integrity across English, Spanish, Russian, and Turkish.
It also checks the nearby-star catalog's equatorial directions, monotonic
distance compression, connected figure completeness, the slow line-pulse
curve, derived constellation summaries, and localized constellation names and
panel text.
The deep-sky checks cover the nine-object catalog, types, localized names and
descriptions, monotonic distance compression onto the outer shell, and the
exaggerated apparent sizes.
The compendium checks cover all 19 objects (Sun, planets, Moon, deep-sky
objects): required description/fact fields, style-specific prompts, output
specifications, negative prompts, procedural recipes, palette validity,
generated Markdown, the per-object agent prompts, and the agent prompt index.
The asset checks cover the PNG/WebP/JPEG header reader, the runtime manifest
schema, expected master/runtime dimensions per style, and the shipped
`assets/objects/manifest.json` index. The visual-prompt checks verify that the
standalone file carries every prompt, negative prompt, exact size, and file
name and contains no repository or GitHub instructions. The Starflight checks
cover ship trade-offs, destination distances, the Hover/Flagship/Overdrive
energy model and cooldown, honest travel-time conversion, route compression,
missions and progress parsing, the unlock rule, camera drift, and
comfort-mode engine effects.
The Playwright suite runs **50 scenarios** in desktop and mobile Chromium:
the 3D scene and direct picking, deep links, the music toggle and audio state,
Orbit lab presets/sliders/live
readouts/sectors/pause-resume, Moon phases milestones/slider/auto-cycle, the
Simulation / Real time switch, and the Eclipse lab's solar/lunar views, node
and inclination sliders, eclipse-season status, and local pause control. It
also walks through the first mini-lesson: hub → lesson steps → Moon lab task →
checks → saved progress after a reload, and verifies that the eclipse, Kepler,
and planetarium lessons open their labs with the expected setup. It also takes
a unit quiz through changing an answer, a nearly perfect attempt, retrying for
a perfect score, persisting the best score, and reopening quizzes by deep link,
checks the star-field clock, its pause behaviour, and a distant meteor, and
checks a seeded progress dashboard and its confirmed reset, and switches among
all four languages while verifying translated hubs, achievements, lessons,
quizzes, fact cards, language persistence, and the shared URL state. It also
checks that the lesson sky uses the shared WebGL backdrop, animates, pauses
when motion stops, and stays still under reduced motion; the frame's entry and
exit animations are still covered. The shared sky is verified across Orbit
lab, Moon phases, and Eclipses, including its twinkle clock. A photo-mode check
covers the labelled on/off switch, `Escape` exit, the auto-hiding scene
controls, automatic entry at maximum wheel zoom-out, and the hidden
constellation lines. A nearby-sky check covers the eight slow-breathing
figures, the Big Dipper highlight on hover and tap, its label, the
click-to-open fact card, its close button, `Escape` and empty-sky dismissal,
and the suppression of hover in photo mode. A deep-sky check covers the Owl
Nebula's default visibility, hover label, click-to-open fact card, its close
button, `Escape`, empty-sky dismissal, and label suppression in photo mode. A
VR check covers the modal notice, its close button, and `Escape`. The
accessibility scenarios verify the main landmark, the localized skip link and
its keyboard focus handoff, and 44 px touch targets with no overlap at 390 and
320 px. The compendium scenario deep-links to Mars, checks the 19-item list and
four groups, opens the prompt details, switches to Earth and to the Orion
Nebula (procedural canvas preview), and confirms the tab hides when leaving.
A Starflight scenario deep-links to the Starship, reads the unlock tooltip,
holds the warp plaque in Flagship and Overdrive, switches ships and views,
enables comfort mode, lands on the Moon, logs the mission, sets a course to
Mars, and jumps into its Compendium entry.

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
| [`src/data/quizzes.ts`](src/data/quizzes.ts) | Three unit quizzes with questions, options, and explanations |
| [`src/data/nearbySky.ts`](src/data/nearbySky.ts) | Curated equatorial catalog of 68 nearby stars and the stick figures of eight constellations |
| [`src/data/deepSky.ts`](src/data/deepSky.ts) | Curated equatorial catalog of nine real nebulae and star clusters with distances, sizes, and procedural color hints |
| [`src/data/celestialCatalog.ts`](src/data/celestialCatalog.ts) | Sun + planet AI prompts, output specs, and procedural recipes for the object compendium |
| [`src/data/starships.ts`](src/data/starships.ts) | Three ship specs, flight trade-offs, and English ship art prompts |
| [`src/data/destinations.ts`](src/data/destinations.ts) | Flight destinations derived from the body, deep-sky, and outer-sky catalogs |
| [`src/i18n/`](src/i18n) | Locale selection, UI dictionaries, translated lesson, quiz, and body overlays, and static-shell localization |
| [`src/domain/`](src/domain) | Fact formatting, illustrative motion, Kepler solver, Moon-phase model, eclipse geometry, real-time pace helpers, star-layer generation, lesson and quiz progress, daily activity, unified progress summary, achievement evaluation, seeded PRNG |
| [`src/scene/Planetarium.ts`](src/scene/Planetarium.ts) | Three.js scene, labels, camera choreography, picking, animation |
| [`src/scene/OrbitLab.ts`](src/scene/OrbitLab.ts) | Canvas 2D orbit diagram, Kepler motion, velocity arrow, equal-area wedges |
| [`src/scene/MoonPhases.ts`](src/scene/MoonPhases.ts) | Canvas 2D Earth–Moon geometry and Earth-view phase inset |
| [`src/scene/EclipseLab.ts`](src/scene/EclipseLab.ts) | Canvas 2D eclipse diagram: node line, inclined orbit, shadow cones |
| [`src/scene/canvasSupport.ts`](src/scene/canvasSupport.ts) | Canvas 2D fallback backdrop, shared labels, layout safety area, sphere drawing |
| [`src/scene/starfield.ts`](src/scene/starfield.ts) | Layered star shader, soft galactic glows, slow twinkle, and quiet distant meteors |
| [`src/scene/nearbyConstellations.ts`](src/scene/nearbyConstellations.ts) | Nearby-star markers, breathing stick figures, hover and pinned glow, and localized labels |
| [`src/scene/deepSkyObjects.ts`](src/scene/deepSkyObjects.ts) | Procedural nebula sprites, slow shimmer, hover and pinned labels, and the deep-sky layer |
| [`src/scene/deepSkyBackground.ts`](src/scene/deepSkyBackground.ts) | Shared full-window WebGL star field for Orbit lab, Moon phases, Eclipses, and Lessons |
| [`src/scene/sunGlow.ts`](src/scene/sunGlow.ts) | Procedural solar halo |
| [`src/audio/ambientMusic.ts`](src/audio/ambientMusic.ts) | Generative Web Audio space-ambient soundtrack |
| [`src/ui/app.ts`](src/ui/app.ts) | Lab modes, controls, readouts, URL state, loading/fallback states |
| [`src/ui/lessonSpace.ts`](src/ui/lessonSpace.ts) | Asteroid animation behind the glass Lessons window, with reduced-motion handling |
| [`src/ui/LessonsView.ts`](src/ui/LessonsView.ts) | Lesson and quiz hub, progress dashboard, achievements and unlock notices, reset, four-step player, checks, review screens, and local progress |
| [`src/ui/CompendiumView.ts`](src/ui/CompendiumView.ts) | In-app Celestial Objects Compendium: grouped object list, live preview (AI asset, texture, or procedural sprite), facts, AI prompt with copy button, recipe, and asset paths |
| [`src/domain/objectAssets.ts`](src/domain/objectAssets.ts) | Runtime asset manifest schema, validation, and resolver shared by the app and the validator |
| [`src/domain/imageSize.ts`](src/domain/imageSize.ts) | Header-only PNG, WebP, and JPEG dimension reader used by the asset validator |
| [`src/domain/nebulaPainter.ts`](src/domain/nebulaPainter.ts) | Shared procedural deep-sky sprite painter for the sky layer and the compendium preview |
| [`src/domain/flight.ts`](src/domain/flight.ts) | Pure flight model: Hover/Flagship/Overdrive, warp charge, cooldown, real-versus-game travel |
| [`src/domain/missions.ts`](src/domain/missions.ts) | Four Starflight missions, arrival log, and browser-local flight progress |
| [`src/domain/starshipAccess.ts`](src/domain/starshipAccess.ts) | Unit-quiz unlock rule with the preview override |
| [`src/scene/starship/StarshipScene.ts`](src/scene/starship/StarshipScene.ts) | Canvas 2D star flight: parallax stars, destination preview, warp streaks, engine glow |
| [`src/scene/starship/cameraRig.ts`](src/scene/starship/cameraRig.ts) | View definitions, look angles, and lightweight cockpit drift |
| [`src/scene/starship/engineEffects.ts`](src/scene/starship/engineEffects.ts) | Warp-streak and engine-glow levels, with comfort-mode overrides |
| [`src/ui/StarshipView.ts`](src/ui/StarshipView.ts) | Starflight HUD, destination/ship/view/mode controls, warp plaque, missions, and announcements |
| [`tests/unit/`](tests/unit) | Vitest checks for data and pure helpers |
| [`tests/e2e/`](tests/e2e) | Playwright browser scenarios |

### Celestial object compendium

The complete **Celestial Objects Compendium** — the Sun, the eight planets, the
Moon, and the nine deep-sky objects — lives in
[`docs/CELESTIAL_OBJECTS.md`](docs/CELESTIAL_OBJECTS.md). Each entry combines
the existing localized description and facts with a copy-ready English image
prompt, a negative prompt, output specifications, and a **procedural code
recipe** (maps, geometry/material, palette, noise layers, animation,
performance, and the fallback asset). Sun, planets, and Moon target flat 2:1
equirectangular maps; deep-sky objects target square additive sprites on a
pure black background.

The canonical source is
[`src/data/celestialCatalog.ts`](src/data/celestialCatalog.ts); the Markdown is
generated by `scripts/generate-celestial-doc.mjs`, so prompts and descriptions
do not drift. The shared style rules, asset naming, manifest, licensing, and
validation checklist are in
[`docs/OBJECT_PROMPT_GUIDE.md`](docs/OBJECT_PROMPT_GUIDE.md).
[`docs/OBJECT_VISUAL_PROMPTS.md`](docs/OBJECT_VISUAL_PROMPTS.md) is a
standalone hand-off for image-generation models: no repository, GitHub, or local
workspace access is needed. It lists the exact master/runtime sizes and file
names, then one copy-ready prompt and negative prompt per object.

[`docs/OBJECT_AGENT_PROMPTS.md`](docs/OBJECT_AGENT_PROMPTS.md) holds two
self-contained task prompts per object: a **local** variant
(`docs/agent-prompts/local/<id>.md`, for an agent opened in a local checkout)
and a **GitHub** variant (`docs/agent-prompts/github/<id>.md`, for a cloud
agent that clones the repository, works on a branch, commits, pushes, and opens
a pull request). The agent reads the compendium, guide, and catalog itself,
then creates the master under `art-source/objects/<id>/` (outside the Vite
public folder, so it is not shipped) plus the runtime asset, manifest, and
validation report under `assets/objects/<id>/`.

The **Compendium** tab in the app lists all 19 objects in four groups. For each
one it shows a live preview — the generated runtime image when
`assets/objects/manifest.json` has an entry, otherwise the existing CC BY 4.0
texture (bodies) or the procedural sprite (deep-sky objects) — plus the
localized description, facts, the copy-ready AI prompt, negative prompt,
procedural recipe, and the master/runtime/agent-prompt paths. `pnpm
assets:validate` checks every `art-source/objects/<id>/manifest.json`, the
image dimensions and formats, the runtime size budget, and rewrites the compact
runtime index; with no generated assets yet the index is empty and the app
falls back to the built-in previews.

### Starflight

The **Starship** tab is a separate mode (`#starship`). The pure flight model in
[`src/domain/flight.ts`](src/domain/flight.ts) covers Hover, Flagship speed,
Overdrive, the shared warp charge, the cooldown, and the real-versus-game
travel conversion. Destinations come from
[`src/data/destinations.ts`](src/data/destinations.ts); missions and local
progress live in [`src/domain/missions.ts`](src/domain/missions.ts); the
Canvas 2D parallax scene, camera rig, and engine effects are under
[`src/scene/starship/`](src/scene/starship); and the HUD, controls, warp plaque,
and announcements are built by
[`src/ui/StarshipView.ts`](src/ui/StarshipView.ts). The unlock rule is in
[`src/domain/starshipAccess.ts`](src/domain/starshipAccess.ts);
`STARSHIP_PREVIEW_UNLOCKED` is `true` in this preview build while the tooltip
already explains the quiz gate. The three ship specs and their English art
prompts are in [`docs/STARSHIPS.md`](docs/STARSHIPS.md).

The curriculum, progress, achievements, accessibility, and visual-depth pass
are in place, and the Compendium and Starflight stages are implemented. The
next planned stage is a rewards system with artifacts and ships, followed by
the VR bridge; see [docs/NEXT_STAGES.md](docs/NEXT_STAGES.md). Public
deployment and a teacher pilot remain the v1.0 goal; longer-term plans add
more lessons, languages, and classroom materials. Everything is intended to
stay in one browser tab, on any device, without installation, accounts, ads,
or tracking.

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
- **Accessible by design.** The interface includes mobile layouts down to
  320 px, 44 px touch targets, visible keyboard focus, a skip link, a main
  landmark, and meaningful alternative text; strong contrast remains a release
  requirement.
- **Transparent work.** Roadmap, issues, and pull requests are kept in this repository.

## Roadmap

| Version | Scope | Planning estimate | Status |
|---|---|---|---|
| **v0.1** | 3D planetarium, camera controls, star field | 3 weeks | Implemented on `main` |
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks | Implemented on `main` (completed in release 0.3.0) |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks | Implemented on `main` (completed in release 0.4.0) |
| **v0.6** | Progress dashboard, daily streaks, confirmed reset | 1 week | Implemented on `main` (release 0.6.0) |
| **v0.7** | Achievement badges and unlock notices | 1 week | Implemented on `main` (release 0.7.0) |
| **v0.8** | Glass lesson windows, animated sky, responsive header fixes | 1 week | Implemented on `main` (release 0.8.0) |
| **v0.8.1** | Three distinct asteroid types without trails | 1 day | Implemented on `main` (release 0.8.1) |
| **v0.9** | Keyboard and touch accessibility, mobile layout fixes | 1 week | Implemented on `main` (release 0.9.0) |
| **v0.10** | Twinkling star fields, lesson-frame transitions, slower asteroids | 1 day | Implemented on `main` (release 0.10.0) |
| **v0.11** | Photo mode with maximum-zoom auto entry | 1 day | Implemented on `main` (release 0.11.0) |
| **v0.12** | Nearby stars and three real constellations with hover labels | 1 day | Implemented on `main` (release 0.12.0) |
| **v0.13** | Eight constellations, breathing lines, fact cards, photo switch, VR notice | 1 day | Implemented on `main` (release 0.13.0) |
| **v0.14** | Shared living deep-sky background, realistic photo mode, nine real nebulae | 1 day | Implemented on `main` (release 0.14.0) |
| **v0.14.1** | Photo mode hides the planet and Moon orbit lines | 1 hour | Implemented on `main` (release 0.14.1) |
| **v0.15.0** | Celestial compendium, AI image prompts, procedural object recipes | 2–3 days | Implemented on `main` |
| **v0.16.0** | Starship: three flight modes, cockpit and left/right porthole views | 3–5 days | Implemented on `main` |
| **v0.17.0** | Flight achievements, artifacts, 3–4 unlockable ships, hangar | 2–4 days | Planned |
| **v0.18.0** | WebXR bridge with head tracking and controllers; projector mode | 1–2 weeks | Planned |
| **v1.0** | Public launch, teacher pilot, methodology materials | 4 weeks | Planned |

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
├── art-source/
│   └── objects/<id>/         Generated masters (not shipped), manifest, and report
├── scripts/
│   ├── generate-celestial-doc.mjs  Builds the compendium, agent prompts, and visual prompts
│   ├── generate-starships-doc.mjs  Builds STARSHIPS.md from the ship data
│   └── validate-assets.mjs         Checks art-source manifests and writes the runtime index
├── src/
│   ├── audio/               Generative Web Audio ambient soundtrack
│   ├── data/                NASA reference data, scene definitions, orbit presets, lessons, quizzes, celestial catalog, ship specs, destinations
│   ├── domain/              Fact formatting, motion, Kepler orbits, Moon phases, eclipses, flight model, missions, progress, achievements
│   ├── i18n/                Language selection, UI dictionaries, translated lesson, quiz, and body content
│   ├── scene/               Three.js planetarium, Canvas 2D labs, and the starship flight scene
│   ├── ui/                  Accessible interface state, lesson player, compendium, starship HUD, rendering
│   ├── main.ts              Browser entry point
│   └── styles.css           Responsive visual system
├── tests/
│   ├── unit/                Vitest data and helper tests
│   └── e2e/                 Playwright desktop/mobile scenarios
└── docs/
    ├── PROJECT_BRIEF.md     Full project description and mission
    ├── ROADMAP.md           Short-term, mid-term, and long-term goals
    ├── NEXT_STAGES.md       Plan for compendium, Starflight, rewards, and VR
    ├── CELESTIAL_OBJECTS.md Generated object descriptions, prompts, and recipes (19 objects)
    ├── OBJECT_AGENT_PROMPTS.md Self-contained per-object task prompts for AI agents
    ├── OBJECT_VISUAL_PROMPTS.md Standalone image-model prompts with exact sizes
    ├── STARSHIPS.md            Three ships, trade-offs, and ship art prompts
    ├── agent-prompts/       local/ + github/ prompt variants, one file per object each
    ├── OBJECT_PROMPT_GUIDE.md Prompt style, formats, and asset validation
    └── screenshots/         Interface screenshots used in the docs
```

The app source is under `src/`. The public visual library lives in `assets/`
and is published by Vite as static files; `dist/` is generated by the build and
is not committed.

## Project language

The repository, documentation, and source code are in English. The application
interface and learning content are available in English, Spanish, Russian, and
Turkish; further languages and community translation workflows remain roadmap
goals.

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
