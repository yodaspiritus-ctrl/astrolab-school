# Changelog

All notable changes to AstroLab School are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

## [0.16.0] — 2027-01-02

### Added

- **Starflight — the Starship tab (v0.16.0).** A new separate **Starship** mode
  with three views (cockpit, left porthole, right porthole), three flight modes
  (Hover, Flagship speed, Overdrive), a hold-to-burn warp-engine plaque, and a
  HUD showing speed, warp charge, real distance, real light-travel time, and
  the compressed game route time with an honest note. The tab shows a
  hover/focus tooltip explaining the future unlock rule (pass at least one unit
  quiz) and the new quests and missions; this preview build keeps the tab
  active immediately. Destinations come from the existing planets, Moon, and
  deep-sky catalogs plus three outer-sky waypoints (Vega, Sirius, Betelgeuse).
  Hover never sits still: a cheap Canvas 2D parallax star field, destination
  preview, engine glow, and warp streaks carry the motion, and Comfort mode
  (also the `prefers-reduced-motion` default) stills the cockpit and turns the
  streaks and shake off.
- **Flight model and missions.** `src/domain/flight.ts` is a pure, unit-tested
  energy/speed model with real-versus-game travel conversions;
  `src/domain/missions.ts` adds four missions (First Flight, Red Frontier, Star
  Nursery, Ring Runner) and browser-local flight progress, visited log, ship
  choice, and comfort preference. Deep link: `#starship`.
- **Three ships and their art prompts.** Vesper (light scout), Wayfarer
  (medium explorer), and Leviathan (heavy cruiser) differ in cruise speed,
  warp speed, burn reserve, recharge, and turning. `src/data/starships.ts`
  holds the specs; `docs/STARSHIPS.md` is generated from it with descriptions,
  exact 2048 × 2048 master / 1024 × 1024 WebP sizes, and English beauty-render
  and side-profile prompts. `pnpm docs:starships` / `docs:starships:check`
  keep it current.
- **Starflight unit and browser checks.** The unit suite grows to **155
  checks** with ship trade-offs, destination distances, the flight model,
  cooldowns, honest travel-time conversions, route compression, missions and
  progress parsing, the unlock rule, camera drift, and comfort-mode effects.
  The Playwright suite grows to **50 scenarios** with a Starflight scenario
  that flies the ship, burns warp, switches ships and views, logs an arrival,
  and opens the destination's Compendium entry.

- **Celestial Objects Compendium, complete.** The canonical
  `src/data/celestialCatalog.ts` now documents all 19 objects: the Sun, the
  eight planets, the Moon, and the nine deep-sky objects (M42, M1, M45, M8,
  M16, M17, M57, M27, M97). Every entry has a copy-ready English image prompt,
  a negative prompt, output specifications, and a deterministic procedural
  code recipe. Sun/planets/Moon target flat 2:1 equirectangular maps; deep-sky
  objects use a separate square-sprite style on a pure black background for
  additive blending.
- **Generated `docs/CELESTIAL_OBJECTS.md`.** Built from the catalog plus the
  localized body and deep-sky descriptions and facts. The shared style, file
  naming, manifest, licensing, and validation rules live in
  `docs/OBJECT_PROMPT_GUIDE.md`.
- **Agent hand-off prompts, dual variants.** `docs/OBJECT_AGENT_PROMPTS.md`
  holds two self-contained task prompts per object: a **local** variant
  (`docs/agent-prompts/local/<id>.md`, for an agent opened in a local checkout)
  and a **GitHub** variant (`docs/agent-prompts/github/<id>.md`, for a cloud
  agent that clones the repository, works on a branch, commits, pushes, and
  opens a pull request without merging it). The agent reads the compendium,
  guide, and catalog itself, then either generates the image or renders the
  procedural recipe with code. It writes the master, `manifest.json`, and
  `report.md` under `art-source/objects/<id>/` (outside the shipped bundle) and
  only the runtime asset under `assets/objects/<id>/`, changing nothing else.
  The same prompt is designed to work across different image-capable and
  code-capable models.
- **Standalone visual prompt file.** `docs/OBJECT_VISUAL_PROMPTS.md` is
  generated from the catalog for image-generation models with no repository,
  GitHub, or local workspace access. It lists the exact master/runtime sizes
  and file names, then one copy-ready image prompt and negative prompt per
  object. The compendium links to it, and a new unit check verifies the file
  has every prompt, size, and file name and no agent/GitHub instructions.
- **Compendium tooling.** `scripts/generate-celestial-doc.mjs` and the
  `pnpm docs:objects` / `pnpm docs:objects:check` commands keep the Markdown in
  sync with the catalog.
