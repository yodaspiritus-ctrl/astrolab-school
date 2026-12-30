# AstroLab School

> Astronomy you can touch — even if your hands are on the other side of the planet.

**AstroLab School** is a free, interactive astronomy learning web application for students in grades 5–11. It is designed to turn flat textbook pages into a hands-on planetarium: explore the Solar System in 3D, experiment with orbits, discover why eclipses happen, and complete short lessons with low-stakes quizzes.

The application is intended to run in any modern browser, with no installation and no account required. Open source, open educational content, zero ads, and zero tracking.

> **Project status:** Foundation stage. This repository currently holds the project brief and planning documents. The application itself has not been implemented yet.

## Why AstroLab School?

Astronomy is one of the most visual subjects in school, yet it is often taught through static pictures and formulas. Textbooks cannot easily convey scale, motion, or cause and effect: teachers lack the time and tools to build interactives, students lack the motivation to dig into formulas, and parents lack a clear way to help.

As a result, topics from Moon phases to Kepler's laws can become a list of facts to memorize instead of a living picture of the world. AstroLab School aims to make that picture interactive and accessible.

## Planned experience

- **3D planetarium** — explore the Solar System by rotating, zooming, and inspecting it from any angle.
- **Orbit simulator** — experiment with Kepler's laws and see the result of changing orbital parameters.
- **Moon phases and eclipses** — visualize how illumination and shadows explain what we observe.
- **Mini-lessons** — 5–10 minutes each: goal, theory, interactive activity, and three questions.
- **Quizzes** — low-stakes knowledge checks with no grades and no stress.
- **Gamification** — badges and progress that support engagement, stored locally in the browser.

All of this is planned for one browser tab, on any device, without installation, accounts, ads, or tracking.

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

| Version | Scope | Planning estimate |
|---|---|---|
| **v0.1** | 3D planetarium, camera controls, star field | 3 weeks |
| **v0.2** | Orbit simulator, Moon phases, eclipses | 3 weeks |
| **v0.3** | 10 mini-lessons and 3 quizzes | 4 weeks |
| **v1.0** | Gamification, progress, mobile layout | 4 weeks |

See [docs/ROADMAP.md](docs/ROADMAP.md) for the full list of goals. Estimates are plans, not delivery commitments.

## Visual assets

The first texture pack is ready for the future planetarium:

![Preview of the Sun, Moon, and eight planet textures](assets/textures/preview.jpg)

It includes ten **2048 × 1024 equirectangular color textures**: the Sun, the
Moon, and all eight planets. The images are ready to be wrapped around spheres
when the 3D scene is implemented. See
[assets/textures/README.md](assets/textures/README.md) for file notes and usage
guidance, and
[assets/textures/ATTRIBUTION.md](assets/textures/ATTRIBUTION.md) for CC BY 4.0
credit and source details.

## Project structure

```text
astrolab-school/
├── README.md                 Project overview and entry point
├── CONTRIBUTING.md           How to contribute, regardless of role
├── LICENSE                   MIT license for source code
├── CONTENT_LICENSE.md        CC BY-SA 4.0 statement for educational content
├── .gitignore                Dependencies, build output, environment files, OS junk
├── .gitattributes            Binary handling for media files
├── assets/
│   └── textures/             CC BY 4.0 celestial-body textures and attribution
└── docs/
    ├── PROJECT_BRIEF.md      Full project description and mission
    └── ROADMAP.md            Short-term, mid-term, and long-term goals
```

The application stack and source layout will be added when implementation starts. The planned product scope is described in the documents above; no application code is present yet.

## Project language

The repository, documentation, source code, and initial learning content are in English. Localization of the application is a later goal.

## Contributing

AstroLab School welcomes developers, teachers and methodologists, artists and designers, translators, and partner organizations. You can start with the contributor roles and ground rules in [CONTRIBUTING.md](CONTRIBUTING.md).

Project ideas and proposals should be discussed in an issue before large changes are made. Please read the project brief and roadmap first.

## License

- **Source code:** [MIT](LICENSE).
- **Educational content** — lesson texts, quiz questions, teacher guides, and other learning materials — is licensed under [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/). See [CONTENT_LICENSE.md](CONTENT_LICENSE.md).
- **Third-party visual assets** — the celestial-body textures in `assets/textures` — are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with attribution in [assets/textures/ATTRIBUTION.md](assets/textures/ATTRIBUTION.md).

AstroLab School is an education-only project. It does not collect personal data from students, display advertisements, or share student data with third parties.

---

**AstroLab School — astronomy you can touch. Free. Open. For everyone.**
