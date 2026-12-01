export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminTag {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  parentId?: string | null;
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export interface CreateTagInput {
  name: string;
  slug: string;
}

export type UpdateTagInput = Partial<CreateTagInput>;

export interface TaxonomyPage<T> {
  items: T[];
  index: number;
  size: number;
}
