import type { UnitQuiz } from '../domain/quizzes';

/**
 * Three low-stakes unit quizzes, each covering one block of mini-lessons.
 * There is no timer and no penalty: learners can retry as often as they like.
 */
export const MINI_QUIZZES: readonly UnitQuiz[] = [
  {
    id: 'moon-and-eclipses',
    number: 1,
    title: 'Moon and eclipses',
    subtitle: 'Phases, shadows, and why eclipses are rare.',
    lessonRange: 'Lessons 1–3',
    lessonIds: ['moon-phases', 'solar-eclipses', 'lunar-eclipses'],
    minutes: 5,
    questions: [
      {
        id: 'moon-and-eclipses-q1',
        prompt: 'Why does the Moon show different phases during the month?',
        options: [
          'Earth’s shadow covers a different part of the Moon each week.',
          'We see different amounts of the Moon’s sun-lit half as it orbits Earth.',
          'The Moon makes its own light, which slowly fades and returns.',
          'Clouds in Earth’s atmosphere block part of the Moon.',
        ],
        correctIndex: 1,
        explanation:
          'The Sun always lights half of the Moon. As the Moon orbits Earth, we see that sun-lit half from different angles; the changing view is what we call a phase.',
      },
      {
        id: 'moon-and-eclipses-q2',
        prompt: 'At new moon, where is the Moon?',
        options: [
          'Between Earth and the Sun.',
          'On the far side of Earth from the Sun.',
          'At a right angle to the Sun–Earth line.',
        ],
        correctIndex: 0,
        explanation:
          'At new moon the Moon is between Earth and the Sun. Its lit half faces away from us, so the side we see is dark.',
      },
      {
        id: 'moon-and-eclipses-q3',
        prompt: 'What is an annular solar eclipse?',
        options: [
          'Earth’s shadow covers the Moon.',
          'The Moon covers the Sun completely.',
          'The Moon leaves a bright ring of sunlight around itself.',
        ],
        correctIndex: 2,
        explanation:
          'Annular means ring-shaped. The Moon’s disc is just too small to cover the Sun completely, so a thin ring of sunlight remains.',
      },
      {
        id: 'moon-and-eclipses-q4',
        prompt: 'At which moon phase can a lunar eclipse happen?',
        options: ['New moon.', 'Full moon.', 'First quarter.', 'Last quarter.'],
        correctIndex: 1,
        explanation:
          'A lunar eclipse happens at full moon, when Earth is between the Sun and the Moon and the Moon can pass through Earth’s shadow.',
      },
      {
        id: 'moon-and-eclipses-q5',
        prompt: 'Why does an eclipse not happen every month?',
        options: [
          'The Sun orbits Earth once a month.',
          'The Moon’s orbit is tilted, so new and full moons usually pass above or below the exact alignment.',
          'Earth’s shadow disappears during new moon.',
          'The Moon stops orbiting Earth at full moon.',
        ],
        correctIndex: 1,
        explanation:
          'The lunar orbit tilts by about 5° to Earth’s orbital plane. Eclipses are possible only near an eclipse season, when the node line points near the Sun.',
      },
    ],
  },
  {
    id: 'orbits-and-kepler',
    number: 2,
    title: 'Orbits and Kepler',
    subtitle: 'Ellipses, equal areas, and T² = a³: check how the three laws fit together.',
    lessonRange: 'Lessons 4–6',
    lessonIds: ['kepler-first-law', 'kepler-second-law', 'kepler-third-law'],
    minutes: 5,
    questions: [
      {
        id: 'orbits-and-kepler-q1',
        prompt: 'What is the shape of a planet’s orbit around the Sun?',
        options: ['A perfect circle.', 'An ellipse.', 'A square.', 'A straight line.'],
        correctIndex: 1,
        explanation:
          'Planets follow elliptical orbits. Earth’s ellipse is only slightly stretched; a comet’s orbit can be much more eccentric.',
      },
      {
        id: 'orbits-and-kepler-q2',
        prompt: 'Where is the Sun in a planet’s orbit?',
        options: [
          'At the center of the ellipse.',
          'At one focus of the ellipse.',
          'At both foci.',
          'Outside the orbit.',
        ],
        correctIndex: 1,
        explanation:
          'The Sun sits at one focus, not at the center. That is why a planet can be much closer at perihelion and much farther away at aphelion.',
      },
      {
        id: 'orbits-and-kepler-q3',
        prompt: 'At which point does a comet move fastest?',
        options: [
          'At aphelion, farthest from the Sun.',
          'At perihelion, closest to the Sun.',
          'It moves at the same speed everywhere.',
          'At the center of its orbit.',
        ],
        correctIndex: 1,
        explanation:
          'The comet moves fastest at perihelion. Close to the Sun it sweeps a wide angle in a short time to cover the same area as it does far away.',
      },
      {
        id: 'orbits-and-kepler-q4',
        prompt: 'What does Kepler’s second law say?',
        options: [
          'A planet’s speed is constant along its orbit.',
          'A line from the Sun to a planet sweeps equal areas in equal times.',
          'All planets orbit at the same distance from the Sun.',
          'The Sun sits at the center of each orbit.',
        ],
        correctIndex: 1,
        explanation:
          'Kepler’s second law says the line from the Sun to a planet sweeps out equal areas in equal intervals of time. That is why the planet’s speed changes along the orbit.',
      },
      {
        id: 'orbits-and-kepler-q5',
        prompt: 'A planet orbits at a = 2 AU. What is its period in Earth years?',
        options: ['2 years.', 'About 2.83 years.', '4 years.', '8 years.'],
        correctIndex: 1,
        explanation:
          'T² = a³ = 2³ = 8, so T = √8 ≈ 2.83 Earth years. This is Kepler’s third law.',
      },
    ],
  },
  {
    id: 'solar-system',
    number: 3,
    title: 'The Solar System',
    subtitle: 'Planet order, Earth’s motion, the giant planets, and the vast scale of space.',
    lessonRange: 'Lessons 7–10',
    lessonIds: [
      'solar-system-tour',
      'earth-day-year-tilt',
      'rocky-and-giant-planets',
      'solar-system-scale',
    ],
    minutes: 5,
    questions: [
      {
        id: 'solar-system-q1',
        prompt: 'Which list gives the planets in order from the Sun?',
        options: [
          'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.',
          'Mercury, Earth, Venus, Mars, Saturn, Jupiter, Uranus, Neptune.',
          'Venus, Mercury, Earth, Mars, Jupiter, Saturn, Neptune, Uranus.',
        ],
        correctIndex: 0,
        explanation:
          'The order from the Sun is Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune. The inner four are rocky; the outer four are giants.',
      },
      {
        id: 'solar-system-q2',
        prompt: 'What causes day and night on Earth?',
        options: [
          'Earth’s rotation on its axis.',
          'Earth’s orbit around the Sun.',
          'The Moon passing in front of the Sun.',
          'Earth’s axial tilt.',
        ],
        correctIndex: 0,
        explanation:
          'Earth spins once about every 24 hours. The side facing the Sun moves into daylight while the side facing away turns into night.',
      },
      {
        id: 'solar-system-q3',
        prompt: 'What causes Earth’s seasons?',
        options: [
          'Earth’s changing distance from the Sun alone.',
          'Earth’s 23.4° axial tilt as it orbits the Sun.',
          'The Moon’s shadow falling on Earth.',
          'Earth’s rotation once a day.',
        ],
        correctIndex: 1,
        explanation:
          'Earth’s axis is tilted, so the Northern and Southern Hemispheres take turns leaning toward the Sun. The hemisphere leaning toward the Sun receives more direct sunlight and longer days.',
      },
      {
        id: 'solar-system-q4',
        prompt: 'Which two planets are the gas giants?',
        options: [
          'Mercury and Venus.',
          'Jupiter and Saturn.',
          'Uranus and Neptune.',
          'Earth and Mars.',
        ],
        correctIndex: 1,
        explanation:
          'Jupiter and Saturn are gas giants made mostly of hydrogen and helium. Uranus and Neptune are ice giants, with interiors rich in water, ammonia, and methane.',
      },
      {
        id: 'solar-system-q5',
        prompt: 'Neptune orbits about 30 AU from the Sun. How many times farther is that than Earth?',
        options: ['3 times.', '6 times.', '30 times.', '300 times.'],
        correctIndex: 2,
        explanation:
          'Earth is at 1 AU and Neptune is at about 30 AU, so Neptune is about 30 times farther from the Sun.',
      },
    ],
  },
];

export function findMiniQuiz(id: string): UnitQuiz | undefined {
  return MINI_QUIZZES.find((quiz) => quiz.id === id);
}