- **In-app Compendium tab.** A new **Compendium** mode lists all 19 objects in
  four groups (star, planets, Moon, deep-sky) and shows a live preview: the
  generated runtime image when `assets/objects/manifest.json` has an entry,
  otherwise the existing CC BY 4.0 texture for bodies or a freshly painted
  procedural sprite for deep-sky objects. Each entry shows the localized
  description, facts, the copy-ready English AI prompt (with a copy button),
  the negative prompt, the procedural recipe, and the master/runtime/agent
  prompt paths. Deep links use `#compendium-<id>` (for example
  `#compendium-mars`), and the debug API exposes `openCompendium(id)` and
  `compendiumId`.
- **Runtime asset manifest and validator.** `src/domain/objectAssets.ts`
  defines the versioned index schema and a strict per-entry validator;
  `src/domain/imageSize.ts` reads PNG, WebP, and JPEG dimensions from the file
  header. `scripts/validate-assets.mjs` (`pnpm assets:validate`,
  `pnpm assets:validate:check`) checks every `art-source/objects/<id>/manifest.json`
  (required fields, exact master/runtime paths and sizes, format, source) and
  the runtime size budget, then rewrites the compact `assets/objects/manifest.json`.
  With no generated assets yet, the index is empty and the app falls back to
  the built-in previews.
- **Shared deep-sky sprite painter.** The nebula painting code moved from
  `src/scene/deepSkyObjects.ts` into `src/domain/nebulaPainter.ts`, so the sky
  layer and the Compendium preview draw the same deterministic sprite.
- **Compendium unit checks.** Seven checks cover all 19 objects, style-specific
  prompts/recipes, science cues, generated Markdown, the agent prompts and
  index, and the complete style assignment. Nine more asset checks cover the
  image header reader, manifest schema, expected sizes, and the shipped index.
  The unit suite grows from 120 to **155 checks**.
- The next-stage plan now records the confirmed decisions: Batch 1 starts with
  the Sun and planets; the Starship is a separate quiz-gated tab with a preview
  unlock; hovering uses cheap relative parallax; warp energy is a hold-to-burn
  plaque; three light/medium/heavy ships will be documented with AI prompts.

### Changed

- **Open Starship cockpit and star-chart navigation.** The Starship HUD moved
  from two centre panels into a translucent glass dock along the bottom, where
  it holds the telemetry strip, destination chip, ship picker, warp plaque,
  flight modes, view switch, and comfort option. The centre of the view stays
  open for observation; the frame is reduced to slim side struts, a soft canopy
  shade, a low dashboard sill, and a porthole ring in the side views. On narrow
  screens the dock starts collapsed behind a **Flight controls** toggle. The
  destination select was replaced by a star-chart dialog with 22 route points
  on three lanes ordered nearest to farthest, a curved route line from the
  current location to the selected point, hover/focus labels, Escape and
  backdrop closing, and focus return to the destination chip. Added two
  showcase screenshots (`starship-overdrive.jpg`, `starship-chart.jpg`).

## [0.14.1] — 2027-01-02

### Fixed

- **Photo mode now hides the planet and Moon orbit lines.** The schematic
  ellipses around the Sun were still drawn while the rest of the interface and
  constellation figures were hidden. They now disappear with photo mode and
  return when it is switched off; the selected-world highlight state is kept.
- The debug state exposes `orbitLinesVisible` so the browser test can assert
  that every orbit line is hidden in photo mode and restored afterwards.

## [0.14.0] — 2027-01-02

### Added

- **The living sky on every tab.** Orbit lab, Moon phases, Eclipses, and
  Lessons now render the Planetarium's layered WebGL star field — far dust, the
  galactic band and its soft glows, mid and bright stars, slow rotation,
  twinkle, and rare distant meteors — as a full-window background. The 2D labs
  draw only their diagrams
  over this sky; the Lessons frame keeps its drifting asteroids. Pausing motion
  freezes the sky on every tab, and reduced motion renders a still frame. When
  WebGL is unavailable, the 2D labs fall back to their Canvas 2D backdrop.
- **Nine real deep-sky objects.** Orion (M42), Lagoon (M8), Eagle (M16),
  Omega (M17), Ring (M57), Dumbbell (M27), and Owl (M97) nebulae, the Crab
  Nebula (M1), and the Pleiades (M45) are placed at their real right ascension
  and declination, with approximate distances and angular sizes. Each is a
  procedurally generated soft glow — emission clouds, hollow rings, twin lobes,
  warm filaments, or a blue cluster haze — so no external nebula imagery is
  bundled. Distances are compressed onto a shell outside the nearby stars;
  apparent sizes are exaggerated about three times with a small minimum so
  even tiny planetary nebulae remain visible.
- **Nebula names and fact cards.** Hovering a deep-sky object, or tapping it
  on a touch screen, shows its localized name; clicking or tapping pins the
  glow and opens a card with the object type, catalog number, distance,
  apparent size, a short description, and a highlight, in all four languages.
  Close it with the 44 px button, `Escape`, or a click on empty sky. The Owl
  Nebula sits beside the Big Dipper and is visible in the default view.
