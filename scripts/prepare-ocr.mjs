import { copyFile, mkdir, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const output = path.join(projectRoot, "public", "ocr");
await mkdir(output, { recursive: true });

const worker = require.resolve("tesseract.js/dist/worker.min.js");
await copyFile(worker, path.join(output, "worker.min.js"));
await copyFile(
  worker + ".LICENSE.txt",
  path.join(output, "worker.min.js.LICENSE.txt"),
);

const core = path.dirname(
  createRequire(worker).resolve("tesseract.js-core/package.json"),
);
for (const name of await readdir(core)) {
  if (/^tesseract-core.*\.wasm(?:\.js)?$/.test(name)) {
    await copyFile(path.join(core, name), path.join(output, name));
  }
}
for (const language of ["eng", "tur"]) {
  const filename = language + ".traineddata.gz";
  const source = require.resolve(
    `@tesseract.js-data/${language}/4.0.0_best_int/${filename}`,
  );
  await copyFile(source, path.join(output, filename));
}
