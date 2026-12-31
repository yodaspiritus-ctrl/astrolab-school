import { describe, expect, it } from 'vitest';
import { MINI_LESSONS, findMiniLesson } from '../../src/data/lessons';
import { MINI_QUIZZES } from '../../src/data/quizzes';
import {
  achievementDefinitions,
  earnedAchievementCount,
  evaluateAchievements,
} from '../../src/domain/achievements';
import {
  emptyLessonProgress,
  recordCorrectAnswer,
  type LessonProgressState,
  type MiniLesson,
} from '../../src/domain/lessons';
import {
  emptyActivityProgress,
  recordActiveDay,
  type ActivityProgressState,
} from '../../src/domain/progress';
import {
  emptyQuizProgress,
  recordQuizAttempt,
  type QuizProgressState,
  type UnitQuiz,
} from '../../src/domain/quizzes';
import en from '../../src/i18n/locales/en.json';

const today = new Date(2026, 11, 31, 12, 0, 0);

function completeLesson(
  progress: LessonProgressState,
  lesson: MiniLesson,
): LessonProgressState {
  let next = progress;
  for (const question of lesson.questions) {
    next = recordCorrectAnswer(next, lesson, question.id, question.correctIndex);
  }
  return next;
}

function passQuiz(progress: QuizProgressState, quiz: UnitQuiz): QuizProgressState {
  return recordQuizAttempt(
    progress,
    quiz,
    quiz.questions.map((question) => question.correctIndex),
  );
}

function activityOn(...days: Date[]): ActivityProgressState {
  return days.reduce(
    (progress, date) => recordActiveDay(progress, date),
    emptyActivityProgress(),
  );
}

function statusById(
  statuses: ReturnType<typeof evaluateAchievements>,
  id: string,
) {
  const status = statuses.find((item) => item.id === id);
  if (!status) throw new Error(`Missing achievement ${id}`);
  return status;
}

