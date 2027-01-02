import { AU_KM } from '../data/bodies';
import type { CatalogObjectId } from '../data/celestialCatalog';
import {
  DESTINATIONS,
  LIGHT_YEAR_KM,
  destinationDistanceLy,
  getDestination,
  type DestinationId,
} from '../data/destinations';
import {
  STARSHIPS,
  getStarship,
  type StarshipId,
  type StarshipSpec,
} from '../data/starships';
import {
  FLIGHT_MODES,
  emptyFlightState,
  flightReadout,
  gameRouteUnits,
  realTravelSeconds,
  setFlightMode,
  stepFlight,
  type FlightMode,
  type FlightReadout,
  type FlightState,
} from '../domain/flight';
import {
  STARSHIP_MISSIONS,
  STARSHIP_PROGRESS_KEY,
  defaultDestinationFor,
  emptyFlightProgress,
  getActiveMission,
  parseFlightProgress,
  recordArrival,
  serializeFlightProgress,
  withComfort,
  withShip,
  type FlightProgress,
} from '../domain/missions';
import { getLocalizedBody, getLocalizedBodyName } from '../i18n/content';
import { formatCompact, formatFixed, t } from '../i18n/translate';
import {
  STARSHIP_VIEWS,
  addLook,
  clampPitch,
  getViewSpec,
  normalizeYaw,
  type ShipView,
} from '../scene/starship/cameraRig';
import {
  createStarshipScene,
  type StarshipScene,
} from '../scene/starship/StarshipScene';

const MODE_HINT_KEYS: Record<FlightMode, string> = {
  hover: 'starship.mode.hoverHint',
  flagship: 'starship.mode.flagshipHint',
  overdrive: 'starship.mode.overdriveHint',
};

export interface StarshipViewOptions {
  readonly reducedMotion: boolean;
  readonly onOpenCompendium: (id: CatalogObjectId) => void;
  readonly onAnnounce: (message: string) => void;
}

