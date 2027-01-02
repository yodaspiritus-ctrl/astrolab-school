# Roadmap

This roadmap describes the intended direction of AstroLab School. The
planetarium, Orbit lab, Moon phases, and Eclipses labs are on `main`; the v0.2
visual scope is complete (release 0.3.0). The v0.3 learning scope is also
complete (release 0.4.0): all ten mini-lessons and three unit quizzes are on
`main`; release 0.4.1 adds a richer procedural sky with varied stellar glows
and rare distant meteors. Release 0.5.0 adds full English, Spanish, Russian, and
Turkish versions of the interface and learning content. Release 0.6.0 starts
the v1.0 work with a unified progress dashboard, daily practice streaks, and a
confirmed local reset; release 0.7.0 adds ten achievement badges derived from
that progress; release 0.8.0 gives the lesson and quiz screens a glass shell
with an animated asteroid sky behind it and fixes header overlaps at medium
widths, release 0.8.1 refines the scene with three distinct asteroid types
without trails, and release 0.9.0 adds keyboard, touch, and narrow-screen
accessibility. Release 0.10.0 deepens the visual atmosphere with twinkling
star fields on every screen, slower asteroids, and a cinematic entrance for
the Lessons frame. Release 0.11.0 adds a photo mode that hides the interface
and enters automatically at maximum mouse-wheel zoom-out. Release 0.12.0
places a curated catalog of real nearby stars around the Solar System, with
the Big Dipper, Cassiopeia, and Orion drawn as faint three-dimensional
figures that light up on hover or tap. Release 0.13.0 grows the catalog to
sixty-eight stars and eight constellations, makes the figures breathe slowly,
adds click-to-open fact cards, replaces the photo button with a labelled
on/off switch, and adds a VR notice that explains the external-headset
requirement. Release 0.14.0 shares the Planetarium's living WebGL star field
with every other tab, adds nine real nebulae and a star cluster as procedural
deep-sky glows with labels and fact cards, and hides the schematic
constellation lines in photo mode. Release 0.14.1 completes that clean photo
view by hiding the planet and Moon orbit lines as well. The application has
not yet been publicly deployed.
Timelines are planning estimates, not commitments. Progress is tracked through
issues and milestones in this repository. See [CHANGELOG.md](../CHANGELOG.md)
for what is currently implemented.

## Release milestones

| Version | Scope | Planning estimate | Status |
|---|---|---|---|
| **v0.1** | 3D planetarium, OrbitControls, star field | 3 weeks | Implemented on `main` |
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks | Implemented on `main` (release 0.3.0) |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks | Implemented on `main` (release 0.4.0) |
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

## Short-term goals (6–12 months)

1. Launch the 3D planetarium and orbit simulator publicly.
2. Prepare 10 mini-lessons and 3 quizzes aligned with the school curriculum.
3. Assemble a pilot group of 10–20 teachers and run classroom trials.
4. Ensure mobile support and accessibility: contrast, keyboard navigation, and
   alternative text.
5. Publish methodological materials for teachers.

## Mid-term goals (1–2 years)

1. Grow the library to 30+ lessons and 10+ quizzes.
2. Add ready-to-teach 45-minute lesson plans.
3. Add locally stored progress and badges without collecting personal data.
4. Expand the current English, Spanish, Russian, and Turkish versions with
   more languages and community translation workflows.
5. Build a sustainable support model through grants, partnerships, and
   community participation.

## Long-term goals (3+ years)

1. Become a reference open tool for school astronomy.
2. Build a community of teachers, methodologists, and contributors.
3. Integrate with educational platforms and school learning management
   systems.
4. Expand into space physics, basics of astrophysics, and astronautics.

## First implementation milestone (v0.1)

The first browser application foundation is in place on `main`:

- a 3D Solar System scene with the Sun, eight planets, the Moon, and Saturn's
  rings;
- camera interaction for rotating, zooming, keyboard orbiting, and focusing on
  a chosen body;
- a procedural star field and solar glow, with illustrative orbital and axial
  motion that can be paused;
- an accessible interface shell: world navigation, collapsible fact cards with
  NASA reference values, deep links, reduced-motion support, and a static
  fallback message when WebGL is unavailable.

The stack is Vite, TypeScript, Three.js for the 3D scene, and Canvas 2D plus
plain DOM/CSS for the 2D labs and interface.

