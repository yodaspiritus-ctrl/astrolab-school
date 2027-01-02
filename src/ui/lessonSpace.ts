import { mulberry32 } from '../domain/random';

function makeElement(className: string, style: Record<string, string>): HTMLDivElement {
  const element = document.createElement('div');
  element.className = className;
  for (const [property, value] of Object.entries(style)) {
    element.style.setProperty(property, value);
  }
  return element;
}

/**
 * Decorative asteroid layer behind the Lessons window.
 *
 * The star field itself is the shared WebGL deep-sky background, so Lessons
 * shares the same twinkling, drifting, meteor-crossed sky as the Planetarium.
 * Every asteroid here is a small DOM element animated with CSS transforms, so
 * the compositor moves it without a JavaScript draw loop. The class pauses the
 * animations when another tab is open or the user prefers reduced motion;
 * with reduced motion the rocks stay visible as a still scene.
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