- **A realistic photo-mode sky.** Photo mode now hides the schematic
  constellation lines, their glow, and every label, leaving only the real
  stars and nebulae. Exiting restores the atlas.

### Changed

- **A light, on-demand shared sky.** The shared backdrop is created lazily the
  first time a non-Planetarium tab is opened, so the main screen pays no extra
  WebGL startup cost. It renders at 15 fps on a GPU; on software rasterizers
  it drops to half resolution and 10 fps to stay responsive.
- **Labs are transparent over the shared sky.** Orbit lab, Moon phases, and
  Eclipses no longer repaint their own opaque star field by default; their
  Canvas 2D layer contains only the diagram and labels.
- **Lessons star layers replaced.** The five CSS star layers are gone; the
  glass Lesson frame is slightly more transparent so the shared twinkling sky
  and its slow drift read through it behind the asteroids and lesson content.
- Picking between an overlapping star, constellation line, and nebula now uses
  normalized closeness, so tapping a Big Dipper star still chooses the star
  even where the Owl Nebula's halo overlaps it on screen.
- The version label is now v0.14.0 Nebula / Nebulosa / Туманность / Bulutsu.

### Tests

- The unit suite grows from 114 to **120 checks** with the nine-object
  deep-sky catalog, valid coordinates and colors, localized names,
  descriptions, highlights, and fact labels, monotonic distance compression,
  and exaggerated size ordering.
- Playwright grows from 44 to **46 scenarios**. The lesson ambience test now
  verifies the shared WebGL backdrop, its twinkle clock, and its freeze under
  reduced motion; the 2D-sky test checks the shared backdrop in every Canvas
  lab; the photo-mode test asserts that constellation lines disappear; a new
  deep-sky scenario covers the Owl Nebula's default visibility, hover label,
  fact card, close button, `Escape`, empty-sky dismissal, and photo-mode
  behaviour.

## [0.13.0] — 2027-01-02

### Added

- **Five more real constellations.** Leo, Cygnus, Lyra, Canis Major, and
  Scorpius join Ursa Major, Cassiopeia, and Orion. The catalog grows from 19
  to **68 named stars**, with Hipparcos right ascension, declination, apparent
  magnitude, and approximate distance. The new figures use the modern
  Stellarium stick figures from the d3-celestial dataset, converted into
  edges between catalog stars; the Big Dipper, Cassiopeia W, and Orion
  hourglass keep their earlier shapes.
- **Slowly breathing lines.** Every constellation figure now pulses between
  almost invisible (opacity 0.015) and clearly outlined (0.20) on a nine-second
  cycle, with a small phase offset per figure so the sky never flashes in
  unison. The pulse pauses when scene motion is paused and falls back to a
  steady visible line under reduced motion. Hovering or pinning a figure
  overrides the pulse with the bright warm glow.
- **Constellation fact cards.** Clicking a figure (or tapping it on a touch
  screen) pins its glow and opens a dedicated card in place of the world
  panel. The card shows a short description, the number of stars in the
  figure, the brightest star, the distance range in light-years, the best
  viewing season, and a "Did you know?" highlight, all localized in English,
  Spanish, Russian, and Turkish. Close it with its 44 px button, `Escape`, or
  a click on empty sky; selecting a world or entering photo mode also closes
  it. The world fact card is restored afterwards.
- **A labelled photo switch.** The photo control is now a **Photo mode**
  button with an explicit on/off track and knob (`role="switch"`,
  `aria-checked`), the camera icon, and the localized label
  "Photo mode / Modo foto / Фоторежим / Foto modu". The automatic
  maximum-zoom entry and `Escape` exit are unchanged.
- **A VR mode notice.** A compact **VR** button next to the photo switch opens
  a modal dialog explaining that VR mode needs an external VR headset
  connected and that this web build does not start a VR session. The dialog
  is localized, closes with its button or `Escape`, returns focus to the
  button, and has no WebXR claims behind it.
- **Showcase captures** of the constellation fact card and the VR notice join
  the publication images.

### Changed

- **Mobile scene controls.** The VR and photo controls now sit as one cluster
  above the horizontal world strip on screens up to 1080 px, and the world
  strip uses the full width again. On larger screens the cluster stays in the
  lower-right corner. It hides outside the Planetarium and fades with the
  rest of the interface in photo mode, returning on pointer, touch, or
  keyboard input.
- The constellation overlay description mentions all eight figures.
- The version label is now v0.13.0 Atlas / Atlas / Атлас / Atlas.

### Tests

- The unit suite grows from 112 to **114 checks** with the nine-second pulse
  curve and derived constellation summaries, plus catalog integrity for the
  68 stars and eight connected figures and localized panel text.