## Second implementation milestone (v0.2, complete)

The Orbit lab and Moon phases labs are implemented on `main`:

- **Orbit lab** draws an interactive Keplerian ellipse with the Sun at one
  focus. Learners can pick Mercury–Mars presets or an illustrative comet, vary
  the semi-major axis and eccentricity, and read live distance, speed, period,
  perihelion, aphelion, and the `T² = a³` check. Equal-area wedges demonstrate
  Kepler's second law. The model assumes a test planet of negligible mass and
  ignores perturbations from other planets.
- **Moon phases** shows a schematic top view from above Earth's north pole:
  sunlight from the left, the Moon's lit half always facing the Sun, and an
  inset showing the phase seen from Earth. Eight named phases, an illumination
  percentage, a day slider, quick phase jumps, and automatic playback use the
  mean synodic month. The model uses a circular lunar orbit and mean motion and
  does not yet include orbital inclination, axial tilt, or elliptical
  eccentricity.
- **Eclipses** is a fourth Canvas 2D lab: solar and lunar views at syzygy;
  node-line angle and inclination sliders; tilted lunar orbit and amber
  nodes; umbra and penumbra cones; classification as none, partial, annular,
  or total; coverage percentage; eclipse-season readout. The model uses real
  angular radii and shadow geometry with exaggerated on-screen scale, and
  shows why the 5.1° lunar inclination limits eclipses to seasons.
- The Canvas 2D labs are keyboard accessible through native controls, fit
  desktop and mobile layouts, remain usable if WebGL 2 is unavailable, and
  only paint while active.
- A global **Simulation / Real time** switch changes the pace in all three
  labs. Simulation keeps the compressed rates for a clear overview; Real time
  uses one physical second per elapsed second and continues from the current
  illustrative state rather than performing a live ephemeris lookup.

## Third implementation milestone (v0.3, complete)

The v0.3 learning scope is implemented on `main` as release 0.4.0:

- **Lessons** — a hub and four-step lesson player (Goal → Idea → Try it →
  Check) covering all ten mini-lessons: Moon phases, solar and lunar eclipses,
  Kepler's three laws, a tour of the Solar System, Earth's day, year, and
  tilt, rocky and giant planets, and the scale of the Solar System. Every
  lesson opens a lab with its task ready and ends with three low-stakes
  checks.
- **Unit quizzes** — three five-question quizzes grouped by lesson blocks
  (Moon and eclipses, Orbits and Kepler, The Solar System), with a review of
  each answer, explanations, retries, and a best score.
- **Private browser-local progress** — lesson completion and quiz best scores
  are stored under separate `localStorage` keys with validation and graceful
  fallback. No account, network request, or personal data is involved.

## Progress foundation (release 0.6.0)

The first v1.0 step is implemented on `main`:

- **Progress dashboard** — the Lessons hub combines completed lessons and
  passed quizzes into one overall percentage, with separate counts for
  lessons, passed quizzes, attempted quizzes, current streak, and best streak.
- **Daily practice record** — answering a lesson check or submitting a quiz
  marks the local calendar day once under
  `astrolab-school.activity-progress.v1`; malformed or future days are ignored
  when a streak is calculated.
- **Confirmed reset** — a two-step control clears lesson checks, quiz scores
  and attempts, and streak history together. Existing lesson and quiz records
  keep their original storage keys and formats.

## Achievements (release 0.7.0)

Ten badges extend the progress foundation:

- **Lesson milestones** — first lesson, five lessons, and the full curriculum.
- **Quiz excellence** — a first perfect score and all three unit quizzes
  passed with every answer correct.
- **Unit mastery** — one badge per unit quiz, earned by completing every
  lesson in that unit and passing its quiz.
- **Practice streaks** — three and seven consecutive active days, based on the
  best streak so far so an earned badge stays earned.

Achievements are calculated from existing local records rather than stored
separately. The hub shows their state and target progress, and finishing a
lesson or quiz that unlocks a badge shows an unlock notice.

## Glass lesson windows and motion (release 0.8.0)

- **One glass stage for Lessons** — a shared `.lesson-frame` hosts the hub,
  lesson player, and quiz screens, with a light DOM scene behind the scrollable
  panel. Cards and text panels are translucent over the moving scene but remain
  denser where text sits.
