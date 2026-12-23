import { Types } from "mongoose";
import {
  deleteFileIfExists,
  openDownload,
  uploadFile,
  type GridFsFileResult,
} from "./gridfs";

/** Private: the plugin ZIPs we put on customers' websites. */
const BUCKET = "websitePlugins";

export async function uploadPluginFile(opts: {
  buffer: Buffer;
  filename: string;
  key: string;
}): Promise<GridFsFileResult> {
  return uploadFile(BUCKET, {
    buffer: opts.buffer,
    filename: opts.filename,
    contentType: "application/zip",
    metadata: { key: opts.key },
  });
}

export async function deletePluginFile(
  id: string | Types.ObjectId,
): Promise<void> {
  await deleteFileIfExists(BUCKET, id);
}

export async function readPluginFile(
  id: string | Types.ObjectId,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of openDownload(BUCKET, id)) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}
