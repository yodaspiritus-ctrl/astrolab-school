import { mulberry32 } from '../domain/random';

const TAU = Math.PI * 2;
const SANS = '"Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

export function textureUrl(fileName: string): string {
  return `${import.meta.env.BASE_URL}textures/${fileName}`;
}

/**
 * Load a texture for the 2D labs. Missing images are not fatal: the labs fall
 * back to a shaded gradient sphere or disc.
 */
export function loadTextureImage(fileName: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = textureUrl(fileName);
  });
}

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
  twinkle: boolean;
  phase: number;
  speed: number;
  amplitude: number;
}

/**
 * Brightness multiplier for a twinkling backdrop star. Phase, speed, and
 * amplitude are deterministic per star, so the field keeps its rhythm across
 * resizes without storing any animation state outside this module.
 */
export function starTwinkle(
  timeSeconds: number,
  phase: number,
  speed: number,
  amplitude: number,
): number {
  return 1 + amplitude * Math.sin(timeSeconds * speed + phase);
}

/** Cached starfield and nebula gradient used behind the 2D lab diagrams. */
export class CanvasBackdrop {
  private stars: Star[] = [];
  private cachedKey = '';
  private bitmap: HTMLCanvasElement | null = null;
  private bitmapKey = '';

  constructor(
    private readonly seed: number,
    private readonly starCount: number,
  ) {}

  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeSeconds = 0,
  ): void {
    // The nebula and non-twinkling stars are rasterized once per size. Only a
    // small, deterministic set of brighter stars is redrawn per frame, which
    // keeps the glow alive without returning to hundreds of arcs per frame.
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const key = `${Math.round(width)}x${Math.round(height)}@${ratio}`;
    if (!this.bitmap || this.bitmapKey !== key) {
      const bitmap = document.createElement('canvas');
      bitmap.width = Math.max(1, Math.round(width * ratio));
      bitmap.height = Math.max(1, Math.round(height * ratio));
      const bitmapContext = bitmap.getContext('2d');
      if (bitmapContext) {
        bitmapContext.scale(ratio, ratio);
        this.renderBackdrop(bitmapContext, width, height);
        this.bitmap = bitmap;
        this.bitmapKey = key;
      } else {
        this.bitmap = null;
        this.bitmapKey = '';
      }
    }
    if (this.bitmap) {
      ctx.drawImage(this.bitmap, 0, 0, width, height);
    } else {
      this.ensureStars(width, height);
      this.renderBackdrop(ctx, width, height);
    }
    this.drawTwinklingStars(ctx, timeSeconds);
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.ensureStars(width, height);
    const centerX = width * 0.52;
    const centerY = height * 0.44;
    const radius = Math.max(width, height) * 0.78;
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, '#0e1832');
    gradient.addColorStop(0.52, '#060a17');
    gradient.addColorStop(1, '#02040c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // A soft violet-blue haze gives the 2D labs the same depth as the 3D sky.
    const haze = ctx.createRadialGradient(
      width * 0.76,
      height * 0.24,
      0,
      width * 0.76,
      height * 0.24,
      Math.max(width, height) * 0.42,
    );
    haze.addColorStop(0, 'rgba(91, 82, 190, 0.10)');
    haze.addColorStop(0.55, 'rgba(57, 110, 190, 0.04)');
    haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);

    // A very quiet diagonal band and warm counter-glow give the dark field
    // more tonal depth while keeping labels and diagrams readable.
    const band = ctx.createLinearGradient(0, height, width, 0);
    band.addColorStop(0, 'rgba(28, 44, 110, 0)');
    band.addColorStop(0.36, 'rgba(74, 88, 190, 0.05)');
    band.addColorStop(0.5, 'rgba(126, 122, 224, 0.1)');
    band.addColorStop(0.64, 'rgba(50, 96, 170, 0.05)');
    band.addColorStop(1, 'rgba(22, 34, 80, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, width, height);
    const warmth = ctx.createRadialGradient(
      width * 0.18,
      height * 0.84,
      0,
      width * 0.18,
      height * 0.84,
      Math.max(width, height) * 0.36,
    );
    warmth.addColorStop(0, 'rgba(255, 177, 77, 0.055)');
    warmth.addColorStop(0.55, 'rgba(255, 177, 77, 0.02)');
    warmth.addColorStop(1, 'rgba(255, 177, 77, 0)');
    ctx.fillStyle = warmth;
    ctx.fillRect(0, 0, width, height);

    // Non-twinkling stars get a faint halo in the cached layer.
    for (const star of this.stars) {
      if (star.twinkle) continue;
      ctx.globalAlpha = Math.min(1, star.alpha * 0.16);
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius * 3.8, 0, TAU);
      ctx.fill();
    }
    for (const star of this.stars) {
      if (star.twinkle) continue;
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Draw the small set of stars whose brightness changes over time. */
  private drawTwinklingStars(
    ctx: CanvasRenderingContext2D,
    timeSeconds: number,
  ): void {
    ctx.save();
    for (const star of this.stars) {
      if (!star.twinkle) continue;
      const factor = Math.max(
        0,
        starTwinkle(timeSeconds, star.phase, star.speed, star.amplitude),
      );
      ctx.globalAlpha = Math.min(1, star.alpha * factor * 0.2);
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius * 4.2, 0, TAU);
      ctx.fill();
    }
    for (const star of this.stars) {
      if (!star.twinkle) continue;
      const factor = Math.max(
        0,
        starTwinkle(timeSeconds, star.phase, star.speed, star.amplitude),
      );
      ctx.globalAlpha = Math.min(1, star.alpha * factor);
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  private ensureStars(width: number, height: number): void {
    const key = `${Math.round(width)}x${Math.round(height)}`;
    if (key === this.cachedKey) return;
    this.cachedKey = key;
    const random = mulberry32(this.seed);
    const colors = ['#ffffff', '#d9e6ff', '#ffe7c2', '#b9d9ff'];
    this.stars = Array.from({ length: this.starCount }, () => {
      const radius = 0.45 + random() * 1.15;
      return {
        x: random() * width,
        y: random() * height,
        radius,
        alpha: 0.18 + random() * 0.62,
        color: colors[Math.floor(random() * colors.length)] ?? '#ffffff',
        twinkle: random() < 0.25 + (radius > 1.15 ? 0.2 : 0),
        phase: random() * TAU,
        speed: 0.55 + random() * 0.75,
        amplitude: 0.22 + random() * 0.2,
      };
    });
  }
}

export interface SafeArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

/**
 * Find the part of the canvas not covered by the mode tabs or the active lab
 * panel. The same calculation works for the desktop side panel and the mobile
 * bottom sheet, so diagrams stay visible at every breakpoint.
 */
export function getSafeCanvasArea(
  width: number,
  height: number,
  panelId: string,
  modeNavId: string,
): SafeArea {
  let left = 24;
  let right = width - 24;
  let top = 104;
  let bottom = height - 24;

  const nav = document.getElementById(modeNavId);
  if (nav && !nav.hidden) {
    const rect = nav.getBoundingClientRect();
    if (rect.height > 0) {
      top = Math.max(top, rect.bottom + 16);
    }
  }
  const timeNav = document.getElementById('time-nav');
  if (timeNav && !timeNav.hidden) {
    const rect = timeNav.getBoundingClientRect();
    if (rect.height > 0) {
      top = Math.max(top, rect.bottom + 14);
    }
  }

  const panel = document.getElementById(panelId);
  if (panel && !panel.hidden) {
    const rect = panel.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const isBottomSheet = rect.width > width * 0.7 && rect.top > height * 0.25;
      if (isBottomSheet) {
        left = Math.max(left, 16);
        right = Math.min(right, width - 16);
        bottom = Math.min(bottom, rect.top - 16);
      } else if (rect.left < width / 2 && rect.right < width * 0.65) {
        left = Math.max(left, rect.right + 28);
      } else if (rect.left > width * 0.35) {
        right = Math.min(right, rect.left - 28);
      }
    }
  }

  if (right - left < 150) {
    left = 16;
    right = width - 16;
  }
  if (bottom - top < 110) {
    top = Math.max(92, bottom - 110);
  }
  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  };
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export interface LabelPillOptions {
  align?: 'left' | 'center' | 'right';
  clampLeft?: number;
  clampRight?: number;
  color?: string;
  accent?: string;
  fontSize?: number;
}

