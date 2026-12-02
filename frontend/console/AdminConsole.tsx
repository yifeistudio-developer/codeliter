import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import {
  AdminApiError,
  createAdminApi,
  type AdminCategory,
  type AdminNote,
  type AdminProject,
  type AdminTag,
  type NoteInput,
  type ProjectInput,
  type TaxonomyInput,
} from "./src/api";
import { BrandMark } from "../shared/components/BrandMark";
import { MarkdownPreview, estimateReading } from "./src/markdown";
import "./console.css";

type Section = "overview" | "notes" | "projects" | "categories" | "settings";
type ContentKind = "文章" | "项目";
type ContentStatus = "已发布" | "草稿";
type ContentItem = {
  id: string;
  slug: string;
  title: string;
  kind: ContentKind;
  category: string;
  categoryId: string | null;
  tagIds: string[];
  status: ContentStatus;
  updatedAt: string;
  summary: string;
  bodyMarkdown?: string;
  description?: string;
  projectStatus?: string;
  techStack?: string[];
  highlights?: string[];
  repositoryUrl?: string | null;
  demoUrl?: string | null;
};
type EditorSubmission =
  | { kind: "文章"; values: NoteInput }
  | { kind: "项目"; values: ProjectInput };
type Notice = { text: string; tone: "success" | "error" };

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.trim() || "https://api.codeliter.me";
const api = createAdminApi(apiBaseUrl);

const navigation: { id: Section; label: string; icon: IconName }[] = [
  { id: "overview", label: "工作台", icon: "grid" },
  { id: "notes", label: "文章", icon: "note" },
  { id: "projects", label: "项目", icon: "folder" },
  { id: "categories", label: "分类与标签", icon: "tag" },
];

type IconName =
  | "grid"
  | "note"
  | "folder"
  | "tag"
  | "settings"
  | "search"
  | "plus"
  | "arrow"
  | "external"
  | "menu"
  | "close"
  | "clock"
  | "filter"
  | "refresh"
  | "eye"
  | "chevron"
  | "sun"
  | "moon"
  | "trash"
  | "check"
  | "back"
  | "heading"
  | "bold"
  | "italic"
  | "link"
  | "list"
  | "quote"
  | "code"
  | "codeblock";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></>,
    note: <><path d="M5 3.5h9l5 5v12H5z" /><path d="M14 3.5v5h5M8.5 13h7M8.5 16.5h7" /></>,
    folder: <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
    tag: <><path d="M20 13 13 20l-9-9V4h7z" /><circle cx="8" cy="8" r="1" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.9Z" transform="translate(-1 -1)" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    plus: <path d="M12 5v14m-7-7h14" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    filter: <><path d="M4 6h16M7 12h10M10 18h4" /></>,
    refresh: <><path d="M20 11a8 8 0 0 0-14.6-4.7L3 9" /><path d="M3 4v5h5" /><path d="M4 13a8 8 0 0 0 14.6 4.7L21 15" /><path d="M21 20v-5h-5" /></>,
    eye: <><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
    trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 12.2A1.9 1.9 0 0 0 8.9 21h6.2a1.9 1.9 0 0 0 1.9-1.8L18 7M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" /></>,
    check: <path d="m5 12.5 4.5 4.5L19 7" />,
    back: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    heading: <><path d="M6 5v14" /><path d="M18 5v14" /><path d="M6 12h12" /></>,
    bold: <><path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" /><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z" /></>,
    italic: <><path d="M10 5h6M8 19h6M14 5l-4 14" /></>,
    link: <><path d="M10.5 13.5a4.5 4.5 0 0 0 6.4.4l2-2a4.5 4.5 0 0 0-6.4-6.4l-1.1 1.1" /><path d="M13.5 10.5a4.5 4.5 0 0 0-6.4-.4l-2 2a4.5 4.5 0 0 0 6.4 6.4l1.1-1.1" /></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>,
    quote: <><path d="M10 8H6v4h4c0 2.5-1 4-3 5" /><path d="M20 8h-4v4h4c0 2.5-1 4-3 5" /></>,
    code: <><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /></>,
    codeblock: <><rect x="3" y="4.5" width="18" height="15" rx="2" /><path d="m9.5 10-2 2 2 2M14.5 10l2 2-2 2" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function toContentItems(
  notes: AdminNote[],
  projects: AdminProject[],
  categories: AdminCategory[],
): ContentItem[] {
  const categoryName = (id: string | null) =>
    categories.find((category) => category.id === id)?.name ?? (id ? "未知分类" : "未分类");
  return [
    ...notes.map((note) => ({
      id: `note-${note.slug}`,
      slug: note.slug,
      title: note.title,
      kind: "文章" as const,
      category: categoryName(note.categoryId),
      categoryId: note.categoryId,
      tagIds: note.tagIds,
      status: note.status === "published" ? "已发布" as const : "草稿" as const,
      updatedAt: note.updatedAt,
      summary: note.summary,
      bodyMarkdown: note.bodyMarkdown,
    })),
    ...projects.map((project) => ({
      id: `project-${project.slug}`,
      slug: project.slug,
      title: project.name,
      kind: "项目" as const,
      category: categoryName(project.categoryId),
      categoryId: project.categoryId,
      tagIds: [],
      status: project.status === "published" ? "已发布" as const : "草稿" as const,
      updatedAt: project.updatedAt,
      summary: project.summary,
      description: project.description,
      projectStatus: project.projectStatus,
      techStack: project.techStack,
      highlights: project.highlights,
      repositoryUrl: project.repositoryUrl,
      demoUrl: project.demoUrl,
    })),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(value));
}

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "请求失败，请稍后重试。";
}

const sectionCopy: Record<Section, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "CODELITER / 管理端", title: "工作台", description: "内容近况与站点数据，一目了然。" },
  notes: { eyebrow: "内容管理 / 文章", title: "文章", description: "整理你的学习笔记与技术文章。" },
  projects: { eyebrow: "内容管理 / 项目", title: "项目", description: "记录项目实践、进度与对外链接。" },
  categories: { eyebrow: "内容管理 / 分类", title: "分类与标签", description: "用清晰的主题组织站点内容。" },
  settings: { eyebrow: "系统 / 偏好设置", title: "设置", description: "管理站点基础信息与后台偏好。" },
};

function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <span className={`console-status ${status === "草稿" ? "is-draft" : "is-published"}`}>
      <i aria-hidden="true" />{status}
    </span>
  );
}

