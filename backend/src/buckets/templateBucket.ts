import { Types } from "mongoose";
import {
  deleteFileIfExists,
  openDownload,
  uploadFile,
  type GridFsFileResult,
} from "./gridfs";

/**
 * Private: the site exports of website templates. Customers pay for these,
 * so only admin routes read them.
 */
const BUCKET = "websiteTemplates";

export async function uploadTemplateFile(opts: {
  buffer: Buffer;
  filename: string;
  productId: Types.ObjectId;
}): Promise<GridFsFileResult> {
  return uploadFile(BUCKET, {
    buffer: opts.buffer,
    filename: opts.filename,
    contentType: "application/zip",
    metadata: { productId: opts.productId },
  });
}

export async function deleteTemplateFile(
  id: string | Types.ObjectId,
): Promise<void> {
  await deleteFileIfExists(BUCKET, id);
}

export function openTemplateDownload(id: string | Types.ObjectId) {
  return openDownload(BUCKET, id);
}
