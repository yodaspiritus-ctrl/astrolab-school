import { describe, expect, it } from 'vitest';
import {
  MINI_LESSONS,
  PLANNED_LESSON_COUNT,
  findMiniLesson,
} from '../../src/data/lessons';
import {
  LESSON_PROGRESS_VERSION,
  completedLessonCount,
  correctAnswerFor,
  emptyLessonProgress,
  isLessonComplete,
  isQuestionSolved,
  parseLessonProgress,
  recordCorrectAnswer,
  serializeLessonProgress,
  solvedQuestionCount,
} from '../../src/domain/lessons';

describe('mini-lesson content', () => {
  it('keeps the released lessons within the ten-lesson roadmap target', () => {
    expect(PLANNED_LESSON_COUNT).toBe(10);
    expect(MINI_LESSONS.length).toBeLessThanOrEqual(PLANNED_LESSON_COUNT);
  });

  it('completes the ten-lesson curriculum and uses all four labs', () => {
    expect(MINI_LESSONS).toHaveLength(10);
    expect(MINI_LESSONS.map((lesson) => lesson.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(new Set(MINI_LESSONS.map((lesson) => lesson.id)).size).toBe(10);
    expect(new Set(MINI_LESSONS.map((lesson) => lesson.lab))).toEqual(
      new Set(['moon-phases', 'eclipses', 'orbit-lab', 'planetarium']),
    );
  });

  it('contains the Moon phases lesson with a complete four-step path', () => {
    const lesson = findMiniLesson('moon-phases');
    expect(lesson).toBeDefined();
    expect(lesson?.number).toBe(1);
    expect(lesson?.lab).toBe('moon-phases');
    expect(lesson?.goal.length).toBeGreaterThan(20);
    expect(lesson?.objectives.length).toBeGreaterThanOrEqual(3);
    expect(lesson?.theory.length).toBeGreaterThanOrEqual(3);
    expect(lesson?.keyIdea.length).toBeGreaterThan(20);
    expect(lesson?.task.instructions.length).toBeGreaterThanOrEqual(3);
    expect(lesson?.task.setup.moonDay).toBeCloseTo(7.38, 2);
    expect(lesson?.task.setup.pauseMotion).toBe(true);
  });

  it('ships three checks per lesson with valid, unique answers and explanations', () => {
    expect(MINI_LESSONS.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const lesson of MINI_LESSONS) {
      expect(ids.has(lesson.id)).toBe(false);
      ids.add(lesson.id);
      expect(lesson.minutes).toBeGreaterThan(0);
      expect(lesson.questions).toHaveLength(3);
      const questionIds = new Set<string>();
      for (const question of lesson.questions) {
        expect(questionIds.has(question.id)).toBe(false);
        questionIds.add(question.id);
        expect(question.prompt.length).toBeGreaterThan(10);
        expect(question.options.length).toBeGreaterThanOrEqual(3);
        expect(new Set(question.options).size).toBe(question.options.length);
        expect(Number.isInteger(question.correctIndex)).toBe(true);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
        expect(question.explanation.length).toBeGreaterThan(20);
      }
    }
  });

  it('numbers lessons uniquely in order and gives every task a setup note', () => {
    const numbers = MINI_LESSONS.map((lesson) => lesson.number);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(new Set(numbers).size).toBe(numbers.length);
    for (const lesson of MINI_LESSONS) {
      expect(lesson.task.setupNote?.length ?? 0).toBeGreaterThan(10);
      expect(['planetarium', 'orbit-lab', 'moon-phases', 'eclipses']).toContain(
        lesson.lab,
      );
      expect(lesson.subtitle.length).toBeGreaterThan(20);
      expect(lesson.summary.length).toBeGreaterThan(20);
      expect(lesson.takeaway.length).toBeGreaterThan(20);
    }
  });

  it('returns nothing for an unknown lesson id', () => {
    expect(findMiniLesson('not-a-lesson')).toBeUndefined();
  });
});

describe('mini-lesson progress', () => {
  const lesson = MINI_LESSONS[0]!;

  it('starts empty and round-trips through JSON', () => {
    const progress = emptyLessonProgress();
    expect(progress.version).toBe(LESSON_PROGRESS_VERSION);
    expect(progress.lessons).toEqual({});
    expect(parseLessonProgress(serializeLessonProgress(progress))).toEqual(progress);
  });

  it('ignores malformed or unknown-version storage', () => {
    expect(parseLessonProgress(null)).toEqual(emptyLessonProgress());
    expect(parseLessonProgress('{broken')).toEqual(emptyLessonProgress());
    expect(parseLessonProgress('{"version":99,"lessons":{}}')).toEqual(
      emptyLessonProgress(),
    );
    expect(parseLessonProgress('{"version":1,"lessons":[]}')).toEqual(
      emptyLessonProgress(),
    );
  });

  it('keeps only valid integer answers when loading storage', () => {
    const raw = JSON.stringify({
      version: 1,
      lessons: {
        [lesson.id]: {
          solved: {
            [lesson.questions[0]!.id]: 1,
            badType: '1',
            negative: -1,
            fraction: 1.5,
          },
        },
        broken: { solved: 'nope' },
      },
    });
    expect(parseLessonProgress(raw)).toEqual({
      version: 1,
      lessons: { [lesson.id]: { solved: { [lesson.questions[0]!.id]: 1 } } },
    });
  });

  it('accepts only the correct option and never mutates the previous state', () => {
    const first = lesson.questions[0]!;
    const start = emptyLessonProgress();
    const wrong = recordCorrectAnswer(start, lesson, first.id, 0);
    expect(wrong).toBe(start);
    expect(isQuestionSolved(lesson, wrong, first.id)).toBe(false);

    const solved = recordCorrectAnswer(start, lesson, first.id, first.correctIndex);
    expect(solved).not.toBe(start);
    expect(start.lessons).toEqual({});
    expect(correctAnswerFor(lesson, solved, first.id)).toBe(first.correctIndex);
    expect(solvedQuestionCount(lesson, solved)).toBe(1);
    expect(isLessonComplete(lesson, solved)).toBe(false);

    const again = recordCorrectAnswer(
      solved,
      lesson,
      first.id,
      first.correctIndex,
    );
    expect(again).toBe(solved);
    expect(recordCorrectAnswer(solved, lesson, 'missing-question', 0)).toBe(solved);
  });

  it('completes a lesson only when all three checks are solved', () => {
    let progress = emptyLessonProgress();
    for (const [index, question] of lesson.questions.entries()) {
      progress = recordCorrectAnswer(progress, lesson, question.id, question.correctIndex);
      expect(solvedQuestionCount(lesson, progress)).toBe(index + 1);
      expect(isLessonComplete(lesson, progress)).toBe(index === lesson.questions.length - 1);
    }
    expect(completedLessonCount(MINI_LESSONS, progress)).toBe(1);
    expect(completedLessonCount(MINI_LESSONS, emptyLessonProgress())).toBe(0);
  });

  it('does not treat a stored wrong option as solved', () => {
    const question = lesson.questions[0]!;
    const raw = JSON.stringify({
      version: 1,
      lessons: {
        [lesson.id]: { solved: { [question.id]: (question.correctIndex + 1) % question.options.length } },
      },
    });
    const progress = parseLessonProgress(raw);
    expect(correctAnswerFor(lesson, progress, question.id)).toBeNull();
    expect(solvedQuestionCount(lesson, progress)).toBe(0);
  });
});
