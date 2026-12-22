import type { Request, Response } from "express";
import type { TemplateGalleryOutDto } from "../../dto/template.dto";
import { fail, ok } from "../../utils/respond";
import { visitorOf } from "../payment/billingRegion";
import { websiteTemplateService } from "./websiteTemplate.service";

export class WebsiteTemplateController {
  /** Public: the templates to pick from, priced for the visitor. */
  gallery = async (req: Request, res: Response) => {
    try {
      const { userId, region } = await visitorOf(req);
      const data = await websiteTemplateService.gallery(userId, region);
      return ok<TemplateGalleryOutDto>(res, "Templates retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the templates");
    }
  };
}
