import { AmbientMusic } from '../audio/ambientMusic';
import { isBodyId, type BodyId, type ViewId } from '../data/bodies';
import {
  isCatalogObjectId,
  type CatalogObjectId,
} from '../data/celestialCatalog';
import {
  DEFAULT_ORBIT_PRESET_ID,
  ORBIT_PRESETS,
  getOrbitPreset,
  type OrbitPresetId,
} from '../data/orbitPresets';
import { findMiniLesson } from '../data/lessons';
import { findMiniQuiz } from '../data/quizzes';
import type { MiniLesson } from '../domain/lessons';
import { getFacts, type Fact } from '../domain/facts';
import { getDeepSkyObject } from '../domain/deepSky';
import { getConstellationSummary } from '../domain/nearbySky';
import {
  getLocalizedBodies,
  getLocalizedBody,
  getLocalizedBodyName,
  getLocalizedLesson,
  getLocalizedLessons,
  getLocalizedOrbitPreset,
  getLocalizedOrbitPresets,
  getLocalizedQuiz,
  getLocalizedQuizzes,
} from '../i18n/content';
import { applyDocumentTranslations } from '../i18n/html';
import { changeLocale, getLocale, isLocale } from '../i18n/locale';
import { formatFixed, t } from '../i18n/translate';
import {
  MAX_ECCENTRICITY,
  MAX_SEMI_MAJOR_AU,
  MIN_ECCENTRICITY,
  MIN_SEMI_MAJOR_AU,
  orbitPeriodYears,
} from '../domain/orbit';
import {
  MOON_PHASE_MILESTONES,
  SYNODIC_MONTH_DAYS,
  moonPhaseForDay,
  nearestMoonPhaseMilestone,
  normalizeMoonDay,
  type MoonPhaseMilestone,
} from '../domain/moonPhases';
import type { TimeMode } from '../domain/time';
import { MOON_ORBIT_INCLINATION_DEG } from '../domain/eclipses';
import { EclipseLab, type EclipseReadout, type EclipsesKind } from '../scene/EclipseLab';
import {
  createDeepSkyBackground,
  type DeepSkyBackground,
  type DeepSkyBackgroundState,
} from '../scene/deepSkyBackground';
import { MoonPhases } from '../scene/MoonPhases';
import type { NearbyConstellationDebugState } from '../scene/nearbyConstellations';
import type { DeepSkyObjectDebugState } from '../scene/deepSkyObjects';
import { OrbitLab, type OrbitReadout } from '../scene/OrbitLab';
import { Planetarium } from '../scene/Planetarium';
import type { StarFieldDebugState } from '../scene/starfield';
import { LessonsView, QUIZ_STORAGE_KEY } from './LessonsView';
import { LessonSpace } from './lessonSpace';
import { parseQuizProgress } from '../domain/quizzes';
import { isStarshipUnlocked } from '../domain/starshipAccess';
import { StarshipView, type StarshipDebugState } from './StarshipView';
import {
  CompendiumView,
  compendiumObjectName,
  loadObjectManifest,
} from './CompendiumView';

type ModeId =
  | 'planetarium'
  | 'orbit-lab'
  | 'moon-phases'
  | 'eclipses'
  | 'compendium'
  | 'starship'
  | 'lessons';

interface AppState {
  mode: ModeId;
  selected: ViewId;
  infoExpanded: boolean;
  motionOn: boolean;
  musicOn: boolean;
  sceneReady: boolean;
  orbitReady: boolean;
  moonReady: boolean;
  eclipseReady: boolean;
  loadingDone: boolean;
  orbitPresetId: OrbitPresetId;
  orbitA: number;
  orbitE: number;
  orbitShowSectors: boolean;
  orbitExpanded: boolean;
  moonDay: number;
  moonExpanded: boolean;
  eclipseKind: EclipsesKind;
  eclipseNodeDeg: number;
  eclipseInclinationDeg: number;
  eclipseExpanded: boolean;
  timeMode: TimeMode;
  /** Constellation whose info panel is open, or null for the world panel. */
  constellationId: string | null;
  /** Deep-sky object whose info panel is open, or null. */
  deepSkyId: string | null;
  /** Object selected in the Compendium tab. */
  compendiumId: CatalogObjectId;
}

interface DebugState {
  readonly selected: ViewId;
  readonly mode: ModeId;
  readonly motionOn: boolean;
  readonly musicOn: boolean;
  readonly musicAudioState: string;
  readonly sceneReady: boolean;
  readonly orbitReady: boolean;
  readonly moonReady: boolean;
  readonly eclipseReady: boolean;
  readonly orbitA: number;
  readonly orbitE: number;
  readonly orbitPresetId: OrbitPresetId;
  readonly orbitShowSectors: boolean;
  readonly moonDay: number;
  readonly eclipseKind: EclipsesKind;
  readonly eclipseNodeDeg: number;
  readonly eclipseInclinationDeg: number;
  readonly timeMode: TimeMode;
  readonly lessonId: string | null;
  readonly lessonStep: string;
  readonly lessonsCompleted: number;
  readonly quizId: string | null;
  readonly quizzesAttempted: number;
  readonly lessonSpaceActive: boolean;
  readonly lessonSpaceAnimating: boolean;
  /** Shared deep-sky background clock; null in the Planetarium. */
  readonly backdropTime: number | null;
  readonly photoMode: boolean;
  /** False while photo mode hides the schematic planet and Moon orbit lines. */
  readonly orbitLinesVisible: boolean;
  readonly constellationId: string | null;
  readonly deepSkyId: string | null;
  readonly compendiumId: CatalogObjectId;
}

interface AstrolabDebugApi {
  selectView: (view: ViewId) => void;
  selectMode: (mode: ModeId) => void;
  setOrbit: (aAu: number, eccentricity: number) => void;
  setMoonDay: (day: number) => void;
  setTimeMode: (mode: TimeMode) => void;
  setEclipseKind: (kind: EclipsesKind) => void;
  setEclipseNodeDeg: (degrees: number) => void;
  projectBody: (id: BodyId) => { x: number; y: number } | null;
  openLesson: (lessonId: string) => void;
  openLessonHub: () => void;
  openQuiz: (quizId: string) => void;
  openCompendium: (id: CatalogObjectId) => void;
  getStarshipState: () => StarshipDebugState;
  spawnMeteor: () => boolean;
  getStarFieldState: () => StarFieldDebugState | null;
  projectConstellation: (id: string) => { x: number; y: number } | null;
  projectNearbyStar: (starId: string) => { x: number; y: number } | null;
  getConstellationState: () => NearbyConstellationDebugState | null;
  projectDeepSky: (id: string) => { x: number; y: number } | null;
  getDeepSkyState: () => DeepSkyObjectDebugState | null;
  getDeepSkyBackdropState: () => DeepSkyBackgroundState | null;
  getState: () => DebugState;
}

declare global {
  interface Window {
    __astrolab?: AstrolabDebugApi;
  }
}

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Required element #${id} is missing from index.html`);
  return element as T;
}

