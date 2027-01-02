import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CELESTIAL_CATALOG,
  CELESTIAL_CATALOG_IDS,
  getAssetFileNames,
  getCatalogEntry,
  type CatalogObjectId,
} from '../../src/data/celestialCatalog';
import { readImageDimensions } from '../../src/domain/imageSize';
import {
  EMPTY_OBJECT_MANIFEST,
  OBJECT_MANIFEST_VERSION,
  OBJECT_RUNTIME_MAX_BYTES,
  expectedAssetDimensions,
  objectRuntimeUrl,
  parseObjectManifest,
  resolveObjectAsset,
  safeParseObjectManifest,
  validateRuntimeAsset,
  type ObjectRuntimeAsset,
} from '../../src/domain/objectAssets';

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52], 8);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

function webpVp8xHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(40);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  bytes.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  bytes.set([0x56, 0x50, 0x38, 0x58], 12); // VP8X
  const view = new DataView(bytes.buffer);
  const w = width - 1;
  const h = height - 1;
  bytes[24] = w & 0xff;
  bytes[25] = (w >> 8) & 0xff;
  bytes[26] = (w >> 16) & 0xff;
  bytes[27] = h & 0xff;
  bytes[28] = (h >> 8) & 0xff;
  bytes[29] = (h >> 16) & 0xff;
  void view;
  return bytes;
}

function webpVp8lHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(40);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes.set([0x56, 0x50, 0x38, 0x4c], 12); // VP8L
  bytes[20] = 0x2f;
  const bits = ((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14);
  bytes[21] = bits & 0xff;
  bytes[22] = (bits >> 8) & 0xff;
  bytes[23] = (bits >> 16) & 0xff;
  bytes[24] = (bits >> 24) & 0xff;
  return bytes;
}

function validAsset(id: CatalogObjectId): ObjectRuntimeAsset {
  const entry = getCatalogEntry(id);
  const files = getAssetFileNames(entry);
  const expected = expectedAssetDimensions(entry);
  return {
    objectId: id,
    runtimeFile: `assets/objects/${id}/${files.runtime}`,
    source: 'ai',
    width: expected.runtime.width,
    height: expected.runtime.height,
  };
}

describe('image header reader', () => {
  it('reads PNG, WebP (VP8X and VP8L), and JPEG dimensions', () => {
    expect(readImageDimensions(pngHeader(4096, 2048))).toEqual({
      width: 4096,
      height: 2048,
      format: 'png',
    });
    expect(readImageDimensions(webpVp8xHeader(2048, 1024))).toEqual({
      width: 2048,
      height: 1024,
      format: 'webp',
    });
    expect(readImageDimensions(webpVp8lHeader(1024, 1024))).toEqual({
      width: 1024,
      height: 1024,
      format: 'webp',
    });
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x20,
      0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01,
    ]);
    expect(readImageDimensions(jpeg)).toEqual({ width: 32, height: 16, format: 'jpeg' });
    expect(readImageDimensions(new Uint8Array(4))).toBeNull();
  });

  it('reads the real texture headers shipped in assets/textures', () => {
    for (const [file, width, height] of [
      ['earth.jpg', 2048, 1024],
      ['sun.jpg', 2048, 1024],
      ['saturn-ring.png', 2048, 125],
    ] as const) {
      const path = fileURLToPath(new URL(`../../assets/textures/${file}`, import.meta.url));
      const dimensions = readImageDimensions(readFileSync(path));
      expect(dimensions, file).not.toBeNull();
      expect(dimensions!.width, file).toBe(width);
      expect(dimensions!.height, file).toBe(height);
    }
  });
});