export interface StarshipDebugState {
  readonly mode: FlightMode;
  readonly view: ShipView;
  readonly shipId: StarshipId;
  readonly destinationId: DestinationId;
  readonly currentLocation: DestinationId;
  readonly charge: number;
  readonly speedC: number;
  readonly gameSpeed: number;
  readonly throttle: number;
  readonly overdriveActive: boolean;
  readonly overdriveReady: boolean;
  readonly cooldownSeconds: number;
  readonly warpHeld: boolean;
  readonly arrived: boolean;
  readonly routeRemainingUnits: number;
  readonly routeTotalUnits: number;
  readonly visited: readonly DestinationId[];
  readonly completedMissions: readonly string[];
  readonly activeMissionId: string | null;
  readonly comfort: boolean;
  readonly running: boolean;
  readonly active: boolean;
  readonly lookYaw: number;
  readonly lookPitch: number;
  readonly realDistanceLy: number;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function requireChild(parent: HTMLElement, selector: string): HTMLElement {
  const node = parent.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Starship view is missing ${selector}`);
  return node;
}

function formatSpeed(speedC: number): string {
  const digits = speedC >= 10 ? 0 : speedC >= 1 ? 1 : speedC >= 0.01 ? 2 : 4;
  return t('starship.speedValue', { value: formatFixed(speedC, digits) });
}

function formatDistance(distanceLy: number): string {
  if (distanceLy < 0.01) {
    const au = (distanceLy * LIGHT_YEAR_KM) / AU_KM;
    return t('starship.distanceAu', {
      value: formatFixed(au, au >= 10 ? 1 : 2),
    });
  }
  return t('starship.distanceLy', {
    value: formatCompact(distanceLy, distanceLy >= 100 ? 0 : 1),
  });
}

const SECONDS_PER_YEAR = 365.25 * 24 * 60 * 60;

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 60) {
    return t('starship.unit.seconds', {
      value: formatFixed(seconds, seconds < 10 ? 1 : 0),
    });
  }
  if (seconds < 3600) {
    const minutes = seconds / 60;
    return t('starship.unit.minutes', {
      value: formatFixed(minutes, minutes < 10 ? 1 : 0),
    });
  }
  if (seconds < 86_400) {
    const hours = seconds / 3600;
    return t('starship.unit.hours', { value: formatFixed(hours, hours < 10 ? 1 : 0) });
  }
  if (seconds < SECONDS_PER_YEAR) {
    const days = seconds / 86_400;
    return t('starship.unit.days', { value: formatFixed(days, days < 10 ? 1 : 0) });
  }
  const years = seconds / SECONDS_PER_YEAR;
  return t('starship.unit.years', {
    value: formatFixed(years, years < 10 ? 2 : years < 100 ? 1 : 0),
  });
}

export class StarshipView {
  private readonly frame: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly canvasHost: HTMLElement;
  private readonly options: StarshipViewOptions;

  private scene: StarshipScene | null = null;
  private progress: FlightProgress;
  private ship!: StarshipSpec;
  private shipId!: StarshipId;
  private destinationId!: DestinationId;
  private currentLocation!: DestinationId;
  private view: ShipView = 'cockpit';
  private flight: FlightState = emptyFlightState();
  private comfort = false;
  private arrived = false;
  private routeTotalUnits = 0;
  private routeRemainingUnits = 0;
  private warpHeld = false;
  private lookYaw = 0;
  private lookPitch = 0;
  private active = false;
  private running = true;
  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private readonly keys = new Set<string>();
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private chart!: HTMLElement;
  private chartOpen = false;
  private courseButton!: HTMLButtonElement;
  private courseValue!: HTMLElement;
  private readonly shipButtons = new Map<StarshipId, HTMLButtonElement>();
  private readonly viewButtons = new Map<ShipView, HTMLButtonElement>();
  private readonly modeButtons = new Map<FlightMode, HTMLButtonElement>();
  private comfortInput!: HTMLInputElement;
  private heading!: HTMLElement;
  private subtitle!: HTMLElement;
  private statusText!: HTMLElement;
  private compendiumButton!: HTMLButtonElement;
  private speedValue!: HTMLElement;
  private distanceValue!: HTMLElement;
  private realTimeValue!: HTMLElement;
  private gameTimeValue!: HTMLElement;
  private chargeValue!: HTMLElement;
  private chargeTrack!: HTMLElement;
  private chargeFill!: HTMLElement;
  private warpButton!: HTMLButtonElement;
  private warpLabel!: HTMLElement;
  private missionTitle!: HTMLElement;
  private missionBrief!: HTMLElement;
  private missionProgress!: HTMLElement;
  private logList!: HTMLElement;

  constructor(frame: HTMLElement, options: StarshipViewOptions) {
    this.frame = frame;
    this.options = options;
    this.stage = requireChild(frame, '#starship-stage');
    this.canvasHost = requireChild(frame, '#starship-canvas-host');
    const hud = requireChild(frame, '#starship-hud');

    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STARSHIP_PROGRESS_KEY);
    } catch {
      stored = null;
    }
    this.progress =
      stored === null
        ? emptyFlightProgress({ comfortMode: options.reducedMotion })
        : parseFlightProgress(stored);
    this.ship = getStarship(this.progress.shipId);
    this.shipId = this.ship.id;
    this.comfort = this.progress.comfortMode;
    this.currentLocation = this.progress.currentLocation;
    this.destinationId = defaultDestinationFor(this.progress);
    if (this.destinationId === this.currentLocation) {
      // If the default mission destination is where the ship already is,
      // look for any destination it has not visited yet.
      const candidate = DESTINATIONS.find(
        (item) => item.id !== this.currentLocation && !this.progress.visited.includes(item.id),
      );
      if (candidate) this.destinationId = candidate.id;
    }
    this.resetRoute();
    this.buildHud(hud);
    this.chart = element('div', 'starship-chart');
    this.chart.id = 'starship-chart';
    this.chart.setAttribute('role', 'dialog');
    this.chart.setAttribute('aria-modal', 'true');
    this.chart.setAttribute('aria-labelledby', 'starship-chart-title');
    this.chart.hidden = true;
    this.chart.addEventListener('click', (event) => {
      if (event.target === this.chart) this.closeChart();
    });
    this.stage.append(this.chart);
    this.refreshStatic();
    this.updateTelemetry(flightReadout(this.flight, this.ship));
    this.stage.dataset.view = this.view;
    this.stage.dataset.mode = this.flight.mode;

    this.stage.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.stage.addEventListener('pointermove', this.onCanvasPointerMove);
    this.stage.addEventListener('pointerup', this.onCanvasPointerUp);
    this.stage.addEventListener('pointercancel', this.onCanvasPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  private resetRoute(): void {
    this.routeTotalUnits = gameRouteUnits(this.currentLocation, this.destinationId);
    this.arrived = this.destinationId === this.currentLocation || this.routeTotalUnits <= 0;
    this.routeRemainingUnits = this.arrived ? 0 : this.routeTotalUnits;
  }

  private openChart(): void {
    if (!this.active || this.chartOpen) return;
    this.setWarpHeld(false);
    this.chartOpen = true;
    this.renderChart();
    this.chart.hidden = false;
    this.courseButton.setAttribute('aria-expanded', 'true');
    const target =
      this.chart.querySelector<HTMLButtonElement>(
        `.starship-route-node[data-destination="${this.destinationId}"]`,
      ) ?? this.chart.querySelector<HTMLButtonElement>('.starship-chart-close');
    target?.focus();
    this.options.onAnnounce(t('starship.chart.opened'));
  }

  private closeChart(returnFocus = true): void {
    if (!this.chartOpen) return;
    this.chartOpen = false;
    this.chart.hidden = true;
    this.courseButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) this.courseButton.focus();
    this.options.onAnnounce(t('starship.chart.closed'));
  }

  private renderChart(): void {
    const chart = this.chart;
    chart.replaceChildren();

    const panel = element('div', 'starship-chart-panel');
    const head = element('header', 'starship-chart-head');
    const heading = element('div', 'starship-chart-heading');
    const title = element('h2', 'starship-chart-title', t('starship.chart.title'));
    title.id = 'starship-chart-title';
    heading.append(
      element('p', 'starship-kicker', t('starship.chart.kicker')),
      title,
      element('p', 'starship-chart-subtitle', t('starship.chart.subtitle')),
    );
    const close = element('button', 'starship-chart-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', t('starship.chart.close'));
    close.addEventListener('click', () => this.closeChart());
    head.append(heading, close);

    const scroll = element('div', 'starship-chart-scroll');
    const plot = element('div', 'starship-chart-plot');
    plot.setAttribute('role', 'group');
    plot.setAttribute('aria-label', t('starship.chart.plotAria'));

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'starship-chart-path');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(path);
    plot.append(svg);

    const lanes = [
      { kind: 'body' as const, labelKey: 'starship.destinationGroup.bodies', y: 30 },
      { kind: 'deepSky' as const, labelKey: 'starship.destinationGroup.deepSky', y: 56 },
      { kind: 'waypoint' as const, labelKey: 'starship.destinationGroup.waypoints', y: 80 },
    ];

    const unitsById = new Map<DestinationId, number>();
    for (const destination of DESTINATIONS) {
      unitsById.set(destination.id, gameRouteUnits('earth', destination.id));
    }

    const positions = new Map<DestinationId, { x: number; y: number }>();
    for (const lane of lanes) {
      const items = DESTINATIONS.filter((item) => item.kind === lane.kind)
        .map((destination) => ({
          destination,
          units: unitsById.get(destination.id) ?? 0,
        }))
        .sort((a, b) => a.units - b.units);
      items.forEach((item, index) => {
        const x =
          items.length > 1 ? 8 + 84 * (index / (items.length - 1)) : 50;
        positions.set(item.destination.id, { x, y: lane.y });
      });
    }

    for (const lane of lanes) {
      const line = element('span', 'starship-chart-lane-line');
      line.style.top = `${lane.y}%`;
      plot.append(line);
      const label = element('span', 'starship-chart-lane', t(lane.labelKey));
      label.style.top = `${lane.y - 16}%`;
      plot.append(label);
    }

    const start = positions.get(this.currentLocation);
    const end = positions.get(this.destinationId);
    if (start && end && this.currentLocation !== this.destinationId) {
      const span = Math.abs(end.x - start.x);
      const control = Math.max(6, span * 0.45);
      path.setAttribute(
        'd',
        `M ${start.x} ${start.y} C ${start.x + control} ${start.y}, ${end.x - control} ${end.y}, ${end.x} ${end.y}`,
      );
    }

    for (const destination of DESTINATIONS) {
      const position = positions.get(destination.id);
      if (!position) continue;
      const laneIndex = DESTINATIONS.filter(
        (item) => item.kind === destination.kind,
      ).findIndex((item) => item.id === destination.id);
      const name = this.destinationName(destination.id);
      const button = element('button', 'starship-route-node');
      button.type = 'button';
      button.dataset.destination = destination.id;
      button.dataset.kind = destination.kind;
      button.style.left = `${position.x}%`;
      button.style.top = `${position.y}%`;
      button.style.setProperty('--accent', destination.accent);
      button.classList.toggle('is-current', destination.id === this.currentLocation);
      if (laneIndex % 2 === 1) button.classList.add('is-label-above');
      button.classList.toggle('is-selected', destination.id === this.destinationId);
      const dot = element('span', 'starship-route-dot');
      dot.setAttribute('aria-hidden', 'true');
      const label = element('span', 'starship-route-label', name);
      label.setAttribute('aria-hidden', 'true');
      button.append(dot, label);
      const distance = formatDistance(
        destinationDistanceLy(this.currentLocation, destination.id),
      );
      button.setAttribute('aria-label', t('starship.chart.setCourse', { name, distance }));
      button.addEventListener('click', () => {
        this.setDestination(destination.id);
        this.closeChart();
      });
      plot.append(button);
    }

    scroll.append(plot);

    const foot = element('footer', 'starship-chart-foot');
    const legend = element('div', 'starship-chart-legend');
    const kinds = [
      ['body', 'starship.destinationGroup.bodies'],
      ['deepSky', 'starship.destinationGroup.deepSky'],
      ['waypoint', 'starship.destinationGroup.waypoints'],
    ] as const;
    for (const [kind, labelKey] of kinds) {
      const count = DESTINATIONS.filter((item) => item.kind === kind).length;
      const chip = element('span', `starship-legend-chip starship-legend-chip--${kind}`);
      chip.textContent = `${t(labelKey)} · ${count}`;
      legend.append(chip);
    }
    const readout = element('p', 'starship-chart-readout');
    readout.textContent = t('starship.chart.route', {
      from: this.destinationName(this.currentLocation),
      to: this.destinationName(this.destinationId),
      distance: formatDistance(
        destinationDistanceLy(this.currentLocation, this.destinationId),
      ),
    });
    foot.append(legend, readout);

    panel.append(head, scroll, foot);
    chart.append(panel);
  }

  private buildHud(hud: HTMLElement): void {
    hud.replaceChildren();
    const header = element('header', 'starship-header');
    const headerText = element('div', 'starship-header-text');
    headerText.append(
      element('p', 'starship-kicker', t('starship.kicker')),
      (this.heading = element('h2', 'starship-heading')),
      (this.subtitle = element('p', 'starship-subtitle')),
    );
    const headerActions = element('div', 'starship-header-actions');
    this.statusText = element('p', 'starship-status');
    this.compendiumButton = element('button', 'starship-compendium', t('starship.openCompendium'));
    this.compendiumButton.type = 'button';
    this.compendiumButton.addEventListener('click', () => {
      const catalogId = getDestination(this.destinationId).catalogId;
      if (catalogId) this.options.onOpenCompendium(catalogId);
    });
    headerActions.append(this.statusText, this.compendiumButton);
    header.append(headerText, headerActions);

    const mission = this.buildMission();

    const openView = element('div', 'starship-open-view');
    openView.setAttribute('aria-hidden', 'true');

    const dock = element('footer', 'starship-dock');
    const dockToggle = element('button', 'starship-dock-toggle', t('starship.controls'));
    dockToggle.type = 'button';
    dockToggle.setAttribute('aria-expanded', 'false');
    dockToggle.addEventListener('click', () => {
      const expanded = dockToggle.getAttribute('aria-expanded') === 'true';
      dockToggle.setAttribute('aria-expanded', String(!expanded));
      dock.classList.toggle('is-expanded', !expanded);
    });
    const controls = element('section', 'starship-controls');
    controls.setAttribute('aria-label', t('starship.controls'));

    const navGroup = element('div', 'starship-control-group');
    navGroup.append(this.buildCourseControl(), this.buildShipControl());

    const warpGroup = element('div', 'starship-control-group starship-control-group--warp');
    warpGroup.append(this.buildWarpControl());

    const modeGroup = element('div', 'starship-control-group');
    modeGroup.append(this.buildModeControl(), this.buildViewControl());

    controls.append(navGroup, warpGroup, modeGroup);

    const dockFoot = element('div', 'starship-dock-foot');
    dockFoot.append(
      this.buildComfortControl(),
      element('p', 'starship-note starship-compression', t('starship.compressionNote')),
    );

    dock.append(this.buildTelemetry(), dockToggle, controls, dockFoot);
    hud.append(header, mission, openView, dock);
  }

  private buildCourseControl(): HTMLElement {
    const block = element('div', 'starship-block');
    const label = element('span', 'starship-label', t('starship.destination'));
    this.courseButton = element('button', 'starship-course');
    this.courseButton.id = 'starship-destination';
    this.courseButton.type = 'button';
    this.courseButton.setAttribute('aria-haspopup', 'dialog');
    this.courseButton.setAttribute('aria-expanded', 'false');
    this.courseValue = element('span', 'starship-course-value');
    const hint = element('span', 'starship-course-hint', t('starship.courseHint'));
    this.courseButton.append(this.courseValue, hint);
    this.courseButton.addEventListener('click', () => this.openChart());
    block.append(label, this.courseButton);
    return block;
  }

  private buildShipControl(): HTMLElement {
    const fieldset = element('fieldset', 'starship-fieldset');
    fieldset.append(element('legend', 'starship-label', t('starship.ship')));
    const row = element('div', 'starship-button-row');
    for (const ship of STARSHIPS) {
      const button = element('button', 'starship-ship');
      button.type = 'button';
      button.dataset.ship = ship.id;
      button.setAttribute('aria-label', `${ship.name} — ${t(ship.classKey)}`);
      button.append(
        element('span', 'starship-ship-name', ship.name),
        element('span', 'starship-ship-class', t(ship.classKey)),
      );
      button.title = t(ship.taglineKey);
      button.addEventListener('click', () => this.setShip(ship.id));
      this.shipButtons.set(ship.id, button);
      row.append(button);
    }
    fieldset.append(row);
    return fieldset;
  }

  private buildViewControl(): HTMLElement {
    const fieldset = element('fieldset', 'starship-fieldset');
    fieldset.append(element('legend', 'starship-label', t('starship.viewLabel')));
    const row = element('div', 'starship-button-row');
    for (const view of STARSHIP_VIEWS) {
      const spec = getViewSpec(view);
      const button = element('button', 'starship-view-button', t(spec.labelKey));
      button.type = 'button';
      button.dataset.view = view;
      button.setAttribute('aria-label', t(spec.ariaKey));
      button.addEventListener('click', () => this.setView(view));
      this.viewButtons.set(view, button);
      row.append(button);
    }
    fieldset.append(row);
    return fieldset;
  }

  private buildModeControl(): HTMLElement {
    const fieldset = element('fieldset', 'starship-fieldset');
    fieldset.append(element('legend', 'starship-label', t('starship.modeLabel')));
    const row = element('div', 'starship-button-row');
    for (const mode of FLIGHT_MODES) {
      const button = element('button', 'starship-mode-button', t(`starship.mode.${mode}`));
      button.type = 'button';
      button.dataset.mode = mode;
      button.addEventListener('click', () => this.setMode(mode));
      this.modeButtons.set(mode, button);
      row.append(button);
    }
    fieldset.append(row);
    return fieldset;
  }

  private buildComfortControl(): HTMLElement {
    const label = element('label', 'lab-check starship-comfort');
    this.comfortInput = element('input');
    this.comfortInput.type = 'checkbox';
    this.comfortInput.addEventListener('change', () => {
      this.setComfort(this.comfortInput.checked);
    });
    const text = element('span');
    text.append(
      t('starship.comfort'),
      element('small', undefined, t('starship.comfortHint')),
    );
    label.append(this.comfortInput, text);
    return label;
  }

  private buildTelemetry(): HTMLElement {
    const block = element('div', 'starship-telemetry');
    const speed = element('div', 'starship-speed');
    speed.append(
      element('span', 'starship-speed-label', t('starship.speed')),
      (this.speedValue = element('strong', 'starship-speed-value')),
    );
    const facts = element('dl', 'starship-facts');
    const fact = (labelKey: string): HTMLElement => {
      const row = element('div', 'starship-fact');
      row.append(element('dt', undefined, t(labelKey)), element('dd', undefined, ''));
      facts.append(row);
      return row.querySelector('dd') as HTMLElement;
    };
    this.distanceValue = fact('starship.realDistance');
    this.realTimeValue = fact('starship.realTime');
    this.gameTimeValue = fact('starship.gameTime');
    block.append(speed, facts);
    return block;
  }

  private buildWarpControl(): HTMLElement {
    const block = element('div', 'starship-warp-block');
    this.warpButton = element('button', 'starship-warp');
    this.warpButton.type = 'button';
    this.warpButton.setAttribute('aria-label', t('starship.warp'));
    const fill = element('span', 'starship-warp-fill');
    fill.setAttribute('aria-hidden', 'true');
    this.warpLabel = element('span', 'starship-warp-label', t('starship.warpHold'));
    this.warpButton.append(fill, this.warpLabel);
    this.warpButton.addEventListener('pointerdown', this.onWarpPointerDown);
    this.warpButton.addEventListener('pointerup', this.onWarpRelease);
    this.warpButton.addEventListener('pointercancel', this.onWarpRelease);
    this.warpButton.addEventListener('lostpointercapture', this.onWarpRelease);
    this.warpButton.addEventListener('keydown', this.onWarpKeyDown);
    this.warpButton.addEventListener('keyup', this.onWarpKeyUp);
    this.warpButton.addEventListener('blur', () => this.setWarpHeld(false));

    const chargeRow = element('div', 'starship-charge-row');
    chargeRow.append(
      element('span', undefined, t('starship.warpCharge')),
      (this.chargeValue = element('strong', 'starship-charge-value')),
    );
    this.chargeTrack = element('div', 'starship-charge-track');
    this.chargeTrack.setAttribute('role', 'progressbar');
    this.chargeTrack.setAttribute('aria-label', t('starship.warpCharge'));
    this.chargeTrack.setAttribute('aria-valuemin', '0');
    this.chargeTrack.setAttribute('aria-valuemax', '100');
    this.chargeFill = element('span', 'starship-charge-fill');
    this.chargeFill.setAttribute('aria-hidden', 'true');
    this.chargeTrack.append(this.chargeFill);
    block.append(this.warpButton, chargeRow, this.chargeTrack);
    return block;
  }

  private buildMission(): HTMLDetailsElement {
    const details = document.createElement('details');
    details.className = 'starship-mission';
    const summary = element('summary', 'starship-mission-summary');
    summary.append(
      element('span', 'starship-mission-kicker', t('starship.mission')),
      (this.missionTitle = element('span', 'starship-mission-title')),
      (this.missionProgress = element('span', 'starship-mission-progress')),
    );
    const body = element('div', 'starship-mission-body');
    body.append(
      (this.missionBrief = element('p', 'starship-mission-brief')),
    );
    const log = element('div', 'starship-log');
    log.append(
      element('span', 'starship-log-label', t('starship.log')),
      (this.logList = element('ul', 'starship-log-list')),
    );
    body.append(log);
    details.append(summary, body);
    return details;
  }

  private destinationName(id: DestinationId = this.destinationId): string {
    const destination = getDestination(id);
    if (destination.kind === 'body') {
      return getLocalizedBodyName(id as Parameters<typeof getLocalizedBodyName>[0]);
    }
    if (destination.kind === 'deepSky') return t(`deepSky.${id}`);
    return t(`starship.destination.${id}`);
  }

  private destinationDescription(id: DestinationId = this.destinationId): string {
    const destination = getDestination(id);
    if (destination.kind === 'body') {
      return getLocalizedBody(id as Parameters<typeof getLocalizedBody>[0]).description;
    }
    if (destination.kind === 'deepSky') return t(`deepSky.${id}.description`);
    return t(`starship.destination.${id}.brief`);
  }

  private modeHintFor(mode: FlightMode): string {
    if (mode === 'overdrive') {
      return t(MODE_HINT_KEYS[mode], {
        percent: Math.round(this.ship.overdriveThreshold * 100),
      });
    }
    return t(MODE_HINT_KEYS[mode]);
  }

  private refreshStatic(): void {
    this.heading.textContent = this.destinationName();
    this.subtitle.textContent = this.destinationDescription();
    this.statusText.textContent = this.arrived
      ? t('starship.atDestination', { name: this.destinationName() })
      : t('starship.enRoute', { name: this.destinationName() });
    this.courseValue.textContent = this.destinationName();
    this.courseButton.setAttribute(
      'aria-label',
      t('starship.courseOpen', { name: this.destinationName() }),
    );
    for (const [id, button] of this.shipButtons) {
      button.setAttribute('aria-pressed', String(id === this.shipId));
    }
    for (const [id, button] of this.viewButtons) {
      button.setAttribute('aria-pressed', String(id === this.view));
    }
    for (const [id, button] of this.modeButtons) {
      button.setAttribute('aria-pressed', String(id === this.flight.mode));
      button.title = this.modeHintFor(id);
    }
    this.comfortInput.checked = this.comfort;
    this.stage.dataset.view = this.view;
    this.stage.dataset.mode = this.flight.mode;
    const catalogId = getDestination(this.destinationId).catalogId;
    this.compendiumButton.hidden = catalogId === null;
    if (catalogId) this.compendiumButton.dataset.catalogId = catalogId;
    const mission = getActiveMission(this.progress);
    if (mission) {
      this.missionTitle.textContent = t(mission.titleKey);
      this.missionBrief.textContent = t(mission.briefKey);
    } else {
      this.missionTitle.textContent = t('starship.missionAllDone');
      this.missionBrief.textContent = '';
    }
    this.missionProgress.textContent = t('starship.missionProgress', {
      done: this.progress.completedMissions.length,
      total: STARSHIP_MISSIONS.length,
    });
    this.logList.replaceChildren();
    if (this.progress.visited.length === 0) {
      this.logList.append(element('li', 'starship-log-empty', t('starship.logEmpty')));
    } else {
      for (const id of this.progress.visited) {
        const item = element('li', 'starship-log-item');
        item.textContent = this.destinationName(id);
        this.logList.append(item);
      }
    }
  }

  private canBurn(readout: FlightReadout): boolean {
    if (readout.mode === 'hover') return false;
    if (readout.mode === 'overdrive') {
      return readout.overdriveActive || readout.overdriveReady;
    }
    return readout.charge > 0;
  }

  private updateTelemetry(readout: FlightReadout): void {
    const distanceLy = destinationDistanceLy(this.currentLocation, this.destinationId);
    this.speedValue.textContent = formatSpeed(readout.speedC);
    this.distanceValue.textContent = formatDistance(distanceLy);
    this.realTimeValue.textContent = formatDuration(
      realTravelSeconds(distanceLy, readout.speedC),
    );
    const gameSeconds =
      readout.gameSpeed > 0 ? this.routeRemainingUnits / readout.gameSpeed : 0;
    this.gameTimeValue.textContent = t('starship.unit.seconds', {
      value: formatFixed(gameSeconds, gameSeconds >= 10 ? 0 : 1),
    });
    this.chargeValue.textContent = `${readout.chargePercent}%`;
    this.chargeTrack.setAttribute('aria-valuenow', String(readout.chargePercent));
    this.chargeFill.style.width = `${readout.chargePercent}%`;

    const canBurn = this.canBurn(readout);
    if (!canBurn) this.warpHeld = false;
    this.warpButton.disabled = !canBurn;
    this.warpButton.dataset.mode = readout.mode;
    this.warpButton.setAttribute('aria-pressed', String(this.warpHeld));

    let label: string;
    if (readout.mode === 'hover') {
      label = t('starship.warpHover');
    } else if (
      readout.mode === 'overdrive' &&
      !readout.overdriveActive &&
      readout.cooldownSeconds > 0
    ) {
      label = t('starship.warpCooling', {
        seconds: Math.ceil(readout.cooldownSeconds),
      });
    } else if (
      readout.mode === 'overdrive' &&
      !readout.overdriveActive &&
      readout.charge < this.ship.overdriveThreshold
    ) {
      label = t('starship.warpThreshold', {
        percent: Math.round(this.ship.overdriveThreshold * 100),
      });
    } else if (readout.charge <= 0) {
      label = t('starship.warpEmpty');
    } else {
      label = this.warpHeld ? t('starship.warpRelease') : t('starship.warpHold');
    }
    this.warpLabel.textContent = label;
    this.warpButton.setAttribute('aria-label', `${t('starship.warp')} — ${label}`);
  }

  private save(): void {
    try {
      window.localStorage.setItem(
        STARSHIP_PROGRESS_KEY,
        serializeFlightProgress(this.progress),
      );
    } catch {
      // Storage can be unavailable in private modes; the flight still works.
    }
  }

  /* --------------------------------------------------------------- controls */

  private setDestination(id: DestinationId): void {
    if (id === this.destinationId) return;
    this.destinationId = id;
    this.flight = { ...this.flight, throttle: 0, overdriveActive: false };
    this.warpHeld = false;
    this.resetRoute();
    this.scene?.setDestination(id);
    this.scene?.setFlight(this.flight);
    this.refreshStatic();
    this.updateTelemetry(flightReadout(this.flight, this.ship));
    this.options.onAnnounce(
      this.arrived
        ? t('starship.atDestination', { name: this.destinationName() })
        : t('starship.courseSet', { name: this.destinationName() }),
    );
  }

  private setShip(id: StarshipId): void {
    if (id === this.shipId) return;
    this.shipId = id;
    this.ship = getStarship(id);
    this.progress = withShip(this.progress, id);
    this.flight = { ...this.flight, throttle: 0, overdriveActive: false };
    this.warpHeld = false;
    this.scene?.setShip(this.ship);
    this.scene?.setFlight(this.flight);
    this.save();
    this.refreshStatic();
    this.updateTelemetry(flightReadout(this.flight, this.ship));
    this.options.onAnnounce(t('starship.shipChange', { name: this.ship.name }));
  }

  private setView(view: ShipView): void {
    if (view === this.view) return;
    this.view = view;
    this.scene?.setView(view);
    this.refreshStatic();
    this.options.onAnnounce(
      t('starship.viewChange', { view: t(getViewSpec(view).labelKey) }),
    );
  }

  private cycleView(): void {
    const index = STARSHIP_VIEWS.indexOf(this.view);
    const next = STARSHIP_VIEWS[(index + 1) % STARSHIP_VIEWS.length] ?? 'cockpit';
    this.setView(next);
  }

  private setMode(mode: FlightMode): void {
    if (mode === this.flight.mode) return;
    this.flight = setFlightMode(this.flight, mode);
    this.warpHeld = false;
    this.scene?.setFlight(this.flight);
    this.refreshStatic();
    this.updateTelemetry(flightReadout(this.flight, this.ship));
    this.options.onAnnounce(
      t('starship.modeChange', { mode: t(`starship.mode.${mode}`) }),
    );
  }

  private setComfort(comfort: boolean): void {
    if (comfort === this.comfort) return;
    this.comfort = comfort;
    this.progress = withComfort(this.progress, comfort);
    this.comfortInput.checked = comfort;
    this.scene?.setComfort(comfort);
    this.save();
  }

  private setWarpHeld(held: boolean): void {
    if (held && !this.active) return;
    if (held && !this.canBurn(flightReadout(this.flight, this.ship))) return;
    if (this.warpHeld === held) return;
    this.warpHeld = held;
    this.warpButton.setAttribute('aria-pressed', String(held));
  }

  private onWarpPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    this.setWarpHeld(true);
    if (this.warpHeld) {
      try {
        this.warpButton.setPointerCapture(event.pointerId);
      } catch {
        // Older browsers may not support capture on this element.
      }
    }
  };

  private onWarpRelease = (): void => {
    this.setWarpHeld(false);
  };

  private onWarpKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) this.setWarpHeld(true);
  };

  private onWarpKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    this.setWarpHeld(false);
  };

  private applyKeyboardLook(dt: number): void {
    const rate = this.ship.turnRateDegPerSecond * dt;
    let yaw = this.lookYaw;
    let pitch = this.lookPitch;
    if (this.keys.has('arrowleft') || this.keys.has('a')) yaw -= rate;
    if (this.keys.has('arrowright') || this.keys.has('d')) yaw += rate;
    if (this.keys.has('arrowup') || this.keys.has('w')) pitch += rate * 0.7;
    if (this.keys.has('arrowdown') || this.keys.has('s')) pitch -= rate * 0.7;
    this.lookYaw = normalizeYaw(yaw);
    this.lookPitch = clampPitch(pitch);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.active) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'SELECT' ||
        target.tagName === 'TEXTAREA' ||
        (target.tagName === 'INPUT' &&
          (target as HTMLInputElement).type !== 'checkbox'))
    ) {
      return;
    }
    const key = event.key.toLowerCase();
    if (this.chartOpen) {
      if (key === 'escape') {
        this.closeChart();
        event.preventDefault();
      }
      return;
    }
    if (key === 'h') this.setMode('hover');
    else if (key === 'f') this.setMode('flagship');
    else if (key === 'o') this.setMode('overdrive');
    else if (key === 'v') this.cycleView();
    if (
      key === 'arrowleft' ||
      key === 'arrowright' ||
      key === 'arrowup' ||
      key === 'arrowdown' ||
      key === 'a' ||
      key === 'd' ||
      key === 'w' ||
      key === 's'
    ) {
      this.keys.add(key);
      event.preventDefault();
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase());
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.setWarpHeld(false);
  };

  private onCanvasPointerDown = (event: PointerEvent): void => {
    if (!this.active || this.chartOpen || event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, select, input, a, label, option')) return;
    this.dragPointerId = event.pointerId;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    try {
      this.stage.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an enhancement; dragging still works without it.
    }
  };

  private onCanvasPointerMove = (event: PointerEvent): void => {
    if (this.dragPointerId !== event.pointerId) return;
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    const next = addLook({ yawDeg: this.lookYaw, pitchDeg: this.lookPitch }, dx, dy);
    this.lookYaw = next.yawDeg;
    this.lookPitch = next.pitchDeg;
  };

  private onCanvasPointerUp = (event: PointerEvent): void => {
    if (this.dragPointerId !== event.pointerId) return;
    this.dragPointerId = null;
    try {
      if (this.stage.hasPointerCapture(event.pointerId)) {
        this.stage.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Nothing to release.
    }
  };

  /* ------------------------------------------------------------------ ticks */

  private arrive(): void {
    this.arrived = true;
    this.routeRemainingUnits = 0;
    const result = recordArrival(this.progress, this.destinationId);
    this.progress = result.progress;
    this.currentLocation = this.destinationId;
    this.save();
    this.refreshStatic();
    let message = t('starship.arrived', { name: this.destinationName() });
    for (const missionId of result.completedMissionIds) {
      const mission = STARSHIP_MISSIONS.find((item) => item.id === missionId);
      if (mission) {
        message += ` ${t('starship.missionComplete', { title: t(mission.titleKey) })}`;
      }
    }
    this.options.onAnnounce(message);
  }

  private step(deltaSeconds: number): void {
    this.applyKeyboardLook(deltaSeconds);
    const before = flightReadout(this.flight, this.ship);
    this.flight = stepFlight(
      this.flight,
      { warpHeld: this.warpHeld },
      deltaSeconds,
      this.ship,
    );
    const readout = flightReadout(this.flight, this.ship);
    if (
      before.overdriveActive &&
      !readout.overdriveActive &&
      readout.charge <= 0
    ) {
      this.warpHeld = false;
      this.options.onAnnounce(t('starship.warpCut'));
    }
    if (!this.arrived && this.destinationId !== this.currentLocation) {
      const advance = readout.gameSpeed * deltaSeconds;
      this.routeRemainingUnits = Math.max(0, this.routeRemainingUnits - advance);
      if (this.routeRemainingUnits <= 0) this.arrive();
    }
    this.scene?.setFlight(this.flight);
    this.scene?.setLook(this.lookYaw, this.lookPitch);
    this.scene?.draw(deltaSeconds);
    this.updateTelemetry(readout);
  }

  private readonly tick = (now: number): void => {
    this.rafId = null;
    if (!this.active || !this.running) return;
    const delta =
      this.lastTimestamp === null
        ? 0
        : Math.min((now - this.lastTimestamp) / 1000, 0.25);
    this.lastTimestamp = now;
    this.step(delta);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = null;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTimestamp = null;
  }

  private ensureScene(): void {
    if (this.scene) return;
    this.scene = createStarshipScene(this.canvasHost, {
      reducedMotion: this.options.reducedMotion,
    });
    this.scene.setShip(this.ship);
    this.scene.setView(this.view);
    this.scene.setDestination(this.destinationId);
    this.scene.setFlight(this.flight);
    this.scene.setComfort(this.comfort);
    this.scene.setLook(this.lookYaw, this.lookPitch);
  }

  /* ----------------------------------------------------------------- public */

  setActive(active: boolean): void {
    if (this.active === active) {
      if (active && this.running) this.startLoop();
      return;
    }
    this.active = active;
    if (active) {
      this.ensureScene();
      this.scene?.setActive(true);
      this.scene?.setShip(this.ship);
      this.scene?.setView(this.view);
      this.scene?.setDestination(this.destinationId);
      this.scene?.setFlight(this.flight);
      this.scene?.setComfort(this.comfort);
      this.scene?.setLook(this.lookYaw, this.lookPitch);
      this.refreshStatic();
      this.updateTelemetry(flightReadout(this.flight, this.ship));
      if (this.running) this.startLoop();
      else this.scene?.draw(0);
    } else {
      this.stopLoop();
      this.scene?.setActive(false);
      if (this.chartOpen) this.closeChart(false);
      this.warpHeld = false;
      this.keys.clear();
      this.dragPointerId = null;
    }
    this.frame.dataset.active = String(active);
  }

  setRunning(running: boolean): void {
    if (this.running === running) return;
    this.running = running;
    if (running) {
      if (this.active) this.startLoop();
    } else {
      this.stopLoop();
      this.warpHeld = false;
      this.keys.clear();
      this.scene?.draw(0);
    }
  }

  statusMessage(): string {
    return t('status.starship', { destination: this.destinationName() });
  }

  debugState(): StarshipDebugState {
    const readout = flightReadout(this.flight, this.ship);
    return {
      mode: this.flight.mode,
      view: this.view,
      shipId: this.shipId,
      destinationId: this.destinationId,
      currentLocation: this.currentLocation,
      charge: readout.charge,
      speedC: readout.speedC,
      gameSpeed: readout.gameSpeed,
      throttle: readout.throttle,
      overdriveActive: readout.overdriveActive,
      overdriveReady: readout.overdriveReady,
      cooldownSeconds: readout.cooldownSeconds,
      warpHeld: this.warpHeld,
      arrived: this.arrived,
      routeRemainingUnits: this.routeRemainingUnits,
      routeTotalUnits: this.routeTotalUnits,
      visited: this.progress.visited,
      completedMissions: this.progress.completedMissions,
      activeMissionId: getActiveMission(this.progress)?.id ?? null,
      comfort: this.comfort,
      running: this.running,
      active: this.active,
      lookYaw: this.lookYaw,
      lookPitch: this.lookPitch,
      realDistanceLy: destinationDistanceLy(this.currentLocation, this.destinationId),
    };
  }
}
