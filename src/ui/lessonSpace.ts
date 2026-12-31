import { mulberry32 } from '../domain/random';

function applyStarField(element: HTMLElement, random: () => number): void {
  const colours = ['214, 230, 255', '170, 214, 255', '255, 224, 180'];
  const layers = [
    { baseX: 83, baseY: 71, radius: 0.9, alpha: 0.5 },
    { baseX: 127, baseY: 113, radius: 1.2, alpha: 0.62 },
    { baseX: 173, baseY: 151, radius: 1.5, alpha: 0.78 },
    { baseX: 223, baseY: 199, radius: 1.1, alpha: 0.45 },
  ];
  const images: string[] = [];
  const sizes: string[] = [];
  const positions: string[] = [];
  for (const layer of layers) {
    const width = layer.baseX + Math.round(random() * 24);
    const height = layer.baseY + Math.round(random() * 24);
    const x = Math.round(random() * width);
    const y = Math.round(random() * height);
    const colour = colours[Math.floor(random() * colours.length)] ?? colours[0];
    images.push(
      `radial-gradient(circle, rgba(${colour}, ${layer.alpha}) 0 ${layer.radius}px, transparent ${layer.radius + 0.6}px)`,
    );
    sizes.push(`${width}px ${height}px`);
    positions.push(`${x}px ${y}px`);
  }
  element.style.backgroundImage = images.join(', ');
  element.style.backgroundSize = sizes.join(', ');
  element.style.backgroundPosition = positions.join(', ');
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
    applyStarField(stars, random);
    this.root.appendChild(stars);

    const palette = ['160, 232, 255', '255, 214, 150', '206, 190, 255'];
    // Stagger the three objects along their paths so at least one is usually
    // crossing the window instead of all three leaving it at once.
    const phases = [0.12, 0.55, 0.82];
    for (let index = 0; index < 3; index += 1) {
      const reverse = index % 2 === 1;
      const size = 10 + random() * 8;
      const duration = 22 + random() * 8;
      const rock = makeElement(
        `lesson-rock${reverse ? ' is-reverse' : ''}`,
        {
          '--size': `${size.toFixed(1)}px`,
          '--trail': `${(60 + random() * 80).toFixed(0)}px`,
          '--dur': `${duration.toFixed(2)}s`,
          '--delay': `${(-(phases[index] ?? 0) * duration).toFixed(2)}s`,
          '--y': `${(4 + random() * 84).toFixed(1)}%`,
          '--rise': `${(-6 + random() * 12).toFixed(1)}vh`,
          '--rgb': palette[index % palette.length] ?? palette[0],
        },
      );
      rock.appendChild(makeElement('lesson-rock-body', {}));
      this.root.appendChild(rock);
    }
  }
}
