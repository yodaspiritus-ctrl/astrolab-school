import { describe, expect, it } from 'vitest';
import { MINI_LESSONS, findMiniLesson } from '../../src/data/lessons';
import { MINI_QUIZZES, findMiniQuiz } from '../../src/data/quizzes';
import {
  QUIZ_PROGRESS_VERSION,
  answersAreComplete,
  attemptedQuizCount,
  emptyQuizProgress,
  parseQuizProgress,
  quizAttemptCount,
  quizBestScore,
  quizLastAnswers,
  recordQuizAttempt,
  scoreQuiz,
  serializeQuizProgress,
} from '../../src/domain/quizzes';

describe('unit quiz content', () => {
  it('contains three quizzes of five checks that cover all ten lessons', () => {
    expect(MINI_QUIZZES).toHaveLength(3);
    expect(MINI_QUIZZES.map((quiz) => quiz.number)).toEqual([1, 2, 3]);
    const quizIds = new Set<string>();
    const questionIds = new Set<string>();
    for (const quiz of MINI_QUIZZES) {
      expect(quizIds.has(quiz.id)).toBe(false);
      quizIds.add(quiz.id);
      expect(quiz.questions).toHaveLength(5);
      expect(quiz.minutes).toBeGreaterThan(0);
      expect(quiz.lessonRange.length).toBeGreaterThan(5);
      expect(quiz.subtitle.length).toBeGreaterThan(20);
      for (const lessonId of quiz.lessonIds) {
        expect(findMiniLesson(lessonId)).toBeDefined();
      }
      for (const question of quiz.questions) {
        expect(questionIds.has(question.id)).toBe(false);
        questionIds.add(question.id);
        expect(question.options.length).toBeGreaterThanOrEqual(3);
        expect(new Set(question.options).size).toBe(question.options.length);
        expect(Number.isInteger(question.correctIndex)).toBe(true);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
        expect(question.explanation.length).toBeGreaterThan(20);
      }
    }
    const covered = new Set(MINI_QUIZZES.flatMap((quiz) => quiz.lessonIds));
    expect(covered).toEqual(new Set(MINI_LESSONS.map((lesson) => lesson.id)));
  });

  it('keeps quiz lesson ranges aligned with the lesson numbers', () => {
    for (const quiz of MINI_QUIZZES) {
      const numbers: number[] = [];
      for (const lessonId of quiz.lessonIds) {
        const lesson = findMiniLesson(lessonId);
        expect(lesson).toBeDefined();
        if (lesson) numbers.push(lesson.number);
      }
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
    expect(
      MINI_QUIZZES.flatMap((quiz) => quiz.lessonIds).map((id) => findMiniLesson(id)?.number),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('finds a quiz by id and ignores unknown ids', () => {
    expect(findMiniQuiz('solar-system')).toBe(MINI_QUIZZES[2]);
    expect(findMiniQuiz('not-a-quiz')).toBeUndefined();
  });
});

describe('unit quiz progress', () => {
  const quiz = MINI_QUIZZES[0]!;
  const allCorrect = quiz.questions.map((question) => question.correctIndex);
  const allWrong = quiz.questions.map(
    (question) => (question.correctIndex + 1) % question.options.length,
  );

  it('starts empty and round-trips through JSON', () => {
    const start = emptyQuizProgress();
    expect(start.version).toBe(QUIZ_PROGRESS_VERSION);
    expect(parseQuizProgress(serializeQuizProgress(start))).toEqual(start);
  });

  it('ignores malformed, wrong-version, and incomplete stored entries', () => {
    expect(parseQuizProgress(null)).toEqual(emptyQuizProgress());
    expect(parseQuizProgress('{broken')).toEqual(emptyQuizProgress());
    expect(parseQuizProgress('{"version":99,"quizzes":{}}')).toEqual(
      emptyQuizProgress(),
    );
    const raw = JSON.stringify({
      version: 1,
      quizzes: {
        good: { bestScore: 3, attempts: 1, lastAnswers: [0, 1, 2, 0, 1] },
        badScore: { bestScore: -1, attempts: 1, lastAnswers: [] },
        badAttempts: { bestScore: 1, attempts: 0, lastAnswers: [] },
        badAnswers: { bestScore: 1, attempts: 1, lastAnswers: [0, '1'] },
      },
    });
    expect(parseQuizProgress(raw)).toEqual({
      version: 1,
      quizzes: { good: { bestScore: 3, attempts: 1, lastAnswers: [0, 1, 2, 0, 1] } },
    });
  });

  it('scores an attempt and rejects incomplete answers', () => {
    expect(scoreQuiz(quiz, allCorrect)).toBe(5);
    expect(scoreQuiz(quiz, allWrong)).toBe(0);
    expect(answersAreComplete(quiz, allCorrect)).toBe(true);
    expect(answersAreComplete(quiz, allCorrect.slice(0, 4))).toBe(false);
    expect(answersAreComplete(quiz, [9, 1, 2, 3, 4])).toBe(false);
    const progress = emptyQuizProgress();
    expect(recordQuizAttempt(progress, quiz, allCorrect.slice(0, 4))).toBe(progress);
  });

  it('keeps the best score and last answers across attempts', () => {
    let progress = emptyQuizProgress();
    expect(quizBestScore(quiz, progress)).toBeNull();
    expect(quizLastAnswers(quiz, progress)).toBeNull();
    expect(quizAttemptCount(quiz, progress)).toBe(0);

    progress = recordQuizAttempt(progress, quiz, allWrong);
    expect(quizBestScore(quiz, progress)).toBe(0);
    expect(quizAttemptCount(quiz, progress)).toBe(1);
    expect(quizLastAnswers(quiz, progress)).toEqual(allWrong);

    progress = recordQuizAttempt(progress, quiz, allCorrect);
    expect(quizBestScore(quiz, progress)).toBe(5);
    expect(quizAttemptCount(quiz, progress)).toBe(2);
    expect(quizLastAnswers(quiz, progress)).toEqual(allCorrect);

    progress = recordQuizAttempt(progress, quiz, allWrong);
    expect(quizBestScore(quiz, progress)).toBe(5);
    expect(quizAttemptCount(quiz, progress)).toBe(3);
    expect(quizLastAnswers(quiz, progress)).toEqual(allWrong);
  });

  it('counts how many quizzes have been attempted', () => {
    let progress = emptyQuizProgress();
    expect(attemptedQuizCount(MINI_QUIZZES, progress)).toBe(0);
    progress = recordQuizAttempt(progress, quiz, allCorrect);
    expect(attemptedQuizCount(MINI_QUIZZES, progress)).toBe(1);
    progress = recordQuizAttempt(progress, MINI_QUIZZES[2]!, [
      0, 0, 1, 1, 2,
    ]);
    expect(attemptedQuizCount(MINI_QUIZZES, progress)).toBe(2);
  });
});
