import { Types, type HydratedDocument } from "mongoose";
import type {
  CreateTemplateCategoryDto,
  TemplateCategoryOutDto,
  UpdateTemplateCategoryDto,
} from "../../dto/template.dto";
import { ProductModel } from "../../models/product/product.model";
import type { TemplateCategoryInterface } from "../../models/templateCategory/templateCategory.interface";
import { TemplateCategoryModel } from "../../models/templateCategory/templateCategory.model";
import { UserError } from "../../utils/userError";

type CategoryDoc = HydratedDocument<TemplateCategoryInterface>;

function rethrowDuplicate(error: unknown): never {
  if ((error as { code?: unknown } | null)?.code === 11000) {
    throw new UserError("A category with this name already exists", 409);
  }
  throw error;
}

/** The categories website templates can be in (Admin, Websites, Templates). */
export class TemplateCategoryService {
  private async toOut(category: CategoryDoc): Promise<TemplateCategoryOutDto> {
    return {
      id: category.id as string,
      name: category.name,
      kind: category.kind,
      isActive: category.isActive,
      templateCount: await ProductModel.countDocuments({
        "template.categoryIds": category._id,
        deletedAt: null,
      }).exec(),
    };
  }

  async list(): Promise<TemplateCategoryOutDto[]> {
    const categories = await TemplateCategoryModel.find()
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1 })
      .exec();
    return Promise.all(categories.map((category) => this.toOut(category)));
  }

  async create(
    input: CreateTemplateCategoryDto,
  ): Promise<TemplateCategoryOutDto> {
    const category =
      await TemplateCategoryModel.create(input).catch(rethrowDuplicate);
    return this.toOut(category);
  }

  async update(
    id: string,
    patch: UpdateTemplateCategoryDto,
  ): Promise<TemplateCategoryOutDto> {
    const category = await TemplateCategoryModel.findByIdAndUpdate(
      id,
      { $set: patch },
      { returnDocument: "after" },
    )
      .exec()
      .catch(rethrowDuplicate);
    if (!category) throw new UserError("Category not found", 404);
    return this.toOut(category);
  }

  /** Deletes it and takes it off every template that is in it. */
  async remove(id: string): Promise<void> {
    const category = await TemplateCategoryModel.findByIdAndDelete(id).exec();
    if (!category) throw new UserError("Category not found", 404);
    await ProductModel.updateMany(
      { "template.categoryIds": category._id },
      { $pull: { "template.categoryIds": category._id } },
    ).exec();
  }

  /** Refuses a category that was deleted since the page loaded. */
  async assertExist(ids: Types.ObjectId[]): Promise<void> {
    if (ids.length === 0) return;
    const found = await TemplateCategoryModel.countDocuments({
      _id: { $in: ids },
    }).exec();
    if (found < ids.length) {
      throw new Error(
        "A category you picked was deleted. Reload the page and pick again",
      );
    }
  }
}

export const templateCategoryService = new TemplateCategoryService();
