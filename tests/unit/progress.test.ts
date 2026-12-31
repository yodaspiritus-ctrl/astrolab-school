import { describe, expect, it } from 'vitest';
import { MINI_LESSONS } from '../../src/data/lessons';
import { MINI_QUIZZES } from '../../src/data/quizzes';
import {
  emptyLessonProgress,
  recordCorrectAnswer,
} from '../../src/domain/lessons';
import {
  ACTIVITY_PROGRESS_VERSION,
  activityDayKey,
  currentActivityStreak,
  emptyActivityProgress,
  isQuizPassed,
  longestActivityStreak,
  parseActivityProgress,
  recordActiveDay,
  serializeActivityProgress,
  summarizeLearningProgress,
} from '../../src/domain/progress';
import {
  emptyQuizProgress,
  recordQuizAttempt,
} from '../../src/domain/quizzes';

const today = new Date(2026, 11, 31, 12, 0, 0);

function completedFirstLesson() {
  const lesson = MINI_LESSONS[0];
  let progress = emptyLessonProgress();
  for (const question of lesson.questions) {
    progress = recordCorrectAnswer(progress, lesson, question.id, question.correctIndex);
  }
  return progress;
}

describe('daily activity storage and streak calculation', () => {
  it('starts empty and keeps only valid, unique local day keys', () => {
    expect(parseActivityProgress(null)).toEqual(emptyActivityProgress());
    expect(parseActivityProgress('not json').activeDays).toEqual([]);
    expect(
      parseActivityProgress(
        JSON.stringify({ version: ACTIVITY_PROGRESS_VERSION + 1, activeDays: ['2026-12-31'] }),
      ).activeDays,
    ).toEqual([]);

    const parsed = parseActivityProgress(
      JSON.stringify({
        version: ACTIVITY_PROGRESS_VERSION,
        activeDays: [
          '2026-12-31',
          'not-a-day',
          '2026-02-30',
          '2026-13-01',
          '2026-12-30',
          '2026-12-31',
        ],
      }),
    );
    expect(parsed.activeDays).toEqual(['2026-12-30', '2026-12-31']);
  });

  it('records one entry per local calendar day without mutating the old state', () => {
    const first = recordActiveDay(
      emptyActivityProgress(),
      new Date(2026, 11, 31, 23, 59, 59),
    );
    expect(first.activeDays).toEqual(['2026-12-31']);
    expect(
      recordActiveDay(first, new Date(2026, 11, 31, 0, 0, 1)),
    ).toBe(first);

    const next = recordActiveDay(first, new Date(2027, 0, 1, 0, 0, 1));
    expect(next.activeDays).toEqual(['2026-12-31', '2027-01-01']);
    expect(first.activeDays).toEqual(['2026-12-31']);
    expect(serializeActivityProgress(next)).toContain('2027-01-01');
  });

  it('uses the local date rather than the UTC date', () => {
    const lateEvening = new Date(2026, 11, 31, 23, 30, 0);
    expect(activityDayKey(lateEvening)).toBe('2026-12-31');
    expect(lateEvening.getDate()).toBe(31);
  });

  it('counts a streak that ends today or yesterday and ignores future days', () => {
    const days = ['2026-12-29', '2026-12-30', '2026-12-31'];
    expect(currentActivityStreak(days, today)).toBe(3);
    expect(currentActivityStreak(['2026-12-29', '2026-12-30'], today)).toBe(2);
    expect(
      currentActivityStreak(['2026-12-29', '2026-12-30'], new Date(2027, 0, 1)),
    ).toBe(0);
    expect(currentActivityStreak(['2027-01-01'], today)).toBe(0);
    expect(currentActivityStreak([], today)).toBe(0);
  });

  it('finds the longest run of consecutive days up to today', () => {
    const days = [
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-31',
      '2027-01-01',
    ];
    expect(longestActivityStreak(days, today)).toBe(3);
    expect(longestActivityStreak([], today)).toBe(0);
  });
});

describe('unified learning-progress summary', () => {
  it('combines completed lessons, passed quizzes, and the daily streak', () => {
    const lessonProgress = completedFirstLesson();
    const quiz = MINI_QUIZZES[0];
    const quizAnswers = quiz.questions.map((question) => question.correctIndex);
    const quizProgress = recordQuizAttempt(emptyQuizProgress(), quiz, quizAnswers);
    const activity = recordActiveDay(
      recordActiveDay(emptyActivityProgress(), new Date(2026, 11, 30)),
      today,
    );

    expect(isQuizPassed(quiz, quizProgress)).toBe(true);
    expect(
      summarizeLearningProgress(
        MINI_LESSONS,
        lessonProgress,
        MINI_QUIZZES,
        quizProgress,
        activity,
        today,
      ),
    ).toEqual({
      completedLessons: 1,
      totalLessons: 10,
      lessonPercent: 10,
      attemptedQuizzes: 1,
      passedQuizzes: 1,
      totalQuizzes: 3,
      quizPercent: 33,
      completedItems: 2,
      totalItems: 13,
      overallPercent: 15,
      currentStreak: 2,
      longestStreak: 2,
    });
  });

  it('keeps partial checks and imperfect attempts out of the finished count', () => {
    const lesson = MINI_LESSONS[0];
    let lessonProgress = emptyLessonProgress();
    const firstQuestion = lesson.questions[0];
    lessonProgress = recordCorrectAnswer(
      lessonProgress,
      lesson,
      firstQuestion.id,
      firstQuestion.correctIndex,
    );
    const quiz = MINI_QUIZZES[0];
    const wrongAnswers = quiz.questions.map(
      (question) => (question.correctIndex + 1) % question.options.length,
    );
    const quizProgress = recordQuizAttempt(emptyQuizProgress(), quiz, wrongAnswers);

    expect(isQuizPassed(quiz, quizProgress)).toBe(false);
    const summary = summarizeLearningProgress(
      MINI_LESSONS,
      lessonProgress,
      MINI_QUIZZES,
      quizProgress,
      emptyActivityProgress(),
      today,
    );
    expect(summary).toMatchObject({
      completedLessons: 0,
      lessonPercent: 0,
      attemptedQuizzes: 1,
      passedQuizzes: 0,
      quizPercent: 0,
      completedItems: 0,
      overallPercent: 0,
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  it('returns zero percentages when there is no learning content', () => {
    const summary = summarizeLearningProgress(
      [],
      emptyLessonProgress(),
      [],
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(summary).toMatchObject({
      completedItems: 0,
      totalItems: 0,
      overallPercent: 0,
      lessonPercent: 0,
      quizPercent: 0,
    });
  });
});