function ContentTable({
  items,
  compact = false,
  onEdit,
  onDelete,
  onTogglePublish,
}: {
  items: ContentItem[];
  compact?: boolean;
  onEdit?: (item: ContentItem) => void;
  onDelete?: (item: ContentItem) => void;
  onTogglePublish?: (item: ContentItem) => void;
}) {
  if (!items.length) {
    return (
      <div className="console-empty">
        <span className="console-empty-mark">—</span>
        <strong>还没有内容</strong>
        <span>试试调整筛选条件，或新建一条内容。</span>
      </div>
    );
  }

  return (
    <div className="console-table-scroll">
      <table className={`console-table${compact ? " is-compact" : ""}`}>
        <caption className="visually-hidden">内容列表</caption>
        <thead>
          <tr><th scope="col">标题</th><th scope="col">类型</th><th scope="col">状态</th><th scope="col">分类</th><th scope="col">最后更新</th><th scope="col"><span className="visually-hidden">操作</span></th></tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="console-title-cell">
                <span className="console-kind-mark" aria-hidden="true"><Icon name={item.kind === "文章" ? "note" : "folder"} size={13} /></span>
                {onEdit ? <button className="console-title-button" type="button" onClick={() => onEdit(item)}><strong>{item.title}</strong></button> : <strong>{item.title}</strong>}
              </td>
              <td><span className="console-type">{item.kind}</span></td>
              <td><StatusBadge status={item.status} /></td>
              <td className="console-category-cell">{item.category}</td>
              <td className="console-date-cell">{displayDate(item.updatedAt)}</td>
              <td className="console-actions-cell">
                {onEdit && <button className="console-row-action" type="button" onClick={() => onEdit(item)}>编辑</button>}
                {onTogglePublish && item.kind === "文章" && <button className="console-row-action" type="button" onClick={() => onTogglePublish(item)}>{item.status === "已发布" ? "撤回" : "发布"}</button>}
                {onDelete && <button className="console-row-action is-danger" type="button" onClick={() => onDelete(item)}>删除</button>}
                {!onEdit && <span className="console-row-arrow"><Icon name="chevron" size={15} /></span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="console-skeleton" role="status" aria-label="正在加载内容">
      {Array.from({ length: rows }, (_, index) => (
        <div className="console-skeleton-row" key={index}>
          <span className="console-sk is-mark" />
          <span className="console-sk is-title" />
          <span className="console-sk is-meta" />
          <span className="console-sk is-meta" />
          <span className="console-sk is-action" />
        </div>
      ))}
    </div>
  );
}

function WelcomePanel({ onCreate }: { onCreate: () => void }) {
  const dateLabel = new Intl.DateTimeFormat("zh-CN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="console-welcome">
      <div>
        <span className="console-eyebrow">{dateLabel}</span>
        <h2>你好，弘毅<span className="console-title-period">.</span></h2>
        <p>今天也为值得记录的想法，留一点空间。</p>
      </div>
      <button className="console-button console-button-primary" type="button" onClick={onCreate}><Icon name="plus" size={17} />新建文章</button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="console-dashboard-skeleton" aria-hidden="true">
      <section className="console-stats">
        {[0, 1, 2, 3].map((index) => (
          <div className="console-stat-card console-sk-card" key={index}>
            <span className="console-sk is-label" />
            <span className="console-sk is-number" />
            <span className="console-sk is-foot" />
          </div>
        ))}
      </section>
      <div className="console-dashboard-grid">
        <section className="console-panel console-sk-panel">
          <span className="console-sk is-heading" />
          <span className="console-sk is-big" />
          <div className="console-sk-bars">
            <span className="console-sk is-bar" />
            <span className="console-sk is-bar" />
          </div>
        </section>
        <section className="console-panel console-sk-panel">
          <span className="console-sk is-heading" />
          {[0, 1, 2].map((index) => (
            <div className="console-sk-row" key={index}>
              <span className="console-sk is-square" />
              <span className="console-sk is-line" />
            </div>
          ))}
        </section>
      </div>
      <section className="console-panel console-sk-panel">
        <span className="console-sk is-heading" />
        <TableSkeleton rows={4} />
      </section>
    </div>
  );
}

function Dashboard({
  items,
  loading,
  onViewAll,
  onCreate,
  onEdit,
  onManage,
  onCategories,
  siteHome,
}: {
  items: ContentItem[];
  loading: boolean;
  onViewAll: () => void;
  onCreate: () => void;
  onEdit: (item: ContentItem) => void;
  onManage: () => void;
  onCategories: () => void;
  siteHome?: string;
}) {
  const notes = items.filter((item) => item.kind === "文章");
  const projects = items.filter((item) => item.kind === "项目");
  const publishedNotes = notes.filter((item) => item.status === "已发布").length;
  const publishedProjects = projects.filter((item) => item.status === "已发布").length;
  const published = publishedNotes + publishedProjects;
  const drafts = items.length - published;
  const publishRate = items.length ? Math.round((published / items.length) * 100) : 0;

  const composition = [
    { label: "文章", total: notes.length, published: publishedNotes },
    { label: "项目", total: projects.length, published: publishedProjects },
  ];

  if (loading) {
    return (
      <>
        <WelcomePanel onCreate={onCreate} />
        <DashboardSkeleton />
      </>
    );
  }

  return (
    <>
      <WelcomePanel onCreate={onCreate} />

      <section className="console-stats" aria-label="站点摘要">
        <article className="console-stat-card">
          <span className="console-stat-label">文章 <Icon name="note" size={16} /></span>
          <strong>{pad(notes.length)}</strong>
          <span className="console-stat-foot">{publishedNotes} 篇已发布</span>
        </article>
        <article className="console-stat-card">
          <span className="console-stat-label">项目 <Icon name="folder" size={16} /></span>
          <strong>{pad(projects.length)}</strong>
          <span className="console-stat-foot">{publishedProjects} 个已发布</span>
        </article>
        <article className="console-stat-card console-stat-card-accent">
          <span className="console-stat-label">已发布 <Icon name="eye" size={16} /></span>
          <strong>{pad(published)}</strong>
          <span className="console-stat-foot">公开可见的内容</span>
        </article>
        <article className="console-stat-card">
          <span className="console-stat-label">草稿 <Icon name="clock" size={16} /></span>
          <strong>{pad(drafts)}</strong>
          <span className="console-stat-foot">仅管理台可见</span>
        </article>
      </section>

      <div className="console-dashboard-grid">
        <section className="console-panel console-composition">
          <div className="console-panel-heading">
            <div><span className="console-eyebrow">站点概览</span><h3>内容构成</h3></div>
            <span className="console-data-note"><i />来自管理 API</span>
          </div>
          <div className="console-composition-total">
            <strong>{pad(items.length)}</strong>
            <span>全部内容</span>
            <em>{items.length ? `${publishRate}% 已发布` : "还没有内容"}</em>
          </div>
          <div className="console-composition-rows">
            {composition.map((row) => {
              const publishedWidth = row.total ? (row.published / row.total) * 100 : 0;
              return (
                <div className="console-composition-row" key={row.label}>
                  <div className="console-composition-label">
                    <strong>{row.label}</strong>
                    <small>{row.total ? `${row.published} / ${row.total} 已发布` : "暂无内容"}</small>
                  </div>
                  <div className="console-bar" role="img" aria-label={`${row.label}：共 ${row.total} 条，其中已发布 ${row.published} 条`}>
                    <span className="is-published" style={{ width: `${publishedWidth}%` }} />
                    <span className="is-draft" style={{ width: `${100 - publishedWidth}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="console-legend">
            <span><i className="is-published" />已发布 {published}</span>
            <span><i className="is-draft" />草稿 {drafts}</span>
          </div>
        </section>

        <section className="console-panel console-quick-panel">
          <div className="console-panel-heading"><div><span className="console-eyebrow">快速入口</span><h3>开始管理</h3></div></div>
          <button type="button" className="console-quick-link" onClick={onCreate}><span className="console-quick-icon"><Icon name="plus" /></span><span><strong>写一篇文章</strong><small>记录新的学习与实践</small></span><Icon name="arrow" size={16} /></button>
          <button type="button" className="console-quick-link" onClick={onManage}><span className="console-quick-icon"><Icon name="folder" /></span><span><strong>管理内容</strong><small>查看文章和项目</small></span><Icon name="arrow" size={16} /></button>
          <button type="button" className="console-quick-link" onClick={onCategories}><span className="console-quick-icon"><Icon name="tag" /></span><span><strong>分类与标签</strong><small>了解当前内容结构</small></span><Icon name="arrow" size={16} /></button>
          {siteHome && <a className="console-quick-link" href={siteHome} target="_blank" rel="noreferrer"><span className="console-quick-icon"><Icon name="external" /></span><span><strong>预览站点</strong><small>在新窗口查看公开页面</small></span><Icon name="arrow" size={16} /></a>}
        </section>
      </div>

      <section className="console-panel console-recent-panel">
        <div className="console-panel-heading">
          <div><span className="console-eyebrow">最近更新</span><h3>内容动态</h3></div>
          <button className="console-text-button" type="button" onClick={onViewAll}>查看全部 <Icon name="arrow" size={15} /></button>
        </div>
        <ContentTable items={[...items].slice(0, 5)} compact onEdit={onEdit} />
      </section>
    </>
  );
}

function TaxonomyEditor({
  entry,
  busy,
  onCancel,
  onSave,
}: {
  entry: { kind: "category" | "tag"; id?: string; name: string; slug: string };
  busy: boolean;
  onCancel: () => void;
  onSave: (input: TaxonomyInput) => Promise<void>;
}) {
  const [name, setName] = useState(entry.name);
  const [slug, setSlug] = useState(entry.slug);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await onSave({ name: name.trim(), slug: slug.trim() });
    } catch (saveError) {
      setError(errorMessage(saveError));
    }
  }

  return (
    <div className="console-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="console-modal console-taxonomy-modal" role="dialog" aria-modal="true" aria-labelledby="taxonomy-modal-title">
        <div className="console-modal-heading">
          <div><span className="console-eyebrow">内容结构 / {entry.kind === "category" ? "分类" : "标签"}</span><h2 id="taxonomy-modal-title">{entry.id ? "编辑" : "新建"}{entry.kind === "category" ? "分类" : "标签"}</h2></div>
          <button className="console-icon-button" type="button" aria-label="关闭" onClick={onCancel}><Icon name="close" /></button>
        </div>
        <form onSubmit={submit}>
          <div className="console-form-body">
            <label className="console-field"><span>名称</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required autoFocus /></label>
            <label className="console-field">
              <span>Slug</span>
              <input value={slug} onChange={(event) => setSlug(event.target.value)} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" title="仅使用小写字母、数字和连字符" maxLength={120} required />
              <small className="console-field-hint">仅限小写字母、数字与连字符；用于内容筛选和稳定标识。</small>
            </label>
          </div>
          {error && <p className="console-form-error" role="alert">{error}</p>}
          <div className="console-modal-actions">
            <button className="console-button console-button-quiet" type="button" onClick={onCancel}>取消</button>
            <button className="console-button console-button-primary" type="submit" disabled={busy}>{busy ? "正在保存…" : "保存"} <Icon name="arrow" size={15} /></button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CategoryManager({
  items,
  categories,
  tags,
  loading,
  onSave,
  onDelete,
}: {
  items: ContentItem[];
  categories: AdminCategory[];
  tags: AdminTag[];
  loading: boolean;
  onSave: (kind: "category" | "tag", id: string | undefined, input: TaxonomyInput) => Promise<void>;
  onDelete: (kind: "category" | "tag", id: string) => Promise<void>;
}) {
  const notes = items.filter((item) => item.kind === "文章").length;
  const projects = items.filter((item) => item.kind === "项目").length;
  const linked = items.filter((item) => item.categoryId !== null).length;
  const [editing, setEditing] = useState<{ kind: "category" | "tag"; id?: string; name: string; slug: string }>();
  const [saving, setSaving] = useState(false);

  async function saveTaxonomy(input: TaxonomyInput) {
    if (!editing) return;
    setSaving(true);
    try {
      await onSave(editing.kind, editing.id, input);
      setEditing(undefined);
    } finally {
      setSaving(false);
    }
  }

  async function removeTaxonomy(kind: "category" | "tag", id: string, name: string) {
    if (!window.confirm(`确定删除${kind === "category" ? "分类" : "标签"}「${name}」？如果仍被内容使用，后端会拒绝删除。`)) return;
    await onDelete(kind, id);
  }

  return (
    <>
      <section className="console-panel console-category-panel">
        <div className="console-panel-heading">
          <div><span className="console-eyebrow">内容结构</span><h3>分类与标签</h3></div>
          <span className="console-count-label">{items.length} 条内容</span>
        </div>
        <div className="console-category-metrics">
          <div><strong>{notes}</strong><span>篇文章</span></div>
          <div><strong>{projects}</strong><span>个项目</span></div>
          <div><strong>{linked}</strong><span>已关联分类</span></div>
          <div><strong>{categories.length}</strong><span>个分类</span></div>
        </div>
        {loading ? <TableSkeleton rows={3} /> : (
          <div className="console-taxonomy-grid">
            {([
              { kind: "category" as const, label: "分类", entries: categories, usages: (id: string) => items.filter((item) => item.categoryId === id).length },
              { kind: "tag" as const, label: "标签", entries: tags, usages: (id: string) => items.filter((item) => item.tagIds.includes(id)).length },
            ]).map(({ kind, label, entries, usages }) => (
              <section className="console-taxonomy-section" key={kind}>
                <div className="console-taxonomy-heading">
                  <div><h4>{label}</h4><span>{entries.length} 个</span></div>
                  <button className="console-button console-button-quiet" type="button" onClick={() => setEditing({ kind, name: "", slug: "" })}><Icon name="plus" size={15} />新建{label}</button>
                </div>
                {entries.length === 0 ? <div className="console-taxonomy-empty">还没有{label}，新建一个开始整理内容。</div> : (
                  <div className="console-taxonomy-list">
                    {entries.map((entry) => (
                      <div className="console-taxonomy-row" key={entry.id}>
                        <div><strong>{entry.name}</strong><code>{entry.slug}</code><small>{usages(entry.id)} 条内容</small></div>
                        <div className="console-taxonomy-actions">
                          <button className="console-row-action" type="button" onClick={() => setEditing({ kind, id: entry.id, name: entry.name, slug: entry.slug })}>编辑</button>
                          <button className="console-row-action is-danger" type="button" onClick={() => void removeTaxonomy(kind, entry.id, entry.name)}>删除</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </section>
      {editing && <TaxonomyEditor entry={editing} busy={saving} onCancel={() => setEditing(undefined)} onSave={saveTaxonomy} />}
    </>
  );
}

function SettingsPanel({
  email,
  siteHome,
  onLogout,
}: {
  email: string;
  siteHome?: string;
  onLogout: () => void;
}) {
  return (
    <div className="console-settings-layout">
      <section className="console-panel console-settings-panel">
        <div className="console-panel-heading">
          <div><span className="console-eyebrow">当前会话</span><h3>管理员账户</h3></div>
          <span className="console-session-status"><i />已连接</span>
        </div>
        <label className="console-field"><span>登录邮箱</span><input value={email || "已验证的管理员会话"} readOnly /></label>
        <p className="console-settings-hint">会话保存在服务端 HttpOnly Cookie 中，管理台不会保存密码或会话令牌。</p>
        <div className="console-settings-footer"><span>站点资料设置尚无后端 API。</span><button className="console-button console-button-quiet" type="button" onClick={onLogout}>退出登录</button></div>
      </section>
      <aside className="console-panel console-account-panel">
        <span className="console-eyebrow">连接状态</span>
        <div className="console-avatar console-avatar-large">C</div>
        <h3>管理 API</h3>
        <p>会话由服务端 Cookie 验证，保存后立即同步到站点。</p>
        <dl className="console-account-list">
          <div><dt>API 地址</dt><dd>{apiBaseUrl}</dd></div>
          {siteHome && <div><dt>公开站点</dt><dd><a href={siteHome} target="_blank" rel="noreferrer">{siteHome}</a></dd></div>}
          <div><dt>认证方式</dt><dd>HttpOnly 会话 Cookie</dd></div>
        </dl>
      </aside>
    </div>
  );
}

function LoginPanel({
  error,
  pending,
  onLogin,
}: {
  error: string;
  pending: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const siteHome = import.meta.env.VITE_PUBLIC_SITE_URL || "/";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onLogin(email, password);
  }

  return (
    <main className="console-login-page">
      <div className="console-login-shell">
        <aside className="console-login-story">
          <a className="console-login-brand" href={siteHome} aria-label="CodeLiter 首页">
            <span className="console-login-mark"><BrandMark /></span>
            <span className="console-wordmark"><strong>Code</strong><em>Liter</em></span>
          </a>
          <div className="console-login-story-copy">
            <span className="console-eyebrow">CODELITER / STUDIO</span>
            <h1>把想法，整理成<br />值得留下的内容<span className="console-title-period">.</span></h1>
            <p>在一个安静的空间里，集中管理文章、项目与站点内容。</p>
          </div>
          <ul className="console-login-points">
            <li><Icon name="check" size={14} />Markdown 正文编辑</li>
            <li><Icon name="check" size={14} />文章的发布与撤回</li>
            <li><Icon name="check" size={14} />服务端会话保护</li>
          </ul>
        </aside>
        <section className="console-login-card">
          <a className="console-login-card-brand" href={siteHome} aria-label="CodeLiter 首页">
            <span className="console-login-mark"><BrandMark /></span>
            <span className="console-wordmark"><strong>Code</strong><em>Liter</em></span>
          </a>
          <span className="console-eyebrow">管理员登录</span>
          <h2>欢迎回来<span className="console-title-period">.</span></h2>
          <p>使用站点管理员账户登录。</p>
          <form onSubmit={submit}>
            <label className="console-field"><span>邮箱</span><input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label className="console-field"><span>密码</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            {error && <p className="console-form-error" role="alert">{error}</p>}
            <button className="console-button console-button-primary" type="submit" disabled={pending}>{pending ? "正在登录…" : "登录管理后台"} <Icon name="arrow" size={16} /></button>
          </form>
          <p className="console-login-note">会话由服务端 HttpOnly Cookie 保护。</p>
        </section>
      </div>
    </main>
  );
}

function ContentEditor({
  kind: initialKind,
  item,
  busy,
  error,
  categories,
  tags,
  onCancel,
  onSave,
}: {
  kind: ContentKind;
  item?: ContentItem;
  busy: boolean;
  error: string;
  categories: AdminCategory[];
  tags: AdminTag[];
  onCancel: () => void;
  onSave: (submission: EditorSubmission) => Promise<void>;
}) {
  const kind: ContentKind = item?.kind ?? initialKind;
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [summary, setSummary] = useState(item?.summary ?? "");
  const [bodyMarkdown, setBodyMarkdown] = useState(item?.bodyMarkdown ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [projectStatus, setProjectStatus] = useState(item?.projectStatus ?? "进行中");
  const [techStack, setTechStack] = useState(item?.techStack?.join(", ") ?? "");
  const [highlights, setHighlights] = useState(item?.highlights?.join("\n") ?? "");
  const [repositoryUrl, setRepositoryUrl] = useState(item?.repositoryUrl ?? "");
  const [demoUrl, setDemoUrl] = useState(item?.demoUrl ?? "");
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? "");
  const [tagIds, setTagIds] = useState(item?.tagIds ?? []);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => titleRef.current?.focus(), []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanSlug = slug.trim();
    const cleanTitle = title.trim();
    const cleanSummary = summary.trim();
    if (kind === "文章") {
      void onSave({
        kind,
        values: {
          slug: cleanSlug,
          title: cleanTitle,
          summary: cleanSummary,
          bodyMarkdown: bodyMarkdown.trim(),
          categoryId: categoryId || null,
          tagIds,
        },
      });
      return;
    }
    void onSave({
      kind,
      values: {
        slug: cleanSlug,
        name: cleanTitle,
        summary: cleanSummary,
        description: description.trim(),
        projectStatus: projectStatus.trim(),
        techStack: techStack.split(",").map((value) => value.trim()).filter(Boolean),
        highlights: highlights.split("\n").map((value) => value.trim()).filter(Boolean),
        categoryId: categoryId || null,
        repositoryUrl: repositoryUrl.trim() || null,
        demoUrl: demoUrl.trim() || null,
      },
    });
  }

  return (
    <div className="console-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="console-modal console-editor-modal" role="dialog" aria-modal="true" aria-labelledby="console-modal-title">
        <div className="console-modal-heading">
          <div><span className="console-eyebrow">{item ? "内容管理 / 编辑" : "内容管理 / 新建"}</span><h2 id="console-modal-title">{item ? `编辑${item.kind}` : `新建${kind}`}</h2></div>
          <button className="console-icon-button" type="button" aria-label="关闭" onClick={onCancel}><Icon name="close" /></button>
        </div>
        <form onSubmit={submit}>
          <div className="console-form-body">
            <label className="console-field">
              <span>Slug（公开 URL）</span>
              <input value={slug} onChange={(event) => setSlug(event.target.value)} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" title="仅使用小写字母、数字和连字符" disabled={Boolean(item)} required />
              <small className="console-field-hint">{item ? "Slug 创建后不可修改。" : "仅限小写字母、数字与连字符，例如 hello-world。"}</small>
            </label>
            <label className="console-field">
              <span>{kind === "文章" ? "标题" : "项目名称"}</span>
              <input ref={titleRef} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
            </label>
            <label className="console-field">
              <span>摘要</span>
              <textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={2} maxLength={500} required />
              <small className="console-field-hint console-field-meta"><span>用于列表与站点的简介</span><span>{summary.length}/500</span></small>
            </label>
            <label className="console-field">
              <span>分类</span>
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="">未分类</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            {kind === "文章" && (
              <label className="console-field">
                <span>标签</span>
                <select multiple value={tagIds} onChange={(event) => setTagIds(Array.from(event.currentTarget.selectedOptions, (option) => option.value))} size={Math.min(Math.max(tags.length, 2), 5)}>
                  {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
                </select>
                <small className="console-field-hint">按住 Ctrl（Windows/Linux）或 Command（Mac）可多选。</small>
              </label>
            )}
            {kind === "文章" ? (
              <label className="console-field">
                <span>Markdown 正文</span>
                <textarea className="console-editor-body" value={bodyMarkdown} onChange={(event) => setBodyMarkdown(event.target.value)} rows={11} required />
                <small className="console-field-hint console-field-meta"><span>支持标准 Markdown 语法</span><span>{bodyMarkdown.length} 字</span></small>
              </label>
            ) : (
              <>
                <label className="console-field"><span>项目说明</span><textarea className="console-editor-body" value={description} onChange={(event) => setDescription(event.target.value)} rows={5} required /></label>
                <div className="console-field-pair">
                  <label className="console-field"><span>项目状态</span><input value={projectStatus} onChange={(event) => setProjectStatus(event.target.value)} maxLength={80} required /></label>
                  <label className="console-field">
                    <span>技术栈（逗号分隔）</span>
                    <input value={techStack} onChange={(event) => setTechStack(event.target.value)} />
                    <small className="console-field-hint">例如 React, TypeScript</small>
                  </label>
                </div>
                <label className="console-field"><span>实践亮点（每行一条）</span><textarea value={highlights} onChange={(event) => setHighlights(event.target.value)} rows={3} /></label>
                <div className="console-field-pair">
                  <label className="console-field"><span>代码仓库 URL</span><input type="url" pattern="https?://.+" value={repositoryUrl} onChange={(event) => setRepositoryUrl(event.target.value)} /></label>
                  <label className="console-field"><span>演示 URL</span><input type="url" pattern="https?://.+" value={demoUrl} onChange={(event) => setDemoUrl(event.target.value)} /></label>
                </div>
              </>
            )}
            {kind === "项目" && !item && <p className="console-modal-note">当前后端在创建项目时会立即公开。</p>}
          </div>
          {error && <p className="console-form-error" role="alert">{error}</p>}
          <div className="console-modal-actions">
            <button className="console-button console-button-quiet" type="button" onClick={onCancel}>取消</button>
            <button className="console-button console-button-primary" type="submit" disabled={busy}>{busy ? "正在保存…" : "保存"} <Icon name="arrow" size={15} /></button>
          </div>
        </form>
      </section>
    </div>
  );
}

const NOTE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

type NoteView = "write" | "split" | "preview";
type NoteField = "title" | "slug" | "summary" | "body";
type NoteTool = "h2" | "bold" | "italic" | "link" | "list" | "quote" | "code" | "codeblock";

const NOTE_TOOLS: { key: NoteTool; label: string; icon: IconName }[] = [
  { key: "h2", label: "二级标题", icon: "heading" },
  { key: "bold", label: "粗体（⌘B）", icon: "bold" },
  { key: "italic", label: "斜体（⌘I）", icon: "italic" },
  { key: "link", label: "插入链接（⌘K）", icon: "link" },
  { key: "list", label: "无序列表", icon: "list" },
  { key: "quote", label: "引用", icon: "quote" },
  { key: "code", label: "行内代码", icon: "code" },
  { key: "codeblock", label: "代码块", icon: "codeblock" },
];

function noteSnapshot(value: {
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  categoryId: string;
  tagIds: string[];
}) {
  return JSON.stringify([
    value.title,
    value.slug,
    value.summary,
    value.bodyMarkdown,
    value.categoryId,
    [...value.tagIds].sort(),
  ]);
}

function NoteEditor({
  item,
  categories,
  tags,
  onClose,
  onCommitted,
  saveNote,
  publishNote,
}: {
  item?: ContentItem;
  categories: AdminCategory[];
  tags: AdminTag[];
  onClose: () => void;
  onCommitted: (note: AdminNote, published: boolean) => void;
  saveNote: (input: NoteInput, slug: string | undefined) => Promise<AdminNote>;
  publishNote: (slug: string) => Promise<AdminNote>;
}) {
  const [savedSlug, setSavedSlug] = useState<string | undefined>(item?.slug);
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(item));
  const [title, setTitle] = useState(item?.title ?? "");
  const [summary, setSummary] = useState(item?.summary ?? "");
  const [bodyMarkdown, setBodyMarkdown] = useState(item?.bodyMarkdown ?? "");
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? "");
  const [tagIds, setTagIds] = useState<string[]>(item?.tagIds ?? []);
  const [status, setStatus] = useState<ContentStatus>(item?.status ?? "草稿");
  const [view, setView] = useState<NoteView>(() =>
    window.matchMedia("(min-width: 1180px)").matches ? "split" : "write",
  );
  const [savingAction, setSavingAction] = useState<"save" | "publish" | null>(null);
  const [apiError, setApiError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<NoteField, boolean>>>({});
  const [savedAt, setSavedAt] = useState<Date>();
  const [confirmClose, setConfirmClose] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => noteSnapshot({
    title: item?.title ?? "",
    slug: item?.slug ?? "",
    summary: item?.summary ?? "",
    bodyMarkdown: item?.bodyMarkdown ?? "",
    categoryId: item?.categoryId ?? "",
    tagIds: item?.tagIds ?? [],
  }));

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const summaryAlertRef = useRef<HTMLDivElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  const stats = useMemo(() => estimateReading(bodyMarkdown), [bodyMarkdown]);
  const dirty = noteSnapshot({ title, slug, summary, bodyMarkdown, categoryId, tagIds }) !== savedSnapshot;
  const saving = savingAction !== null;

  const errors = useMemo<Partial<Record<NoteField, string>>>(() => {
    const next: Partial<Record<NoteField, string>> = {};
    if (!title.trim()) next.title = "请填写文章标题。";
    if (!slug.trim()) next.slug = "请填写 Slug，公开链接会用到它。";
    else if (!NOTE_SLUG_PATTERN.test(slug.trim())) next.slug = "Slug 只能包含小写字母、数字和连字符。";
    if (!summary.trim()) next.summary = "请填写摘要，它会显示在列表与搜索结果中。";
    if (!bodyMarkdown.trim()) next.body = "正文还不能为空。";
    return next;
  }, [bodyMarkdown, slug, summary, title]);

  const errorList = (["title", "slug", "summary", "body"] as NoteField[])
    .filter((field) => errors[field])
    .map((field) => ({ field, message: errors[field] as string }));
  const showSummary = attempted && errorList.length > 0;
  const showFieldError = (field: NoteField) => Boolean((touched[field] || attempted) && errors[field]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    titleRef.current?.focus();
    return () => previous?.focus();
  }, []);

  useLayoutEffect(() => {
    const element = titleRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [title]);

  useLayoutEffect(() => {
    const element = bodyRef.current;
    if (!element) return;
    if (!window.matchMedia("(max-width: 900px)").matches) {
      element.style.height = "";
      return;
    }
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [bodyMarkdown, view]);

  useEffect(() => {
    if (confirmClose) keepEditingRef.current?.focus();
  }, [confirmClose]);

  useEffect(() => {
    if (!dirty) return;
    const handle = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
  }, [dirty]);

  function markTouched(field: NoteField) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function handleTitleChange(value: string) {
    const next = value.replace(/[\r\n]+/g, " ");
    setTitle(next);
    if (!savedSlug && !slugTouched) setSlug(slugify(next));
  }

  function generateSlug() {
    const next = slugify(title);
    setSlugTouched(true);
    if (!next) {
      markTouched("slug");
      slugRef.current?.focus();
      return;
    }
    setSlug(next);
  }

  function toggleTag(id: string) {
    setTagIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function focusField(field: NoteField) {
    const target = field === "title" ? titleRef.current
      : field === "slug" ? slugRef.current
        : field === "summary" ? summaryRef.current
          : bodyRef.current;
    target?.focus();
  }

  function applyFormat(tool: NoteTool) {
    const textarea = bodyRef.current;
    if (!textarea) return;
    const value = bodyMarkdown;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    let next = value;
    let nextStart = start;
    let nextEnd = end;

    if (tool === "bold" || tool === "italic" || tool === "code") {
      const [open, close, fallback] = tool === "bold"
        ? ["**", "**", "粗体文字"]
        : tool === "italic" ? ["*", "*", "斜体文字"] : ["`", "`", "代码"];
      const inner = selected || fallback;
      next = `${value.slice(0, start)}${open}${inner}${close}${value.slice(end)}`;
      nextStart = start + open.length;
      nextEnd = nextStart + inner.length;
    } else if (tool === "link") {
      const label = selected || "链接文字";
      const url = "https://";
      next = `${value.slice(0, start)}[${label}](${url})${value.slice(end)}`;
      nextStart = start + label.length + 3;
      nextEnd = nextStart + url.length;
    } else if (tool === "codeblock") {
      const inner = selected || "代码";
      const block = `\`\`\`\n${inner}\n\`\`\``;
      next = `${value.slice(0, start)}${block}${value.slice(end)}`;
      nextStart = start + 4;
      nextEnd = nextStart + inner.length;
    } else {
      const prefix = tool === "h2" ? "## " : tool === "list" ? "- " : "> ";
      const lineStart = value.lastIndexOf("\n", Math.max(start - 1, 0)) + 1;
      const nextBreak = value.indexOf("\n", end);
      const lineEnd = nextBreak === -1 ? value.length : nextBreak;
      const block = value.slice(lineStart, lineEnd);
      const lines = block.split("\n");
      const prefixed = lines.every((line) => line.startsWith(prefix));
      const updated = prefixed
        ? lines.map((line) => line.slice(prefix.length)).join("\n")
        : lines.map((line) => `${prefix}${line}`).join("\n");
      next = `${value.slice(0, lineStart)}${updated}${value.slice(lineEnd)}`;
      nextStart = lineStart;
      nextEnd = lineStart + updated.length;
    }

    setBodyMarkdown(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextStart, nextEnd);
    });
  }

  function handleBodyKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      applyFormat("bold");
    } else if (key === "i") {
      event.preventDefault();
      applyFormat("italic");
    } else if (key === "k") {
      event.preventDefault();
      applyFormat("link");
    }
  }

  function commitNote(note: AdminNote, submitted: NoteInput) {
    const nextStatus: ContentStatus = note.status === "published" ? "已发布" : "草稿";
    const current = fieldsRef.current;
    setSavedSlug(note.slug);
    setSlugTouched(true);
    setSlug(note.slug);
    // 保存期间用户仍在输入时，不覆盖新内容；快照仍以已提交的内容为准。
    if (current.title.trim() === submitted.title) setTitle(submitted.title);
    if (current.summary.trim() === submitted.summary) setSummary(submitted.summary);
    if (current.bodyMarkdown.trim() === submitted.bodyMarkdown) setBodyMarkdown(submitted.bodyMarkdown);
    setStatus(nextStatus);
    setSavedSnapshot(noteSnapshot({
      title: submitted.title,
      slug: note.slug,
      summary: submitted.summary,
      bodyMarkdown: submitted.bodyMarkdown,
      categoryId: submitted.categoryId ?? "",
      tagIds: submitted.tagIds ?? [],
    }));
    setSavedAt(new Date());
    setAttempted(false);
    setTouched({});
    onCommitted(note, nextStatus === "已发布");
  }

  async function submit(publish: boolean) {
    setAttempted(true);
    if (errorList.length) {
      requestAnimationFrame(() => summaryAlertRef.current?.focus());
      return;
    }
    const shouldPublish = publish && status !== "已发布";
    setSavingAction(shouldPublish ? "publish" : "save");
    setApiError("");
    const input: NoteInput = {
      slug: slug.trim(),
      title: title.trim(),
      summary: summary.trim(),
      bodyMarkdown: bodyMarkdown.trim(),
      categoryId: categoryId || null,
      tagIds,
    };
    try {
      const saved = await saveNote(input, savedSlug);
      commitNote(saved, input);
      if (shouldPublish) {
        const published = await publishNote(saved.slug);
        commitNote(published, input);
      }
    } catch (error) {
      setApiError(errorMessage(error));
    } finally {
      setSavingAction(null);
    }
  }

  function requestClose() {
    if (saving) return;
    if (dirty) setConfirmClose(true);
    else onClose();
  }

  const latest = useRef({ saving, confirmClose });
  latest.current = { saving, confirmClose };
  const fieldsRef = useRef({ title, summary, bodyMarkdown });
  fieldsRef.current = { title, summary, bodyMarkdown };
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;
  const submitRef = useRef(submit);
  submitRef.current = submit;

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (latest.current.confirmClose) {
        if (event.key === "Escape") {
          event.preventDefault();
          setConfirmClose(false);
        }
        return;
      }
      if (mod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!latest.current.saving) void submitRef.current(false);
      } else if (mod && event.key === "Enter") {
        event.preventDefault();
        if (!latest.current.saving) void submitRef.current(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => !element.closest("[inert]") && element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const savedTime = savedAt
    ? new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit" }).format(savedAt)
    : "";

  return (
    <div className="note-editor" role="dialog" aria-modal="true" aria-label="文章编辑器" onKeyDown={trapFocus}>
      <div className="note-editor-surface" inert={confirmClose || undefined}>
        <header className="note-editor-topbar">
          <button className="note-editor-back" type="button" onClick={requestClose} disabled={saving}>
            <Icon name="back" size={16} />返回
          </button>
          <div className="note-editor-heading">
            <span className="console-eyebrow">{savedSlug ? "内容管理 / 编辑文章" : "内容管理 / 新建文章"}</span>
            <div className="note-editor-state">
              <StatusBadge status={status} />
              <span className={`note-save-state${!saving && dirty ? " is-dirty" : !saving && !savedAt && !item ? " is-unsaved" : ""}`} aria-live="polite">
                {saving ? "正在保存…" : dirty ? "有未保存的更改" : savedAt ? `已保存 ${savedTime}` : item ? "所有更改已保存" : "尚未保存"}
              </span>
            </div>
          </div>
          <div className="note-editor-actions">
            {status === "已发布" ? (
              <button className="console-button console-button-primary" type="button" onClick={() => void submit(false)} disabled={saving}>
                {savingAction === "save" ? "正在保存…" : "更新"} <Icon name="arrow" size={15} />
              </button>
            ) : (
              <>
                <button className="console-button console-button-quiet" type="button" onClick={() => void submit(false)} disabled={saving}>
                  {savingAction === "save" ? "正在保存…" : "保存草稿"}
                </button>
                <button className="console-button console-button-primary" type="button" onClick={() => void submit(true)} disabled={saving}>
                  {savingAction === "publish" ? "正在发布…" : "发布"} <Icon name="arrow" size={15} />
                </button>
              </>
            )}
          </div>
        </header>
        {apiError && <div className="note-editor-error" role="alert">{apiError}</div>}
        <div className="note-editor-body">
          <div className="note-editor-main">
            {showSummary && (
              <div className="note-editor-errors" role="alert" tabIndex={-1} ref={summaryAlertRef}>
                <strong>还有 {errorList.length} 项需要完善</strong>
                <ul>
                  {errorList.map(({ field, message }) => (
                    <li key={field}>
                      <a href={`#note-field-${field}`} onClick={(event) => { event.preventDefault(); focusField(field); }}>{message}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <label className="visually-hidden" htmlFor="note-field-title">文章标题</label>
            <textarea
              id="note-field-title"
              ref={titleRef}
              className="note-title-input"
              rows={1}
              value={title}
              onChange={(event) => handleTitleChange(event.target.value)}
              onBlur={() => markTouched("title")}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  bodyRef.current?.focus();
                }
              }}
              placeholder="文章标题"
              maxLength={200}
              required
              aria-invalid={showFieldError("title") || undefined}
              aria-describedby={showFieldError("title") ? "note-title-error" : undefined}
            />
            {showFieldError("title") && <p className="note-field-error" id="note-title-error">{errors.title}</p>}
            <div className="note-editor-toolrow">
              <div className="note-view-tabs" role="group" aria-label="写作视图">
                {([["write", "编辑"], ["split", "分屏"], ["preview", "预览"]] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    data-mode={mode}
                    aria-pressed={view === mode}
                    className={view === mode ? "is-active" : ""}
                    onClick={() => setView(mode)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="note-editor-stats">{stats.characters} 字 · 约 {stats.minutes} 分钟</span>
            </div>
            {showFieldError("body") && <p className="note-field-error" id="note-body-error">{errors.body}</p>}
            <div className={`note-editor-panes is-${view}`}>
              {view !== "preview" && (
                <div className="note-pane is-write">
                  <div className="note-toolbar" role="toolbar" aria-label="Markdown 格式">
                    {NOTE_TOOLS.map((tool) => (
                      <button
                        key={tool.key}
                        type="button"
                        className="note-tool"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => applyFormat(tool.key)}
                        title={tool.label}
                        aria-label={tool.label}
                      >
                        <Icon name={tool.icon} size={16} />
                      </button>
                    ))}
                  </div>
                  <label className="visually-hidden" htmlFor="note-field-body">Markdown 正文</label>
                  <textarea
                    id="note-field-body"
                    ref={bodyRef}
                    className="note-textarea"
                    value={bodyMarkdown}
                    onChange={(event) => setBodyMarkdown(event.target.value)}
                    onBlur={() => markTouched("body")}
                    onKeyDown={handleBodyKeyDown}
                    placeholder={"用 Markdown 写作。\n\n## 一个小标题\n\n支持 **粗体**、*斜体*、`行内代码`、[链接](https://) 与代码块。"}
                    spellCheck={false}
                    required
                    aria-invalid={showFieldError("body") || undefined}
                    aria-describedby={showFieldError("body") ? "note-body-error" : undefined}
                  />
                </div>
              )}
              {view !== "write" && (
                <div className="note-pane is-preview">
                  <MarkdownPreview source={bodyMarkdown} />
                </div>
              )}
            </div>
          </div>
          <aside className="note-editor-aside">
            <section className="note-side-section">
              <h2>发布信息</h2>
              <div className="console-field note-field">
                <div className="note-field-head">
                  <label htmlFor="note-field-slug">Slug（公开 URL）</label>
                  {!savedSlug && <button className="note-field-action" type="button" onClick={generateSlug}>由标题生成</button>}
                </div>
                <input
                  id="note-field-slug"
                  ref={slugRef}
                  value={slug}
                  onChange={(event) => { setSlug(event.target.value); setSlugTouched(true); }}
                  onBlur={() => markTouched("slug")}
                  disabled={Boolean(savedSlug)}
                  placeholder="hello-world"
                  required
                  aria-invalid={showFieldError("slug") || undefined}
                  aria-describedby={showFieldError("slug") ? "note-slug-error" : "note-slug-hint"}
                />
                {showFieldError("slug")
                  ? <small className="note-field-error" id="note-slug-error">{errors.slug}</small>
                  : <small className="console-field-hint" id="note-slug-hint">{savedSlug ? "文章创建后 Slug 不可修改。" : "仅限小写字母、数字与连字符；发布后不可修改。"}</small>}
              </div>
              <label className="console-field">
                <span>分类</span>
                <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                  <option value="">未分类</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <div className="console-field note-tags-field">
                <span>标签</span>
                {tags.length ? (
                  <div className="note-tag-picker" role="group" aria-label="选择标签">
                    {tags.map((tag) => {
                      const selected = tagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          className={`note-tag${selected ? " is-selected" : ""}`}
                          aria-pressed={selected}
                          onClick={() => toggleTag(tag.id)}
                        >
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                ) : <small className="console-field-hint">还没有标签，可在「分类与标签」中创建。</small>}
              </div>
            </section>
            <section className="note-side-section">
              <h2>摘要</h2>
              <div className="console-field">
                <textarea
                  ref={summaryRef}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  onBlur={() => markTouched("summary")}
                  rows={5}
                  maxLength={500}
                  placeholder="一两句话说明这篇文章解决什么问题。"
                  required
                  aria-label="摘要"
                  aria-invalid={showFieldError("summary") || undefined}
                  aria-describedby={showFieldError("summary") ? "note-summary-error" : "note-summary-hint"}
                />
                {showFieldError("summary")
                  ? <small className="note-field-error" id="note-summary-error">{errors.summary}</small>
                  : <small className="console-field-hint console-field-meta" id="note-summary-hint"><span>显示在列表与搜索结果中</span><span>{summary.length}/500</span></small>}
              </div>
            </section>
            <section className="note-side-section note-side-hints">
              <h2>写作提示</h2>
              <ul>
                <li><kbd>⌘S</kbd><span>保存草稿</span></li>
                <li><kbd>⌘B</kbd><span>粗体</span></li>
                <li><kbd>⌘I</kbd><span>斜体</span></li>
                <li><kbd>⌘K</kbd><span>插入链接</span></li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
      {confirmClose && (
        <div className="note-editor-guard" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmClose(false); }}>
          <section className="console-modal console-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="note-close-title" aria-describedby="note-close-desc">
            <div className="console-confirm-icon"><Icon name="note" size={20} /></div>
            <h2 id="note-close-title">放弃未保存的更改？</h2>
            <p id="note-close-desc">返回后，这篇文章尚未保存的内容会丢失。</p>
            <div className="console-modal-actions">
              <button ref={keepEditingRef} className="console-button console-button-quiet" type="button" onClick={() => setConfirmClose(false)}>继续编辑</button>
              <button className="console-button console-button-danger" type="button" onClick={onClose}>放弃并返回</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ConfirmDialog({
  item,
  onCancel,
  onConfirm,
}: {
  item: ContentItem;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => cancelRef.current?.focus(), []);

  return (
    <div className="console-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="console-modal console-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="console-confirm-title" aria-describedby="console-confirm-desc">
        <div className="console-confirm-icon"><Icon name="trash" size={20} /></div>
        <h2 id="console-confirm-title">删除「{item.title}」？</h2>
        <p id="console-confirm-desc">删除后，这条{item.kind === "文章" ? "文章" : "项目"}将从管理列表中移除，此操作无法撤销。</p>
        <div className="console-modal-actions">
          <button ref={cancelRef} className="console-button console-button-quiet" type="button" onClick={onCancel}>取消</button>
          <button className="console-button console-button-danger" type="button" onClick={onConfirm}>确认删除</button>
        </div>
      </section>
    </div>
  );
}

export default function AdminConsole({
  theme,
  onToggleTheme,
}: {
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [tags, setTags] = useState<AdminTag[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"全部" | ContentStatus>("全部");
  const [createOpen, setCreateOpen] = useState(false);
  const [createKind, setCreateKind] = useState<ContentKind>("项目");
  const [editorItem, setEditorItem] = useState<ContentItem>();
  const [noteEditor, setNoteEditor] = useState<{ item?: ContentItem } | null>(null);
  const [editorBusy, setEditorBusy] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem>();
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authError, setAuthError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [loadingItems, setLoadingItems] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const copy = sectionCopy[section];
  const siteHome = import.meta.env.VITE_PUBLIC_SITE_URL?.replace(/\/+$/, "") || undefined;
  const modalOpen = createOpen || Boolean(deleteTarget);
  const overlayOpen = modalOpen || Boolean(noteEditor);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setCreateOpen(false);
      setDeleteTarget(undefined);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  useEffect(() => {
    if (!overlayOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [overlayOpen]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    let active = true;
    api.getSession()
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof AdminApiError && error.status === 401) {
          setAuthenticated(false);
        } else {
          setAuthError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    setLoadingItems(true);
    setLoadError("");
    Promise.all([api.listNotes(), api.listProjects(), api.listCategories(), api.listTags()])
      .then(([notes, projects, loadedCategories, loadedTags]) => {
        if (!active) return;
        setCategories(loadedCategories);
        setTags(loadedTags);
        setItems(toContentItems(notes, projects, loadedCategories));
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof AdminApiError && error.status === 401) {
          setAuthenticated(false);
        } else {
          setLoadError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) setLoadingItems(false);
      });
    return () => { active = false; };
  }, [authenticated, refreshKey]);

  const previousSection = useRef<Section>(section);

  useEffect(() => {
    if (!authenticated) return;
    if (previousSection.current === section) return;
    previousSection.current = section;
    if (section !== "settings") setRefreshKey((key) => key + 1);
  }, [section, authenticated]);

  const visibleItems = useMemo(() => {
    const kind = section === "notes" ? "文章" : section === "projects" ? "项目" : null;
    return items.filter((item) => {
      const matchesKind = !kind || item.kind === kind;
      const matchesStatus = statusFilter === "全部" || item.status === statusFilter;
      const matchesQuery = `${item.title} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase());
      return matchesKind && matchesStatus && matchesQuery;
    });
  }, [items, query, section, statusFilter]);

  function openCreate(kind: ContentKind = "文章") {
    if (kind === "文章") {
      setNoteEditor({});
      return;
    }
    setCreateKind("项目");
    setEditorItem(undefined);
    setEditorError("");
    setCreateOpen(true);
  }

  function openEdit(item: ContentItem) {
    if (item.kind === "文章") {
      setNoteEditor({ item });
      return;
    }
    setCreateKind("项目");
    setEditorItem(item);
    setEditorError("");
    setCreateOpen(true);
  }

  async function saveNote(input: NoteInput, slug: string | undefined): Promise<AdminNote> {
    try {
      return slug
        ? await api.updateNote(slug, {
          title: input.title,
          summary: input.summary,
          bodyMarkdown: input.bodyMarkdown,
          categoryId: input.categoryId,
          tagIds: input.tagIds,
        })
        : await api.createNote(input);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      throw error;
    }
  }

  async function publishNote(slug: string): Promise<AdminNote> {
    try {
      return await api.publishNote(slug);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      throw error;
    }
  }

  function handleNoteCommitted(note: AdminNote, published: boolean) {
    setStatusFilter("全部");
    setQuery("");
    setSection("notes");
    setRefreshKey((key) => key + 1);
    if (published) {
      setNotice({ text: `《${note.title}》已发布。`, tone: "success" });
    }
  }

  async function submitContent(submission: EditorSubmission) {
    setEditorBusy(true);
    setEditorError("");
    try {
      if (submission.kind === "文章") {
        if (editorItem) {
          await api.updateNote(editorItem.slug, {
            title: submission.values.title,
            summary: submission.values.summary,
            bodyMarkdown: submission.values.bodyMarkdown,
            categoryId: submission.values.categoryId,
            tagIds: submission.values.tagIds,
          });
        } else {
          await api.createNote(submission.values);
        }
      } else if (editorItem) {
        await api.updateProject(editorItem.slug, {
          name: submission.values.name,
          summary: submission.values.summary,
          description: submission.values.description,
          projectStatus: submission.values.projectStatus,
          techStack: submission.values.techStack,
          highlights: submission.values.highlights,
          categoryId: submission.values.categoryId,
          repositoryUrl: submission.values.repositoryUrl,
          demoUrl: submission.values.demoUrl,
        });
      } else {
        await api.createProject(submission.values);
      }
      setCreateOpen(false);
      setSection(submission.kind === "文章" ? "notes" : "projects");
      setStatusFilter("全部");
      setQuery("");
      setNotice({ text: submission.kind === "项目" && !editorItem ? "项目已创建并公开。" : "内容已保存。", tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      setEditorError(errorMessage(error));
    } finally {
      setEditorBusy(false);
    }
  }

  async function runAction(action: () => Promise<unknown>, successMessage: string) {
    try {
      await action();
      setNotice({ text: successMessage, tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      setNotice({ text: errorMessage(error), tone: "error" });
    }
  }

  async function saveTaxonomy(kind: "category" | "tag", id: string | undefined, input: TaxonomyInput) {
    try {
      if (kind === "category") {
        if (id) await api.updateCategory(id, input);
        else await api.createCategory(input);
      } else if (id) {
        await api.updateTag(id, input);
      } else {
        await api.createTag(input);
      }
      setNotice({ text: `${kind === "category" ? "分类" : "标签"}已保存。`, tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      setNotice({ text: errorMessage(error), tone: "error" });
      throw error;
    }
  }

  async function deleteTaxonomy(kind: "category" | "tag", id: string) {
    try {
      if (kind === "category") await api.deleteCategory(id);
      else await api.deleteTag(id);
      setNotice({ text: `${kind === "category" ? "分类" : "标签"}已删除。`, tone: "success" });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      setNotice({ text: errorMessage(error), tone: "error" });
    }
  }

  function requestDelete(item: ContentItem) {
    setDeleteTarget(item);
  }

  function confirmDelete() {
    const target = deleteTarget;
    setDeleteTarget(undefined);
    if (!target) return;
    void runAction(
      () => target.kind === "文章" ? api.deleteNote(target.slug) : api.deleteProject(target.slug),
      "内容已删除。",
    );
  }

  function toggleNotePublish(item: ContentItem) {
    void runAction(
      () => item.status === "已发布" ? api.unpublishNote(item.slug) : api.publishNote(item.slug),
      item.status === "已发布" ? "文章已撤回为草稿。" : "文章已发布。",
    );
  }

  async function login(email: string, password: string) {
    setLoginBusy(true);
    setAuthError("");
    try {
      await api.login(email, password);
      setAdminEmail(email);
      setAuthenticated(true);
    } catch (error) {
      setAuthError(errorMessage(error));
    } finally {
      setLoginBusy(false);
    }
  }

  async function logout() {
    await runAction(async () => {
      await api.logout();
      setAuthenticated(false);
      setAdminEmail("");
    }, "已退出登录。");
  }

  if (checkingSession) {
    return (
      <main className="console-login-page console-check-page">
        <div className="console-check" role="status" aria-live="polite">
          <span className="console-check-mark" aria-hidden="true"><BrandMark /></span>
          <p>正在验证管理员会话…</p>
          <span className="console-check-rail" aria-hidden="true"><i /></span>
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return <LoginPanel error={authError} pending={loginBusy} onLogin={login} />;
  }

  const connection = loadError ? "error" : loadingItems ? "syncing" : "ok";

  return (
    <div className="console-app">
      <a className="console-skip" href="#console-main" inert={noteEditor ? true : undefined}>跳到主要内容</a>
      <aside className={`console-sidebar${mobileNavOpen ? " is-open" : ""}`} inert={noteEditor ? true : undefined}>
        <a className="console-brand" href={siteHome} aria-label="CodeLiter 首页">
          <span className="console-brand-mark"><BrandMark /></span>
          <span className="console-wordmark"><strong>Code</strong><em>Liter</em><small>STUDIO</small></span>
        </a>
        <div className="console-sidebar-label">工作空间</div>
        <nav className="console-navigation" aria-label="管理后台">
          {navigation.map((item) => (
            <button type="button" key={item.id} aria-current={section === item.id ? "page" : undefined} className={`console-nav-item${section === item.id ? " is-active" : ""}`} onClick={() => { setSection(item.id); setMobileNavOpen(false); }}>
              <Icon name={item.icon} size={18} /><span>{item.label}</span>{section === item.id && <i />}
            </button>
          ))}
        </nav>
        <div className="console-sidebar-spacer" />
        <div className="console-sidebar-label">偏好</div>
        <button type="button" aria-current={section === "settings" ? "page" : undefined} className={`console-nav-item${section === "settings" ? " is-active" : ""}`} onClick={() => { setSection("settings"); setMobileNavOpen(false); }}><Icon name="settings" size={18} /><span>设置</span>{section === "settings" && <i />}</button>
        <div className="console-sidebar-bottom">
          <div className="console-sidebar-note"><span className="console-note-dot" /><span>你的灵感正在<br /><strong>慢慢成形。</strong></span></div>
          <button type="button" className="console-profile" onClick={() => setSection("settings")}><span className="console-avatar">弘</span><span className="console-profile-copy"><strong>弘毅</strong><small>站点所有者</small></span><Icon name="chevron" size={15} /></button>
        </div>
      </aside>

      {mobileNavOpen && <button className="console-mobile-scrim" type="button" aria-label="关闭导航" onClick={() => setMobileNavOpen(false)} />}
      <div className="console-main" inert={noteEditor ? true : undefined}>
        <header className="console-topbar">
          <button className="console-mobile-menu" type="button" aria-label={mobileNavOpen ? "关闭导航" : "打开导航"} onClick={() => setMobileNavOpen((open) => !open)}><Icon name={mobileNavOpen ? "close" : "menu"} /></button>
          <div className="console-breadcrumb"><span>CodeLiter</span><Icon name="chevron" size={14} /><strong>{copy.title}</strong></div>
          <div className="console-top-actions">
            <span className={`console-connection is-${connection}`} title={loadError || "管理 API 会话状态"}>
              <i />{connection === "error" ? "连接异常" : connection === "syncing" ? "同步中" : "已连接"}
            </span>
            <button
              className="console-theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={`切换到${theme === "dark" ? "浅色" : "深色"}主题`}
              title={`切换到${theme === "dark" ? "浅色" : "深色"}主题`}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
              <span>{theme === "dark" ? "浅色模式" : "深色模式"}</span>
            </button>
            {siteHome && <a className="console-site-link" href={siteHome} target="_blank" rel="noreferrer"><span>查看站点</span><Icon name="external" size={15} /></a>}
            <button className="console-avatar console-top-avatar" type="button" aria-label="打开账户设置" onClick={() => setSection("settings")}>弘</button>
          </div>
          {loadingItems && <span className="console-progress" aria-hidden="true"><i /></span>}
        </header>

        <main className="console-content" id="console-main">
          <div className="console-page-heading">
            <div><span className="console-eyebrow">{copy.eyebrow}</span><h1>{copy.title}<span className="console-title-period">.</span></h1><p>{copy.description}</p></div>
            {(section === "notes" || section === "projects") && <button className="console-button console-button-primary" type="button" onClick={() => openCreate(section === "notes" ? "文章" : "项目")}><Icon name="plus" size={17} />新建{section === "notes" ? "文章" : "项目"}</button>}
          </div>

          {loadError && <div className="console-inline-error" role="alert"><span>{loadError}</span><button type="button" onClick={() => setRefreshKey((key) => key + 1)}>重试</button></div>}
          {section === "overview" && (
            <Dashboard
              items={items}
              loading={loadingItems}
              onViewAll={() => { setSection("notes"); setQuery(""); }}
              onCreate={() => openCreate()}
              onEdit={openEdit}
              onManage={() => setSection("notes")}
              onCategories={() => setSection("categories")}
              siteHome={siteHome}
            />
          )}

          {(section === "notes" || section === "projects") && (
            <section className="console-panel console-list-panel">
              <div className="console-list-toolbar">
                <label className="console-search"><Icon name="search" size={17} /><span className="visually-hidden">搜索内容</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题或分类…" /></label>
                <label className="console-filter"><Icon name="filter" size={15} /><span className="visually-hidden">筛选内容状态</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "全部" | ContentStatus)}><option>全部</option><option>已发布</option><option>草稿</option></select></label>
                <span className="console-results-count">{loadingItems ? "加载中…" : `${visibleItems.length} 条内容`}</span>
                <button className={`console-refresh${loadingItems ? " is-loading" : ""}`} type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loadingItems}>
                  <Icon name="refresh" size={15} /><span>{loadingItems ? "刷新中" : "刷新"}</span>
                </button>
              </div>
              {loadingItems ? <TableSkeleton /> : <ContentTable items={visibleItems} onEdit={openEdit} onDelete={requestDelete} onTogglePublish={toggleNotePublish} />}
              <div className="console-list-footer"><span>数据来自管理 API</span><span>{loadingItems ? "加载中…" : `${visibleItems.length} 项`}</span></div>
            </section>
          )}

          {section === "categories" && (
            <CategoryManager
              items={items}
              categories={categories}
              tags={tags}
              loading={loadingItems}
              onSave={saveTaxonomy}
              onDelete={deleteTaxonomy}
            />
          )}
          {section === "settings" && <SettingsPanel email={adminEmail} siteHome={siteHome} onLogout={() => void logout()} />}
        </main>
        <footer className="console-footer"><span>CodeLiter <i>·</i> 内容管理</span><span>用清晰的边界，写值得留下的内容。</span></footer>
      </div>

      {createOpen && (
        <ContentEditor
          key={`${editorItem?.id ?? "new"}-${createKind}`}
          kind={createKind}
          item={editorItem}
          busy={editorBusy}
          error={editorError}
          categories={categories}
          tags={tags}
          onCancel={() => setCreateOpen(false)}
          onSave={submitContent}
        />
      )}
      {noteEditor && (
        <NoteEditor
          key={noteEditor.item?.slug ?? "new-note"}
          item={noteEditor.item}
          categories={categories}
          tags={tags}
          onClose={() => setNoteEditor(null)}
          onCommitted={handleNoteCommitted}
          saveNote={saveNote}
          publishNote={publishNote}
        />
      )}
      {deleteTarget && <ConfirmDialog item={deleteTarget} onCancel={() => setDeleteTarget(undefined)} onConfirm={confirmDelete} />}
      {notice && <div className={`console-toast is-${notice.tone}`} role="status">{notice.text}</div>}
    </div>
  );
}