export interface LabelMetrics {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Draw a compact dark label pill with a small accent dot. */
export function drawLabelPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: LabelPillOptions = {},
): LabelMetrics {
  const {
    align = 'center',
    color = '#e6edff',
    accent = '#ffc56b',
    fontSize = 11,
  } = options;
  ctx.save();
  ctx.font = `600 ${fontSize}px ${SANS}`;
  const textWidth = ctx.measureText(text).width;
  const padX = 8;
  const height = 22;
  const width = textWidth + padX * 2 + 9;
  let left =
    align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  if (options.clampLeft !== undefined) left = Math.max(options.clampLeft, left);
  if (options.clampRight !== undefined) {
    left = Math.min(options.clampRight - width, left);
  }
  const top = y - height / 2;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.76)';
  ctx.strokeStyle = 'rgba(165, 193, 255, 0.18)';
  ctx.lineWidth = 1;
  roundedRectPath(ctx, left, top, width, height, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(left + padX + 2, top + height / 2, 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + padX + 9, top + height / 2 + 0.5);
  ctx.restore();
  return { left, top, width, height };
}

/** Draw a muted canvas caption without a background pill. */
export function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: { color?: string; fontSize?: number; align?: CanvasTextAlign; weight?: number } = {},
): void {
  const {
    color = 'rgba(173, 191, 226, 0.78)',
    fontSize = 11,
    align = 'left',
    weight = 500,
  } = options;
  ctx.save();
  ctx.font = `${weight} ${fontSize}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Draw a textured or gradient sphere clipped to a circle. */
export function drawSphereDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  options: {
    image?: HTMLImageElement | null;
    accent?: string;
    glow?: boolean;
    shadow?: number;
  } = {},
): void {
  const { image = null, accent = '#8fe3ff', glow = true, shadow = 0.55 } = options;
  if (glow) {
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = radius * 1.9;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.92, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.clip();
  if (image) {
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
      x - radius * 0.35,
      y - radius * 0.35,
      radius * 0.1,
      x,
      y,
      radius * 1.1,
    );
    gradient.addColorStop(0, '#f5f8ff');
    gradient.addColorStop(0.42, accent);
    gradient.addColorStop(1, '#17213b');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const light = ctx.createRadialGradient(
    x - radius * 0.42,
    y - radius * 0.45,
    radius * 0.08,
    x,
    y,
    radius * 1.2,
  );
  light.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  light.addColorStop(0.46, 'rgba(255, 255, 255, 0)');
  light.addColorStop(1, `rgba(0, 0, 10, ${shadow})`);
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