- Playwright grows from 42 to **44 scenarios**. The photo scenario now uses
  the labelled switch and checks `aria-checked`; the constellation scenario
  checks eight figures, slow opacity changes, hover, click, the fact card
  values, its close button, `Escape`, empty-sky dismissal, and photo mode;
  the new VR scenario checks the notice, its close button, and `Escape`.
  Accessibility checks also cover the VR button's size and overlap.

## [0.12.0] — 2027-01-01

### Added

- **A real nearby-star layer.** Nineteen named bright stars now surround the
  Solar System at their real right ascension and declination, with apparent
  magnitudes for their marker sizes and an approximate distance that drives a
  logarithmic depth compression. Stars sit on a shell between the outermost
  orbit and the procedural backdrop.
- **Three recognizable constellations.** Ursa Major (the Big Dipper),
  Cassiopeia, and Orion are connected by faint three-dimensional stick
  figures: seven stars for the Dipper, five for the W, and seven for the
  Orion hourglass.
- **Quiet hover and tap highlighting.** Hovering a figure with a mouse, or
  tapping it on a touch screen, brightens its lines and star markers with a
  warm glow and fades in a small localized name label above the figure. The
  highlight clears when the pointer leaves, another place is tapped, or the
  camera changes mode. Naming a constellation never selects a planet.
- **Photo mode stays calm.** The constellation layer ignores hover while photo
  mode is active, so the interface-free view shows only the universe.
- **Localization and accessibility.** Constellation names are available in
  English, Spanish, Russian, and Turkish, and the Planetarium canvas
  description mentions the three constellations.
- **A showcase capture** of the highlighted Big Dipper joins the publication
  images.

### Changed

- **Framing.** The whole equatorial shell is rotated so the Big Dipper sits
  above the Solar System in the default overview. Directions inside the sky
  and the relative placement of the constellations remain real; only the
  shell's orientation is chosen for presentation. Cassiopeia and Orion are
  revealed by orbiting the camera.
- The version label is now v0.12.0 Sky / Cielo / Небо / Gökyüzü.

### Tests

- The unit suite grows from 104 to **112 checks** with equatorial coordinate
  conversion, monotonic distance compression, catalog integrity, figure
  completeness, and localized constellation names.
- Playwright grows from 40 to **42 scenarios**. The desktop and mobile cases
  verify that the Big Dipper highlights on hover or tap, that its label stays
  inside the viewport, that the highlight clears, and that photo mode
  suppresses constellation hover.

## [0.11.0] — 2027-01-01

### Added

- **Photo mode in the Planetarium.** A camera button in the lower-right
  corner hides the top bar, mode and time navigation, world list, fact card,
  interaction hint, skip link, and 3D scene labels, leaving only the universe.
  The button fades out shortly afterwards; moving the pointer, tapping, or
  pressing a key brings it back.
- **Automatic entry at maximum zoom-out.** When mouse-wheel zoom-out reaches
  the camera's farthest distance, the Planetarium enters photo mode. Zooming
  in or using the controls cancels the pending check.
- **Keyboard and screen-reader handling.** `Escape` exits photo mode, the
  hidden interface is marked `inert`, focus is moved out of the hidden UI, and
  the button's label and pressed state are localized in English, Spanish,
  Russian, and Turkish.
- **An interface-free showcase capture** of the Planetarium in photo mode is
  now included with the other publication images.

### Changed

- The fact card reserves bottom-right space for the new button, and the mobile
  world strip ends before it. The button is available only after the
  Planetarium scene and loading sequence are ready.
- The version label is now v0.11.0 Photo / Foto / Фото / Foto.

### Tests

- Playwright grows from 38 to **40 scenarios** with desktop and mobile
  coverage of the photo button, hidden and inert UI, the auto-hiding button,
  `Escape`, and automatic entry at maximum wheel zoom-out.
- The accessibility scenarios also check that the photo button stays inside
  the viewport and does not overlap the world navigation or fact card.

## [0.10.0] — 2027-01-01

### Added

- **Twinkling stars on every screen.** The Canvas backdrops in Orbit lab,
  Moon phases, and Eclipses now keep bright stars alive with a gentle glow
  and a deterministic twinkle clock. A small subset redraws per frame, while
  the nebula and remaining stars stay in a cached bitmap, so the effect does
  not return to drawing every star on every frame.
- **Depth layers and parallax in Lessons.** The star field is now built from
  five repeating star bands, from distant dust to a few close glowing stars.
  Each band twinkles on its own slow rhythm and drifts a few pixels over
  95–190 seconds; the outer sky pauses when Lessons is inactive.
