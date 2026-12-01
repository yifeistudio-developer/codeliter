import type {
  AdminCategory,
  AdminTag,
  CreateCategoryInput,
  CreateTagInput,
  TaxonomyPage,
  UpdateCategoryInput,
  UpdateTagInput,
} from "../domain/taxonomy.js";
import type { TaxonomyRepository } from "../ports/taxonomy-repository.js";

export class ManageTaxonomy {
  constructor(private readonly taxonomy: TaxonomyRepository) {}

  listCategories(index: number, size: number): Promise<TaxonomyPage<AdminCategory>> {
    return this.taxonomy.findCategories(index, size);
  }

  listTags(index: number, size: number): Promise<TaxonomyPage<AdminTag>> {
    return this.taxonomy.findTags(index, size);
  }

  getCategory(id: string): Promise<AdminCategory | null> {
    return this.taxonomy.findCategoryById(id);
  }

  getTag(id: string): Promise<AdminTag | null> {
    return this.taxonomy.findTagById(id);
  }

  createCategory(input: CreateCategoryInput): Promise<AdminCategory> {
    return this.taxonomy.createCategory(input);
  }

  updateCategory(id: string, input: UpdateCategoryInput): Promise<AdminCategory | null> {
    return this.taxonomy.updateCategory(id, input);
  }

  deleteCategory(id: string): Promise<boolean> {
    return this.taxonomy.deleteCategory(id);
  }

  createTag(input: CreateTagInput): Promise<AdminTag> {
    return this.taxonomy.createTag(input);
  }

  updateTag(id: string, input: UpdateTagInput): Promise<AdminTag | null> {
    return this.taxonomy.updateTag(id, input);
  }

  deleteTag(id: string): Promise<boolean> {
    return this.taxonomy.deleteTag(id);
  }
}
