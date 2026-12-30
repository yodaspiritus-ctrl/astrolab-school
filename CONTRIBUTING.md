# Contributing to AstroLab School

Thank you for helping make astronomy more accessible, visual, and engaging for
school students. Contributions of every size are welcome, from lesson
corrections and translations to visualization code, accessibility reviews, and
classroom feedback.

## Ways to contribute

- **Developers:** simulation scenes, interface work, rendering, tests, and
  performance improvements.
- **Teachers and methodologists:** mini-lessons, quizzes, lesson plans, and
  classroom pilot feedback.
- **Artists and designers:** visual style, illustrations, textures, models,
  and accessible interface design.
- **Translators:** localization of learning content and the interface.
- **Student and developer reviewers:** finding confusing explanations,
  accuracy issues, and usability problems.
- **Partner organizations:** grants, expertise, infrastructure, and help with
  school pilots.

## Project principles

Contributions should respect the project's core commitments:

- Educational value comes first. Content should be accurate, age-appropriate,
  and understandable for students in grades 5–11.
- No advertising, tracking, or collection of students' personal data.
- Accessibility is part of acceptance: consider keyboard use, screen readers,
  contrast, text alternatives, and small screens.
- Students and teachers are partners, not an audience to exploit.
- Keep the repository, documentation, code, and initial learning content in
  English until localization work begins.

## Before you start

The Solar System labs (3D planetarium, Orbit lab, Moon phases, and Eclipses)
are implemented on `main`. Read the setup and project layout in
[README.md](README.md), then review
[docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md) and
[docs/ROADMAP.md](docs/ROADMAP.md) before opening an issue or a pull request.

## Local development

Requirements: Node.js 22.13 or newer and pnpm 11.

```sh
pnpm install
pnpm dev          # start Vite on a local URL
pnpm typecheck    # TypeScript checks
pnpm test         # Vitest unit suite
pnpm build        # optimized static build
pnpm test:e2e     # Playwright desktop and mobile browser scenarios
```

The first browser-test run needs `pnpm exec playwright install chromium`. The
browser suite builds and previews the app itself. When a headless environment
cannot create WebGL, keep the checks headless-friendly and verify visual
changes in a real browser with a GPU or a software-rendered WebGL backend.

## Workflow

1. Read [README.md](README.md), [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md),
   and [docs/ROADMAP.md](docs/ROADMAP.md).
2. Open or find an issue in the repository that describes the problem or
   proposal.
3. For a large change, discuss the approach in an issue before investing
   significant effort.
4. Use a clear pull request description: what changed, why it helps learners,
   and how it was checked.
5. Keep new or changed reference facts separate from the schematic scene
   parameters, and explain the simplifications where learners will see them.
6. Include focused tests for new helpers and user-visible behaviours. Run the
   unit suite, typecheck, and production build before requesting review.
7. Update [CHANGELOG.md](CHANGELOG.md) for notable user-visible changes, and
   update attribution files when adding third-party media.

## Scientific and classroom accuracy

Learning materials should state sources when they rely on specific numerical
values or recent research. Simulations should make their simplifications
visible to learners rather than presenting a model as a perfect scale replica.
When in doubt, ask for review from a teacher or subject specialist.

## Licensing

By contributing, you agree that your source-code contributions are licensed
under the MIT License and that your educational content contributions are
licensed under CC BY-SA 4.0. See [LICENSE](LICENSE) and
[CONTENT_LICENSE.md](CONTENT_LICENSE.md).

Do not submit material you do not have the right to license in this way.