describe('achievement catalogue', () => {
  it('defines lesson, quiz, unit, and streak badges with unique ids', () => {
    const definitions = achievementDefinitions(MINI_QUIZZES);
    expect(definitions).toHaveLength(10);
    expect(new Set(definitions.map((item) => item.id)).size).toBe(10);
    expect(
      definitions.filter((item) => item.category === 'lessons'),
    ).toHaveLength(3);
    expect(
      definitions.filter((item) => item.category === 'quizzes'),
    ).toHaveLength(2);
    expect(
      definitions.filter((item) => item.category === 'units'),
    ).toHaveLength(3);
    expect(
      definitions.filter((item) => item.category === 'streaks'),
    ).toHaveLength(2);
    const unitQuizzes = definitions
      .filter((item) => item.category === 'units')
      .map((item) => item.quizId);
    expect(unitQuizzes).toEqual(MINI_QUIZZES.map((quiz) => quiz.id));
  });

  it('has title and description text for every badge', () => {
    const dictionary: Record<string, string> = en;
    const statuses = evaluateAchievements(
      MINI_LESSONS,
      emptyLessonProgress(),
      MINI_QUIZZES,
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    for (const achievement of statuses) {
      if (achievement.category === 'units') {
        expect(dictionary['achievement.unit.title']).toContain('{title}');
        expect(dictionary['achievement.unit.description']).toBeTruthy();
      } else {
        expect(dictionary[`achievement.${achievement.id}.title`]).toBeTruthy();
        expect(dictionary[`achievement.${achievement.id}.description`]).toBeTruthy();
      }
    }
  });

  it('starts with every badge locked and sensible progress targets', () => {
    const statuses = evaluateAchievements(
      MINI_LESSONS,
      emptyLessonProgress(),
      MINI_QUIZZES,
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(earnedAchievementCount(statuses)).toBe(0);
    expect(statusById(statuses, 'first-lesson')).toMatchObject({
      current: 0,
      target: 1,
      earned: false,
    });
    expect(statusById(statuses, 'five-lessons')).toMatchObject({
      current: 0,
      target: 5,
      earned: false,
    });
    expect(statusById(statuses, 'all-lessons')).toMatchObject({
      current: 0,
      target: 10,
      earned: false,
    });
    expect(statusById(statuses, 'first-perfect-quiz')).toMatchObject({
      current: 0,
      target: 1,
      earned: false,
    });
    expect(statusById(statuses, 'all-perfect-quizzes')).toMatchObject({
      current: 0,
      target: 3,
      earned: false,
    });
    for (const quiz of MINI_QUIZZES) {
      expect(statusById(statuses, `unit:${quiz.id}`)).toMatchObject({
        current: 0,
        target: quiz.lessonIds.length + 1,
        earned: false,
        quizId: quiz.id,
      });
    }
    expect(statusById(statuses, 'streak-3')).toMatchObject({
      current: 0,
      target: 3,
      earned: false,
    });
    expect(statusById(statuses, 'streak-7')).toMatchObject({
      current: 0,
      target: 7,
      earned: false,
    });
  });
});

describe('earning badges from existing progress', () => {
  it('awards lesson milestones without requiring any new storage', () => {
    const first = MINI_LESSONS[0];
    const progress = completeLesson(emptyLessonProgress(), first);
    const statuses = evaluateAchievements(
      MINI_LESSONS,
      progress,
      MINI_QUIZZES,
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(statusById(statuses, 'first-lesson')).toMatchObject({
      current: 1,
      target: 1,
      earned: true,
    });
    expect(statusById(statuses, 'five-lessons').earned).toBe(false);
    expect(statusById(statuses, 'five-lessons').current).toBe(1);
    expect(statusById(statuses, 'all-lessons').earned).toBe(false);
    expect(statusById(statuses, `unit:${MINI_QUIZZES[0].id}`).current).toBe(1);

    const five = MINI_LESSONS.slice(0, 5).reduce(completeLesson, emptyLessonProgress());
    const fiveStatuses = evaluateAchievements(
      MINI_LESSONS,
      five,
      MINI_QUIZZES,
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(statusById(fiveStatuses, 'five-lessons').earned).toBe(true);
    expect(statusById(fiveStatuses, 'all-lessons').earned).toBe(false);
  });

  it('awards a unit badge only when its lessons and quiz are both complete', () => {
    const quiz = MINI_QUIZZES[0];
    const unitLessons = quiz.lessonIds
      .map((id) => findMiniLesson(id))
      .filter((lesson): lesson is MiniLesson => lesson !== undefined);
    const passedOnly = evaluateAchievements(
      MINI_LESSONS,
      emptyLessonProgress(),
      MINI_QUIZZES,
      passQuiz(emptyQuizProgress(), quiz),
      emptyActivityProgress(),
      today,
    );
    expect(statusById(passedOnly, `unit:${quiz.id}`)).toMatchObject({
      current: 1,
      target: 4,
      earned: false,
    });
    expect(statusById(passedOnly, 'first-perfect-quiz').earned).toBe(true);
    expect(statusById(passedOnly, 'all-perfect-quizzes').earned).toBe(false);

    const lessonsOnly = unitLessons.reduce(completeLesson, emptyLessonProgress());
    const lessonsOnlyStatuses = evaluateAchievements(
      MINI_LESSONS,
      lessonsOnly,
      MINI_QUIZZES,
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(statusById(lessonsOnlyStatuses, `unit:${quiz.id}`)).toMatchObject({
      current: 3,
      target: 4,
      earned: false,
    });

    const both = evaluateAchievements(
      MINI_LESSONS,
      lessonsOnly,
      MINI_QUIZZES,
      passQuiz(emptyQuizProgress(), quiz),
      emptyActivityProgress(),
      today,
    );
    expect(statusById(both, `unit:${quiz.id}`)).toMatchObject({
      current: 4,
      target: 4,
      earned: true,
    });
    expect(statusById(both, `unit:${MINI_QUIZZES[1].id}`).earned).toBe(false);
  });

  it('awards all ten badges after the whole course, streaks, and quizzes', () => {
    const allLessons = MINI_LESSONS.reduce(completeLesson, emptyLessonProgress());
    const allQuizzes = MINI_QUIZZES.reduce(passQuiz, emptyQuizProgress());
    const activity = activityOn(
      ...[0, 1, 2, 3, 4, 5, 6].map(
        (offset) => new Date(2026, 11, 31 - offset, 12, 0, 0),
      ),
    );
    const statuses = evaluateAchievements(
      MINI_LESSONS,
      allLessons,
      MINI_QUIZZES,
      allQuizzes,
      activity,
      today,
    );
    expect(earnedAchievementCount(statuses)).toBe(10);
    for (const status of statuses) {
      expect(status.earned).toBe(true);
      expect(status.current).toBe(status.target);
    }
  });

  it('keeps streak badges after the streak itself has ended', () => {
    const activity = activityOn(
      ...[0, 1, 2, 3, 4, 5, 6].map(
        (offset) => new Date(2026, 11, 10 - offset, 12, 0, 0),
      ),
    );
    const statuses = evaluateAchievements(
      MINI_LESSONS,
      emptyLessonProgress(),
      MINI_QUIZZES,
      emptyQuizProgress(),
      activity,
      today,
    );
    expect(statusById(statuses, 'streak-3')).toMatchObject({
      current: 3,
      target: 3,
      earned: true,
    });
    expect(statusById(statuses, 'streak-7')).toMatchObject({
      current: 7,
      target: 7,
      earned: true,
    });
  });

  it('does not award course badges when the curriculum is empty', () => {
    const statuses = evaluateAchievements(
      [],
      emptyLessonProgress(),
      [],
      emptyQuizProgress(),
      emptyActivityProgress(),
      today,
    );
    expect(statuses.every((status) => !status.earned)).toBe(true);
    expect(statusById(statuses, 'all-lessons').target).toBe(0);
    expect(statusById(statuses, 'all-perfect-quizzes').target).toBe(0);
  });
});
