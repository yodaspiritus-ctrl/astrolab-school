/**
 * Mini-lesson types and progress helpers.
 *
 * A lesson is a short guided path: a goal, a small piece of theory, a task in
 * one of the labs, and three low-stakes checks. Progress is stored locally in
 * the browser; nothing here talks to a network or stores personal data.
 */

export type LessonLabId = 'planetarium' | 'orbit-lab' | 'moon-phases' | 'eclipses';
export type LessonStepId = 'goal' | 'theory' | 'try' | 'check';

export interface LessonTheorySection {
  readonly heading: string;
  readonly body: string;
}

export interface LessonLabSetup {
  readonly moonDay?: number;
  readonly orbitPresetId?: string;
  readonly orbitShowSectors?: boolean;
  readonly eclipseKind?: 'solar' | 'lunar';
  readonly eclipseNodeDeg?: number;
  readonly eclipseInclinationDeg?: number;
  readonly viewId?: string;
  /**
   * `true` pauses motion for inspection. `false` starts it for the task unless
   * the learner has requested reduced motion.
   */
  readonly pauseMotion?: boolean;
}

export interface LessonTask {
  readonly title: string;
  readonly intro: string;
  readonly instructions: readonly string[];
  readonly setup: LessonLabSetup;
  /** Plain-language description of how the lab opens for this task. */
  readonly setupNote?: string;
}

export interface LessonQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
}

export interface MiniLesson {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly gradeBand: string;
  readonly minutes: number;
  readonly lab: LessonLabId;
  readonly labLabel: string;
  readonly goal: string;
  readonly objectives: readonly string[];
  readonly theory: readonly LessonTheorySection[];
  readonly keyIdea: string;
  readonly task: LessonTask;
  readonly questions: readonly LessonQuestion[];
  readonly takeaway: string;
}

/** Versioned, serialisable progress for the mini-lessons. */
export const LESSON_PROGRESS_VERSION = 1;

export interface LessonProgressEntry {
  /** Question ids mapped to the correct option that the learner picked. */
  readonly solved: Readonly<Record<string, number>>;
}

export interface LessonProgressState {
  readonly version: number;
  readonly lessons: Readonly<Record<string, LessonProgressEntry>>;
}

export function emptyLessonProgress(): LessonProgressState {
  return { version: LESSON_PROGRESS_VERSION, lessons: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Read progress from storage without trusting it. Unknown versions, malformed
 * JSON, and invalid entries are ignored instead of breaking the interface.
 */
export function parseLessonProgress(raw: string | null): LessonProgressState {
  if (!raw) return emptyLessonProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !isRecord(data) ||
      data.version !== LESSON_PROGRESS_VERSION ||
      !isRecord(data.lessons)
    ) {
      return emptyLessonProgress();
    }
    const lessons: Record<string, LessonProgressEntry> = {};
    for (const [lessonId, entry] of Object.entries(data.lessons)) {
      if (!isRecord(entry) || !isRecord(entry.solved)) continue;
      const solved: Record<string, number> = {};
      for (const [questionId, optionIndex] of Object.entries(entry.solved)) {
        if (
          typeof optionIndex === 'number' &&
          Number.isInteger(optionIndex) &&
          optionIndex >= 0
        ) {
          solved[questionId] = optionIndex;
        }
      }
      lessons[lessonId] = { solved };
    }
    return { version: LESSON_PROGRESS_VERSION, lessons };
  } catch {
    return emptyLessonProgress();
  }
}

export function serializeLessonProgress(progress: LessonProgressState): string {
  return JSON.stringify(progress);
}

/**
 * Return the recorded answer only when it is still correct for the current
 * question. This keeps old or edited local data from marking a check solved.
 */
export function correctAnswerFor(
  lesson: MiniLesson,
  progress: LessonProgressState,
  questionId: string,
): number | null {
  const question = lesson.questions.find((item) => item.id === questionId);
  if (!question) return null;
  const recorded = progress.lessons[lesson.id]?.solved[questionId];
  return recorded === question.correctIndex ? recorded : null;
}

export function isQuestionSolved(
  lesson: MiniLesson,
  progress: LessonProgressState,
  questionId: string,
): boolean {
  return correctAnswerFor(lesson, progress, questionId) !== null;
}

export function solvedQuestionCount(
  lesson: MiniLesson,
  progress: LessonProgressState,
): number {
  return lesson.questions.filter((question) =>
    isQuestionSolved(lesson, progress, question.id),
  ).length;
}

export function isLessonComplete(
  lesson: MiniLesson,
  progress: LessonProgressState,
): boolean {
  return (
    lesson.questions.length > 0 &&
    solvedQuestionCount(lesson, progress) === lesson.questions.length
  );
}

/**
 * Mark a check as solved. Only a correct option is accepted, and the previous
 * state is never mutated. Unknown questions or lesson ids are ignored.
 */
export function recordCorrectAnswer(
  progress: LessonProgressState,
  lesson: MiniLesson,
  questionId: string,
  optionIndex: number,
): LessonProgressState {
  const question = lesson.questions.find((item) => item.id === questionId);
  if (!question || question.correctIndex !== optionIndex) return progress;
  const current = progress.lessons[lesson.id]?.solved ?? {};
  if (current[questionId] === optionIndex) return progress;
  return {
    version: progress.version,
    lessons: {
      ...progress.lessons,
      [lesson.id]: { solved: { ...current, [questionId]: optionIndex } },
    },
  };
}

export function completedLessonCount(
  lessons: readonly MiniLesson[],
  progress: LessonProgressState,
): number {
  return lessons.filter((lesson) => isLessonComplete(lesson, progress)).length;
}
