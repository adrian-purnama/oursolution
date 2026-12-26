import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { env } from "../../environment/env";
import { templateDemoService } from "./templateDemo.service";

/**
 * Public: website template demos, at /demo/<slug>/…. They run their own
 * scripts, so they are served from this API's address, never the app's,
 * where the sign-in token is kept. The app shows them in a frame.
 */
const router = Router();

const FRAME_ANCESTORS = [env.frontendUrl, env.appBaseUrl]
  .map((url) => new URL(url).origin)
  .join(" ");

router.get(
  /^\/([a-z0-9-]+)(\/.*)?$/,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = String(req.params[0]);
      const path = req.params[1];
      if (!path) return res.redirect(301, `${req.baseUrl}/${slug}/`);

      // As sent: `params` is decoded, and files are kept by encoded path.
      const file = await templateDemoService.open(
        slug,
        req.path.slice(slug.length + 1),
      );
      if (!file) return next();

      res.status(file.status);
      res.setHeader("Content-Type", file.contentType);
      res.setHeader("Content-Length", file.sizeBytes);
      res.setHeader("X-Robots-Tag", "noindex");
      // File names change with their content; pages keep theirs.
      res.setHeader(
        "Cache-Control",
        file.asset ? "public, max-age=86400" : "no-cache",
      );
      // Instead of the API's own: each page carries its site's policy.
      res.removeHeader("X-Frame-Options");
      res.setHeader(
        "Content-Security-Policy",
        `frame-ancestors 'self' ${FRAME_ANCESTORS}`,
      );
      file.stream.on("error", next).pipe(res);
      return;
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
