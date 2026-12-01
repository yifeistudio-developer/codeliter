# CodeLiter 门户 MVP

基于 React、TypeScript 与 Vite 的独立前端原型，覆盖首页、学习笔记、项目实践、关于页及笔记/项目详情。

```bash
npm install
npm run dev
```

首页导航、分类筛选、笔记分页和站内搜索可交互；支持中文/English、明/暗/随系统主题，并保存访客偏好。`/`、`/notes`、`/notes/:slug`、`/projects`、`/projects/:slug` 与 `/about` 为公开路由。笔记与项目通过 `VITE_API_BASE_URL` 从 Fastify API 加载，默认为 `https://codeliter.onrender.com`；仅显示后端已发布的内容。Render 的 `PUBLIC_ORIGIN` 需设为门户域名 `https://codeliter.me`。

管理后台已拆分为可独立构建部署的应用，见 [`../console/README.md`](../console/README.md)。

门户和管理台共用 `frontend/shared` 的品牌标志及基础颜色/字体令牌；页面布局和应用样式仍各自维护。

门户设计规范与信息架构见 [`proto/README.md`](./proto/README.md)。

## 部署到 GitHub Pages

仓库的 `.github/workflows/deploy-pages.yml` 会在 `main` 分支的前端文件变更时构建并发布站点，也可在 GitHub Actions 中手动运行。首次部署前，在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。发布使用 `/仓库名/` 子路径，并生成 `404.html` 以支持直接打开或刷新客户端路由。

GitHub Pages workflow 会将 API origin 注入静态构建；后端和 MongoDB 独立部署。
