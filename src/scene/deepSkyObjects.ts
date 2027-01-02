import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { DeepSkyKind, DeepSkyObject } from '../data/deepSky';
import { buildDeepSkyLayout, type DeepSkyLayoutItem } from '../domain/deepSky';
import { buildNearbySkyLayout } from '../domain/nearbySky';
import { mulberry32 } from '../domain/random';
import { t } from '../i18n/translate';
import { buildFramingQuaternion } from './nearbyConstellations';

const TEXTURE_SIZE = 256;
const LABEL_OFFSET = 13;
const HOVER_BOOST = 1.35;
const TAU = Math.PI * 2;

export interface DeepSkyObjectsOptions {
  readonly pixelRatio: number;
  readonly reducedMotion: boolean;
  readonly framingDirection: THREE.Vector3;
}

export interface DeepSkyObjectGeometry {
  readonly id: string;
  readonly worldPosition: THREE.Vector3;
  readonly visualSize: number;
}

export interface DeepSkyObjectDebugState {
  readonly hovered: string | null;
  readonly pinned: string | null;
  readonly timeSeconds: number;
  readonly objects: readonly {
    readonly id: string;
    readonly opacity: number;
    readonly labelVisible: boolean;
    readonly labelText: string;
  }[];
}

export interface DeepSkyObjects {
  readonly group: THREE.Group;
  readonly geometries: readonly DeepSkyObjectGeometry[];
  readonly hovered: string | null;
  readonly pinned: string | null;
  setHovered(id: string | null): void;
  setPinned(id: string | null): void;
  /** Clear hover and labels, but keep the nebulae visible in photo mode. */
  setPhotoMode(active: boolean): void;
  update(deltaSeconds: number, animateSky: boolean): void;
  debugState(): DeepSkyObjectDebugState;
}

interface DeepSkyView {
  readonly item: DeepSkyLayoutItem;
  readonly material: THREE.SpriteMaterial;
  readonly label: CSS2DObject;
  readonly labelElement: HTMLSpanElement;
  readonly baseOpacity: number;
  readonly pulsePhase: number;
  opacity: number;
}

function baseOpacity(kind: DeepSkyKind): number {
  switch (kind) {
    case 'planetary':
      return 0.7;
    case 'remnant':
      return 0.6;
    case 'cluster':
      return 0.56;
    default:
      return 0.62;
  }
}

