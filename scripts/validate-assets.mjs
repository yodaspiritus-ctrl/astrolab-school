import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const REQUIRED_MANIFEST_FIELDS = [
  'objectId',
  'objectName',
  'assetKind',
  'masterFile',
  'runtimeFile',
  'dimensions',
  'aspectRatio',
  'source',
  'modelOrTool',
  'modelVersion',
  'promptUsed',
  'negativePromptUsed',
  'seedOrAttempt',
  'generatedAtUtc',
  'licenseOrUsageNote',
  'validation',
];

function asObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value
    : null;
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function main() {
  const server = await createServer({
    root: repoRoot,
    configFile: path.join(repoRoot, 'vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  try {
    const catalog = await server.ssrLoadModule('/src/data/celestialCatalog.ts');
    const assets = await server.ssrLoadModule('/src/domain/objectAssets.ts');
    const imageSize = await server.ssrLoadModule('/src/domain/imageSize.ts');

    const issues = [];
    const accepted = {};
    const pending = [];

    for (const entry of catalog.CELESTIAL_CATALOG) {
      const files = catalog.getAssetFileNames(entry);
      const expected = assets.expectedAssetDimensions(entry);
      const sourceDir = path.join(repoRoot, 'art-source', 'objects', entry.id);
      const manifestPath = path.join(sourceDir, 'manifest.json');
      const runtimePath = path.join(
        repoRoot,
        'assets',
        'objects',
        entry.id,
        files.runtime,
      );

      if (!existsSync(manifestPath)) {
        pending.push(entry.id);
        continue;
      }

      const objectIssues = [];
      let manifest;
      try {
        manifest = await readJson(manifestPath);
      } catch (error) {
        issues.push(`${entry.id}: manifest.json is not valid JSON (${error.message})`);
        continue;
      }
      const record = asObject(manifest);
      if (!record) {
        issues.push(`${entry.id}: manifest.json must contain a JSON object`);
        continue;
      }

      for (const field of REQUIRED_MANIFEST_FIELDS) {
        if (!(field in record)) {
          objectIssues.push(`manifest is missing field "${field}"`);
        }
      }
      if (record.objectId !== entry.id) {
        objectIssues.push(`objectId must be "${entry.id}"`);
      }
      if (record.source !== 'ai' && record.source !== 'procedural') {
        objectIssues.push('source must be "ai" or "procedural"');
      }

      const expectedMasterRel = `art-source/objects/${entry.id}/${files.master}`;
      const expectedRuntimeRel = `assets/objects/${entry.id}/${files.runtime}`;
      if (record.masterFile !== expectedMasterRel) {
        objectIssues.push(`masterFile must be "${expectedMasterRel}"`);
      }
      if (record.runtimeFile !== expectedRuntimeRel) {
        objectIssues.push(`runtimeFile must be "${expectedRuntimeRel}"`);
      }

      const masterPath = path.join(repoRoot, expectedMasterRel);
      if (!existsSync(masterPath)) {
        objectIssues.push(`missing master file ${expectedMasterRel}`);
      } else {
        const bytes = await readFile(masterPath);
        const dimensions = imageSize.readImageDimensions(bytes);
        if (!dimensions) {
          objectIssues.push('master file is not a readable PNG/JPEG/WebP');
        } else {
          if (dimensions.format !== 'png') {
            objectIssues.push(`master must be PNG, found ${dimensions.format}`);
          }
          if (
            dimensions.width !== expected.master.width ||
            dimensions.height !== expected.master.height
          ) {
            objectIssues.push(
              `master must be ${expected.master.width}×${expected.master.height}, got ${dimensions.width}×${dimensions.height}`,
            );
          }
        }
      }

      if (!existsSync(runtimePath)) {
        objectIssues.push(`missing runtime file ${expectedRuntimeRel}`);
      } else {
        const runtimeBytes = await readFile(runtimePath);
        const dimensions = imageSize.readImageDimensions(runtimeBytes);
        if (!dimensions) {
          objectIssues.push('runtime file is not a readable PNG/JPEG/WebP');
        } else {
          if (dimensions.format !== 'webp') {
            objectIssues.push(`runtime must be WebP, found ${dimensions.format}`);
          }
          if (
            dimensions.width !== expected.runtime.width ||
            dimensions.height !== expected.runtime.height
          ) {
            objectIssues.push(
              `runtime must be ${expected.runtime.width}×${expected.runtime.height}, got ${dimensions.width}×${dimensions.height}`,
            );
          }
        }
        const runtimeStat = await stat(runtimePath);
        if (runtimeStat.size > assets.OBJECT_RUNTIME_MAX_BYTES) {
          objectIssues.push(
            `runtime file is ${runtimeStat.size} bytes; limit is ${assets.OBJECT_RUNTIME_MAX_BYTES}`,
          );
        }
      }

      if (objectIssues.length > 0) {
        issues.push(...objectIssues.map((issue) => `${entry.id}: ${issue}`));
        continue;
      }

      const runtimeStat = await stat(runtimePath);
      const runtimeDimensions = imageSize.readImageDimensions(
        await readFile(runtimePath),
      );
      accepted[entry.id] = {
        objectId: entry.id,
        runtimeFile: expected.runtimeFile,
        source: record.source,
        width: runtimeDimensions.width,
        height: runtimeDimensions.height,
        ...(typeof record.licenseOrUsageNote === 'string'
          ? { licenseOrUsageNote: record.licenseOrUsageNote }
          : {}),
      };

      const indexIssues = assets.validateRuntimeAsset(entry.id, accepted[entry.id]);
      if (indexIssues.length > 0) issues.push(...indexIssues);
      const runtimeSizeKb = Math.round(runtimeStat.size / 1024);
      console.log(
        `ok   ${entry.id.padEnd(8)} ${record.source.padEnd(10)} runtime ${runtimeSizeKb} kB`,
      );
    }

    const existingIndexPath = path.join(repoRoot, assets.OBJECT_MANIFEST_PATH);
    let existingIndex = null;
    if (existsSync(existingIndexPath)) {
      try {
        existingIndex = await readJson(existingIndexPath);
      } catch (error) {
        issues.push(
          `${assets.OBJECT_MANIFEST_PATH} is not valid JSON (${error.message})`,
        );
      }
    }

    const existingObjects = asObject(existingIndex?.objects) ?? {};
    const index = { version: assets.OBJECT_MANIFEST_VERSION, objects: {} };
    for (const id of catalog.CELESTIAL_CATALOG_IDS) {
      if (accepted[id]) index.objects[id] = accepted[id];
      else if (existingObjects[id]) index.objects[id] = existingObjects[id];
    }
    const serialized = `${JSON.stringify(index, null, 2)}\n`;

    if (checkOnly) {
      const current = existsSync(existingIndexPath)
        ? await readFile(existingIndexPath, 'utf8')
        : null;
      if (current !== serialized) {
        issues.push(
          `${assets.OBJECT_MANIFEST_PATH} is stale; run \`pnpm assets:validate\``,
        );
      }
    } else if (existingIndex === null || JSON.stringify(existingIndex) !== JSON.stringify(index)) {
      await mkdir(path.dirname(existingIndexPath), { recursive: true });
      await writeFile(existingIndexPath, serialized, 'utf8');
      console.log(`wrote ${assets.OBJECT_MANIFEST_PATH}`);
    }

    if (pending.length > 0) {
      console.log(
        `pending (no manifest yet): ${pending.join(', ')}`,
      );
    }

    if (issues.length > 0) {
      console.error('\nAsset validation failed:');
      for (const issue of issues) console.error(`- ${issue}`);
      process.exitCode = 1;
      return;
    }

    const count = Object.keys(index.objects).length;
    console.log(
      checkOnly
        ? `Asset manifest is up to date (${count} of ${catalog.CELESTIAL_CATALOG.length} objects with assets).`
        : `Validated ${count} of ${catalog.CELESTIAL_CATALOG.length} objects with runtime assets.`,
    );
  } finally {
    await server.close();
  }
}

await main();
