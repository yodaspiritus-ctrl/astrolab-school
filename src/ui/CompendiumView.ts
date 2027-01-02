import {
  CELESTIAL_CATALOG,
  getAssetFileNames,
  getCatalogEntry,
  getFullPrompt,
  getNegativePrompt,
  isDeepSkyCatalogId,
  type CatalogObjectId,
  type CelestialCatalogEntry,
} from '../data/celestialCatalog';
import type { BodyId } from '../data/bodies';
import { getLocalizedBody } from '../i18n/content';
import { getFacts, type Fact } from '../domain/facts';
import { getDeepSkyObject } from '../domain/deepSky';
import {
  EMPTY_OBJECT_MANIFEST,
  objectRuntimeUrl,
  resolveObjectAsset,
  safeParseObjectManifest,
  type ObjectRuntimeManifest,
} from '../domain/objectAssets';
import { paintNebulaSprite } from '../domain/nebulaPainter';
import { formatFixed, t } from '../i18n/translate';

const GROUPS: readonly {
  readonly key: string;
  readonly ids: readonly CatalogObjectId[];
}[] = [
  { key: 'compendium.group.stars', ids: ['sun'] },
  {
    key: 'compendium.group.planets',
    ids: [
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ],
  },
  { key: 'compendium.group.moon', ids: ['moon'] },
  {
    key: 'compendium.group.deepSky',
    ids: ['m42', 'm1', 'm45', 'm8', 'm16', 'm17', 'm57', 'm27', 'm97'],
  },
];

const PREVIEW_CANVAS_SIZE = 512;

export interface CompendiumViewOptions {
  /** The student picked an object from the list. */
  readonly onSelect: (id: CatalogObjectId) => void;
  /** Polite screen-reader status messages. */
  readonly onAnnounce: (message: string) => void;
}

interface CompendiumObjectInfo {
  readonly id: CatalogObjectId;
  readonly name: string;
  readonly kicker: string;
  readonly tagline: string;
  readonly description: string;
  readonly highlight: string;
  readonly facts: readonly Fact[];
  readonly entry: CelestialCatalogEntry;
}

/** The localized display name of a compendium object. */
export function compendiumObjectName(id: CatalogObjectId): string {
  return isDeepSkyCatalogId(id) ? t(`deepSky.${id}`) : getLocalizedBody(id).name;
}

