/**
 * Paint a soft, procedurally generated deep-sky sprite on a 2D canvas.
 *
 * Shared by the sky layer (`src/scene/deepSkyObjects.ts`, low-resolution
 * sprite) and the in-app compendium preview (a larger, crisp render), so both
 * paths show the same deterministic picture for an object.
 */
import type { DeepSkyObject } from '../data/deepSky';
import { mulberry32 } from './random';

const TAU = Math.PI * 2;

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

export function paintNebulaSprite(
  context: CanvasRenderingContext2D,
  size: number,
  object: DeepSkyObject,
): void {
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
  context.globalCompositeOperation = 'source-over';
}
