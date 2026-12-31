import type { LessonQuestion } from './lessons';

/**
 * End-of-unit quizzes. They reuse the mini-lesson question shape so the
 * interface can style checks and quiz options consistently.
 */
export interface UnitQuiz {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly subtitle: string;
  readonly lessonRange: string;
  readonly lessonIds: readonly string[];
  readonly minutes: number;
  readonly questions: readonly LessonQuestion[];
}

export const QUIZ_PROGRESS_VERSION = 1;

export interface QuizProgressEntry {
  readonly bestScore: number;
  readonly attempts: number;
  readonly lastAnswers: readonly number[];
}

export interface QuizProgressState {
  readonly version: number;
  readonly quizzes: Readonly<Record<string, QuizProgressEntry>>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isNonNegativeIntegerArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => isNonNegativeInteger(item));
}

export function emptyQuizProgress(): QuizProgressState {
  return { version: QUIZ_PROGRESS_VERSION, quizzes: {} };
}

/** Read saved quiz results without trusting the stored shape. */
export function parseQuizProgress(raw: string | null): QuizProgressState {
  if (!raw) return emptyQuizProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !isRecord(data) ||
      data.version !== QUIZ_PROGRESS_VERSION ||
      !isRecord(data.quizzes)
    ) {
      return emptyQuizProgress();
    }
    const quizzes: Record<string, QuizProgressEntry> = {};
    for (const [quizId, entry] of Object.entries(data.quizzes)) {
      if (!isRecord(entry)) continue;
      if (
        !isNonNegativeInteger(entry.bestScore) ||
        !isNonNegativeInteger(entry.attempts) ||
        entry.attempts < 1 ||
        !isNonNegativeIntegerArray(entry.lastAnswers)
      ) {
        continue;
      }
      quizzes[quizId] = {
        bestScore: entry.bestScore,
        attempts: entry.attempts,
        lastAnswers: [...entry.lastAnswers],
      };
    }
    return { version: QUIZ_PROGRESS_VERSION, quizzes };
  } catch {
    return emptyQuizProgress();
  }
}

export function serializeQuizProgress(progress: QuizProgressState): string {
  return JSON.stringify(progress);
}

export function scoreQuiz(quiz: UnitQuiz, answers: readonly number[]): number {
  return quiz.questions.reduce(
    (score, question, index) => score + (answers[index] === question.correctIndex ? 1 : 0),
    0,
  );
}

/** Every question needs one valid option before a quiz can be checked. */
export function answersAreComplete(
  quiz: UnitQuiz,
  answers: readonly number[],
): boolean {
  if (answers.length !== quiz.questions.length) return false;
  return quiz.questions.every((question, index) => {
    const answer = answers[index];
    return (
      answer !== undefined &&
      Number.isInteger(answer) &&
      answer >= 0 &&
      answer < question.options.length
    );
  });
}

/**
 * Record one finished attempt. Best score and attempt count keep growing,
 * while lastAnswers holds exactly what the learner chose this time.
 */
export function recordQuizAttempt(
  progress: QuizProgressState,
  quiz: UnitQuiz,
  answers: readonly number[],
): QuizProgressState {
  if (!answersAreComplete(quiz, answers)) return progress;
  const score = scoreQuiz(quiz, answers);
  const previous = progress.quizzes[quiz.id];
  return {
    version: progress.version,
    quizzes: {
      ...progress.quizzes,
      [quiz.id]: {
        bestScore: Math.max(previous?.bestScore ?? 0, score),
        attempts: (previous?.attempts ?? 0) + 1,
        lastAnswers: [...answers],
      },
    },
  };
}

export function quizAttemptCount(
  quiz: UnitQuiz,
  progress: QuizProgressState,
): number {
  return progress.quizzes[quiz.id]?.attempts ?? 0;
}

export function quizBestScore(
  quiz: UnitQuiz,
  progress: QuizProgressState,
): number | null {
  const entry = progress.quizzes[quiz.id];
  if (!entry) return null;
  return Math.min(entry.bestScore, quiz.questions.length);
}

export function quizLastAnswers(
  quiz: UnitQuiz,
  progress: QuizProgressState,
): readonly number[] | null {
  const entry = progress.quizzes[quiz.id];
  if (!entry || !answersAreComplete(quiz, entry.lastAnswers)) return null;
  return entry.lastAnswers;
}

export function attemptedQuizCount(
  quizzes: readonly UnitQuiz[],
  progress: QuizProgressState,
): number {
  return quizzes.filter((quiz) => quizAttemptCount(quiz, progress) > 0).length;
}
