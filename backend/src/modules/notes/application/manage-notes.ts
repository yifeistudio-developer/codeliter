import type {
  AdminNote,
  CreateNoteInput,
  UpdateNoteInput,
} from "../domain/admin-note.js";
import type { NotePage, NoteRepository } from "../ports/note-repository.js";
import type { TaxonomyRepository } from "../../taxonomy/ports/taxonomy-repository.js";
import { ConflictError } from "../../../shared/domain/errors.js";

export class ManageNotes {
  constructor(
    private readonly notes: NoteRepository,
    private readonly taxonomy: TaxonomyRepository,
  ) {}

  list(
    index: number,
    size: number,
    status?: "draft" | "published" | "deleted",
  ): Promise<NotePage<AdminNote>> {
    return this.notes.findAdminPage(index, size, status);
  }

  get(slug: string): Promise<AdminNote | null> {
    return this.notes.findAdminBySlug(slug);
  }

  async create(input: CreateNoteInput): Promise<AdminNote> {
    await this.assertTaxonomyReferences(input.categoryId, input.tagIds);
    return this.notes.create(input);
  }

  async update(slug: string, input: UpdateNoteInput): Promise<AdminNote | null> {
    await this.assertTaxonomyReferences(input.categoryId, input.tagIds);
    return this.notes.update(slug, input);
  }

  publish(slug: string): Promise<AdminNote | null> {
    return this.notes.publish(slug);
  }

  unpublish(slug: string): Promise<AdminNote | null> {
    return this.notes.unpublish(slug);
  }

  delete(slug: string): Promise<boolean> {
    return this.notes.softDelete(slug);
  }

  private async assertTaxonomyReferences(
    categoryId: string | null | undefined,
    tagIds: string[] | undefined,
  ): Promise<void> {
    if (categoryId && !(await this.taxonomy.categoryExists(categoryId))) {
      throw new ConflictError("Category does not exist");
    }
    if (tagIds && !(await this.taxonomy.tagsExist(tagIds))) {
      throw new ConflictError("One or more tags do not exist");
    }
  }
}
