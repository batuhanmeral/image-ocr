interface VisionSymbol {
  text?: string;
  confidence?: number;
}

interface VisionAnnotation {
  text?: string;
  pages?: {
    blocks?: { paragraphs?: { words?: { symbols?: VisionSymbol[] }[] }[] }[];
  }[];
}

export function readVisionText(annotation?: VisionAnnotation): string {
  const text = annotation?.text ?? "";
  let cursor = 0;
  let lastReplacement = 0;
  const parts: string[] = [];
  // Keep the provider's original whitespace and punctuation between symbols.
  for (const page of annotation?.pages ?? []) {
    for (const block of page.blocks ?? []) {
      for (const paragraph of block.paragraphs ?? []) {
        for (const word of paragraph.words ?? []) {
          for (const symbol of word.symbols ?? []) {
            if (!symbol.text) continue;
            const start = text.indexOf(symbol.text, cursor);
            if (start < 0) continue;
            cursor = start + symbol.text.length;
            if (symbol.confidence !== undefined && symbol.confidence < 0.45) {
              parts.push(text.slice(lastReplacement, start), "�");
              lastReplacement = cursor;
            }
          }
        }
      }
    }
  }
  return parts.join("") + text.slice(lastReplacement);
}

export async function recognizeWithVision(
  image: Buffer,
  languageHints: string[],
  key: string,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(
    "https://vision.googleapis.com/v1/images:annotate",
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      cache: "no-store",
      redirect: "error",
      signal,
      body: JSON.stringify({
        requests: [
          {
            image: { content: image.toString("base64") },
            features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
            imageContext: { languageHints },
          },
        ],
      }),
    },
  );
  if (!response.ok) throw new Error("Vision request failed");
  const payload = await response.json();
  const result = payload?.responses?.[0];
  if (!result || result.error) throw new Error("Vision annotation failed");
  return readVisionText(result.fullTextAnnotation);
}
