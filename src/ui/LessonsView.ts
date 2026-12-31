import type {
  LessonProgressState,
  LessonStepId,
  MiniLesson,
} from '../domain/lessons';
import type { QuizProgressState, UnitQuiz } from '../domain/quizzes';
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
import {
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
} from '../domain/quizzes';
import {
  type ActivityProgressState,
  emptyActivityProgress,
  parseActivityProgress,
  recordActiveDay,
  serializeActivityProgress,
  summarizeLearningProgress,
} from '../domain/progress';
import {
  type AchievementStatus,
  earnedAchievementCount,
  evaluateAchievements,
} from '../domain/achievements';
import { t } from '../i18n/translate';

export const LESSON_STORAGE_KEY = 'astrolab-school.lesson-progress.v1';
export const QUIZ_STORAGE_KEY = 'astrolab-school.quiz-progress.v1';
export const ACTIVITY_STORAGE_KEY = 'astrolab-school.activity-progress.v1';

const LESSON_STEPS: readonly { readonly id: LessonStepId }[] = [
  { id: 'goal' },
  { id: 'theory' },
  { id: 'try' },
  { id: 'check' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function lessonStepLabel(id: LessonStepId): string {
  return t(`lesson.step.${id}`);
}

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
  private quizId: string | null = null;
  private quizPhase: 'questions' | 'results' = 'questions';
  private quizAnswers: Array<number | null> = [];
  private quizProgress: QuizProgressState;
  private activityProgress: ActivityProgressState;
  private confirmReset = false;
  private newAchievementIds = new Set<string>();

  constructor(
    private readonly root: HTMLElement,
    private readonly lessons: readonly MiniLesson[],
    private readonly quizzes: readonly UnitQuiz[],
    private readonly options: LessonsViewOptions,
  ) {
    this.progress = this.loadProgress();
    this.quizProgress = this.loadQuizProgress();
    this.activityProgress = this.loadActivityProgress();
    this.root.addEventListener('click', this.handleClick);
  }

  get currentLessonId(): string | null {
    return this.lessonId;
  }

  get currentStep(): LessonStepId {
    return this.step;
  }

  get currentQuizId(): string | null {
    return this.quizId;
  }

  get completedCount(): number {
    return completedLessonCount(this.lessons, this.progress);
  }

  get quizzesAttempted(): number {
    return attemptedQuizCount(this.quizzes, this.quizProgress);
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
    this.quizId = null;
    this.quizPhase = 'questions';
    this.quizAnswers = [];
    this.step = 'goal';
    this.questionIndex = 0;
    this.showSummary = false;
    this.reviewMode = false;
    this.wrongOption = null;
    this.labOpened = false;
    this.confirmReset = false;
    this.newAchievementIds = new Set();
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
    this.quizId = null;
    this.quizPhase = 'questions';
    this.quizAnswers = [];
    this.step = step;
    this.questionIndex = 0;
    this.showSummary = false;
    this.reviewMode = false;
    this.wrongOption = null;
    this.labOpened = false;
    this.confirmReset = false;
    this.newAchievementIds = new Set();
    this.root.scrollTop = 0;
    this.render('#lesson-title');
    if (!options.silent) this.options.onStateChange();
  }

  openQuiz(quizId: string, options: { silent?: boolean } = {}): void {
    const quiz = this.quizzes.find((item) => item.id === quizId);
    if (!quiz) return;
    this.lessonId = null;
    this.step = 'goal';
    this.questionIndex = 0;
    this.showSummary = false;
    this.reviewMode = false;
    this.wrongOption = null;
    this.labOpened = false;
    this.confirmReset = false;
    this.newAchievementIds = new Set();
    this.quizId = quiz.id;
    const lastAnswers = quizLastAnswers(quiz, this.quizProgress);
    if (lastAnswers) {
      this.quizPhase = 'results';
      this.quizAnswers = [...lastAnswers];
    } else {
      this.quizPhase = 'questions';
      this.quizAnswers = quiz.questions.map(() => null);
    }
    this.root.scrollTop = 0;
    this.render('#quiz-title');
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

  private loadQuizProgress(): QuizProgressState {
    try {
      return parseQuizProgress(window.localStorage.getItem(QUIZ_STORAGE_KEY));
    } catch {
      return emptyQuizProgress();
    }
  }

  private persistQuizProgress(): void {
    try {
      window.localStorage.setItem(
        QUIZ_STORAGE_KEY,
        serializeQuizProgress(this.quizProgress),
      );
    } catch {
      // Private browsing or blocked storage: quiz progress stays in memory.
    }
  }

  private loadActivityProgress(): ActivityProgressState {
    try {
      return parseActivityProgress(window.localStorage.getItem(ACTIVITY_STORAGE_KEY));
    } catch {
      return emptyActivityProgress();
    }
  }

  private persistActivityProgress(): void {
    try {
      window.localStorage.setItem(
        ACTIVITY_STORAGE_KEY,
        serializeActivityProgress(this.activityProgress),
      );
    } catch {
      // Private browsing or blocked storage: the streak stays in memory.
    }
  }

  /** Remember that the learner practised today; one entry per local day. */
  private recordActivity(): void {
    const next = recordActiveDay(this.activityProgress);
    if (next === this.activityProgress) return;
    this.activityProgress = next;
    this.persistActivityProgress();
  }

  private clearStoredProgress(): void {
    this.progress = emptyLessonProgress();
    this.quizProgress = emptyQuizProgress();
    this.activityProgress = emptyActivityProgress();
    this.newAchievementIds = new Set();
    try {
      window.localStorage.removeItem(LESSON_STORAGE_KEY);
      window.localStorage.removeItem(QUIZ_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    } catch {
      // Storage may be unavailable; the in-memory state is still cleared.
    }
  }

  /* ----------------------------------------------------------- achievements */

  private achievementStatuses(): readonly AchievementStatus[] {
    return evaluateAchievements(
      this.lessons,
      this.progress,
      this.quizzes,
      this.quizProgress,
      this.activityProgress,
    );
  }

  private earnedAchievementIds(): ReadonlySet<string> {
    return new Set(
      this.achievementStatuses()
        .filter((achievement) => achievement.earned)
        .map((achievement) => achievement.id),
    );
  }

  /** Compare against a snapshot and remember which badges just unlocked. */
  private captureNewAchievements(
    before: ReadonlySet<string>,
  ): readonly AchievementStatus[] {
    const newlyEarned = this.achievementStatuses().filter(
      (achievement) => achievement.earned && !before.has(achievement.id),
    );
    for (const achievement of newlyEarned) {
      this.newAchievementIds.add(achievement.id);
    }
    return newlyEarned;
  }

  private achievementName(achievement: AchievementStatus): string {
    if (achievement.category === 'units') {
      const quiz = this.quizzes.find((item) => item.id === achievement.quizId);
      return t('achievement.unit.title', { title: quiz?.title ?? achievement.id });
    }
    return t(`achievement.${achievement.id}.title`);
  }

  private achievementDescription(achievement: AchievementStatus): string {
    if (achievement.category === 'units') return t('achievement.unit.description');
    return t(`achievement.${achievement.id}.description`);
  }

  private achievementAnnouncement(newlyEarned: readonly AchievementStatus[]): string {
    if (newlyEarned.length === 0) return '';
    return ` ${t('achievement.announce', {
      names: newlyEarned.map((achievement) => this.achievementName(achievement)).join(', '),
    })}`;
  }

  private achievementsMarkup(): string {
    const achievements = this.achievementStatuses();
    const earned = earnedAchievementCount(achievements);
    const cards = achievements
      .map((achievement) => {
        const percent =
          achievement.target > 0
            ? Math.round((achievement.current / achievement.target) * 100)
            : 0;
        const status = achievement.earned
          ? t('achievement.earned')
          : t('achievement.locked');
        const progress =
          achievement.target > 0
            ? `<div class="achievement-progress">
                <div class="achievement-progress-track" aria-hidden="true"><span style="width: ${percent}%"></span></div>
                <span class="achievement-progress-text">${escapeHtml(t('achievement.progress', { current: achievement.current, target: achievement.target }))}</span>
              </div>`
            : '';
        return `
          <li class="achievement-card${achievement.earned ? ' is-earned' : ''}" style="--achievement-accent: ${escapeHtml(achievement.accent)}">
            <span class="achievement-symbol" aria-hidden="true">${escapeHtml(achievement.symbol)}</span>
            <div class="achievement-body">
              <div class="achievement-title-row">
                <span class="achievement-title">${escapeHtml(this.achievementName(achievement))}</span>
                <span class="achievement-status">${escapeHtml(status)}</span>
              </div>
              <p class="achievement-description">${escapeHtml(this.achievementDescription(achievement))}</p>
              ${progress}
            </div>
          </li>`;
      })
      .join('');
    return `
      <section class="achievements-section" aria-labelledby="achievements-title">
        <div class="lesson-section-head">
          <h3 id="achievements-title" class="lesson-section-title">${t('achievement.sectionTitle')}</h3>
          <span class="lesson-section-note">${escapeHtml(t('achievement.sectionNote', { earned, total: achievements.length }))}</span>
        </div>
        <ul class="achievement-list">${cards}</ul>
      </section>`;
  }

  private newAchievementsMarkup(): string {
    if (this.newAchievementIds.size === 0) return '';
    const newlyEarned = this.achievementStatuses().filter((achievement) =>
      this.newAchievementIds.has(achievement.id),
    );
    if (newlyEarned.length === 0) return '';
    const names = newlyEarned
      .map((achievement) => this.achievementName(achievement))
      .join(' · ');
    return `
      <div class="achievement-unlock">
        <span class="achievement-unlock-mark" aria-hidden="true">★</span>
        <div class="achievement-unlock-body">
          <p class="achievement-unlock-title">${t('achievement.newHeading')}</p>
          <p class="achievement-unlock-names">${escapeHtml(names)}</p>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------- rendering */

  private currentLesson(): MiniLesson | undefined {
    return this.lessons.find((lesson) => lesson.id === this.lessonId);
  }

  private currentQuiz(): UnitQuiz | undefined {
    return this.quizzes.find((quiz) => quiz.id === this.quizId);
  }

  private render(focusSelector?: string): void {
    if (this.quizId !== null) {
      this.root.innerHTML = this.quizMarkup();
    } else if (this.lessonId === null) {
      this.root.innerHTML = this.hubMarkup();
    } else {
      this.root.innerHTML = this.lessonMarkup();
    }
    if (focusSelector) {
      this.root
        .querySelector<HTMLElement>(focusSelector)
        ?.focus({ preventScroll: true });
    }
  }

  private hubMarkup(): string {
    const total = this.lessons.length;
    const summary = summarizeLearningProgress(
      this.lessons,
      this.progress,
      this.quizzes,
      this.quizProgress,
      this.activityProgress,
    );
    const sortedLessons = [...this.lessons].sort((a, b) => a.number - b.number);
    const moreLessons =
      total < PLANNED_LESSON_COUNT
        ? t('lesson.hub.moreLessons', {
            total,
            planned: PLANNED_LESSON_COUNT,
          })
        : '';
    const cards = sortedLessons
      .map((lesson) => {
        const solved = solvedQuestionCount(lesson, this.progress);
        const complete = isLessonComplete(lesson, this.progress);
        const status = complete
          ? t('lesson.card.statusCompleted')
          : solved > 0
            ? t('lesson.card.statusProgress', {
                solved,
                total: lesson.questions.length,
              })
            : t('lesson.card.statusNew');
        const action = complete
          ? t('lesson.card.actionReview')
          : solved > 0
            ? t('lesson.card.actionContinue')
            : t('lesson.card.actionStart');
        return `
          <li class="lesson-card${complete ? ' is-complete' : ''}">
            <button
              class="lesson-card-button"
              type="button"
              data-action="open-lesson"
              data-lesson-id="${escapeHtml(lesson.id)}"
              aria-label="${escapeHtml(t('lesson.card.aria', { number: lesson.number, title: lesson.title, status }))}"
            >
              <span class="lesson-card-number" aria-hidden="true">${padNumber(lesson.number)}</span>
              <span class="lesson-card-main">
                <span class="lesson-card-kicker">${escapeHtml(t('lesson.card.kicker', { lab: lesson.labLabel, minutes: lesson.minutes, gradeBand: lesson.gradeBand }))}</span>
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

    const sortedQuizzes = [...this.quizzes].sort((a, b) => a.number - b.number);
    const attemptedQuizzes = attemptedQuizCount(this.quizzes, this.quizProgress);
    const quizCards = sortedQuizzes
      .map((quiz) => {
        const attempts = quizAttemptCount(quiz, this.quizProgress);
        const best = quizBestScore(quiz, this.quizProgress);
        const attempted = attempts > 0;
        const perfect = attempted && best === quiz.questions.length;
        const status = !attempted
          ? t('quiz.statusNotTried')
          : perfect
            ? t('quiz.statusBestPerfect', { best: best ?? 0, total: quiz.questions.length })
            : t('quiz.statusBest', { best: best ?? 0, total: quiz.questions.length });
        const action = attempted ? t('quiz.review') : t('quiz.start');
        return `
          <li class="quiz-card${attempted ? ' is-attempted' : ''}${perfect ? ' is-complete' : ''}">
            <button
              class="quiz-card-button"
              type="button"
              data-action="open-quiz"
              data-quiz-id="${escapeHtml(quiz.id)}"
              aria-label="${escapeHtml(t('quiz.cardAria', { number: quiz.number, title: quiz.title, status }))}"
            >
              <span class="quiz-card-kicker">${escapeHtml(t('quiz.cardKicker', { number: padNumber(quiz.number), range: quiz.lessonRange, count: quiz.questions.length }))}</span>
              <span class="quiz-card-title">${escapeHtml(quiz.title)}</span>
              <span class="quiz-card-summary">${escapeHtml(quiz.subtitle)}</span>
              <span class="quiz-card-footer">
                <span class="quiz-status${perfect ? ' is-complete' : attempted ? ' is-progress' : ''}">${escapeHtml(status)}</span>
                <span class="quiz-card-action">${action} <span aria-hidden="true">→</span></span>
              </span>
            </button>
          </li>`;
      })
      .join('');

    const flow = LESSON_STEPS.map(
      (item, index) => `
        <li class="lesson-flow-step">
          <span class="lesson-flow-number" aria-hidden="true">${index + 1}</span>
          <span>${lessonStepLabel(item.id)}</span>
        </li>`,
    ).join('');

    return `
      <div class="lesson-shell">
        <header class="lesson-hero">
          <div class="lesson-hero-copy">
            <p class="lesson-eyebrow">${t('lesson.hub.eyebrow')}</p>
            <h2 id="lesson-hub-title" class="lesson-heading" tabindex="-1">${t('lesson.hub.title')}</h2>
            <p class="lesson-lede">${t('lesson.hub.lede')}</p>
          </div>
        </header>
        <section class="lesson-progress-summary" aria-labelledby="lesson-progress-title">
          <div class="lesson-progress-summary-head">
            <div>
              <p class="lesson-progress-kicker">${t('progress.kicker')}</p>
              <h3 id="lesson-progress-title" class="lesson-progress-title" tabindex="-1">${t('progress.title')}</h3>
            </div>
            <div class="lesson-progress-overall">
              <strong>${summary.overallPercent}%</strong>
              <span>${escapeHtml(t('progress.overallLabel'))}</span>
            </div>
          </div>
          <div class="lesson-progress-track lesson-progress-track--overall" role="progressbar" aria-label="${escapeHtml(t('progress.overallAria'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${summary.overallPercent}">
            <span style="width: ${summary.overallPercent}%"></span>
          </div>
          <div class="lesson-progress-stats">
            <div class="lesson-progress-stat lesson-progress-stat--lessons">
              <span class="lesson-progress-label">${t('progress.lessonsLabel')}</span>
              <div class="lesson-progress-value"><strong>${summary.completedLessons}</strong> <span>${escapeHtml(t('lesson.hub.progressOfTotal', { total: summary.totalLessons }))}</span></div>
              <span class="lesson-progress-detail">${escapeHtml(t('progress.percentDone', { percent: summary.lessonPercent }))}</span>
            </div>
            <div class="lesson-progress-stat lesson-progress-stat--quizzes">
              <span class="lesson-progress-label">${t('progress.quizzesLabel')}</span>
              <div class="lesson-progress-value"><strong>${summary.passedQuizzes}</strong> <span>${escapeHtml(t('progress.quizzesOfTotal', { total: summary.totalQuizzes }))}</span></div>
              <span class="lesson-progress-detail">${escapeHtml(t('progress.quizzesAttempted', { attempted: summary.attemptedQuizzes, total: summary.totalQuizzes }))}</span>
            </div>
            <div class="lesson-progress-stat lesson-progress-stat--streak">
              <span class="lesson-progress-label">${t('progress.streakLabel')}</span>
              <div class="lesson-progress-value"><strong>${summary.currentStreak}</strong> <span>${escapeHtml(t(summary.currentStreak === 1 ? 'progress.streakDay' : 'progress.streakDays'))}</span></div>
              <span class="lesson-progress-detail">${escapeHtml(t('progress.longestStreak', { days: summary.longestStreak }))}</span>
            </div>
          </div>
          <div class="lesson-progress-footer">
            <p class="lesson-progress-note">${escapeHtml(t('progress.note'))}</p>
            ${
              this.confirmReset
                ? `<div class="lesson-progress-confirm" role="group" aria-label="${escapeHtml(t('progress.resetConfirmAria'))}">
                    <span>${escapeHtml(t('progress.resetConfirm'))}</span>
                    <button class="lesson-progress-reset is-danger" type="button" data-action="confirm-reset-progress">${escapeHtml(t('progress.resetYes'))}</button>
                    <button class="lesson-progress-reset" type="button" data-action="cancel-reset-progress">${escapeHtml(t('progress.resetCancel'))}</button>
                  </div>`
                : `<button class="lesson-progress-reset" type="button" data-action="request-reset-progress">${escapeHtml(t('progress.reset'))}</button>`
            }
          </div>
        </section>
        ${this.achievementsMarkup()}
        <ol class="lesson-flow" aria-label="${escapeHtml(t('lesson.hub.flowAria'))}">${flow}</ol>
        <div class="lesson-section-head">
          <h3 class="lesson-section-title">${t('lesson.hub.miniTitle')}</h3>
          <span class="lesson-section-note">${escapeHtml(t('lesson.hub.miniNote', { total }))}</span>
        </div>
        <ol class="lesson-list">${cards}</ol>
        <section class="quiz-section" aria-labelledby="quiz-hub-title">
          <div class="lesson-section-head">
            <h3 id="quiz-hub-title" class="lesson-section-title">${t('lesson.hub.quizTitle')}</h3>
            <span class="lesson-section-note">${escapeHtml(t('lesson.hub.quizNote', { attempted: attemptedQuizzes, total: sortedQuizzes.length }))}</span>
          </div>
          <ul class="quiz-list">${quizCards}</ul>
        </section>
        <p class="lesson-footnote">${escapeHtml(moreLessons)}${t('lesson.hub.footnote')}</p>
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
      return `<li class="lesson-step${stateClass}"${current}><span class="lesson-step-number" aria-hidden="true">${index + 1}</span>${lessonStepLabel(item.id)}</li>`;
    }).join('');

    return `
      <div class="lesson-shell lesson-detail">
        <button class="lesson-back" type="button" data-action="open-hub">
          <span aria-hidden="true">←</span> ${t('lesson.back')}
        </button>
        <header class="lesson-hero lesson-hero--lesson">
          <p class="lesson-eyebrow">${escapeHtml(t('lesson.eyebrow', { number: padNumber(lesson.number), lab: lesson.labLabel, minutes: lesson.minutes }))}</p>
          <h2 id="lesson-title" class="lesson-heading" tabindex="-1">${escapeHtml(lesson.title)}</h2>
          <p class="lesson-lede">${escapeHtml(lesson.subtitle)}</p>
          <ol class="lesson-steps" aria-label="${escapeHtml(t('lesson.stepsAria'))}">${steps}</ol>
        </header>
        <article class="lesson-stage" aria-label="${escapeHtml(t('lesson.contentAria'))}">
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
    return t('lesson.stepKicker', {
      step: index + 1,
      total: LESSON_STEPS.length,
      label: lessonStepLabel(step),
    });
  }

  private footerActions(
    backStep: LessonStepId | null,
    nextStep: LessonStepId | null,
    nextLabel: string,
  ): string {
    const back = backStep
      ? `<button class="lesson-secondary" type="button" data-action="goto-step" data-step="${backStep}"><span aria-hidden="true">←</span> ${t('lesson.backButton')}</button>`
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
      <h3 class="lesson-step-title" tabindex="-1">${t('lesson.goal.title')}</h3>
      <p class="lesson-statement">${escapeHtml(lesson.goal)}</p>
      <ul class="lesson-goals">${objectives}</ul>
      <div class="lesson-actions">
        <button class="lesson-primary" type="button" data-action="goto-step" data-step="theory">${t('lesson.goal.start')} <span aria-hidden="true">→</span></button>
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
      <h3 class="lesson-step-title" tabindex="-1">${t('lesson.theory.title')}</h3>
      <div class="lesson-theory">${sections}</div>
      <div class="lesson-key">
        <span class="lesson-key-label">${t('lesson.theory.keyIdea')}</span>
        <p>${escapeHtml(lesson.keyIdea)}</p>
      </div>
      ${this.footerActions('goal', 'try', t('lesson.theory.try'))}`;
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
          <strong>${t(this.labOpened ? 'lesson.try.labOpened' : 'lesson.try.setUp')}</strong>
          <span class="lesson-lab-note">${escapeHtml(task.setupNote ?? t('lesson.try.defaultNote'))}</span>
        </div>
        <button class="lesson-primary" type="button" data-action="open-lab">
          ${escapeHtml(t(this.labOpened ? 'lesson.try.reopen' : 'lesson.try.open', { lab: lesson.labLabel }))} <span aria-hidden="true">→</span>
        </button>
      </div>
      <p class="lesson-hint">${t('lesson.try.returnHint')}</p>
      ${this.footerActions('theory', 'check', t('lesson.try.next'))}`;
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
      feedback = `<div class="lesson-feedback is-correct" id="lesson-feedback" role="status" tabindex="-1"><strong>${t('lesson.check.correct')}</strong> ${escapeHtml(question.explanation)}</div>`;
    } else if (this.wrongOption !== null) {
      feedback = `<div class="lesson-feedback is-wrong" id="lesson-feedback" role="status" tabindex="-1"><strong>${t('lesson.check.notQuite')}</strong> ${escapeHtml(question.explanation)} ${t('lesson.check.tryAnother')}</div>`;
    }

    const nextLabel =
      this.questionIndex < total - 1
        ? t('lesson.check.next')
        : this.reviewMode
          ? t('lesson.check.backSummary')
          : t('lesson.check.finish');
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
    const answeredLabel = correct === null ? '' : t('lesson.check.answered');

    return `
      <div class="lesson-check-head">
        <p class="lesson-step-kicker">${this.stepKicker('check')}</p>
        <span class="lesson-check-count" aria-label="${escapeHtml(t('lesson.check.questionCount', { current: this.questionIndex + 1, total }))}">${escapeHtml(t('lesson.check.questionCount', { current: this.questionIndex + 1, total }))}</span>
      </div>
      <div class="lesson-dots" aria-hidden="true">${dots}</div>
      <h3 class="lesson-step-title" tabindex="-1">${escapeHtml(question.prompt)}</h3>
      <p class="lesson-check-note">${answeredLabel || t('lesson.check.choose')}</p>
      <div class="lesson-options" role="group" aria-label="${escapeHtml(t('lesson.check.optionsAria'))}">${options}</div>
      ${feedback}
      <div class="lesson-actions">
        <button class="lesson-secondary" type="button" data-action="goto-step" data-step="try"><span aria-hidden="true">←</span> ${t('lesson.check.backToTask')}</button>
        ${nextButton}
      </div>`;
  }

  private summaryMarkup(lesson: MiniLesson): string {
    return `
      <div class="lesson-complete">
        <span class="lesson-complete-mark" aria-hidden="true">✓</span>
        <p class="lesson-step-kicker">${escapeHtml(t('lesson.summary.complete', { kicker: this.stepKicker('check') }))}</p>
        <h3 class="lesson-complete-title" tabindex="-1">${t('lesson.summary.title')}</h3>
        <p class="lesson-complete-copy">${escapeHtml(lesson.takeaway)}</p>
        <p class="lesson-complete-score">${escapeHtml(t('lesson.summary.score', { total: lesson.questions.length }))}</p>
        ${this.newAchievementsMarkup()}
        <div class="lesson-actions lesson-actions--center">
          <button class="lesson-secondary" type="button" data-action="goto-step" data-step="goal"><span aria-hidden="true">←</span> ${t('lesson.summary.reviewIdea')}</button>
          <button class="lesson-secondary" type="button" data-action="review-questions">${t('lesson.summary.reviewQuestions')}</button>
          <button class="lesson-primary" type="button" data-action="open-hub">${t('lesson.summary.backToLessons')} <span aria-hidden="true">→</span></button>
        </div>
      </div>`;
  }

  private quizMarkup(): string {
    const quiz = this.currentQuiz();
    if (!quiz) return this.hubMarkup();
    const phase = this.quizPhase;
    const steps = [
      { number: 1, label: t('quiz.answerStep'), state: phase === 'questions' ? 'is-current' : 'is-done' },
      { number: 2, label: t('quiz.resultsStep'), state: phase === 'results' ? 'is-current' : '' },
    ]
      .map((item) => {
        const current = item.state === 'is-current' ? ' aria-current="step"' : '';
        return `<li class="lesson-step ${item.state}"${current}><span class="lesson-step-number" aria-hidden="true">${item.number}</span>${item.label}</li>`;
      })
      .join('');

    return `
      <div class="lesson-shell lesson-detail lesson-detail--quiz">
        <button class="lesson-back" type="button" data-action="open-hub">
          <span aria-hidden="true">←</span> ${t('lesson.back')}
        </button>
        <header class="lesson-hero lesson-hero--lesson">
          <p class="lesson-eyebrow">${escapeHtml(t('quiz.eyebrow', { number: padNumber(quiz.number), range: quiz.lessonRange, count: quiz.questions.length }))}</p>
          <h2 id="quiz-title" class="lesson-heading" tabindex="-1">${escapeHtml(quiz.title)}</h2>
          <p class="lesson-lede">${escapeHtml(quiz.subtitle)}</p>
          <ol class="lesson-steps" aria-label="${escapeHtml(t('quiz.stepsAria'))}">${steps}</ol>
        </header>
        <article class="lesson-stage lesson-stage--quiz" aria-label="${escapeHtml(t('quiz.contentAria'))}">
          ${phase === 'questions' ? this.quizQuestionsMarkup(quiz) : this.quizResultsMarkup(quiz)}
        </article>
      </div>`;
  }

  private quizQuestionsMarkup(quiz: UnitQuiz): string {
    const total = quiz.questions.length;
    const answered = this.quizAnswers.filter((answer) => answer !== null).length;
    const questions = quiz.questions
      .map((question, questionIndex) => {
        const selected = this.quizAnswers[questionIndex];
        const options = question.options
          .map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            return `
              <button
                class="lesson-option quiz-option${isSelected ? ' is-selected' : ''}"
                type="button"
                data-action="quiz-answer"
                data-question-index="${questionIndex}"
                data-option-index="${optionIndex}"
                aria-pressed="${isSelected}"
              >
                <span class="lesson-option-letter" aria-hidden="true">${OPTION_LETTERS[optionIndex] ?? optionIndex + 1}</span>
                <span class="lesson-option-text">${escapeHtml(option)}</span>
                <span class="quiz-option-mark" aria-hidden="true"></span>
              </button>`;
          })
          .join('');
        return `
          <li class="quiz-question">
            <h4 class="quiz-question-title">${escapeHtml(t('quiz.question', { current: questionIndex + 1, total }))}</h4>
            <p class="quiz-question-prompt">${escapeHtml(question.prompt)}</p>
            <div class="lesson-options" role="group" aria-label="${escapeHtml(t('quiz.optionsAria', { number: questionIndex + 1 }))}">${options}</div>
          </li>`;
      })
      .join('');

    return `
      <div class="quiz-intro">
        <p class="lesson-step-kicker">${t('quiz.introKicker')}</p>
        <h3 class="lesson-step-title" tabindex="-1">${t('quiz.introTitle')}</h3>
        <p class="lesson-copy">${t('quiz.introCopy')}</p>
      </div>
      <ol class="quiz-questions">${questions}</ol>
      <div class="lesson-actions quiz-actions">
        <span class="quiz-answer-progress" data-quiz-progress aria-live="polite">${escapeHtml(answered === total ? t('quiz.allAnswered', { total }) : t('quiz.answerProgress', { answered, total }))}</span>
        <button class="lesson-primary" type="button" data-action="submit-quiz" ${answered === total ? '' : 'disabled'}>${t('quiz.submit')} <span aria-hidden="true">→</span></button>
      </div>`;
  }

  private quizResultsMarkup(quiz: UnitQuiz): string {
    const total = quiz.questions.length;
    const answers = this.quizAnswers.map((answer) => answer ?? -1);
    const score = scoreQuiz(quiz, answers);
    const best = quizBestScore(quiz, this.quizProgress) ?? score;
    const attempts = quizAttemptCount(quiz, this.quizProgress);
    const heading =
      score === total
        ? t('quiz.headingPerfect')
        : score >= total - 1
          ? t('quiz.headingClose')
          : score >= Math.ceil(total / 2)
            ? t('quiz.headingGood')
            : t('quiz.headingKeep');
    const reviews = quiz.questions
      .map((question, questionIndex) => {
        const chosen = answers[questionIndex] ?? -1;
        const correct = chosen === question.correctIndex;
        const chosenText = question.options[chosen] ?? t('quiz.noAnswer');
        const correctText = question.options[question.correctIndex] ?? '';
        return `
          <li class="quiz-review-item${correct ? ' is-correct' : ' is-wrong'}">
            <span class="quiz-review-mark" aria-hidden="true">${correct ? '✓' : '×'}</span>
            <div class="quiz-review-body">
              <h4 class="quiz-review-question">${questionIndex + 1}. ${escapeHtml(question.prompt)}</h4>
              <p class="quiz-review-answer"><span class="quiz-review-label">${t('quiz.yourAnswer')}</span> ${escapeHtml(chosenText)}</p>
              ${correct ? '' : `<p class="quiz-review-answer quiz-review-answer--correct"><span class="quiz-review-label">${t('quiz.correctAnswer')}</span> ${escapeHtml(correctText)}</p>`}
              <p class="quiz-review-explanation">${escapeHtml(question.explanation)}</p>
            </div>
          </li>`;
      })
      .join('');

    return `
      <div class="quiz-result">
        <p class="lesson-step-kicker">${t('quiz.resultsKicker')}</p>
        <div class="quiz-score" role="status"><strong>${score}</strong><span>${escapeHtml(t('quiz.score', { total }))}</span></div>
        <h3 class="quiz-results-title" tabindex="-1">${heading}</h3>
        <p class="quiz-result-note">${escapeHtml(t(attempts === 1 ? 'quiz.bestNoteOne' : 'quiz.bestNoteMany', { best, total, attempts }))}</p>
        ${this.newAchievementsMarkup()}
      </div>
      <ol class="quiz-review">${reviews}</ol>
      <div class="lesson-actions">
        <button class="lesson-secondary" type="button" data-action="open-hub"><span aria-hidden="true">←</span> ${t('quiz.back')}</button>
        <button class="lesson-primary" type="button" data-action="retry-quiz">${t('quiz.retry')} <span aria-hidden="true">→</span></button>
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
    if (action === 'request-reset-progress') {
      this.confirmReset = true;
      this.render('[data-action="confirm-reset-progress"]');
      this.options.onAnnounce(t('progress.announce.confirm'));
      return;
    }
    if (action === 'cancel-reset-progress') {
      this.confirmReset = false;
      this.render('[data-action="request-reset-progress"]');
      return;
    }
    if (action === 'confirm-reset-progress') {
      this.clearStoredProgress();
      this.confirmReset = false;
      this.root.scrollTop = 0;
      this.render('#lesson-progress-title');
      this.options.onAnnounce(t('progress.announce.reset'));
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
        if (this.step === 'check' && this.showSummary) {
          this.newAchievementIds = new Set();
        }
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
      this.newAchievementIds = new Set();
      this.reviewMode = true;
      this.showSummary = false;
      this.questionIndex = 0;
      this.wrongOption = null;
      this.root.scrollTop = 0;
      this.render('.lesson-step-title');
      this.options.onAnnounce(
        t('lesson.announce.reviewing'),
      );
      return;
    }
    if (action === 'open-quiz') {
      const quizId = target.dataset.quizId;
      if (quizId) this.openQuiz(quizId);
      return;
    }
    if (action === 'quiz-answer') {
      const questionIndex = Number(target.dataset.questionIndex);
      const optionIndex = Number(target.dataset.optionIndex);
      this.selectQuizOption(questionIndex, optionIndex);
      return;
    }
    if (action === 'submit-quiz') {
      this.submitQuiz();
      return;
    }
    if (action === 'retry-quiz') {
      this.newAchievementIds = new Set();
      this.retryQuiz();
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
    const label = lessonStepLabel(step);
    if (step === 'check' && !this.showSummary) {
      this.options.onAnnounce(
        t('lesson.announce.checkUnderstanding', {
          current: this.questionIndex + 1,
          total: lesson.questions.length,
        }),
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
    const earnedBefore = this.earnedAchievementIds();
    this.recordActivity();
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
      const newlyEarned = this.captureNewAchievements(earnedBefore);
      this.wrongOption = null;
      this.render('[data-action="next-question"]');
      this.root
        .querySelector<HTMLElement>('[data-action="next-question"]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const baseMessage = isLessonComplete(lesson, this.progress)
        ? t('lesson.announce.correctAll')
        : t('lesson.announce.correct');
      this.options.onAnnounce(`${baseMessage}${this.achievementAnnouncement(newlyEarned)}`);
    } else {
      const newlyEarned = this.captureNewAchievements(earnedBefore);
      this.wrongOption = optionIndex;
      this.render(`[data-action="answer"][data-option-index="${optionIndex}"]`);
      this.options.onAnnounce(
        `${t('lesson.announce.notQuite')}${this.achievementAnnouncement(newlyEarned)}`,
      );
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
        t('lesson.announce.question', {
          current: this.questionIndex + 1,
          total: lesson.questions.length,
        }),
      );
    } else {
      this.showSummary = true;
      this.wrongOption = null;
      this.root.scrollTop = 0;
      this.render('.lesson-complete-title');
      this.options.onAnnounce(t('lesson.announce.complete'));
    }
  }

  private selectQuizOption(questionIndex: number, optionIndex: number): void {
    const quiz = this.currentQuiz();
    if (!quiz || this.quizPhase !== 'questions') return;
    if (!Number.isInteger(questionIndex) || !Number.isInteger(optionIndex)) return;
    const question = quiz.questions[questionIndex];
    if (!question || optionIndex < 0 || optionIndex >= question.options.length) return;
    this.quizAnswers[questionIndex] = optionIndex;
    for (const option of this.root.querySelectorAll<HTMLElement>(
      `[data-action="quiz-answer"][data-question-index="${questionIndex}"]`,
    )) {
      const isSelected = Number(option.dataset.optionIndex) === optionIndex;
      option.classList.toggle('is-selected', isSelected);
      option.setAttribute('aria-pressed', String(isSelected));
    }
    this.updateQuizSubmitState();
    this.options.onAnnounce(
      t('lesson.announce.questionAnswered', {
        question: questionIndex + 1,
        letter: OPTION_LETTERS[optionIndex] ?? optionIndex + 1,
      }),
    );
  }

  private updateQuizSubmitState(): void {
    const quiz = this.currentQuiz();
    if (!quiz) return;
    const total = quiz.questions.length;
    const answered = this.quizAnswers.filter((answer) => answer !== null).length;
    const progress = this.root.querySelector<HTMLElement>('[data-quiz-progress]');
    if (progress) {
      progress.textContent =
        answered === total
          ? t('quiz.allAnswered', { total })
          : t('quiz.answerProgress', { answered, total });
    }
    const submit = this.root.querySelector<HTMLButtonElement>('[data-action="submit-quiz"]');
    if (submit) submit.disabled = answered < total;
  }

  private submitQuiz(): void {
    const quiz = this.currentQuiz();
    if (!quiz || this.quizPhase !== 'questions') return;
    const answers = this.quizAnswers.map((answer) => answer ?? -1);
    if (!answersAreComplete(quiz, answers)) return;
    const earnedBefore = this.earnedAchievementIds();
    this.recordActivity();
    const nextProgress = recordQuizAttempt(this.quizProgress, quiz, answers);
    if (nextProgress !== this.quizProgress) {
      this.quizProgress = nextProgress;
      this.persistQuizProgress();
    }
    const newlyEarned = this.captureNewAchievements(earnedBefore);
    this.quizPhase = 'results';
    this.root.scrollTop = 0;
    this.render('.quiz-results-title');
    this.options.onAnnounce(
      `${t('quiz.announceChecked', {
        score: scoreQuiz(quiz, answers),
        total: quiz.questions.length,
      })}${this.achievementAnnouncement(newlyEarned)}`,
    );
  }

  private retryQuiz(): void {
    const quiz = this.currentQuiz();
    if (!quiz) return;
    this.quizPhase = 'questions';
    this.quizAnswers = quiz.questions.map(() => null);
    this.root.scrollTop = 0;
    this.render('.lesson-step-title');
    this.options.onAnnounce(t('quiz.announceReset'));
  }
}
