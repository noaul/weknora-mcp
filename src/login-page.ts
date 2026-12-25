/** Server-rendered login and OAuth 2.1 consent pages aligned with Mail Hub MCP / DaMail. */

export const LOGIN_STYLESHEET_PATH = "/mcp-console/assets/login.css";

const BRAND_HEADER = `<div class="brand-head">
<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none"><path d="M9.5 11.5L13.5 24.5L18 14L22.5 24.5L26.5 11.5" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27.5" cy="9.5" r="2.8" fill="#b4f1ff"/></svg></span>
<span class="brand-meta"><strong>WeKnora MCP</strong><span>知识库管理控制台与 OAuth 2.1 网关</span></span>
</div>`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function page(title: string, body: string, footnote = "WeKnora MCP · 仅限授权管理员"): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="${LOGIN_STYLESHEET_PATH}">
</head>
<body>
<main class="card">
${BRAND_HEADER}
${body}
</main>
<p class="footnote">${escapeHtml(footnote)}</p>
</body>
</html>`;
}

function errorBlock(error?: string): string {
  return error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : "";
}

function credentialFields(username?: string): string {
  return `<label>用户名
<input name="username" autocomplete="username" required maxlength="100" value="${escapeHtml(username ?? "")}"${username ? "" : " autofocus"}>
</label>
<label>密码
<input name="password" type="password" autocomplete="current-password" required maxlength="256"${username ? " autofocus" : ""}>
</label>`;
}

export function consoleLoginPage(options: {
  action: string;
  formToken: string;
  username?: string;
  error?: string;
}): string {
  return page(
    "登录 · WeKnora MCP 控制台",
    `<h1>登录管理控制台</h1>
<p class="lead">统一管理 WeKnora 知识库 OAuth 2.1 网页授权、Bearer 令牌与知识库访问范围。</p>
${errorBlock(options.error)}
<form method="post" action="${escapeHtml(options.action)}">
<input type="hidden" name="form_token" value="${escapeHtml(options.formToken)}">
${credentialFields(options.username)}
<button type="submit">登录管理控制台</button>
</form>`,
  );
}

const DYNAMIC_CAPABILITY_CHOICES = [
  ["knowledge.read", "读取与检索", "知识库检索、Wiki 与文档查询（必选）", true],
  ["conversation.use", "对话与会话", "创建并管理客户端专属对话会话", false],
  ["knowledge.write", "导入与更新知识", "从 URL、文本或受限目录导入知识", false],
  ["agents.read", "Agent 查询", "列出与调用已配置的 WeKnora Agent", false],
] as const;

export function authorizePage(options: {
  action: string;
  request: string;
  clientLabel: string;
  redirectHost: string;
  redirectUri?: string;
  isLoopback?: boolean;
  isDynamic?: boolean;
  username?: string;
  error?: string;
}): string {
  const grantsBlock = options.isDynamic
    ? `<div class="grants">${DYNAMIC_CAPABILITY_CHOICES.map(
        ([id, label, desc, required]) =>
          `<label class="grant-item"><input type="checkbox" name="cap_${id.replace(".", "_")}" value="1"${required ? " checked disabled" : ""}><span><b>${escapeHtml(label)}</b><small>${escapeHtml(desc)}</small></span></label>`,
      ).join("")}</div>`
    : `<p class="hint">该预建凭据的可访问工具与知识库范围由管理台「客户端授权」策略决定。</p>`;

  return page(
    "授权访问 · WeKnora MCP",
    `<h1>允许 <strong>${escapeHtml(options.clientLabel)}</strong> 访问知识库？</h1>
<p class="lead">客户端名称由申请方提供。请确认回调主机 <strong>${escapeHtml(options.redirectHost)}</strong> 属于你正在连接的应用。</p>
${options.redirectUri ? `<div class="uri">${escapeHtml(options.redirectUri)}</div>` : ""}
${options.isLoopback ? `<p class="warn">仅当你刚刚在本机启动登录时才允许本地回环回调。</p>` : ""}
${errorBlock(options.error)}
<form method="post" action="${escapeHtml(options.action)}">
<input type="hidden" name="request" value="${escapeHtml(options.request)}">
${grantsBlock}
${credentialFields(options.username)}
<!-- "allow" comes first so that pressing Enter authorizes. -->
<div class="actions">
<button type="submit" name="decision" value="allow">登录并确认授权</button>
<button type="submit" name="decision" value="deny" class="secondary" formnovalidate>拒绝</button>
</div>
</form>`,
    "授权后可在管理台「客户端授权」随时调整权限、知识库范围或一键吊销",
  );
}

export function errorPage(message: string): string {
  return page(
    "无法继续 · WeKnora MCP",
    `<h1>无法继续</h1>
${errorBlock(message)}
<p class="hint">请返回发起授权的应用重试；如果问题持续，请在控制台检查该 OAuth 凭据的回调地址与启用状态。</p>`,
  );
}
