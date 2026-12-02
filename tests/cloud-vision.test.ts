import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST } from "../app/api/vision/route.ts";
import { readVisionText } from "../lib/cloud-vision.ts";

const testOrigin = "http://localhost:3000";
const testImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==",
  "base64",
);
const originalKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.GOOGLE_CLOUD_VISION_API_KEY;
  else process.env.GOOGLE_CLOUD_VISION_API_KEY = originalKey;
});

function upload(
  headers: Record<string, string> = {},
  body: Uint8Array<ArrayBuffer> = Uint8Array.from(testImage),
  language = "tur%2Beng",
) {
  return new Request(testOrigin + "/api/vision?lang=" + language, {
    method: "POST",
    headers: {
      origin: testOrigin,
      "content-type": "image/png",
      "x-ocr-consent": "1",
      ...headers,
    },
    body,
  });
}

test("marks uncertain repeated symbols at their recognized positions and keeps punctuation, paragraphs and line breaks", () => {
  const block = {
    paragraphs: [
      {
        words: [
          {
            symbols: [
              { text: "İ", confidence: 1 },
              { text: "ş", confidence: 0.99 },
              { text: "!" },
            ],
          },
          {
            symbols: [
              { text: "İ", confidence: 0.19 },
              { text: "ş", confidence: 0.45 },
            ],
          },
          { symbols: [{ text: "A", confidence: 0.95 }] },
        ],
      },
    ],
  };
  assert.equal(
    readVisionText({ text: "İş!\n\nİş\nA\n", pages: [{ blocks: [block] }] }),
    "İş!\n\n�ş\nA\n",
  );
  assert.equal(readVisionText(undefined), "");
});

test("requires configuration, consent and same-origin requests before forwarding bytes", async (t) => {
  const external = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected upload");
  });
  delete process.env.GOOGLE_CLOUD_VISION_API_KEY;
  assert.equal((await POST(upload())).status, 503);
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  const refused = await POST(upload({ "x-ocr-consent": "0" }));
  assert.equal(refused.status, 403);
  assert.deepEqual(await refused.json(), { error: "cloudConsent" });
  assert.equal(
    (await POST(upload({ origin: "https://unrelated.example" }))).status,
    403,
  );
  assert.equal(external.mock.callCount(), 0);
});

test("accepts same-host browser requests behind a TLS-terminating proxy", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ responses: [{}] }),
  );
  const result = await POST(
    upload({ host: "example.test", origin: "https://example.test" }),
  );
  assert.equal(result.status, 200);
});

test("validates declared and streamed size, content type, image signature and language", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  const external = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected upload");
  });
  assert.equal(
    (await POST(upload({ "content-length": String(8 * 1024 * 1024) }))).status,
    413,
  );
  assert.equal(
    (await POST(upload({}, new Uint8Array(7 * 1024 * 1024 + 1)))).status,
    413,
  );
  assert.equal(
    (await POST(upload({ "content-type": "text/plain" }))).status,
    415,
  );
  assert.equal(
    (await POST(upload({ "content-type": "image/jpeg" }))).status,
    415,
  );
  assert.equal(
    (await POST(upload({}, Uint8Array.from([1, 2, 3])))).status,
    415,
  );
  assert.equal((await POST(upload({}, undefined, "invalid"))).status, 400);
  const oversized = Uint8Array.from(testImage);
  const dimensions = new DataView(oversized.buffer);
  dimensions.setUint32(16, 50_000);
  dimensions.setUint32(20, 50_000);
  assert.equal((await POST(upload({}, oversized))).status, 422);
  assert.equal(external.mock.callCount(), 0);
});

test("cancels stalled uploads when the client disconnects", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  const external = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected upload");
  });
  const controller = new AbortController();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  const request = new Request(upload(), {
    body,
    duplex: "half",
    signal: controller.signal,
  } as RequestInit);
  const pending = POST(request);
  controller.abort();
  const response = await pending;
  assert.ok(response.status >= 400);
  assert.equal(cancelled, true);
  assert.equal(external.mock.callCount(), 0);
});

test("sends one image with document OCR and language hints and disables response caching", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://vision.googleapis.com/v1/images:annotate");
    assert.equal(new Headers(init.headers).get("x-goog-api-key"), "test-only");
    assert.deepEqual(JSON.parse(String(init.body)).requests, [
      {
        image: { content: testImage.toString("base64") },
        features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
        imageContext: { languageHints: ["tr", "en"] },
      },
    ]);
    return Response.json({
      responses: [{ fullTextAnnotation: { text: "Çiğ köfte.\n" } }],
    });
  });
  const result = await POST(upload());
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control") ?? "", /no-store/);
  assert.deepEqual(await result.json(), { text: "Çiğ köfte.\n" });
});

test("provider errors exclude upstream diagnostics from client responses", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      responses: [{ error: { code: 13, message: "upstream diagnostics" } }],
    }),
  );
  const result = await POST(upload());
  assert.equal(result.status, 502);
  const payload = await result.json();
  assert.equal(payload.error, "cloudFailed");
});

test("caps requests in each process to limit usage even when client addresses change", async (t) => {
  process.env.GOOGLE_CLOUD_VISION_API_KEY = "test-only";
  let current = Date.now() + 120_000;
  t.mock.method(Date, "now", () => current);
  const external = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ responses: [{}] }),
  );
  for (let i = 0; i < 20; i++) {
    assert.equal(
      (await POST(upload({ "x-forwarded-for": "192.0.2." + i }))).status,
      200,
    );
  }
  assert.equal((await POST(upload())).status, 429);
  assert.equal(external.mock.callCount(), 20);
  current += 60_001;
  assert.equal((await POST(upload())).status, 200);
});
