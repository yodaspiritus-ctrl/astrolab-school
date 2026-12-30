import { AmbientMusic } from '../audio/ambientMusic';
import { BODY_BY_ID, bodies, isBodyId, type BodyId, type ViewId } from '../data/bodies';
import { getFacts, type Fact } from '../domain/facts';
import { Planetarium } from '../scene/Planetarium';

const OVERVIEW = {
  kicker: 'Explore',
  title: 'The Solar System',
  tagline: 'One star. Eight planets. A Moon to begin.',
  description:
    'AstroLab School turns astronomy into a place you can explore. Drag to look around, zoom in on a world, or choose one from the list. Sizes, distances, and speeds are compressed so you can see the whole system at once; open facts use NASA reference data.',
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
  selected: ViewId;
  infoExpanded: boolean;
  motionOn: boolean;
  musicOn: boolean;
  sceneReady: boolean;
}

interface AstrolabDebugApi {
  selectView: (view: ViewId) => void;
  projectBody: (id: BodyId) => { x: number; y: number } | null;
  getState: () => Readonly<{
    selected: ViewId;
    motionOn: boolean;
    musicOn: boolean;
    musicAudioState: string;
    sceneReady: boolean;
  }>;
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

export function createAstroLabApp(): void {
  const viewport = requireElement<HTMLDivElement>('viewport');
  const nav = requireElement<HTMLElement>('world-nav');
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
  const loadingScreen = requireElement<HTMLDivElement>('loading-screen');
  const fallback = requireElement<HTMLDivElement>('viewport-fallback');
  const sceneStatus = requireElement<HTMLDivElement>('scene-status');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQuery = window.matchMedia('(max-width: 1080px)');

  const state: AppState = {
    selected: 'overview',
    infoExpanded: !mobileQuery.matches,
    motionOn: !prefersReducedMotion,
    musicOn: false,
    sceneReady: false,
  };

  let planetarium: Planetarium | null = null;
  const ambientMusic = new AmbientMusic();

  const hashView = window.location.hash.replace(/^#/, '');
  if (hashView === 'overview' || isBodyId(hashView)) {
    state.selected = hashView;
  }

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
    nav.append(groupLabel);
  }

  function buildNavigation(): void {
    nav.replaceChildren();
    nav.append(createNavButton('overview', 'Overview', undefined, 'world-button--overview'));
    addGroupLabel('Star');
    for (const body of bodies.filter((item) => item.kind === 'star')) {
      nav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel('Planets');
    for (const body of bodies.filter((item) => item.kind === 'planet')) {
      nav.append(createNavButton(body.id, body.name, body.accent));
    }
    addGroupLabel('Moon');
    for (const body of bodies.filter((item) => item.kind === 'moon')) {
      nav.append(createNavButton(body.id, body.name, body.accent));
    }
  }

  function updateNavSelection(): void {
    for (const button of nav.querySelectorAll<HTMLButtonElement>('.world-button')) {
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

  function updateMotionButton(): void {
    if (!state.sceneReady) {
      motionButton.disabled = true;
      motionLabel.textContent = 'Loading';
      motionIcon.textContent = '◌';
      motionExtra.hidden = true;
      motionButton.setAttribute('aria-label', 'Loading 3D scene');
      return;
    }
    motionButton.disabled = false;
    motionLabel.textContent = state.motionOn ? 'Pause' : 'Resume';
    motionIcon.textContent = state.motionOn ? 'Ⅱ' : '▶';
    motionExtra.hidden = false;
    const label = state.motionOn ? 'Pause orbital motion' : 'Resume orbital motion';
    motionButton.title = label;
    motionButton.setAttribute('aria-label', label);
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

  function updateLocation(viewId: ViewId): void {
    const url = new URL(window.location.href);
    url.hash = viewId === 'overview' ? '' : viewId;
    window.history.replaceState(null, '', url);
  }

  function selectView(viewId: ViewId, writeLocation = true): void {
    state.selected = viewId;
    updateNavSelection();
    renderInfo();
    planetarium?.setSelected(viewId);
    if (writeLocation) updateLocation(viewId);
    if (state.sceneReady) {
      sceneStatus.textContent =
        viewId === 'overview'
          ? 'Solar System overview.'
          : `Focused on ${BODY_BY_ID[viewId].name}.`;
    }
  }

  infoToggle.addEventListener('click', () => {
    state.infoExpanded = !state.infoExpanded;
    updateInfoExpanded();
  });

  motionButton.addEventListener('click', () => {
    if (!planetarium || !state.sceneReady) return;
    state.motionOn = !state.motionOn;
    planetarium.setRunning(state.motionOn);
    updateMotionButton();
    sceneStatus.textContent = state.motionOn ? 'Orbital motion resumed.' : 'Orbital motion paused.';
  });

  musicButton.addEventListener('click', () => {
    void toggleMusic();
  });

  buildNavigation();
  selectView(state.selected, false);
  updateInfoExpanded();
  updateMotionButton();
  updateMusicButton();

  window.__astrolab = {
    selectView: (viewId) => selectView(viewId),
    projectBody: (id) => planetarium?.debugProjectBody(id) ?? null,
    getState: () => ({
      selected: state.selected,
      motionOn: state.motionOn,
      musicOn: state.musicOn,
      musicAudioState: ambientMusic.audioState,
      sceneReady: state.sceneReady,
    }),
  };

  viewport.addEventListener('astrolab:context-lost', () => {
    state.sceneReady = false;
    fallback.hidden = false;
    viewport.classList.add('has-fallback');
    updateMotionButton();
  });

  async function startScene(): Promise<void> {
    const scene = new Planetarium(viewport, {
      reducedMotion: prefersReducedMotion,
      onPickBody: (bodyId) => selectView(bodyId),
    });
    planetarium = scene;
    try {
      await scene.init();
      state.sceneReady = true;
      scene.setRunning(state.motionOn);
      if (state.selected !== 'overview') {
        scene.setSelected(state.selected);
      }
      updateNavSelection();
      updateMotionButton();
      sceneStatus.textContent = '3D scene ready.';
      loadingScreen.classList.add('is-hidden');
      window.setTimeout(() => loadingScreen.remove(), 600);
    } catch (error) {
      console.error('AstroLab could not start the 3D scene:', error);
      scene.dispose();
      planetarium = null;
      state.sceneReady = false;
      fallback.hidden = false;
      viewport.classList.add('has-fallback');
      loadingScreen.classList.add('is-hidden');
      window.setTimeout(() => loadingScreen.remove(), 300);
      updateMotionButton();
      motionLabel.textContent = '3D unavailable';
      motionIcon.textContent = '×';
    }
  }

  void startScene();
}
