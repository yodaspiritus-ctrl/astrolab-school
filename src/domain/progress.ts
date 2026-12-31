/**
 * Learning-progress summary shared by the Lessons hub.
 *
 * Lesson checks and quiz results keep their own versioned storage keys. This
 * module adds a small, separate record of active calendar days so the hub can
 * show a daily streak, and computes a read-only summary across both kinds of
 * progress. Nothing here talks to a network or stores personal data.
 */

import type { LessonProgressState, MiniLesson } from './lessons';
import { isLessonComplete } from './lessons';
import type { QuizProgressState, UnitQuiz } from './quizzes';
import { attemptedQuizCount, quizBestScore } from './quizzes';

export const ACTIVITY_PROGRESS_VERSION = 1;

/** Local calendar days on which the learner answered something, as YYYY-MM-DD. */
export interface ActivityProgressState {
  readonly version: number;
  readonly activeDays: readonly string[];
}

export interface LearningProgressSummary {
  readonly completedLessons: number;
  readonly totalLessons: number;
  readonly lessonPercent: number;
  readonly attemptedQuizzes: number;
  readonly passedQuizzes: number;
  readonly totalQuizzes: number;
  readonly quizPercent: number;
  readonly completedItems: number;
  readonly totalItems: number;
  readonly overallPercent: number;
  readonly currentStreak: number;
  readonly longestStreak: number;
}

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

export function emptyActivityProgress(): ActivityProgressState {
  return { version: ACTIVITY_PROGRESS_VERSION, activeDays: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDayKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DAY_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function dayKeyFromDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayKeyFromNumber(dayNumber: number): string {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

function dayNumberFromKey(dayKey: string): number {
  const [year, month, day] = dayKey.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

/** Local calendar day (not UTC) for a moment in time. */
export function activityDayKey(date: Date = new Date()): string {
  return dayKeyFromDate(date);
}

/** Read saved active days without trusting the stored shape. */
export function parseActivityProgress(raw: string | null): ActivityProgressState {
  if (!raw) return emptyActivityProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !isRecord(data) ||
      data.version !== ACTIVITY_PROGRESS_VERSION ||
      !Array.isArray(data.activeDays)
    ) {
      return emptyActivityProgress();
    }
    const unique = new Set<string>();
    for (const entry of data.activeDays) {
      if (isValidDayKey(entry)) unique.add(entry);
    }
    return {
      version: ACTIVITY_PROGRESS_VERSION,
      activeDays: [...unique].sort(),
    };
  } catch {
    return emptyActivityProgress();
  }
}

export function serializeActivityProgress(progress: ActivityProgressState): string {
  return JSON.stringify(progress);
}

/** Mark a day of practice. Repeating an answer on the same day changes nothing. */
export function recordActiveDay(
  progress: ActivityProgressState,
  date: Date = new Date(),
): ActivityProgressState {
  const day = activityDayKey(date);
  if (progress.activeDays.includes(day)) return progress;
  return {
    version: progress.version,
    activeDays: [...progress.activeDays, day].sort(),
  };
}

/**
 * Consecutive active days ending today, or ending yesterday if today has no
 * activity yet. Future or malformed dates are ignored.
 */
export function currentActivityStreak(
  activeDays: readonly string[],
  today: Date = new Date(),
): number {
  const valid = new Set(activeDays.filter((day) => isValidDayKey(day)));
  const todayNumber = dayNumberFromKey(activityDayKey(today));
  let cursor = valid.has(dayKeyFromNumber(todayNumber)) ? todayNumber : todayNumber - 1;
  let streak = 0;
  while (valid.has(dayKeyFromNumber(cursor))) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/** The longest run of consecutive active days up to and including today. */
export function longestActivityStreak(
  activeDays: readonly string[],
  today: Date = new Date(),
): number {
  const todayNumber = dayNumberFromKey(activityDayKey(today));
  const numbers = [...new Set(activeDays.filter(isValidDayKey))]
    .map(dayNumberFromKey)
    .filter((day) => day <= todayNumber)
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of numbers) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    if (run > best) best = run;
    previous = day;
  }
  return best;
}

function percentage(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** A quiz is passed when the stored best score answers every question. */
export function isQuizPassed(quiz: UnitQuiz, progress: QuizProgressState): boolean {
  const best = quizBestScore(quiz, progress);
  return best !== null && quiz.questions.length > 0 && best === quiz.questions.length;
}

/**
 * Combine lessons, quizzes, and the streak into the numbers shown in the hub.
 * Overall progress counts a completed lesson or a passed quiz as one finished
 * item; a merely attempted quiz still shows in the quiz count and breakdown.
 */
export function summarizeLearningProgress(
  lessons: readonly MiniLesson[],
  lessonProgress: LessonProgressState,
  quizzes: readonly UnitQuiz[],
  quizProgress: QuizProgressState,
  activity: ActivityProgressState,
  today: Date = new Date(),
): LearningProgressSummary {
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter((lesson) =>
    isLessonComplete(lesson, lessonProgress),
  ).length;
  const totalQuizzes = quizzes.length;
  const passedQuizzes = quizzes.filter((quiz) => isQuizPassed(quiz, quizProgress)).length;
  const attemptedQuizzes = attemptedQuizCount(quizzes, quizProgress);
  const totalItems = totalLessons + totalQuizzes;
  const completedItems = completedLessons + passedQuizzes;
  return {
    completedLessons,
    totalLessons,
    lessonPercent: percentage(completedLessons, totalLessons),
    attemptedQuizzes,
    passedQuizzes,
    totalQuizzes,
    quizPercent: percentage(passedQuizzes, totalQuizzes),
    completedItems,
    totalItems,
    overallPercent: percentage(completedItems, totalItems),
    currentStreak: currentActivityStreak(activity.activeDays, today),
    longestStreak: longestActivityStreak(activity.activeDays, today),
  };
}