describe('object runtime manifest', () => {
  it('derives the expected master and runtime sizes from the catalog style', () => {
    expect(expectedAssetDimensions(getCatalogEntry('sun'))).toEqual({
      master: { width: 4096, height: 2048 },
      runtime: { width: 2048, height: 1024 },
      aspect: '2:1',
    });
    expect(expectedAssetDimensions(getCatalogEntry('m42'))).toEqual({
      master: { width: 2048, height: 2048 },
      runtime: { width: 1024, height: 1024 },
      aspect: '1:1',
    });
  });

  it('accepts a well-formed entry for every catalog object', () => {
    for (const id of CELESTIAL_CATALOG_IDS) {
      expect(validateRuntimeAsset(id, validAsset(id))).toEqual([]);
    }
  });

  it('rejects wrong sizes, paths, sources, and unknown ids', () => {
    const wrongSize = { ...validAsset('sun'), width: 1024, height: 1024 };
    expect(validateRuntimeAsset('sun', wrongSize).join(' ')).toContain('2048×1024');

    const wrongPath = { ...validAsset('sun'), runtimeFile: 'assets/objects/mars/x.webp' };
    expect(validateRuntimeAsset('sun', wrongPath).join(' ')).toContain('runtimeFile must be');

    const traversal = {
      ...validAsset('sun'),
      runtimeFile: 'assets/objects/sun/../mars/sun-photosphere-runtime-2048x1024.webp',
    };
    expect(validateRuntimeAsset('sun', traversal).join(' ')).toContain('must not contain');

    const wrongSource = { ...validAsset('sun'), source: 'stock-photo' };
    expect(validateRuntimeAsset('sun', wrongSource).join(' ')).toContain('source must be one of');

    expect(validateRuntimeAsset('pluto', validAsset('sun')).join(' ')).toContain('Unknown');
    expect(validateRuntimeAsset('sun', null).join(' ')).toContain('must be an object');
  });

  it('parses a manifest, skips bad entries, and resolves assets by id', () => {
    const manifest = parseObjectManifest({
      version: OBJECT_MANIFEST_VERSION,
      objects: {
        sun: validAsset('sun'),
        mars: { ...validAsset('mars'), width: 1 },
        m42: validAsset('m42'),
      },
    });
    expect(Object.keys(manifest.objects).sort()).toEqual(['m42', 'sun']);
    expect(resolveObjectAsset('sun', manifest)?.runtimeFile).toBe(
      'assets/objects/sun/sun-photosphere-runtime-2048x1024.webp',
    );
    expect(resolveObjectAsset('mars', manifest)).toBeNull();
    expect(resolveObjectAsset('sun', null)).toBeNull();
  });

  it('treats a broken manifest as empty instead of throwing', () => {
    expect(safeParseObjectManifest(null)).toEqual(EMPTY_OBJECT_MANIFEST);
    expect(safeParseObjectManifest({ version: 99, objects: {} })).toEqual(
      EMPTY_OBJECT_MANIFEST,
    );
    expect(safeParseObjectManifest({ version: 1, objects: [] })).toEqual(
      EMPTY_OBJECT_MANIFEST,
    );
    expect(() => parseObjectManifest({ version: 2, objects: {} })).toThrow(/version/);
  });

  it('maps a repository runtime path onto the public assets base', () => {
    expect(objectRuntimeUrl(validAsset('moon'))).toBe(
      'objects/moon/moon-albedo-runtime-2048x1024.webp',
    );
    expect(OBJECT_RUNTIME_MAX_BYTES).toBe(1_500_000);
  });

  it('ships an index file that every catalog object can be looked up in', () => {
    const indexPath = fileURLToPath(
      new URL('../../assets/objects/manifest.json', import.meta.url),
    );
    const manifest = parseObjectManifest(JSON.parse(readFileSync(indexPath, 'utf8')));
    expect(manifest.version).toBe(OBJECT_MANIFEST_VERSION);
    for (const id of CELESTIAL_CATALOG_IDS) {
      const asset = manifest.objects[id];
      if (!asset) continue;
      expect(validateRuntimeAsset(id, asset)).toEqual([]);
    }
    expect(CELESTIAL_CATALOG.length).toBe(19);
  });
});
