import assert from "node:assert/strict";
import { test } from "node:test";
import { validateImage } from "../lib/images.ts";
import { enhancePixels, formatRecognition } from "../lib/local-ocr.ts";

const fixtures = {
  png: "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACAQAAAABazTCJAAAADElEQVQI12M4wHAAAAMEAYHFO6KpAAAAAElFTkSuQmCC",
  jpeg: "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==",
  webp: "UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAgA0JaQAA3AA/vuUAAA=",
};

function photo(format: keyof typeof fixtures, extension: string, type: string) {
  return new File(
    [Uint8Array.from(Buffer.from(fixtures[format], "base64"))],
    `foto.${extension}`,
    { type },
  );
}

test("allows genuine camera and upload formats, including missing browser MIME metadata", async () => {
  for (const file of [
    photo("png", "PNG", "image/png"),
    photo("jpeg", "jpg", "image/jpeg"),
    photo("jpeg", "jpeg", ""),
    photo("webp", "webp", "image/webp"),
  ])
    await validateImage(file);
});

test("rejects renamed files, MIME mismatches, empty files and prematurely ended headers", async () => {
  for (const file of [
    photo("png", "jpg", "image/jpeg"),
    photo("png", "png", "text/plain"),
    new File([], "empty.jpg"),
    new File(["<svg></svg>"], "file.png", { type: "image/png" }),
    new File([Uint8Array.of(255, 216, 255)], "broken.jpeg"),
  ])
    await assert.rejects(validateImage(file));
});

test("rejects excessive file bytes and dimensions before allocating a decoded bitmap", async () => {
  await assert.rejects(
    validateImage(
      new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.png"),
    ),
    { message: "imageTooLarge" },
  );
  const data = Uint8Array.from(Buffer.from(fixtures.png, "base64"));
  const header = new DataView(data.buffer);
  header.setUint32(16, 30000);
  header.setUint32(20, 30000);
  await assert.rejects(
    validateImage(new File([data], "large.png")),
    { message: "imageTooManyPixels" },
  );
});

test("maintains punctuation, lines and paragraph breaks while marking uncertain glyphs", () => {
  const word = (text: string, confidence = 95) => ({
    text,
    confidence,
    symbols: [...text].map((letter) => ({
      text: letter,
      confidence: letter === "?" ? 18 : confidence,
    })),
  });
  const blocks = [
    {
      paragraphs: [
        {
          lines: [
            { text: "Çığ,  öğle.\n", words: [word("Çığ,"), word("öğle.")] },
            { text: "Güne?\n", words: [word("Güne?")] },
          ],
        },
        { lines: [{ text: "Şişe\n", words: [word("Şişe")] }] },
      ],
    },
  ];
  assert.equal(formatRecognition(blocks, ""), "Çığ,  öğle.\nGüne�\n\nŞişe");
  assert.equal(formatRecognition([], ""), "");
});

test("improves low contrast and preserves a uniform background", () => {
  const width = 7;
  const height = 5;
  const values = Array.from({ length: width * height }, (_, index) =>
    index % width < 3 ? 81 : 179,
  );
  const pixels = new Uint8ClampedArray(
    values.flatMap((value) => [value, value, value, 255]),
  );
  enhancePixels(pixels, width, height);
  assert.ok(pixels[0] < 81);
  assert.ok(pixels[6 * 4] > 179);
  assert.equal(pixels[0], pixels[(1 + width) * 4]);
  assert.equal(pixels[3], 255);
});
