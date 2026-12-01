# CodeLiter 管理后台

管理后台是独立的 React + TypeScript + Vite 前端，可单独构建并部署到静态托管平台。它通过浏览器直接请求 Fastify 管理 API；认证使用服务端 HttpOnly 会话 Cookie，前端不保存管理员凭据或会话令牌。

管理台与门户复用 `frontend/shared` 中的品牌标志和设计令牌；构建时会将资源打入各自的静态产物，不形成运行时部署依赖。

## 本地开发

要求 Node.js 26.13.1 或更高版本。

```bash
npm ci
cp .env.example .env.local
npm run dev
```

`.env.local` 中：

- `VITE_API_BASE_URL`：后端 origin，不带路径，例如 `http://localhost:3000`。
- `VITE_PUBLIC_SITE_URL`：公开门户地址，用于“查看站点”入口。

开发时确保后端 `ADMIN_ORIGIN` 与 Vite 地址完全一致（默认 `http://localhost:5173`）。登录失败、配置缺失和 API 错误会显示在界面中。

## 构建和部署

```bash
npm test
npm run build
npm run preview
```

`VITE_API_BASE_URL` 和 `VITE_PUBLIC_SITE_URL` 是 Vite 构建期公开配置；更改它们需要重新构建，不要将密钥放入 `VITE_` 变量。Render Static Site 应从仓库根目录构建，Build Command 使用 `npm --prefix frontend/console ci && npm --prefix frontend/console run build`，Publish Directory 使用 `frontend/console/dist`。在 Render 服务的 Environment 中设置 `VITE_API_BASE_URL=https://api.codeliter.me` 和 `VITE_PUBLIC_SITE_URL=https://codeliter.me`。

`.github/workflows/build-console.yml` 会先测试并构建管理台，再调用 Render Deploy Hook 部署。将 Render 服务的 Deploy Hook URL 保存为仓库 Actions secret `RENDER_CONSOLE_DEPLOY_HOOK_URL`。自动部署由 Actions 负责，因此建议关闭 Render Auto-Deploy，避免重复部署。GitHub Actions 变量 `CONSOLE_API_BASE_URL` 和 `CONSOLE_PUBLIC_SITE_URL` 仅用于 CI 构建校验；Render 自己构建时使用 Render 服务中配置的环境变量。

部署生产环境时：

1. 将后端 `ADMIN_ORIGIN` 设置为管理台完整 origin（生产环境为 `https://console.codeliter.me`），并将 `PUBLIC_ORIGIN` 设置为门户 origin（`https://codeliter.me`）。
2. 生产环境的管理台和 API 都使用 HTTPS，并将 `VITE_API_BASE_URL` 配置为 `https://api.codeliter.me`。构建 workflow 默认使用此地址；如设置 GitHub Actions variable `CONSOLE_API_BASE_URL`，请保持该值一致。
3. 当前会话 Cookie 使用 `SameSite=Strict`。建议将管理台和 API 部署在同一站点下的不同子域名（例如 `console.example.com` 与 `api.example.com`）；不同站点之间的 Cookie 策略不在当前后端配置支持范围内。
4. 管理台/API 必须使用同站点域名，才能可靠发送 `SameSite=Strict` 会话 Cookie。Render 服务需要绑定 `api.codeliter.me` 并完成 DNS/TLS 配置。每个后端环境仅接受一个 `ADMIN_ORIGIN` 和一个 `PUBLIC_ORIGIN`；本地、预发布和生产环境应分别配置。

## 当前 API 能力边界

- 已接入管理员登录、会话恢复/登出、文章和项目的读取、创建、编辑、删除。
- 文章支持发布和撤回；后端创建项目时会直接公开。
- 分类与标签支持读取、新建、编辑和删除，并可在文章/项目编辑时关联分类、在文章中关联标签；仍未提供的能力包括站点资料设置、访问分析和媒体上传。