function isModeId(value: string | undefined): value is ModeId {
  return (
    value === 'planetarium' ||
    value === 'orbit-lab' ||
    value === 'moon-phases' ||
    value === 'eclipses' ||
    value === 'compendium' ||
    value === 'starship' ||
    value === 'lessons'
  );
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function createAstroLabApp(): void {
  const app = requireElement<HTMLDivElement>('app');
  applyDocumentTranslations();
  const viewport = requireElement<HTMLDivElement>('viewport');
  const topbar = requireElement<HTMLElement>('topbar');
  const modeNav = requireElement<HTMLElement>('mode-nav');
  const timeNav = requireElement<HTMLElement>('time-nav');
  const worldNav = requireElement<HTMLElement>('world-nav');
  const infoPanel = requireElement<HTMLElement>('info-panel');
  const infoKicker = requireElement<HTMLParagraphElement>('info-kicker');
  const infoTitle = requireElement<HTMLHeadingElement>('info-title');
  const infoTagline = requireElement<HTMLParagraphElement>('info-tagline');
  const infoDescription = requireElement<HTMLParagraphElement>('info-description');
  const infoFacts = requireElement<HTMLDListElement>('info-facts');
  const infoHighlightLabel = requireElement<HTMLSpanElement>('info-highlight-label');
  const infoHighlight = requireElement<HTMLParagraphElement>('info-highlight');
  const infoToggle = requireElement<HTMLButtonElement>('info-toggle');
  const infoToggleLabel = requireElement<HTMLSpanElement>('info-toggle-label');
  const motionButton = requireElement<HTMLButtonElement>('toggle-motion');
  const motionLabel = requireElement<HTMLSpanElement>('motion-label');
  const motionIcon = requireElement<HTMLSpanElement>('motion-icon');
  const motionExtra = requireElement<HTMLSpanElement>('motion-extra');
  const musicButton = requireElement<HTMLButtonElement>('toggle-music');
  const musicIcon = requireElement<HTMLSpanElement>('music-icon');
  const languageSelect = requireElement<HTMLSelectElement>('language-select');
  languageSelect.value = getLocale();
  const interactionHint = requireElement<HTMLDivElement>('interaction-hint');
  const sceneControls = requireElement<HTMLDivElement>('scene-controls');
  const photoToggle = requireElement<HTMLButtonElement>('photo-mode-toggle');
  const photoToggleLabel = requireElement<HTMLSpanElement>('photo-toggle-label');
  const vrButton = requireElement<HTMLButtonElement>('vr-mode-toggle');
  const vrDialog = requireElement<HTMLDialogElement>('vr-dialog');
  const vrDialogTitle = requireElement<HTMLHeadingElement>('vr-dialog-title');
  const vrDialogMessage = requireElement<HTMLParagraphElement>('vr-dialog-message');
  const vrDialogClose = requireElement<HTMLButtonElement>('vr-dialog-close');
  const constellationPanel = requireElement<HTMLElement>('constellation-panel');
  const constellationKicker = requireElement<HTMLParagraphElement>('constellation-kicker');
  const constellationTitle = requireElement<HTMLHeadingElement>('constellation-title');
  const constellationTagline = requireElement<HTMLParagraphElement>('constellation-tagline');
  const constellationDescription = requireElement<HTMLParagraphElement>(
    'constellation-description',
  );
  const constellationFacts = requireElement<HTMLDListElement>('constellation-facts');
  const constellationHighlightLabel = requireElement<HTMLSpanElement>(
    'constellation-highlight-label',
  );
  const constellationHighlight = requireElement<HTMLParagraphElement>(
    'constellation-highlight',
  );
  const constellationClose = requireElement<HTMLButtonElement>('constellation-close');
  const deepSkyPanel = requireElement<HTMLElement>('deep-sky-panel');
  const deepSkyKicker = requireElement<HTMLParagraphElement>('deep-sky-kicker');
  const deepSkyTitle = requireElement<HTMLHeadingElement>('deep-sky-title');
  const deepSkyTagline = requireElement<HTMLParagraphElement>('deep-sky-tagline');
  const deepSkyDescription = requireElement<HTMLParagraphElement>(
    'deep-sky-description',
  );
  const deepSkyFacts = requireElement<HTMLDListElement>('deep-sky-facts');
  const deepSkyHighlightLabel = requireElement<HTMLSpanElement>(
    'deep-sky-highlight-label',
  );
  const deepSkyHighlight = requireElement<HTMLParagraphElement>('deep-sky-highlight');
  const deepSkyClose = requireElement<HTMLButtonElement>('deep-sky-close');
  const loadingScreen = requireElement<HTMLDivElement>('loading-screen');
  const fallback = requireElement<HTMLDivElement>('viewport-fallback');
  const sceneStatus = requireElement<HTMLDivElement>('scene-status');
  const lessonPanel = requireElement<HTMLElement>('lesson-panel');
  const lessonFrame = requireElement<HTMLDivElement>('lesson-frame');
  const lessonSpaceRoot = requireElement<HTMLDivElement>('lesson-space');
  const compendiumFrame = requireElement<HTMLElement>('compendium-frame');
  const compendiumViewRoot = requireElement<HTMLDivElement>('compendium-view');
  const starshipFrame = requireElement<HTMLElement>('starship-frame');
  const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');
  const mainContent = document.querySelector<HTMLElement>('#main-content');
  const photoHiddenElements: HTMLElement[] = [
    topbar,
    modeNav,
    timeNav,
    worldNav,
    infoPanel,
    constellationPanel,
    deepSkyPanel,
    interactionHint,
    ...(skipLink ? [skipLink] : []),
  ];

  const orbitPanel = requireElement<HTMLElement>('orbit-panel');
  const orbitToggle = requireElement<HTMLButtonElement>('orbit-toggle');
  const orbitToggleLabel = requireElement<HTMLSpanElement>('orbit-toggle-label');
  const orbitPresets = requireElement<HTMLDivElement>('orbit-presets');
  const orbitAInput = requireElement<HTMLInputElement>('orbit-a');
  const orbitEInput = requireElement<HTMLInputElement>('orbit-e');
  const orbitAValue = requireElement<HTMLOutputElement>('orbit-a-value');
  const orbitEValue = requireElement<HTMLOutputElement>('orbit-e-value');
  const orbitLiveDistance = requireElement<HTMLElement>('orbit-live-distance');
  const orbitLiveSpeed = requireElement<HTMLElement>('orbit-live-speed');
  const orbitPeriod = requireElement<HTMLElement>('orbit-period');
  const orbitPerihelion = requireElement<HTMLElement>('orbit-perihelion');
  const orbitAphelion = requireElement<HTMLElement>('orbit-aphelion');
  const orbitKepler = requireElement<HTMLElement>('orbit-kepler');
  const orbitSectors = requireElement<HTMLInputElement>('orbit-sectors');
  const orbitReset = requireElement<HTMLButtonElement>('orbit-reset');

  const moonPanel = requireElement<HTMLElement>('moon-panel');
  const moonToggle = requireElement<HTMLButtonElement>('moon-toggle');
  const moonToggleLabel = requireElement<HTMLSpanElement>('moon-toggle-label');
  const moonDayInput = requireElement<HTMLInputElement>('moon-day');
  const moonDayValue = requireElement<HTMLOutputElement>('moon-day-value');
  const moonPhaseName = requireElement<HTMLElement>('moon-phase-name');
  const moonIllumination = requireElement<HTMLElement>('moon-illumination');
  const moonDayReadout = requireElement<HTMLElement>('moon-day-readout');
  const moonMilestones = requireElement<HTMLDivElement>('moon-milestones');

  const eclipsePanel = requireElement<HTMLElement>('eclipse-panel');
  const eclipseToggle = requireElement<HTMLButtonElement>('eclipse-toggle');
  const eclipseToggleLabel = requireElement<HTMLSpanElement>('eclipse-toggle-label');
  const eclipseKindGroup = requireElement<HTMLDivElement>('eclipse-kind');
  const eclipseNodeInput = requireElement<HTMLInputElement>('eclipse-node');
  const eclipseNodeValue = requireElement<HTMLOutputElement>('eclipse-node-value');
  const eclipseInclinationInput = requireElement<HTMLInputElement>('eclipse-inclination');
  const eclipseInclinationValue = requireElement<HTMLOutputElement>('eclipse-inclination-value');
  const eclipseResult = requireElement<HTMLElement>('eclipse-result');
  const eclipseCoverage = requireElement<HTMLElement>('eclipse-coverage');
  const eclipseSeason = requireElement<HTMLElement>('eclipse-season');
  const eclipseDescription = requireElement<HTMLElement>('eclipse-description');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lessonSpace = new LessonSpace(lessonSpaceRoot, prefersReducedMotion);
  const mobileQuery = window.matchMedia('(max-width: 1080px)');
  const initialPreset = getOrbitPreset(DEFAULT_ORBIT_PRESET_ID);

  const state: AppState = {
    mode: 'planetarium',
    selected: 'overview',
    infoExpanded: !mobileQuery.matches,
    motionOn: !prefersReducedMotion,
    musicOn: false,
    sceneReady: false,
    orbitReady: false,
    moonReady: false,
    eclipseReady: false,
    loadingDone: false,
    orbitPresetId: DEFAULT_ORBIT_PRESET_ID,
    orbitA: initialPreset.aAu,
    orbitE: initialPreset.eccentricity,
    orbitShowSectors: false,
    orbitExpanded: true,
    moonDay: 0,
    moonExpanded: true,
    eclipseKind: 'solar',
    eclipseNodeDeg: 0,
    eclipseInclinationDeg: MOON_ORBIT_INCLINATION_DEG,
    eclipseExpanded: true,
    timeMode: 'simulation',
    constellationId: null,
    deepSkyId: null,
    compendiumId: 'sun',
  };

  // Keep the leave duration aligned with the lesson-frame-leave keyframes in
  // styles.css. The phase prevents a delayed hide from closing a frame that
  // was reopened during its exit transition.
  const LESSON_FRAME_LEAVE_MS = 400;
  let lessonFramePhase: 'hidden' | 'entering' | 'shown' | 'leaving' = 'hidden';
  let lessonFrameHideTimer: number | null = null;
  const PHOTO_UI_VISIBLE_MS = 2200;
  let photoMode = false;
  let photoUiTimer: number | null = null;
  let lastPhotoUiReveal = 0;

  const initialHash = window.location.hash.replace(/^#/, '');
  const initialLessonId = initialHash.startsWith('lesson-')
    ? initialHash.slice('lesson-'.length)
    : null;
  const initialQuizId = initialHash.startsWith('quiz-')
    ? initialHash.slice('quiz-'.length)
    : null;
  const initialCompendiumId = initialHash.startsWith('compendium-')
    ? initialHash.slice('compendium-'.length)
    : null;
  if (
    initialHash === 'orbit-lab' ||
    initialHash === 'moon-phases' ||
    initialHash === 'eclipses'
  ) {
    state.mode = initialHash;
  } else if (initialHash === 'lessons') {
    state.mode = 'lessons';
  } else if (initialLessonId && findMiniLesson(initialLessonId)) {
    state.mode = 'lessons';
  } else if (initialQuizId && findMiniQuiz(initialQuizId)) {
    state.mode = 'lessons';
  } else if (initialHash === 'compendium') {
    state.mode = 'compendium';
  } else if (initialHash === 'starship') {
    state.mode = 'starship';
  } else if (initialCompendiumId && isCatalogObjectId(initialCompendiumId)) {
    state.mode = 'compendium';
    state.compendiumId = initialCompendiumId;
  } else if (
    initialHash === 'planetarium' ||
    initialHash === 'overview' ||
    isBodyId(initialHash)
  ) {
    state.mode = 'planetarium';
    if (initialHash !== 'planetarium' && initialHash !== 'overview') {
      state.selected = initialHash;
    }
  }

  let planetarium: Planetarium | null = null;
  let orbitLab: OrbitLab | null = null;
  let moonLab: MoonPhases | null = null;
  let eclipseLab: EclipseLab | null = null;
  // Created on demand for the tabs after the Planetarium, so the main screen
  // never pays for a second WebGL context during first load.
  let deepSky: DeepSkyBackground | null | undefined;

  function ensureDeepSky(): void {
    if (deepSky !== undefined) return;
    deepSky = createDeepSkyBackground(viewport, {
      reducedMotion: prefersReducedMotion,
    });
    if (!deepSky) {
      // No WebGL: the Canvas 2D labs keep their own painted star backdrop.
      orbitLab?.setFallbackBackdrop(true);
      moonLab?.setFallbackBackdrop(true);
      eclipseLab?.setFallbackBackdrop(true);
    }
  }
  const initializingLabs = new Set<ModeId>();
  const ambientMusic = new AmbientMusic();
  const lessonsView = new LessonsView(
    lessonPanel,
    getLocalizedLessons(),
    getLocalizedQuizzes(),
    {
    onOpenLab: (lesson) => openLessonLab(lesson),
    onStateChange: () => updateLocation(),
    onAnnounce: (message) => {
      sceneStatus.textContent = message;
    },
    },
  );
  if (state.mode === 'lessons') {
    if (initialLessonId && findMiniLesson(initialLessonId)) {
      lessonsView.openLesson(initialLessonId, 'goal', { silent: true });
    } else if (initialQuizId && findMiniQuiz(initialQuizId)) {
      lessonsView.openQuiz(initialQuizId, { silent: true });
    } else {
      lessonsView.openHub({ silent: true });
    }
  }
  const compendiumView = new CompendiumView(compendiumViewRoot, {
    onSelect: (id) => openCompendium(id),
    onAnnounce: (message) => {
      sceneStatus.textContent = message;
    },
  });
  compendiumView.select(state.compendiumId);
  void loadObjectManifest().then((manifest) => compendiumView.setManifest(manifest));
  const starshipView = new StarshipView(starshipFrame, {
    reducedMotion: prefersReducedMotion,
    onOpenCompendium: (id) => openCompendium(id),
    onAnnounce: (message) => {
      sceneStatus.textContent = message;
    },
  });
  const modeButtons = Array.from(
    modeNav.querySelectorAll<HTMLButtonElement>('.mode-button'),
  );
  const timeButtons = Array.from(
    timeNav.querySelectorAll<HTMLButtonElement>('.time-button'),
  );

  /* -------------------------------------------------------------- navigation */

  function createNavButton(
    viewId: ViewId,
    label: string,
    accent?: string,
    specialClass?: string,
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'world-button';
    if (specialClass) button.classList.add(specialClass);
    button.dataset.view = viewId;

    const dot = document.createElement('span');
    dot.className = 'world-dot';
    dot.setAttribute('aria-hidden', 'true');
    if (accent) dot.style.setProperty('--dot', accent);
    if (viewId === 'overview') dot.classList.add('world-dot--overview');

    const name = document.createElement('span');
    name.textContent = label;
    button.append(dot, name);
    button.addEventListener('click', () => selectView(viewId));
    return button;
  }

  function addGroupLabel(label: string): void {
    const groupLabel = document.createElement('div');
    groupLabel.className = 'world-group-label';
    groupLabel.setAttribute('aria-hidden', 'true');
    groupLabel.textContent = label;
    worldNav.append(groupLabel);
  }

  function buildNavigation(): void {
    worldNav.replaceChildren();
    worldNav.append(
      createNavButton('overview', t('world.overview'), undefined, 'world-button--overview'),
    );
    const localizedBodies = getLocalizedBodies();
    addGroupLabel(t('world.group.star'));
    for (const body of localizedBodies.filter((item) => item.kind === 'star')) {
      worldNav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel(t('world.group.planets'));
    for (const body of localizedBodies.filter((item) => item.kind === 'planet')) {
      worldNav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel(t('world.group.moon'));
    for (const body of localizedBodies.filter((item) => item.kind === 'moon')) {
      worldNav.append(createNavButton(body.id, body.name, body.accent));
    }
  }

  function updateNavSelection(): void {
    for (const button of worldNav.querySelectorAll<HTMLButtonElement>('.world-button')) {
      if (button.dataset.view === state.selected) {
        button.setAttribute('aria-current', 'true');
        if (mobileQuery.matches && state.sceneReady) {
          button.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'nearest',
            inline: 'center',
          });
        }
      } else {
        button.removeAttribute('aria-current');
      }
    }
  }

  function renderFacts(target: HTMLDListElement, facts: readonly Fact[]): void {
    target.replaceChildren();
    for (const fact of facts) {
      const wrapper = document.createElement('div');
      wrapper.className = 'fact';
      const term = document.createElement('dt');
      term.textContent = fact.label;
      const detail = document.createElement('dd');
      detail.textContent = fact.value;
      wrapper.append(term, detail);
      target.append(wrapper);
    }
  }

  function renderInfo(): void {
    let kicker: string;
    let title: string;
    let tagline: string;
    let description: string;
    let highlightLabel: string;
    let highlight: string;
    let facts: readonly Fact[];
    let accent = '#ffb24a';

    if (state.selected === 'overview') {
      kicker = t('overview.kicker');
      title = t('overview.title');
      tagline = t('overview.tagline');
      description = t('overview.description');
      facts = [
        { label: t('overview.fact.star'), value: t('overview.fact.starValue') },
        { label: t('overview.fact.planets'), value: t('overview.fact.planetsValue') },
        { label: t('overview.fact.moon'), value: t('overview.fact.moonValue') },
        { label: t('overview.fact.scale'), value: t('overview.fact.scaleValue') },
      ];
      highlightLabel = t('common.tryThis');
      highlight = t('overview.highlight');
    } else {
      const body = getLocalizedBody(state.selected);
      accent = body.accent;
      kicker = body.eyebrow;
      title = body.name;
      tagline = body.tagline;
      description = body.description;
      facts = getFacts(body);
      highlightLabel = t('info.highlight');
      highlight = body.highlight;
    }

    infoKicker.textContent = kicker;
    infoTitle.textContent = title;
    infoTagline.textContent = tagline;
    infoDescription.textContent = description;
    infoHighlightLabel.textContent = highlightLabel;
    infoHighlight.textContent = highlight;
    infoPanel.style.setProperty('--body-accent', accent);
    renderFacts(infoFacts, facts);
  }

  function formatDistanceLy(value: number): string {
    return formatFixed(value, value < 10 ? 1 : 0);
  }

  function renderConstellationInfo(id: string): void {
    const summary = getConstellationSummary(id);
    constellationKicker.textContent = t('constellation.kicker');
    constellationTitle.textContent = t(`constellation.${id}`);
    constellationTagline.textContent = t(`constellation.${id}.tagline`);
    constellationDescription.textContent = t(`constellation.${id}.description`);
    constellationHighlightLabel.textContent = t('info.highlight');
    constellationHighlight.textContent = t(`constellation.${id}.highlight`);
    constellationPanel.setAttribute('aria-label', t('constellation.aria'));
    constellationClose.setAttribute('aria-label', t('constellation.close'));
    constellationClose.title = t('constellation.close');
    const facts: Fact[] = [];
    if (summary) {
      facts.push(
        {
          label: t('constellation.fact.stars'),
          value: formatFixed(summary.starCount, 0),
        },
        {
          label: t('constellation.fact.brightest'),
          value: summary.brightest?.proper ?? '—',
        },
        {
          label: t('constellation.fact.distance'),
          value: `${formatDistanceLy(summary.distanceMinLy)}–${formatDistanceLy(
            summary.distanceMaxLy,
          )} ${t('constellation.lightYears')}`,
        },
        {
          label: t('constellation.fact.viewing'),
          value: t(`constellation.${id}.viewing`),
        },
      );
    }
    renderFacts(constellationFacts, facts);
    constellationPanel.scrollTop = 0;
  }

  function renderDeepSkyInfo(id: string): void {
    const object = getDeepSkyObject(id);
    if (!object) return;
    deepSkyKicker.textContent = t('deepSky.kicker');
    deepSkyTitle.textContent = t(`deepSky.${id}`);
    deepSkyTagline.textContent = `${object.catalog} · ${t(
      `deepSky.kind.${object.kind}`,
    )}`;
    deepSkyDescription.textContent = t(`deepSky.${id}.description`);
    deepSkyHighlightLabel.textContent = t('info.highlight');
    deepSkyHighlight.textContent = t(`deepSky.${id}.highlight`);
    deepSkyPanel.setAttribute('aria-label', t('deepSky.aria'));
    deepSkyClose.setAttribute('aria-label', t('deepSky.close'));
    deepSkyClose.title = t('deepSky.close');
    renderFacts(deepSkyFacts, [
      {
        label: t('deepSky.fact.type'),
        value: t(`deepSky.kind.${object.kind}`),
      },
      {
        label: t('deepSky.fact.catalog'),
        value: object.catalog,
      },
      {
        label: t('deepSky.fact.distance'),
        value: `${formatFixed(object.distanceLy, 0)} ${t('deepSky.lightYears')}`,
      },
      {
        label: t('deepSky.fact.size'),
        value: `${formatFixed(object.angularSizeArcMin, 1)} ${t(
          'deepSky.arcMinutes',
        )}`,
      },
    ]);
    deepSkyPanel.scrollTop = 0;
  }

  function updateSkyPanels(): void {
    const inPlanetarium = state.mode === 'planetarium';
    const panelOpen =
      state.constellationId !== null || state.deepSkyId !== null;
    infoPanel.hidden = !inPlanetarium || panelOpen;
    constellationPanel.hidden = !inPlanetarium || state.constellationId === null;
    deepSkyPanel.hidden = !inPlanetarium || state.deepSkyId === null;
  }

  function closeConstellation(announce = false): void {
    if (state.constellationId === null) {
      updateSkyPanels();
      return;
    }
    state.constellationId = null;
    planetarium?.setPinnedConstellation(null);
    updateSkyPanels();
    if (announce) sceneStatus.textContent = t('constellation.closed');
  }

  function openConstellation(id: string): void {
    if (state.mode !== 'planetarium') return;
    closeDeepSky();
    state.constellationId = id;
    renderConstellationInfo(id);
    planetarium?.setPinnedConstellation(id);
    updateSkyPanels();
    sceneStatus.textContent = t('constellation.opened', {
      name: t(`constellation.${id}`),
    });
  }

  function closeDeepSky(announce = false): void {
    if (state.deepSkyId === null) {
      updateSkyPanels();
      return;
    }
    state.deepSkyId = null;
    planetarium?.setPinnedDeepSky(null);
    updateSkyPanels();
    if (announce) sceneStatus.textContent = t('deepSky.closed');
  }

  function openDeepSky(id: string): void {
    if (state.mode !== 'planetarium') return;
    closeConstellation();
    state.deepSkyId = id;
    renderDeepSkyInfo(id);
    planetarium?.setPinnedDeepSky(id);
    updateSkyPanels();
    sceneStatus.textContent = t('deepSky.opened', {
      name: t(`deepSky.${id}`),
    });
  }

  function closeSkyPanels(): void {
    if (state.deepSkyId !== null) {
      state.deepSkyId = null;
      planetarium?.setPinnedDeepSky(null);
    }
    if (state.constellationId !== null) {
      state.constellationId = null;
      planetarium?.setPinnedConstellation(null);
    }
    updateSkyPanels();
  }

  function updateInfoExpanded(): void {
    infoPanel.classList.toggle('is-collapsed', !state.infoExpanded);
    infoToggle.setAttribute('aria-expanded', String(state.infoExpanded));
    infoToggleLabel.textContent = t(state.infoExpanded ? 'info.hide' : 'info.show');
    infoToggle.classList.toggle('is-collapsed', !state.infoExpanded);
  }

  function updateOrbitExpanded(): void {
    orbitPanel.classList.toggle('is-collapsed', !state.orbitExpanded);
    orbitToggle.setAttribute('aria-expanded', String(state.orbitExpanded));
    orbitToggleLabel.textContent = t(
      state.orbitExpanded ? 'panel.hideControls' : 'panel.showControls',
    );
    orbitToggle.classList.toggle('is-collapsed', !state.orbitExpanded);
    orbitLab?.refreshLayout();
  }

  function updateMoonExpanded(): void {
    moonPanel.classList.toggle('is-collapsed', !state.moonExpanded);
    moonToggle.setAttribute('aria-expanded', String(state.moonExpanded));
    moonToggleLabel.textContent = t(
      state.moonExpanded ? 'panel.hideControls' : 'panel.showControls',
    );
    moonToggle.classList.toggle('is-collapsed', !state.moonExpanded);
    moonLab?.refreshLayout();
  }

  function updateEclipseExpanded(): void {
    eclipsePanel.classList.toggle('is-collapsed', !state.eclipseExpanded);
    eclipseToggle.setAttribute('aria-expanded', String(state.eclipseExpanded));
    eclipseToggleLabel.textContent = t(
      state.eclipseExpanded ? 'panel.hideControls' : 'panel.showControls',
    );
    eclipseToggle.classList.toggle('is-collapsed', !state.eclipseExpanded);
    eclipseLab?.refreshLayout();
  }

  /* ----------------------------------------------------------------- orbits */

  function findMatchingOrbitPreset(
    aAu: number,
    eccentricity: number,
  ): (typeof ORBIT_PRESETS)[number] | undefined {
    return ORBIT_PRESETS.find(
      (preset) =>
        Math.abs(preset.aAu - aAu) < 0.0006 &&
        Math.abs(preset.eccentricity - eccentricity) < 0.0006,
    );
  }

  function updateOrbitUI(): void {
    orbitAInput.value = state.orbitA.toFixed(3);
    orbitEInput.value = state.orbitE.toFixed(3);
    orbitAValue.textContent = `${formatFixed(state.orbitA, 3)} ${t('unit.au')}`;
    orbitEValue.textContent = formatFixed(state.orbitE, 3);
    const period = orbitPeriodYears(state.orbitA);
    orbitPeriod.textContent = t('orbit.periodValue', {
      value: formatFixed(period, 2),
    });
    orbitPerihelion.textContent = `${formatFixed(state.orbitA * (1 - state.orbitE), 3)} ${t('unit.au')}`;
    orbitAphelion.textContent = `${formatFixed(state.orbitA * (1 + state.orbitE), 3)} ${t('unit.au')}`;
    orbitKepler.textContent = `${formatFixed(period * period, 3)} = ${formatFixed(state.orbitA ** 3, 3)}`;
    const activeId = findMatchingOrbitPreset(state.orbitA, state.orbitE)?.id;
    for (const button of orbitPresets.querySelectorAll<HTMLButtonElement>('.preset-button')) {
      button.setAttribute('aria-pressed', String(button.dataset.preset === activeId));
    }
    const preset = getOrbitPreset(state.orbitPresetId);
    const localizedPreset = getLocalizedOrbitPreset(state.orbitPresetId);
    orbitReset.textContent = t('orbit.resetTo', { name: localizedPreset.name });
    orbitPanel.style.setProperty('--lab-accent', preset.accent);
    orbitPanel.style.setProperty('--body-accent', preset.accent);
  }

  function setOrbitElements(aAu: number, eccentricity: number): void {
    if (!Number.isFinite(aAu) || !Number.isFinite(eccentricity)) return;
    state.orbitA = clamp(
      Math.round(aAu * 1000) / 1000,
      MIN_SEMI_MAJOR_AU,
      MAX_SEMI_MAJOR_AU,
    );
    state.orbitE = clamp(
      Math.round(eccentricity * 1000) / 1000,
      MIN_ECCENTRICITY,
      MAX_ECCENTRICITY,
    );
    const matched = findMatchingOrbitPreset(state.orbitA, state.orbitE);
    if (matched) state.orbitPresetId = matched.id;
    updateOrbitUI();
    const preset = getOrbitPreset(state.orbitPresetId);
    orbitLab?.setElements(state.orbitA, state.orbitE, {
      accent: preset.accent,
      texture: preset.texture,
    });
  }

  function applyOrbitPreset(id: OrbitPresetId): void {
    const preset = getOrbitPreset(id);
    state.orbitPresetId = id;
    setOrbitElements(preset.aAu, preset.eccentricity);
    if (state.loadingDone && state.orbitReady) {
      sceneStatus.textContent = t('orbit.loaded', {
        name: getLocalizedOrbitPreset(id).name,
      });
    }
  }

  function handleOrbitReadout(readout: OrbitReadout): void {
    orbitLiveDistance.textContent = `${formatFixed(readout.distanceAu, 3)} ${t('unit.au')}`;
    orbitLiveSpeed.textContent = `${formatFixed(readout.speedKmS, 1)} ${t('unit.kmS')}`;
  }

  function buildOrbitPresets(): void {
    orbitPresets.replaceChildren();
    for (const preset of getLocalizedOrbitPresets()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset-button';
      button.dataset.preset = preset.id;
      button.textContent = preset.name;
      button.title = preset.example
        ? t('orbit.cometTitle')
        : t('orbit.presetTitle', { name: preset.name });
      button.addEventListener('click', () => applyOrbitPreset(preset.id));
      orbitPresets.append(button);
    }
  }

  /* -------------------------------------------------------------- Moon data */

  function updateMoonUI(day: number): void {
    const normalized = normalizeMoonDay(day);
    state.moonDay = normalized;
    const phase = moonPhaseForDay(normalized, getLocale());
    moonDayInput.value = normalized.toFixed(2);
    moonDayValue.textContent = t('moon.dayValue', {
      value: formatFixed(normalized, 2),
    });
    moonPhaseName.textContent = phase.phaseName;
    moonIllumination.textContent = t('moon.illuminated', {
      value: phase.illuminationPercent,
    });
    moonDayReadout.textContent = t('moon.dayReadout', {
      day: formatFixed(normalized, 2),
      month: formatFixed(SYNODIC_MONTH_DAYS, 2),
    });
    const nearest = nearestMoonPhaseMilestone(normalized);
    const direct = Math.abs(normalized - nearest.day);
    const wrappedDistance = Math.min(direct, SYNODIC_MONTH_DAYS - direct);
    for (const button of moonMilestones.querySelectorAll<HTMLButtonElement>('.preset-button')) {
      button.setAttribute(
        'aria-pressed',
        String(wrappedDistance < 0.12 && button.dataset.phase === nearest.id),
      );
    }
  }

  function commitMoonDay(day: number): void {
    const normalized = normalizeMoonDay(day);
    moonLab?.setDay(normalized);
    updateMoonUI(normalized);
  }

  function handleMoonDayChange(day: number): void {
    updateMoonUI(day);
  }

  function selectMoonMilestone(milestone: MoonPhaseMilestone): void {
    if (state.motionOn) applyMotion(false, false);
    commitMoonDay(milestone.day);
    const phase = moonPhaseForDay(milestone.day, getLocale());
    sceneStatus.textContent = t('moon.status', {
      phase: phase.phaseName,
      value: phase.illuminationPercent,
    });
  }

  function moonMilestoneLabel(id: MoonPhaseMilestone['id']): string {
    if (id === 'new') return t('moon.newLabel');
    if (id === 'first-quarter') return t('moon.firstQuarterLabel');
    if (id === 'full') return t('moon.fullLabel');
    return t('moon.lastQuarterLabel');
  }

  function buildMoonMilestones(): void {
    moonMilestones.replaceChildren();
    for (const milestone of MOON_PHASE_MILESTONES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset-button';
      button.dataset.phase = milestone.id;
      const label = moonMilestoneLabel(milestone.id);
      button.textContent = label;
      button.title = t('moon.jumpTo', { name: label.toLocaleLowerCase(getLocale()) });
      button.addEventListener('click', () => selectMoonMilestone(milestone));
      moonMilestones.append(button);
    }
  }

  /* -------------------------------------------------------------- Eclipses */

  function eclipseResultLabel(kind: EclipsesKind, eventKind: string): string {
    if (eventKind === 'none') return t('eclipse.result.none');
    return t(`eclipse.result.${eventKind}.${kind}`);
  }

  function updateEclipseUI(): void {
    eclipseNodeInput.value = state.eclipseNodeDeg.toFixed(0);
    eclipseNodeValue.textContent = `${state.eclipseNodeDeg.toFixed(0)}°`;
    eclipseInclinationInput.value = state.eclipseInclinationDeg.toFixed(1);
    eclipseInclinationValue.textContent = `${state.eclipseInclinationDeg.toFixed(1)}°`;
    for (const button of eclipseKindGroup.querySelectorAll<HTMLButtonElement>('.preset-button')) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.eclipseKind === state.eclipseKind),
      );
    }
    eclipsePanel.style.setProperty(
      '--body-accent',
      state.eclipseKind === 'solar' ? '#ffb24a' : '#9fb7ff',
    );
    const nodePhaseRad = (state.eclipseNodeDeg * Math.PI) / 180;
    const aligned = nodePhaseRad <= (10 * Math.PI) / 180;
    eclipseSeason.textContent = aligned
      ? t('eclipse.seasonAligned')
      : t('eclipse.seasonOutside');
  }

  function handleEclipseReadout(readout: EclipseReadout): void {
    eclipseResult.textContent = eclipseResultLabel(readout.kind, readout.eventKind);
    eclipseCoverage.textContent =
      readout.eventKind === 'none'
        ? t('eclipse.coverageNone')
        : t('eclipse.coverage', { value: readout.coveragePercent });
    eclipseDescription.textContent = readout.description;
  }

  function setEclipseKind(kind: EclipsesKind, announce = true): void {
    state.eclipseKind = kind;
    eclipseLab?.setKind(kind);
    updateEclipseUI();
    if (announce && state.eclipseReady) {
      sceneStatus.textContent =
        t(kind === 'solar' ? 'eclipse.selectedSolar' : 'eclipse.selectedLunar');
    }
  }

  function setEclipseNodeDeg(degrees: number): void {
    if (!Number.isFinite(degrees)) return;
    state.eclipseNodeDeg = clamp(Math.round(degrees), 0, 60);
    eclipseLab?.setNodePhaseDegrees(state.eclipseNodeDeg);
    updateEclipseUI();
  }

  function setEclipseInclinationDeg(degrees: number): void {
    if (!Number.isFinite(degrees)) return;
    state.eclipseInclinationDeg = clamp(Math.round(degrees * 10) / 10, 0, 10);
    eclipseLab?.setInclinationDegrees(state.eclipseInclinationDeg);
    updateEclipseUI();
  }

  /* ------------------------------------------------------------ motion/music */

  function isModeReady(mode: ModeId): boolean {
    if (mode === 'lessons') return true;
    if (mode === 'compendium') return true;
    if (mode === 'starship') return true;
    if (mode === 'planetarium') return state.sceneReady;
    if (mode === 'orbit-lab') return state.orbitReady;
    if (mode === 'eclipses') return state.eclipseReady;
    return state.moonReady;
  }

  function modeMotionLabel(mode: ModeId, running: boolean): string {
    if (mode === 'planetarium') {
      return t(running ? 'motion.pauseOrbital' : 'motion.resumeOrbital');
    }
    if (mode === 'orbit-lab') {
      return t(running ? 'motion.pauseOrbit' : 'motion.resumeOrbit');
    }
    if (mode === 'moon-phases') {
      return t(running ? 'motion.pauseLunar' : 'motion.resumeLunar');
    }
    if (mode === 'starship') {
      return t(running ? 'motion.pauseFlight' : 'motion.resumeFlight');
    }
    return t(running ? 'motion.pauseAnimation' : 'motion.resumeAnimation');
  }

  function motionStatusMessage(): string {
    if (state.mode === 'planetarium') {
      return t(state.motionOn ? 'motion.orbitalResumed' : 'motion.orbitalPaused');
    }
    if (state.mode === 'orbit-lab') {
      return t(state.motionOn ? 'motion.orbitResumed' : 'motion.orbitPaused');
    }
    if (state.mode === 'moon-phases') {
      return t(state.motionOn ? 'motion.lunarResumed' : 'motion.lunarPaused');
    }
    if (state.mode === 'starship') {
      return t(state.motionOn ? 'motion.flightResumed' : 'motion.flightPaused');
    }
    return t(state.motionOn ? 'motion.animationResumed' : 'motion.animationPaused');
  }

  function updateMotionButton(): void {
    if (state.mode === 'lessons' || state.mode === 'compendium') {
      motionButton.hidden = true;
      motionButton.disabled = false;
      return;
    }
    motionButton.hidden = false;
    if (!isModeReady(state.mode)) {
      const initializing = initializingLabs.has(state.mode);
      motionButton.disabled = true;
      motionExtra.hidden = true;
      motionIcon.textContent = initializing ? '◌' : '×';
      motionLabel.textContent = t(
        initializing ? 'motion.loading' : 'motion.unavailable',
      );
      const label = t(
        initializing ? 'motion.loadingLabel' : 'motion.unavailableLabel',
      );
      motionButton.title = label;
      motionButton.setAttribute('aria-label', label);
      return;
    }
    motionButton.disabled = false;
    motionLabel.textContent = t(state.motionOn ? 'motion.pause' : 'motion.resume');
    motionExtra.hidden = true;
    motionIcon.textContent = state.motionOn ? 'Ⅱ' : '▶';
    const label = modeMotionLabel(state.mode, state.motionOn);
    motionButton.title = label;
    motionButton.setAttribute('aria-label', label);
  }

  function applyMotion(running: boolean, announce = true): void {
    state.motionOn = running;
    planetarium?.setRunning(running);
    deepSky?.setRunning(running);
    orbitLab?.setRunning(running);
    moonLab?.setRunning(running);
    eclipseLab?.setRunning(running);
    starshipView.setRunning(running);
    updateMotionButton();
    if (announce) sceneStatus.textContent = motionStatusMessage();
  }

  function setTimeMode(mode: TimeMode, announce = true): void {
    state.timeMode = mode;
    for (const button of timeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.timeMode === mode));
    }
    planetarium?.setTimeMode(mode);
    orbitLab?.setTimeMode(mode);
    moonLab?.setTimeMode(mode);
    eclipseLab?.setTimeMode(mode);
    if (announce) {
      sceneStatus.textContent =
        mode === 'real'
          ? t('time.realSelected')
          : t('time.simulationSelected');
    }
  }

  function updateMusicButton(): void {
    const label = t(state.musicOn ? 'music.pause' : 'music.play');
    musicButton.disabled = false;
    musicButton.setAttribute('aria-pressed', String(state.musicOn));
    musicButton.setAttribute('aria-label', label);
    musicButton.title = label;
    musicIcon.textContent = state.musicOn ? '♫' : '♪';
  }

  async function toggleMusic(): Promise<void> {
    if (state.musicOn) {
      ambientMusic.stop();
      state.musicOn = false;
      updateMusicButton();
      sceneStatus.textContent = t('music.paused');
      return;
    }
    musicButton.disabled = true;
    try {
      await ambientMusic.start();
      state.musicOn = true;
      sceneStatus.textContent = t('music.playing');
    } catch (error) {
      console.warn('AstroLab could not start ambient music:', error);
      ambientMusic.stop();
      state.musicOn = false;
      sceneStatus.textContent = t('music.unavailable');
    } finally {
      musicButton.disabled = false;
      updateMusicButton();
    }
  }

  /* --------------------------------------------------------------- modes/URL */

  function updateLocation(): void {
    const url = new URL(window.location.href);
    if (state.mode === 'lessons') {
      const quizId = lessonsView.currentQuizId;
      const lessonId = lessonsView.currentLessonId;
      url.hash = quizId
        ? `quiz-${quizId}`
        : lessonId
          ? `lesson-${lessonId}`
          : 'lessons';
    } else if (state.mode === 'compendium') {
      url.hash = `compendium-${state.compendiumId}`;
    } else if (state.mode !== 'planetarium') {
      url.hash = state.mode;
    } else {
      url.hash = state.selected === 'overview' ? '' : state.selected;
    }
    window.history.replaceState(null, '', url);
  }

  function updateFallback(): void {
    const showFallback =
      state.loadingDone && state.mode === 'planetarium' && !state.sceneReady;
    fallback.hidden = !showFallback;
    viewport.classList.toggle('has-fallback', showFallback);
  }

  function finishLessonFrameHide(): void {
    if (lessonFramePhase !== 'leaving') return;
    if (lessonFrameHideTimer !== null) {
      window.clearTimeout(lessonFrameHideTimer);
      lessonFrameHideTimer = null;
    }
    lessonFrame.classList.remove('is-leaving');
    lessonFrame.hidden = true;
    lessonPanel.hidden = true;
    lessonFrame.removeAttribute('inert');
    lessonFramePhase = 'hidden';
  }

  function showLessonFrame(): void {
    if (lessonFrameHideTimer !== null) {
      window.clearTimeout(lessonFrameHideTimer);
      lessonFrameHideTimer = null;
    }
    if (lessonFramePhase === 'entering' || lessonFramePhase === 'shown') {
      lessonFrame.hidden = false;
      lessonPanel.hidden = false;
      return;
    }
    lessonFrame.hidden = false;
    lessonPanel.hidden = false;
    lessonFrame.classList.remove('is-leaving');
    lessonFrame.removeAttribute('inert');
    if (state.loadingDone && !prefersReducedMotion) {
      lessonFrame.classList.remove('is-entering');
      // Restart the keyframes even when re-entering during an exit.
      void lessonFrame.offsetWidth;
      lessonFrame.classList.add('is-entering');
      lessonFramePhase = 'entering';
    } else {
      lessonFrame.classList.remove('is-entering');
      lessonFramePhase = 'shown';
    }
  }

  function hideLessonFrame(): void {
    if (lessonFramePhase === 'hidden' || lessonFramePhase === 'leaving') return;
    if (!state.loadingDone || prefersReducedMotion) {
      if (lessonFrameHideTimer !== null) {
        window.clearTimeout(lessonFrameHideTimer);
        lessonFrameHideTimer = null;
      }
      lessonFrame.classList.remove('is-entering', 'is-leaving');
      lessonFrame.hidden = true;
      lessonPanel.hidden = true;
      lessonFrame.removeAttribute('inert');
      lessonFramePhase = 'hidden';
      return;
    }
    lessonFrame.classList.remove('is-entering');
    lessonFrame.setAttribute('inert', '');
    lessonFrame.classList.remove('is-leaving');
    void lessonFrame.offsetWidth;
    lessonFrame.classList.add('is-leaving');
    lessonFramePhase = 'leaving';
    if (lessonFrameHideTimer !== null) window.clearTimeout(lessonFrameHideTimer);
    lessonFrameHideTimer = window.setTimeout(finishLessonFrameHide, LESSON_FRAME_LEAVE_MS + 80);
  }

  function photoModeAvailable(): boolean {
    return state.mode === 'planetarium' && state.sceneReady && state.loadingDone;
  }

  function updatePhotoModeButton(): void {
    sceneControls.hidden = !photoModeAvailable();
    photoToggle.setAttribute('aria-checked', String(photoMode));
    const label = t('photo.label');
    photoToggle.setAttribute('aria-label', label);
    photoToggle.title = photoMode ? `${label} (Esc)` : label;
    photoToggleLabel.textContent = label;
  }

  function revealPhotoModeUi(force = false): void {
    if (!photoMode) return;
    const now = performance.now();
    if (!force && now - lastPhotoUiReveal < 450) return;
    lastPhotoUiReveal = now;
    app.classList.add('is-photo-ui-visible');
    if (photoUiTimer !== null) window.clearTimeout(photoUiTimer);
    photoUiTimer = window.setTimeout(() => {
      app.classList.remove('is-photo-ui-visible');
      photoUiTimer = null;
    }, PHOTO_UI_VISIBLE_MS);
  }

  function setPhotoMode(active: boolean, announce = true): void {
    if (photoMode === active) return;
    if (active && !photoModeAvailable()) return;
    const currentFocus = document.activeElement;
    const focusWasInHiddenUi =
      currentFocus instanceof HTMLElement &&
      photoHiddenElements.some(
        (element) => element === currentFocus || element.contains(currentFocus),
      );
    photoMode = active;
    app.dataset.photo = active ? 'true' : 'false';
    planetarium?.setPhotoMode(active);
    if (active) {
      closeSkyPanels();
      for (const element of photoHiddenElements) element.setAttribute('inert', '');
      if (focusWasInHiddenUi) photoToggle.focus({ preventScroll: true });
      revealPhotoModeUi(true);
    } else {
      if (photoUiTimer !== null) {
        window.clearTimeout(photoUiTimer);
        photoUiTimer = null;
      }
      lastPhotoUiReveal = 0;
      app.classList.remove('is-photo-ui-visible');
      for (const element of photoHiddenElements) element.removeAttribute('inert');
    }
    updatePhotoModeButton();
    if (announce) {
      sceneStatus.textContent = t(active ? 'photo.entered' : 'photo.exited');
    }
  }

  function applyMode(): void {
    app.dataset.mode = state.mode;
    worldNav.hidden = state.mode !== 'planetarium';
    if (state.mode !== 'planetarium') {
      if (state.constellationId !== null || state.deepSkyId !== null) {
        state.constellationId = null;
        state.deepSkyId = null;
        planetarium?.setPinnedConstellation(null);
        planetarium?.setPinnedDeepSky(null);
      }
    }
    updateSkyPanels();
    interactionHint.hidden = state.mode !== 'planetarium';
    orbitPanel.hidden = state.mode !== 'orbit-lab';
    moonPanel.hidden = state.mode !== 'moon-phases';
    eclipsePanel.hidden = state.mode !== 'eclipses';
    compendiumFrame.hidden = state.mode !== 'compendium';
    starshipFrame.hidden = state.mode !== 'starship';
    if (state.mode === 'lessons') showLessonFrame();
    else hideLessonFrame();
    if (state.mode !== 'planetarium' && photoMode) setPhotoMode(false, false);
    updatePhotoModeButton();
    lessonSpace.setActive(
      state.mode === 'lessons' && state.loadingDone && !loadingScreen.isConnected,
    );
    timeNav.hidden =
      state.mode === 'lessons' ||
      state.mode === 'compendium' ||
      state.mode === 'starship';
    for (const button of modeButtons) {
      if (button.dataset.mode === state.mode) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    }
    planetarium?.setActive(state.mode === 'planetarium');
    if (
      state.mode !== 'planetarium' &&
      state.mode !== 'starship' &&
      state.loadingDone
    ) {
      ensureDeepSky();
    }
    deepSky?.setActive(
      state.mode !== 'planetarium' &&
        state.mode !== 'starship' &&
        state.loadingDone,
    );
    orbitLab?.setActive(state.mode === 'orbit-lab');
    moonLab?.setActive(state.mode === 'moon-phases');
    eclipseLab?.setActive(state.mode === 'eclipses');
    starshipView.setActive(
      state.mode === 'starship' && state.loadingDone && !document.hidden,
    );
    // Keep every lab's clock state in sync with the active mode.
    planetarium?.setRunning(state.motionOn);
    deepSky?.setRunning(state.motionOn);
    orbitLab?.setRunning(state.motionOn);
    moonLab?.setRunning(state.motionOn);
    eclipseLab?.setRunning(state.motionOn);
    starshipView.setRunning(state.motionOn);
    updateFallback();
    updateMotionButton();
  }

  function modeStatusMessage(): string {
    if (state.mode === 'lessons') {
      const quizId = lessonsView.currentQuizId;
      if (quizId) {
        const quiz = getLocalizedQuiz(quizId);
        return quiz
          ? t('status.quiz', { title: quiz.title })
          : t('status.lessonsReady');
      }
      const lessonId = lessonsView.currentLessonId;
      const lesson = lessonId ? getLocalizedLesson(lessonId) : undefined;
      return lesson
        ? t('status.lesson', { title: lesson.title })
        : t('status.lessonsReady');
    }
    if (state.mode === 'planetarium') {
      return state.selected === 'overview'
        ? t('status.overview')
        : t('status.focused', { name: getLocalizedBodyName(state.selected) });
    }
    if (state.mode === 'compendium') {
      return t('status.compendium', {
        name: compendiumObjectName(state.compendiumId),
      });
    }
    if (state.mode === 'starship') return starshipView.statusMessage();
    if (state.mode === 'orbit-lab') return t('status.orbitReady');
    if (state.mode === 'moon-phases') return t('status.moonReady');
    return t('status.eclipseReady');
  }

  function activeBackdropTime(): number | null {
    if (state.mode === 'planetarium') return null;
    if (state.mode === 'starship') return null;
    if (deepSky) return deepSky.debugState().timeSeconds;
    if (state.mode === 'orbit-lab') return orbitLab?.debugBackdropTime() ?? null;
    if (state.mode === 'moon-phases') return moonLab?.debugBackdropTime() ?? null;
    if (state.mode === 'eclipses') return eclipseLab?.debugBackdropTime() ?? null;
    return null;
  }

  function starshipUnlocked(): boolean {
    try {
      return isStarshipUnlocked(
        parseQuizProgress(window.localStorage.getItem(QUIZ_STORAGE_KEY)),
      );
    } catch {
      return isStarshipUnlocked(parseQuizProgress(null));
    }
  }

  function selectMode(mode: ModeId, writeLocation = true): void {
    if (mode === 'starship' && !starshipUnlocked()) {
      const button = modeNav.querySelector<HTMLButtonElement>(
        '.mode-button[data-mode="starship"]',
      );
      button?.classList.add('is-visible');
      window.setTimeout(() => button?.classList.remove('is-visible'), 3200);
      sceneStatus.textContent = t('starship.locked');
      return;
    }
    const changed = state.mode !== mode;
    state.mode = mode;
    if (mode === 'lessons') lessonsView.activate();
    applyMode();
    if (writeLocation) updateLocation();
    // Only the active laboratory runs an animation loop; an inactive Canvas
    // lab is created lazily on first use so opening the planetarium stays
    // responsive even on software-rendered devices.
    void ensureModeLab(mode);
    if (changed && state.loadingDone && isModeReady(mode)) {
      sceneStatus.textContent = modeStatusMessage();
    }
  }

  function selectView(viewId: ViewId, writeLocation = true): void {
    closeSkyPanels();
    state.selected = viewId;
    if (state.mode !== 'planetarium') {
      state.mode = 'planetarium';
      applyMode();
    }
    updateNavSelection();
    renderInfo();
    planetarium?.setSelected(viewId);
    if (writeLocation) updateLocation();
    if (state.sceneReady && state.mode === 'planetarium') {
      sceneStatus.textContent = modeStatusMessage();
    }
  }

  /* -------------------------------------------------------------- compendium */

  function openCompendium(id: CatalogObjectId, writeLocation = true): void {
    state.compendiumId = id;
    compendiumView.select(id);
    if (state.mode !== 'compendium') {
      selectMode('compendium', false);
    }
    if (writeLocation) updateLocation();
    sceneStatus.textContent = t('status.compendium', {
      name: compendiumObjectName(id),
    });
  }

  /* ---------------------------------------------------------------- lessons */

  function applyLessonSetup(lesson: MiniLesson): void {
    const { lab, task } = lesson;
    const { setup } = task;
    if (setup.pauseMotion === true) applyMotion(false, false);
    else if (setup.pauseMotion === false && !prefersReducedMotion) {
      applyMotion(true, false);
    }
    if (lab === 'moon-phases') {
      if (setup.moonDay !== undefined) commitMoonDay(setup.moonDay);
      state.moonExpanded = true;
      updateMoonExpanded();
      return;
    }
    if (lab === 'orbit-lab') {
      if (setup.orbitPresetId) {
        const preset = ORBIT_PRESETS.find((item) => item.id === setup.orbitPresetId);
        if (preset) applyOrbitPreset(preset.id);
      }
      if (setup.orbitShowSectors !== undefined) {
        state.orbitShowSectors = setup.orbitShowSectors;
        orbitSectors.checked = state.orbitShowSectors;
        orbitLab?.setShowSectors(state.orbitShowSectors);
      }
      state.orbitExpanded = true;
      updateOrbitExpanded();
      return;
    }
    if (lab === 'eclipses') {
      if (setup.eclipseKind) setEclipseKind(setup.eclipseKind, false);
      if (setup.eclipseNodeDeg !== undefined) {
        setEclipseNodeDeg(setup.eclipseNodeDeg);
      }
      if (setup.eclipseInclinationDeg !== undefined) {
        setEclipseInclinationDeg(setup.eclipseInclinationDeg);
      }
      state.eclipseExpanded = true;
      updateEclipseExpanded();
      return;
    }
    if (setup.viewId && (setup.viewId === 'overview' || isBodyId(setup.viewId))) {
      selectView(setup.viewId, false);
    }
  }

  function openLessonLab(lesson: MiniLesson): void {
    applyLessonSetup(lesson);
    selectMode(lesson.lab);
    sceneStatus.textContent = t('status.lessonLabOpened', {
      lab: lesson.labLabel,
      title: lesson.title,
    });
  }

  function openLessonView(lessonId: string): void {
    if (!findMiniLesson(lessonId)) return;
    state.mode = 'lessons';
    lessonsView.openLesson(lessonId, 'goal', { silent: true });
    applyMode();
    updateLocation();
    void ensureModeLab('lessons');
    if (state.loadingDone) sceneStatus.textContent = modeStatusMessage();
  }

  function openLessonHubView(): void {
    state.mode = 'lessons';
    lessonsView.openHub({ silent: true });
    applyMode();
    updateLocation();
    void ensureModeLab('lessons');
    if (state.loadingDone) sceneStatus.textContent = modeStatusMessage();
  }

  function openQuizView(quizId: string): void {
    if (!findMiniQuiz(quizId)) return;
    state.mode = 'lessons';
    lessonsView.openQuiz(quizId, { silent: true });
    applyMode();
    updateLocation();
    void ensureModeLab('lessons');
    if (state.loadingDone) sceneStatus.textContent = modeStatusMessage();
  }

  /* ----------------------------------------------------------------- events */

  for (const button of modeButtons) {
    const mode = button.dataset.mode;
    if (isModeId(mode)) {
      button.addEventListener('click', () => selectMode(mode));
    }
  }

  for (const button of timeButtons) {
    button.addEventListener('click', () => {
      const mode = button.dataset.timeMode;
      if (mode === 'simulation' || mode === 'real') setTimeMode(mode);
    });
  }

  infoToggle.addEventListener('click', () => {
    state.infoExpanded = !state.infoExpanded;
    updateInfoExpanded();
  });

  orbitToggle.addEventListener('click', () => {
    state.orbitExpanded = !state.orbitExpanded;
    updateOrbitExpanded();
  });

  moonToggle.addEventListener('click', () => {
    state.moonExpanded = !state.moonExpanded;
    updateMoonExpanded();
  });

  eclipseToggle.addEventListener('click', () => {
    state.eclipseExpanded = !state.eclipseExpanded;
    updateEclipseExpanded();
  });

  for (const button of eclipseKindGroup.querySelectorAll<HTMLButtonElement>('.preset-button')) {
    button.addEventListener('click', () => {
      const kind = button.dataset.eclipseKind;
      if (kind === 'solar' || kind === 'lunar') setEclipseKind(kind);
    });
  }

  eclipseNodeInput.addEventListener('input', () => {
    setEclipseNodeDeg(Number(eclipseNodeInput.value));
  });

  eclipseInclinationInput.addEventListener('input', () => {
    setEclipseInclinationDeg(Number(eclipseInclinationInput.value));
  });

  motionButton.addEventListener('click', () => {
    if (!isModeReady(state.mode)) return;
    applyMotion(!state.motionOn);
  });

  musicButton.addEventListener('click', () => {
    void toggleMusic();
  });

  languageSelect.addEventListener('change', () => {
    if (isLocale(languageSelect.value)) changeLocale(languageSelect.value);
  });

  // The app uses the URL hash for mode and lesson routing. Move focus to the
  // main landmark without replacing that hash, so a keyboard jump never loses
  // the current deep link.
  skipLink?.addEventListener('click', (event) => {
    if (!mainContent) return;
    event.preventDefault();
    mainContent.focus({ preventScroll: true });
  });

  lessonFrame.addEventListener('animationend', (event) => {
    if (event.target !== lessonFrame) return;
    if (lessonFramePhase === 'entering') {
      lessonFrame.classList.remove('is-entering');
      lessonFramePhase = 'shown';
    } else if (lessonFramePhase === 'leaving') {
      finishLessonFrameHide();
    }
  });

  photoToggle.addEventListener('click', () => {
    setPhotoMode(!photoMode);
  });
  sceneControls.addEventListener('focusin', () => {
    if (photoMode) revealPhotoModeUi(true);
  });
  constellationClose.addEventListener('click', () => closeConstellation(true));
  deepSkyClose.addEventListener('click', () => closeDeepSky(true));
  vrButton.addEventListener('click', () => {
    if (vrDialog.open) return;
    vrDialog.showModal();
  });
  vrDialogClose.addEventListener('click', () => vrDialog.close());
  vrDialog.addEventListener('click', (event) => {
    if (event.target === vrDialog) vrDialog.close();
  });
  document.addEventListener(
    'pointermove',
    () => {
      if (photoMode) revealPhotoModeUi();
    },
    { passive: true },
  );
  document.addEventListener(
    'pointerdown',
    () => {
      if (photoMode) revealPhotoModeUi(true);
    },
    { passive: true },
  );
  document.addEventListener(
    'wheel',
    () => {
      if (photoMode) revealPhotoModeUi();
    },
    { passive: true },
  );
  document.addEventListener('keydown', (event) => {
    if (!photoMode) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setPhotoMode(false);
      return;
    }
    revealPhotoModeUi();
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.key !== 'Escape' ||
      vrDialog.open
    ) {
      return;
    }
    if (state.constellationId !== null) {
      closeConstellation(true);
    } else if (state.deepSkyId !== null) {
      closeDeepSky(true);
    }
  });

  orbitAInput.addEventListener('input', () => {
    setOrbitElements(Number(orbitAInput.value), state.orbitE);
  });

  orbitEInput.addEventListener('input', () => {
    setOrbitElements(state.orbitA, Number(orbitEInput.value));
  });

  orbitSectors.addEventListener('change', () => {
    state.orbitShowSectors = orbitSectors.checked;
    orbitLab?.setShowSectors(state.orbitShowSectors);
  });

  orbitReset.addEventListener('click', () => {
    applyOrbitPreset(state.orbitPresetId);
  });

  moonDayInput.addEventListener('input', () => {
    const day = Number(moonDayInput.value);
    if (state.motionOn) applyMotion(false, false);
    commitMoonDay(day);
    const phase = moonPhaseForDay(state.moonDay, getLocale());
    sceneStatus.textContent = t('moon.status', {
      phase: phase.phaseName,
      value: phase.illuminationPercent,
    });
  });

  /* ------------------------------------------------------------ initialization */

  buildNavigation();
  buildOrbitPresets();
  buildMoonMilestones();
  updateInfoExpanded();
  orbitSectors.checked = state.orbitShowSectors;
  updateOrbitUI();
  updateOrbitExpanded();
  updateMoonUI(state.moonDay);
  updateMoonExpanded();
  updateEclipseUI();
  updateEclipseExpanded();
  setTimeMode(state.timeMode, false);
  updateMusicButton();
  updateNavSelection();
  vrButton.setAttribute('aria-label', t('vr.button'));
  vrButton.title = t('vr.button');
  vrDialogTitle.textContent = t('vr.title');
  vrDialogMessage.textContent = t('vr.message');
  vrDialogClose.textContent = t('vr.close');
  constellationPanel.setAttribute('aria-label', t('constellation.aria'));
  compendiumFrame.setAttribute('aria-label', t('compendium.aria'));
  starshipFrame.setAttribute('aria-label', t('starship.aria'));
  if (state.mode === 'starship' && !starshipUnlocked()) {
    state.mode = 'planetarium';
  }
  renderInfo();
  applyMode();

  window.__astrolab = {
    selectView: (viewId) => selectView(viewId),
    selectMode: (mode) => selectMode(mode),
    setOrbit: (aAu, eccentricity) => setOrbitElements(aAu, eccentricity),
    setMoonDay: (day) => {
      if (state.motionOn) applyMotion(false, false);
      commitMoonDay(day);
    },
    setTimeMode: (mode) => setTimeMode(mode),
    setEclipseKind: (kind) => setEclipseKind(kind),
    setEclipseNodeDeg: (degrees) => setEclipseNodeDeg(degrees),
    projectBody: (id) => planetarium?.debugProjectBody(id) ?? null,
    openLesson: (lessonId) => openLessonView(lessonId),
    openLessonHub: () => openLessonHubView(),
    openQuiz: (quizId) => openQuizView(quizId),
    openCompendium: (id) => openCompendium(id),
    getStarshipState: () => starshipView.debugState(),
    spawnMeteor: () => planetarium?.debugSpawnMeteor() ?? false,
    getStarFieldState: () => planetarium?.debugStarFieldState() ?? null,
    projectConstellation: (id) => planetarium?.debugProjectConstellation(id) ?? null,
    projectNearbyStar: (starId) => planetarium?.debugProjectNearbyStar(starId) ?? null,
    getConstellationState: () => planetarium?.debugConstellationState() ?? null,
    projectDeepSky: (id) => planetarium?.debugProjectDeepSky(id) ?? null,
    getDeepSkyState: () => planetarium?.debugDeepSkyState() ?? null,
    getDeepSkyBackdropState: () => deepSky?.debugState() ?? null,
    getState: () => ({
      selected: state.selected,
      mode: state.mode,
      motionOn: state.motionOn,
      musicOn: state.musicOn,
      musicAudioState: ambientMusic.audioState,
      sceneReady: state.sceneReady,
      orbitReady: state.orbitReady,
      moonReady: state.moonReady,
      eclipseReady: state.eclipseReady,
      orbitA: state.orbitA,
      orbitE: state.orbitE,
      orbitPresetId: state.orbitPresetId,
      orbitShowSectors: state.orbitShowSectors,
      moonDay: state.moonDay,
      eclipseKind: state.eclipseKind,
      eclipseNodeDeg: state.eclipseNodeDeg,
      eclipseInclinationDeg: state.eclipseInclinationDeg,
      timeMode: state.timeMode,
      lessonId: lessonsView.currentLessonId,
      lessonStep: lessonsView.currentStep,
      lessonsCompleted: lessonsView.completedCount,
      quizId: lessonsView.currentQuizId,
      quizzesAttempted: lessonsView.quizzesAttempted,
      lessonSpaceActive: lessonSpace.active,
      lessonSpaceAnimating: lessonSpace.animating,
      backdropTime: activeBackdropTime(),
      photoMode,
      orbitLinesVisible: planetarium?.debugOrbitLinesVisible() ?? false,
      constellationId: state.constellationId,
      deepSkyId: state.deepSkyId,
      compendiumId: state.compendiumId,
    }),
  };

  async function initPlanetarium(): Promise<void> {
    const scene = new Planetarium(viewport, {
      reducedMotion: prefersReducedMotion,
      onPickBody: (bodyId) => selectView(bodyId),
      onPickConstellation: (id) => {
        if (id) openConstellation(id);
        else closeConstellation();
      },
      onPickDeepSky: (id) => {
        if (id) openDeepSky(id);
        else closeDeepSky();
      },
      onPhotoModeRequest: () => setPhotoMode(true),
    });
    planetarium = scene;
    try {
      await scene.init();
      state.sceneReady = true;
      scene.setTimeMode(state.timeMode);
      scene.setRunning(state.motionOn);
      if (state.selected !== 'overview') scene.setSelected(state.selected);
      scene.setActive(state.mode === 'planetarium');
    } catch (error) {
      console.warn('AstroLab could not start the 3D scene:', error);
      scene.dispose();
      if (planetarium === scene) planetarium = null;
      state.sceneReady = false;
    }
  }

  async function initOrbitLab(): Promise<void> {
    const lab = new OrbitLab(viewport, {
      panelId: 'orbit-panel',
      modeNavId: 'mode-nav',
      onReadout: handleOrbitReadout,
    });
    orbitLab = lab;
    try {
      await lab.init();
      state.orbitReady = true;
      lab.setTimeMode(state.timeMode);
      const preset = getOrbitPreset(state.orbitPresetId);
      lab.setElements(state.orbitA, state.orbitE, {
        accent: preset.accent,
        texture: preset.texture,
      });
      lab.setShowSectors(state.orbitShowSectors);
      lab.setRunning(state.motionOn);
      lab.setActive(state.mode === 'orbit-lab');
    } catch (error) {
      console.warn('AstroLab could not start the orbit lab:', error);
      lab.dispose();
      if (orbitLab === lab) orbitLab = null;
      state.orbitReady = false;
    }
  }

  async function initMoonLab(): Promise<void> {
    const lab = new MoonPhases(viewport, {
      panelId: 'moon-panel',
      modeNavId: 'mode-nav',
      onDayChange: handleMoonDayChange,
    });
    moonLab = lab;
    try {
      await lab.init();
      state.moonReady = true;
      lab.setTimeMode(state.timeMode);
      lab.setDay(state.moonDay);
      lab.setRunning(state.motionOn);
      lab.setActive(state.mode === 'moon-phases');
    } catch (error) {
      console.warn('AstroLab could not start the Moon lab:', error);
      lab.dispose();
      if (moonLab === lab) moonLab = null;
      state.moonReady = false;
    }
  }

  async function initEclipseLab(): Promise<void> {
    const lab = new EclipseLab(viewport, {
      panelId: 'eclipse-panel',
      modeNavId: 'mode-nav',
      onReadout: handleEclipseReadout,
    });
    eclipseLab = lab;
    try {
      await lab.init();
      state.eclipseReady = true;
      lab.setTimeMode(state.timeMode);
      lab.setKind(state.eclipseKind);
      lab.setNodePhaseDegrees(state.eclipseNodeDeg);
      lab.setInclinationDegrees(state.eclipseInclinationDeg);
      lab.setRunning(state.motionOn);
      lab.setActive(state.mode === 'eclipses');
    } catch (error) {
      console.warn('AstroLab could not start the eclipse lab:', error);
      lab.dispose();
      if (eclipseLab === lab) eclipseLab = null;
      state.eclipseReady = false;
    }
  }

  function modeInitializer(mode: ModeId): () => Promise<void> {
    if (mode === 'lessons') return () => Promise.resolve();
    if (mode === 'compendium') return () => Promise.resolve();
    if (mode === 'starship') return () => Promise.resolve();
    if (mode === 'planetarium') return initPlanetarium;
    if (mode === 'orbit-lab') return initOrbitLab;
    if (mode === 'moon-phases') return initMoonLab;
    return initEclipseLab;
  }

  function ensureModeLab(mode: ModeId): Promise<void> {
    if (isModeReady(mode) || initializingLabs.has(mode)) return Promise.resolve();
    initializingLabs.add(mode);
    applyMode();
    const initializer = modeInitializer(mode);
    return initializer().then(async () => {
      initializingLabs.delete(mode);
      // A lab just created while this mode is active should start showing.
      applyMode();
      if (state.mode === mode && state.loadingDone) {
        sceneStatus.textContent = modeStatusMessage();
      }
    });
  }

  async function startScenes(): Promise<void> {
    // Initialise the selected mode first, then the lightweight Canvas labs.
    // They load local images and do not create a WebGL context until needed.
    await ensureModeLab(state.mode);
    await Promise.all([
      state.mode === 'planetarium' ? Promise.resolve() : ensureModeLab('planetarium'),
      state.mode === 'orbit-lab' ? Promise.resolve() : ensureModeLab('orbit-lab'),
      state.mode === 'moon-phases' ? Promise.resolve() : ensureModeLab('moon-phases'),
      state.mode === 'eclipses' ? Promise.resolve() : ensureModeLab('eclipses'),
    ]);
    state.loadingDone = true;
    loadingScreen.classList.add('is-hidden');
    window.setTimeout(() => {
      loadingScreen.remove();
      // Start the lesson sky only after the overlay is gone, so the fade and
      // the slow software-rendered startup are not competing with it.
      applyMode();
    }, 600);
    applyMode();
    if (isModeReady(state.mode)) {
      sceneStatus.textContent = modeStatusMessage();
    } else if (state.mode === 'planetarium') {
      sceneStatus.textContent = t('fallback.status');
    }
  }

  void startScenes();

  document.addEventListener('visibilitychange', () => {
    lessonSpace.setActive(
      state.mode === 'lessons' &&
        state.loadingDone &&
        !loadingScreen.isConnected &&
        !document.hidden,
    );
    deepSky?.setActive(
      state.mode !== 'planetarium' &&
        state.mode !== 'starship' &&
        state.loadingDone &&
        !document.hidden,
    );
    starshipView.setActive(
      state.mode === 'starship' && state.loadingDone && !document.hidden,
    );
  });
}
