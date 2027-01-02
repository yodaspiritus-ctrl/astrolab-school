import {
  MOON_CYCLE_SECONDS,
  SYNODIC_MONTH_DAYS,
  moonPhaseForDay,
  normalizeMoonDay,
  type MoonPhaseInfo,
} from '../domain/moonPhases';
import { realMoonPhaseDaysPerSecond, type TimeMode } from '../domain/time';
import { getLocale } from '../i18n/locale';
import { t } from '../i18n/translate';
import {
  CanvasBackdrop,
  drawCaption,
  drawLabelPill,
  drawSphereDisc,
  getSafeCanvasArea,
  loadTextureImage,
} from './canvasSupport';

const TAU = Math.PI * 2;

interface MoonPhasesOptions {
  panelId: string;
  modeNavId: string;
  onDayChange?: (day: number) => void;
}

/**
 * Canvas 2D lunar-phase lab. The main diagram looks down on the Earth–Moon
 * system from above the north pole, with sunlight arriving from the left.
 * An inset shows the resulting phase as seen by an observer on Earth.
 */
export class MoonPhases {
  private readonly container: HTMLElement;
  private readonly options: MoonPhasesOptions;
  private readonly backdrop = new CanvasBackdrop(781, 200);
  private fallbackBackdrop = false;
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
  private day = 0;
  private earthImage: HTMLImageElement | null = null;
  private moonImage: HTMLImageElement | null = null;
  private emitAccumulator = 0;
  private starTime = 0;

  constructor(container: HTMLElement, options: MoonPhasesOptions) {
    this.container = container;
    this.options = options;
  }

