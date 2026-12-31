import { bodies, type BodyId, type CelestialBody } from '../data/bodies';
import { MINI_LESSONS } from '../data/lessons';
import {
  ORBIT_PRESETS,
  getOrbitPreset,
  type OrbitPreset,
  type OrbitPresetId,
} from '../data/orbitPresets';
import { MINI_QUIZZES } from '../data/quizzes';
import type { MiniLesson, LessonQuestion, LessonTask } from '../domain/lessons';
import type { UnitQuiz } from '../domain/quizzes';
import { getLocale, type Locale } from './locale';
import { translate } from './translate';
import bodiesEs from './content/bodies.es.json';
import bodiesRu from './content/bodies.ru.json';
import bodiesTr from './content/bodies.tr.json';
import lessonsEs from './content/lessons.es.json';
import lessonsRu from './content/lessons.ru.json';
import lessonsTr from './content/lessons.tr.json';
import quizzesEs from './content/quizzes.es.json';
import quizzesRu from './content/quizzes.ru.json';
import quizzesTr from './content/quizzes.tr.json';

type BodyText = Pick<
  CelestialBody,
  'name' | 'eyebrow' | 'tagline' | 'description' | 'highlight'
>;

type LessonText = Pick<
  MiniLesson,
  | 'title'
  | 'subtitle'
  | 'summary'
  | 'gradeBand'
  | 'labLabel'
  | 'goal'
  | 'objectives'
  | 'theory'
  | 'keyIdea'
  | 'takeaway'
> & {
  readonly task: Pick<LessonTask, 'title' | 'intro' | 'instructions' | 'setupNote'>;
  readonly questions: readonly Pick<
    LessonQuestion,
    'prompt' | 'options' | 'explanation'
  >[];
};

type QuizText = Pick<UnitQuiz, 'title' | 'subtitle' | 'lessonRange'> & {
  readonly questions: readonly Pick<LessonQuestion, 'prompt' | 'options' | 'explanation'>[];
};

type TranslationSet<T> = Record<Locale, T>;

const BODY_TRANSLATIONS = {
  en: null,
  es: bodiesEs,
  ru: bodiesRu,
  tr: bodiesTr,
} as unknown as TranslationSet<Record<BodyId, BodyText> | null>;

const LESSON_TRANSLATIONS = {
  en: null,
  es: lessonsEs,
  ru: lessonsRu,
  tr: lessonsTr,
} as unknown as TranslationSet<readonly LessonText[] | null>;

const QUIZ_TRANSLATIONS = {
  en: null,
  es: quizzesEs,
  ru: quizzesRu,
  tr: quizzesTr,
} as unknown as TranslationSet<readonly QuizText[] | null>;

const bodyCache = new Map<Locale, readonly CelestialBody[]>();
const lessonCache = new Map<Locale, readonly MiniLesson[]>();
const quizCache = new Map<Locale, readonly UnitQuiz[]>();

function localizeBodyText(body: CelestialBody, overlay: BodyText | undefined): CelestialBody {
  if (!overlay) return body;
  return {
    ...body,
    name: overlay.name ?? body.name,
    eyebrow: overlay.eyebrow ?? body.eyebrow,
    tagline: overlay.tagline ?? body.tagline,
    description: overlay.description ?? body.description,
    highlight: overlay.highlight ?? body.highlight,
  };
}

export function getLocalizedBodies(locale: Locale = getLocale()): readonly CelestialBody[] {
  const cached = bodyCache.get(locale);
  if (cached) return cached;
  const overlay = BODY_TRANSLATIONS[locale];
  const translated =
    overlay === null
      ? bodies
      : bodies.map((body) => localizeBodyText(body, overlay[body.id]));
  bodyCache.set(locale, translated);
  return translated;
}

export function getLocalizedBody(
  id: BodyId,
  locale: Locale = getLocale(),
): CelestialBody {
  const body = getLocalizedBodies(locale).find((item) => item.id === id);
  if (!body) throw new Error(`Unknown body id: ${id}`);
  return body;
}

export function getLocalizedBodyName(
  id: BodyId,
  locale: Locale = getLocale(),
): string {
  return getLocalizedBody(id, locale).name;
}

