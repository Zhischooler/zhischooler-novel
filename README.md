# 纸间 · 小说阅读站

基于 Cloudflare Pages Functions、D1 和 GitHub OAuth 的中文小说站。包含作品列表及分页、章节阅读、登录用户书架与阅读进度、管理员作品编辑和内容审核。无支付或银行卡功能。

## Cloudflare Pages 与 D1 部署

1. 将仓库连接到 Cloudflare Pages，Framework preset 选 **None**，Build command 留空，Build output directory 使用 `.`。
2. 在 Cloudflare 创建 D1 数据库，数据库名称建议 `zhischooler-novel`。复制数据库 ID。
3. 修改 `wrangler.toml` 中的 `database_id` 为真实 D1 ID；Cloudflare Pages 项目使用 Wrangler 配置时，确认项目关联此配置。也可以在 Pages 项目 **Settings → Functions → D1 database bindings** 中绑定变量名 `DB` 到刚创建的数据库。
4. 在仓库目录执行数据库迁移（需安装 Wrangler 并登录 Cloudflare）：

   ```bash
   npx wrangler d1 migrations apply zhischooler-novel --remote
   ```

   首次迁移会创建用户、小说、章节、书架和阅读进度表，并导入四部演示小说及章节。若你用 Dashboard 绑定而未使用 `wrangler.toml`，可用 D1 控制台执行 `migrations/0001_init.sql`。
5. Pages 项目设置中添加变量/密钥：
   - `GITHUB_CLIENT_ID`：GitHub OAuth App Client ID
   - `GITHUB_CLIENT_SECRET`：GitHub OAuth App Client Secret（Secret）
   - `SESSION_SECRET`：随机长密钥（Secret，可用 `openssl rand -base64 32` 生成）
   - `ADMIN_GITHUB_IDS`：管理员 GitHub 数字用户 ID，逗号分隔（推荐）
   - 或 `ADMIN_GITHUB_LOGINS`：管理员 GitHub 登录名，逗号分隔
6. 创建 GitHub OAuth App：Homepage URL 填 Pages 域名；Authorization callback URL 填 `https://<Pages域名>/api/auth/callback`。保存变量后重新部署。
7. 首次部署后，管理员用配置的 GitHub 账号登录，访问 `https://<Pages域名>/#/admin`。

不要公开提交 OAuth Client Secret 或 `SESSION_SECRET`。管理员列表应只配置可信账号。数据库首次初始化及生产部署前，请先确认目标 D1 数据库。

## 功能

- 首页/分类/搜索：通过 D1 查询已发布作品，结果分页（每页 8 部，API 可调）。
- 作品及章节：作品目录和章节正文保存在 D1，阅读章节支持目录分页。
- 书架和阅读进度：登录用户的数据按 GitHub 数字 ID 隔离并保存至 D1；未登录时不会伪装成持久保存。
- 管理端：GitHub 管理员 allowlist；新增/编辑作品与章节；草稿、待审核、发布、驳回状态；审核队列及分页作品列表。
- 内容审核：仅 `published` 作品及章节对公众可见。请只上传自己拥有版权或已获授权的内容。

## API 概览

- `GET /api/novels?page=1&limit=8&category=都市&q=...`
- `GET /api/novels/:id?page=1&limit=20`
- `GET /api/novels/:id/chapters?page=1&limit=30`
- `GET /api/chapters/:id`
- `GET/POST/DELETE /api/shelf`
- `GET/PUT /api/progress`
- 管理员：`GET/POST /api/admin/novels`、`GET/PUT/DELETE /api/admin/novels/:id`、`GET/PATCH /api/admin/reviews`、`GET/PATCH /api/admin/moderation`

本项目使用 Cloudflare 免费方案可用的服务为目标，但免费配额与产品设置可能变化；以 Cloudflare Dashboard 当前显示为准。无银行卡、支付网关或付费内容设计。
