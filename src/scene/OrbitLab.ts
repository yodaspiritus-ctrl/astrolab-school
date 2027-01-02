import {
  equalAreaSectorPoints,
  meanAnomalyPerSecond,
  normalizeMeanAnomaly,
  orbitStateFromMeanAnomaly,
  type OrbitState,
} from '../domain/orbit';
import { realMeanAnomalyPerSecond, type TimeMode } from '../domain/time';
import { formatCompact, formatFixed, t } from '../i18n/translate';
import {
  CanvasBackdrop,
  drawCaption,
  drawLabelPill,
  drawSphereDisc,
  getSafeCanvasArea,
  loadTextureImage,
} from './canvasSupport';

const TAU = Math.PI * 2;
const TEXTURE_FILES = ['mercury.jpg', 'venus.jpg', 'earth.jpg', 'mars.jpg'];

export interface OrbitReadout {
  distanceAu: number;
  speedKmS: number;
  meanAnomalyRad: number;
}

export interface OrbitAppearance {
  accent: string;
  texture: string | null;
}

interface OrbitLabOptions {
  panelId: string;
  modeNavId: string;
  onReadout?: (readout: OrbitReadout) => void;
}

/**
 * Canvas 2D orbit lab: draws a Keplerian ellipse with the Sun at one focus
 * and a planet animated by solving Kepler's equation.
 */
export class OrbitLab {
  private readonly container: HTMLElement;
  private readonly options: OrbitLabOptions;
  private readonly backdrop = new CanvasBackdrop(2026, 230);
  private fallbackBackdrop = false;
  private readonly images = new Map<string, HTMLImageElement>();
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastFrameTime: number | null = null;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private active = false;
  private running = false;
  private destroyed = false;
  private timeMode: TimeMode = 'simulation';
  private aAu = 1;
  private eccentricity = 0.017;
  private accent = '#8fe3ff';
  private textureFile: string | null = 'earth.jpg';
  private meanAnomaly = 1.05;
  private showSectors = false;
  private readoutAccumulator = 0;
  private starTime = 0;

  constructor(container: HTMLElement, options: OrbitLabOptions) {
    this.container = container;
    this.options = options;
  }

