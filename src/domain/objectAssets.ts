/**
 * Runtime asset manifest for the celestial compendium.
 *
 * Generated masters, `manifest.json`, and reports live in `art-source/objects/<id>/`
 * (outside the Vite public folder). `scripts/validate-assets.mjs` checks those
 * per-object manifests and writes the compact index used by the app:
 * `assets/objects/manifest.json`. The app only ever reads this index and the
 * runtime WebP derivatives under `assets/objects/<id>/`.
 *
 * The functions here are pure so the browser, the validator script, and the
 * unit suite all share one implementation.
 */
import {
  CELESTIAL_CATALOG_IDS,
  getAssetFileNames,
  getCatalogEntry,
  type CatalogObjectId,
  type CelestialCatalogEntry,
} from '../data/celestialCatalog';

export const OBJECT_MANIFEST_VERSION = 1 as const;
export const OBJECT_MANIFEST_PATH = 'assets/objects/manifest.json';
/** 1.5 MB keeps the 2048 × 1024 maps and 1024 × 1024 sprites lightweight. */
export const OBJECT_RUNTIME_MAX_BYTES = 1_500_000;

export const OBJECT_ASSET_SOURCES = ['ai', 'procedural', 'existing-cc'] as const;
export type ObjectAssetSource = (typeof OBJECT_ASSET_SOURCES)[number];

export interface ObjectRuntimeAsset {
  readonly objectId: CatalogObjectId;
  /** Repository-relative runtime path, e.g. `assets/objects/sun/....webp`. */
  readonly runtimeFile: string;
  readonly source: ObjectAssetSource;
  readonly width: number;
  readonly height: number;
  readonly licenseOrUsageNote?: string;
}

export interface ObjectRuntimeManifest {
  readonly version: typeof OBJECT_MANIFEST_VERSION;
  readonly objects: Readonly<Record<string, ObjectRuntimeAsset>>;
}

export const EMPTY_OBJECT_MANIFEST: ObjectRuntimeManifest = {
  version: OBJECT_MANIFEST_VERSION,
  objects: {},
};

export interface AssetDimensions {
  readonly width: number;
  readonly height: number;
}

/** Expected master and runtime sizes derived from the catalog style. */
export function expectedAssetDimensions(entry: CelestialCatalogEntry): {
  readonly master: AssetDimensions;
  readonly runtime: AssetDimensions;
  readonly aspect: '2:1' | '1:1';
} {
  if (entry.prompt.style === 'deep-sky-sprite') {
    return {
      master: { width: 2048, height: 2048 },
      runtime: { width: 1024, height: 1024 },
      aspect: '1:1',
    };
  }
  return {
    master: { width: 4096, height: 2048 },
    runtime: { width: 2048, height: 1024 },
    aspect: '2:1',
  };
}

