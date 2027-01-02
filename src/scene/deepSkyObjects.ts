import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { DeepSkyKind, DeepSkyObject } from '../data/deepSky';
import { buildDeepSkyLayout, type DeepSkyLayoutItem } from '../domain/deepSky';
import { buildNearbySkyLayout } from '../domain/nearbySky';
import { paintNebulaSprite } from '../domain/nebulaPainter';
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
  if (context) paintNebulaSprite(context, TEXTURE_SIZE, object);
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
