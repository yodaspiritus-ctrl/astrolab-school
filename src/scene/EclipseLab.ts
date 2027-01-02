import {
  MOON_ORBIT_INCLINATION_DEG,
  isEclipseSeason,
  lunarEclipseAt,
  solarEclipseAt,
  type EclipseKind,
} from '../domain/eclipses';
import type { TimeMode } from '../domain/time';
import { getLocale } from '../i18n/locale';
import { formatFixed, t } from '../i18n/translate';
import {
  CanvasBackdrop,
  drawCaption,
  drawLabelPill,
  drawSphereDisc,
  getSafeCanvasArea,
  loadTextureImage,
} from './canvasSupport';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export type EclipsesKind = 'solar' | 'lunar';

export interface EclipseReadout {
  kind: EclipsesKind;
  eventKind: EclipseKind;
  coveragePercent: number;
  nodePhaseDeg: number;
  nodeAligned: boolean;
  season: boolean;
  description: string;
}

interface EclipseLabOptions {
  panelId: string;
  modeNavId: string;
  onReadout?: (readout: EclipseReadout) => void;
}

interface SceneLayout {
  earthX: number;
  earthY: number;
  earthRadius: number;
  moonRadius: number;
  sunX: number;
  sunY: number;
  sunRadius: number;
  /** Half-width and half-height of the node-line frame for the inclined orbit. */
  frameHalfWidth: number;
  frameHalfHeight: number;
}

/**
 * Canvas 2D eclipse lab. The main view is a schematic top view from above the
 * Earth's north pole: sunlight arrives from the left, Earth sits at the center
 * and the Moon is shown at new moon (solar case) or full moon (lunar case).
 *
 * The key comparison is the node-line angle. The Moon's orbit is inclined to
 * the ecliptic by `inclinationDeg`; its two nodes are where the orbit crosses
 * the ecliptic plane, and an eclipse is possible only when the node line lies
 * close to the Sun–Earth line. The drawing encodes that by rotating the node
 * line, the inclined-orbit frame and the Moon's offset `R·sin(i)·sin(angle)`
 * together. At inclination 0 the orbital plane is the ecliptic itself, so the
 * node line no longer matters and eclipses can occur every month.
 */
export class EclipseLab {
  private readonly container: HTMLElement;
  private readonly options: EclipseLabOptions;
  private readonly backdrop = new CanvasBackdrop(1337, 215);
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
  private kind: EclipsesKind = 'solar';
  private nodePhaseDeg = 0;
  private inclinationDeg = MOON_ORBIT_INCLINATION_DEG;
  private earthImage: HTMLImageElement | null = null;
  private moonImage: HTMLImageElement | null = null;
  private sunImage: HTMLImageElement | null = null;
  private starTime = 0;
  private drawAccumulator = 0;

  constructor(container: HTMLElement, options: EclipseLabOptions) {
    this.container = container;
    this.options = options;
  }

