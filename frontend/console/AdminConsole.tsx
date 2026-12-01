import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AdminApiError,
  createAdminApi,
  type AdminNote,
  type AdminProject,
  type NoteInput,
  type ProjectInput,
} from "./src/api";
import { BrandMark } from "../shared/components/BrandMark";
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

const api = createAdminApi(
  import.meta.env.VITE_API_BASE_URL?.trim() || "https://api.codeliter.me",
);

const navigation: { id: Section; label: string; icon: IconName }[] = [
  { id: "overview", label: "工作台", icon: "grid" },
  { id: "notes", label: "文章", icon: "note" },
  { id: "projects", label: "项目", icon: "folder" },
  { id: "categories", label: "分类与标签", icon: "tag" },
];

type IconName = "grid" | "note" | "folder" | "tag" | "settings" | "search" | "plus" | "arrow" | "external" | "menu" | "close" | "calendar" | "clock" | "eye" | "chevron" | "sun" | "moon";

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
    calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 10h17" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    eye: <><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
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

function toContentItems(notes: AdminNote[], projects: AdminProject[]): ContentItem[] {
  return [
    ...notes.map((note) => ({
      id: `note-${note.slug}`,
      slug: note.slug,
      title: note.title,
      kind: "文章" as const,
      category: note.categoryId ? "已关联分类" : "未分类",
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
      category: project.categoryId ? "已关联分类" : "未分类",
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
  return <span className={`console-status ${status === "草稿" ? "is-draft" : "is-published"}`}><i />{status}</span>;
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
    return <div className="console-empty"><span className="console-empty-mark">—</span><strong>还没有内容</strong><span>试试调整筛选条件，或新建一条内容。</span></div>;
  }

  return (
    <div className="console-table-scroll">
      <table className={`console-table${compact ? " is-compact" : ""}`}>
        <thead>
          <tr><th>标题</th><th>类型</th><th>状态</th><th>分类</th><th>最后更新</th><th><span className="visually-hidden">打开</span></th></tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="console-title-cell"><span className="console-kind-mark">{item.kind === "文章" ? "N" : "P"}</span>{onEdit ? <button className="console-title-button" type="button" onClick={() => onEdit(item)}><strong>{item.title}</strong></button> : <strong>{item.title}</strong>}</td>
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

function Dashboard({
  items,
  onViewAll,
  onCreate,
  onEdit,
  siteHome,
}: {
  items: ContentItem[];
  onViewAll: () => void;
  onCreate: () => void;
  onEdit: (item: ContentItem) => void;
  siteHome?: string;
}) {
  const published = items.filter((item) => item.status === "已发布").length;
  const categoryCount = new Set(items.map((item) => item.category)).size;
  const dateLabel = new Intl.DateTimeFormat("zh-CN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <>
      <div className="console-welcome">
        <div>
          <span className="console-eyebrow">{dateLabel}</span>
          <h2>你好，弘毅<span className="console-title-period">.</span></h2>
          <p>今天也为值得记录的想法，留一点空间。</p>
        </div>
        <button className="console-button console-button-primary" type="button" onClick={onCreate}><Icon name="plus" size={17} />新建文章</button>
      </div>

      <section className="console-stats" aria-label="站点摘要">
        <article className="console-stat-card">
          <span className="console-stat-label">已发布内容 <Icon name="note" size={16} /></span>
          <strong>{published.toString().padStart(2, "0")}</strong>
          <span className="console-stat-foot">文章与项目合计</span>
        </article>
        <article className="console-stat-card">
          <span className="console-stat-label">文章 <Icon name="note" size={16} /></span>
          <strong>{items.filter((item) => item.kind === "文章").length.toString().padStart(2, "0")}</strong>
          <span className="console-stat-foot">持续积累中</span>
        </article>
        <article className="console-stat-card">
          <span className="console-stat-label">项目 <Icon name="folder" size={16} /></span>
          <strong>{items.filter((item) => item.kind === "项目").length.toString().padStart(2, "0")}</strong>
          <span className="console-stat-foot">实践与作品</span>
        </article>
        <article className="console-stat-card console-stat-card-accent">
          <span className="console-stat-label">内容分类 <Icon name="tag" size={16} /></span>
          <strong>{categoryCount.toString().padStart(2, "0")}</strong>
          <span className="console-stat-foot">让知识更易发现</span>
        </article>
      </section>

      <div className="console-dashboard-grid">
        <section className="console-panel console-traffic">
          <div className="console-panel-heading">
            <div><span className="console-eyebrow">站点概览</span><h3>访问趋势</h3></div>
            <span className="console-data-note"><i />演示数据</span>
          </div>
          <div className="console-traffic-summary"><strong>1,284</strong><span>最近 7 天浏览量</span><span className="console-trend">↗ 12.8%</span></div>
          <div className="console-chart" role="img" aria-label="最近七天浏览量趋势：周一至周日分别为 32、48、40、68、54、82、72">
            <div className="console-chart-y"><span>100</span><span>50</span><span>0</span></div>
            <div className="console-chart-bars">
              {[32, 48, 40, 68, 54, 82, 72].map((height, index) => (
                <div className="console-chart-column" key={index}><span className={index === 5 ? "is-highlight" : ""} style={{ height: `${height}%` }} /><small>{["一", "二", "三", "四", "五", "六", "日"][index]}</small></div>
              ))}
            </div>
          </div>
        </section>

        <section className="console-panel console-quick-panel">
          <div className="console-panel-heading"><div><span className="console-eyebrow">快速入口</span><h3>开始管理</h3></div></div>
          <button type="button" className="console-quick-link" onClick={onCreate}><span className="console-quick-icon"><Icon name="plus" /></span><span><strong>写一篇文章</strong><small>记录新的学习与实践</small></span><Icon name="arrow" size={16} /></button>
          <button type="button" className="console-quick-link" onClick={onViewAll}><span className="console-quick-icon"><Icon name="folder" /></span><span><strong>管理内容</strong><small>查看文章和项目</small></span><Icon name="arrow" size={16} /></button>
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

function CategoryManager({ items }: { items: ContentItem[] }) {
  return (
    <section className="console-panel console-category-panel">
      <div className="console-panel-heading"><div><span className="console-eyebrow">内容结构</span><h3>分类与标签</h3></div><span className="console-count-label">{items.length} 条内容</span></div>
      <div className="console-inline-note"><span className="console-note-dot" />当前后端尚未提供分类与标签管理 API；管理台不会显示演示分类或提交未支持的修改。</div>
    </section>
  );
}

function SettingsPanel({
  email,
  onLogout,
}: {
  email: string;
  onLogout: () => void;
}) {
  return (
    <div className="console-settings-layout">
      <section className="console-panel console-settings-panel">
        <div className="console-panel-heading"><div><span className="console-eyebrow">当前会话</span><h3>管理员账户</h3></div></div>
        <label className="console-field"><span>登录邮箱</span><input value={email || "已验证的管理员会话"} readOnly /></label>
        <div className="console-settings-footer"><span>站点资料设置尚无后端 API。</span><button className="console-button console-button-primary" type="button" onClick={onLogout}>退出登录</button></div>
      </section>
      <aside className="console-panel console-account-panel">
        <span className="console-eyebrow">连接状态</span><div className="console-avatar console-avatar-large">C</div><h3>管理 API</h3><p>会话由服务端 Cookie 验证。</p><span className="console-session-status"><i />已连接</span>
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onLogin(email, password);
  }

  return (
    <main className="console-login-page">
      <section className="console-login-card">
        <a className="console-login-brand" href={import.meta.env.VITE_PUBLIC_SITE_URL || "/"}>Code<span>Liter</span></a>
        <span className="console-eyebrow">CODELITER / 管理端</span>
        <h1>欢迎回来<span className="console-title-period">.</span></h1>
        <p>使用站点管理员账户登录。</p>
        <form onSubmit={submit}>
          <label className="console-field"><span>邮箱</span><input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="console-field"><span>密码</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="console-form-error" role="alert">{error}</p>}
          <button className="console-button console-button-primary" type="submit" disabled={pending}>{pending ? "正在登录…" : "登录管理后台"} <Icon name="arrow" size={16} /></button>
        </form>
      </section>
    </main>
  );
}

function ContentEditor({
  kind: initialKind,
  item,
  busy,
  error,
  onCancel,
  onSave,
}: {
  kind: ContentKind;
  item?: ContentItem;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSave: (submission: EditorSubmission) => Promise<void>;
}) {
  const [kind, setKind] = useState<ContentKind>(item?.kind ?? initialKind);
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
        values: { slug: cleanSlug, title: cleanTitle, summary: cleanSummary, bodyMarkdown: bodyMarkdown.trim() },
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
        repositoryUrl: repositoryUrl.trim() || null,
        demoUrl: demoUrl.trim() || null,
      },
    });
  }

  return (
    <div className="console-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="console-modal console-editor-modal" role="dialog" aria-modal="true" aria-labelledby="console-modal-title">
        <div className="console-modal-heading"><div><span className="console-eyebrow">{item ? "内容管理 / 编辑" : "内容管理 / 新建"}</span><h2 id="console-modal-title">{item ? "编辑内容" : `新建${kind === "文章" ? "文章" : "项目"}`}</h2></div><button className="console-icon-button" type="button" aria-label="关闭" onClick={onCancel}><Icon name="close" /></button></div>
        <form onSubmit={submit}>
          {!item && <label className="console-field"><span>内容类型</span><select value={kind} onChange={(event) => setKind(event.target.value as ContentKind)}><option>文章</option><option>项目</option></select></label>}
          <label className="console-field"><span>Slug（公开 URL）</span><input value={slug} onChange={(event) => setSlug(event.target.value)} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" title="仅使用小写字母、数字和连字符" disabled={Boolean(item)} required /></label>
          <label className="console-field"><span>{kind === "文章" ? "标题" : "项目名称"}</span><input ref={titleRef} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label>
          <label className="console-field"><span>摘要</span><textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={2} maxLength={500} required /></label>
          {kind === "文章" ? (
            <label className="console-field"><span>Markdown 正文</span><textarea className="console-editor-body" value={bodyMarkdown} onChange={(event) => setBodyMarkdown(event.target.value)} rows={9} required /></label>
          ) : (
            <>
              <label className="console-field"><span>项目说明</span><textarea className="console-editor-body" value={description} onChange={(event) => setDescription(event.target.value)} rows={5} required /></label>
              <label className="console-field"><span>项目状态</span><input value={projectStatus} onChange={(event) => setProjectStatus(event.target.value)} maxLength={80} required /></label>
              <label className="console-field"><span>技术栈（逗号分隔）</span><input value={techStack} onChange={(event) => setTechStack(event.target.value)} /></label>
              <label className="console-field"><span>实践亮点（每行一条）</span><textarea value={highlights} onChange={(event) => setHighlights(event.target.value)} rows={3} /></label>
              <label className="console-field"><span>代码仓库 URL</span><input type="url" pattern="https?://.+" value={repositoryUrl} onChange={(event) => setRepositoryUrl(event.target.value)} /></label>
              <label className="console-field"><span>演示 URL</span><input type="url" pattern="https?://.+" value={demoUrl} onChange={(event) => setDemoUrl(event.target.value)} /></label>
            </>
          )}
          {kind === "项目" && !item && <p className="console-modal-note">当前后端在创建项目时会立即公开。</p>}
          {error && <p className="console-form-error" role="alert">{error}</p>}
          <div className="console-modal-actions"><button className="console-button console-button-quiet" type="button" onClick={onCancel}>取消</button><button className="console-button console-button-primary" type="submit" disabled={busy}>{busy ? "正在保存…" : "保存"} <Icon name="arrow" size={15} /></button></div>
        </form>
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
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"全部" | ContentStatus>("全部");
  const [createOpen, setCreateOpen] = useState(false);
  const [createKind, setCreateKind] = useState<ContentKind>("文章");
  const [editorItem, setEditorItem] = useState<ContentItem>();
  const [editorBusy, setEditorBusy] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState("");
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

  useEffect(() => {
    if (!createOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [createOpen]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3000);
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
    Promise.all([api.listNotes(), api.listProjects()])
      .then(([notes, projects]) => {
        if (active) setItems(toContentItems(notes, projects));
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
    setCreateKind(kind);
    setEditorItem(undefined);
    setEditorError("");
    setCreateOpen(true);
  }

  function openEdit(item: ContentItem) {
    setCreateKind(item.kind);
    setEditorItem(item);
    setEditorError("");
    setCreateOpen(true);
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
      setNotice(submission.kind === "项目" && !editorItem ? "项目已创建并公开。" : "内容已保存。");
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
      setNotice(successMessage);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) setAuthenticated(false);
      setNotice(errorMessage(error));
    }
  }

  function deleteContent(item: ContentItem) {
    if (!window.confirm(`确定删除“${item.title}”吗？删除后内容将从管理列表中移除。`)) return;
    void runAction(
      () => item.kind === "文章" ? api.deleteNote(item.slug) : api.deleteProject(item.slug),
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
    return <main className="console-login-page"><p role="status">正在验证管理员会话…</p></main>;
  }

  if (!authenticated) {
    return <LoginPanel error={authError} pending={loginBusy} onLogin={login} />;
  }

  return (
    <div className="console-app">
      <aside className={`console-sidebar${mobileNavOpen ? " is-open" : ""}`}>
        <a className="console-brand" href={siteHome} aria-label="CodeLiter 首页">
          <span className="console-brand-mark"><BrandMark /></span>
          <span className="console-wordmark"><strong>Code</strong><em>Liter</em><small>STUDIO</small></span>
        </a>
        <div className="console-sidebar-label">工作空间</div>
        <nav className="console-navigation" aria-label="管理后台">
          {navigation.map((item) => (
            <button type="button" key={item.id} className={`console-nav-item${section === item.id ? " is-active" : ""}`} onClick={() => { setSection(item.id); setMobileNavOpen(false); }}>
              <Icon name={item.icon} size={18} /><span>{item.label}</span>{section === item.id && <i />}
            </button>
          ))}
        </nav>
        <div className="console-sidebar-spacer" />
        <div className="console-sidebar-label">偏好</div>
        <button type="button" className={`console-nav-item${section === "settings" ? " is-active" : ""}`} onClick={() => { setSection("settings"); setMobileNavOpen(false); }}><Icon name="settings" size={18} /><span>设置</span>{section === "settings" && <i />}</button>
        <div className="console-sidebar-bottom">
          <div className="console-sidebar-note"><span className="console-note-dot" /><span>你的灵感正在<br /><strong>慢慢成形。</strong></span></div>
          <button type="button" className="console-profile" onClick={() => setSection("settings")}><span className="console-avatar">弘</span><span className="console-profile-copy"><strong>弘毅</strong><small>站点所有者</small></span><Icon name="chevron" size={15} /></button>
        </div>
      </aside>

      {mobileNavOpen && <button className="console-mobile-scrim" type="button" aria-label="关闭导航" onClick={() => setMobileNavOpen(false)} />}
      <div className="console-main">
        <header className="console-topbar">
          <button className="console-mobile-menu" type="button" aria-label={mobileNavOpen ? "关闭导航" : "打开导航"} onClick={() => setMobileNavOpen((open) => !open)}><Icon name={mobileNavOpen ? "close" : "menu"} /></button>
          <div className="console-breadcrumb"><span>CodeLiter</span><Icon name="chevron" size={14} /><strong>{copy.title}</strong></div>
          <div className="console-top-actions">
            <span className="console-demo-pill"><i />管理 API</span>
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
        </header>

        <main className="console-content">
          <div className="console-page-heading">
            <div><span className="console-eyebrow">{copy.eyebrow}</span><h1>{copy.title}<span className="console-title-period">.</span></h1><p>{copy.description}</p></div>
            {(section === "notes" || section === "projects") && <button className="console-button console-button-primary" type="button" onClick={() => openCreate(section === "notes" ? "文章" : "项目")}><Icon name="plus" size={17} />新建{section === "notes" ? "文章" : "项目"}</button>}
          </div>

          {loadError && <div className="console-inline-error" role="alert">{loadError}<button type="button" onClick={() => setRefreshKey((key) => key + 1)}>重试</button></div>}
          {section === "overview" && <Dashboard items={items} onViewAll={() => { setSection("notes"); setQuery(""); }} onCreate={() => openCreate()} onEdit={openEdit} siteHome={siteHome} />}

          {(section === "notes" || section === "projects") && (
            <section className="console-panel console-list-panel">
              <div className="console-list-toolbar">
                <label className="console-search"><Icon name="search" size={17} /><span className="visually-hidden">搜索内容</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题或分类…" /></label>
                <label className="console-filter"><Icon name="calendar" size={15} /><span className="visually-hidden">筛选内容状态</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "全部" | ContentStatus)}><option>全部</option><option>已发布</option><option>草稿</option></select></label>
                <span className="console-results-count">{visibleItems.length} 条内容</span>
              </div>
              {loadingItems ? <div className="console-loading" role="status">正在加载内容…</div> : <ContentTable items={visibleItems} onEdit={openEdit} onDelete={deleteContent} onTogglePublish={toggleNotePublish} />}
              <div className="console-list-footer"><span>数据来自管理 API</span><span>{visibleItems.length} 项</span></div>
            </section>
          )}

          {section === "categories" && <CategoryManager items={items} />}
          {section === "settings" && <SettingsPanel email={adminEmail} onLogout={() => void logout()} />}
          {section === "overview" && loadingItems && <div className="console-loading" role="status">正在加载内容…</div>}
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
          onCancel={() => setCreateOpen(false)}
          onSave={submitContent}
        />
      )}
      {notice && <div className="console-toast" role="status">{notice}</div>}
    </div>
  );
}
