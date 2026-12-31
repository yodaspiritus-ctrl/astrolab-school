/**
 * Achievement catalogue and evaluation.
 *
 * Badges are derived entirely from the existing lesson, quiz, and activity
 * records. Nothing new is persisted, so learners who already have progress
 * receive credit for it without a migration and resetting progress clears
 * every badge at the same time.
 */

import type { LessonProgressState, MiniLesson } from './lessons';
import { isLessonComplete } from './lessons';
import type { ActivityProgressState } from './progress';
import { isQuizPassed, longestActivityStreak, summarizeLearningProgress } from './progress';
import type { QuizProgressState, UnitQuiz } from './quizzes';

export type AchievementCategory = 'lessons' | 'quizzes' | 'units' | 'streaks';

export interface AchievementDefinition {
  readonly id: string;
  readonly category: AchievementCategory;
  readonly symbol: string;
  readonly accent: string;
  /** Set for unit badges, linking the badge to its unit quiz. */
  readonly quizId?: string;
}

export interface AchievementStatus extends AchievementDefinition {
  readonly earned: boolean;
  /** Capped at the target so a milestone never shows "12 of 5". */
  readonly current: number;
  readonly target: number;
}

const LESSON_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first-lesson', category: 'lessons', symbol: '✦', accent: '#8fdfff' },
  { id: 'five-lessons', category: 'lessons', symbol: '✧', accent: '#8fdfff' },
  { id: 'all-lessons', category: 'lessons', symbol: '★', accent: '#ffcf8a' },
];

const QUIZ_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first-perfect-quiz', category: 'quizzes', symbol: '✓', accent: '#9fe7c1' },
  { id: 'all-perfect-quizzes', category: 'quizzes', symbol: '✹', accent: '#ffcf8a' },
];

const STREAK_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'streak-3', category: 'streaks', symbol: '☄', accent: '#ffb86b' },
  { id: 'streak-7', category: 'streaks', symbol: '☾', accent: '#d5c2ff' },
];

const UNIT_SYMBOLS = ['☾', '◈', '✦'] as const;
const UNIT_ACCENTS = ['#8fdfff', '#ffb86b', '#c9a7ff'] as const;

/**
 * Milestones followed by one badge per unit quiz, then streaks. Unit badges
 * are generated from the quiz data so a future unit gets its badge without
 * changing this module.
 */
export function achievementDefinitions(
  quizzes: readonly UnitQuiz[],
): readonly AchievementDefinition[] {
  const units = quizzes.map<AchievementDefinition>((quiz, index) => ({
    id: `unit:${quiz.id}`,
    category: 'units',
    symbol: UNIT_SYMBOLS[index % UNIT_SYMBOLS.length],
    accent: UNIT_ACCENTS[index % UNIT_ACCENTS.length],
    quizId: quiz.id,
  }));
  return [...LESSON_ACHIEVEMENTS, ...QUIZ_ACHIEVEMENTS, ...units, ...STREAK_ACHIEVEMENTS];
}

function unitProgress(
  quiz: UnitQuiz,
  lessons: readonly MiniLesson[],
  lessonProgress: LessonProgressState,
  quizProgress: QuizProgressState,
): { current: number; target: number } {
  const unitLessons = quiz.lessonIds
    .map((lessonId) => lessons.find((lesson) => lesson.id === lessonId))
    .filter((lesson): lesson is MiniLesson => lesson !== undefined);
  if (unitLessons.length === 0 || quiz.questions.length === 0) {
    return { current: 0, target: 0 };
  }
  const completedLessons = unitLessons.filter((lesson) =>
    isLessonComplete(lesson, lessonProgress),
  ).length;
  return {
    current: completedLessons + (isQuizPassed(quiz, quizProgress) ? 1 : 0),
    target: unitLessons.length + 1,
  };
}

/** Evaluate all badges against the learner's current local records. */
export function evaluateAchievements(
  lessons: readonly MiniLesson[],
  lessonProgress: LessonProgressState,
  quizzes: readonly UnitQuiz[],
  quizProgress: QuizProgressState,
  activity: ActivityProgressState,
  today: Date = new Date(),
): readonly AchievementStatus[] {
  const summary = summarizeLearningProgress(
    lessons,
    lessonProgress,
    quizzes,
    quizProgress,
    activity,
    today,
  );
  const lessonMilestoneTarget = (threshold: number): number =>
    summary.totalLessons >= threshold ? threshold : 0;

  return achievementDefinitions(quizzes).map<AchievementStatus>((definition) => {
    let current = 0;
    let target = 0;

    if (definition.category === 'units') {
      const quiz = quizzes.find((item) => item.id === definition.quizId);
      if (quiz) {
        const progress = unitProgress(quiz, lessons, lessonProgress, quizProgress);
        current = progress.current;
        target = progress.target;
      }
    } else {
      switch (definition.id) {
        case 'first-lesson':
          current = summary.completedLessons;
          target = lessonMilestoneTarget(1);
          break;
        case 'five-lessons':
          current = summary.completedLessons;
          target = lessonMilestoneTarget(5);
          break;
        case 'all-lessons':
          current = summary.completedLessons;
          target = summary.totalLessons;
          break;
        case 'first-perfect-quiz':
          current = summary.passedQuizzes;
          target = summary.totalQuizzes > 0 ? 1 : 0;
          break;
        case 'all-perfect-quizzes':
          current = summary.passedQuizzes;
          target = summary.totalQuizzes;
          break;
        case 'streak-3':
          current = longestActivityStreak(activity.activeDays, today);
          target = 3;
          break;
        case 'streak-7':
          current = longestActivityStreak(activity.activeDays, today);
          target = 7;
          break;
      }
    }

    const earned = target > 0 && current >= target;
    return {
      ...definition,
      earned,
      current: target > 0 ? Math.min(current, target) : 0,
      target,
    };
  });
}

export function earnedAchievementCount(
  achievements: readonly AchievementStatus[],
): number {
  return achievements.filter((achievement) => achievement.earned).length;
}
