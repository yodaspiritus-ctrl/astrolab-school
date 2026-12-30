# Changelog

All notable changes to AstroLab School are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

Planning for v0.2: interactive orbit experiments, Moon phases, and eclipses.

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
