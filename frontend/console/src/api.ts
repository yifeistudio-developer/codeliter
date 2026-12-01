export type AdminStatus = "draft" | "published" | "deleted";

export interface AdminNote {
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  status: AdminStatus;
  publishedAt: string | null;
  categoryId: string | null;
  tagIds: string[];
  featured: boolean;
  readingTimeMinutes: number | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AdminProject {
  slug: string;
  name: string;
  summary: string;
  description: string;
  status: AdminStatus;
  publishedAt: string | null;
  categoryId: string | null;
  projectStatus: string;
  techStack: string[];
  highlights: string[];
  accent: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTag {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPage<T> {
  items: T[];
  index: number;
  size: number;
}

export interface NoteInput {
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  categoryId?: string | null;
  tagIds?: string[];
}

export interface ProjectInput {
  slug: string;
  name: string;
  summary: string;
  description: string;
  projectStatus: string;
  techStack: string[];
  highlights: string[];
  categoryId?: string | null;
  repositoryUrl?: string | null;
  demoUrl?: string | null;
}

export interface TaxonomyInput {
  name: string;
  slug: string;
}

export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export function createAdminApi(apiBaseUrl: string, fetcher: typeof fetch = fetch) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const trimmedBase = apiBaseUrl.trim();
    if (!trimmedBase) {
      throw new Error("未配置 VITE_API_BASE_URL，请设置后重新构建管理台。");
    }

    let base: URL;
    try {
      base = new URL(trimmedBase);
    } catch {
      throw new Error("VITE_API_BASE_URL 必须是有效的 HTTP(S) API origin。");
    }
    if ((base.protocol !== "http:" && base.protocol !== "https:") || base.pathname !== "/" || base.search || base.hash) {
      throw new Error("VITE_API_BASE_URL 必须是没有路径的 HTTP(S) API origin。");
    }

    const headers = new Headers(init.headers);
    if (init.body !== undefined) headers.set("Content-Type", "application/json");
    const response = await fetcher(new URL(`/api/v1/admin${path}`, base), {
      ...init,
      headers,
      credentials: "include",
    });
    const payload: unknown = await response.json();

    if (isRecord(payload) && typeof payload.code === "number") {
      if (
        !response.ok ||
        payload.code < 200 ||
        payload.code >= 300 ||
        !("data" in payload)
      ) {
        const message =
          typeof payload.msg === "string"
            ? payload.msg
            : `API 请求失败（HTTP ${response.status}）`;
        throw new AdminApiError(message, response.status, String(payload.code));
      }
      return payload.data as T;
    }

    if (!response.ok) {
      const error = isRecord(payload) && isRecord(payload.error) ? payload.error : undefined;
      const message = typeof error?.message === "string" ? error.message : `API 请求失败（HTTP ${response.status}）`;
      const code = typeof error?.code === "string" ? error.code : undefined;
      throw new AdminApiError(message, response.status, code);
    }
    return payload as T;
  }

  async function getAllPages<T>(path: string): Promise<T[]> {
    const items: T[] = [];
    for (let index = 1; ; index += 1) {
      const page = await request<AdminPage<T>>(`${path}?index=${index}&size=100`);
      items.push(...page.items);
      if (page.items.length < page.size) return items;
    }
  }

  return {
    getSession: () => request<{ authenticated: boolean }>("/session"),
    login: (email: string, password: string) => request<{ authenticated: boolean }>("/session", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
    logout: () => request<Record<string, never>>("/session", { method: "DELETE" }),
    listNotes: () => getAllPages<AdminNote>("/notes"),
    listProjects: () => getAllPages<AdminProject>("/projects"),
    listCategories: () => getAllPages<AdminCategory>("/categories"),
    listTags: () => getAllPages<AdminTag>("/tags"),
    createCategory: (input: TaxonomyInput) => request<AdminCategory>("/categories", {
      method: "POST",
      body: JSON.stringify(input),
    }),
    updateCategory: (id: string, input: TaxonomyInput) => request<AdminCategory>(`/categories/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
    deleteCategory: (id: string) => request<Record<string, never>>(`/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),
    createTag: (input: TaxonomyInput) => request<AdminTag>("/tags", {
      method: "POST",
      body: JSON.stringify(input),
    }),
    updateTag: (id: string, input: TaxonomyInput) => request<AdminTag>(`/tags/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
    deleteTag: (id: string) => request<Record<string, never>>(`/tags/${encodeURIComponent(id)}`, { method: "DELETE" }),
    createNote: (input: NoteInput) => request<AdminNote>("/notes", {
      method: "POST",
      body: JSON.stringify(input),
    }),
    updateNote: (slug: string, input: Omit<NoteInput, "slug">) => request<AdminNote>(`/notes/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
    publishNote: (slug: string) => request<AdminNote>(`/notes/${encodeURIComponent(slug)}/publish`, { method: "POST" }),
    unpublishNote: (slug: string) => request<AdminNote>(`/notes/${encodeURIComponent(slug)}/unpublish`, { method: "POST" }),
    deleteNote: (slug: string) => request<Record<string, never>>(`/notes/${encodeURIComponent(slug)}`, { method: "DELETE" }),
    createProject: (input: ProjectInput) => request<AdminProject>("/projects", {
      method: "POST",
      body: JSON.stringify(input),
    }),
    updateProject: (slug: string, input: Omit<ProjectInput, "slug">) => request<AdminProject>(`/projects/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
    deleteProject: (slug: string) => request<Record<string, never>>(`/projects/${encodeURIComponent(slug)}`, { method: "DELETE" }),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
