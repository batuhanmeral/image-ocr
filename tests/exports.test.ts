import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createTextExport } from "../lib/exports.ts";

test("TXT retains edited Turkish text, whitespace, and punctuation in UTF-8", async () => {
  const input = "Çağrı, ışık!\r\n\r\n  Öğrenci\tşüphe. ";
  const { blob, filename } = createTextExport(
    input,
    "Notlar.Tarama.JPEG",
    "txt",
  );
  assert.equal(filename, "Notlar.Tarama.txt");
  assert.deepEqual(
    new Uint8Array(await blob.arrayBuffer()),
    new TextEncoder().encode(input),
  );
  assert.match(blob.type, /^text\/plain/);
});

test("Word downloads contain a document part and preserve blank lines, tabs and literal markup", async () => {
  const { unzipSync, strFromU8 } = await import("fflate");
  const { blob, filename } = createTextExport(
    "çğıöşü & <w:p>\r\n\r\n  son\tsatır  ",
    "foto.webp",
    "docx",
  );
  assert.equal(filename, "foto.docx");
  assert.equal(
    blob.type,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );
  const parts = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  assert.match(strFromU8(parts["_rels/.rels"]), /Target="word\/document.xml"/);
  assert.match(
    strFromU8(parts["[Content_Types].xml"]),
    /PartName="\/word\/document.xml"/,
  );
  const document = strFromU8(parts["word/document.xml"]);
  assert.equal(document.match(/<w:p>/g)?.length, 3);
  assert.match(document, /çğıöşü &amp; &lt;w:p&gt;/);
  assert.match(
    document,
    /xml:space="preserve">  son<\/w:t><w:tab\/><w:t xml:space="preserve">satır  </,
  );
});

test("Word replaces characters disallowed by XML and preserves supplementary characters", async () => {
  const { unzipSync, strFromU8 } = await import("fflate");
  const { blob } = createTextExport("A\u0000B\ud800C𐰀", "image.png", "docx");
  const parts = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  assert.match(strFromU8(parts["word/document.xml"]), /A�B�C𐰀/);
});

test("download names discard path components and use a fallback for empty image names", () => {
  assert.equal(
    createTextExport("a", "../özel/çağrı.png", "txt").filename,
    "çağrı.txt",
  );
  assert.equal(createTextExport("a", ".jpeg", "docx").filename, "metin.docx");
});
