import type {
  AdminProject,
  CreateProjectInput,
  UpdateProjectInput,
} from "../domain/admin-project.js";
import type {
  ProjectPage,
  ProjectRepository,
} from "../ports/project-repository.js";
import type { TaxonomyRepository } from "../../taxonomy/ports/taxonomy-repository.js";
import { ConflictError } from "../../../shared/domain/errors.js";

export class ManageProjects {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly taxonomy: TaxonomyRepository,
  ) {}

  list(index: number, size: number): Promise<ProjectPage<AdminProject>> {
    return this.projects.findAdminPage(index, size);
  }

  get(slug: string): Promise<AdminProject | null> {
    return this.projects.findAdminBySlug(slug);
  }

  async create(input: CreateProjectInput): Promise<AdminProject> {
    await this.assertCategory(input.categoryId);
    return this.projects.create(input);
  }

  async update(slug: string, input: UpdateProjectInput): Promise<AdminProject | null> {
    await this.assertCategory(input.categoryId);
    return this.projects.update(slug, input);
  }

  delete(slug: string): Promise<boolean> {
    return this.projects.softDelete(slug);
  }

  private async assertCategory(categoryId: string | null | undefined): Promise<void> {
    if (categoryId && !(await this.taxonomy.categoryExists(categoryId))) {
      throw new ConflictError("Category does not exist");
    }
  }
}