  async init(): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas eclipse-lab-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      t('eclipse.aria'),
    );
    canvas.hidden = true;
    this.container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available for the eclipse lab');
    this.canvas = canvas;
    this.ctx = ctx;
    [this.earthImage, this.moonImage, this.sunImage] = await Promise.all([
      loadTextureImage('earth.jpg'),
      loadTextureImage('moon.jpg'),
      loadTextureImage('sun.jpg'),
    ]);
    window.addEventListener('resize', this.onResize);
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
    this.resize();
    this.emitReadout();
  }

  setKind(kind: EclipsesKind): void {
    this.kind = kind;
    this.draw();
    this.emitReadout();
  }

  setNodePhaseDegrees(degrees: number): void {
    this.nodePhaseDeg = degrees;
    this.draw();
    this.emitReadout();
  }

  setInclinationDegrees(degrees: number): void {
    this.inclinationDeg = degrees;
    this.draw();
    this.emitReadout();
  }

  /**
   * The eclipse geometry is static; the continuous loop only advances the
   * twinkling sky. Pausing motion stops that loop.
   */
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

  /** Time scale does not change the static eclipse geometry. */
  setTimeMode(mode: TimeMode): void {
    void mode;
  }

  isRunning(): boolean {
    return this.running;
  }

  /** Exposed for the browser test hook; advances only while the lab renders. */
  debugBackdropTime(): number {
    return this.starTime;
  }

  refreshLayout(): void {
    this.resize();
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
    this.drawAccumulator += dt;
    // The eclipse geometry itself is static, so the sky can run at a calmer
    // 30 fps without making the twinkle look stepped.
    if (this.drawAccumulator >= 1 / 30) {
      this.drawAccumulator = 0;
      this.draw();
    }
    this.rafId = requestAnimationFrame(this.tick);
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

  private geometryFor(kind: EclipsesKind) {
    const nodePhaseRad = this.nodePhaseDeg * DEG;
    const locale = getLocale();
    return {
      nodePhaseRad,
      solar: solarEclipseAt(nodePhaseRad, this.inclinationDeg, undefined, locale),
      lunar: lunarEclipseAt(nodePhaseRad, this.inclinationDeg, locale),
      kind,
    };
  }

  private emitReadout(): void {
    const { solar, lunar, nodePhaseRad } = this.geometryFor(this.kind);
    const result = this.kind === 'solar' ? solar : lunar;
    const coverage = this.kind === 'solar' ? solar.coverageFraction : lunar.umbraCoverageFraction;
    this.options.onReadout?.({
      kind: this.kind,
      eventKind: result.kind,
      coveragePercent: Math.round(coverage * 100),
      nodePhaseDeg: this.nodePhaseDeg,
      nodeAligned: result.kind !== 'none',
      season: isEclipseSeason(nodePhaseRad, this.kind === 'lunar'),
      description: result.description,
    });
  }

  private layout(safe: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
  }): SceneLayout {
    const compact = safe.width < 600;
    const minDim = Math.min(safe.width, safe.height);
    const sunRadius = Math.max(26, Math.min(62, minDim * 0.2));
    // Earth sits right of the Sun. Leave enough room for the Sun on the left
    // and the Moon + rotated node frame on the right.
    const earthX = safe.left + (compact ? safe.width * 0.54 : safe.width * 0.47);
    const earthY = safe.centerY;
    const earthRadius = Math.max(15, Math.min(35, minDim * 0.07));
    const moonRadius = Math.max(9, Math.min(20, minDim * 0.045));
    // Keep the node frame inside the unobstructed area: the Moon at the far
    // side (lunar case) is the rightmost point and must not run off-screen.
    const availableRight = safe.right - earthX - 16;
    const frameHalfWidth = Math.max(
      58,
      Math.min(compact ? safe.width * 0.3 : safe.width * 0.25, availableRight, 250),
    );
    const frameHalfHeight = Math.max(44, Math.min(safe.height * 0.29, frameHalfWidth * 0.68));
    return {
      earthX,
      earthY,
      earthRadius,
      moonRadius,
      sunX: safe.left + sunRadius,
      sunY: earthY,
      sunRadius,
      frameHalfWidth,
      frameHalfHeight,
    };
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
    const compact = safe.width < 600;
    const layout = this.layout(safe);
    const { earthX, earthY, earthRadius, moonRadius, sunX, sunY, sunRadius } = layout;
    const { nodePhaseRad, solar, lunar } = this.geometryFor(this.kind);
    const result = this.kind === 'solar' ? solar : lunar;
    const isSolar = this.kind === 'solar';
    const inclinationRad = this.inclinationDeg * DEG;
    const sinI = Math.abs(Math.sin(inclinationRad));

    // The ecliptic (Sun–Earth line) is horizontal in this top view.
    this.drawSunlight(ctx, safe.left, safe.right, earthY, layout.frameHalfHeight);

    // Sun with a warm halo.
    const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius * 2.7);
    halo.addColorStop(0, 'rgba(255, 246, 214, 0.86)');
    halo.addColorStop(0.3, 'rgba(255, 196, 104, 0.36)');
    halo.addColorStop(0.65, 'rgba(255, 150, 55, 0.1)');
    halo.addColorStop(1, 'rgba(255, 130, 40, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius * 2.7, 0, TAU);
    ctx.fill();
    drawSphereDisc(ctx, sunX, sunY, sunRadius, {
      image: this.sunImage,
      accent: '#ffb24a',
      glow: false,
      shadow: 0.06,
    });

    // Ecliptic plane line.
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 190, 245, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(sunX + sunRadius * 2.9, earthY);
    ctx.lineTo(safe.right - 8, earthY);
    ctx.stroke();
    ctx.restore();

    // Moon position in the node-line frame: at syzygy it is the point of the
    // lunar orbit closest to the Sun (new moon) or farthest from it (full).
    // In an inclined, rotated orbit that point is displaced from the Sun–Earth
    // line by R * sin(i) * sin(nodePhase) in projected height.
    const cosPh = Math.cos(nodePhaseRad);
    const sinPh = Math.sin(nodePhaseRad);
    const frameRx = layout.frameHalfWidth;
    const moonOffset = sinPh * frameRx * sinI;
    const moonX =
      earthX + (isSolar ? -Math.abs(cosPh) : -cosPh) * frameRx;
    // The formula above keeps the Moon on the near side for solar, far side
    // for lunar; when the nodes rotate, the orbit point slides off the line.
    const mY = earthY - moonOffset; // upward off the ecliptic by the tilt

    this.drawOrbitFrame(ctx, earthX, earthY, layout, nodePhaseRad, inclinationRad);

    // Shadow cones at syzygy.
    if (isSolar) {
      this.drawSolarCones(ctx, sunX, sunY, sunRadius, earthX, earthY, moonX, mY, moonRadius, result.kind);
    } else {
      this.drawLunarCones(ctx, earthX, earthY, earthRadius, moonX, mY, moonRadius, result.kind);
    }

    this.drawEarth(ctx, earthX, earthY, earthRadius, sunX);
    this.drawMoon(ctx, moonX, mY, moonRadius, result.kind, isSolar);
    this.drawSunEarthLine(ctx, earthX, earthY, moonX, mY, isSolar);
    this.drawLabels(ctx, safe, layout, result.kind, compact);

    drawCaption(
      ctx,
      t('eclipse.topViewPhase', {
        phase: t(isSolar ? 'eclipse.phase.newMoon' : 'eclipse.phase.fullMoon'),
      }),
      safe.left + 6,
      safe.bottom - 10,
      { fontSize: 10 },
    );
  }

  private drawSunlight(
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    centerY: number,
    height: number,
  ): void {
    const startX = left + 3;
    const endX = right - 14;
    if (endX <= startX + 24) return;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 205, 120, 0.24)';
    ctx.lineCap = 'round';
    for (const offset of [-0.72, 0, 0.72]) {
      const y = centerY + offset * height * 0.9;
      const gradient = ctx.createLinearGradient(startX, y, endX, y);
      gradient.addColorStop(0, 'rgba(255, 206, 120, 0.3)');
      gradient.addColorStop(0.72, 'rgba(255, 198, 106, 0.13)');
      gradient.addColorStop(1, 'rgba(255, 190, 90, 0.025)');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX - 8, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(endX, y);
      ctx.lineTo(endX - 9, y - 4);
      ctx.lineTo(endX - 9, y + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draw the inclined lunar orbit as an ellipse rotated to the node-line
   * angle. Its vertical semi-axis is R·sin(i) relative to the frame below;
   * at inclination 0 this becomes a horizontal line, the ecliptic itself.
   */
  private drawOrbitFrame(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    layout: SceneLayout,
    nodePhaseRad: number,
    inclinationRad: number,
  ): void {
    const R = layout.frameHalfWidth;
    const sinI = Math.abs(Math.sin(inclinationRad));
    const projectedHeight = Math.max(1.5, R * sinI);
    // Node line: passes through Earth at the node-phase angle.
    const dirX = Math.cos(nodePhaseRad);
    const dirY = -Math.sin(nodePhaseRad);
    const nodeA = { x: cx + R * dirX, y: cy + R * dirY };
    const nodeB = { x: cx - R * dirX, y: cy - R * dirY };

    ctx.save();
    // Rotate around Earth so the ellipse's major axis follows the node line.
    ctx.translate(cx, cy);
    ctx.rotate(nodePhaseRad);
    ctx.strokeStyle = 'rgba(175, 203, 255, 0.36)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(0, 0, R, projectedHeight, 0, 0, TAU);
    ctx.stroke();
    // The ecliptic reference line inside the frame.
    ctx.strokeStyle = 'rgba(133, 160, 215, 0.16)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(-R * 1.24, 0);
    ctx.lineTo(R * 1.24, 0);
    ctx.stroke();
    ctx.restore();

    // Amber node line on top of the orbit.
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 197, 107, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();
    for (const node of [nodeA, nodeB]) {
      ctx.fillStyle = '#ffc56b';
      ctx.beginPath();
      ctx.arc(node.x, node.y, 3.8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#081226';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    // Legend chip for the amber node line at the frame edge.
    if (layout.frameHalfWidth > 120) {
      drawCaption(ctx, t('eclipse.legend.node'), nodeB.x - 6, nodeB.y + 16, {
        color: 'rgba(255, 197, 107, 0.85)',
        fontSize: 9.5,
        align: 'center',
      });
    }
  }

  private drawLunarCones(
    ctx: CanvasRenderingContext2D,
    earthX: number,
    earthY: number,
    earthRadius: number,
    moonX: number,
    moonY: number,
    moonRadius: number,
    eventKind: EclipseKind,
  ): void {
    // Earth's umbra: a dark cone narrowing to a point behind Earth.
    const coneTip = earthX + 190;
    const spread = 34;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.84)';
    ctx.beginPath();
    ctx.moveTo(earthX + earthRadius * 0.9, earthY - earthRadius * 0.78);
    ctx.lineTo(coneTip, earthY - 8);
    ctx.lineTo(coneTip, earthY + 8);
    ctx.lineTo(earthX + earthRadius * 0.9, earthY + earthRadius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(145, 174, 238, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Penumbra: lighter outer cone.
    ctx.fillStyle = 'rgba(110, 135, 190, 0.1)';
    ctx.beginPath();
    ctx.moveTo(earthX + earthRadius * 0.9, earthY - earthRadius * 0.78);
    ctx.lineTo(coneTip + 60, earthY - earthRadius - spread - 10);
    ctx.lineTo(coneTip + 60, earthY + earthRadius + spread + 10);
    ctx.lineTo(earthX + earthRadius * 0.9, earthY + earthRadius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (eventKind === 'total') {
      const glow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonRadius * 2.5);
      glow.addColorStop(0, 'rgba(255, 110, 58, 0.36)');
      glow.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonRadius * 2.5, 0, TAU);
      ctx.fill();
    }
  }

  private drawSolarCones(
    ctx: CanvasRenderingContext2D,
    sunX: number,
    sunY: number,
    sunRadius: number,
    earthX: number,
    earthY: number,
    moonX: number,
    moonY: number,
    moonRadius: number,
    eventKind: EclipseKind,
  ): void {
    // Penumbra reaches the Moon along the outer Sun–Moon tangents.
    const shadowLength = Math.max(earthX - moonX, 150);
    const tipX = moonX + shadowLength * 1.12;
    ctx.save();
    ctx.fillStyle = 'rgba(104, 130, 190, 0.13)';
    ctx.beginPath();
    ctx.moveTo(sunX, sunY - sunRadius);
    ctx.lineTo(moonX + shadowLength * 0.9, moonY - moonRadius - 40);
    ctx.lineTo(moonX + shadowLength * 0.9, moonY + moonRadius + 40);
    ctx.lineTo(sunX, sunY + sunRadius);
    ctx.closePath();
    ctx.fill();

    // Umbra: narrow dark cone behind the Moon.
    ctx.fillStyle = eventKind === 'none' ? 'rgba(4, 7, 16, 0.45)' : 'rgba(4, 7, 16, 0.86)';
    ctx.beginPath();
    ctx.moveTo(moonX, moonY - moonRadius);
    ctx.lineTo(tipX, moonY);
    ctx.lineTo(moonX, moonY + moonRadius);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 177, 240, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Antumbra beyond the cone tip for an annular eclipse.
    if (eventKind === 'annular' || eventKind === 'partial') {
      ctx.fillStyle = 'rgba(255, 204, 132, 0.08)';
      ctx.beginPath();
      ctx.moveTo(tipX, moonY);
      ctx.lineTo(tipX + 34, moonY - moonRadius - 13);
      ctx.lineTo(tipX + 34, moonY + moonRadius + 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    void sunRadius;
    ctx.save();
    // Shadow cast on Earth's surface for a partial alignment.
    if (eventKind !== 'none') {
      const g = ctx.createRadialGradient(moonX + (earthX - moonX) * 0.72, earthY, 0, moonX + (earthX - moonX) * 0.72, earthY, moonRadius * 2.6);
      g.addColorStop(0, 'rgba(2, 4, 10, 0.62)');
      g.addColorStop(1, 'rgba(2, 4, 10, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(moonX + (earthX - moonX) * 0.72, earthY, moonRadius * 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.restore();
    // A small callout label near the cone.
    drawCaption(ctx, t('eclipse.umbraLower'), tipX - 8, moonY - moonRadius - 8, {
      color: 'rgba(177, 193, 229, 0.68)',
      fontSize: 9.5,
      align: 'right',
    });
    void sunY;
  }

  private drawEarth(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    sunX: number,
  ): void {
    const rim = ctx.createRadialGradient(x, y, radius * 0.9, x, y, radius * 1.65);
    rim.addColorStop(0, 'rgba(83, 170, 255, 0.32)');
    rim.addColorStop(1, 'rgba(83, 170, 255, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.65, 0, TAU);
    ctx.fill();
    drawSphereDisc(ctx, x, y, radius, {
      image: this.earthImage,
      accent: '#63b3ff',
      glow: false,
      shadow: 0.18,
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.clip();
    const light = ctx.createLinearGradient(x - radius, y, x + radius, y);
    light.addColorStop(0, 'rgba(255, 250, 225, 0.24)');
    light.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    light.addColorStop(1, 'rgba(0, 2, 12, 0.36)');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
    void sunX;
  }

  private drawMoon(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    eventKind: EclipseKind,
    isSolar: boolean,
  ): void {
    drawSphereDisc(ctx, x, y, radius, {
      image: this.moonImage,
      accent: '#d8d7dd',
      glow: !isSolar && eventKind !== 'none',
      shadow: 0.16,
    });
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.clip();
    if (isSolar && eventKind !== 'none') {
      const dark = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 1, x, y, radius);
      dark.addColorStop(0, 'rgba(3, 5, 12, 0.84)');
      dark.addColorStop(1, 'rgba(3, 5, 12, 0.97)');
      ctx.fillStyle = dark;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    } else {
      const light = ctx.createLinearGradient(x - radius, y, x + radius, y);
      light.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      light.addColorStop(0.45, 'rgba(255, 255, 255, 0.01)');
      light.addColorStop(1, 'rgba(0, 2, 10, 0.52)');
      ctx.fillStyle = light;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      if (!isSolar && eventKind !== 'none') {
        const tint = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
        if (eventKind === 'total') {
          tint.addColorStop(0, 'rgba(255, 105, 52, 0.58)');
          tint.addColorStop(1, 'rgba(255, 80, 36, 0.04)');
        } else {
          tint.addColorStop(0, 'rgba(255, 210, 160, 0.22)');
          tint.addColorStop(1, 'rgba(255, 180, 110, 0)');
        }
        ctx.fillStyle = tint;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    ctx.restore();
  }

  private drawSunEarthLine(
    ctx: CanvasRenderingContext2D,
    earthX: number,
    earthY: number,
    moonX: number,
    moonY: number,
    isSolar: boolean,
  ): void {
    ctx.save();
    ctx.strokeStyle = isSolar ? 'rgba(255, 205, 130, 0.42)' : 'rgba(160, 190, 250, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(earthX, earthY);
    ctx.lineTo(moonX, moonY);
    ctx.stroke();
    ctx.restore();
  }

  private drawLabels(
    ctx: CanvasRenderingContext2D,
    safe: { left: number; right: number; top: number },
    layout: SceneLayout,
    eventKind: EclipseKind,
    compact: boolean,
  ): void {
    const { earthX, earthY, earthRadius, sunX, sunY, sunRadius } = layout;
    drawLabelPill(ctx, t('eclipse.sunLabel'), sunX, sunY + sunRadius + 22, {
      accent: '#ffb24a',
      clampLeft: safe.left,
      clampRight: safe.right,
      fontSize: 10.5,
    });
    drawLabelPill(ctx, t('eclipse.earthLabel'), earthX, earthY + earthRadius + 22, {
      accent: '#63b3ff',
      clampLeft: safe.left,
      clampRight: safe.right,
      fontSize: 10.5,
    });
    if (!compact) {
      drawCaption(ctx, t('eclipse.sunlight'), safe.left + 6, safe.top + 14, {
        color: 'rgba(255, 201, 127, 0.86)',
        fontSize: 11,
        weight: 600,
      });
      drawCaption(
        ctx,
        t('eclipse.orbitInfo', {
          inclination: formatFixed(this.inclinationDeg, 1),
          node: formatFixed(this.nodePhaseDeg, 0),
        }),
        safe.right - 8,
        safe.top + 14,
        { align: 'right', fontSize: 10.5 },
      );
      const badge = t(`eclipse.badge.${eventKind}`);
      drawCaption(ctx, badge, safe.right - 8, safe.top + 34, {
        align: 'right',
        fontSize: 11,
        weight: 600,
        color: eventKind === 'none' ? 'rgba(161, 177, 214, 0.8)' : 'rgba(255, 214, 150, 0.95)',
      });
    }
    // A small legend for the cone colors, at the bottom-left.
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 16, 0.9)';
    ctx.fillRect(safe.left + 6, safe.top + 34, 10, 10);
    ctx.fillStyle = 'rgba(110, 135, 190, 0.32)';
    ctx.fillRect(safe.left + 76, safe.top + 34, 10, 10);
    ctx.restore();
    drawCaption(ctx, t('eclipse.legend.umbra'), safe.left + 20, safe.top + 40, { fontSize: 10 });
    drawCaption(ctx, t('eclipse.legend.penumbra'), safe.left + 90, safe.top + 40, { fontSize: 10 });
  }
}
