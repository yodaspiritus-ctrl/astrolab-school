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
];

export function findMiniLesson(id: string): MiniLesson | undefined {
  return MINI_LESSONS.find((lesson) => lesson.id === id);
}
