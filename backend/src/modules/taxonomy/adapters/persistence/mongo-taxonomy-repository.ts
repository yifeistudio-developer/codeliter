import {
  MongoServerError,
  ObjectId,
  type Collection,
} from "mongodb";
import { ConflictError } from "../../../../shared/domain/errors.js";
import type {
  AdminCategory,
  AdminTag,
  CreateCategoryInput,
  CreateTagInput,
  TaxonomyPage,
  UpdateCategoryInput,
  UpdateTagInput,
} from "../../domain/taxonomy.js";
import type { TaxonomyRepository } from "../../ports/taxonomy-repository.js";

interface CategoryDocument {
  _id: ObjectId;
  name: string;
  slug: string;
  parentId: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

interface TagDocument {
  _id: ObjectId;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ContentReferences {
  categoryId?: ObjectId | null;
  tagIds?: ObjectId[];
}

export class MongoTaxonomyRepository implements TaxonomyRepository {
  constructor(
    private readonly categories: Collection<CategoryDocument>,
    private readonly tags: Collection<TagDocument>,
    private readonly notes: Collection<ContentReferences>,
    private readonly projects: Collection<ContentReferences>,
  ) {}

  async categoryExists(id: string): Promise<boolean> {
    return (await this.categories.countDocuments({ _id: new ObjectId(id) })) > 0;
  }

  async tagsExist(ids: string[]): Promise<boolean> {
    if (ids.length === 0) return true;
    const tagIds = [...new Set(ids)].map((id) => new ObjectId(id));
    return (await this.tags.countDocuments({ _id: { $in: tagIds } })) === tagIds.length;
  }

  async findCategories(index: number, size: number): Promise<TaxonomyPage<AdminCategory>> {
    const documents = await this.categories.find().sort({ name: 1, _id: 1 })
      .skip((index - 1) * size).limit(size).toArray();
    return { items: documents.map(toAdminCategory), index, size };
  }

  async findTags(index: number, size: number): Promise<TaxonomyPage<AdminTag>> {
    const documents = await this.tags.find().sort({ name: 1, _id: 1 })
      .skip((index - 1) * size).limit(size).toArray();
    return { items: documents.map(toAdminTag), index, size };
  }

  async findCategoryById(id: string): Promise<AdminCategory | null> {
    const document = await this.categories.findOne({ _id: new ObjectId(id) });
    return document ? toAdminCategory(document) : null;
  }

  async findTagById(id: string): Promise<AdminTag | null> {
    const document = await this.tags.findOne({ _id: new ObjectId(id) });
    return document ? toAdminTag(document) : null;
  }

  async createCategory(input: CreateCategoryInput): Promise<AdminCategory> {
    const now = new Date();
    const document: CategoryDocument = {
      _id: new ObjectId(),
      name: input.name,
      slug: input.slug,
      parentId: input.parentId ? new ObjectId(input.parentId) : null,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await this.categories.insertOne(document);
    } catch (error) {
      throwIfSlugConflict(error, "Category");
    }
    return toAdminCategory(document);
  }

  async updateCategory(
    id: string,
    input: UpdateCategoryInput,
  ): Promise<AdminCategory | null> {
    const fields: Partial<CategoryDocument> = { updatedAt: new Date() };
    if (input.name !== undefined) fields.name = input.name;
    if (input.slug !== undefined) fields.slug = input.slug;
    if (input.parentId !== undefined) {
      fields.parentId = input.parentId ? new ObjectId(input.parentId) : null;
    }
    try {
      const result = await this.categories.updateOne(
        { _id: new ObjectId(id) },
        { $set: fields },
      );
      if (result.matchedCount === 0) return null;
    } catch (error) {
      throwIfSlugConflict(error, "Category");
    }
    return this.findCategoryById(id);
  }

  async deleteCategory(id: string): Promise<boolean> {
    const categoryId = new ObjectId(id);
    const [usedByNotes, usedByProjects, hasChildren] = await Promise.all([
      this.notes.countDocuments({ categoryId }),
      this.projects.countDocuments({ categoryId }),
      this.categories.countDocuments({ parentId: categoryId }),
    ]);
    if (usedByNotes || usedByProjects || hasChildren) {
      throw new ConflictError("Category is in use and cannot be deleted");
    }
    const result = await this.categories.deleteOne({ _id: categoryId });
    return result.deletedCount > 0;
  }

  async createTag(input: CreateTagInput): Promise<AdminTag> {
    const now = new Date();
    const document: TagDocument = {
      _id: new ObjectId(),
      name: input.name,
      slug: input.slug,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await this.tags.insertOne(document);
    } catch (error) {
      throwIfSlugConflict(error, "Tag");
    }
    return toAdminTag(document);
  }

  async updateTag(id: string, input: UpdateTagInput): Promise<AdminTag | null> {
    const fields: Partial<TagDocument> = { updatedAt: new Date() };
    if (input.name !== undefined) fields.name = input.name;
    if (input.slug !== undefined) fields.slug = input.slug;
    try {
      const result = await this.tags.updateOne(
        { _id: new ObjectId(id) },
        { $set: fields },
      );
      if (result.matchedCount === 0) return null;
    } catch (error) {
      throwIfSlugConflict(error, "Tag");
    }
    return this.findTagById(id);
  }

  async deleteTag(id: string): Promise<boolean> {
    const tagId = new ObjectId(id);
    const usedByNotes = await this.notes.countDocuments({ tagIds: tagId });
    if (usedByNotes) {
      throw new ConflictError("Tag is in use and cannot be deleted");
    }
    const result = await this.tags.deleteOne({ _id: tagId });
    return result.deletedCount > 0;
  }
}

function toAdminCategory(document: CategoryDocument): AdminCategory {
  return {
    id: document._id.toHexString(),
    name: document.name,
    slug: document.slug,
    parentId: document.parentId?.toHexString() ?? null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

function toAdminTag(document: TagDocument): AdminTag {
  return {
    id: document._id.toHexString(),
    name: document.name,
    slug: document.slug,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

function throwIfSlugConflict(error: unknown, entity: string): never {
  if (error instanceof MongoServerError && error.code === 11000) {
    throw new ConflictError(`${entity} slug already exists`);
  }
  throw error;
}
