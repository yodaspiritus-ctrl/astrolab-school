import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CELESTIAL_CATALOG,
  CELESTIAL_CATALOG_IDS,
  DEEP_SKY_SPRITE_STYLE,
  EQUIRECTANGULAR_MAP_STYLE,
  SHARED_DEEP_SKY_NEGATIVE_PROMPT,
  SHARED_NEGATIVE_PROMPT,
  getAssetFileNames,
  getCatalogEntry,
  getFullPrompt,
  getNegativePrompt,
  isDeepSkyCatalogId,
} from '../../src/data/celestialCatalog';
import { getBody } from '../../src/data/bodies';
import { DEEP_SKY_OBJECTS } from '../../src/data/deepSky';
import { getFacts } from '../../src/domain/facts';
import en from '../../src/i18n/locales/en.json';

const docPath = fileURLToPath(
  new URL('../../docs/CELESTIAL_OBJECTS.md', import.meta.url),
);
const agentIndexPath = fileURLToPath(
  new URL('../../docs/OBJECT_AGENT_PROMPTS.md', import.meta.url),
);
const agentDir = fileURLToPath(new URL('../../docs/agent-prompts/', import.meta.url));
const visualPromptsPath = fileURLToPath(
  new URL('../../docs/OBJECT_VISUAL_PROMPTS.md', import.meta.url),
);
const doc = readFileSync(docPath, 'utf8');
const agentIndex = readFileSync(agentIndexPath, 'utf8');
const visualPrompts = readFileSync(visualPromptsPath, 'utf8');

function objectName(id: string): string {
  if (isDeepSkyCatalogId(id as never)) {
    const value = (en as Record<string, string>)[`deepSky.${id}`];
    if (!value) throw new Error(`Missing English name for ${id}`);
    return value;
  }
  return getBody(id as never).name;
}

