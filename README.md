# 纸间 · 小说阅读站

一个从零搭建的中文小说阅读站，使用 Cloudflare Pages Functions 提供 GitHub OAuth 登录。前端为原生 HTML/CSS/JavaScript，无构建步骤、无付费依赖，也不接银行卡或支付。

**在线开发状态：** 首页、分类筛选、搜索、作品详情、章节阅读、浏览器本地书架，以及 GitHub OAuth 登录流程已实现。当前作品和章节是演示内容；书架保存在当前浏览器。

## 本地预览

可用任意静态服务器预览阅读界面，例如在项目目录运行：

```bash
python3 -m http.server 8080
```

然后打开 `http://localhost:8080`。静态预览不包含 Cloudflare Functions，因此 GitHub 登录需部署到 Cloudflare Pages 后测试。

## 部署到 Cloudflare Pages（免费方案）

1. 在 Cloudflare Dashboard 选择 **Workers & Pages → Create application → Pages → Connect to Git**，连接本仓库 `Zhischooler/zhischooler-novel`。
2. Framework preset 选择 **None**；Build command 留空；Build output directory 填 `/`（或 `.`，以 Dashboard 提示为准）。本项目没有构建步骤。
3. 部署成功后，在 GitHub 开发者设置中创建 **OAuth App**：
   - Homepage URL：`https://<你的 Pages 域名>`
   - Authorization callback URL：`https://<你的 Pages 域名>/api/auth/callback`
4. 在 Pages 项目的 **Settings → Variables and Secrets** 添加以下生产环境变量。`GITHUB_CLIENT_SECRET` 和 `SESSION_SECRET` 必须设为 Secret：
   - `GITHUB_CLIENT_ID`：OAuth App 的 Client ID
   - `GITHUB_CLIENT_SECRET`：OAuth App 的 Client Secret（Secret）
   - `SESSION_SECRET`：一条足够随机的长密钥（Secret；可用 `openssl rand -base64 32` 生成）
5. 保存后重新部署。OAuth 回调域名必须与 GitHub OAuth App 中填写的完全一致。

Cloudflare Pages Free 通常可用于此类个人项目；Cloudflare/GitHub 可能会调整方案和配额，创建账号或绑定项目时请以各自 Dashboard 当前显示为准。此项目不需要支付集成或银行卡字段。

## GitHub OAuth 安全说明

- OAuth `state` 使用短期 HttpOnly、Secure、SameSite=Lax Cookie 校验，防止跨站请求伪造。
- GitHub access token 仅在服务端用于读取公开账号资料，不下发到浏览器，也不持久保存。
- 登录会话由 `SESSION_SECRET` 签名，有效期 7 天；浏览器 Cookie 为 HttpOnly、Secure、SameSite=Lax。
- GitHub OAuth 登录只标识读者身份。目前书架只存在本地浏览器，不会同步到账号或数据库。

## 目录结构

```text
.
├── index.html
├── styles.css
├── app.js
├── data.js
└── functions/
    ├── _shared/auth.js
    └── api/
        ├── auth/github.js
        ├── auth/callback.js
        ├── me.js
        └── logout.js
```

## 后续可以添加

- Cloudflare D1 持久化小说、章节、用户书架和阅读进度
- 管理员作品编辑界面、内容审核与分页
- 自定义域名、站点图标及搜索引擎元信息

请仅发布你拥有版权或已获授权的小说内容。