function isSource(value: unknown): value is ObjectAssetSource {
  return (
    typeof value === 'string' &&
    (OBJECT_ASSET_SOURCES as readonly string[]).includes(value)
  );
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isCatalogId(value: unknown): value is CatalogObjectId {
  return (
    typeof value === 'string' &&
    (CELESTIAL_CATALOG_IDS as readonly string[]).includes(value)
  );
}

/** Explain why a runtime manifest entry is unusable, or return an empty list. */
export function validateRuntimeAsset(
  objectId: string,
  candidate: unknown,
): string[] {
  const issues: string[] = [];
  if (!isCatalogId(objectId)) {
    return [`Unknown compendium object id: ${objectId}`];
  }
  if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
    return [`${objectId}: manifest entry must be an object`];
  }
  const entry = candidate as Record<string, unknown>;
  const catalogEntry = getCatalogEntry(objectId);
  const expectedFiles = getAssetFileNames(catalogEntry);
  const expected = expectedAssetDimensions(catalogEntry);

  if (entry.objectId !== objectId) {
    issues.push(`${objectId}: manifest objectId must equal "${objectId}"`);
  }
  if (typeof entry.runtimeFile !== 'string') {
    issues.push(`${objectId}: runtimeFile must be a string`);
  } else {
    const exact = `assets/objects/${objectId}/${expectedFiles.runtime}`;
    if (entry.runtimeFile !== exact) {
      issues.push(`${objectId}: runtimeFile must be "${exact}"`);
    }
    if (entry.runtimeFile.includes('..')) {
      issues.push(`${objectId}: runtimeFile must not contain ".."`);
    }
  }
  if (!isSource(entry.source)) {
    issues.push(
      `${objectId}: source must be one of ${OBJECT_ASSET_SOURCES.join(', ')}`,
    );
  }
  if (!isPositiveInteger(entry.width) || !isPositiveInteger(entry.height)) {
    issues.push(`${objectId}: width and height must be positive integers`);
  } else if (
    entry.width !== expected.runtime.width ||
    entry.height !== expected.runtime.height
  ) {
    issues.push(
      `${objectId}: runtime must be ${expected.runtime.width}×${expected.runtime.height} (${expected.aspect}), got ${entry.width}×${entry.height}`,
    );
  }
  if (
    entry.licenseOrUsageNote !== undefined &&
    typeof entry.licenseOrUsageNote !== 'string'
  ) {
    issues.push(`${objectId}: licenseOrUsageNote must be a string when present`);
  }
  return issues;
}

/**
 * Parse the shipped runtime index. Malformed roots throw; individual entries
 * that fail validation are skipped so one bad asset cannot break the app.
 */
export function parseObjectManifest(value: unknown): ObjectRuntimeManifest {
  if (value === null || value === undefined) return EMPTY_OBJECT_MANIFEST;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Object manifest must be a JSON object');
  }
  const root = value as Record<string, unknown>;
  if (root.version !== OBJECT_MANIFEST_VERSION) {
    throw new Error(
      `Unsupported object manifest version: ${String(root.version)}`,
    );
  }
  const rawObjects = root.objects;
  if (
    rawObjects === null ||
    typeof rawObjects !== 'object' ||
    Array.isArray(rawObjects)
  ) {
    throw new Error('Object manifest "objects" must be an object');
  }
  const objects: Record<string, ObjectRuntimeAsset> = {};
  for (const [objectId, candidate] of Object.entries(
    rawObjects as Record<string, unknown>,
  )) {
    if (validateRuntimeAsset(objectId, candidate).length > 0) continue;
    const entry = candidate as Record<string, unknown>;
    objects[objectId] = {
      objectId: objectId as CatalogObjectId,
      runtimeFile: entry.runtimeFile as string,
      source: entry.source as ObjectAssetSource,
      width: entry.width as number,
      height: entry.height as number,
      ...(typeof entry.licenseOrUsageNote === 'string'
        ? { licenseOrUsageNote: entry.licenseOrUsageNote }
        : {}),
    };
  }
  return { version: OBJECT_MANIFEST_VERSION, objects };
}

/** Parse without ever throwing; a broken index behaves like an empty one. */
export function safeParseObjectManifest(value: unknown): ObjectRuntimeManifest {
  try {
    return parseObjectManifest(value);
  } catch {
    return EMPTY_OBJECT_MANIFEST;
  }
}

export function resolveObjectAsset(
  objectId: string,
  manifest: ObjectRuntimeManifest | null | undefined,
): ObjectRuntimeAsset | null {
  if (!manifest) return null;
  return manifest.objects[objectId] ?? null;
}

/**
 * Convert a repository-relative runtime path into a URL relative to the Vite
 * public base (`assets/` is the publicDir, so `assets/objects/x.webp` is
 * served at `<base>objects/x.webp`).
 */
export function objectRuntimeUrl(asset: ObjectRuntimeAsset): string {
  return asset.runtimeFile.replace(/^assets\//, '');
}
