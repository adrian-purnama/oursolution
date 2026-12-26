import sharp from "sharp";

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif"]);
const MAX_DIMENSION = 512;
const MAX_SCREENSHOT_DIMENSION = 1600;
const MAX_INPUT_PIXELS = 40_000_000;

export type NormalizedImage = {
  buffer: Buffer;
  contentType: "image/png" | "image/webp";
};

/**
 * Decodes an uploaded raster image and re-encodes it as a bounded PNG, or a
 * larger WebP for a `screenshot`, whose text must stay readable. The format
 * is detected from the bytes, never from the client's content type.
 */
export async function normalizeImage(
  input: Buffer,
  { screenshot = false } = {},
): Promise<NormalizedImage> {
  try {
    const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS });
    const { format } = await image.metadata();

    if (!format || !ALLOWED_FORMATS.has(format)) {
      throw new Error("unsupported format");
    }

    const size = screenshot ? MAX_SCREENSHOT_DIMENSION : MAX_DIMENSION;
    const resized = image.rotate().resize(size, size, {
      fit: "inside",
      withoutEnlargement: true,
    });
    if (screenshot) {
      const buffer = await resized.webp({ quality: 82 }).toBuffer();
      return { buffer, contentType: "image/webp" };
    }
    return {
      buffer: await resized.png().toBuffer(),
      contentType: "image/png",
    };
  } catch {
    throw new Error("File must be a JPEG, PNG, WebP, GIF or AVIF image");
  }
}
