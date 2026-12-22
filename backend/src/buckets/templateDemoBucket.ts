import { Types } from "mongoose";
import { deleteFileIfExists, getBucket, uploadFile } from "./gridfs";

/** Public: the rendered pages and files of website template demos. */
const BUCKET = "templateDemos";

export async function saveDemoFile(opts: {
  productId: Types.ObjectId;
  /** One render; a new one replaces the old as a whole. */
  buildId: Types.ObjectId;
  path: string;
  contentType: string;
  body: Buffer;
}): Promise<void> {
  await uploadFile(BUCKET, {
    buffer: opts.body,
    filename: opts.path,
    contentType: opts.contentType,
    metadata: { productId: opts.productId, buildId: opts.buildId },
  });
}

export async function openDemoFile(buildId: Types.ObjectId, path: string) {
  const [file] = await getBucket(BUCKET)
    .find({ filename: path, "metadata.buildId": buildId })
    .limit(1)
    .toArray();
  if (!file) return null;
  return {
    contentType: String(file.metadata?.contentType),
    sizeBytes: file.length,
    stream: getBucket(BUCKET).openDownloadStream(file._id),
  };
}

/** Deletes one build, or every build of a product except `keep`. */
export async function deleteDemoFiles(
  where:
    | { buildId: Types.ObjectId }
    | { productId: Types.ObjectId; keep?: Types.ObjectId },
): Promise<void> {
  const filter =
    "buildId" in where
      ? { "metadata.buildId": where.buildId }
      : {
          "metadata.productId": where.productId,
          ...(where.keep ? { "metadata.buildId": { $ne: where.keep } } : {}),
        };
  for await (const file of getBucket(BUCKET).find(filter)) {
    await deleteFileIfExists(BUCKET, file._id);
  }
}
