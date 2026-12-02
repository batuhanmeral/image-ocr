export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const extensions: Record<ImageMediaType, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
};

function matches(
  bytes: Uint8Array,
  offset: number,
  pattern: readonly number[],
) {
  return pattern.every((value, index) => bytes[offset + index] === value);
}

function tag(bytes: Uint8Array, offset: number) {
  return String.fromCharCode(...bytes.subarray(offset, offset + 4));
}

export function imageMediaType(bytes: Uint8Array): ImageMediaType | null {
  if (matches(bytes, 0, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
  if (matches(bytes, 0, [255, 216, 255])) return "image/jpeg";
  if (tag(bytes, 0) === "RIFF" && tag(bytes, 8) === "WEBP") return "image/webp";
  return null;
}

function imageDimensions(
  bytes: Uint8Array,
  type: ImageMediaType,
): [number, number] | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === "image/png") {
    if (bytes.length < 33 || tag(bytes, 12) !== "IHDR") return null;
    return [view.getUint32(16), view.getUint32(20)];
  }
  if (type === "image/webp") {
    if (bytes.length < 30) return null;
    switch (tag(bytes, 12)) {
      case "VP8 ":
        if (!matches(bytes, 23, [157, 1, 42])) return null;
        return [
          view.getUint16(26, true) & 0x3fff,
          view.getUint16(28, true) & 0x3fff,
        ];
      case "VP8L": {
        if (bytes[20] !== 47) return null;
        const dimensions = view.getUint32(21, true);
        return [(dimensions & 0x3fff) + 1, ((dimensions >>> 14) & 0x3fff) + 1];
      }
      case "VP8X":
        return [
          1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
          1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
        ];
      default:
        return null;
    }
  }
  // JPEG metadata segments can precede the frame containing the dimensions.
  let cursor = 2;
  while (cursor + 4 <= bytes.length && bytes[cursor] === 255) {
    while (bytes[cursor] === 255) cursor++;
    const marker = bytes[cursor++];
    if (marker === 0xda || marker === 0xd9 || cursor + 2 > bytes.length)
      return null;
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = view.getUint16(cursor);
    if (length < 2 || cursor + length > bytes.length) return null;
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      if (length < 8) return null;
      return [view.getUint16(cursor + 5), view.getUint16(cursor + 3)];
    }
    cursor += length;
  }
  return null;
}

export function validateImageDimensions(
  bytes: Uint8Array,
  type: ImageMediaType,
): void {
  const size = imageDimensions(bytes, type);
  if (!size || !size[0] || !size[1])
    throw new Error("Görsel okunamadı. Dosya bozuk olabilir.");
  if (size[0] * size[1] > MAX_PIXELS)
    throw new Error("Görsel en fazla 40 megapiksel olabilir.");
}

export async function validateImage(file: File): Promise<void> {
  if (!file.size) throw new Error("Dosya boş.");
  if (file.size > MAX_BYTES) throw new Error("Görsel en fazla 10 MB olabilir.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageMediaType(bytes);
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  if (
    !type ||
    !extensions[type].includes(extension) ||
    (file.type && file.type !== type)
  ) {
    throw new Error("Geçerli bir JPG, JPEG, PNG veya WEBP görseli seçin.");
  }
  validateImageDimensions(bytes, type);
}
