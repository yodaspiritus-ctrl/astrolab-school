import { mulberry32 } from '../domain/random';

interface StarLayerSpec {
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly count: number;
  readonly radiusMin: number;
  readonly radiusMax: number;
  readonly alphaMin: number;
  readonly alphaMax: number;
  readonly colours: readonly [string, ...string[]];
  readonly twinkleMin: number;
  readonly twinkleMax: number;
  readonly starMin: number;
  readonly starBase: number;
  readonly drift: number;
  readonly driftDuration: number;
}

/**
 * Five depth bands, from distant dust to a few close, glowing stars. Each
 * band is a repeating radial-gradient tile, so the whole sky is painted by the
 * browser as backgrounds and the shimmer stays on the compositor.
 */
const STAR_LAYERS: readonly StarLayerSpec[] = [
  {
    tileWidth: 300,
    tileHeight: 240,
    count: 12,
    radiusMin: 0.5,
    radiusMax: 0.85,
    alphaMin: 0.2,
    alphaMax: 0.4,
    colours: ['214, 230, 255', '170, 214, 255'],
    twinkleMin: 5.5,
    twinkleMax: 7.5,
    starMin: 0.58,
    starBase: 0.72,
    drift: 24,
    driftDuration: 95,
  },
  {
    tileWidth: 410,
    tileHeight: 330,
    count: 10,
    radiusMin: 0.65,
    radiusMax: 1.15,
    alphaMin: 0.28,
    alphaMax: 0.52,
    colours: ['214, 230, 255', '190, 206, 255', '255, 224, 180'],
    twinkleMin: 7,
    twinkleMax: 9.5,
    starMin: 0.62,
    starBase: 0.78,
    drift: 20,
    driftDuration: 110,
  },
  {
    tileWidth: 540,
    tileHeight: 430,
    count: 8,
    radiusMin: 0.9,
    radiusMax: 1.5,
    alphaMin: 0.38,
    alphaMax: 0.7,
    colours: ['214, 230, 255', '170, 214, 255', '255, 224, 180'],
    twinkleMin: 9,
    twinkleMax: 12,
    starMin: 0.68,
    starBase: 0.86,
    drift: 14,
    driftDuration: 130,
  },
  {
    tileWidth: 700,
    tileHeight: 560,
    count: 5,
    radiusMin: 1.15,
    radiusMax: 2,
    alphaMin: 0.5,
    alphaMax: 0.85,
    colours: ['214, 230, 255', '255, 224, 180', '206, 200, 255'],
    twinkleMin: 11,
    twinkleMax: 14,
    starMin: 0.72,
    starBase: 0.92,
    drift: 10,
    driftDuration: 150,
  },
  {
    tileWidth: 880,
    tileHeight: 700,
    count: 3,
    radiusMin: 1.7,
    radiusMax: 2.9,
    alphaMin: 0.55,
    alphaMax: 0.95,
    colours: ['255, 226, 186', '176, 216, 255', '216, 206, 255'],
    twinkleMin: 13,
    twinkleMax: 17,
    starMin: 0.76,
    starBase: 0.95,
    drift: 6,
    driftDuration: 170,
  },
];

