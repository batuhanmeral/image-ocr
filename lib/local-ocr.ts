import { validateImage } from "./images.ts";

export type OcrLanguage = "tur" | "eng" | "tur+eng";

type RecognizedSymbol = { text: string; confidence: number };
type RecognizedWord = RecognizedSymbol & { symbols?: RecognizedSymbol[] };
type RecognizedLine = { text: string; words: RecognizedWord[] };
type RecognizedBlock = { paragraphs: { lines: RecognizedLine[] }[] };

function markWord(word: RecognizedWord) {
  if (!word.symbols?.length) return word.confidence < 45 ? "�" : word.text;
  return word.symbols
    .map((symbol) => (symbol.confidence < 45 ? "�" : symbol.text))
    .join("");
}

function formatLine(line: RecognizedLine) {
  const original = line.text.replace(/[\r\n]+$/, "");
  let output = "";
  let offset = 0;
  for (const word of line.words) {
    const index = original.indexOf(word.text, offset);
    if (!word.text || index < 0) continue;
    output += original.slice(offset, index) + markWord(word);
    offset = index + word.text.length;
  }
  return output + original.slice(offset);
}

export function formatRecognition(
  blocks: RecognizedBlock[] | null,
  fallback: string,
) {
  if (!blocks?.length) return fallback.trimEnd();
  return blocks
    .flatMap((block) => block.paragraphs)
    .map((paragraph) => paragraph.lines.map(formatLine).join("\n"))
    .filter((paragraph) => paragraph.trim().length > 0)
    .join("\n\n");
}

// Stretch the useful luminance range, smooth similar neighbors, then sharpen edges gently.
export function enhancePixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
) {
  const count = width * height;
  const gray = new Uint8Array(count);
  const histogram = new Uint32Array(256);
  for (let i = 0; i < count; i++) {
    const offset = i * 4;
    const luma = Math.round(
      0.299 * rgba[offset] +
        0.587 * rgba[offset + 1] +
        0.114 * rgba[offset + 2],
    );
    gray[i] = luma;
    histogram[luma]++;
  }
  const tail = count * 0.01;
  let low = 0,
    high = 255;
  let dark = histogram[low],
    bright = histogram[high];
  while (low < 255 && dark < tail) dark += histogram[++low];
  while (high > 0 && bright < tail) bright += histogram[--high];
  const range = high - low;
  const scale = range > 15 ? Math.min(2.3, 255 / range) : 1;
  const center = range > 15 ? (high + low) / 2 : 127.5;
  const neighbors = [-width, width, -1, 1];

  for (let i = 0; i < count; i++) {
    const sample = gray[i];
    let value = sample;
    const x = i % width;
    if (x > 0 && x + 1 < width && i >= width && i + width < count) {
      let similar = sample * 2,
        weight = 2,
        sum = 0;
      for (const delta of neighbors) {
        const neighbor = gray[i + delta];
        sum += neighbor;
        if (Math.abs(neighbor - sample) < 18) {
          similar += neighbor;
          weight++;
        }
      }
      value = similar / weight + 0.2 * (similar / weight - sum / 4);
    }
    const enhanced = (value - center) * scale + 127.5;
    const offset = i * 4;
    rgba[offset] = rgba[offset + 1] = rgba[offset + 2] = enhanced;
  }
}

async function prepareCanvas(file: File, enhance: boolean) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("Görsel açılamadı. Dosya bozuk olabilir.");
    }
    const scale = Math.min(
      1,
      3000 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: enhance });
    if (!context) throw new Error("Tarayıcınız görsel işlemeyi desteklemiyor.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (enhance) {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      enhancePixels(pixels.data, canvas.width, canvas.height);
      context.putImageData(pixels, 0, 0);
    }
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function recognizeLocal(
  file: File,
  lang: OcrLanguage,
  onProgress: (fraction: number) => void,
  enhance = true,
): Promise<string> {
  await validateImage(file);
  const canvas = await prepareCanvas(file, enhance);
  onProgress(0.04);
  const { default: tesseract } = await import("tesseract.js");
  let progress = 0.04;
  const worker = await new Promise<import("tesseract.js").Worker>(
    (resolve, reject) => {
      void tesseract
        .createWorker(lang, tesseract.OEM.LSTM_ONLY, {
          workerPath: "/ocr/worker.min.js",
          corePath: "/ocr",
          langPath: "/ocr",
          cachePath: "image2text-v1",
          workerBlobURL: false,
          errorHandler: () =>
            reject(new Error("Metin tanıma motoru başlatılamadı.")),
          logger: (message) => {
            const p = Math.max(0, Math.min(1, message.progress));
            let next = progress;
            if (message.status === "loading language traineddata")
              next = 0.05 + p * 0.15;
            if (message.status === "recognizing text") next = 0.2 + p * 0.79;
            progress = Math.max(progress, next);
            onProgress(progress);
          },
        })
        .then(resolve, () =>
          reject(new Error("Metin tanıma motoru yüklenemedi.")),
        );
    },
  );
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: tesseract.PSM.AUTO,
      preserve_interword_spaces: "1",
      user_defined_dpi: "300",
    });
    const { data } = await worker.recognize(
      canvas,
      {},
      { text: true, blocks: true },
    );
    const result = formatRecognition(data.blocks, data.text);
    onProgress(1);
    return result;
  } catch {
    throw new Error(
      "Metin tanıma tamamlanamadı. Başka bir görselle tekrar deneyin.",
    );
  } finally {
    canvas.width = canvas.height = 0;
    await worker.terminate();
  }
}
