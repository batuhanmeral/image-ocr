import { recognizeWithVision } from "../../../lib/cloud-vision.ts";
import { isErrorKey, type ErrorKey } from "../../../lib/i18n.ts";
import {
  imageMediaType,
  validateImageDimensions,
} from "../../../lib/images.ts";

export const runtime = "nodejs";

const maxBytes = 7 * 1024 * 1024;
const languageHints = new Map([
  ["tur", ["tr"]],
  ["eng", ["en"]],
  ["tur+eng", ["tr", "en"]],
]);
let windowStart = 0;
let requests = 0;
let inFlight = 0;

// Errors are message keys; the client shows them in the user's language.
function result(payload: { text: string } | { error: ErrorKey }, status: number) {
  return Response.json(payload, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

async function readImage(
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
): Promise<Buffer | null> {
  signal.throwIfAborted();
  const reader = body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", cancel, { once: true });
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) return Buffer.concat(chunks, length);
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const key = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  if (!key)
    return result({ error: "cloudNotConfigured" }, 503);

  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? url.host;
  const sameHost =
    origin === url.protocol + "//" + host || origin === "https://" + host;
  if (request.headers.get("x-ocr-consent") !== "1" || !sameHost) {
    return result({ error: "cloudConsent" }, 403);
  }
  const hints = languageHints.get(url.searchParams.get("lang") ?? "");
  if (!hints) return result({ error: "cloudLanguage" }, 400);
  const type = request.headers.get("content-type");
  if (type !== "image/png" && type !== "image/jpeg" && type !== "image/webp") {
    return result({ error: "cloudType" }, 415);
  }
  const tooLarge = { error: "cloudTooLarge" } as const;
  if (Number(request.headers.get("content-length")) > maxBytes)
    return result(tooLarge, 413);
  if (!request.body) return result({ error: "imageMissing" }, 400);

  const now = Date.now();
  if (now - windowStart >= 60_000) {
    requests = 0;
    windowStart = now;
  }
  if (requests >= 20 || inFlight >= 3) {
    return result({ error: "cloudRateLimited" }, 429);
  }
  inFlight++;
  requests++;
  try {
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(45_000),
    ]);
    const bytes = await readImage(request.body, signal);
    if (!bytes) return result(tooLarge, 413);
    if (imageMediaType(bytes) !== type) {
      return result({ error: "cloudMismatch" }, 415);
    }
    try {
      validateImageDimensions(bytes, type);
    } catch (error) {
      const key = error instanceof Error ? error.message : "";
      return result(
        { error: isErrorKey(key) ? key : "imageUnreadable" },
        422,
      );
    }
    const text = await recognizeWithVision(bytes, hints, key, signal);
    return result({ text }, 200);
  } catch {
    return result({ error: "cloudFailed" }, 502);
  } finally {
    inFlight--;
  }
}