function hashUnit(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function parseHex(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  if (!Number.isFinite(value)) return [255, 255, 255];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgba(hex: string, alpha: number): string {
  const [red, green, blue] = parseHex(hex);
  return `rgba(${red}, ${green}, ${blue}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/**
 * Build a soft, procedurally painted glow for one deep-sky object. The shapes
 * are illustrative: emission clouds use overlapping soft blobs, planetary
 * nebulae use a hollow ring or twin lobes, the remnant gets warmer filaments,
 * and the Pleiades cluster shows a blue haze with bright star cores.
 */
function createNebulaTexture(object: DeepSkyObject): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const context = canvas.getContext('2d');
  const size = TEXTURE_SIZE;
  if (context) {
    const random = mulberry32(object.seed);
    context.globalCompositeOperation = 'lighter';

    const drawBlob = (
      x: number,
      y: number,
      radius: number,
      color: string,
      alpha: number,
    ): void => {
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(color, alpha));
      gradient.addColorStop(0.42, rgba(color, alpha * 0.55));
      gradient.addColorStop(0.74, rgba(color, alpha * 0.16));
      gradient.addColorStop(1, rgba(color, 0));
      context.fillStyle = gradient;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };

    const colorAt = (index: number): string =>
      object.colors[index % object.colors.length] ?? object.colors[0];

    const drawHaze = (count: number, spread: number, alphaBase: number): void => {
      for (let index = 0; index < count; index += 1) {
        const angle = random() * TAU;
        const distance = random() * size * spread;
        const x = size / 2 + Math.cos(angle) * distance;
        const y = size / 2 + Math.sin(angle) * distance * 0.86;
        drawBlob(
          x,
          y,
          size * (0.16 + random() * 0.12),
          colorAt(index),
          alphaBase * (0.6 + random() * 0.6),
        );
      }
    };

    const drawCore = (alphaBase: number): void => {
      for (let index = 0; index < 5; index += 1) {
        const angle = random() * TAU;
        const distance = random() * size * 0.1;
        drawBlob(
          size / 2 + Math.cos(angle) * distance,
          size / 2 + Math.sin(angle) * distance,
          size * (0.05 + random() * 0.05),
          colorAt(index + 1),
          alphaBase * (0.6 + random() * 0.6),
        );
      }
    };

    if (object.shape === 'ring') {
      drawHaze(10, 0.2, 0.055);
      const gradient = context.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size * 0.46,
      );
      gradient.addColorStop(0, rgba(colorAt(2), 0.16));
      gradient.addColorStop(0.38, rgba(colorAt(2), 0.02));
      gradient.addColorStop(0.52, rgba(colorAt(0), 0.6));
      gradient.addColorStop(0.61, rgba(colorAt(1), 0.4));
      gradient.addColorStop(0.74, rgba(colorAt(2), 0.14));
      gradient.addColorStop(0.9, rgba(colorAt(2), 0.03));
      gradient.addColorStop(1, rgba(colorAt(2), 0));
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      drawBlob(size / 2, size / 2, size * 0.045, '#ffffff', 0.82);
    } else if (object.shape === 'lobes') {
      drawHaze(9, 0.24, 0.06);
      const lobe = (centerX: number, centerY: number, tint: string): void => {
        for (let index = 0; index < 9; index += 1) {
          const angle = random() * TAU;
          const distance = random() * size * 0.085;
          drawBlob(
            centerX + Math.cos(angle) * distance,
            centerY + Math.sin(angle) * distance,
            size * (0.09 + random() * 0.06),
            tint,
            0.2 + random() * 0.14,
          );
        }
      };
      lobe(size * 0.4, size * 0.5, colorAt(0));
      lobe(size * 0.6, size * 0.5, colorAt(1));
      drawCore(0.28);
    } else if (object.shape === 'cluster') {
      drawHaze(12, 0.26, 0.07);
      for (let index = 0; index < 14; index += 1) {
        const angle = random() * TAU;
        const distance = Math.pow(random(), 0.65) * size * 0.3;
        const x = size / 2 + Math.cos(angle) * distance;
        const y = size / 2 + Math.sin(angle) * distance;
        drawBlob(x, y, size * (0.025 + random() * 0.03), '#f2f8ff', 0.85);
        drawBlob(x, y, size * 0.055, colorAt(index), 0.16);
      }
    } else if (object.shape === 'filaments') {
      drawHaze(16, 0.24, 0.04);
      for (let index = 0; index < 34; index += 1) {
        const angle = random() * TAU;
        const distance = Math.pow(random(), 0.6) * size * 0.3;
        drawBlob(
          size / 2 + Math.cos(angle) * distance,
          size / 2 + Math.sin(angle) * distance,
          size * (0.035 + random() * 0.055),
          colorAt(index),
          0.1 + random() * 0.14,
        );
      }
      drawCore(0.28);
    } else {
      drawHaze(12, 0.3, 0.06);
      for (let index = 0; index < 32; index += 1) {
        const angle = random() * TAU;
        const distance = Math.pow(random(), 0.72) * size * 0.32;
        drawBlob(
          size / 2 + Math.cos(angle) * distance,
          size / 2 + Math.sin(angle) * distance * 0.8,
          size * (0.07 + random() * 0.13),
          colorAt(index),
          0.08 + random() * 0.12,
        );
      }
      drawCore(0.34);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Build the deep-sky layer: real nebulae, a supernova remnant, and the
 * Pleiades, each a soft procedural sprite. Hovering shows a quiet localized
 * name; a click can pin it and open its fact card. Photo mode hides the
 * labels and hover but keeps the nebulae themselves, leaving a clean sky.
 */
export function createDeepSkyObjects(
  options: DeepSkyObjectsOptions,
): DeepSkyObjects {
  const group = new THREE.Group();
  group.name = 'Deep sky objects';
  const skyLayout = buildNearbySkyLayout();
  group.quaternion.copy(
    buildFramingQuaternion(skyLayout, options.framingDirection),
  );
  const worldUpInLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(
    group.quaternion.clone().invert(),
  );

  const views = new Map<string, DeepSkyView>();
  const geometries: DeepSkyObjectGeometry[] = [];
  for (const item of buildDeepSkyLayout()) {
    const id = item.object.id;
    const material = new THREE.SpriteMaterial({
      map: createNebulaTexture(item.object),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      opacity: baseOpacity(item.object.kind),
    });
    const sprite = new THREE.Sprite(material);
    sprite.name = `Deep-sky object: ${id}`;
    sprite.position.set(item.position.x, item.position.y, item.position.z);
    sprite.scale.set(item.visualSize, item.visualSize, 1);
    group.add(sprite);

    const labelElement = document.createElement('span');
    labelElement.className = 'deep-sky-label';
    labelElement.dataset.deepSky = id;
    labelElement.textContent = t(`deepSky.${id}`);
    const label = new CSS2DObject(labelElement);
    label.name = `Deep-sky label: ${id}`;
    label.center.set(0.5, 1);
    label.position
      .set(item.position.x, item.position.y, item.position.z)
      .addScaledVector(worldUpInLocal, LABEL_OFFSET + item.visualSize * 0.35);
    label.visible = false;
    group.add(label);

    views.set(id, {
      item,
      material,
      label,
      labelElement,
      baseOpacity: baseOpacity(item.object.kind),
      pulsePhase: hashUnit(id) * TAU,
      opacity: baseOpacity(item.object.kind),
    });
    geometries.push({
      id,
      worldPosition: new THREE.Vector3(
        item.position.x,
        item.position.y,
        item.position.z,
      ).applyQuaternion(group.quaternion),
      visualSize: item.visualSize,
    });
  }

  let hoveredId: string | null = null;
  let pinnedId: string | null = null;
  let photoMode = false;
  let timeSeconds = 0;

  function setHovered(id: string | null): void {
    hoveredId = !photoMode && id !== null && views.has(id) ? id : null;
  }

  function setPinned(id: string | null): void {
    pinnedId = !photoMode && id !== null && views.has(id) ? id : null;
  }

  function setPhotoMode(active: boolean): void {
    if (photoMode === active) return;
    photoMode = active;
    if (active) {
      hoveredId = null;
      pinnedId = null;
    }
  }

  function update(deltaSeconds: number, animateSky: boolean): void {
    const delta = Math.max(0, deltaSeconds);
    if (animateSky && !options.reducedMotion) {
      timeSeconds += delta;
    }
    const step = options.reducedMotion ? 1 : 1 - Math.exp(-delta * 8);
    for (const view of views.values()) {
      const id = view.item.object.id;
      const active = id === hoveredId || id === pinnedId;
      const shimmer = options.reducedMotion
        ? 1
        : 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(timeSeconds * 0.32 + view.pulsePhase));
      const target = active
        ? Math.min(1, view.baseOpacity * HOVER_BOOST)
        : view.baseOpacity * shimmer;
      view.opacity += (target - view.opacity) * step;
      view.material.opacity = view.opacity;
      view.label.visible = !photoMode && active;
      view.labelElement.classList.toggle('is-visible', !photoMode && active);
    }
  }

  function debugState(): DeepSkyObjectDebugState {
    return {
      hovered: hoveredId,
      pinned: pinnedId,
      timeSeconds,
      objects: [...views.values()].map((view) => ({
        id: view.item.object.id,
        opacity: view.opacity,
        labelVisible: view.label.visible,
        labelText: view.labelElement.textContent ?? '',
      })),
    };
  }

  return {
    group,
    geometries,
    get hovered() {
      return hoveredId;
    },
    get pinned() {
      return pinnedId;
    },
    setHovered,
    setPinned,
    setPhotoMode,
    update,
    debugState,
  };
}
