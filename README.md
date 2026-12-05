# 纸间 · 小说阅读站

基于 Cloudflare Pages Functions、D1 和 GitHub OAuth 的中文小说站。包含作品列表及分页、章节阅读、登录用户书架与阅读进度、管理员作品编辑和内容审核。

**体验Demo:[https://zhischooler-novel.pages.dev](https://zhischooler-novel.pages.dev)**

## 部署状态

- 仓库分支：`main`
- Pages 项目：`zhischooler-novel`
- D1 数据库：`zhischooler-novel`
- D1 binding：`DB`
- 迁移文件：`migrations/0001_init.sql`

部署前先确认 Cloudflare Pages 项目的 D1 binding 为变量名 `DB`，并将数据库绑定到 `zhischooler-novel`。

## 初始化 D1 数据库

在 Cloudflare Dashboard 打开数据库 `zhischooler-novel`，进入 **Console**，执行仓库中的 `migrations/0001_init.sql` 全部 SQL。也可以使用 Wrangler：

```bash
npx wrangler d1 migrations apply zhischooler-novel --remote
```

执行后会创建以下表：`users`、`novels`、`chapters`、`bookshelf`、`reading_progress`，并导入演示作品。

## Pages 配置

在 Pages 项目的设置中配置：

- Framework preset：`None`
- Build command：留空
- Build output directory：`.`
- D1 database binding：变量名 `DB`，数据库 `zhischooler-novel`

环境变量：

- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`（Secret）
- `SESSION_SECRET`（Secret）
- `ADMIN_GITHUB_IDS`（推荐，只填可信账号的数字 GitHub ID）
- 可选：`ADMIN_GITHUB_LOGINS`

GitHub OAuth App 的 Homepage URL 填 Pages 域名，Authorization callback URL 塑成：

```text
https://你的-pages-域名/api/auth/callback
```

例如：

```text
https://zhischooler-novel.pages.dev/api/auth/callback
```

不要公开提交 OAuth Client Secret、SESSION_SECRET 或管理员密钥。

## API

- `GET /api/novels?page=1&limit=8&category=都市&q=关键词`
- `GET /api/novels/:id?page=1&limit=20`
- `GET /api/novels/:id/chapters?page=1&limit=30`
- `GET /api/chapters/:id`
- `GET/POST/DELETE /api/shelf`
- `GET/PUT /api/progress`
- 管理员：`GET/POST /api/admin/novels`、`GET/PUT/DELETE /api/admin/novels/:id`、`GET/PATCH /api/admin/reviews`、`GET/PATCH /api/admin/moderation`

请仅发布拥有版权或已获授权的内容。本项目不包含支付、银行卡或付费内容功能。
