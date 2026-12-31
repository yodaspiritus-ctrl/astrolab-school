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
];

export function findMiniLesson(id: string): MiniLesson | undefined {
  return MINI_LESSONS.find((lesson) => lesson.id === id);
}
