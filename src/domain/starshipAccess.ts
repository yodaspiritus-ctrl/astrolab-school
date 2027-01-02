/**
 * Starship unlock rule.
 *
 * The planned release gate is: the student has passed at least one unit quiz
 * (the existing rule is a full best score). The current preview/test build
 * keeps the tab active immediately so the flight can be tried, while the tab
 * tooltip still explains the future condition and mentions the new quests and
 * missions. Set STARSHIP_PREVIEW_UNLOCKED to false to enforce the gate.
 */
import { MINI_QUIZZES } from '../data/quizzes';
import { isQuizPassed } from './progress';
import type { QuizProgressState } from './quizzes';

export const STARSHIP_PREVIEW_UNLOCKED = true;

export function hasPassedAnyQuiz(progress: QuizProgressState): boolean {
  return MINI_QUIZZES.some((quiz) => isQuizPassed(quiz, progress));
}

export function isStarshipUnlocked(
  progress: QuizProgressState,
  previewUnlocked: boolean = STARSHIP_PREVIEW_UNLOCKED,
): boolean {
  return previewUnlocked || hasPassedAnyQuiz(progress);
}