- **A cinematic glass frame.** The large Lessons frame now fades, lifts, tilts
  in perspective, and settles into place on entry, and dissolves on exit. The
  text panels inside are untouched. The frame is marked inert during exit and
  hidden only after the animation completes, with a reduced-motion instant
  path and a safety fallback.
- **Richer depth cues.** The 2D canvas backgrounds gain a diagonal
  galactic band and a warm counter-glow, while the lesson sky gains two soft
  nebula washes for more tonal depth without reducing label contrast.

### Changed

- **Slower asteroid flights.** The three asteroids now take roughly 23–28,
  30–35, and 39–44 seconds to cross the window instead of 18–22, 24–28, and
  31–35 seconds. The size ordering and drift directions are unchanged.
- **Eclipses stays responsive.** Its static geometry now has a 30 fps
  background-only loop for the twinkling sky; pausing motion, leaving the mode,
  or reducing motion stops the loop.
- The version pill hides through 1560 px so the longer Spanish `Profundidad`
  theme label never collides with the mode navigation.
- The debug state exposes the active Canvas lab's twinkle clock for browser
  tests.

### Tests

- The unit suite grows from 102 to **104 checks** with a star-twinkle clock
  test.
- Playwright grows from 36 to **38 scenarios**. New coverage verifies five
  lesson-star layers, the frame enter/exit animations, slower asteroid
  durations, and the twinkle clock in all three Canvas labs including its
  pause and resume behaviour.

## [0.9.0] — 2027-01-01

### Added

- **Skip to main content.** A localized skip link is the first Tab stop on
  every page. Activating it focuses `<main id="main-content">`, which now wraps
  the mode navigation, labs, and lesson viewer. The link keeps the current
  deep-link hash, so a keyboard jump never loses the open lab or lesson.
- **Visible keyboard focus.** Buttons, links, selects, and inputs share a
  high-contrast `:focus-visible` outline, including the controls inside the
  Orbit lab, Moon phases, and Eclipses panels.
- **44 px touch targets.** On screens up to 1100 px wide, mode buttons,
  language and music controls, time toggles, world buttons, lab presets,
  sliders, checkboxes, and lesson controls have at least a 44 px interactive
  size. The checkbox itself grows to 24 px inside a 44 px label.

### Changed

- **Header and narrow-screen spacing.** The version pill now hides through
  1480 px, the mode navigation uses its own row through 1100 px, and the time
  navigation, lesson frame, and lab panels sit below it with clear gaps. This
  removes the Russian header collision when the motion toggle is visible and
  prevents the navigation from touching a panel at 1081–1100 px.
- **Icon-only controls keep their names.** At phone widths the music and motion
  buttons hide only their visual labels and retain their accessible names. At
  360 px and below the brand reduces to its mark while the heading remains
  available to assistive technology.
- The skip link is translated in English, Spanish, Russian, and Turkish.

### Tests

- Playwright grows from 32 to **36 scenarios**. The new accessibility cases
  check the main landmark, the localized skip link and its focus handoff, and
  44 px touch targets with no overlap at 390 and 320 px.

## [0.8.1] — 2027-01-01

### Changed

- **Asteroids no longer draw a trail.** The gradient streak behind each rock
  was removed; the bodies now move as plain silhouettes over the star field.
- **Three distinct asteroid types.** The scene shows a small icy shard
  (9 px), a warm-gray cratered rock (18 px), and a large dark boulder (32 px).
  Each has its own outline, shading, craters, and drift speed; the larger
  bodies move more slowly for a sense of depth.

## [0.8.0] — 2026-12-31

### Added

- **Animated sky behind the Lessons window.** The hub, lesson player, and
  quiz screens share a scene of three drifting asteroids over a star field. The objects are small DOM elements moved by CSS transforms, so
  they are composited without a JavaScript draw loop. The animation pauses
  when the Lessons tab is inactive, another browser tab hides the page, or
  `prefers-reduced-motion` is set; under reduced motion the objects stay
  visible as a still scene.
- A scene layer behind the scrollable lesson panel, so the stars and asteroids
  stay put while lesson and quiz content scrolls.

### Changed

- **Glass lesson windows.** The Lessons hub, lesson steps, quiz questions,
  review rows, achievement cards, and option lists now use translucent
  surfaces over the animated sky. Text-bearing panels stay denser than the
  window behind them to keep contrast.
- **Fixes for the header toolbar.** The version pill is hidden below 1401 px
  and the header controls are compact between 1081 and 1400 px, preventing
  the Russian and Turkish pill labels from overlapping the mode navigation.
  Below 1060 px the mode navigation moves to its own row above the lesson
  window, so it no longer collides with the brand or the action buttons.
- The Lessons frame receives a single outer glass shell; the mode navigation
  and lesson window keep a visible gap at every supported width.

## [0.7.0] — 2026-12-31

### Added

