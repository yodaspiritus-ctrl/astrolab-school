# Roadmap

This roadmap describes the intended direction of AstroLab School. The first
implementation milestone is on `main`; later items are planned work and the
application has not yet been publicly deployed. Timelines are planning
estimates, not commitments. Progress is tracked through issues and milestones
in this repository. See [CHANGELOG.md](../CHANGELOG.md) for what is currently
implemented.

## Release milestones

| Version | Scope | Planning estimate | Status |
|---|---|---|---|
| **v0.1** | 3D planetarium, OrbitControls, star field | 3 weeks | Implemented on `main` |
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks | Planned |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks | Planned |
| **v1.0** | Gamification, progress, mobile layout | 4 weeks | Planned |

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
4. Localize the project into at least two languages, including Russian and
   English.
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

The stack is Vite, TypeScript, Three.js, and plain DOM/CSS. The next milestone,
v0.2, will turn the planetarium into an orbit laboratory and add Moon phases
and eclipses. It is not yet implemented.