/** Load the shipped runtime asset index; a missing file means "no AI assets yet". */
export async function loadObjectManifest(): Promise<ObjectRuntimeManifest> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}objects/manifest.json`, {
      cache: 'no-cache',
    });
    if (!response.ok) return EMPTY_OBJECT_MANIFEST;
    return safeParseObjectManifest(await response.json());
  } catch {
    return EMPTY_OBJECT_MANIFEST;
  }
}

export class CompendiumView {
  private readonly root: HTMLElement;
  private readonly options: CompendiumViewOptions;
  private manifest: ObjectRuntimeManifest = EMPTY_OBJECT_MANIFEST;
  private selectedId: CatalogObjectId = 'sun';
  private readonly buttons = new Map<CatalogObjectId, HTMLButtonElement>();
  private detailHost: HTMLElement | null = null;

  constructor(root: HTMLElement, options: CompendiumViewOptions) {
    this.root = root;
    this.options = options;
    this.render('sun');
  }

  /** Swap in a freshly loaded runtime manifest and redraw the current object. */
  setManifest(manifest: ObjectRuntimeManifest): void {
    this.manifest = manifest;
    this.select(this.selectedId);
  }

  /** Highlight an object in the list and redraw its detail column. */
  select(id: CatalogObjectId): void {
    this.selectedId = id;
    for (const [buttonId, button] of this.buttons) {
      button.setAttribute('aria-pressed', String(buttonId === id));
    }
    if (this.detailHost) this.renderDetail(this.detailHost, id);
  }

  get selected(): CatalogObjectId {
    return this.selectedId;
  }

  get assetCount(): number {
    return Object.keys(this.manifest.objects).length;
  }

  private render(selectedId: CatalogObjectId): void {
    this.selectedId = selectedId;
    this.buttons.clear();
    this.root.replaceChildren();

    const header = document.createElement('header');
    header.className = 'compendium-header';
    const kicker = document.createElement('p');
    kicker.className = 'compendium-kicker';
    kicker.textContent = t('compendium.kicker');
    const title = document.createElement('h2');
    title.className = 'compendium-title';
    title.textContent = t('compendium.title');
    const subtitle = document.createElement('p');
    subtitle.className = 'compendium-subtitle';
    subtitle.textContent = t('compendium.subtitle');
    header.append(kicker, title, subtitle);

    const layout = document.createElement('div');
    layout.className = 'compendium-layout';

    const list = document.createElement('nav');
    list.className = 'compendium-list';
    list.setAttribute('aria-label', t('compendium.listAria'));
    for (const group of GROUPS) {
      const section = document.createElement('section');
      section.className = 'compendium-group';
      const heading = document.createElement('h3');
      heading.className = 'compendium-group-title';
      heading.textContent = t(group.key);
      section.append(heading);
      for (const id of group.ids) {
        const entry = getCatalogEntry(id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'compendium-item';
        button.setAttribute('aria-pressed', String(id === selectedId));
        button.dataset.objectId = id;
        button.setAttribute('aria-label', t('compendium.open', { name: compendiumObjectName(id) }));
        const dot = document.createElement('span');
        dot.className = 'compendium-dot';
        dot.setAttribute('aria-hidden', 'true');
        dot.style.setProperty('--dot', entry.recipe.palette[0] ?? '#9fb0d0');
        const label = document.createElement('span');
        label.textContent = compendiumObjectName(id);
        button.append(dot, label);
        button.addEventListener('click', () => this.options.onSelect(id));
        this.buttons.set(id, button);
        section.append(button);
      }
      list.append(section);
    }

    const detail = document.createElement('article');
    detail.className = 'compendium-detail';
    this.detailHost = detail;
    this.renderDetail(detail, selectedId);

    layout.append(list, detail);
    this.root.append(header, layout);
  }

  private objectInfo(id: CatalogObjectId): CompendiumObjectInfo {
    const entry = getCatalogEntry(id);
    if (isDeepSkyCatalogId(id)) {
      const object = getDeepSkyObject(id);
      if (!object) throw new Error(`Unknown deep-sky object: ${id}`);
      return {
        id,
        name: t(`deepSky.${id}`),
        kicker: `${object.catalog} · ${t(`deepSky.kind.${object.kind}`)}`,
        tagline: t('deepSky.kicker'),
        description: t(`deepSky.${id}.description`),
        highlight: t(`deepSky.${id}.highlight`),
        facts: [
          {
            label: t('deepSky.fact.type'),
            value: t(`deepSky.kind.${object.kind}`),
          },
          { label: t('deepSky.fact.catalog'), value: object.catalog },
          {
            label: t('deepSky.fact.distance'),
            value: `${formatFixed(object.distanceLy, 0)} ${t('deepSky.lightYears')}`,
          },
          {
            label: t('deepSky.fact.size'),
            value: `${formatFixed(object.angularSizeArcMin, 1)} ${t('deepSky.arcMinutes')}`,
          },
        ],
        entry,
      };
    }
    const body = getLocalizedBody(id);
    return {
      id,
      name: body.name,
      kicker: body.eyebrow,
      tagline: body.tagline,
      description: body.description,
      highlight: body.highlight,
      facts: getFacts(body),
      entry,
    };
  }

  private renderPreview(info: CompendiumObjectInfo): HTMLElement {
    const { id, entry, name } = info;
    const isSprite = entry.prompt.style === 'deep-sky-sprite';
    const figure = document.createElement('figure');
    figure.className = `compendium-preview ${isSprite ? 'compendium-preview--sprite' : 'compendium-preview--map'}`;

    const media = document.createElement('div');
    media.className = 'compendium-preview-media';
    const asset = resolveObjectAsset(id, this.manifest);
    let sourceLabel: string;

    if (asset) {
      const image = document.createElement('img');
      image.src = `${import.meta.env.BASE_URL}${objectRuntimeUrl(asset)}`;
      image.alt = t('compendium.previewAlt', { name });
      image.width = asset.width;
      image.height = asset.height;
      image.loading = 'lazy';
      media.append(image);
      sourceLabel = t(`compendium.source.${asset.source}`);
    } else if (isDeepSkyCatalogId(id)) {
      const object = getDeepSkyObject(id);
      const canvas = document.createElement('canvas');
      canvas.width = PREVIEW_CANVAS_SIZE;
      canvas.height = PREVIEW_CANVAS_SIZE;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', t('compendium.previewAlt', { name }));
      const context = canvas.getContext('2d');
      if (context && object) paintNebulaSprite(context, PREVIEW_CANVAS_SIZE, object);
      media.append(canvas);
      sourceLabel = t('compendium.source.sprite');
    } else {
      const body = getLocalizedBody(id as BodyId);
      const image = document.createElement('img');
      image.src = `${import.meta.env.BASE_URL}textures/${body.texture}`;
      image.alt = t('compendium.previewAlt', { name });
      image.loading = 'lazy';
      media.append(image);
      sourceLabel = t('compendium.source.texture');
    }

    const badge = document.createElement('figcaption');
    badge.className = 'compendium-badge';
    badge.textContent = sourceLabel;

    figure.append(media, badge);
    if (!asset) {
      const note = document.createElement('p');
      note.className = 'compendium-note';
      note.textContent = t('compendium.noAsset');
      figure.append(note);
    }
    return figure;
  }

  private renderDetail(host: HTMLElement, id: CatalogObjectId): void {
    const info = this.objectInfo(id);
    const { entry } = info;
    host.replaceChildren();

    host.append(this.renderPreview(info));

    const heading = document.createElement('div');
    heading.className = 'compendium-heading';
    const kicker = document.createElement('p');
    kicker.className = 'compendium-kicker';
    kicker.textContent = info.kicker;
    const title = document.createElement('h3');
    title.className = 'compendium-name';
    title.textContent = info.name;
    const tagline = document.createElement('p');
    tagline.className = 'compendium-tagline';
    tagline.textContent = info.tagline;
    heading.append(kicker, title, tagline);

    const description = document.createElement('p');
    description.className = 'compendium-description';
    description.textContent = info.description;

    const facts = document.createElement('dl');
    facts.className = 'info-facts compendium-facts';
    for (const fact of info.facts) {
      const row = document.createElement('div');
      row.className = 'fact';
      const label = document.createElement('dt');
      label.textContent = fact.label;
      const value = document.createElement('dd');
      value.textContent = fact.value;
      row.append(label, value);
      facts.append(row);
    }

    const highlight = document.createElement('div');
    highlight.className = 'info-highlight';
    const highlightLabel = document.createElement('span');
    highlightLabel.className = 'info-highlight-label';
    highlightLabel.textContent = t('info.highlight');
    const highlightText = document.createElement('p');
    highlightText.className = 'info-highlight-text';
    highlightText.textContent = info.highlight;
    highlight.append(highlightLabel, highlightText);

    host.append(heading, description, facts, highlight);

    // AI image prompt with a copy button.
    const promptText = getFullPrompt(entry);
    const promptDetails = this.createDetails(t('compendium.prompt'));
    const promptBody = document.createElement('div');
    promptBody.className = 'compendium-details-body';
    const promptNote = document.createElement('p');
    promptNote.className = 'compendium-note';
    promptNote.textContent = t('compendium.promptNote');
    const promptPre = document.createElement('pre');
    promptPre.className = 'compendium-prompt';
    promptPre.textContent = promptText;
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'compendium-copy';
    copyButton.textContent = t('compendium.copyPrompt');
    copyButton.addEventListener('click', () => {
      void copyText(promptText).then((ok) => {
        copyButton.textContent = t(ok ? 'compendium.copied' : 'compendium.copyFailed');
        this.options.onAnnounce(t(ok ? 'compendium.copied' : 'compendium.copyFailed'));
        window.setTimeout(() => {
          copyButton.textContent = t('compendium.copyPrompt');
        }, 2400);
      });
    });
    promptBody.append(promptNote, promptPre, copyButton);
    promptDetails.append(promptBody);

    // Negative prompt.
    const negativeDetails = this.createDetails(t('compendium.negativePrompt'));
    const negativeBody = document.createElement('div');
    negativeBody.className = 'compendium-details-body';
    const negativePre = document.createElement('pre');
    negativePre.className = 'compendium-prompt';
    negativePre.textContent = getNegativePrompt(entry);
    negativeBody.append(negativePre);
    negativeDetails.append(negativeBody);

    // Procedural recipe.
    const recipeDetails = this.createDetails(t('compendium.recipe'));
    const recipeBody = document.createElement('div');
    recipeBody.className = 'compendium-details-body';
    const recipePre = document.createElement('pre');
    recipePre.className = 'compendium-prompt';
    recipePre.textContent = formatRecipe(entry);
    recipeBody.append(recipePre);
    recipeDetails.append(recipeBody);

    // File paths and the two agent hand-off prompts.
    const filesDetails = this.createDetails(t('compendium.files'));
    const filesBody = document.createElement('div');
    filesBody.className = 'compendium-details-body';
    const filesList = document.createElement('ul');
    filesList.className = 'compendium-file-list';
    const names = getAssetFileNames(entry);
    for (const line of [
      `${t('compendium.master')}: art-source/objects/${entry.id}/${names.master}`,
      `${t('compendium.runtime')}: assets/objects/${entry.id}/${names.runtime}`,
      `${t('compendium.agentLocal')}: docs/agent-prompts/local/${entry.id}.md`,
      `${t('compendium.agentGithub')}: docs/agent-prompts/github/${entry.id}.md`,
    ]) {
      const item = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = line;
      item.append(code);
      filesList.append(item);
    }
    filesBody.append(filesList);
    filesDetails.append(filesBody);

    host.append(promptDetails, negativeDetails, recipeDetails, filesDetails);
  }

  private createDetails(label: string): HTMLDetailsElement {
    const details = document.createElement('details');
    details.className = 'compendium-details';
    const summary = document.createElement('summary');
    summary.textContent = label;
    details.append(summary);
    return details;
  }
}

function formatRecipe(entry: CelestialCatalogEntry): string {
  const recipe = entry.recipe;
  return [
    `${t('compendium.recipeMaps')}: ${recipe.maps}`,
    `${t('compendium.recipeGeometry')}: ${recipe.geometryMaterial}`,
    `${t('compendium.recipePalette')}: ${recipe.palette.join(', ')}`,
    `${t('compendium.recipeLayers')}:`,
    ...recipe.layers.map((layer) => `- ${layer}`),
    `${t('compendium.recipeAnimation')}: ${recipe.animation}`,
    `${t('compendium.recipePerformance')}: ${recipe.performance}`,
    `${t('compendium.recipeFallback')}: ${recipe.fallback}`,
  ].join('\n');
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to a temporary textarea below.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

/** All catalog ids in the order the compendium shows them. */
export const COMPENDIUM_ORDER: readonly CatalogObjectId[] = GROUPS.flatMap(
  (group) => group.ids,
);

// Guard that every object shown by the compendium exists in the catalog.
if (COMPENDIUM_ORDER.length !== CELESTIAL_CATALOG.length) {
  console.warn('Compendium groups do not match the celestial catalog length');
}
