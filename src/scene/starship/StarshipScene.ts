/**
 * Lightweight 2D star-flight scene for the Starship tab.
 *
 * It paints the procedural star field, the destination preview, and the warp
 * streak/engine glow on a single Canvas 2D. The cockpit and porthole frames
 * and the HUD are DOM layers above it. Parallax is cheap: a handful of
 * deterministic stars move by depth, so Hover never feels static without
 * running a physics simulation.
 */
import type { Destination, DestinationId } from '../../data/destinations';
import { getDestination } from '../../data/destinations';
import { getStarship, type StarshipSpec } from '../../data/starships';
import { getDeepSkyObject } from '../../domain/deepSky';
import { flightReadout, type FlightState } from '../../domain/flight';
import { mulberry32 } from '../../domain/random';
import { paintNebulaSprite } from '../../domain/nebulaPainter';
import { drawSphereDisc, loadTextureImage } from '../canvasSupport';
import { cameraDrift, viewYawDegrees, type ShipView } from './cameraRig';
import { engineGlowLevel, warpStreakIntensity } from './engineEffects';

const TAU = Math.PI * 2;
const STAR_COUNT = 280;
const SPRITE_SIZE = 256;

interface StarDot {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly alpha: number;
  readonly depth: number;
  readonly color: string;
  readonly phase: number;
  readonly twinkleSpeed: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function wrap(value: number, range: number): number {
  return ((value % range) + range) % range;
}

function createStars(): StarDot[] {
  const random = mulberry32(20270102);
  const colors = ['#ffffff', '#d9e6ff', '#ffe7c2', '#b9d9ff', '#e6d6ff'];
  return Array.from({ length: STAR_COUNT }, (_, index) => {
    const radius = 0.5 + random() * 1.25;
    return {
      x: random(),
      y: random(),
      radius,
      alpha: 0.22 + random() * 0.68,
      depth: 0.25 + random() * 0.75,
      color: colors[index % colors.length] ?? '#ffffff',
      phase: random() * TAU,
      twinkleSpeed: 0.5 + random() * 0.9,
    };
  });
}

export interface StarshipSceneOptions {
  readonly reducedMotion: boolean;
}

export interface StarshipSceneDebugState {
  readonly active: boolean;
  readonly view: ShipView;
  readonly destinationId: DestinationId;
  readonly mode: FlightState['mode'];
  readonly overdriveActive: boolean;
  readonly throttle: number;
  readonly speedC: number;
  readonly streak: number;
  readonly comfort: boolean;
  readonly timeSeconds: number;
  readonly width: number;
  readonly height: number;
  readonly destinationOnScreen: boolean;
}

export interface StarshipScene {
  setActive(active: boolean): void;
  setView(view: ShipView): void;
  setShip(ship: StarshipSpec): void;
  setDestination(id: DestinationId): void;
  setFlight(state: FlightState): void;
  setComfort(comfort: boolean): void;
  setLook(yawDeg: number, pitchDeg: number): void;
  /** Advance the visual clock by a frame delta and paint. */
  draw(deltaSeconds: number): void;
  debugState(): StarshipSceneDebugState;
  dispose(): void;
}

export function createStarshipScene(
  container: HTMLElement,
  options: StarshipSceneOptions,
): StarshipScene {
  const canvas = document.createElement('canvas');
  canvas.className = 'starship-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);
  const context = canvas.getContext('2d');

  let width = Math.max(1, container.clientWidth);
  let height = Math.max(1, container.clientHeight);
  let pixelRatio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  let active = false;
  let view: ShipView = 'cockpit';
  let destination: Destination = getDestination('moon');
  let ship: StarshipSpec = getStarship('wayfarer');
  let flight: FlightState = {
    mode: 'hover',
    throttle: 0,
    charge: 1,
    overdriveActive: false,
    cooldownSeconds: 0,
  };
  let comfort = options.reducedMotion;
  let lookYaw = 0;
  let lookPitch = 0;
  let timeSeconds = 0;
  let destinationOnScreen = false;
  const stars = createStars();
  const textures = new Map<string, HTMLImageElement | null>();
  const pendingTextures = new Set<string>();
  const sprites = new Map<string, HTMLCanvasElement>();

  function resize(): void {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    pixelRatio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  resize();
  const onResize = () => {
    resize();
    if (active) drawFrame(0);
  };
  window.addEventListener('resize', onResize);
  let resizeObserver: ResizeObserver | null = null;
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
  }

  function ensureTexture(fileName: string): HTMLImageElement | null {
    if (textures.has(fileName)) return textures.get(fileName) ?? null;
    if (pendingTextures.has(fileName)) return null;
    pendingTextures.add(fileName);
    void loadTextureImage(fileName).then((image) => {
      textures.set(fileName, image);
      pendingTextures.delete(fileName);
    });
    return null;
  }

  function deepSkySprite(id: string): HTMLCanvasElement | null {
    const cached = sprites.get(id);
    if (cached) return cached;
    const object = getDeepSkyObject(id);
    if (!object) return null;
    const sprite = document.createElement('canvas');
    sprite.width = SPRITE_SIZE;
    sprite.height = SPRITE_SIZE;
    const spriteContext = sprite.getContext('2d');
    if (spriteContext) paintNebulaSprite(spriteContext, SPRITE_SIZE, object);
    sprites.set(id, sprite);
    return sprite;
  }

  function drawBackground(ctx: CanvasRenderingContext2D): void {
    const gradient = ctx.createRadialGradient(
      width * 0.5,
      height * 0.46,
      0,
      width * 0.5,
      height * 0.46,
      Math.max(width, height) * 0.85,
    );
    gradient.addColorStop(0, '#081127');
    gradient.addColorStop(0.55, '#03060f');
    gradient.addColorStop(1, '#010208');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawStars(
    ctx: CanvasRenderingContext2D,
    yaw: number,
    pitch: number,
    readout: ReturnType<typeof flightReadout>,
    streak: number,
  ): void {
    const centerX = width / 2;
    const centerY = height / 2;
    const safeStreak = comfort ? 0 : streak;
    const yawShift = (yaw / 90) * width * 0.5;
    const pitchShift = (pitch / 38) * height * 0.24;
    const speed =
      readout.mode === 'hover'
        ? 4
        : 10 + readout.throttle * 28 + (readout.overdriveActive ? 180 : 0);
    const driftBase = timeSeconds * speed;
    for (const star of stars) {
      const x = wrap(
        star.x * width - yawShift * star.depth - driftBase * star.depth,
        width,
      );
      const y = wrap(star.y * height + pitchShift * star.depth, height);
      const twinkle =
        0.78 + 0.22 * Math.sin(timeSeconds * star.twinkleSpeed + star.phase);
      const alpha = Math.min(1, star.alpha * twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, TAU);
      ctx.fill();
      if (safeStreak > 0.04) {
        const dx = x - centerX;
        const dy = y - centerY;
        const distance = Math.hypot(dx, dy) || 1;
        const length = safeStreak * (18 + star.depth * 34);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = star.color;
        ctx.globalAlpha = alpha * safeStreak * 0.75;
        ctx.lineWidth = Math.max(0.6, star.radius * 0.65);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (dx / distance) * length, y + (dy / distance) * length);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawDestination(ctx: CanvasRenderingContext2D, pitch: number): void {
    const centerX = width / 2;
    const centerY = height / 2;
    const sideOffset = -(viewYawDegrees(view) / 90) * width * 0.34;
    const x = centerX + sideOffset - clamp(lookYaw, -60, 60) * 1.6;
    const y = centerY + (pitch / 38) * height * 0.1;
    destinationOnScreen =
      x > -width * 0.25 && x < width * 1.25 && y > -height * 0.3 && y < height * 1.3;
    if (destination.kind === 'body' && destination.texture) {
      const radius =
        Math.min(width, height) *
        (destination.id === 'sun' ? 0.16 : destination.id === 'moon' ? 0.065 : 0.1);
      const image = ensureTexture(destination.texture);
      drawSphereDisc(ctx, x, y, radius, {
        image,
        accent: destination.accent,
        glow: destination.id === 'sun',
        shadow: 0.5,
      });
      if (destination.id === 'sun') {
        const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 3.2);
        glow.addColorStop(0, 'rgba(255, 210, 120, 0.28)');
        glow.addColorStop(0.5, 'rgba(255, 170, 80, 0.08)');
        glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius * 3.2, y - radius * 3.2, radius * 6.4, radius * 6.4);
        ctx.restore();
      }
      return;
    }
    if (destination.kind === 'deepSky' && destination.deepSkyId) {
      const sprite = deepSkySprite(destination.deepSkyId);
      const size = Math.min(width, height) * 0.72;
      if (sprite) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.96;
        ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
        ctx.restore();
      }
      return;
    }
    // Outer-sky waypoint: a bright core with a soft halo.
    const radius = Math.min(width, height) * 0.018;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 9);
    halo.addColorStop(0, `${destination.accent}cc`);
    halo.addColorStop(0.25, `${destination.accent}44`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius * 9, y - radius * 9, radius * 18, radius * 18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFrame(deltaSeconds: number): void {
    if (!context || !active) return;
    const delta = clamp(deltaSeconds, 0, 0.1);
    timeSeconds += delta;
    const readout = flightReadout(flight, ship);
    const streak = warpStreakIntensity(readout, comfort);
    const drift = cameraDrift({
      timeSeconds,
      mode: readout.mode,
      throttle: readout.throttle,
      overdriveActive: readout.overdriveActive,
      comfort,
    });
    const yaw = viewYawDegrees(view) + lookYaw;
    const pitch = lookPitch;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    drawBackground(context);

    context.save();
    const shakeX = comfort ? 0 : Math.sin(timeSeconds * 31) * drift.shake * 2.4;
    const shakeY = comfort ? 0 : Math.cos(timeSeconds * 27) * drift.shake * 2.2;
    context.translate(drift.bobX + shakeX, drift.bobY + shakeY);
    if (!comfort && drift.rollDeg !== 0) {
      context.translate(width / 2, height / 2);
      context.rotate((drift.rollDeg * Math.PI) / 180);
      context.translate(-width / 2, -height / 2);
    }
    drawStars(context, yaw, pitch, readout, streak);
    drawDestination(context, pitch);

    // Warp bloom and dashboard engine light.
    const glow = engineGlowLevel(readout);
    if (glow > 0.02) {
      const engine = context.createRadialGradient(
        width / 2,
        height * 0.9,
        0,
        width / 2,
        height * 0.9,
        Math.max(width, height) * 0.5,
      );
      engine.addColorStop(0, `${ship.accent}${Math.round(glow * 70).toString(16).padStart(2, '0')}`);
      engine.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.save();
      context.globalCompositeOperation = 'lighter';
      context.fillStyle = engine;
      context.fillRect(0, 0, width, height);
      if (!comfort && streak > 0.05) {
        const bloom = context.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          Math.min(width, height) * 0.55,
        );
        bloom.addColorStop(0, `rgba(190, 225, 255, ${0.1 * streak})`);
        bloom.addColorStop(0.5, `rgba(120, 170, 255, ${0.05 * streak})`);
        bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = bloom;
        context.fillRect(0, 0, width, height);
      }
      context.restore();
    }
    context.restore();
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
  }

  return {
    setActive(nextActive: boolean): void {
      active = nextActive;
      canvas.hidden = !active;
      if (active) {
        resize();
        drawFrame(0);
      }
    },
    setView(nextView: ShipView): void {
      view = nextView;
    },
    setShip(nextShip: StarshipSpec): void {
      ship = nextShip;
    },
    setDestination(id: DestinationId): void {
      destination = getDestination(id);
    },
    setFlight(state: FlightState): void {
      flight = state;
    },
    setComfort(nextComfort: boolean): void {
      comfort = nextComfort;
    },
    setLook(yawDeg: number, pitchDeg: number): void {
      lookYaw = yawDeg;
      lookPitch = pitchDeg;
    },
    draw(deltaSeconds: number): void {
      drawFrame(deltaSeconds);
    },
    debugState(): StarshipSceneDebugState {
      const readout = flightReadout(flight, ship);
      return {
        active,
        view,
        destinationId: destination.id,
        mode: readout.mode,
        overdriveActive: readout.overdriveActive,
        throttle: readout.throttle,
        speedC: readout.speedC,
        streak: warpStreakIntensity(readout, comfort),
        comfort,
        timeSeconds,
        width,
        height,
        destinationOnScreen,
      };
    },
    dispose(): void {
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      canvas.remove();
    },
  };
}
