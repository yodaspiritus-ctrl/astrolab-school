import type {
  LessonProgressState,
  LessonStepId,
  MiniLesson,
} from '../domain/lessons';
import { PLANNED_LESSON_COUNT } from '../data/lessons';
import {
  completedLessonCount,
  correctAnswerFor,
  emptyLessonProgress,
  isLessonComplete,
  isQuestionSolved,
  parseLessonProgress,
  recordCorrectAnswer,
  serializeLessonProgress,
  solvedQuestionCount,
} from '../domain/lessons';

export const LESSON_STORAGE_KEY = 'astrolab-school.lesson-progress.v1';

const LESSON_STEPS: readonly { readonly id: LessonStepId; readonly label: string }[] = [
  { id: 'goal', label: 'Goal' },
  { id: 'theory', label: 'Idea' },
  { id: 'try', label: 'Try it' },
  { id: 'check', label: 'Check' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface LessonsViewOptions {
  /** Switch the app to the lesson's lab and apply its task setup. */
  readonly onOpenLab: (lesson: MiniLesson) => void;
  /** Asked the app to refresh the URL hash after hub/lesson navigation. */
  readonly onStateChange: () => void;
  /** Polite status updates for the app's screen-reader live region. */
  readonly onAnnounce: (message: string) => void;
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

function padNumber(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Renders the mini-lesson hub and lesson player. It knows nothing about the
 * lab implementations: the app passes an `onOpenLab` callback and applies the
 * task setup, which keeps the learning content independent of the scenes.
 */
export class LessonsView {
  private lessonId: string | null = null;
  private step: LessonStepId = 'goal';
  private questionIndex = 0;
  private showSummary = false;
  private reviewMode = false;
  private wrongOption: number | null = null;
  private labOpened = false;
  private progress: LessonProgressState;

  constructor(
    private readonly root: HTMLElement,
    private readonly lessons: readonly MiniLesson[],
    private readonly options: LessonsViewOptions,
  ) {
    this.progress = this.loadProgress();
    this.root.addEventListener('click', this.handleClick);
  }

  get currentLessonId(): string | null {
    return this.lessonId;
  }

  get currentStep(): LessonStepId {
    return this.step;
  }

  get completedCount(): number {
    return completedLessonCount(this.lessons, this.progress);
  }

  get totalCount(): number {
    return this.lessons.length;
  }

  /** Render the current view when the Lessons mode becomes visible. */
  activate(): void {
    this.render();
  }

  openHub(options: { silent?: boolean } = {}): void {
    this.lessonId = null;
    this.step = 'goal';
    this.questionIndex = 0;
    this.showSummary = false;
    this.reviewMode = false;
    this.wrongOption = null;
    this.labOpened = false;
    this.root.scrollTop = 0;
    this.render('#lesson-hub-title');
    if (!options.silent) this.options.onStateChange();
  }

  openLesson(
    lessonId: string,
    step: LessonStepId = 'goal',
    options: { silent?: boolean } = {},
  ): void {
    const lesson = this.lessons.find((item) => item.id === lessonId);
    if (!lesson) return;
    this.lessonId = lesson.id;
    this.step = step;
    this.questionIndex = 0;
    this.showSummary = false;
    this.reviewMode = false;
    this.wrongOption = null;
    this.labOpened = false;
    this.root.scrollTop = 0;
    this.render('#lesson-title');
    if (!options.silent) this.options.onStateChange();
  }

  /* --------------------------------------------------------------- storage */

  private loadProgress(): LessonProgressState {
    try {
      return parseLessonProgress(window.localStorage.getItem(LESSON_STORAGE_KEY));
    } catch {
      return emptyLessonProgress();
    }
  }

  private persistProgress(): void {
    try {
      window.localStorage.setItem(
        LESSON_STORAGE_KEY,
        serializeLessonProgress(this.progress),
      );
    } catch {
      // Private browsing or blocked storage: progress simply stays in memory.
    }
  }

  /* ------------------------------------------------------------- rendering */

  private currentLesson(): MiniLesson | undefined {
    return this.lessons.find((lesson) => lesson.id === this.lessonId);
  }

  private render(focusSelector?: string): void {
    this.root.innerHTML = this.lessonId === null ? this.hubMarkup() : this.lessonMarkup();
    if (focusSelector) {
      this.root
        .querySelector<HTMLElement>(focusSelector)
        ?.focus({ preventScroll: true });
    }
  }

  private hubMarkup(): string {
    const completed = completedLessonCount(this.lessons, this.progress);
    const total = this.lessons.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const sortedLessons = [...this.lessons].sort((a, b) => a.number - b.number);
    const moreLessons =
      total < PLANNED_LESSON_COUNT
        ? `More lessons are on the way: ${total} of ${PLANNED_LESSON_COUNT} ready. `
        : '';
    const cards = sortedLessons
      .map((lesson) => {
        const solved = solvedQuestionCount(lesson, this.progress);
        const complete = isLessonComplete(lesson, this.progress);
        const status = complete
          ? 'Completed'
          : solved > 0
            ? `In progress · ${solved} of ${lesson.questions.length} checks`
            : 'New lesson';
        const action = complete
          ? 'Review lesson'
          : solved > 0
            ? 'Continue lesson'
            : 'Start lesson';
        return `
          <li class="lesson-card${complete ? ' is-complete' : ''}">
            <button
              class="lesson-card-button"
              type="button"
              data-action="open-lesson"
              data-lesson-id="${escapeHtml(lesson.id)}"
              aria-label="Lesson ${lesson.number}: ${escapeHtml(lesson.title)} — ${escapeHtml(status)}"
            >
              <span class="lesson-card-number" aria-hidden="true">${padNumber(lesson.number)}</span>
              <span class="lesson-card-main">
                <span class="lesson-card-kicker">${escapeHtml(lesson.labLabel)} · ${lesson.minutes} min · ${escapeHtml(lesson.gradeBand)}</span>
                <span class="lesson-card-title">${escapeHtml(lesson.title)}</span>
                <span class="lesson-card-summary">${escapeHtml(lesson.summary)}</span>
                <span class="lesson-card-footer">
                  <span class="lesson-status${complete ? ' is-complete' : solved > 0 ? ' is-progress' : ''}">${escapeHtml(status)}</span>
                  <span class="lesson-card-action">${action} <span aria-hidden="true">→</span></span>
                </span>
              </span>
            </button>
          </li>`;
      })
      .join('');

    const flow = LESSON_STEPS.map(
      (item, index) => `
        <li class="lesson-flow-step">
          <span class="lesson-flow-number" aria-hidden="true">${index + 1}</span>
          <span>${item.label}</span>
        </li>`,
    ).join('');

    return `
      <div class="lesson-shell">
        <header class="lesson-hero">
          <div class="lesson-hero-copy">
            <p class="lesson-eyebrow">Mini-lessons</p>
            <h2 id="lesson-hub-title" class="lesson-heading" tabindex="-1">Astronomy, one idea at a time</h2>
            <p class="lesson-lede">Short guided lessons you can finish in a few minutes. Read the idea, try it in a lab, then check what you noticed.</p>
          </div>
          <div class="lesson-progress-card" role="group" aria-label="Lesson progress">
            <span class="lesson-progress-label">Your progress</span>
            <div class="lesson-progress-value">
              <strong>${completed}</strong>
              <span>of ${total} ${total === 1 ? 'lesson' : 'lessons'} complete</span>
            </div>
            <div class="lesson-progress-track" aria-hidden="true"><span style="width: ${percent}%"></span></div>
          </div>
        </header>
        <ol class="lesson-flow" aria-label="Every lesson follows four steps">${flow}</ol>
        <ol class="lesson-list">${cards}</ol>
        <p class="lesson-footnote">${moreLessons}Progress is stored only in this browser — no account and no tracking.</p>
      </div>`;
  }

  private lessonMarkup(): string {
    const lesson = this.currentLesson();
    if (!lesson) return this.hubMarkup();
    const stepIndex = LESSON_STEPS.findIndex((item) => item.id === this.step);
    const steps = LESSON_STEPS.map((item, index) => {
      const stateClass =
        item.id === this.step ? ' is-current' : index < stepIndex ? ' is-done' : '';
      const current = item.id === this.step ? ' aria-current="step"' : '';
      return `<li class="lesson-step${stateClass}"${current}><span class="lesson-step-number" aria-hidden="true">${index + 1}</span>${item.label}</li>`;
    }).join('');

    return `
      <div class="lesson-shell lesson-detail">
        <button class="lesson-back" type="button" data-action="open-hub">
          <span aria-hidden="true">←</span> All lessons
        </button>
        <header class="lesson-hero lesson-hero--lesson">
          <p class="lesson-eyebrow">Lesson ${padNumber(lesson.number)} · ${escapeHtml(lesson.labLabel)} · ${lesson.minutes} min</p>
          <h2 id="lesson-title" class="lesson-heading" tabindex="-1">${escapeHtml(lesson.title)}</h2>
          <p class="lesson-lede">${escapeHtml(lesson.subtitle)}</p>
          <ol class="lesson-steps" aria-label="Lesson steps">${steps}</ol>
        </header>
        <article class="lesson-stage" aria-label="Lesson content">
          ${this.stepMarkup(lesson)}
        </article>
      </div>`;
  }

  private stepMarkup(lesson: MiniLesson): string {
    if (this.step === 'goal') return this.goalMarkup(lesson);
    if (this.step === 'theory') return this.theoryMarkup(lesson);
    if (this.step === 'try') return this.tryMarkup(lesson);
    return this.checkMarkup(lesson);
  }

  private stepKicker(step: LessonStepId): string {
    const index = LESSON_STEPS.findIndex((item) => item.id === step);
    return `Step ${index + 1} of ${LESSON_STEPS.length} · ${LESSON_STEPS[index]?.label ?? ''}`;
  }

  private footerActions(
    backStep: LessonStepId | null,
    nextStep: LessonStepId | null,
    nextLabel: string,
  ): string {
    const back = backStep
      ? `<button class="lesson-secondary" type="button" data-action="goto-step" data-step="${backStep}"><span aria-hidden="true">←</span> Back</button>`
      : '';
    const next = nextStep
      ? `<button class="lesson-primary" type="button" data-action="goto-step" data-step="${nextStep}">${nextLabel} <span aria-hidden="true">→</span></button>`
      : '';
    return `<div class="lesson-actions">${back}${next}</div>`;
  }

  private goalMarkup(lesson: MiniLesson): string {
    const objectives = lesson.objectives
      .map(
        (objective) =>
          `<li><span class="lesson-goal-mark" aria-hidden="true">✓</span><span>${escapeHtml(objective)}</span></li>`,
      )
      .join('');
    return `
      <p class="lesson-step-kicker">${this.stepKicker('goal')}</p>
      <h3 class="lesson-step-title" tabindex="-1">What you will be able to do</h3>
      <p class="lesson-statement">${escapeHtml(lesson.goal)}</p>
      <ul class="lesson-goals">${objectives}</ul>
      <div class="lesson-actions">
        <button class="lesson-primary" type="button" data-action="goto-step" data-step="theory">Start with the idea <span aria-hidden="true">→</span></button>
      </div>`;
  }

  private theoryMarkup(lesson: MiniLesson): string {
    const sections = lesson.theory
      .map(
        (section, index) => `
          <section class="lesson-theory-item">
            <span class="lesson-index" aria-hidden="true">${index + 1}</span>
            <div>
              <h4>${escapeHtml(section.heading)}</h4>
              <p>${escapeHtml(section.body)}</p>
            </div>
          </section>`,
      )
      .join('');
    return `
      <p class="lesson-step-kicker">${this.stepKicker('theory')}</p>
      <h3 class="lesson-step-title" tabindex="-1">The idea, step by step</h3>
      <div class="lesson-theory">${sections}</div>
      <div class="lesson-key">
        <span class="lesson-key-label">Key idea</span>
        <p>${escapeHtml(lesson.keyIdea)}</p>
      </div>
      ${this.footerActions('goal', 'try', 'Try it in the lab')}`;
  }

  private tryMarkup(lesson: MiniLesson): string {
    const { task } = lesson;
    const instructions = task.instructions
      .map(
        (instruction) =>
          `<li><span>${escapeHtml(instruction)}</span></li>`,
      )
      .join('');
    return `
      <p class="lesson-step-kicker">${this.stepKicker('try')}</p>
      <h3 class="lesson-step-title" tabindex="-1">${escapeHtml(task.title)}</h3>
      <p class="lesson-copy">${escapeHtml(task.intro)}</p>
      <ol class="lesson-task-list">${instructions}</ol>
      <div class="lesson-lab">
        <div class="lesson-lab-copy">
          <span class="lesson-lab-badge">${escapeHtml(lesson.labLabel)}</span>
          <strong>${this.labOpened ? 'Lab opened — come back when you are ready.' : 'Set up for you.'}</strong>
          <span class="lesson-lab-note">The lab opens paused with the task ready to explore.</span>
        </div>
        <button class="lesson-primary" type="button" data-action="open-lab">
          ${this.labOpened ? 'Reopen' : 'Open'} ${escapeHtml(lesson.labLabel)} <span aria-hidden="true">→</span>
        </button>
      </div>
      <p class="lesson-hint">Use the <strong>Lessons</strong> tab in the header to return here when you are done.</p>
      ${this.footerActions('theory', 'check', 'Check what you noticed')}`;
  }

  private checkMarkup(lesson: MiniLesson): string {
    if (this.showSummary) return this.summaryMarkup(lesson);
    const total = lesson.questions.length;
    const question = lesson.questions[this.questionIndex] ?? lesson.questions[0];
    if (!question) return '';
    const solved = isQuestionSolved(lesson, this.progress, question.id);
    const correct = correctAnswerFor(lesson, this.progress, question.id);
    const options = question.options
      .map((option, index) => {
        const isCorrectSelection = solved && index === question.correctIndex;
        const isWrongSelection = !solved && this.wrongOption === index;
        const classes = [
          'lesson-option',
          isCorrectSelection ? 'is-correct' : '',
          isWrongSelection ? 'is-wrong' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const mark = isCorrectSelection
          ? '<span class="lesson-option-mark" aria-hidden="true">✓</span>'
          : isWrongSelection
            ? '<span class="lesson-option-mark" aria-hidden="true">×</span>'
            : '';
        return `
          <button
            class="${classes}"
            type="button"
            data-action="answer"
            data-option-index="${index}"
            aria-pressed="${isCorrectSelection || isWrongSelection ? 'true' : 'false'}"
            ${solved ? 'disabled' : ''}
          >
            <span class="lesson-option-letter" aria-hidden="true">${OPTION_LETTERS[index] ?? index + 1}</span>
            <span class="lesson-option-text">${escapeHtml(option)}</span>
            ${mark}
          </button>`;
      })
      .join('');

    let feedback = '';
    if (solved) {
      feedback = `<div class="lesson-feedback is-correct" id="lesson-feedback" role="status" tabindex="-1"><strong>Correct.</strong> ${escapeHtml(question.explanation)}</div>`;
    } else if (this.wrongOption !== null) {
      feedback = `<div class="lesson-feedback is-wrong" id="lesson-feedback" role="status" tabindex="-1"><strong>Not quite yet.</strong> ${escapeHtml(question.explanation)} Try another option.</div>`;
    }

    const nextLabel =
      this.questionIndex < total - 1
        ? 'Next question'
        : this.reviewMode
          ? 'Back to summary'
          : 'Finish lesson';
    const nextButton = solved
      ? `<button class="lesson-primary" type="button" data-action="next-question">${nextLabel} <span aria-hidden="true">→</span></button>`
      : '';
    const dots = lesson.questions
      .map((item, index) => {
        const dotSolved = isQuestionSolved(lesson, this.progress, item.id);
        const classes = [
          'lesson-dot',
          dotSolved ? 'is-solved' : '',
          index === this.questionIndex ? 'is-current' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<span class="${classes}" aria-hidden="true"></span>`;
      })
      .join('');
    const answeredLabel = correct === null ? '' : 'Answered correctly';

    return `
      <div class="lesson-check-head">
        <p class="lesson-step-kicker">${this.stepKicker('check')}</p>
        <span class="lesson-check-count" aria-label="Question ${this.questionIndex + 1} of ${total}">Question ${this.questionIndex + 1} of ${total}</span>
      </div>
      <div class="lesson-dots" aria-hidden="true">${dots}</div>
      <h3 class="lesson-step-title" tabindex="-1">${escapeHtml(question.prompt)}</h3>
      <p class="lesson-check-note">${answeredLabel || 'Choose the answer you think fits best.'}</p>
      <div class="lesson-options" role="group" aria-label="Answer options">${options}</div>
      ${feedback}
      <div class="lesson-actions">
        <button class="lesson-secondary" type="button" data-action="goto-step" data-step="try"><span aria-hidden="true">←</span> Back to the lab task</button>
        ${nextButton}
      </div>`;
  }

  private summaryMarkup(lesson: MiniLesson): string {
    return `
      <div class="lesson-complete">
        <span class="lesson-complete-mark" aria-hidden="true">✓</span>
        <p class="lesson-step-kicker">${this.stepKicker('check')} complete</p>
        <h3 class="lesson-complete-title" tabindex="-1">Lesson complete</h3>
        <p class="lesson-complete-copy">${escapeHtml(lesson.takeaway)}</p>
        <p class="lesson-complete-score">All ${lesson.questions.length} checks passed. Your progress is saved in this browser.</p>
        <div class="lesson-actions lesson-actions--center">
          <button class="lesson-secondary" type="button" data-action="goto-step" data-step="goal"><span aria-hidden="true">←</span> Review the idea</button>
          <button class="lesson-secondary" type="button" data-action="review-questions">Review questions</button>
          <button class="lesson-primary" type="button" data-action="open-hub">Back to lessons <span aria-hidden="true">→</span></button>
        </div>
      </div>`;
  }

  /* --------------------------------------------------------------- actions */

  private readonly handleClick = (event: MouseEvent): void => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-action]')
        : null;
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'open-hub') {
      this.openHub();
      return;
    }
    if (action === 'open-lesson') {
      const lessonId = target.dataset.lessonId;
      if (lessonId) this.openLesson(lessonId);
      return;
    }
    if (action === 'goto-step') {
      const step = target.dataset.step;
      if (LESSON_STEPS.some((item) => item.id === step)) {
        this.goToStep(step as LessonStepId);
      }
      return;
    }
    if (action === 'open-lab') {
      const lesson = this.currentLesson();
      if (!lesson) return;
      this.labOpened = true;
      this.options.onOpenLab(lesson);
      return;
    }
    if (action === 'answer') {
      const rawIndex = target.dataset.optionIndex;
      if (rawIndex === undefined) return;
      this.answerQuestion(Number(rawIndex));
      return;
    }
    if (action === 'next-question') {
      this.nextQuestion();
      return;
    }
    if (action === 'review-questions') {
      this.reviewMode = true;
      this.showSummary = false;
      this.questionIndex = 0;
      this.wrongOption = null;
      this.root.scrollTop = 0;
      this.render('.lesson-step-title');
      this.options.onAnnounce(
        'Reviewing question 1. All answers were already completed.',
      );
    }
  };

  private goToStep(step: LessonStepId): void {
    const lesson = this.currentLesson();
    if (!lesson) return;
    this.step = step;
    this.wrongOption = null;
    if (step === 'check') {
      this.enterCheck(lesson);
    }
    this.root.scrollTop = 0;
    const focus =
      step === 'check' && this.showSummary
        ? '.lesson-complete-title'
        : '.lesson-step-title';
    this.render(focus);
    const label = LESSON_STEPS.find((item) => item.id === step)?.label ?? step;
    if (step === 'check' && !this.showSummary) {
      this.options.onAnnounce(
        `Check your understanding. Question ${this.questionIndex + 1} of ${lesson.questions.length}.`,
      );
    } else if (step !== 'check') {
      this.options.onAnnounce(`${label}.`);
    }
  }

  private enterCheck(lesson: MiniLesson): void {
    const firstUnsolved = lesson.questions.findIndex(
      (question) => !isQuestionSolved(lesson, this.progress, question.id),
    );
    this.reviewMode = false;
    this.wrongOption = null;
    if (firstUnsolved === -1) {
      this.showSummary = true;
      this.questionIndex = 0;
    } else {
      this.showSummary = false;
      this.questionIndex = firstUnsolved;
    }
  }

  private answerQuestion(optionIndex: number): void {
    const lesson = this.currentLesson();
    const question = lesson?.questions[this.questionIndex];
    if (
      !lesson ||
      !question ||
      this.step !== 'check' ||
      this.showSummary ||
      isQuestionSolved(lesson, this.progress, question.id) ||
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex >= question.options.length
    ) {
      return;
    }
    if (optionIndex === question.correctIndex) {
      const nextProgress = recordCorrectAnswer(
        this.progress,
        lesson,
        question.id,
        optionIndex,
      );
      if (nextProgress !== this.progress) {
        this.progress = nextProgress;
        this.persistProgress();
      }
      this.wrongOption = null;
      this.render('[data-action="next-question"]');
      this.root
        .querySelector<HTMLElement>('[data-action="next-question"]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.options.onAnnounce(
        isLessonComplete(lesson, this.progress)
          ? 'Correct. All checks are solved.'
          : 'Correct.',
      );
    } else {
      this.wrongOption = optionIndex;
      this.render(`[data-action="answer"][data-option-index="${optionIndex}"]`);
      this.options.onAnnounce('Not quite yet. Read the hint and try another option.');
    }
  }

  private nextQuestion(): void {
    const lesson = this.currentLesson();
    const question = lesson?.questions[this.questionIndex];
    if (!lesson || !question || !isQuestionSolved(lesson, this.progress, question.id)) {
      return;
    }
    if (this.questionIndex < lesson.questions.length - 1) {
      this.questionIndex += 1;
      this.wrongOption = null;
      this.showSummary = false;
      this.root.scrollTop = 0;
      this.render('.lesson-step-title');
      this.options.onAnnounce(
        `Question ${this.questionIndex + 1} of ${lesson.questions.length}.`,
      );
    } else {
      this.showSummary = true;
      this.wrongOption = null;
      this.root.scrollTop = 0;
      this.render('.lesson-complete-title');
      this.options.onAnnounce('Lesson complete. All checks passed.');
    }
  }
}
