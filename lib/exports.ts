import { strToU8, zipSync } from "fflate";

export type ExportFormat = "txt" | "docx";

const wordMime =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const documentNamespace =
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const packageNamespace = "http://schemas.openxmlformats.org/package/2006";
const relationshipType =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument";
const xmlHeader = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function escapeXml(value: string): string {
  return value
    .replace(/[^\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, "�")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function createWordBlob(text: string): Blob {
  const paragraphs = text.split(/\r\n|\n|\r/).map((line) => {
    const runs = line
      .split("\t")
      .map((part) => '<w:t xml:space="preserve">' + escapeXml(part) + "</w:t>");
    return "<w:p><w:r>" + runs.join("<w:tab/>") + "</w:r></w:p>";
  });

  const document =
    xmlHeader +
    '<w:document xmlns:w="' +
    documentNamespace +
    '"><w:body>' +
    paragraphs.join("") +
    "</w:body></w:document>";
  const contentTypes =
    xmlHeader +
    '<Types xmlns="' +
    packageNamespace +
    '/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    "</Types>";
  const relationships =
    xmlHeader +
    '<Relationships xmlns="' +
    packageNamespace +
    '/relationships">' +
    '<Relationship Id="rId1" Type="' +
    relationshipType +
    '" Target="word/document.xml"/></Relationships>';

  const archive = zipSync({
    "[Content_Types].xml": strToU8(contentTypes),
    "_rels/.rels": strToU8(relationships),
    "word/document.xml": strToU8(document),
  });
  return new Blob([new Uint8Array(archive)], { type: wordMime });
}

export function createTextExport(
  text: string,
  name: string,
  format: ExportFormat,
) {
  const basename = name.split(/[\\/]/).pop() ?? "";
  const stem = basename.replace(/\.(jpe?g|png|webp)$/i, "").trim() || "metin";
  const blob =
    format === "docx"
      ? createWordBlob(text)
      : new Blob([text], { type: "text/plain;charset=utf-8" });
  return { blob, filename: stem + "." + format };
}

export function downloadText(
  text: string,
  name: string,
  format: ExportFormat,
): void {
  const { blob, filename } = createTextExport(text, name, format);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
