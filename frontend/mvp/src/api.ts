import type { Note, NoteSection, Project } from "./content";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "https://codeliter.onrender.com";
const PAGE_SIZE = 50;

interface PublishedNote {
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  publishedAt: string;
  categoryId: string | null;
  tagIds: string[];
  featured: boolean;
  readingTimeMinutes: number | null;
}

interface PublishedProject {
  slug: string;
  name: string;
  summary: string;
  description: string;
  publishedAt: string;
  categoryId: string | null;
  projectStatus: string;
  techStack: string[];
  highlights: string[];
  accent: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
}

interface Page<T> {
  items: T[];
  size: number;
}

export async function loadPublicContent(): Promise<{
  notes: Note[];
  projects: Project[];
}> {
  const [notes, projects] = await Promise.all([
    getAllPages<PublishedNote>("/api/v1/notes").then((items) =>
      items.map(toNote),
    ),
    getAllPages<PublishedProject>("/api/v1/projects").then((items) =>
      items.map(toProject),
    ),
  ]);
  return { notes, projects };
}

async function getAllPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];

  for (let index = 1; ; index += 1) {
    const page = await request<Page<T>>(
      `${path}?index=${index}&size=${PAGE_SIZE}`,
    );
    if (
      !isRecord(page) ||
      !Array.isArray(page.items) ||
      !Number.isInteger(page.size) ||
      page.size < 1
    ) {
      throw new Error("后端返回的分页内容格式无效。");
    }

    items.push(...(page.items as T[]));
    if (page.items.length < page.size) return items;
  }
}

async function request<T>(path: string): Promise<T> {
  let base: URL;
  try {
    base = new URL(API_BASE_URL);
  } catch {
    throw new Error("VITE_API_BASE_URL 不是有效的 URL。");
  }
  if (
    (base.protocol !== "http:" && base.protocol !== "https:") ||
    base.pathname !== "/" ||
    base.search ||
    base.hash
  ) {
    throw new Error("VITE_API_BASE_URL 必须是没有路径的 HTTP(S) origin。");
  }

  const response = await fetch(new URL(path, base));
  const payload: unknown = await response.json();
  if (!isRecord(payload) || typeof payload.code !== "number") {
    throw new Error("后端返回了无法识别的响应。");
  }
  if (!response.ok || payload.code !== 200 || !("data" in payload)) {
    throw new Error(
      typeof payload.msg === "string"
        ? payload.msg
        : `后端请求失败（HTTP ${response.status}）。`,
    );
  }
  return payload.data as T;
}

function toNote(note: PublishedNote): Note {
  const minutes =
    note.readingTimeMinutes ?? estimateReadingTime(note.bodyMarkdown);
  const category = note.categoryId ?? "未分类";
  return {
    slug: note.slug,
    title: note.title,
    summary: note.summary,
    category,
    date: formatDate(note.publishedAt, true),
    readTime: `${minutes} 分钟`,
    tags: note.tagIds,
    featured: note.featured,
    sections: markdownToSections(note.bodyMarkdown),
    translations: {
      en: {
        category: note.categoryId ?? "Uncategorized",
        readTime: `${minutes} min`,
      },
    },
  };
}

function toProject(project: PublishedProject): Project {
  const category = project.categoryId ?? "项目";
  return {
    slug: project.slug,
    name: project.name,
    summary: project.summary,
    description: project.description,
    category,
    date: formatDate(project.publishedAt, false),
    status: project.projectStatus,
    stack: project.techStack,
    accent: project.accent ?? "project-blue",
    highlights: project.highlights,
    ...(project.repositoryUrl && { repo: project.repositoryUrl }),
    ...(project.demoUrl && { demo: project.demoUrl }),
    translations: {
      en: {
        category: project.categoryId ?? "Project",
      },
    },
  };
}

function formatDate(value: string, includeDay: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("后端返回了无效的发布日期。");
  }
  return includeDay
    ? date.toISOString().slice(0, 10).replaceAll("-", ".")
    : date.toISOString().slice(0, 7).replace("-", ".");
}

function estimateReadingTime(markdown: string): number {
  return Math.max(1, Math.ceil(markdown.trim().split(/\s+/).filter(Boolean).length / 200));
}

function markdownToSections(markdown: string): NoteSection[] {
  const sections: NoteSection[] = [];
  let heading = "正文";
  let paragraphLines: string[] = [];
  let codeLines: string[] = [];
  let inCodeBlock = false;
  let hasContent = false;

  const flushParagraph = () => {
    if (paragraphLines.length) {
      currentParagraphs.push(paragraphLines.join(" "));
      paragraphLines = [];
      hasContent = true;
    }
  };
  let currentParagraphs: string[] = [];
  let currentCode: string[] = [];
  const flushSection = () => {
    flushParagraph();
    if (currentParagraphs.length || currentCode.length || heading !== "正文") {
      sections.push({
        heading,
        paragraphs: currentParagraphs,
        ...(currentCode.length && { code: currentCode.join("\n") }),
      });
    }
    heading = "正文";
    currentParagraphs = [];
    currentCode = [];
    hasContent = false;
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (line.trimStart().startsWith("```")) {
      if (inCodeBlock) {
        currentCode.push(...codeLines);
        codeLines = [];
      } else {
        flushParagraph();
      }
      inCodeBlock = !inCodeBlock;
      hasContent = true;
      continue;
    }
    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      flushSection();
      heading = headingMatch[2];
    } else if (line.trim()) {
      paragraphLines.push(line.trim());
    } else {
      flushParagraph();
    }
  }

  if (inCodeBlock) currentCode.push(...codeLines);
  flushSection();
  if (!sections.length && !hasContent) {
    return [{ heading: "正文", paragraphs: ["暂无正文内容。"] }];
  }
  return sections;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