function appendStarLayer(
  container: HTMLElement,
  layer: StarLayerSpec,
  random: () => number,
): void {
  const gradients: string[] = [];
  for (let index = 0; index < layer.count; index += 1) {
    const x = 8 + random() * 84;
    const y = 8 + random() * 84;
    const radius = layer.radiusMin + random() * (layer.radiusMax - layer.radiusMin);
    const alpha = layer.alphaMin + random() * (layer.alphaMax - layer.alphaMin);
    const colour =
      layer.colours[Math.floor(random() * layer.colours.length)] ??
      layer.colours[0];
    gradients.push(
      `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(${colour}, ${alpha.toFixed(2)}) 0 ${radius.toFixed(1)}px, rgba(${colour}, ${(alpha * 0.28).toFixed(2)}) ${(radius * 2.4).toFixed(1)}px, transparent ${(radius * 4.4).toFixed(1)}px)`,
    );
  }
  const twinkleDuration =
    layer.twinkleMin + random() * (layer.twinkleMax - layer.twinkleMin);
  const driftDuration = layer.driftDuration + random() * 20;
  const driftX = (random() < 0.5 ? -1 : 1) * layer.drift;
  const driftY = (random() < 0.5 ? -1 : 1) * layer.drift * 0.55;
  container.appendChild(
    makeElement('lesson-star-layer', {
      backgroundImage: gradients.join(', '),
      backgroundSize: `${layer.tileWidth}px ${layer.tileHeight}px`,
      backgroundPosition: `${(random() * layer.tileWidth).toFixed(0)}px ${(random() * layer.tileHeight).toFixed(0)}px`,
      '--twinkle-dur': `${twinkleDuration.toFixed(1)}s`,
      '--twinkle-delay': `${(-random() * twinkleDuration).toFixed(1)}s`,
      '--drift-dur': `${driftDuration.toFixed(1)}s`,
      '--drift-delay': `${(-random() * driftDuration).toFixed(1)}s`,
      '--star-min': `${layer.starMin}`,
      '--star-base': `${layer.starBase}`,
      '--drift-x': `${driftX.toFixed(1)}px`,
      '--drift-y': `${driftY.toFixed(1)}px`,
    }),
  );
}

function makeElement(className: string, style: Record<string, string>): HTMLDivElement {
  const element = document.createElement('div');
  element.className = className;
  for (const [property, value] of Object.entries(style)) {
    element.style.setProperty(property, value);
  }
  return element;
}

/**
 * Decorative asteroid sky behind the Lessons window.
 *
 * Every moving object is a small DOM element animated with CSS transforms, so
 * the compositor moves the scene without a JavaScript draw loop. The class
 * pauses the animations when another tab is open or the user prefers reduced
 * motion; with reduced motion the objects stay visible as a still scene.
 */
export class LessonSpace {
  private visible = false;

  constructor(
    private readonly root: HTMLElement,
    private readonly reducedMotion: boolean,
  ) {
    this.build();
    this.root.classList.add('is-paused');
  }

  get active(): boolean {
    return this.visible;
  }

  get animating(): boolean {
    return this.visible && !this.reducedMotion && !document.hidden;
  }

  /** Start moving while Lessons is the active mode; freeze on every other tab. */
  setActive(active: boolean): void {
    if (this.visible === active) return;
    this.visible = active;
    this.root.classList.toggle(
      'is-paused',
      !active || this.reducedMotion || document.hidden,
    );
  }

  destroy(): void {
    this.visible = false;
    this.root.replaceChildren();
  }

  private build(): void {
    const random = mulberry32(0x51a7c0de);
    const stars = makeElement('lesson-stars', {});
    for (const layer of STAR_LAYERS) {
      appendStarLayer(stars, layer, random);
    }
    this.root.appendChild(stars);

    // Three clearly different bodies: a small shard, a medium cratered rock,
    // and a large slow boulder. Larger bodies drift more slowly, which reads as
    // being farther away; none of them carry a trail.
    const kinds = [
      { name: 'small', size: 9, duration: 23 + random() * 5 },
      { name: 'medium', size: 18, duration: 30 + random() * 5 },
      { name: 'large', size: 32, duration: 39 + random() * 5 },
    ];
    // Stagger the three objects along their paths so at least one is usually
    // crossing the window instead of all three leaving it at once.
    const phases = [0.12, 0.55, 0.82];
    for (let index = 0; index < kinds.length; index += 1) {
      const kind = kinds[index];
      if (!kind) continue;
      const reverse = index % 2 === 1;
      const rock = makeElement(
        `lesson-rock lesson-rock--${kind.name}${reverse ? ' is-reverse' : ''}`,
        {
          '--size': `${kind.size}px`,
          '--dur': `${kind.duration.toFixed(2)}s`,
          '--delay': `${(-(phases[index] ?? 0) * kind.duration).toFixed(2)}s`,
          '--y': `${(4 + random() * 80).toFixed(1)}%`,
          '--rise': `${(-6 + random() * 12).toFixed(1)}vh`,
        },
      );
      rock.appendChild(makeElement('lesson-rock-body', {}));
      this.root.appendChild(rock);
    }
  }
}