describe('celestial compendium catalog', () => {
  it('covers the Sun, eight planets, Moon, and nine deep-sky objects in order', () => {
    const expected = [
      'sun',
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
      'moon',
      'm42',
      'm1',
      'm45',
      'm8',
      'm16',
      'm17',
      'm57',
      'm27',
      'm97',
    ];
    expect(CELESTIAL_CATALOG_IDS).toEqual(expected);
    expect(CELESTIAL_CATALOG).toHaveLength(19);
    expect(CELESTIAL_CATALOG[0]?.id).toBe('sun');
    expect(new Set(CELESTIAL_CATALOG_IDS).size).toBe(19);
    for (const id of ['m42', 'm1', 'm45', 'm8', 'm16', 'm17', 'm57', 'm27', 'm97'] as const) {
      expect(isDeepSkyCatalogId(id)).toBe(true);
    }
    expect(isDeepSkyCatalogId('sun')).toBe(false);
    expect(isDeepSkyCatalogId('moon')).toBe(false);
  });

  it('maps every entry onto a body or deep-sky description with facts', () => {
    for (const entry of CELESTIAL_CATALOG) {
      expect(getCatalogEntry(entry.id)).toBe(entry);
      if (isDeepSkyCatalogId(entry.id)) {
        const object = DEEP_SKY_OBJECTS.find((item) => item.id === entry.id);
        expect(object).toBeDefined();
        expect(entry.kindLabel).toBe(
          (en as Record<string, string>)[`deepSky.kind.${object?.kind}`],
        );
        const name = (en as Record<string, string>)[`deepSky.${entry.id}`];
        const description = (en as Record<string, string>)[`deepSky.${entry.id}.description`];
        const highlight = (en as Record<string, string>)[`deepSky.${entry.id}.highlight`];
        expect(name).toBeTruthy();
        expect(description?.length).toBeGreaterThan(60);
        expect(highlight?.length).toBeGreaterThan(20);
      } else {
        const body = getBody(entry.id as never);
        expect(body.description.length).toBeGreaterThan(40);
        expect(body.highlight.length).toBeGreaterThan(10);
        expect(getFacts(body, 'en').length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('provides style-appropriate prompts, negative prompts, output specs, recipes, and file names', () => {
    for (const entry of CELESTIAL_CATALOG) {
      expect(entry.kindLabel.trim().length).toBeGreaterThan(0);
      expect(entry.location.trim().length).toBeGreaterThan(0);
      expect(entry.prompt.subject.length).toBeGreaterThan(100);
      expect(entry.prompt.output.length).toBeGreaterThan(20);
      expect(entry.recipe.maps.length).toBeGreaterThan(10);
      expect(entry.recipe.geometryMaterial.length).toBeGreaterThan(20);
      expect(entry.recipe.layers.length).toBeGreaterThanOrEqual(4);
      expect(entry.recipe.animation.length).toBeGreaterThan(10);
      expect(entry.recipe.performance.length).toBeGreaterThan(10);
      expect(entry.recipe.palette.length).toBeGreaterThanOrEqual(3);
      for (const color of entry.recipe.palette) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      }
      const files = getAssetFileNames(entry);
      const fullPrompt = getFullPrompt(entry);
      const negative = getNegativePrompt(entry);
      if (isDeepSkyCatalogId(entry.id)) {
        expect(entry.prompt.style).toBe('deep-sky-sprite');
        expect(entry.prompt.output).toContain('2048 × 2048');
        expect(entry.prompt.output).toContain('1024 × 1024');
        expect(fullPrompt).toContain(DEEP_SKY_SPRITE_STYLE);
        expect(fullPrompt).toContain(entry.prompt.subject);
        expect(negative).toContain(SHARED_DEEP_SKY_NEGATIVE_PROMPT);
        expect(files.master).toContain('2048x2048');
        expect(files.runtime).toContain('1024x1024');
        expect(entry.recipe.fallback).toContain('deepSkyObjects.ts');
      } else {
        expect(entry.prompt.style).toBe('equirectangular-map');
        expect(entry.prompt.output).toContain('4096 × 2048');
        expect(entry.prompt.output).toContain('2:1');
        expect(fullPrompt).toContain(EQUIRECTANGULAR_MAP_STYLE);
        expect(fullPrompt).toContain(entry.prompt.subject);
        expect(negative).toContain(SHARED_NEGATIVE_PROMPT);
        expect(files.master).toContain('4096x2048');
        expect(files.runtime).toContain('2048x1024');
        expect(entry.recipe.fallback).toContain('assets/textures/');
      }
      if (entry.prompt.negativeExtra) {
        expect(negative).toContain(entry.prompt.negativeExtra);
      }
    }
  });

  it('keeps the key science cues in the Sun, planets, Moon, and deep-sky prompts', () => {
    expect(getCatalogEntry('sun').prompt.subject).toContain('photosphere');
    expect(getCatalogEntry('sun').prompt.subject).toContain('granulation');
    expect(getCatalogEntry('jupiter').prompt.subject).toContain('Great Red Spot');
    expect(getCatalogEntry('jupiter').prompt.subject).toContain('zonal belts');
    expect(getCatalogEntry('saturn').prompt.subject).toContain('no Great Red Spot');
    expect(getCatalogEntry('saturn').prompt.subject).toContain('pale gold');
    expect(getCatalogEntry('saturn').recipe.layers.some((layer) => layer.includes('Cassini division'))).toBe(true);
    expect(getCatalogEntry('moon').prompt.subject).toContain('near side');
    expect(getCatalogEntry('moon').prompt.subject).toContain('far side');
    expect(getCatalogEntry('m42').prompt.subject).toContain('pink-magenta');
    expect(getCatalogEntry('m57').prompt.subject).toContain('smoke-ring');
    expect(getCatalogEntry('m97').prompt.subject).toContain('owl eyes');
  });

  it('generates a Markdown compendium containing every entry, prompt, description, and recipe', () => {
    expect(doc).toContain('Generated from [`src/data/celestialCatalog.ts`]');
    expect(doc).toContain('## Shared style — equirectangular maps');
    expect(doc).toContain('## Shared style — deep-sky sprites');
    expect(doc).toContain('## Style assignment');
    expect(doc).toContain('docs/OBJECT_AGENT_PROMPTS.md');
    for (const entry of CELESTIAL_CATALOG) {
      const bodyName = objectName(entry.id);
      expect(doc).toContain(`## ${bodyName}`);
      expect(doc).toContain(getFullPrompt(entry));
      expect(doc).toContain(getNegativePrompt(entry));
      expect(doc).toContain(entry.recipe.fallback);
      const files = getAssetFileNames(entry);
      expect(doc).toContain(`art-source/objects/${entry.id}/${files.master}`);
      expect(doc).toContain(`assets/objects/${entry.id}/${files.runtime}`);
      expect(doc).toContain(`docs/agent-prompts/local/${entry.id}.md`);
      expect(doc).toContain(`docs/agent-prompts/github/${entry.id}.md`);
      if (isDeepSkyCatalogId(entry.id)) {
        expect(doc).toContain((en as Record<string, string>)[`deepSky.${entry.id}.description`]);
        expect(doc).toContain((en as Record<string, string>)[`deepSky.${entry.id}.highlight`]);
      } else {
        const body = getBody(entry.id as never);
        expect(doc).toContain(body.description);
        expect(doc).toContain(body.highlight);
        for (const fact of getFacts(body, 'en')) expect(doc).toContain(fact.value);
      }
    }
  });

  it('writes local and GitHub agent prompt variants for every object and an index with all of them', () => {
    expect(agentIndex).toContain('Agent Task Prompts');
    expect(agentIndex).toContain('two self-contained task prompts for every object');
    expect(agentIndex).toContain('| **local** |');
    expect(agentIndex).toContain('| **github** |');
    for (const entry of CELESTIAL_CATALOG) {
      const name = objectName(entry.id);
      const localPath = `${agentDir}local/${entry.id}.md`;
      const githubPath = `${agentDir}github/${entry.id}.md`;
      expect(existsSync(localPath)).toBe(true);
      expect(existsSync(githubPath)).toBe(true);
      const localPrompt = readFileSync(localPath, 'utf8');
      const githubPrompt = readFileSync(githubPath, 'utf8');
      const files = getAssetFileNames(entry);
      for (const prompt of [localPrompt, githubPrompt]) {
        expect(prompt).toContain('TARGET OBJECT');
        expect(prompt).toContain(`- Name: ${name}`);
        expect(prompt).toContain(`- Object id: \`${entry.id}\``);
        expect(prompt).toContain('READ FIRST');
        expect(prompt).toContain('`docs/CELESTIAL_OBJECTS.md`');
        expect(prompt).toContain('`docs/OBJECT_PROMPT_GUIDE.md`');
        expect(prompt).toContain('`src/data/celestialCatalog.ts`');
        expect(prompt).toContain('HOW TO MAKE IT');
        expect(prompt).toContain('Procedural recipe (code)');
        expect(prompt).toContain(`art-source/objects/${entry.id}/${files.master}`);
        expect(prompt).toContain(`assets/objects/${entry.id}/${files.runtime}`);
        expect(prompt).toContain(`art-source/objects/${entry.id}/manifest.json`);
        expect(prompt).toContain(`art-source/objects/${entry.id}/report.md`);
        expect(prompt).toContain(`Do not modify anything outside`);
        expect(prompt).toContain('Begin now.');
      }
      expect(localPrompt).toContain('You have access to the current working folder');
      expect(localPrompt).not.toContain('pull request');
      expect(localPrompt).toContain('STOP CONDITION');
      expect(githubPrompt).toContain('https://github.com/yodaspiritus-ctrl/astrolab-school');
      expect(githubPrompt).toContain('REPOSITORY SETUP');
      expect(githubPrompt).toContain(`create and switch to a new branch named \`art/${entry.id}\``);
      expect(githubPrompt).toContain('Do not embed, print, or commit tokens or credentials.');
      expect(githubPrompt).toContain('COMMIT, PUSH, AND OPEN A PULL REQUEST');
      expect(githubPrompt).toContain('Do not merge the pull request.');
      expect(agentIndex).toContain(`| ${name} | \`${entry.id}\` | [\`local/${entry.id}.md\`](agent-prompts/local/${entry.id}.md) | [\`github/${entry.id}.md\`](agent-prompts/github/${entry.id}.md) |`);
    }
  });

  it('writes a standalone visual prompt file with exact sizes and no repository requirements', () => {
    expect(visualPrompts).toContain('Visual AI Prompts');
    expect(visualPrompts).toContain('no repository, GitHub, or local workspace access');
    expect(visualPrompts).toContain('## Output rules');
    expect(visualPrompts).toContain('## Quick reference');
    expect(visualPrompts).not.toContain('github.com');
    expect(visualPrompts).not.toContain('pull request');
    expect(visualPrompts).not.toContain('current working folder');
    expect(visualPrompts).not.toContain('art-source/objects');
    expect(visualPrompts).not.toContain('agent-prompts');
    for (const entry of CELESTIAL_CATALOG) {
      const name = objectName(entry.id);
      const files = getAssetFileNames(entry);
      const sprite = entry.prompt.style === 'deep-sky-sprite';
      expect(visualPrompts).toContain(`### ${name}`);
      expect(visualPrompts).toContain(getFullPrompt(entry));
      expect(visualPrompts).toContain(getNegativePrompt(entry));
      expect(visualPrompts).toContain(files.master);
      expect(visualPrompts).toContain(files.runtime);
      expect(visualPrompts).toContain(
        sprite ? '2048 × 2048 px PNG' : '4096 × 2048 px PNG',
      );
      expect(visualPrompts).toContain(sprite ? '1024 × 1024 px WebP' : '2048 × 1024 px WebP');
    }
  });

  it('documents the complete list instead of a planned second batch', () => {
    expect(doc).not.toContain('## Batch 2 (planned)');
    expect(doc).toContain('the **Sun**, the **eight planets**, the **Moon**, and the **nine deep-sky objects**');
    expect(doc).toContain('**Equirectangular maps (2:1, 4096×2048 master):** Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Moon.');
    expect(doc).toContain('**Square sprites (2048×2048 master, additive):** Orion (M42), Crab (M1), Pleiades (M45), Lagoon (M8), Eagle (M16), Omega (M17), Ring (M57), Dumbbell (M27), Owl (M97).');
  });
});