- **Achievement badges** on the Lessons hub: ten badges for lesson
  milestones (first lesson, five lessons, the whole curriculum), perfect quiz
  scores (first perfect score and all three quizzes), mastery of each unit
  (every lesson in the unit plus its quiz), and practice streaks of three and
  seven days. Each badge shows its earned or locked state and progress toward
  the target.
- A **Badge unlocked** notice on lesson completion and quiz result screens,
  including the names of the new badges, with a matching screen-reader
  announcement.
- Achievement titles, descriptions, status labels, and notices in English,
  Spanish, Russian, and Turkish.

### Changed

- Badges are derived from the existing lesson, quiz, and activity records, so
  no storage key changes and learners with existing progress receive credit
  immediately. Resetting progress clears the badges with their records.

## [0.6.0] — 2026-12-31

### Added

- **Unified progress dashboard** on the Lessons hub: an overall course
  percentage for finished items (completed lessons plus passed quizzes),
  completed lessons out of ten, passed quizzes out of three with the number
  tried, and the current and best daily streaks.
- A browser-local **activity record** under
  `astrolab-school.activity-progress.v1`. Answering a lesson check (right or
  wrong) or submitting a unit quiz marks that local calendar day once.
- **Reset progress**, available from the dashboard with an inline
  confirmation step. It clears lesson checks, quiz scores and attempts, and
  streak history together; Cancel leaves everything untouched.

### Changed

- The hub’s single lesson counter became a summary card that combines lessons,
  quizzes, and practice days. Existing lesson and quiz storage keys and
  records are unchanged.
- Progress labels and reset controls are translated into English, Spanish,
  Russian, and Turkish alongside the rest of the interface.

## [0.5.0] — 2026-12-31

### Added

- **Four language versions.** The interface, lab panels and canvas captions,
  fact cards, all ten mini-lessons, and all three unit quizzes are available
  in **English, Spanish, Russian, and Turkish**.
- A compact **EN / ES / RU / TR** selector in the header. The choice is saved
  under `astrolab-school.locale.v1`, and a language can be shared with
  `?lang=es`, `?lang=ru`, or `?lang=tr`. A first visit with no saved choice
  follows the browser language when it is one of the four.
- Spanish, Russian, and Turkish translations for the lesson and quiz content
  live as overlays in `src/i18n/content/`, so lesson IDs, answer keys, lab
  setups, and progress records stay language-independent.

### Changed

- Static markup in `index.html` is localized at startup through reverse
  lookup of the English shell, keeping one readable copy of the markup.
- Fact cards and live science read-outs use the selected locale’s number
  formatting, while progress keys remain shared across languages.
- Switching languages reloads once so every generated label, canvas caption,
  and dictionary is rebuilt cleanly; the open lab or lesson stays in the URL
  hash.

## [0.4.1] — 2026-12-31

### Added

- **Quiet distant meteors.** A faint meteor crosses the far background every
  8–20 seconds, with at most two active at once. Each streak fades in and out
  over about a second, sits behind the planets and stars, and freezes with the
  rest of the sky when motion is paused or `prefers-reduced-motion` is set.

### Changed

- **A richer night sky in the 3D planetarium.** The star field is drawn with a
  per-star shader instead of uniform square points. Stars now vary in size,
  brightness, and temperature from cool orange to blue-white, with a tight
  core and a soft halo. Nearer layers lean larger and brighter while soft glow
  patches add depth to the diagonal galactic band, and a small fraction of
  stars breathe slowly.

## [0.4.0] — 2026-12-31

### Added

- **Lessons** tab, a fifth top-level mode with its own hub and lesson player.
  - The hub shows progress across available lessons, and each card opens a
    four-step path: **Goal → Idea → Try it → Check**.
  - The first mini-lesson, **Why does the Moon change shape?**, uses a pause
    in the Moon lab at First Quarter so learners can compare the top view with
    the view from Earth before returning to the lesson.
  - Three low-stakes checks per lesson give immediate feedback and explanations.
    Wrong answers can be tried again; a lesson is complete once all three
    checks are solved.
  - Progress is saved in the browser under `astrolab-school.lesson-progress.v1`
    with validation and graceful fallback when storage is unavailable. No
    account, network request, or personal data is involved.
  - Deep links: `#lessons` opens the hub and `#lesson-moon-phases` opens the
    first lesson directly.
- Four more mini-lessons join the first lesson, each opening its lab with a
  ready task:
  - **When the Moon covers the Sun** — solar eclipses: Sun → Moon → Earth, the
    lunar shadow, and total, partial, and annular views in the Solar lab.
  - **Why not every full moon?** — lunar eclipses and eclipse seasons, using
    Lunar mode, the node line, and the 5.1° orbital tilt.
  - **Orbits are ellipses** — Kepler's first law with the paused Comet preset,
    perihelion and aphelion labels, and eccentricity.
  - **Equal areas, unequal speeds** — Kepler's second law with the Comet preset
    and equal-area wedges switched on; the lab runs so speed can be observed.
