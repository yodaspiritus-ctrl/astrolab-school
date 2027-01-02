You are working inside the AstroLab School repository. You have access to the current working folder. Your task is to produce the visual asset for ONE celestial object and then stop. Do not modify anything outside `art-source/objects/mercury/` and `assets/objects/mercury/`.

TARGET OBJECT
- Name: Mercury
- Object id: `mercury`
- Asset kind: flat 2:1 equirectangular surface map (texture wrapped on a sphere in the app)

READ FIRST (these files are the source of truth; do not rely on memory or invent details)
- `docs/CELESTIAL_OBJECTS.md` — find and read the section "## Mercury".
- `docs/OBJECT_PROMPT_GUIDE.md` — follow every rule on style, formats, naming, validation, and licensing.
- `src/data/celestialCatalog.ts` — find the entry with id `mercury`; use its prompt, negative prompt, output spec, and procedural recipe.
- `src/data/bodies.ts` — the existing description and reference facts for this object.
- If you cannot read these files, stop and ask for access to the repository folder instead of guessing.

PRODUCE
- A flat 2:1 equirectangular surface map: master 4096×2048 px PNG (sRGB), runtime derivative 2048×1024 px WebP.
- Use the exact Image prompt and Negative prompt from the compendium entry. Neutral even lighting, no black background, no stars, no terminator, left and right edges must wrap seamlessly.

HOW TO MAKE IT
- If you have an image-generation tool, generate the master from the object prompt, applying the negative prompt if the tool supports it. Iterate until it passes validation.
- If you have no image-generation tool, do NOT stop and do NOT use a stock, web, or random image. Render the asset with code following the "Procedural recipe (code)" for this object (Python/Node/Canvas/shader or any local renderer you can run), and state clearly that it is code-made.
- Do not use the existing files in `assets/textures/` as your generated output; those CC BY 4.0 files are only the app fallback.
- Do not invent extra objects, labels, borders, spacecraft, or text. Do not edit app source, the catalog, generated docs, tests, or other assets.

SAVE (create folders if needed; write only here)
- `art-source/objects/mercury/mercury-albedo-master-4096x2048.png` — source master image. It lives outside the Vite public folder and is not shipped to the browser.
- `assets/objects/mercury/mercury-albedo-runtime-2048x1024.webp` — runtime derivative for the app (this folder is the Vite public folder).
- `art-source/objects/mercury/manifest.json` — include: objectId, objectName, assetKind, masterFile, runtimeFile, dimensions, aspectRatio, source ("ai" or "procedural"), modelOrTool, modelVersion, promptUsed, negativePromptUsed, seedOrAttempt, generatedAtUtc, licenseOrUsageNote, validation (the checks and their results). Use repository-relative paths for masterFile and runtimeFile.
- `art-source/objects/mercury/report.md` — short summary of what you made, how, which tools you used, and the validation results.

VALIDATE (iterate until every check passes; report anything you could not verify)
- Exact 4096×2048 master and 2048×1024 runtime, 2:1 aspect; left and right edges wrap with no visible seam; no text, labels, watermark, border, black space, star field, terminator, or unrelated moons/rings; the object’s palette and subject match the prompt; the negative-prompt items are absent.
- Check the file format and runtime file size; keep runtime derivatives optimized.

STOP CONDITION
When the files above exist and validation passes, stop. Do not start another object, do not update the app, and do not regenerate any documentation.

FINAL RESPONSE
Return a short summary: object, source (ai or procedural), master/runtime file paths and dimensions, manifest path, validation results (pass/fail per check), and any caveats.

Begin now.
