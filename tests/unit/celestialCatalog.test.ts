import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CELESTIAL_CATALOG,
  CELESTIAL_CATALOG_IDS,
  EQUIRECTANGULAR_MAP_STYLE,
  SHARED_NEGATIVE_PROMPT,
  asBodyId,
  getCatalogEntry,
  getFullPrompt,
  getNegativePrompt,
} from '../../src/data/celestialCatalog';
import { getBody } from '../../src/data/bodies';
import { getFacts } from '../../src/domain/facts';

const docPath = fileURLToPath(
  new URL('../../docs/CELESTIAL_OBJECTS.md', import.meta.url),
);
const doc = readFileSync(docPath, 'utf8');

describe('celestial compendium catalog (Batch 1)', () => {
  it('covers the Sun and eight planets, with the Sun first', () => {
    expect(CELESTIAL_CATALOG_IDS).toEqual([
      'sun',
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);
    expect(CELESTIAL_CATALOG).toHaveLength(9);
    expect(CELESTIAL_CATALOG[0]?.id).toBe('sun');
    expect(new Set(CELESTIAL_CATALOG_IDS).size).toBe(9);
  });

  it('maps every entry onto a body with a description, highlight, and facts', () => {
    for (const entry of CELESTIAL_CATALOG) {
      const body = getBody(entry.id);
      expect(body.name.length).toBeGreaterThan(0);
      expect(body.description.length).toBeGreaterThan(40);
      expect(body.highlight.length).toBeGreaterThan(10);
      expect(getFacts(body, 'en').length).toBeGreaterThanOrEqual(3);
      expect(asBodyId(entry.id)).toBe(entry.id);
      expect(getCatalogEntry(entry.id)).toBe(entry);
    }
  });

  it('provides a prompt, output spec, negative prompt, and procedural recipe for every object', () => {
    for (const entry of CELESTIAL_CATALOG) {
      expect(entry.kindLabel.trim().length).toBeGreaterThan(0);
      expect(entry.location.trim().length).toBeGreaterThan(0);
      expect(entry.prompt.subject.length).toBeGreaterThan(100);
      expect(entry.prompt.output).toContain('4096');
      expect(entry.prompt.output).toContain('2048');
      expect(entry.prompt.output).toContain('2:1');
      expect(getFullPrompt(entry)).toContain(EQUIRECTANGULAR_MAP_STYLE);
      expect(getFullPrompt(entry)).toContain(entry.prompt.subject);
      expect(getFullPrompt(entry)).toContain(entry.prompt.output);
      expect(getNegativePrompt(entry)).toContain(SHARED_NEGATIVE_PROMPT);
      if (entry.prompt.negativeExtra) {
        expect(getNegativePrompt(entry)).toContain(entry.prompt.negativeExtra);
      }
      expect(entry.recipe.maps.length).toBeGreaterThan(10);
      expect(entry.recipe.geometryMaterial.length).toBeGreaterThan(20);
      expect(entry.recipe.layers.length).toBeGreaterThanOrEqual(4);
      expect(entry.recipe.animation.length).toBeGreaterThan(10);
      expect(entry.recipe.performance.length).toBeGreaterThan(10);
      expect(entry.recipe.fallback).toContain('assets/textures/');
      expect(entry.recipe.palette.length).toBeGreaterThanOrEqual(5);
      for (const color of entry.recipe.palette) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('keeps the key science cues for the Sun, Jupiter, and Saturn in their prompts', () => {
    const sun = getCatalogEntry('sun');
    expect(sun.prompt.subject).toContain('photosphere');
    expect(sun.prompt.subject).toContain('granulation');
    const jupiter = getCatalogEntry('jupiter');
    expect(jupiter.prompt.subject).toContain('Great Red Spot');
    expect(jupiter.prompt.subject).toContain('zonal belts');
    const saturn = getCatalogEntry('saturn');
    expect(saturn.prompt.subject).toContain('pale gold');
    expect(saturn.prompt.subject).toContain('no Great Red Spot');
    expect(saturn.recipe.layers.some((layer) => layer.includes('Cassini division'))).toBe(true);
    expect(getCatalogEntry('saturn').recipe.fallback).toContain('saturn-ring.png');
  });

  it('generates a Markdown compendium containing every entry, prompt, fact, and recipe', () => {
    expect(doc).toContain('Generated from [`src/data/celestialCatalog.ts`]');
    expect(doc).toContain('## Batch 2 (planned)');
    expect(doc).toContain('## Shared style (every planet map)');
    for (const entry of CELESTIAL_CATALOG) {
      const body = getBody(entry.id);
      expect(doc).toContain(`## ${body.name}`);
      expect(doc).toContain(body.description);
      expect(doc).toContain(body.highlight);
      expect(doc).toContain(getFullPrompt(entry));
      expect(doc).toContain(getNegativePrompt(entry));
      expect(doc).toContain(entry.recipe.fallback);
      for (const fact of getFacts(body, 'en')) {
        expect(doc).toContain(fact.value);
      }
    }
  });

  it('documents the Moon and nine deep-sky objects as the next batch', () => {
    for (const name of [
      'Moon',
      'Orion Nebula (M42)',
      'Crab Nebula (M1)',
      'Pleiades (M45)',
      'Lagoon Nebula (M8)',
      'Eagle Nebula (M16)',
      'Omega Nebula (M17)',
      'Ring Nebula (M57)',
      'Dumbbell Nebula (M27)',
      'Owl Nebula (M97)',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).not.toContain('## Moon');
  });
});