  async init(): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas moon-lab-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      t('moon.aria'),
    );
    canvas.hidden = true;
    this.container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available for the Moon lab');
    this.canvas = canvas;
    this.ctx = ctx;
    [this.earthImage, this.moonImage] = await Promise.all([
      loadTextureImage('earth.jpg'),
      loadTextureImage('moon.jpg'),
    ]);
    window.addEventListener('resize', this.onResize);
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
    this.resize();
  }

  getDay(): number {
    return this.day;
  }

  setDay(day: number): void {
    this.day = normalizeMoonDay(day);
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

  /** Switch the time scale without jumping to a different lunar day. */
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
    const daysPerSecond =
      this.timeMode === 'real'
        ? realMoonPhaseDaysPerSecond()
        : SYNODIC_MONTH_DAYS / MOON_CYCLE_SECONDS;
    this.day = normalizeMoonDay(this.day + dt * daysPerSecond);
    this.emitAccumulator += dt;
    if (this.emitAccumulator >= 0.08) {
      this.emitAccumulator = 0;
      this.options.onDayChange?.(this.day);
    }
    this.draw();
    this.rafId = requestAnimationFrame(this.tick);
  };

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
    const phase = moonPhaseForDay(this.day, getLocale());
    const wide = safe.width >= 620;
    const insetRadius = Math.max(
      34,
      Math.min(wide ? 62 : 40, Math.min(safe.width, safe.height) * 0.105),
    );
    const insetCenterX = safe.right - insetRadius - 8;
    const insetCenterY = safe.top + 42 + insetRadius;
    const orbitCenterX = safe.centerX - (wide ? insetRadius * 1.25 : safe.width * 0.045);
    const orbitCenterY = safe.top + safe.height * (wide ? 0.55 : 0.57);
    const orbitRadius = Math.max(
      60,
      Math.min(safe.width * 0.28, safe.height * 0.31),
    );
    const earthRadius = Math.min(46, Math.max(22, orbitRadius * 0.17));
    const moonRadius = earthRadius * 0.42;

    this.drawSunlight(ctx, safe, orbitCenterX, orbitCenterY, orbitRadius);

    ctx.save();
    ctx.strokeStyle = 'rgba(160, 197, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.arc(orbitCenterX, orbitCenterY, orbitRadius, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Moon position: new moon toward the Sun (left), counterclockwise orbit.
    const moonAngle = Math.PI + phase.phaseAngleRad;
    const moonX = orbitCenterX + orbitRadius * Math.cos(moonAngle);
    const moonY = orbitCenterY - orbitRadius * Math.sin(moonAngle);

    ctx.save();
    ctx.strokeStyle = 'rgba(176, 198, 238, 0.24)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(orbitCenterX, orbitCenterY);
    ctx.lineTo(moonX, moonY);
    ctx.stroke();
    ctx.restore();

    this.drawEarth(ctx, orbitCenterX, orbitCenterY, earthRadius);
    this.drawMoonInSpace(ctx, moonX, moonY, moonRadius);

    drawLabelPill(
      ctx,
      t('moon.earthLabel'),
      orbitCenterX,
      orbitCenterY + earthRadius + 22,
      { accent: '#63b3ff', clampLeft: safe.left, clampRight: safe.right },
    );
    const dx = moonX - orbitCenterX;
    const dy = moonY - orbitCenterY;
    const length = Math.hypot(dx, dy) || 1;
    drawLabelPill(
      ctx,
      t('moon.moonLabel'),
      moonX + (dx / length) * (moonRadius + 24),
      moonY + (dy / length) * (moonRadius + 20),
      { accent: '#d8d7dd', clampLeft: safe.left, clampRight: safe.right, fontSize: 10.5 },
    );

    this.drawEarthViewInset(
      ctx,
      insetCenterX,
      insetCenterY,
      insetRadius,
      phase,
      safe.top,
      safe.right,
    );

    drawCaption(ctx, t('moon.sunlight'), safe.left + 6, safe.top + 14, {
      color: 'rgba(255, 201, 127, 0.86)',
      fontSize: 11,
      weight: 600,
    });
    drawCaption(
      ctx,
      t('moon.topView'),
      safe.left + 4,
      safe.bottom - 12,
      { fontSize: 10 },
    );
  }

  private drawSunlight(
    ctx: CanvasRenderingContext2D,
    safe: { left: number; right: number },
    orbitCenterX: number,
    centerY: number,
    orbitRadius: number,
  ): void {
    // Three warm, fading arrows are an explanatory label for sunlight, not
    // physical objects. They travel from the left toward Earth and stop before
    // the planet so they read as rays rather than horizontal stripes.
    const startX = safe.left + 8;
    const endX = Math.min(safe.right - 24, orbitCenterX - orbitRadius * 0.28);
    if (endX <= startX + 24) return;

    const glowX = safe.left + 18;
    const glow = ctx.createRadialGradient(
      glowX,
      centerY,
      0,
      glowX,
      centerY,
      orbitRadius * 0.9,
    );
    glow.addColorStop(0, 'rgba(255, 205, 120, 0.2)');
    glow.addColorStop(0.45, 'rgba(255, 160, 70, 0.07)');
    glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(glowX, centerY, orbitRadius * 0.9, 0, TAU);
    ctx.fill();

    const offsets = [-0.52, 0, 0.52];
    ctx.save();
    ctx.fillStyle = 'rgba(255, 205, 120, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (const offset of offsets) {
      const y = centerY + offset * orbitRadius;
      const gradient = ctx.createLinearGradient(startX, y, endX, y);
      gradient.addColorStop(0, 'rgba(255, 205, 120, 0.4)');
      gradient.addColorStop(0.62, 'rgba(255, 205, 120, 0.17)');
      gradient.addColorStop(1, 'rgba(255, 205, 120, 0.03)');
      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX - 10, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(endX, y);
      ctx.lineTo(endX - 11, y - 4.5);
      ctx.lineTo(endX - 11, y + 4.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEarth(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
  ): void {
    drawSphereDisc(ctx, x, y, radius, {
      image: this.earthImage,
      accent: '#63b3ff',
      glow: true,
      shadow: 0,
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.clip();
    const shadow = ctx.createLinearGradient(x, y, x + radius, y);
    shadow.addColorStop(0, 'rgba(2, 5, 14, 0)');
    shadow.addColorStop(0.35, 'rgba(2, 5, 14, 0.12)');
    shadow.addColorStop(1, 'rgba(2, 5, 14, 0.9)');
    ctx.fillStyle = shadow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  private drawMoonInSpace(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
  ): void {
    drawSphereDisc(ctx, x, y, radius, {
      image: this.moonImage,
      accent: '#d8d7dd',
      glow: false,
      shadow: 0,
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.clip();
    // Sunlight arrives from the left: the right half is the night side.
    const shadow = ctx.createLinearGradient(x, y, x + radius, y);
    shadow.addColorStop(0, 'rgba(2, 5, 14, 0)');
    shadow.addColorStop(0.45, 'rgba(2, 5, 14, 0.16)');
    shadow.addColorStop(1, 'rgba(2, 5, 14, 0.9)');
    ctx.fillStyle = shadow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  private drawEarthViewInset(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    phase: MoonPhaseInfo,
    safeTop: number,
    safeRight: number,
  ): void {
    drawCaption(ctx, t('moon.earthView'), x, safeTop + 10, {
      align: 'center',
      fontSize: 10.5,
      weight: 600,
      color: 'rgba(191, 208, 240, 0.86)',
    });
    ctx.save();
    ctx.fillStyle = 'rgba(5, 10, 23, 0.72)';
    ctx.strokeStyle = 'rgba(167, 195, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius + 14, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    this.drawPhaseDisc(ctx, x, y, radius, phase);
    drawCaption(ctx, phase.phaseName, Math.min(x, safeRight - 10), y + radius + 25, {
      align: 'center',
      fontSize: 10.5,
      weight: 600,
      color: 'rgba(223, 233, 252, 0.9)',
    });
  }

  /**
   * Draw the Moon's phase as seen from Earth. The lit shape is bounded by
   * the limb on the Sun-facing side and the elliptical terminator, whose
   * horizontal radius is r·cos(phase angle). Mirroring gives waning phases.
   */
  private drawPhaseDisc(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    phase: MoonPhaseInfo,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = '#0b1224';
    ctx.fill();
    ctx.clip();

    const cosA = Math.cos(phase.phaseAngleRad);
    const waxing = phase.isWaxing;
    const points: Array<[number, number]> = [];
    const limbSteps = 32;
    const terminatorSteps = 32;
    for (let index = 0; index <= limbSteps; index += 1) {
      const theta = -Math.PI / 2 + (Math.PI * index) / limbSteps;
      const px = radius * Math.cos(theta) * (waxing ? 1 : -1);
      const py = radius * Math.sin(theta);
      points.push([x + px, y + py]);
    }
    for (let index = 1; index < terminatorSteps; index += 1) {
      const t = (Math.PI * index) / terminatorSteps;
      const px = radius * cosA * Math.sin(t) * (waxing ? 1 : -1);
      const py = radius * Math.cos(t);
      points.push([x + px, y + py]);
    }

    ctx.save();
    ctx.beginPath();
    points.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.clip();
    if (this.moonImage) {
      const image = this.moonImage;
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      ctx.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        x - radius,
        y - radius,
        radius * 2,
        radius * 2,
      );
    } else {
      const gradient = ctx.createRadialGradient(
        x - radius * 0.3,
        y - radius * 0.35,
        radius * 0.1,
        x,
        y,
        radius,
      );
      gradient.addColorStop(0, '#fffdf3');
      gradient.addColorStop(0.6, '#d8d3c8');
      gradient.addColorStop(1, '#9e9b93');
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