- Five lessons complete the ten-lesson curriculum:
  - **Farther out, a longer year** — Kepler's third law, T² = a³, using the
    paused Earth preset and the Orbit lab's check readout.
  - **A tour of the Solar System** — planet order and groups on the paused
    planetarium overview.
  - **A day, a year, and a tilt** — rotation, orbit, and Earth's 23.4° axial
    tilt; the planetarium opens focused on Earth with motion running unless
    reduced motion is requested.
  - **Rocky worlds and gas giants** — comparing diameters and planet families
    on the paused planetarium view of Jupiter.
  - **How big is the Solar System?** — astronomical units and why the model
    compresses distance.
- The Lessons hub now shows all ten lesson cards with progress out of ten, and
  each task card describes how its lab will open.
- Five-tab mode navigation now uses short visible labels (`3D`, `Orbit`,
  `Moon`, `Eclipses`, `Lessons`) on narrow phones while keeping full
  accessible names and desktop labels.
- **Three unit quizzes** at the end of the course, each with five questions and
  explanations:
  - **Moon and eclipses** covers lessons 1–3: phases, solar eclipses, and why
    eclipses do not happen at every full moon.
  - **Orbits and Kepler** covers lessons 4–6: ellipses, equal areas, and
    T² = a³.
  - **The Solar System** covers lessons 7–10: planet order and groups, Earth's
    day, year, and tilt, and the scale of the Solar System.
- Quiz questions can be changed before checking; the check button stays
  disabled until all five answers are selected. Results show the score, a
  question-by-question review with the correct answer for any mistake, and the
  explanation.
- Quiz progress is stored separately from lesson progress under
  `astrolab-school.quiz-progress.v1`, keeping the best score, attempt count,
  and last answers in the browser. Deep links: `#quiz-moon-and-eclipses`,
  `#quiz-orbits-and-kepler`, and `#quiz-solar-system`.

## [0.3.1] — 2026-12-31

### Changed

