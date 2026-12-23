import { inflateRawSync } from "node:zlib";

const END = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
/** The end record is 22 bytes, then a comment of at most 64 KB. */
const END_BYTES = 22;
const MAX_COMMENT_BYTES = 0xffff;

function endRecordAt(zip: Buffer): number {
  const lowest = Math.max(0, zip.length - END_BYTES - MAX_COMMENT_BYTES);
  for (let at = zip.length - END_BYTES; at >= lowest; at -= 1) {
    if (zip.readUInt32LE(at) === END) return at;
  }
  throw new RangeError("no end record");
}

function find(zip: Buffer, name: string, maxBytes: number): Buffer | null {
  const end = endRecordAt(zip);
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  for (let index = 0; index < count; index += 1) {
    if (zip.readUInt32LE(at) !== CENTRAL) throw new RangeError("bad entry");
    const method = zip.readUInt16LE(at + 10);
    const packedBytes = zip.readUInt32LE(at + 20);
    const nameBytes = zip.readUInt16LE(at + 28);
    const skip = zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    const local = zip.readUInt32LE(at + 42);
    if (zip.toString("utf8", at + 46, at + 46 + nameBytes) === name) {
      if (zip.readUInt32LE(local) !== LOCAL) throw new RangeError("bad entry");
      const start =
        local +
        30 +
        zip.readUInt16LE(local + 26) +
        zip.readUInt16LE(local + 28);
      const packed = zip.subarray(start, start + packedBytes);
      if (packed.length !== packedBytes) throw new RangeError("cut off");
      if (method === 8) {
        return inflateRawSync(packed, { maxOutputLength: maxBytes });
      }
      if (method !== 0 || packedBytes > maxBytes) {
        throw new RangeError("unreadable entry");
      }
      return Buffer.from(packed);
    }
    at += 46 + nameBytes + skip;
  }
  return null;
}

/**
 * One file out of a ZIP, or null when it is not in there. Throws a plain
 * Error when the ZIP is damaged or the file is larger than `maxBytes`.
 */
export function readZipEntry(
  zip: Buffer,
  name: string,
  maxBytes: number,
): Buffer | null {
  try {
    return find(zip, name, maxBytes);
  } catch {
    // Offsets outside the file, or data that does not unpack.
    throw new Error("This file is not a ZIP we can read");
  }
}
