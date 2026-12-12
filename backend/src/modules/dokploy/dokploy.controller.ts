import type { Request, Response } from "express";
import type {
  DokployProjectOutDto,
  DokployProjectResourcesOutDto,
} from "../../dto/dokploy.dto";
import { dokployService } from "./dokploy.service";
import { fail, ok } from "../../utils/respond";
import { parseDokployId } from "../../validation/customApp";

export class DokployController {
  /** The projects on the Dokploy server, for choosing where a product deploys. */
  listProjects = async (_req: Request, res: Response) => {
    try {
      const data = await dokployService.listProjects();
      return ok<DokployProjectOutDto[]>(
        res,
        "Dokploy projects retrieved",
        data,
      );
    } catch (error) {
      return fail(res, error, "Failed to list Dokploy projects");
    }
  };

  /** What runs in one project, for choosing what a customer controls. */
  getProject = async (req: Request, res: Response) => {
    try {
      const data = await dokployService.projectResources(
        parseDokployId(req.params.projectId, "project"),
      );
      return ok<DokployProjectResourcesOutDto>(
        res,
        "Dokploy project retrieved",
        data,
      );
    } catch (error) {
      return fail(res, error, "Failed to load the Dokploy project");
    }
  };
}