- **Breathing room in the 3D overview.** The scene's compressed orbit scale now
  uses a larger base and logarithmic spread (base 4.4, log scale 7 instead of
  4; Neptune's orbit moves from 17.96 to 28.48 scene units). Every planet keeps
  a wider gap from its neighbors, so the inner system no longer crowds the Sun.
  The overview camera still fits all eight orbits inside the unobstructed part
  of the canvas on desktop and mobile.
- **Labels no longer collide.** After CSS2D projection, a lightweight layout
  pass measures real screen-space label rectangles and hides lower-priority
  labels that would overlap a higher-priority one. The selected world wins,
  followed by Earth, the Sun, and the remaining planets. The Moon label appears
  only when Earth or the Moon is selected or the camera is close to it.
- **Speed is highlighted.** The global Speed pill now has an icy blue border
  and glass sheen, the "Speed" label is bright cyan with a glowing dot, and the
  active Simulation / Real time button keeps a warm amber glow inside it.
- **Light glassmorphism across the interface.** The header controls, world
  list, mode and time navigation, information card, and lab panels use
  layered translucent gradients, top-edge highlights, and saturating blur so
  controls stay legible over the star field. All layouts still fit from 320 px
  phones to desktop widths without horizontal overflow.

## [0.3.0] — 2026-12-31

### Added

- **Eclipses** tab, a fourth Canvas 2D laboratory, with deep link `#eclipses`.
  - **Solar and lunar** views switch between a new-moon solar eclipse and a
    full-moon lunar eclipse.
  - **Node-line angle** (0–60°) shows the lunar orbit's tilt relative to the
    Sun–Earth line. The two amber nodes, the tilted orbit frame, the Moon's
    offset, and the shadow cones update together.
  - **Inclination slider** (0–10°, default 5.145°) shows that a flat lunar
    orbit would line up for eclipses every month, while the real 5.1° tilt
    keeps them to the eclipse seasons.
  - **Classification and readout**: no eclipse, partial, annular, or total,
    with a coverage percentage, eclipse-season state, and plain-language
    explanation.
- **Eclipse geometry module** (`src/domain/eclipses.ts`): angular radii of
  Sun and Moon, umbra/penumbra geometry at lunar distance, disc-overlap area,
  eclipse classification at syzygy, and eclipse-season screening; covered by
  15 unit tests.
- Eclipses lab screenshots for desktop and mobile, and unit/browser tests.

### Changed

- Canvas 2D labs lazy-load their offscreen bitmaps and only draw while active;
  hidden labs stop rendering, improving performance on software-rendered
  devices. The static Eclipse diagram paints only when controls change.
- Inactive Canvas labs initialise lazily, so the planetarium's first view
  stays responsive.

### Fixed

- Corrected Earth's umbra angular formula in the eclipse model after the unit
  tests caught an error (Earth's shadow edge uses Earth's radius at lunar
  distance, not the Sun's position).
## [0.2.1] — 2026-12-30

### Added

- Global **Speed** switch with two modes: **Simulation** (accelerated pace for
  a quick overview) and **Real time** (one physical second per elapsed
  second). The setting applies to the planetarium's orbits and axial spin,
  the Orbit lab simulation, and the Moon-phase cycle. Switching changes only
  the rate; each model continues from its current position or phase without
  jumping. Real time continues from the illustrative starting state and is not
  a live ephemeris for today's sky positions.
- Unit checks for the real-time rate helpers and a Playwright scenario that
  verifies the switch in Orbit lab and Moon phases on desktop and mobile.

### Changed

- The Moon phases sunlight indicator was redrawn as three warm, fading arrows
  with a "Sunlight →" label instead of five faint horizontal lines. These
  arrows are intentional: they show that sunlight arrives from the left and
  stop before Earth so they read as light rays rather than stripes.

## [0.2.0] — 2026-12-30

### Added

- Mode navigation between **Planetarium**, **Orbit lab**, and **Moon phases**,
  with deep links (`#earth`, `#orbit-lab`, `#moon-phases`, and so on) and
  per-mode pause/resume labels.
- **Orbit lab**, a Canvas 2D Kepler laboratory:
  - presets for Mercury, Venus, Earth, and Mars using approximate NASA
    reference elements, plus a clearly labeled illustrative comet;
  - semi-major-axis and eccentricity sliders with a live ellipse, perihelion,
    aphelion, period, and the `T² = a³` check;
  - live distance and speed readouts driven by the vis-viva law;
  - a velocity arrow, a labelled scale bar, and optional equal-area wedges
    comparing perihelion and aphelion sweeps;
  - reset, pause, and resume controls, plus a unit-tested Kepler-equation
    solver.
- **Moon phases lab**, a Canvas 2D top-down Earth–Moon view:
  - sunlight arriving from the left, a correctly half-lit Moon in orbit, and
    an inset showing the phase visible from Earth;
  - eight named phases, illumination percentage, a day-since-new-moon slider,
    quick jumps to the four principal phases, and automatic cycle playback;
  - a note distinguishing the 29.53-day synodic month from the 27.32-day
    sidereal month.
- Both 2D labs use the standard Canvas 2D API and remain available when WebGL 2
  cannot start; the header pause control resumes the active lab.
- Optional generative space-ambient soundtrack, synthesized in the browser
  with the Web Audio API: slow D-major pads, a low drone, soft filtered air,
  sparse bell tones, and a gentle echo. The header **Music** control fades the
  sound in and out; there are no audio files, extra downloads, or runtime
  network requests. Music remains off until the learner starts it, respecting
  browser autoplay rules.
- Unit checks for the Kepler solver, third law, vis-viva speed, equal-area
  sectors, the Moon phase model, and the ambient harmony definitions; browser
  scenarios for the planetarium, music toggle, Orbit lab, and Moon phases on
  desktop and mobile.

### Changed

- Slowed illustrative motion by half: an Earth year now takes about 36 seconds
  on screen (previously 18 s), and an Earth day about 48 seconds (previously
  24 s). The relative order of periods and the pause/resume behaviour are
  unchanged.
- The top bar now keeps compact labels for the motion and music controls on
  narrow screens.
- The loading screen now prepares the planetarium, Orbit lab, and Moon phases
  together; hidden labs stop their animation loops when another mode is active.

### Deferred

- Solar and lunar eclipses remain planned as the next visual feature to
  complete the original v0.2 roadmap scope.

## [0.1.0] — 2026-12-30

### Added

- Initial Vite, TypeScript, and Three.js web application with a full-screen 3D
  Solar System.
- Textured Sun, eight planets, and Earth's Moon, plus Saturn's rings.
- Procedural star field and solar glow, orbit lines, axial tilt, illustrative
  orbital motion, and tidally locked Moon rotation.
- Accessible world navigation, direct click/tap picking, camera focus and
  tracking, keyboard camera controls, motion pause/resume, collapsible fact
  cards, reduced-motion handling, and a WebGL fallback message.
- NASA NSSDCA reference facts and highlights in English for all ten bodies.
- CC BY 4.0 body and ring textures, checksums, attribution, and an original SVG
  favicon.
- Vitest unit tests, Playwright desktop and mobile browser scenarios, and
  reference screenshots.

### Known limitations

- The view is schematic: sizes, distances, positions, and motion rates are
  compressed and are not a live ephemeris.
- Orbit experiments, phase and eclipse lessons, quizzes, and saved progress
  are not implemented yet.
- The application is not yet publicly deployed.
