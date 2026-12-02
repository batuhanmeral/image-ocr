import { recognizeWithVision } from "../../../lib/cloud-vision.ts";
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

function result(payload: { text: string } | { error: string }, status: number) {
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
    return result({ error: "Bulut OCR bu sunucuda yapılandırılmamış." }, 503);

  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? url.host;
  const sameHost =
    origin === url.protocol + "//" + host || origin === "https://" + host;
  if (request.headers.get("x-ocr-consent") !== "1" || !sameHost) {
    return result(
      { error: "Görseli göndermek için uygulamadaki bulut OCR onayı gerekir." },
      403,
    );
  }
  const hints = languageHints.get(url.searchParams.get("lang") ?? "");
  if (!hints) return result({ error: "Desteklenen bir OCR dili seçin." }, 400);
  const type = request.headers.get("content-type");
  if (type !== "image/png" && type !== "image/jpeg" && type !== "image/webp") {
    return result(
      { error: "Bulut OCR için JPG, PNG veya WEBP görseli seçin." },
      415,
    );
  }
  const tooLarge = {
    error: "Bulut OCR için görsel boyutu en fazla 7 MB olabilir.",
  };
  if (Number(request.headers.get("content-length")) > maxBytes)
    return result(tooLarge, 413);
  if (!request.body) return result({ error: "Bir görsel seçin." }, 400);

  const now = Date.now();
  if (now - windowStart >= 60_000) {
    requests = 0;
    windowStart = now;
  }
  if (requests >= 20 || inFlight >= 3) {
    return result(
      {
        error: "Bulut OCR istek sınırına ulaşıldı. Biraz sonra tekrar deneyin.",
      },
      429,
    );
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
      return result(
        { error: "Dosya içeriği seçilen görsel biçimiyle eşleşmiyor." },
        415,
      );
    }
    try {
      validateImageDimensions(bytes, type);
    } catch (error) {
      return result(
        {
          error:
            error instanceof Error
              ? error.message
              : "Görsel boyutları okunamadı.",
        },
        422,
      );
    }
    const text = await recognizeWithVision(bytes, hints, key, signal);
    return result({ text }, 200);
  } catch {
    return result(
      {
        error:
          "Bulut OCR işlemi tamamlanamadı. Tekrar deneyin veya cihazda dönüştürün.",
      },
      502,
    );
  } finally {
    inFlight--;
  }
}
