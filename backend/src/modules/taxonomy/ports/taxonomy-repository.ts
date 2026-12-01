import type {
  AdminCategory,
  AdminTag,
  CreateCategoryInput,
  CreateTagInput,
  TaxonomyPage,
  UpdateCategoryInput,
  UpdateTagInput,
} from "../domain/taxonomy.js";

export interface TaxonomyRepository {
  categoryExists(id: string): Promise<boolean>;
  tagsExist(ids: string[]): Promise<boolean>;
  findCategories(index: number, size: number): Promise<TaxonomyPage<AdminCategory>>;
  findTags(index: number, size: number): Promise<TaxonomyPage<AdminTag>>;
  findCategoryById(id: string): Promise<AdminCategory | null>;
  findTagById(id: string): Promise<AdminTag | null>;
  createCategory(input: CreateCategoryInput): Promise<AdminCategory>;
  updateCategory(id: string, input: UpdateCategoryInput): Promise<AdminCategory | null>;
  deleteCategory(id: string): Promise<boolean>;
  createTag(input: CreateTagInput): Promise<AdminTag>;
  updateTag(id: string, input: UpdateTagInput): Promise<AdminTag | null>;
  deleteTag(id: string): Promise<boolean>;
}