function localizeLesson(lesson: MiniLesson, overlay: LessonText | undefined): MiniLesson {
  if (!overlay) return lesson;
  return {
    ...lesson,
    title: overlay.title ?? lesson.title,
    subtitle: overlay.subtitle ?? lesson.subtitle,
    summary: overlay.summary ?? lesson.summary,
    gradeBand: overlay.gradeBand ?? lesson.gradeBand,
    labLabel: overlay.labLabel ?? lesson.labLabel,
    goal: overlay.goal ?? lesson.goal,
    objectives: lesson.objectives.map(
      (objective, index) => overlay.objectives[index] ?? objective,
    ),
    theory: lesson.theory.map((section, index) => ({
      heading: overlay.theory[index]?.heading ?? section.heading,
      body: overlay.theory[index]?.body ?? section.body,
    })),
    keyIdea: overlay.keyIdea ?? lesson.keyIdea,
    takeaway: overlay.takeaway ?? lesson.takeaway,
    task: {
      ...lesson.task,
      title: overlay.task.title ?? lesson.task.title,
      intro: overlay.task.intro ?? lesson.task.intro,
      instructions: lesson.task.instructions.map(
        (instruction, index) => overlay.task.instructions[index] ?? instruction,
      ),
      ...(lesson.task.setupNote !== undefined
        ? { setupNote: overlay.task.setupNote ?? lesson.task.setupNote }
        : {}),
    },
    questions: lesson.questions.map((question, index) => {
      const translated = overlay.questions[index];
      if (!translated) return question;
      return {
        ...question,
        prompt: translated.prompt ?? question.prompt,
        options: question.options.map(
          (option, optionIndex) => translated.options[optionIndex] ?? option,
        ),
        explanation: translated.explanation ?? question.explanation,
      };
    }),
  };
}

export function getLocalizedLessons(
  locale: Locale = getLocale(),
): readonly MiniLesson[] {
  const cached = lessonCache.get(locale);
  if (cached) return cached;
  const overlays = LESSON_TRANSLATIONS[locale];
  const translated =
    overlays === null
      ? MINI_LESSONS
      : MINI_LESSONS.map((lesson, index) => localizeLesson(lesson, overlays[index]));
  lessonCache.set(locale, translated);
  return translated;
}

export function getLocalizedLesson(
  id: string,
  locale: Locale = getLocale(),
): MiniLesson | undefined {
  return getLocalizedLessons(locale).find((lesson) => lesson.id === id);
}

function localizeQuiz(quiz: UnitQuiz, overlay: QuizText | undefined): UnitQuiz {
  if (!overlay) return quiz;
  return {
    ...quiz,
    title: overlay.title ?? quiz.title,
    subtitle: overlay.subtitle ?? quiz.subtitle,
    lessonRange: overlay.lessonRange ?? quiz.lessonRange,
    questions: quiz.questions.map((question, index) => {
      const translated = overlay.questions[index];
      if (!translated) return question;
      return {
        ...question,
        prompt: translated.prompt ?? question.prompt,
        options: question.options.map(
          (option, optionIndex) => translated.options[optionIndex] ?? option,
        ),
        explanation: translated.explanation ?? question.explanation,
      };
    }),
  };
}

export function getLocalizedQuizzes(
  locale: Locale = getLocale(),
): readonly UnitQuiz[] {
  const cached = quizCache.get(locale);
  if (cached) return cached;
  const overlays = QUIZ_TRANSLATIONS[locale];
  const translated =
    overlays === null
      ? MINI_QUIZZES
      : MINI_QUIZZES.map((quiz, index) => localizeQuiz(quiz, overlays[index]));
  quizCache.set(locale, translated);
  return translated;
}

export function getLocalizedQuiz(
  id: string,
  locale: Locale = getLocale(),
): UnitQuiz | undefined {
  return getLocalizedQuizzes(locale).find((quiz) => quiz.id === id);
}

const ORBIT_PRESET_BODY_IDS: Partial<Record<OrbitPresetId, BodyId>> = {
  mercury: 'mercury',
  venus: 'venus',
  earth: 'earth',
  mars: 'mars',
};

export function getLocalizedOrbitPreset(
  id: OrbitPresetId,
  locale: Locale = getLocale(),
): OrbitPreset {
  const preset = getOrbitPreset(id);
  const bodyId = ORBIT_PRESET_BODY_IDS[id];
  const name =
    bodyId !== undefined
      ? getLocalizedBodyName(bodyId, locale)
      : translate(locale, 'orbit.cometName');
  return { ...preset, name };
}

export function getLocalizedOrbitPresets(
  locale: Locale = getLocale(),
): readonly OrbitPreset[] {
  return ORBIT_PRESETS.map((preset) => getLocalizedOrbitPreset(preset.id, locale));
}