  async init(): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas orbit-lab-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      t('orbit.aria'),
    );
    canvas.hidden = true;
    this.container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available for the orbit lab');
    this.canvas = canvas;
    this.ctx = ctx;
    const loaded = await Promise.all(
      TEXTURE_FILES.map(async (name) => [name, await loadTextureImage(name)] as const),
    );
    for (const [name, image] of loaded) {
      if (image) this.images.set(name, image);
    }
    window.addEventListener('resize', this.onResize);
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
    this.resize();
  }

  setElements(aAu: number, eccentricity: number, appearance: OrbitAppearance): void {
    this.aAu = aAu;
    this.eccentricity = eccentricity;
    this.accent = appearance.accent;
    this.textureFile = appearance.texture;
    this.draw();
    this.emitReadout();
  }

  setShowSectors(show: boolean): void {
    this.showSectors = show;
    this.draw();
  }

  /** Recompute the unobstructed drawing area after a panel expands/collapses. */
  refreshLayout(): void {
    this.resize();
  }

  setActive(active: boolean): void {
    if (this.destroyed || !this.canvas) return;
    this.active = active;
    this.canvas.hidden = !active;
    if (active) {
      this.resize();
      this.draw();
      this.lastFrameTime = null;
    }
    this.updateLoop();
  }

  /** Use the Canvas 2D sky when the shared WebGL backdrop is unavailable. */
  setFallbackBackdrop(active: boolean): void {
    if (this.fallbackBackdrop === active) return;
    this.fallbackBackdrop = active;
    if (this.active) this.draw();
  }

  setRunning(running: boolean): void {
    this.running = running;
    if (running) this.lastFrameTime = null;
    this.updateLoop();
  }

  /** Switch the time scale without jumping to a different orbital phase. */
  setTimeMode(mode: TimeMode): void {
    this.timeMode = mode;
  }

  isRunning(): boolean {
    return this.running;
  }

  /** Exposed for the browser test hook; advances only while the lab renders. */
  debugBackdropTime(): number {
    return this.starTime;
  }

  dispose(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    this.resizeObserver?.disconnect();
    this.canvas?.remove();
    this.canvas = null;
    this.ctx = null;
  }

  private readonly onResize = (): void => {
    this.resize();
  };

  private resize(): void {
    if (this.destroyed || !this.canvas) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.draw();
  }

  private updateLoop(): void {
    if (this.active && this.running) {
      if (this.rafId === null) {
        this.lastFrameTime = null;
        this.rafId = requestAnimationFrame(this.tick);
      }
    } else {
      this.stopLoop();
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (now: number): void => {
    this.rafId = null;
    if (this.destroyed || !this.active || !this.running) return;
    const dt =
      this.lastFrameTime === null
        ? 0
        : Math.min((now - this.lastFrameTime) / 1000, 0.1);
    this.lastFrameTime = now;
    this.starTime += dt;
    const angularSpeed =
      this.timeMode === 'real'
        ? realMeanAnomalyPerSecond(this.aAu)
        : meanAnomalyPerSecond(this.aAu);
    this.meanAnomaly = normalizeMeanAnomaly(
      this.meanAnomaly + dt * angularSpeed,
    );
    this.readoutAccumulator += dt;
    if (this.readoutAccumulator >= 0.08) {
      this.readoutAccumulator = 0;
      this.emitReadout();
    }
    this.draw();
    this.rafId = requestAnimationFrame(this.tick);
  };

  private currentState(): OrbitState {
    return orbitStateFromMeanAnomaly(this.aAu, this.eccentricity, this.meanAnomaly);
  }

  private emitReadout(): void {
    const state = this.currentState();
    this.options.onReadout?.({
      distanceAu: state.distanceAu,
      speedKmS: state.speedKmS,
      meanAnomalyRad: state.meanAnomalyRad,
    });
  }

  private draw(): void {
    if (this.destroyed || !this.ctx || !this.canvas || !this.active) return;
    const ctx = this.ctx;
    const { width, height, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (this.fallbackBackdrop) {
      this.backdrop.draw(ctx, width, height, this.starTime);
    }

    const safe = getSafeCanvasArea(width, height, this.options.panelId, this.options.modeNavId);
    const state = this.currentState();
    const a = this.aAu;
    const e = this.eccentricity;
    const b = a * Math.sqrt(1 - e * e);
    const scale = Math.max(
      1,
      Math.min(
        (safe.width * 0.8) / (2 * a),
        (safe.height * 0.8) / (2 * b),
      ),
    );
    const centerX = safe.centerX;
    const centerY = safe.centerY;
    const sunX = centerX + a * e * scale;
    const sunY = centerY;
    const planetX = sunX + state.xAu * scale;
    const planetY = sunY - state.yAu * scale;
    const perihelionX = centerX + a * scale;
    const aphelionX = centerX - a * scale;
    const smallSide = Math.min(safe.width, safe.height);
    const planetRadius = Math.max(6, Math.min(11, smallSide * 0.016));
    const sunRadius = Math.max(8, Math.min(16, smallSide * 0.022));

    if (this.showSectors) {
      this.drawSector(ctx, 0, 'rgba(255, 197, 107, 0.13)', 'rgba(255, 197, 107, 0.32)', sunX, sunY, scale);
      this.drawSector(ctx, Math.PI, 'rgba(143, 227, 255, 0.11)', 'rgba(143, 227, 255, 0.3)', sunX, sunY, scale);
      drawCaption(
        ctx,
        t('orbit.equalArea'),
        safe.left + 4,
        safe.top + 14,
        { fontSize: 10.5 },
      );
    }

    // Orbit ellipse with a soft glow in the selected planet's accent color.
    ctx.save();
    ctx.strokeStyle = this.withAlpha(this.accent, 0.68);
    ctx.lineWidth = 1.6;
    ctx.shadowColor = this.accent;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, a * scale, b * scale, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Radius vector from the Sun to the planet.
    ctx.save();
    ctx.strokeStyle = 'rgba(184, 206, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(planetX, planetY);
    ctx.stroke();
    ctx.restore();

    this.drawSun(ctx, sunX, sunY, sunRadius);
    this.drawMarkers(
      ctx,
      perihelionX,
      aphelionX,
      sunY,
      state,
      safe.left,
      safe.right,
    );

    // Velocity vector: tangent in the direction of increasing mean anomaly.
    const next = orbitStateFromMeanAnomaly(a, e, this.meanAnomaly + 0.002);
    const dx = (next.xAu - state.xAu) * scale;
    const dy = -(next.yAu - state.yAu) * scale;
    const length = Math.hypot(dx, dy) || 1;
    const arrowLength = Math.max(22, Math.min(78, state.speedKmS * 1.45));
    const arrowStartX = planetX + (dx / length) * (planetRadius + 5);
    const arrowStartY = planetY + (dy / length) * (planetRadius + 5);
    const arrowEndX = arrowStartX + (dx / length) * arrowLength;
    const arrowEndY = arrowStartY + (dy / length) * arrowLength;
    this.drawArrow(ctx, arrowStartX, arrowStartY, arrowEndX, arrowEndY, '#b9e3ff');
    drawCaption(
      ctx,
      'v',
      arrowEndX + (dx / length) * 9,
      arrowEndY + (dy / length) * 9,
      { color: 'rgba(185, 227, 255, 0.92)', align: 'center', fontSize: 11, weight: 700 },
    );

    drawSphereDisc(ctx, planetX, planetY, planetRadius, {
      image: this.textureFile ? this.images.get(this.textureFile) ?? null : null,
      accent: this.accent,
      glow: true,
    });

    // A small scale bar keeps the compressed drawing honest about units.
    this.drawScaleBar(ctx, scale, safe.left + 12, safe.bottom - 20, safe.width * 0.22);
  }

  private drawSector(
    ctx: CanvasRenderingContext2D,
    centerMeanAnomaly: number,
    fill: string,
    stroke: string,
    sunX: number,
    sunY: number,
    scale: number,
  ): void {
    const points = equalAreaSectorPoints(
      this.aAu,
      this.eccentricity,
      centerMeanAnomaly,
      0.1,
      96,
    );
    ctx.save();
    ctx.beginPath();
    points.forEach((point, index) => {
      const x = sunX + point.xAu * scale;
      const y = sunY - point.yAu * scale;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  private drawSun(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
  ): void {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 5.2);
    halo.addColorStop(0, 'rgba(255, 246, 214, 0.9)');
    halo.addColorStop(0.18, 'rgba(255, 198, 104, 0.56)');
    halo.addColorStop(0.52, 'rgba(255, 150, 55, 0.16)');
    halo.addColorStop(1, 'rgba(255, 130, 40, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 5.2, 0, TAU);
    ctx.fill();
    const core = ctx.createRadialGradient(
      x - radius * 0.3,
      y - radius * 0.3,
      radius * 0.08,
      x,
      y,
      radius,
    );
    core.addColorStop(0, '#fffdf0');
    core.addColorStop(0.45, '#ffd27d');
    core.addColorStop(1, '#e58c25');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  private drawMarkers(
    ctx: CanvasRenderingContext2D,
    perihelionX: number,
    aphelionX: number,
    sunY: number,
    state: OrbitState,
    clampLeft: number,
    clampRight: number,
  ): void {
    ctx.save();
    ctx.fillStyle = '#ffc56b';
    ctx.beginPath();
    ctx.arc(perihelionX, sunY, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8fe3ff';
    ctx.beginPath();
    ctx.arc(aphelionX, sunY, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    drawLabelPill(
      ctx,
      t('orbit.perihelionLabel', { value: formatFixed(state.perihelionAu, 2) }),
      perihelionX,
      sunY - 30,
      { clampLeft, clampRight, accent: '#ffc56b', fontSize: 10.5 },
    );
    drawLabelPill(
      ctx,
      t('orbit.aphelionLabel', { value: formatFixed(state.aphelionAu, 2) }),
      aphelionX,
      sunY - 30,
      { clampLeft, clampRight, accent: '#8fe3ff', fontSize: 10.5 },
    );
  }

  private drawArrow(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
  ): void {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(angle - 0.42), y2 - 9 * Math.sin(angle - 0.42));
    ctx.lineTo(x2 - 9 * Math.cos(angle + 0.42), y2 - 9 * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawScaleBar(
    ctx: CanvasRenderingContext2D,
    scale: number,
    x: number,
    y: number,
    maxWidth: number,
  ): void {
    const candidates = [1, 0.5, 0.2, 0.1, 0.05];
    const chosen = candidates.find((au) => au * scale <= maxWidth) ?? 0.05;
    const length = chosen * scale;
    if (length < 8) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(199, 216, 246, 0.66)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x, y + 4);
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
    ctx.moveTo(x + length, y - 4);
    ctx.lineTo(x + length, y + 4);
    ctx.stroke();
    ctx.restore();
    drawCaption(ctx, `${formatCompact(chosen, 2)} ${t('unit.au')}`, x + length + 7, y, {
      color: 'rgba(199, 216, 246, 0.8)',
      fontSize: 10.5,
    });
  }

  private withAlpha(hex: string, alpha: number): string {
    const value = hex.replace('#', '');
    if (value.length !== 6) return hex;
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