- **Asteroids** — three distinct bodies cross the window over a star field: a
  small icy shard, a medium cratered rock, and a large slow boulder, with no
  trails behind them. CSS transforms move them without a JavaScript draw loop.
  Animation runs only while Lessons is active, pauses in a hidden tab, and
  holds a still frame under `prefers-reduced-motion`.
- **Header breathing room** — release 0.8.0 hid the version pill below 1401 px,
  compacted the header between 1081 and 1400 px, and moved the mode navigation
  to its own row below 1060 px. Release 0.9.0 adjusts these thresholds.

## Keyboard, touch, and narrow-screen access (release 0.9.0)

- **Skip to content** — a localized skip link is the first Tab stop. Enter
  moves focus to the `<main id="main-content">` landmark without changing the
  current deep-link hash. The landmark contains the mode navigation, labs, and
  lesson viewer.
- **Visible focus** — buttons, links, selects, and inputs use a high-contrast
  focus-visible outline, including controls inside the lab panels.
- **44 px touch targets** — on screens up to 1100 px wide, primary controls,
  presets, sliders, and checkbox rows meet a 44 px interactive size. Checkbox
  inputs grow to 24 px inside the larger clickable label.
- **Narrow-screen layout** — release 0.9.0 hid the version pill through 1480 px,
  moved the mode navigation to its own row through 1100 px, and kept clear
  gaps around the time navigation, lesson frame, and lab panels. The layout
  was checked at 21 widths from 320 to 1560 px in all four languages and five
  modes.
- **Tests** — Playwright covers the main landmark, the localized skip link and
  focus handoff, and 44 px touch targets without overlap at 390 and 320 px.

## Depth, shimmer, and motion (release 0.10.0)

- **Living star fields everywhere** — Orbit lab, Moon phases, and Eclipses
  animate a fraction of their brightest stars with soft halos while keeping
  the nebula and remaining stars in a cached bitmap. The transition back from
  Lessons no longer leaves static stars behind.
- **Five depth layers in Lessons** — the star field is split into receding
  bands, from distant dust to a few close glowing stars. Each band twinkles
  and drifts very slowly on its own rhythm, adding parallax behind the glass
  panels.
- **Cinematic frame transition** — the large Lessons frame fades, lifts, tilts
  in perspective, and dissolves on exit. The internal text panels are left
  unchanged. During exit the frame is inert and is hidden after the animation
  completes; reduced motion skips the transition.
- **Calmer asteroid drift** — the same three asteroid types now cross the
  window about 25–30% more slowly, preserving their size and depth order.
- **Release badge clearance** — the version pill now hides through 1560 px,
  giving the longer Spanish theme label room above the mode navigation.
- **Motion safety** — the Canvas twinkle clocks pause with the shared motion
  control, the Lessons sky freezes when its tab is inactive, and both respect
  `prefers-reduced-motion`; the lesson frame becomes immediate under reduced
  motion.

## Photo mode (release 0.11.0)

- **Interface-free view** — a camera button in the lower-right corner hides
  every overlay and scene label, leaving the 3D universe on screen. The button
  itself fades after 2.2 seconds and returns when the pointer moves, the
  screen is tapped, a key is pressed, or the button receives focus.
- **Maximum-zoom entry** — mouse-wheel zoom-out that reaches the camera's
  farthest limit enters photo mode automatically. A control that cancels the
  zoom-out cancels the pending entry.
- **Accessible exit** — `Escape` or the camera button restores the interface.
  The hidden controls are `inert` while photo mode is active, and the button
  exposes a localized pressed state.
- **Scope** — photo mode is a browser presentation state, available only in
  the Planetarium. It does not add WebXR, stereoscopic projection, or head
  tracking.

### Projector and VR outlook

The same web build can already be used full-screen on a projector; a dedicated
wall mode would mainly need large-display calibration and control placement.
A VR experience is a different renderer and input problem: stereo views,
head tracking, controller input, in-world rather than DOM panels, and a
72–120 fps comfort budget. None of those VR pieces are implemented.

## Nearby constellations (release 0.12.0)

- **Real star directions** — nineteen named bright stars are placed around the
  Sun from their equatorial right ascension and declination. Apparent
  magnitude sets each marker's size, and a logarithmic curve compresses
  distances from about 4.2 to 2000 light-years onto a shell between the
  outermost orbit and the procedural backdrop. Distances are schematic; the
  directions and the order of the distances are real.
