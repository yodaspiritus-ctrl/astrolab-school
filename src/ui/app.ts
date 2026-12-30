import { AmbientMusic } from '../audio/ambientMusic';
import { BODY_BY_ID, bodies, isBodyId, type BodyId, type ViewId } from '../data/bodies';
import {
  DEFAULT_ORBIT_PRESET_ID,
  ORBIT_PRESETS,
  getOrbitPreset,
  type OrbitPresetId,
} from '../data/orbitPresets';
import { getFacts, type Fact } from '../domain/facts';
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
import { MoonPhases } from '../scene/MoonPhases';
import { OrbitLab, type OrbitReadout } from '../scene/OrbitLab';
import { Planetarium } from '../scene/Planetarium';

type ModeId = 'planetarium' | 'orbit-lab' | 'moon-phases';

const OVERVIEW = {
  kicker: 'Explore',
  title: 'The Solar System',
  tagline: 'One star. Eight planets. A Moon to begin.',
  description:
    'AstroLab School turns astronomy into a place you can explore. Drag to look around, zoom in on a world, or choose one from the list. Then visit Orbit lab to shape a planetary orbit and Moon phases to see why the Moon changes shape. Sizes, distances, and speeds are compressed; open facts use NASA reference data.',
  facts: [
    { label: 'Star', value: '1 — the Sun' },
    { label: 'Planets', value: '8' },
    { label: 'Moon in view', value: '1 — Earth’s Moon' },
    { label: 'Scale', value: 'Schematic' },
  ] satisfies Fact[],
  highlightLabel: 'Try this',
  highlight:
    'Find Earth, then look for the Moon moving along its orbit around our home planet.',
} as const;

interface AppState {
  mode: ModeId;
  selected: ViewId;
  infoExpanded: boolean;
  motionOn: boolean;
  musicOn: boolean;
  sceneReady: boolean;
  orbitReady: boolean;
  moonReady: boolean;
  loadingDone: boolean;
  orbitPresetId: OrbitPresetId;
  orbitA: number;
  orbitE: number;
  orbitShowSectors: boolean;
  orbitExpanded: boolean;
  moonDay: number;
  moonExpanded: boolean;
  timeMode: TimeMode;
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
  readonly orbitA: number;
  readonly orbitE: number;
  readonly orbitPresetId: OrbitPresetId;
  readonly orbitShowSectors: boolean;
  readonly moonDay: number;
  readonly timeMode: TimeMode;
}

interface AstrolabDebugApi {
  selectView: (view: ViewId) => void;
  selectMode: (mode: ModeId) => void;
  setOrbit: (aAu: number, eccentricity: number) => void;
  setMoonDay: (day: number) => void;
  setTimeMode: (mode: TimeMode) => void;
  projectBody: (id: BodyId) => { x: number; y: number } | null;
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
  return value === 'planetarium' || value === 'orbit-lab' || value === 'moon-phases';
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function createAstroLabApp(): void {
  const app = requireElement<HTMLDivElement>('app');
  const viewport = requireElement<HTMLDivElement>('viewport');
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
  const interactionHint = requireElement<HTMLDivElement>('interaction-hint');
  const loadingScreen = requireElement<HTMLDivElement>('loading-screen');
  const fallback = requireElement<HTMLDivElement>('viewport-fallback');
  const sceneStatus = requireElement<HTMLDivElement>('scene-status');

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

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    loadingDone: false,
    orbitPresetId: DEFAULT_ORBIT_PRESET_ID,
    orbitA: initialPreset.aAu,
    orbitE: initialPreset.eccentricity,
    orbitShowSectors: false,
    orbitExpanded: true,
    moonDay: 0,
    moonExpanded: true,
    timeMode: 'simulation',
  };

