import type { MiniLesson } from '../domain/lessons';

/** The v0.3 curriculum target: ten mini-lessons, released progressively. */
export const PLANNED_LESSON_COUNT = 10;

/**
 * Authored mini-lessons. Each one is self-contained and uses an existing lab
 * for its "Try it" step, so the classroom logic stays in the domain modules.
 */
export const MINI_LESSONS: readonly MiniLesson[] = [
  {
    id: 'moon-phases',
    number: 1,
    title: 'Why does the Moon change shape?',
    subtitle: 'The Moon never changes its shape — we just see its sunlit half from different angles.',
    summary: 'Meet the lit half, follow the orbit, and see why Earth’s shadow is not the answer.',
    gradeBand: 'Grades 5–8',
    minutes: 5,
    lab: 'moon-phases',
    labLabel: 'Moon lab',
    goal: 'Explain why the Moon looks different each night, and why the Moon itself never changes shape.',
    objectives: [
      'Describe why exactly half of the Moon is lit at any moment.',
      'Link the Moon’s orbit to the phases we see from Earth.',
      'Explain why the Moon’s phases are not caused by Earth’s shadow.',
    ],
    theory: [
      {
        heading: 'Half is always lit',
        body: 'The Moon is a ball of rock with no light of its own. The Sun lights one half of it; the other half is dark. That does not change — not even when the Moon looks completely dark to us.',
      },
      {
        heading: 'Orbit changes the view',
        body: 'The Moon travels around Earth once a month. As it moves, we see the lit half from a different angle. Sometimes the lit side faces away from us; sometimes we see a thin slice; sometimes the whole sunlit face.',
      },
      {
        heading: 'Phases are not Earth’s shadow',
        body: 'The curved edge of the bright part is our view of the sunlit half, not Earth’s shadow. Earth’s shadow reaches the Moon only during a lunar eclipse, at full moon.',
      },
    ],
    keyIdea: 'The Moon never loses its lit half. From Earth, we just see more or less of it as the Moon orbits us.',
    task: {
      title: 'Follow the sunlight',
      intro: 'The Moon lab opens paused at First Quarter. Use the top view and the Earth-view inset to see where the bright part comes from.',
      instructions: [
        'Find the Moon in the top view. Which half is lit — the half facing the Sun or the half facing away?',
        'Look at the round inset. From Earth, what part of the Moon is bright?',
        'Move the day slider to New Moon, Full Moon, then back to First Quarter. Notice what changes — the Moon’s lit half or our view of it?',
      ],
      setup: { moonDay: 7.38, pauseMotion: true },
      setupNote: 'The Moon lab opens paused at First Quarter.',
    },
    questions: [
      {
        id: 'moon-phases-q1',
        prompt: 'Why does the Moon look partly bright at First Quarter?',
        options: [
          'It gives off its own light that fades and grows.',
          'We see part of the Moon’s sun-lit half.',
          'Earth’s shadow covers the dark part.',
        ],
        correctIndex: 1,
        explanation:
          'The Sun lights half of the Moon at every moment. At First Quarter, we see the sunlit half from the side, so half of the visible disc is bright.',
      },
      {
        id: 'moon-phases-q2',
        prompt: 'At new moon, where is the Moon?',
        options: [
          'Between Earth and the Sun.',
          'On the side of Earth opposite the Sun.',
          'Directly above Earth’s North Pole.',
        ],
        correctIndex: 0,
        explanation:
          'At new moon, the Moon is between Earth and the Sun. Its lit half faces away from us, so the side we see is dark.',
      },
      {
        id: 'moon-phases-q3',
        prompt: 'What causes the Moon’s everyday phases?',
        options: [
          'Earth’s shadow falling on the Moon.',
          'Clouds dimming different parts of the Moon.',
          'Our changing view of the Moon’s sun-lit half as it orbits Earth.',
        ],
        correctIndex: 2,
        explanation:
          'Phases come from our viewpoint, not from a shadow. Earth’s shadow falls on the Moon only at full moon, during a lunar eclipse.',
      },
    ],
    takeaway: 'The Moon does not shrink and grow. As it orbits Earth, our view of its sun-lit half changes.',
  },
  {
    id: 'solar-eclipses',
    number: 2,
    title: 'When the Moon covers the Sun',
    subtitle: 'A solar eclipse is the Moon’s shadow reaching Earth — possible only at new moon.',
    summary: 'Follow the Moon’s shadow to the ground and see why solar eclipses are rare.',
    gradeBand: 'Grades 5–8',
    minutes: 5,
    lab: 'eclipses',
    labLabel: 'Eclipse lab',
    goal: 'Explain why a solar eclipse happens only at new moon, and why the Moon sometimes covers the Sun completely and sometimes leaves a bright ring.',
    objectives: [
      'Identify the Sun → Moon → Earth order during a solar eclipse.',
      'Connect the Moon’s shadow to the eclipse people see on Earth.',
      'Tell an annular solar eclipse from a total or partial one.',
    ],
    theory: [
      {
        heading: 'A shadow in the right place',
        body: 'At new moon, the Moon passes between Earth and the Sun. If the Moon’s shadow reaches Earth, people inside that shadow see a solar eclipse.',
      },
      {
        heading: 'Why not every new moon?',
        body: 'The Moon’s orbit is tilted by about 5° to Earth’s orbital plane. Most new moons pass a little above or below the Sun in our sky, so the shadow misses Earth.',
      },
      {
        heading: 'Total, partial, or annular',
        body: 'Depending on the Moon’s distance and the exact alignment, the Moon can cover the Sun completely (total), leave a bright ring around it (annular), or cover only part of it (partial).',
      },
    ],
    keyIdea: 'A solar eclipse is the Moon’s shadow falling on Earth. The tilted lunar orbit makes that alignment rare.',
    task: {
      title: 'Find the Moon’s shadow',
      intro: 'The Eclipse lab opens in Solar mode with the nodes aligned. Follow the Sun → Moon → Earth line, then move the node line away and watch the eclipse disappear.',
      instructions: [
        'Find the Moon between Earth and the Sun. Which way does its shadow point?',
        'Read the result: is the Sun fully covered, or is there a bright ring left?',
        'Move the node-line angle to 20°. Where does the Moon’s shadow go now? Return the node to 0° when you are done.',
      ],
      setup: {
        eclipseKind: 'solar',
        eclipseNodeDeg: 0,
        eclipseInclinationDeg: 5.145,
      },
      setupNote: 'The Eclipse lab opens in Solar mode with the nodes aligned.',
    },
    questions: [
      {
        id: 'solar-eclipses-q1',
        prompt: 'Where is the Moon during a solar eclipse?',
        options: [
          'Between Earth and the Sun.',
          'Behind Earth, inside its shadow.',
          'Between Mars and Jupiter.',
        ],
        correctIndex: 0,
        explanation:
          'A solar eclipse happens at new moon, when the Moon passes between Earth and the Sun and its shadow reaches Earth.',
      },
      {
        id: 'solar-eclipses-q2',
        prompt: 'Why does a solar eclipse not happen at every new moon?',
        options: [
          'The Moon’s orbit is tilted, so its shadow usually misses Earth.',
          'The Sun shines only during some new moons.',
          'The Moon is always too far away at new moon.',
        ],
        correctIndex: 0,
        explanation:
          'The lunar orbit tilts by about 5° to Earth’s orbital plane. Usually the new moon passes above or below the Sun, and only an alignment near a node lets the shadow touch Earth.',
      },
      {
        id: 'solar-eclipses-q3',
        prompt: 'What is an annular solar eclipse?',
        options: [
          'The Moon covers the Sun completely.',
          'The Moon covers only the outer edge of the Sun.',
          'The Moon leaves a bright ring of sunlight around itself.',
          'Earth’s shadow covers the Moon.',
        ],
        correctIndex: 2,
        explanation:
          'Annular means ring-shaped. When the Moon’s disc is a little too small to cover the Sun completely, a bright ring of sunlight remains around the dark Moon.',
      },
    ],
    takeaway: 'A solar eclipse is the Moon’s shadow on Earth, visible only when the Sun, Moon, and Earth line up near a node.',
  },
  {
    id: 'lunar-eclipses',
    number: 3,
    title: 'Why not every full moon?',
    subtitle: 'Lunar eclipses are Earth’s shadow on the Moon — rare because the lunar orbit is tilted.',
    summary: 'Earth’s shadow is huge, so why does the Moon miss it almost every month?',
    gradeBand: 'Grades 5–8',
    minutes: 5,
    lab: 'eclipses',
    labLabel: 'Eclipse lab',
    goal: 'Explain why a lunar eclipse happens at full moon and why eclipse seasons are rarer than full moons.',
    objectives: [
      'Describe Earth’s shadow falling on the Moon during a lunar eclipse.',
      'Use the node line and lunar orbit tilt to explain why most full moons miss the shadow.',
      'Explain why eclipses come in seasons rather than every month.',
    ],
    theory: [
      {
        heading: 'Earth casts a long shadow',
        body: 'At full moon, Earth sits between the Sun and the Moon. When the Moon passes through Earth’s shadow, sunlight is blocked and the Moon turns darker: a lunar eclipse.',
      },
      {
        heading: 'The tilted orbit makes most full moons miss',
        body: 'The Moon’s orbit is tilted by about 5° to Earth’s orbital plane. Most months, the full moon passes just above or below Earth’s shadow instead of through it.',
      },
      {
        heading: 'Eclipse seasons',
        body: 'The lunar orbit crosses Earth’s orbital plane along a line called the line of nodes. Twice a year that line points near the Sun, opening an eclipse season: a few weeks when an eclipse is possible.',
      },
    ],
    keyIdea: 'A lunar eclipse needs the Moon to pass through Earth’s shadow. The tilted lunar orbit and the changing node line limit that chance to eclipse seasons.',
    task: {
      title: 'Aim Earth’s shadow',
      intro: 'The Eclipse lab opens in Lunar mode with the nodes aligned. Find Earth’s shadow, then move the node line and watch the Moon leave the shadow.',
      instructions: [
        'Find Earth’s shadow stretching away from the Sun and the Moon inside it.',
        'Read the result. Is the Moon fully inside the dark umbra or only partly in the shadow?',
        'Move the node-line angle to 20°. Does the Moon still pass through Earth’s shadow? Return the node to 0° when you are done.',
      ],
      setup: {
        eclipseKind: 'lunar',
        eclipseNodeDeg: 0,
        eclipseInclinationDeg: 5.145,
      },
      setupNote: 'The Eclipse lab opens in Lunar mode with the nodes aligned and a 5.1° lunar tilt.',
    },
    questions: [
      {
        id: 'lunar-eclipses-q1',
        prompt: 'At which moon phase can a lunar eclipse happen?',
        options: ['New moon.', 'Full moon.', 'First quarter.', 'Last quarter.'],
        correctIndex: 1,
        explanation:
          'A lunar eclipse happens at full moon, when Earth is between the Sun and the Moon and the Moon can enter Earth’s shadow.',
      },
      {
        id: 'lunar-eclipses-q2',
        prompt: 'Why does every full moon not produce a lunar eclipse?',
        options: [
          'Earth’s shadow is too small to reach the Moon.',
          'The Moon’s orbit is tilted, so it usually passes above or below Earth’s shadow.',
          'The Moon stops orbiting Earth at full moon.',
        ],
        correctIndex: 1,
        explanation:
          'The lunar orbit tilts by about 5°. Most full moons pass above or below Earth’s shadow. Only a full moon near an eclipse season can pass through it.',
      },
      {
        id: 'lunar-eclipses-q3',
        prompt: 'What is an eclipse season?',
        options: [
          'The part of the year when the Sun is closest to Earth.',
          'The weeks when the Moon is closest to Earth.',
          'A time when the line of nodes points near the Sun, so eclipses are possible.',
        ],
        correctIndex: 2,
        explanation:
          'Twice a year the node line lines up with the Sun–Earth direction. During those windows a new or full moon can fall near the alignment needed for an eclipse.',
      },
    ],
    takeaway: 'Lunar eclipses are Earth’s shadow on the Moon. The tilted lunar orbit and the shifting node line limit them to eclipse seasons.',
  },
  {
    id: 'kepler-first-law',
    number: 4,
    title: 'Orbits are ellipses',
    subtitle: 'Planets and comets follow ellipses, with the Sun off-center at one focus.',
    summary: 'Stretch a circular path into a comet’s ellipse and find the Sun hiding at one focus.',
    gradeBand: 'Grades 7–10',
    minutes: 4,
    lab: 'orbit-lab',
    labLabel: 'Orbit lab',
    goal: 'Explain what an ellipse is and why the Sun sits at one focus, not at the center, of every planetary orbit.',
    objectives: [
      'Describe an orbit as an ellipse with two foci.',
      'Locate the Sun at one focus of the Orbit lab drawing.',
      'Use eccentricity to predict how stretched an orbit is.',
    ],
    theory: [
      {
        heading: 'A stretched circle',
        body: 'An ellipse is a circle stretched along one direction. It has two special points called foci. The Sun sits at one focus, not halfway between the ends.',
      },
      {
        heading: 'Eccentricity measures the stretch',
        body: 'Eccentricity runs from 0 for a perfect circle to values close to 1 for a long, narrow ellipse. Earth’s orbit is only slightly eccentric (0.017); our comet example uses 0.8.',
      },
      {
        heading: 'Perihelion and aphelion',
        body: 'The closest point to the Sun is perihelion; the farthest is aphelion. In the Orbit lab the Sun is visibly closer to the perihelion end of the ellipse than to the aphelion end.',
      },
    ],
    keyIdea: 'Planets do not travel in perfect circles, and the Sun is not at the center of their paths. It sits at one focus of an ellipse.',
    task: {
      title: 'Find the focus',
      intro: 'The Orbit lab opens paused with the Comet preset. Use the ellipse, the Sun, and the perihelion and aphelion labels to find where the Sun actually sits.',
      instructions: [
        'Find the Sun inside the comet’s orbit. Is it at the center of the ellipse or closer to one end?',
        'Compare the distance from the Sun to the perihelion label and to the aphelion label.',
        'Switch to Earth, then back to Comet. Which orbit is more stretched, and where does the Sun sit in each?',
      ],
      setup: { orbitPresetId: 'comet', orbitShowSectors: false, pauseMotion: true },
      setupNote: 'Orbit lab opens paused with the Comet preset.',
    },
    questions: [
      {
        id: 'kepler-first-law-q1',
        prompt: 'What shape do planets and comets follow around the Sun?',
        options: ['Perfect circles.', 'Ellipses.', 'Squares.', 'Spirals.'],
        correctIndex: 1,
        explanation:
          'Planets and comets follow elliptical orbits. Earth’s ellipse is only slightly stretched; a comet’s can be much more elongated.',
      },
      {
        id: 'kepler-first-law-q2',
        prompt: 'Where is the Sun in a planet’s elliptical orbit?',
        options: [
          'At the center of the ellipse.',
          'At one focus of the ellipse.',
          'At both foci.',
          'Outside the ellipse.',
        ],
        correctIndex: 1,
        explanation:
          'The Sun sits at one focus, not at the center. That is why a planet is sometimes much closer to the Sun (perihelion) and sometimes much farther away (aphelion).',
      },
      {
        id: 'kepler-first-law-q3',
        prompt: 'Which statement about eccentricity is correct?',
        options: [
          'A higher eccentricity means a more stretched orbit.',
          'Eccentricity is the time a planet takes to orbit the Sun.',
          'A circle has the largest possible eccentricity.',
        ],
        correctIndex: 0,
        explanation:
          'Eccentricity measures how stretched an ellipse is: 0 is a circle, and values close to 1 are long, narrow ellipses. Earth’s value is only 0.017.',
      },
    ],
    takeaway: 'An orbit is an ellipse with the Sun at one focus. Eccentricity describes how stretched that ellipse is.',
  },
  {
    id: 'kepler-second-law',
    number: 5,
    title: 'Equal areas, unequal speeds',
    subtitle: 'A planet sweeps out equal areas in equal times — so it moves faster when it is closer to the Sun.',
    summary: 'Watch a comet speed past the Sun and slow down at the far end of its orbit.',
    gradeBand: 'Grades 7–10',
    minutes: 5,
    lab: 'orbit-lab',
    labLabel: 'Orbit lab',
    goal: 'Use equal-area wedges to explain why an orbiting body moves fastest at perihelion and slowest at aphelion.',
    objectives: [
      'Identify perihelion as the fastest point and aphelion as the slowest point of an orbit.',
      'Compare the shapes of the equal-area wedges near perihelion and aphelion.',
      'Use the live speed and distance readouts as evidence.',
    ],
    theory: [
      {
        heading: 'Equal times, equal areas',
        body: 'Imagine drawing a line from the Sun to the comet. In a fixed amount of time, that line sweeps out the same area wherever the comet is in its orbit. This is Kepler’s second law.',
      },
      {
        heading: 'Fast near the Sun, slow far away',
        body: 'Near perihelion the comet is close to the Sun, so it must sweep a wider angle to cover the same area in the same time. Near aphelion it is far away and sweeps a narrow angle. The wedges make the difference visible: short and wide near the Sun, long and narrow far away.',
      },
      {
        heading: 'Gravity sets the trade-off',
        body: 'No engine drives the comet. The Sun’s gravity bends its path, and the balance between distance from the Sun and speed keeps the swept area constant.',
      },
    ],
    keyIdea: 'A comet moves fastest at perihelion and slowest at aphelion. Closer to the Sun, it sweeps a wider angle in the same time to cover the same area.',
    task: {
      title: 'Compare the wedges',
      intro: 'The Orbit lab opens with the Comet preset and equal-area wedges switched on. If the comet is paused, press Resume in the header, then watch one full orbit and compare the wedges at the two ends.',
      instructions: [
        'Find the two shaded wedges: an amber one near perihelion (closest to the Sun) and a blue one near aphelion (farthest).',
        'Compare their shapes. Which one is short and wide? Which one is long and narrow?',
        'Watch the live Speed readout as the comet travels. Where does it reach its highest value — near perihelion or aphelion?',
      ],
      setup: { orbitPresetId: 'comet', orbitShowSectors: true, pauseMotion: false },
      setupNote: 'Orbit lab opens with the Comet preset and equal-area wedges switched on.',
    },
    questions: [
      {
        id: 'kepler-second-law-q1',
        prompt: 'At which point of its orbit does a comet move fastest?',
        options: [
          'At aphelion, farthest from the Sun.',
          'At perihelion, closest to the Sun.',
          'At the exact center of the ellipse.',
          'It moves at the same speed everywhere.',
        ],
        correctIndex: 1,
        explanation:
          'The comet moves fastest at perihelion. Close to the Sun, it sweeps a wide angle in a short time to cover the same area as it does far away.',
      },
      {
        id: 'kepler-second-law-q2',
        prompt: 'What does Kepler’s second law say?',
        options: [
          'A planet’s speed is constant along its orbit.',
          'A line from the Sun to a planet sweeps equal areas in equal times.',
          'All planets orbit at the same distance from the Sun.',
          'The Sun sits at the center of every orbit.',
        ],
        correctIndex: 1,
        explanation:
          'Kepler’s second law says that a line joining the Sun to a planet sweeps out equal areas in equal intervals of time. That is why the planet’s speed changes along the orbit.',
      },
      {
        id: 'kepler-second-law-q3',
        prompt: 'Near perihelion, the wedge swept in a fixed time is…',
        options: [
          'short and wide.',
          'long and narrow.',
          'the same shape as at aphelion.',
          'always a complete circle.',
        ],
        correctIndex: 0,
        explanation:
          'Near perihelion the comet is close to the Sun, so it sweeps a large angle to cover the same area. The wedge is short and wide — and it moves faster there.',
      },
    ],
    takeaway: 'Closer to the Sun, an orbiting body moves faster. Equal-area wedges turn that rule into something you can see.',
  },
  {
    id: 'kepler-third-law',
    number: 6,
    title: 'Farther out, a longer year',
    subtitle: 'Kepler’s third law links a planet’s orbital period to its distance: T² = a³.',
    summary: 'Compare planet years with their distances and test Kepler’s elegant rule.',
    gradeBand: 'Grades 7–10',
    minutes: 5,
    lab: 'orbit-lab',
    labLabel: 'Orbit lab',
    goal: 'Use Kepler’s third law, T² = a³, to compare orbital periods at different distances from the Sun.',
    objectives: [
      'State Kepler’s third law in words and in symbols.',
      'Read T² = a³ for Earth, Mars, and a 2 AU orbit.',
      'Predict how orbital period changes as distance increases.',
    ],
    theory: [
      {
        heading: 'Two ways to measure an orbit',
        body: 'The semi-major axis (a) describes the size of an orbit in astronomical units (AU). The orbital period (T) is the time for one complete orbit, measured in Earth years. Earth has a = 1 AU and T = 1 year.',
      },
      {
        heading: 'Kepler’s third law',
        body: 'For planets orbiting the Sun, T² = a³ when T is in Earth years and a is in AU. Knowing the size of an orbit lets you predict its period; knowing the period lets you find the distance.',
      },
      {
        heading: 'Farther out means a longer year',
        body: 'Mars orbits at about 1.5 AU and takes about 1.88 years. An orbit at 2 AU takes about 2.83 years. Doubling the distance makes the year about 2.8 times longer, not 2 times longer.',
      },
    ],
    keyIdea: 'In Earth years and astronomical units, T² = a³. Farther from the Sun means a longer year.',
    task: {
      title: 'Test T² = a³',
      intro: 'The Orbit lab opens paused with the Earth preset so the numbers stay still while you read them. Use the fact list and the semi-major axis slider to check Kepler’s rule.',
      instructions: [
        'Read Earth’s values: a = 1.000 AU, T = 1.00 years, and the check 1.000 = 1.000. Why is Earth’s rule so simple?',
        'Click Mars. Read its a and T, then compare T² with a³. Do they agree?',
        'Set the semi-major axis to 2.000 AU. What period does the panel show? Does 2.83² ≈ 2³?',
      ],
      setup: { orbitPresetId: 'earth', orbitShowSectors: false, pauseMotion: true },
      setupNote: 'Orbit lab opens paused with the Earth preset and the T² = a³ check ready.',
    },
    questions: [
      {
        id: 'kepler-third-law-q1',
        prompt: 'Kepler’s third law links a planet’s orbital period to which property?',
        options: [
          'The planet’s diameter.',
          'The size of its orbit (semi-major axis).',
          'The length of its day.',
          'The colour of its surface.',
        ],
        correctIndex: 1,
        explanation:
          'Kepler’s third law connects the orbital period T to the semi-major axis a: T² = a³. A planet’s mass, colour, and spin do not appear in this rule.',
      },
      {
        id: 'kepler-third-law-q2',
        prompt: 'A planet orbits at a = 2 AU. What is its period in Earth years?',
        options: ['1 year.', '2 years.', 'About 2.83 years.', 'About 8 years.'],
        correctIndex: 2,
        explanation:
          'T² = a³ = 2³ = 8, so T = √8 ≈ 2.83 years. Doubling the distance makes the year about 2.8 times longer.',
      },
      {
        id: 'kepler-third-law-q3',
        prompt: 'A comet has a semi-major axis of 4 AU. How long does one orbit take?',
        options: ['2 years.', '4 years.', '8 years.', '16 years.'],
        correctIndex: 2,
        explanation:
          'T² = a³ = 4³ = 64, so T = √64 = 8 years. The rule works for comets orbiting the Sun as well as for planets.',
      },
    ],
    takeaway: 'T² = a³: farther from the Sun means a longer year. In Earth years and AU, the rule works for planets and comets alike.',
  },
  {
    id: 'solar-system-tour',
    number: 7,
    title: 'A tour of the Solar System',
    subtitle: 'One star, eight planets, and a clear order from the Sun.',
    summary: 'Walk from Mercury to Neptune and name the worlds that make up our neighbourhood.',
    gradeBand: 'Grades 5–8',
    minutes: 4,
    lab: 'planetarium',
    labLabel: 'Planetarium',
    goal: 'Name the eight planets in order from the Sun and sort them into rocky worlds and giants.',
    objectives: [
      'List the eight planets in order from the Sun.',
      'Sort the planets into rocky inner worlds and giant outer worlds.',
      'Explain why the 3D model compresses sizes and distances.',
    ],
    theory: [
      {
        heading: 'The Sun comes first',
        body: 'The Sun holds almost all of the mass in the Solar System. Eight planets orbit it: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.',
      },
      {
        heading: 'Two groups of planets',
        body: 'The first four are small rocky worlds. The last four are giants: Jupiter and Saturn are gas giants, while Uranus and Neptune are ice giants.',
      },
      {
        heading: 'A schematic neighbourhood',
        body: 'The 3D model compresses sizes and distances so every orbit fits on one screen. The order and the fact-card data are real; the on-screen scale is not.',
      },
    ],
    keyIdea: 'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. One star, eight planets, in that order.',
    task: {
      title: 'Walk from the Sun to Neptune',
      intro: 'The planetarium opens paused on the Solar System overview. Use the world list to move outward from the Sun.',
      instructions: [
        'Start with the Sun. Choose Mercury, then Venus, Earth, and Mars from the world list. Notice how close together the inner four worlds are.',
        'Continue outward: Jupiter, Saturn, Uranus, and Neptune. Which one is farthest from the Sun?',
        'Return to Overview. Try to say the eight planets in order from memory, then use the world list to check yourself.',
      ],
      setup: { viewId: 'overview', pauseMotion: true },
      setupNote: 'The planetarium opens paused on the Solar System overview.',
    },
    questions: [
      {
        id: 'solar-system-tour-q1',
        prompt: 'Which list puts the eight planets in the correct order from the Sun?',
        options: [
          'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.',
          'Mercury, Earth, Venus, Mars, Saturn, Jupiter, Uranus, Neptune.',
          'Venus, Mercury, Earth, Mars, Jupiter, Saturn, Neptune, Uranus.',
        ],
        correctIndex: 0,
        explanation:
          'The order from the Sun is Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. The inner four are rocky; the outer four are giants.',
      },
      {
        id: 'solar-system-tour-q2',
        prompt: 'Which planets are the four outer giants?',
        options: [
          'Mercury, Venus, Earth, Mars.',
          'Jupiter, Saturn, Uranus, Neptune.',
          'Earth, Mars, Jupiter, Saturn.',
        ],
        correctIndex: 1,
        explanation:
          'All four outer planets are giants: Jupiter and Saturn are gas giants, and Uranus and Neptune are ice giants.',
      },
      {
        id: 'solar-system-tour-q3',
        prompt: 'Why does the 3D model show all eight planets in one view?',
        options: [
          'The planets really are this close together.',
          'Sizes and distances are compressed so the whole system fits on screen.',
          'Neptune orbits closer to the Sun than Earth does.',
        ],
        correctIndex: 1,
        explanation:
          'The model keeps the real order and real facts, but compresses sizes and distances for clarity. In reality Neptune is about 30 times farther from the Sun than Earth.',
      },
    ],
    takeaway: 'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune: eight planets, one star, in that order.',
  },
  {
    id: 'earth-day-year-tilt',
    number: 8,
    title: 'A day, a year, and a tilt',
    subtitle: 'Earth’s spin gives day and night, its orbit gives the year, and its tilt gives the seasons.',
    summary: 'Read Earth’s fact card and watch its motion to see what makes a day, a year, and a season.',
    gradeBand: 'Grades 5–8',
    minutes: 5,
    lab: 'planetarium',
    labLabel: 'Planetarium',
    goal: 'Tell rotation from orbit and explain how Earth’s 23.4° axial tilt shapes the seasons.',
    objectives: [
      'Explain why day and night happen.',
      'Distinguish Earth’s rotation from its orbit around the Sun.',
      'Use axial tilt to explain why the hemispheres have opposite seasons.',
    ],
    theory: [
      {
        heading: 'One spin, one day',
        body: 'Earth turns on its axis once about every 24 hours. The side facing the Sun is in daylight; the side turned away is in night.',
      },
      {
        heading: 'One orbit, one year',
        body: 'Earth travels around the Sun once in about 365.2 days — one year. Earth keeps spinning while it orbits, so the day and the year happen at the same time.',
      },
      {
        heading: 'A tilt makes seasons',
        body: 'Earth’s axis is tilted 23.4° from vertical. As Earth orbits, first one hemisphere and then the other leans toward the Sun. The hemisphere leaning toward the Sun receives more direct sunlight and has longer days: it is summer there.',
      },
    ],
    keyIdea: 'Rotation makes a day, orbit makes a year, and a 23.4° tilt makes the seasons.',
    task: {
      title: 'Watch Earth in motion',
      intro: 'The planetarium opens focused on Earth with motion running. If it is paused, press Resume in the header. Use the moving Earth and its fact card to connect spin, orbit, and tilt.',
      instructions: [
        'Watch Earth turn. Find Rotation period and Orbital period in the fact card. Which one equals a day, and which one equals a year?',
        'Find Axial tilt in the fact card. Is Earth standing straight up or leaning?',
        'Imagine Earth at the opposite side of its orbit. Which hemisphere would lean toward the Sun then? How would daylight change?',
      ],
      setup: { viewId: 'earth', pauseMotion: false },
      setupNote: 'The planetarium opens focused on Earth with motion running.',
    },
    questions: [
      {
        id: 'earth-day-year-tilt-q1',
        prompt: 'What causes day and night on Earth?',
        options: [
          'Earth’s rotation on its axis.',
          'Earth’s orbit around the Sun.',
          'The Moon passing in front of the Sun.',
          'Earth’s axial tilt.',
        ],
        correctIndex: 0,
        explanation:
          'Earth spins once about every 24 hours. The side facing the Sun is in daylight; the side facing away is in night.',
      },
      {
        id: 'earth-day-year-tilt-q2',
        prompt: 'About how long does Earth take to complete one orbit around the Sun?',
        options: ['24 hours.', '7 days.', '365.2 days.', '29.53 days.'],
        correctIndex: 2,
        explanation:
          'Earth’s orbital period is about 365.2 days — one year. 24 hours is one rotation, 7 days is about one Moon phase, and 29.53 days is one lunar month.',
      },
      {
        id: 'earth-day-year-tilt-q3',
        prompt: 'How does Earth’s 23.4° axial tilt affect the seasons?',
        options: [
          'It makes Earth stop rotating twice a year.',
          'It makes one hemisphere lean toward the Sun, giving it more direct sunlight for part of the year.',
          'It changes Earth’s orbit into a perfect circle.',
          'It has no effect on sunlight.',
        ],
        correctIndex: 1,
        explanation:
          'Because Earth’s axis is tilted, the Northern and Southern Hemispheres take turns leaning toward the Sun. The hemisphere leaning toward the Sun gets more direct sunlight and longer days.',
      },
    ],
    takeaway: 'Earth’s spin gives us day and night, its orbit gives us the year, and its 23.4° tilt gives us the seasons.',
  },
  {
    id: 'rocky-and-giant-planets',
    number: 9,
    title: 'Rocky worlds and gas giants',
    subtitle: 'The four inner planets are small and rocky; the four outer planets are giants.',
    summary: 'Compare planet diameters and discover two very different families of worlds.',
    gradeBand: 'Grades 6–9',
    minutes: 5,
    lab: 'planetarium',
    labLabel: 'Planetarium',
    goal: 'Sort the eight planets into rocky worlds, gas giants, and ice giants, using sizes and composition as evidence.',
    objectives: [
      'Name the four rocky inner planets.',
      'Describe Jupiter and Saturn as gas giants.',
      'Explain why Uranus and Neptune are called ice giants.',
    ],
    theory: [
      {
        heading: 'Four rocky neighbours',
        body: 'Mercury, Venus, Earth, and Mars are small, dense worlds with solid surfaces made mostly of rock and metal. They orbit closest to the Sun.',
      },
      {
        heading: 'The gas giants',
        body: 'Jupiter and Saturn are the two largest planets. They are made mostly of hydrogen and helium, with deep atmospheres and no solid surface to stand on. Jupiter is about 11 times wider than Earth.',
      },
      {
        heading: 'The ice giants',
        body: 'Uranus and Neptune are smaller than Jupiter and Saturn but still much larger than Earth. Their interiors contain lots of water, ammonia, and methane in forms that astronomers call “ices”, which is why they are called ice giants.',
      },
    ],
    keyIdea: 'Inner Solar System: four small rocky worlds. Outer Solar System: two gas giants and two ice giants.',
    task: {
      title: 'Compare the planets',
      intro: 'The planetarium opens paused on Jupiter. Use the world list and the Diameter line in each fact card to compare the planets.',
      instructions: [
        'Read Jupiter’s Diameter. Now visit Earth and read its Diameter. About how many Earth diameters could fit across Jupiter?',
        'Visit Saturn, Uranus, and Neptune. Compare all four giant planets: which two are the largest, and which two are the smallest?',
        'Visit Mercury, Venus, and Mars. Together with Earth, what do these four inner worlds have in common?',
      ],
      setup: { viewId: 'jupiter', pauseMotion: true },
      setupNote: 'The planetarium opens paused on Jupiter.',
    },
    questions: [
      {
        id: 'rocky-and-giant-planets-q1',
        prompt: 'Which are the four rocky inner planets?',
        options: [
          'Mercury, Venus, Earth, Mars.',
          'Jupiter, Saturn, Uranus, Neptune.',
          'Mercury, Earth, Jupiter, Saturn.',
        ],
        correctIndex: 0,
        explanation:
          'Mercury, Venus, Earth, and Mars are the rocky inner planets. Jupiter, Saturn, Uranus, and Neptune are the four giant outer planets.',
      },
      {
        id: 'rocky-and-giant-planets-q2',
        prompt: 'Which statement best describes Jupiter and Saturn?',
        options: [
          'They are small, rocky planets like Earth.',
          'They are giant planets made mostly of hydrogen and helium.',
          'They are moons of Neptune.',
          'They are made mostly of liquid water.',
        ],
        correctIndex: 1,
        explanation:
          'Jupiter and Saturn are gas giants. They are made mostly of hydrogen and helium and are much larger than the rocky inner planets.',
      },
      {
        id: 'rocky-and-giant-planets-q3',
        prompt: 'Why are Uranus and Neptune called ice giants?',
        options: [
          'Because their surfaces are frozen solid.',
          'Because their interiors contain large amounts of water, ammonia, and methane in icy forms.',
          'Because they orbit beyond the Kuiper Belt.',
          'Because they are made mostly of hydrogen and helium like Jupiter.',
        ],
        correctIndex: 1,
        explanation:
          'Uranus and Neptune contain lots of water, ammonia, and methane in their interiors. Astronomers call those materials “ices”, so these worlds are ice giants.',
      },
    ],
    takeaway: 'Inner planets are small rocky worlds; outer planets are giants — gas giants Jupiter and Saturn, and ice giants Uranus and Neptune.',
  },
  {
    id: 'solar-system-scale',
    number: 10,
    title: 'How big is the Solar System?',
    subtitle: 'The distances between planets are enormous — far larger than any classroom model can show.',
    summary: 'Read real distances in astronomical units and see why models compress space.',
    gradeBand: 'Grades 6–9',
    minutes: 5,
    lab: 'planetarium',
    labLabel: 'Planetarium',
    goal: 'Use astronomical units to compare distances from the Sun and explain why the 3D model compresses them.',
    objectives: [
      'Define the astronomical unit (AU) as the average Earth–Sun distance.',
      'Compare the distances of Earth, Jupiter, and Neptune from the Sun.',
      'Explain why the schematic model compresses distances.',
    ],
    theory: [
      {
        heading: 'Measuring with Earth’s ruler',
        body: 'An astronomical unit (AU) is the average distance from Earth to the Sun — about 149.6 million km. Earth orbits at 1 AU, Mars at about 1.5 AU, and Jupiter at about 5.2 AU.',
      },
      {
        heading: 'Space is mostly empty',
        body: 'Neptune orbits about 30 AU from the Sun — thirty times farther out than Earth. The giant planets are spread across a vast ocean of space, and the nearest star lies far beyond them.',
      },
      {
        heading: 'Why the model compresses space',
        body: 'The 3D scene uses a compressed, logarithmic scale so Mercury and Neptune can fit in one view. It keeps the real order and real facts, but it cannot show true distances.',
      },
    ],
    keyIdea: 'Earth is 1 AU from the Sun, Jupiter is about 5.2 AU, and Neptune is about 30 AU. Real space is far larger than the compressed model.',
    task: {
      title: 'Measure the neighbourhood',
      intro: 'The planetarium opens paused on the Solar System overview. Visit three worlds and read their Distance from Sun in the fact card.',
      instructions: [
        'Choose Earth. Read its Distance from Sun. How many AU is Earth from the Sun?',
        'Choose Jupiter and read its distance. Then choose Neptune. Which is farther — and by about how many times?',
        'Return to Overview. Does the scene show the same spacing as the real distances? Why or why not?',
      ],
      setup: { viewId: 'overview', pauseMotion: true },
      setupNote: 'The planetarium opens paused on the Solar System overview.',
    },
    questions: [
      {
        id: 'solar-system-scale-q1',
        prompt: 'What is one astronomical unit (AU)?',
        options: [
          'The distance from Earth to the Moon.',
          'The average distance from Earth to the Sun.',
          'The time it takes Earth to orbit the Sun.',
          'The diameter of the Sun.',
        ],
        correctIndex: 1,
        explanation:
          'One astronomical unit is the average Earth–Sun distance, about 149.6 million km. It is a distance, not a time.',
      },
      {
        id: 'solar-system-scale-q2',
        prompt: 'Neptune orbits about 30 AU from the Sun. How many times farther is that than Earth?',
        options: ['3 times.', '6 times.', '30 times.', '300 times.'],
        correctIndex: 2,
        explanation:
          'Earth is at 1 AU and Neptune is at about 30 AU, so Neptune is about 30 times farther from the Sun.',
      },
      {
        id: 'solar-system-scale-q3',
        prompt: 'Why does the 3D model place Neptune’s orbit inside the same view as Mercury’s?',
        options: [
          'Because Neptune is really close to Earth.',
          'Because the model compresses distances so every orbit fits on screen.',
          'Because the Sun does not pull on Neptune.',
          'Because Neptune does not orbit the Sun.',
        ],
        correctIndex: 1,
        explanation:
          'The model uses a compressed visual scale so the whole Solar System fits in one view. The fact cards keep the real distances.',
      },
    ],
    takeaway: 'Earth is 1 AU from the Sun, Jupiter about 5.2 AU, and Neptune about 30 AU. Space is enormous, and models compress it so we can see the whole system.',
  },
];

export function findMiniLesson(id: string): MiniLesson | undefined {
  return MINI_LESSONS.find((lesson) => lesson.id === id);
}