- **Three readable figures** — Ursa Major (the Big Dipper), Cassiopeia, and
  Orion use the familiar stick figures: the bowl-and-handle Dipper, the W,
  and the hourglass with its three-star belt.
- **Hover and tap rather than selection** — moving the mouse over a figure, or
  tapping it on a touch screen, brightens its lines and stars with a warm
  glow and shows a small localized name above it. The highlight clears when
  the pointer leaves, an empty place is tapped, or the camera mode changes.
- **Framing and limits** — the whole sky shell is turned so the Big Dipper is
  visible above the Solar System in the default overview; Cassiopeia and
  Orion can be found by orbiting the camera. This is a curated educational
  catalog, not a live ephemeris: proper motion, precession, seasonal sky
  rotation, and observer location are not simulated. More constellations can
  be added by extending `src/data/nearbySky.ts`.

## Atlas of constellations (release 0.13.0)

- **More of the sky** — Leo, Cygnus, Lyra, Canis Major, and Scorpius join Ursa
  Major, Cassiopeia, and Orion. Sixty-eight named stars now carry Hipparcos
  coordinates and magnitudes; the new figures follow the modern Stellarium
  lines from the d3-celestial dataset.
- **Breathing figures** — each constellation's lines slowly pulse from almost
  absent (opacity 0.015) to clearly visible (0.20) over nine seconds, with an
  offset phase per figure. Pausing scene motion freezes the pulse; reduced
  motion keeps a steady line. Hover and pin still win with the warm glow.
- **Fact cards on click** — clicking or tapping a constellation pins its glow
  and opens a card with a short description, star count, brightest star,
  distance range, best viewing season, and a "Did you know?" highlight, in
  all four languages. Close it with the button, `Escape`, or a click on
  empty sky; the world card comes back afterwards.
- **A labelled photo switch and an honest VR notice** — the photo control is
  now a **Photo mode** switch with an on/off track, and a **VR** button opens
  a localized dialog explaining that VR needs an external headset and that
  the web build does not start a VR session. The notice is a placeholder, not
  WebXR support.

The **Celestial Compendium (v0.15.0)** and **Starflight (v0.16.0)** stages are
implemented on `main`. The remaining stages — Starfleet rewards (v0.17.0) and
the VR/projector bridge (v0.18.0) — are planned in
[NEXT_STAGES.md](NEXT_STAGES.md). Public launch (v1.0) with a teacher pilot
and ready-to-teach methodological materials follows them.

## Deep sky and living backgrounds (release 0.14.0)

- **One living sky on every tab** — Orbit lab, Moon phases, Eclipses, and
  Lessons reuse the Planetarium's WebGL star field as a full-window
  background: the same layered stars, slow drift, twinkle, galactic glow, and
  rare distant meteors. The 2D labs draw only their diagrams over it, the
  Lessons frame keeps its asteroids but drops the old CSS star layers, and
  every tab freezes the sky when motion is paused. If WebGL is missing, the
  2D labs keep their Canvas 2D fallback.
- **Nine real deep-sky objects** — the Orion, Lagoon, Eagle, Omega, Ring,
  Dumbbell, and Owl nebulae, the Crab Nebula, and the Pleiades are placed at
  their real right ascension and declination with approximate distances and
  angular sizes. Soft procedural sprites suggest emission clouds, planetary
  rings, the Crab's filaments, and the Pleiades' blue haze; no external nebula
  imagery is bundled. The Owl Nebula lies beside the Big Dipper and is visible
  in the default view.
- **Names and fact cards** — hovering or tapping a deep-sky object shows its
  localized name; clicking or tapping pins it and opens a card with type,
  catalog, distance, apparent size, a description, and a highlight. The same
  close conventions as the constellation card apply.
- **Honest photo mode** — photo mode hides the schematic constellation lines,
  glows, and labels, together with the planet and Moon orbit lines, leaving
  real stars and nebulae against the dark sky.
- **Limits** — the nebulae and constellations are a curated educational
  catalog, not a live ephemeris; deep-sky distances and apparent sizes are
  schematic (sizes exaggerated about three times), and there is no seasonal
  sky rotation, proper motion, or observer location.

The next milestone, v1.0, is public launch with a teacher pilot and
ready-to-teach methodological materials.