  const initialHash = window.location.hash.replace(/^#/, '');
  if (initialHash === 'orbit-lab' || initialHash === 'moon-phases') {
    state.mode = initialHash;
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
  const ambientMusic = new AmbientMusic();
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
      createNavButton('overview', 'Overview', undefined, 'world-button--overview'),
    );
    addGroupLabel('Star');
    for (const body of bodies.filter((item) => item.kind === 'star')) {
      worldNav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel('Planets');
    for (const body of bodies.filter((item) => item.kind === 'planet')) {
      worldNav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel('Moon');
    for (const body of bodies.filter((item) => item.kind === 'moon')) {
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

  function renderFacts(facts: readonly Fact[]): void {
    infoFacts.replaceChildren();
    for (const fact of facts) {
      const wrapper = document.createElement('div');
      wrapper.className = 'fact';
      const term = document.createElement('dt');
      term.textContent = fact.label;
      const detail = document.createElement('dd');
      detail.textContent = fact.value;
      wrapper.append(term, detail);
      infoFacts.append(wrapper);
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
      kicker = OVERVIEW.kicker;
      title = OVERVIEW.title;
      tagline = OVERVIEW.tagline;
      description = OVERVIEW.description;
      facts = OVERVIEW.facts;
      highlightLabel = OVERVIEW.highlightLabel;
      highlight = OVERVIEW.highlight;
    } else {
      const body = BODY_BY_ID[state.selected];
      accent = body.accent;
      kicker = body.eyebrow;
      title = body.name;
      tagline = body.tagline;
      description = body.description;
      facts = getFacts(body);
      highlightLabel = 'Did you know?';
      highlight = body.highlight;
    }

    infoKicker.textContent = kicker;
    infoTitle.textContent = title;
    infoTagline.textContent = tagline;
    infoDescription.textContent = description;
    infoHighlightLabel.textContent = highlightLabel;
    infoHighlight.textContent = highlight;
    infoPanel.style.setProperty('--body-accent', accent);
    renderFacts(facts);
  }

  function updateInfoExpanded(): void {
    infoPanel.classList.toggle('is-collapsed', !state.infoExpanded);
    infoToggle.setAttribute('aria-expanded', String(state.infoExpanded));
    infoToggleLabel.textContent = state.infoExpanded ? 'Hide details' : 'Show details';
    infoToggle.classList.toggle('is-collapsed', !state.infoExpanded);
  }

  function updateOrbitExpanded(): void {
    orbitPanel.classList.toggle('is-collapsed', !state.orbitExpanded);
    orbitToggle.setAttribute('aria-expanded', String(state.orbitExpanded));
    orbitToggleLabel.textContent = state.orbitExpanded ? 'Hide controls' : 'Show controls';
    orbitToggle.classList.toggle('is-collapsed', !state.orbitExpanded);
    orbitLab?.refreshLayout();
  }

  function updateMoonExpanded(): void {
    moonPanel.classList.toggle('is-collapsed', !state.moonExpanded);
    moonToggle.setAttribute('aria-expanded', String(state.moonExpanded));
    moonToggleLabel.textContent = state.moonExpanded ? 'Hide controls' : 'Show controls';
    moonToggle.classList.toggle('is-collapsed', !state.moonExpanded);
    moonLab?.refreshLayout();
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
    orbitAValue.textContent = `${state.orbitA.toFixed(3)} AU`;
    orbitEValue.textContent = state.orbitE.toFixed(3);
    const period = orbitPeriodYears(state.orbitA);
    orbitPeriod.textContent = `${period.toFixed(2)} years`;
    orbitPerihelion.textContent = `${(state.orbitA * (1 - state.orbitE)).toFixed(3)} AU`;
    orbitAphelion.textContent = `${(state.orbitA * (1 + state.orbitE)).toFixed(3)} AU`;
    orbitKepler.textContent = `${(period * period).toFixed(3)} = ${(state.orbitA ** 3).toFixed(3)}`;
    const activeId = findMatchingOrbitPreset(state.orbitA, state.orbitE)?.id;
    for (const button of orbitPresets.querySelectorAll<HTMLButtonElement>('.preset-button')) {
      button.setAttribute('aria-pressed', String(button.dataset.preset === activeId));
    }
    const preset = getOrbitPreset(state.orbitPresetId);
    orbitReset.textContent = `Reset to ${preset.name}`;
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
      sceneStatus.textContent = `${preset.name} orbit loaded.`;
    }
  }

  function handleOrbitReadout(readout: OrbitReadout): void {
    orbitLiveDistance.textContent = `${readout.distanceAu.toFixed(3)} AU`;
    orbitLiveSpeed.textContent = `${readout.speedKmS.toFixed(1)} km/s`;
  }

  function buildOrbitPresets(): void {
    orbitPresets.replaceChildren();
    for (const preset of ORBIT_PRESETS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset-button';
      button.dataset.preset = preset.id;
      button.textContent = preset.name;
      button.title = preset.example
        ? 'Illustrative comet example (not a specific object)'
        : `${preset.name} with NASA reference values`;
      button.addEventListener('click', () => applyOrbitPreset(preset.id));
      orbitPresets.append(button);
    }
  }

  /* -------------------------------------------------------------- Moon data */

  function updateMoonUI(day: number): void {
    const normalized = normalizeMoonDay(day);
    state.moonDay = normalized;
    const phase = moonPhaseForDay(normalized);
    moonDayInput.value = normalized.toFixed(2);
    moonDayValue.textContent = `${normalized.toFixed(2)} d`;
    moonPhaseName.textContent = phase.phaseName;
    moonIllumination.textContent = `${phase.illuminationPercent}% illuminated`;
    moonDayReadout.textContent = `Day ${normalized.toFixed(2)} of ${SYNODIC_MONTH_DAYS.toFixed(2)}`;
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
    const phase = moonPhaseForDay(milestone.day);
    sceneStatus.textContent = `${phase.phaseName}, ${phase.illuminationPercent}% illuminated.`;
  }

  function buildMoonMilestones(): void {
    moonMilestones.replaceChildren();
    for (const milestone of MOON_PHASE_MILESTONES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset-button';
      button.dataset.phase = milestone.id;
      button.textContent = milestone.name;
      button.title = `Jump to ${milestone.name.toLowerCase()}`;
      button.addEventListener('click', () => selectMoonMilestone(milestone));
      moonMilestones.append(button);
    }
  }

  /* ------------------------------------------------------------ motion/music */

  function isModeReady(mode: ModeId): boolean {
    if (mode === 'planetarium') return state.sceneReady;
    if (mode === 'orbit-lab') return state.orbitReady;
    return state.moonReady;
  }

  function modeMotionLabel(mode: ModeId, running: boolean): string {
    const action = running ? 'Pause' : 'Resume';
    if (mode === 'planetarium') return `${action} orbital motion`;
    if (mode === 'orbit-lab') return `${action} orbit simulation`;
    return `${action} lunar cycle`;
  }

  function motionStatusMessage(): string {
    if (state.mode === 'planetarium') {
      return state.motionOn ? 'Orbital motion resumed.' : 'Orbital motion paused.';
    }
    if (state.mode === 'orbit-lab') {
      return state.motionOn ? 'Orbit simulation resumed.' : 'Orbit simulation paused.';
    }
    return state.motionOn ? 'Lunar cycle resumed.' : 'Lunar cycle paused.';
  }

  function updateMotionButton(): void {
    if (!isModeReady(state.mode)) {
      motionButton.disabled = true;
      motionExtra.hidden = true;
      motionIcon.textContent = state.loadingDone ? '×' : '◌';
      motionLabel.textContent = state.loadingDone ? 'Unavailable' : 'Loading';
      const label = state.loadingDone ? 'Simulation unavailable' : 'Loading simulation';
      motionButton.title = label;
      motionButton.setAttribute('aria-label', label);
      return;
    }
    motionButton.disabled = false;
    motionLabel.textContent = state.motionOn ? 'Pause' : 'Resume';
    motionExtra.hidden = false;
    motionIcon.textContent = state.motionOn ? 'Ⅱ' : '▶';
    const label = modeMotionLabel(state.mode, state.motionOn);
    motionButton.title = label;
    motionButton.setAttribute('aria-label', label);
  }

  function applyMotion(running: boolean, announce = true): void {
    state.motionOn = running;
    planetarium?.setRunning(running);
    orbitLab?.setRunning(running);
    moonLab?.setRunning(running);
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
    if (announce) {
      sceneStatus.textContent =
        mode === 'real'
          ? 'Real-time pace selected. One second of model time equals one second.'
          : 'Simulation pace selected for a quick overview.';
    }
  }

  function updateMusicButton(): void {
    const label = state.musicOn ? 'Pause ambient music' : 'Play ambient music';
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
      sceneStatus.textContent = 'Ambient music paused.';
      return;
    }
    musicButton.disabled = true;
    try {
      await ambientMusic.start();
      state.musicOn = true;
      sceneStatus.textContent = 'Ambient music playing.';
    } catch (error) {
      console.warn('AstroLab could not start ambient music:', error);
      ambientMusic.stop();
      state.musicOn = false;
      sceneStatus.textContent = 'Ambient music is unavailable in this browser.';
    } finally {
      musicButton.disabled = false;
      updateMusicButton();
    }
  }

  /* --------------------------------------------------------------- modes/URL */

  function updateLocation(): void {
    const url = new URL(window.location.href);
    if (state.mode !== 'planetarium') {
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

  function applyMode(): void {
    app.dataset.mode = state.mode;
    worldNav.hidden = state.mode !== 'planetarium';
    infoPanel.hidden = state.mode !== 'planetarium';
    interactionHint.hidden = state.mode !== 'planetarium';
    orbitPanel.hidden = state.mode !== 'orbit-lab';
    moonPanel.hidden = state.mode !== 'moon-phases';
    for (const button of modeButtons) {
      if (button.dataset.mode === state.mode) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    }
    planetarium?.setActive(state.mode === 'planetarium');
    orbitLab?.setActive(state.mode === 'orbit-lab');
    moonLab?.setActive(state.mode === 'moon-phases');
    // Keep every lab's clock state in sync with the active mode.
    planetarium?.setRunning(state.motionOn);
    orbitLab?.setRunning(state.motionOn);
    moonLab?.setRunning(state.motionOn);
    updateFallback();
    updateMotionButton();
  }

  function modeStatusMessage(): string {
    if (state.mode === 'planetarium') {
      return state.selected === 'overview'
        ? 'Solar System overview.'
        : `Focused on ${BODY_BY_ID[state.selected].name}.`;
    }
    if (state.mode === 'orbit-lab') return 'Orbit lab ready.';
    return 'Moon phases ready.';
  }

  function selectMode(mode: ModeId, writeLocation = true): void {
    const changed = state.mode !== mode;
    state.mode = mode;
    applyMode();
    if (writeLocation) updateLocation();
    if (changed && state.loadingDone && isModeReady(mode)) {
      sceneStatus.textContent = modeStatusMessage();
    }
  }

  function selectView(viewId: ViewId, writeLocation = true): void {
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

  motionButton.addEventListener('click', () => {
    if (!isModeReady(state.mode)) return;
    applyMotion(!state.motionOn);
  });

  musicButton.addEventListener('click', () => {
    void toggleMusic();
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
    const phase = moonPhaseForDay(state.moonDay);
    sceneStatus.textContent = `${phase.phaseName}, ${phase.illuminationPercent}% illuminated.`;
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
  setTimeMode(state.timeMode, false);
  updateMusicButton();
  updateNavSelection();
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
    projectBody: (id) => planetarium?.debugProjectBody(id) ?? null,
    getState: () => ({
      selected: state.selected,
      mode: state.mode,
      motionOn: state.motionOn,
      musicOn: state.musicOn,
      musicAudioState: ambientMusic.audioState,
      sceneReady: state.sceneReady,
      orbitReady: state.orbitReady,
      moonReady: state.moonReady,
      orbitA: state.orbitA,
      orbitE: state.orbitE,
      orbitPresetId: state.orbitPresetId,
      orbitShowSectors: state.orbitShowSectors,
      moonDay: state.moonDay,
      timeMode: state.timeMode,
    }),
  };

  async function initPlanetarium(): Promise<void> {
    const scene = new Planetarium(viewport, {
      reducedMotion: prefersReducedMotion,
      onPickBody: (bodyId) => selectView(bodyId),
    });
    planetarium = scene;
    try {
      await scene.init();
      state.sceneReady = true;
      scene.setTimeMode(state.timeMode);
      scene.setRunning(state.motionOn);
      if (state.selected !== 'overview') scene.setSelected(state.selected);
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
      lab.setActive(false);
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
      lab.setActive(false);
    } catch (error) {
      console.warn('AstroLab could not start the Moon lab:', error);
      lab.dispose();
      if (moonLab === lab) moonLab = null;
      state.moonReady = false;
    }
  }

  async function startScenes(): Promise<void> {
    await Promise.all([initPlanetarium(), initOrbitLab(), initMoonLab()]);
    state.loadingDone = true;
    loadingScreen.classList.add('is-hidden');
    window.setTimeout(() => loadingScreen.remove(), 600);
    applyMode();
    if (isModeReady(state.mode)) {
      sceneStatus.textContent = modeStatusMessage();
    } else if (state.mode === 'planetarium') {
      sceneStatus.textContent =
        'The 3D view could not start. Orbit lab and Moon phases are still available.';
    }
  }

  void startScenes();
}
