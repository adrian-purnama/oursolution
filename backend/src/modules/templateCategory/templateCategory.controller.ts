import type { Request, Response } from "express";
import type { TemplateCategoryOutDto } from "../../dto/template.dto";
import { fail, ok } from "../../utils/respond";
import { parseRouteId } from "../../validation/parseParam";
import {
  parseCreateTemplateCategoryDto,
  parseUpdateTemplateCategoryDto,
} from "../../validation/template";
import { templateCategoryService } from "./templateCategory.service";

export class TemplateCategoryController {
  list = async (_req: Request, res: Response) => {
    try {
      const data = await templateCategoryService.list();
      return ok<TemplateCategoryOutDto[]>(res, "Categories retrieved", data);
    } catch (error) {
      return fail(res, error, "Failed to load the categories");
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const data = await templateCategoryService.create(
        parseCreateTemplateCategoryDto(req.body),
      );
      return ok<TemplateCategoryOutDto>(res, "Category created", data, 201);
    } catch (error) {
      return fail(res, error, "Failed to create the category");
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const data = await templateCategoryService.update(
        parseRouteId(req.params.id),
        parseUpdateTemplateCategoryDto(req.body),
      );
      return ok<TemplateCategoryOutDto>(res, "Category saved", data);
    } catch (error) {
      return fail(res, error, "Failed to save the category");
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      await templateCategoryService.remove(parseRouteId(req.params.id));
      return ok(res, "Category deleted", null);
    } catch (error) {
      return fail(res, error, "Failed to delete the category");
    }
  };
}
