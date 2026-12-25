// Mail Hub MCP Unified Admin Console for WeKnora MCP
const THEME_KEY = 'weknora-mcp-theme';
const ACCENT_KEY = 'weknora-mcp.accent';
const GLASS_KEY = 'weknora-mcp.glass';

const ACCENT_PRESETS = [
  { key: 'blue', label: '拂晓蓝' },
  { key: 'indigo', label: '靛蓝' },
  { key: 'purple', label: '酱紫' },
  { key: 'pink', label: '品红' },
  { key: 'orange', label: '日暮橙' },
  { key: 'green', label: '极光绿' },
  { key: 'cyan', label: '明青' },
  { key: 'slate', label: '石板灰' }
];

const CAPABILITY_LABELS = {
  'knowledge.read': { label: '读取与检索', desc: '知识库读取、混合检索、Wiki 和文档查询', danger: false },
  'conversation.use': { label: '对话与会话', desc: '创建会话、对话，列出和管理本客户端创建的会话', danger: false },
  'knowledge.write': { label: '导入与更新知识', desc: '从文件、URL 或文本导入，更新手动知识', danger: false },
  'knowledge.manage': { label: '删除与管理知识库', desc: '创建、删除和管理知识库', danger: true },
  'agents.read': { label: 'Agent 查询', desc: '读取 Agent 列表并以 Agent 对话', danger: false },
  'models.manage': { label: '模型配置', desc: '读取与配置底层模型参数', danger: true },
  'tenants.manage': { label: '租户管理', desc: '列出与创建 WeKnora 租户', danger: true }
};

const SVG = {
  brand: '<path d="M5.5 7.5L9.5 18.5L12 11L14.5 18.5L18.5 7.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="6" r="2" fill="#b4f1ff"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  kb: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zm20 0h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
  logs: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  flask: '<path d="M10 2v7.31l-4.79 8.38A2 2 0 0 0 6.94 21h10.12a2 2 0 0 0 1.73-3.31L14 9.31V2M8.5 2h7M7 16h10"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>'
};

const NAV_GROUPS = [
  { items: [{ id: 'dashboard', label: '仪表盘', icon: 'dashboard' }] },
  { title: '知识库资源', items: [{ id: 'kb', label: '知识库与服务', icon: 'kb' }] },
  { title: '授权与接入', items: [
    { id: 'clients', label: '客户端授权', icon: 'key' },
    { id: 'guide', label: '接入说明', icon: 'book' }
  ]},
  { title: '系统', items: [
    { id: 'logs', label: '调用日志', icon: 'logs' }
  ]}
];
const ALL_TABS = NAV_GROUPS.flatMap(g => g.items);

const app = {
  theme: 'light',
  accent: 'blue',
  glass: true,
  session: null,
  overview: null,
  integrations: null,
  tab: 'dashboard',
  sidebarOpen: false,
  appearanceOpen: false,
  clientFilter: 'all',
  guideTab: 'oauth',
  configFormat: 'mcpServers', // HTTP 配置 / mcpServers
  logQuery: '',
  testResult: null,
  testing: false,
  modal: null,
  lastSync: null
};

function initAppearance() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    app.theme = (t === 'light' || t === 'dark') ? t : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const a = localStorage.getItem(ACCENT_KEY);
    if (a && ACCENT_PRESETS.some(p => p.key === a)) app.accent = a;
    app.glass = localStorage.getItem(GLASS_KEY) !== 'off';
  } catch {}
  syncRootAttrs();
}

function syncRootAttrs() {
  const root = document.documentElement;
  root.setAttribute('data-theme', app.theme);
  root.setAttribute('data-accent', app.accent);
  root.setAttribute('data-glass', app.glass ? 'on' : 'off');
}

function readInitialTab() {
  const raw = location.hash.replace(/^#\/?/, '').trim();
  return ALL_TABS.some(t => t.id === raw) ? raw : 'dashboard';
}

function svgEl(name) {
  const wrap = document.createElement('span');
  wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SVG[name] || '') + '</svg>';
  return wrap.firstElementChild;
}

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function toast(msg, kind = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const item = h('div', { class: 'toast-item ' + kind }, msg);
  root.append(item);
  setTimeout(() => item.remove(), 2800);
}

async function copyText(text, label = '内容') {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制' + label, 'success');
  } catch {
    toast('复制失败，请手动选中复制', 'error');
  }
}

function fmtTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.valueOf())) return '—';
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d);
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { Accept: 'application/json', ...(options.headers || {}) }
  });
  if (res.status === 401) {
    location.assign('/mcp-console/login');
    throw new Error('authentication_required');
  }
  if (res.status === 204) return {};
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('请求失败 (' + res.status + ')'));
  return data;
}

function mutate(path, method, body) {
  return request(path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      'x-csrf-token': app.session?.csrfToken || ''
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
}

async function loadAll(silent = false) {
  try {
    const [session, overview, integrations] = await Promise.all([
      request('/mcp-console/api/session'),
      request('/mcp-console/api/overview'),
      request('/mcp-console/api/integrations')
    ]);
    app.session = session;
    app.overview = overview;
    app.integrations = integrations;
    app.lastSync = Date.now();
    render();
  } catch (err) {
    if (!silent && err.message !== 'authentication_required') {
      toast(err.message || '加载控制台数据失败', 'error');
    }
  }
}

function allClients() {
  if (!app.integrations?.integrations) return [];
  const list = [];
  for (const group of app.integrations.integrations) {
    for (const cred of (group.credentials || [])) {
      list.push({
        ...cred,
        integrationId: group.id,
        integrationLabel: group.label,
        defaultRedirectUri: group.defaultRedirectUri || ''
      });
    }
  }
  return list;
}

function navigate(tab) {
  app.tab = tab;
  app.sidebarOpen = false;
  app.appearanceOpen = false;
  history.replaceState(null, '', location.pathname + '#/' + tab);
  render();
}

function toggleTheme() {
  app.theme = app.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, app.theme); } catch {}
  syncRootAttrs();
  render();
}

function setAccent(key) {
  app.accent = key;
  try { localStorage.setItem(ACCENT_KEY, key); } catch {}
  syncRootAttrs();
  render();
}

function setGlass(on) {
  app.glass = on;
  try { if (on) localStorage.removeItem(GLASS_KEY); else localStorage.setItem(GLASS_KEY, 'off'); } catch {}
  syncRootAttrs();
  render();
}

async function runProbe() {
  app.testing = true;
  render();
  try {
    const res = await mutate('/mcp-console/api/test', 'POST', {});
    app.testResult = res;
    if (res.ok) toast('网关与知识库连接正常', 'success');
    else toast('部分上游服务不可用，请检查状态', 'error');
    await loadAll(true);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    app.testing = false;
    render();
  }
}

function defaultPolicyDraft(kbs) {
  const firstKbId = kbs[0]?.id || '';
  return {
    accessType: 'capabilities',
    capabilities: ['knowledge.read', 'conversation.use'],
    knowledgeBaseScope: 'all',
    defaultKbId: firstKbId,
    allowedKbIds: []
  };
}

function openCreateTokenModal() {
  const kbs = app.overview?.knowledgeBases || [];
  app.modal = {
    type: 'client',
    mode: 'create-token',
    label: '',
    provider: 'apikey',
    redirectUri: '',
    enabled: true,
    ...defaultPolicyDraft(kbs),
    submitting: false
  };
  render();
}

function openCreateOAuthModal() {
  const kbs = app.overview?.knowledgeBases || [];
  app.modal = {
    type: 'client',
    mode: 'create-oauth',
    label: '',
    provider: 'gemini',
    redirectUri: '',
    enabled: true,
    ...defaultPolicyDraft(kbs),
    submitting: false
  };
  render();
}

function openEditModal(client) {
  const kbs = app.overview?.knowledgeBases || [];
  const acc = client.access || defaultPolicyDraft(kbs);
  const allowedIds = acc.knowledgeBaseScope === 'selected'
    ? (acc.knowledgeBases || []).map(k => k.id)
    : [];
  app.modal = {
    type: 'client',
    mode: 'edit',
    client,
    label: client.label,
    redirectUri: client.redirectUri || '',
    enabled: Boolean(client.enabled),
    accessType: acc.accessType || 'capabilities',
    capabilities: acc.accessType === 'full' ? ['knowledge.read'] : [...(acc.capabilities || ['knowledge.read'])],
    knowledgeBaseScope: acc.knowledgeBaseScope || 'all',
    defaultKbId: acc.defaultKbId || kbs[0]?.id || '',
    allowedKbIds: allowedIds,
    submitting: false
  };
  render();
}

function renderDashboard() {
  const clients = allClients();
  const enabledClients = clients.filter(c => c.enabled);
  const totalSessions = clients.reduce((sum, c) => sum + (c.sessionCount || 0), 0);
  const kbs = app.overview?.knowledgeBases || [];
  const services = app.overview?.services || {};
  const healthy = Object.values(services).every(v => v === 'healthy');
  const mcpUrl = app.integrations?.mcpUrl || (location.origin + '/mcp');
  const audit = (app.overview?.audit || []).slice(0, 6);

  return h('div', { class: 'view-stack' },
    h('section', { class: 'card status-strip' },
      h('div', { class: 'status-strip-left' },
        h('div', { class: 'status-badges' },
          h('span', { class: 'badge ' + (healthy ? 'badge-success' : 'badge-warning') },
            h('span', { class: 'status-dot ' + (healthy ? 'on' : 'off') }),
            healthy ? 'MCP 网关运行中' : '部分服务异常'
          ),
          h('span', { class: 'badge badge-accent' }, 'OAuth 2.1 (DCR + PKCE S256) 免密直连已启用')
        ),
        h('div', { class: 'endpoint-inline' },
          h('span', { class: 'endpoint-label' }, '服务地址'),
          h('code', { class: 'mono endpoint-value' }, mcpUrl),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => copyText(mcpUrl, ' MCP 地址') },
            svgEl('copy'), h('span', {}, '复制地址')
          )
        )
      ),
      h('div', { class: 'status-strip-actions' },
        h('button', { type: 'button', class: 'btn btn-sm', disabled: app.testing, onClick: runProbe },
          svgEl('flask'), h('span', {}, app.testing ? '检测中...' : '检测服务连通')
        ),
        h('button', { type: 'button', class: 'btn btn-sm', onClick: () => navigate('guide') },
          h('span', {}, '接入说明'), svgEl('arrow')
        ),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { navigate('clients'); openCreateTokenModal(); } },
          svgEl('plus'), h('span', {}, '新建客户端令牌')
        )
      )
    ),

    h('section', { class: 'kpi-grid' },
      h('div', { class: 'kpi-card clickable', onClick: () => navigate('clients') },
        h('div', { class: 'kpi-head' }, h('span', {}, '有效客户端授权'), svgEl('key')),
        h('div', { class: 'kpi-value' }, enabledClients.length + ' / ' + clients.length),
        h('div', { class: 'kpi-meta' }, 'OAuth ' + clients.filter(c => c.kind === 'oauth').length + ' · Bearer 令牌 ' + clients.filter(c => c.kind === 'token').length)
      ),
      h('div', { class: 'kpi-card clickable', onClick: () => navigate('clients') },
        h('div', { class: 'kpi-head' }, h('span', {}, 'OAuth 活跃会话'), svgEl('activity')),
        h('div', { class: 'kpi-value' }, String(totalSessions)),
        h('div', { class: 'kpi-meta' }, '可在客户端授权页随时单点撤销')
      ),
      h('div', { class: 'kpi-card clickable', onClick: () => navigate('kb') },
        h('div', { class: 'kpi-head' }, h('span', {}, '可用知识库'), svgEl('kb')),
        h('div', { class: 'kpi-value' }, String(kbs.length)),
        h('div', { class: 'kpi-meta' }, '按客户端独立控制知识库范围与默认库')
      ),
      h('div', { class: 'kpi-card clickable', onClick: () => navigate('kb') },
        h('div', { class: 'kpi-head' }, h('span', {}, '权限隔离模式'), svgEl('shield')),
        h('div', { class: 'kpi-value' }, '按凭据隔离'),
        h('div', { class: 'kpi-meta' }, '支持按能力授权、全权限与会话隔离')
      )
    ),

    h('section', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('div', { class: 'card-header' },
          h('div', {},
            h('h2', { class: 'card-title' }, svgEl('key'), h('span', {}, '已授权客户端概览')),
            h('p', { class: 'card-subtitle' }, '统一管理 OAuth 与手机/桌面 Bearer 令牌')
          ),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => navigate('clients') }, h('span', {}, '管理全部'), svgEl('arrow'))
        ),
        clients.length === 0
          ? h('div', { class: 'empty-state' },
              h('div', { class: 'empty-state-icon' }, svgEl('key')),
              h('div', { class: 'empty-state-title' }, '暂无客户端凭据'),
              h('div', { class: 'empty-state-desc' }, '在 ChatGPT / Claude / Gemini 填写 /mcp 地址直接登录，或新建客户端令牌。')
            )
          : h('div', { class: 'list-rows' },
              clients.slice(0, 6).map(c => h('div', { class: 'list-row' },
                h('div', { class: 'list-row-main' },
                  h('div', { class: 'list-row-title truncate' }, c.label),
                  h('div', { class: 'list-row-meta' },
                    h('span', {}, c.kind === 'oauth' ? ('OAuth · ' + c.integrationLabel) : 'Bearer 令牌'),
                    h('span', {}, '·'),
                    h('span', {}, c.access?.accessType === 'full' ? '全权限' : ((c.access?.capabilities || []).length + ' 项能力')),
                    h('span', {}, '·'),
                    h('span', {}, c.access?.knowledgeBaseScope === 'selected' ? ('限定 ' + (c.access?.knowledgeBases?.length || 0) + ' 个知识库') : '全部知识库')
                  )
                ),
                h('div', { class: 'list-row-right' },
                  h('span', { class: 'badge ' + (c.enabled ? 'badge-success' : 'badge-warning') }, c.enabled ? '已启用' : '已停用')
                )
              ))
            )
      ),
      h('div', { class: 'card' },
        h('div', { class: 'card-header' },
          h('div', {},
            h('h2', { class: 'card-title' }, svgEl('logs'), h('span', {}, '最近审计记录')),
            h('p', { class: 'card-subtitle' }, '权限变更、动态客户端注册与密钥轮换记录')
          ),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => navigate('logs') }, h('span', {}, '查看全部'), svgEl('arrow'))
        ),
        audit.length === 0
          ? h('div', { class: 'empty-state' },
              h('div', { class: 'empty-state-icon' }, svgEl('logs')),
              h('div', { class: 'empty-state-title' }, '暂无变更记录'),
              h('div', { class: 'empty-state-desc' }, '在管理台调整客户端授权或通过 OAuth 新增客户端后会自动记录。')
            )
          : h('div', { class: 'list-rows' },
              audit.map(a => h('div', { class: 'list-row' },
                h('div', { class: 'list-row-main' },
                  h('div', { class: 'list-row-title mono truncate' }, a.action || a.event || 'policy.update'),
                  h('div', { class: 'list-row-meta truncate' }, '操作者：' + (a.actor?.username || 'admin'))
                ),
                h('div', { class: 'list-row-right' },
                  h('span', { class: 'badge badge-success' }, '已记录'),
                  h('span', { class: 'row-time num' }, fmtTime(a.at || a.timestamp))
                )
              ))
            )
      )
    ),

    h('section', { id: 'service-status', class: 'card' },
      h('div', { class: 'card-header' },
        h('h2', { class: 'card-title' }, '服务状态与运行参数概览'),
        h('span', { class: 'badge badge-info mono' }, 'Scope: ' + (app.integrations?.scope || 'weknora:mcp'))
      ),
      h('div', { class: 'policy-grid' },
        ...Object.entries(services).map(([k, v]) =>
          h('div', { class: 'policy-item' },
            h('span', { class: 'policy-label' }, k === 'gateway' ? 'MCP Access Gateway' : k),
            h('span', { class: 'policy-val' }, v === 'healthy' ? '正常运行' : '不可用')
          )
        ),
        h('div', { class: 'policy-item' },
          h('span', { class: 'policy-label' }, 'OAuth 授权发现'),
          h('span', { class: 'policy-val' }, app.integrations?.oauth?.unavailable ? '异常' : 'RFC 9728 / 8414 / DCR 正常')
        ),
        h('div', { class: 'policy-item' },
          h('span', { class: 'policy-label' }, '当前管理员'),
          h('span', { class: 'policy-val mono' }, app.session?.username || 'admin')
        )
      )
    )
  );
}

function renderKnowledgeBases() {
  const kbs = app.overview?.knowledgeBases || [];
  return h('div', { class: 'view-stack' },
    h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, svgEl('kb'), h('span', {}, 'WeKnora 知识库列表')),
          h('p', { class: 'card-subtitle' }, '可在「客户端授权」中为每个客户端分配全部或指定知识库白名单与默认知识库')
        ),
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', disabled: app.testing, onClick: runProbe },
          svgEl('flask'), h('span', {}, app.testing ? '检测中...' : '刷新并检测连通性')
        )
      ),
      kbs.length === 0
        ? h('div', { class: 'empty-state' },
            h('div', { class: 'empty-state-icon' }, svgEl('kb')),
            h('div', { class: 'empty-state-title' }, '未读取到知识库'),
            h('div', { class: 'empty-state-desc' }, '请检查上游 WeKnora 服务与 Tenant API Key 状态。')
          )
        : h('div', { class: 'table-wrap' },
            h('table', { class: 'data-table' },
              h('thead', {}, h('tr', {}, h('th', {}, '知识库名称'), h('th', {}, '文档数'), h('th', {}, '检索能力'), h('th', {}, '知识库 ID'), h('th', {}, '更新时间'))),
              h('tbody', {}, kbs.map(kb => h('tr', {},
                h('td', {}, h('strong', {}, kb.name || '未命名知识库')),
                h('td', { class: 'num' }, String(kb.knowledgeCount ?? 0)),
                h('td', {},
                  h('div', { class: 'client-perms' },
                    kb.capabilities?.vector ? h('span', { class: 'badge badge-accent' }, '向量') : null,
                    kb.capabilities?.keyword ? h('span', { class: 'badge badge-info' }, '关键词') : null,
                    kb.capabilities?.wiki ? h('span', { class: 'badge badge-success' }, 'Wiki') : null
                  )
                ),
                h('td', {},
                  h('button', { type: 'button', class: 'btn btn-ghost btn-sm mono', onClick: () => copyText(kb.id || '', '知识库 ID') },
                    h('span', {}, (kb.id || '—').slice(0, 12) + '...'), svgEl('copy')
                  )
                ),
                h('td', { class: 'num' }, fmtTime(kb.updatedAt))
              )))
            )
          )
    )
  );
}

function renderClients() {
  const clients = allClients();
  const list = clients.filter(c => app.clientFilter === 'all' || c.kind === app.clientFilter);
  const counts = {
    all: clients.length,
    oauth: clients.filter(c => c.kind === 'oauth').length,
    token: clients.filter(c => c.kind === 'token').length
  };

  return h('div', { id: 'oauth-client-list', class: 'view-stack' },
    h('div', { class: 'toolbar' },
      h('div', { class: 'toolbar-group' },
        h('div', { class: 'segmented', role: 'tablist', 'aria-label': '客户端类型筛选' },
          [['all', '全部', counts.all], ['oauth', 'OAuth 授权', counts.oauth], ['token', 'Bearer 令牌', counts.token]].map(([id, label, cnt]) =>
            h('button', {
              type: 'button',
              class: 'segmented-btn' + (app.clientFilter === id ? ' active' : ''),
              onClick: () => { app.clientFilter = id; render(); }
            }, h('span', {}, label), h('span', { class: 'segmented-count' }, String(cnt)))
          )
        )
      ),
      h('div', { class: 'toolbar-group' },
        h('button', { type: 'button', class: 'btn', onClick: openCreateOAuthModal },
          svgEl('plus'), h('span', {}, '预建 OAuth 凭据')
        ),
        h('button', { type: 'button', class: 'btn btn-primary', onClick: openCreateTokenModal },
          svgEl('plus'), h('span', {}, '新建客户端令牌')
        )
      )
    ),

    h('div', { class: 'card' },
      list.length === 0
        ? h('div', { class: 'empty-state' },
            h('div', { class: 'empty-state-icon' }, svgEl('key')),
            h('div', { class: 'empty-state-title' }, '暂无匹配的客户端授权'),
            h('div', { class: 'empty-state-desc' }, '支持在 ChatGPT / Claude / Gemini 中直接通过 OAuth 2.1 免填密钥登录，或点击右上角新增 Key。')
          )
        : h('div', { class: 'client-list' },
            list.map(c => {
              const acc = c.access || {};
              const isPublic = c.kind === 'oauth' && (c.tokenEndpointAuthMethod === 'none' || c.hasSecret === false);
              return h('div', { class: 'client-row' + (c.enabled ? '' : ' disabled') },
                h('div', { class: 'client-main' },
                  h('div', { class: 'client-title-line' },
                    h('span', { class: 'client-name' }, c.label),
                    h('span', { class: 'badge ' + (c.kind === 'oauth' ? 'badge-info' : 'badge-accent') },
                      c.kind === 'oauth' ? ('OAuth · ' + c.integrationLabel) : 'Bearer 令牌'
                    ),
                    isPublic ? h('span', { class: 'badge' }, 'PKCE 免密钥') : null,
                    h('span', { class: 'badge ' + (c.enabled ? 'badge-success' : 'badge-warning') }, c.enabled ? '已启用' : '已停用'),
                    h('span', { class: 'badge ' + (acc.accessType === 'full' ? 'badge-warning' : 'badge-accent') },
                      acc.accessType === 'full' ? '全权限' : '按能力授权'
                    ),
                    h('span', { class: 'badge' },
                      acc.knowledgeBaseScope === 'selected'
                        ? ('限定 ' + (acc.knowledgeBases?.length || 0) + ' 个知识库')
                        : '全部知识库'
                    )
                  ),
                  h('div', { class: 'client-perms' },
                    acc.accessType === 'full'
                      ? h('span', { class: 'badge badge-warning' }, '已授予完整已审核工具集与全部知识库')
                      : (acc.capabilities || []).map(cap => h('span', {
                          class: 'badge ' + (CAPABILITY_LABELS[cap]?.danger ? 'badge-danger' : '')
                        }, h('span', { class: 'mono' }, cap), h('span', {}, CAPABILITY_LABELS[cap]?.label || cap))),
                    acc.knowledgeBaseScope === 'selected'
                      ? (acc.knowledgeBases || []).slice(0, 4).map(kb => h('span', { class: 'badge badge-info' }, kb.name))
                      : null
                  ),
                  h('div', { class: 'client-meta' },
                    h('span', { class: 'mono' }, 'ID: ' + c.clientId),
                    c.kind === 'oauth' ? h('span', {}, '· 活跃会话 ' + (c.sessionCount || 0)) : null,
                    c.redirectUri ? h('span', { class: 'truncate' }, '· 回调 ' + c.redirectUri) : null
                  )
                ),
                h('div', { class: 'client-actions' },
                  h('button', { type: 'button', class: 'btn btn-sm', onClick: () => openEditModal(c) }, svgEl('edit'), h('span', {}, '编辑权限')),
                  h('button', {
                    type: 'button',
                    class: 'btn btn-sm',
                    onClick: async () => {
                      try {
                        await mutate('/mcp-console/api/credentials/' + encodeURIComponent(c.clientId), 'PUT', { enabled: !c.enabled });
                        toast(c.enabled ? '已停用凭据' : '已启用凭据', 'success');
                        await loadAll(true);
                      } catch (err) { toast(err.message, 'error'); }
                    }
                  }, h('span', {}, c.enabled ? '停用' : '启用')),
                  !isPublic ? h('button', {
                    type: 'button',
                    class: 'btn btn-sm',
                    onClick: async () => {
                      if (!confirm('旧密钥将立即失效，确认重置「' + c.label + '」的密钥？')) return;
                      try {
                        const res = await mutate('/mcp-console/api/credentials/' + encodeURIComponent(c.clientId) + '/rotate-secret', 'POST');
                        app.modal = { type: 'secret', kind: c.kind, label: c.label, clientId: c.clientId, secret: res.secret };
                        toast('已生成新密钥', 'success');
                        await loadAll(true);
                      } catch (err) { toast(err.message, 'error'); }
                    }
                  }, svgEl('refresh'), h('span', {}, c.kind === 'token' ? '重置令牌' : '轮换密钥')) : null,
                  c.kind === 'oauth' && (c.sessionCount || 0) > 0 ? h('button', {
                    type: 'button',
                    class: 'btn btn-sm',
                    onClick: async () => {
                      try {
                        await mutate('/mcp-console/api/credentials/' + encodeURIComponent(c.clientId) + '/revoke-sessions', 'POST');
                        toast('已撤销该客户端全部会话', 'success');
                        await loadAll(true);
                      } catch (err) { toast(err.message, 'error'); }
                    }
                  }, '撤销会话') : null,
                  h('button', {
                    type: 'button',
                    class: 'btn btn-danger-ghost btn-sm',
                    onClick: () => { app.modal = { type: 'revoke', client: c, submitting: false }; render(); }
                  }, svgEl('trash'), h('span', {}, '吊销'))
                )
              );
            })
          )
    )
  );
}

function renderGuide() {
  const mcpUrl = app.integrations?.mcpUrl || (location.origin + '/mcp');
  const oauthInfo = app.integrations?.oauth || {};
  const oauthJson = JSON.stringify({ mcpServers: { weknora: { url: mcpUrl } } }, null, 2);
  const bearerMcpServers = JSON.stringify({ mcpServers: { weknora: { type: 'http', url: mcpUrl, headers: { Authorization: 'Bearer wkmcp_<在此替换为令牌>' } } } }, null, 2);
  const bearerHttp = JSON.stringify({ type: 'http', url: mcpUrl, headers: { Authorization: 'Bearer wkmcp_<在此替换为令牌>' } }, null, 2);

  return h('div', { class: 'view-stack' },
    h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, svgEl('flask'), h('span', {}, '连接信息与连通性测试')),
          h('p', { class: 'card-subtitle' }, '支持 OAuth 2.1 (DCR + PKCE S256) 网页免密直连与按设备 Bearer 令牌两种接入方式')
        ),
        h('button', { type: 'button', class: 'btn btn-primary', disabled: app.testing, onClick: runProbe },
          svgEl('flask'), h('span', {}, app.testing ? '正在测试...' : '测试接口连通性')
        )
      ),
      h('div', { class: 'card-body view-stack' },
        h('div', { class: 'endpoint-box' },
          h('span', { class: 'endpoint-tag' }, 'MCP Endpoint'),
          h('code', { class: 'mono endpoint-url' }, mcpUrl),
          h('button', { type: 'button', class: 'btn btn-sm', onClick: () => copyText(mcpUrl, ' MCP 端点地址') }, svgEl('copy'), h('span', {}, '复制地址'))
        ),
        app.testResult ? h('div', { class: 'code-block' },
          h('div', { class: 'code-block-header' },
            h('span', { class: 'badge ' + (app.testResult.ok ? 'badge-success' : 'badge-danger') }, app.testResult.ok ? '测试成功' : '部分异常'),
            h('span', { class: 'mono' }, 'POST /mcp-console/api/test · ' + (app.testResult.durationMs || 0) + ' ms')
          ),
          h('pre', {}, JSON.stringify(app.testResult, null, 2))
        ) : null
      )
    ),

    h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, '客户端接入配置'),
          h('p', { class: 'card-subtitle' }, 'ChatGPT / Claude / Gemini / Codex 推荐使用 OAuth 2.1 免填密钥直接登录')
        ),
        h('div', { class: 'segmented' },
          h('button', { type: 'button', class: 'segmented-btn' + (app.guideTab === 'oauth' ? ' active' : ''), onClick: () => { app.guideTab = 'oauth'; render(); } }, 'OAuth 2.1（免密钥推荐）'),
          h('button', { type: 'button', class: 'segmented-btn' + (app.guideTab === 'bearer' ? ' active' : ''), onClick: () => { app.guideTab = 'bearer'; render(); } }, 'Bearer Token')
        )
      ),
      app.guideTab === 'oauth'
        ? h('div', { class: 'card-body view-stack' },
            h('ol', { class: 'steps-list' },
              h('li', {}, '在 ChatGPT 网页版、Claude、Gemini 网页版或 Codex CLI 中，直接添加远程 MCP 地址 ', h('code', { class: 'mono' }, mcpUrl), '（Client ID 与 Client Secret 留空即可）。'),
              h('li', {}, '客户端会自动通过动态注册（DCR + PKCE S256）打开本网关授权页，勾选需要授予的能力并输入管理员账号密码确认。'),
              h('li', {}, '授权完成后，可在 ', h('button', { type: 'button', class: 'inline-link', onClick: () => navigate('clients') }, '「客户端授权」'), ' 中随时限定知识库白名单、设置默认知识库或撤销会话。')
            ),
            h('div', { class: 'code-block' },
              h('div', { class: 'code-block-header' },
                h('span', {}, 'OAuth 2.1 自动发现配置 (Issuer: ' + (oauthInfo.issuer || '') + ')'),
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => copyText(oauthJson, ' OAuth 配置') }, svgEl('copy'), h('span', {}, '复制'))
              ),
              h('pre', {}, oauthJson)
            )
          )
        : h('div', { class: 'card-body view-stack' },
            h('div', { class: 'toolbar' },
              h('span', { class: 'field-hint' }, '在「客户端授权」点击「新建客户端令牌」生成 wkmcp_ 开头的独立令牌'),
              h('div', { class: 'segmented' },
                [['mcpServers', 'mcpServers'], ['http', 'HTTP 配置']].map(([k, lbl]) =>
                  h('button', { type: 'button', class: 'segmented-btn' + (app.configFormat === k ? ' active' : ''), onClick: () => { app.configFormat = k; render(); } }, lbl)
                )
              )
            ),
            h('div', { class: 'code-block' },
              h('div', { class: 'code-block-header' },
                h('span', {}, app.configFormat === 'http' ? 'HTTP 配置' : 'mcpServers JSON'),
                h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => copyText(app.configFormat === 'http' ? bearerHttp : bearerMcpServers, '配置') }, svgEl('copy'), h('span', {}, '复制'))
              ),
              h('pre', {}, app.configFormat === 'http' ? bearerHttp : bearerMcpServers)
            )
          )
    ),

    h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, '能力与权限矩阵'),
          h('p', { class: 'card-subtitle' }, '未授权能力对应的工具对客户端完全隐藏，并在每次 tools/call 时复核知识库范围')
        )
      ),
      h('div', { class: 'table-wrap' },
        h('table', { class: 'data-table' },
          h('thead', {}, h('tr', {}, h('th', {}, '能力标识'), h('th', {}, '名称'), h('th', {}, '说明'))),
          h('tbody', {}, Object.entries(CAPABILITY_LABELS).map(([k, m]) => h('tr', {},
            h('td', {}, h('span', { class: 'badge mono ' + (m.danger ? 'badge-danger' : 'badge-accent') }, k)),
            h('td', {}, h('strong', {}, m.label)),
            h('td', {}, m.desc)
          )))
        )
      )
    )
  );
}

function renderLogs() {
  const audit = app.overview?.audit || [];
  const q = app.logQuery.trim().toLowerCase();
  const filtered = audit.filter(a => {
    if (!q) return true;
    return JSON.stringify(a).toLowerCase().includes(q);
  });

  return h('div', { id: 'audit-list', class: 'view-stack' },
    h('div', { class: 'toolbar' },
      h('div', { class: 'search-box' },
        svgEl('search'),
        h('input', {
          type: 'search',
          class: 'input',
          placeholder: '搜索操作类型、客户端或管理员...',
          value: app.logQuery,
          onInput: (e) => { app.logQuery = e.target.value; render(); }
        })
      ),
      h('span', { class: 'badge num' }, '共 ' + filtered.length + ' 条')
    ),
    h('div', { class: 'card' },
      filtered.length === 0
        ? h('div', { class: 'empty-state' },
            h('div', { class: 'empty-state-icon' }, svgEl('logs')),
            h('div', { class: 'empty-state-title' }, '暂无审计日志'),
            h('div', { class: 'empty-state-desc' }, '所有凭据创建、动态注册审批、权限修改和吊销操作都会记录在此。')
          )
        : h('div', { class: 'table-wrap' },
            h('table', { class: 'data-table' },
              h('thead', {}, h('tr', {}, h('th', {}, '时间'), h('th', {}, '操作事件'), h('th', {}, '管理员'), h('th', {}, '目标凭据 / 详情'))),
              h('tbody', {}, filtered.map(a => h('tr', {},
                h('td', { class: 'num' }, fmtTime(a.at || a.timestamp)),
                h('td', {}, h('code', { class: 'mono' }, a.action || a.event || 'update')),
                h('td', {}, a.actor?.username || 'admin'),
                h('td', { class: 'mono' }, a.details?.label || a.details?.clientId || JSON.stringify(a.details || {}))
              )))
            )
          )
    )
  );
}

function renderModal() {
  const m = app.modal;
  if (!m) return null;
  const kbs = app.overview?.knowledgeBases || [];

  if (m.type === 'secret') {
    const isToken = m.kind === 'token';
    const headerVal = 'Authorization: Bearer ' + m.secret;
    return h('div', { id: 'oauth-secret-dialog', class: 'modal-backdrop', onClick: (e) => { if (e.target === e.currentTarget) { app.modal = null; render(); } } },
      h('div', { class: 'modal-panel modal-sm', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'modal-header' },
          h('div', {},
            h('h3', { id: 'oauth-secret-title', class: 'modal-title' }, isToken ? '请保存客户端令牌' : '请保存 OAuth Client Secret'),
            h('p', { class: 'modal-subtitle' }, '「' + m.label + '」的密钥仅显示一次，服务端只保存 SHA-256 摘要')
          )
        ),
        h('div', { class: 'modal-body' },
          !isToken ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, 'Client ID'),
            h('div', { class: 'endpoint-box' },
              h('code', { class: 'mono endpoint-url' }, m.clientId),
              h('button', { type: 'button', class: 'btn btn-sm', onClick: () => copyText(m.clientId, ' Client ID') }, svgEl('copy'), h('span', {}, '复制'))
            )
          ) : null,
          h('div', { class: 'field' },
            h('label', { class: 'field-label' }, isToken ? 'Bearer 访问令牌' : 'Client Secret'),
            h('div', { class: 'endpoint-box' },
              h('code', { class: 'mono endpoint-url' }, m.secret),
              h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => copyText(m.secret, '密钥') }, svgEl('copy'), h('span', {}, '复制'))
            )
          ),
          isToken ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, 'HTTP Authorization 请求头'),
            h('div', { class: 'endpoint-box' },
              h('code', { class: 'mono endpoint-url' }, headerVal),
              h('button', { type: 'button', class: 'btn btn-sm', onClick: () => copyText(headerVal, '请求头') }, svgEl('copy'), h('span', {}, '复制请求头'))
            )
          ) : null
        ),
        h('div', { class: 'modal-footer' },
          h('button', { type: 'button', class: 'btn btn-primary', onClick: () => { app.modal = null; render(); } }, '我已保存')
        )
      )
    );
  }

  if (m.type === 'revoke') {
    return h('div', { class: 'modal-backdrop', onClick: (e) => { if (e.target === e.currentTarget) { app.modal = null; render(); } } },
      h('div', { class: 'modal-panel modal-sm', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'modal-header' },
          h('div', {},
            h('h3', { class: 'modal-title' }, '吊销客户端授权'),
            h('p', { class: 'modal-subtitle' }, '确认永久移除「' + m.client.label + '」（' + m.client.clientId + '）？已有会话与令牌将立即失效。')
          )
        ),
        h('div', { class: 'modal-footer' },
          h('button', { type: 'button', class: 'btn', onClick: () => { app.modal = null; render(); } }, '取消'),
          h('button', {
            type: 'button',
            class: 'btn btn-danger',
            disabled: m.submitting,
            onClick: async () => {
              m.submitting = true;
              render();
              try {
                await mutate('/mcp-console/api/credentials/' + encodeURIComponent(m.client.clientId), 'DELETE');
                app.modal = null;
                toast('已吊销客户端「' + m.client.label + '」', 'success');
                await loadAll(true);
              } catch (err) {
                m.submitting = false;
                toast(err.message, 'error');
                render();
              }
            }
          }, m.submitting ? '正在吊销...' : '确认吊销')
        )
      )
    );
  }

  const isEdit = m.mode === 'edit';
  const isOAuthCreate = m.mode === 'create-oauth';

  return h('div', { class: 'modal-backdrop', onClick: (e) => { if (e.target === e.currentTarget && !m.submitting) { app.modal = null; render(); } } },
    h('div', { class: 'modal-panel', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'modal-header' },
        h('div', {},
          h('h3', { class: 'modal-title' }, isEdit ? '客户端授权设置' : (isOAuthCreate ? '预建 OAuth 机密凭据' : '新建客户端令牌')),
          h('p', { class: 'modal-subtitle' }, isEdit ? (m.client.label + ' · ' + m.client.clientId) : (isOAuthCreate ? '仅用于不支持 DCR 自动注册、需手动填写 Client ID/Secret 的应用' : '为手机、桌面端或脚本签发独立 Bearer 令牌，同时配置能力与知识库范围'))
        ),
        h('button', { type: 'button', class: 'btn btn-ghost btn-icon btn-sm', onClick: () => { app.modal = null; render(); } }, svgEl('close'))
      ),
      h('form', {
        onSubmit: async (e) => {
          e.preventDefault();
          if (!m.label.trim()) { toast('请填写客户端名称', 'error'); return; }
          if (m.accessType === 'capabilities' && m.capabilities.length === 0) { toast('按能力授权至少需勾选一项能力', 'error'); return; }
          if (m.knowledgeBaseScope === 'selected' && m.allowedKbIds.length === 0) { toast('限定知识库范围时请至少勾选一个知识库', 'error'); return; }

          const defaultKbId = m.knowledgeBaseScope === 'selected'
            ? (m.allowedKbIds.includes(m.defaultKbId) ? m.defaultKbId : m.allowedKbIds[0])
            : (m.defaultKbId || kbs[0]?.id || '');

          m.submitting = true;
          render();
          try {
            let targetClientId = isEdit ? m.client.clientId : '';
            let createdSecret = null;

            if (!isEdit) {
              const integration = isOAuthCreate ? m.provider : 'apikey';
              const body = { label: m.label.trim() };
              if (isOAuthCreate && m.redirectUri.trim()) body.redirectUri = m.redirectUri.trim();
              const created = await mutate('/mcp-console/api/integrations/' + integration + '/credentials', 'POST', body);
              targetClientId = created.clientId;
              createdSecret = created.secret;
            } else {
              const metaPatch = {};
              if (m.label.trim() !== m.client.label) metaPatch.label = m.label.trim();
              if (m.client.kind === 'oauth' && m.redirectUri.trim() && m.redirectUri.trim() !== m.client.redirectUri) {
                metaPatch.redirectUri = m.redirectUri.trim();
              }
              if (Object.keys(metaPatch).length > 0) {
                await mutate('/mcp-console/api/credentials/' + encodeURIComponent(targetClientId), 'PUT', metaPatch);
              }
            }

            if (defaultKbId) {
              await mutate('/mcp-console/api/credentials/' + encodeURIComponent(targetClientId) + '/access-policy', 'PUT', {
                accessType: m.accessType,
                capabilities: m.accessType === 'full' ? [] : m.capabilities,
                knowledgeBaseScope: m.accessType === 'full' ? 'all' : m.knowledgeBaseScope,
                defaultKbId,
                allowedKbIds: (m.accessType === 'full' || m.knowledgeBaseScope === 'all') ? [] : m.allowedKbIds
              });
            }

            if (createdSecret) {
              app.modal = { type: 'secret', kind: isOAuthCreate ? 'oauth' : 'token', label: m.label.trim(), clientId: targetClientId, secret: createdSecret };
            } else {
              app.modal = null;
            }
            toast(isEdit ? '客户端授权已保存' : '凭据已创建', 'success');
            await loadAll(true);
          } catch (err) {
            m.submitting = false;
            toast(err.message, 'error');
            render();
          }
        }
      },
        h('div', { class: 'modal-body' },
          h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '客户端名称'),
            h('input', {
              type: 'text',
              class: 'input',
              required: true,
              maxlength: '60',
              placeholder: '例如：小米手机、ChatGPT 工作区、Codex',
              value: m.label,
              onInput: (e) => { m.label = e.target.value; }
            })
          ),
          isOAuthCreate ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '应用类型'),
            h('select', {
              class: 'select',
              onChange: (e) => { m.provider = e.target.value; render(); }
            },
              [['gemini', 'Gemini 网页版'], ['chatgpt', 'ChatGPT'], ['claude', 'Claude'], ['other', '其他 OAuth / 本机回调']].map(([id, lbl]) =>
                h('option', { value: id, selected: m.provider === id }, lbl)
              )
            )
          ) : null,
          (isOAuthCreate || (isEdit && m.client.kind === 'oauth')) ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '精确 OAuth 回调地址 (Redirect URI)'),
            h('input', {
              type: 'url',
              class: 'input mono',
              placeholder: 'https://...',
              value: m.redirectUri,
              onInput: (e) => { m.redirectUri = e.target.value; }
            })
          ) : null,

          h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '授权模式'),
            h('div', { class: 'segmented' },
              h('button', { type: 'button', class: 'segmented-btn' + (m.accessType === 'capabilities' ? ' active' : ''), onClick: () => { m.accessType = 'capabilities'; render(); } }, '按能力授权（推荐）'),
              h('button', { type: 'button', class: 'segmented-btn' + (m.accessType === 'full' ? ' active' : ''), onClick: () => { m.accessType = 'full'; m.knowledgeBaseScope = 'all'; render(); } }, '全权限')
            )
          ),

          m.accessType === 'capabilities' ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '功能能力'),
            h('div', { class: 'perm-grid' },
              Object.entries(CAPABILITY_LABELS).map(([cap, meta]) => {
                const checked = m.capabilities.includes(cap);
                return h('label', { class: 'perm-option' + (checked ? ' checked' : '') + (meta.danger ? ' danger' : '') },
                  h('input', {
                    type: 'checkbox',
                    checked,
                    onChange: (e) => {
                      if (e.target.checked) m.capabilities = [...new Set([...m.capabilities, cap])];
                      else m.capabilities = m.capabilities.filter(x => x !== cap);
                      render();
                    }
                  }),
                  h('div', { class: 'perm-option-body' },
                    h('span', { class: 'perm-option-title' }, meta.label),
                    h('span', { class: 'perm-option-desc' }, meta.desc)
                  )
                );
              })
            )
          ) : null,

          m.accessType === 'capabilities' && kbs.length > 0 ? h('div', { class: 'field' },
            h('label', { class: 'field-label' }, '知识库范围'),
            h('div', { class: 'segmented' },
              h('button', { type: 'button', class: 'segmented-btn' + (m.knowledgeBaseScope === 'all' ? ' active' : ''), onClick: () => { m.knowledgeBaseScope = 'all'; render(); } }, '全部知识库'),
              h('button', { type: 'button', class: 'segmented-btn' + (m.knowledgeBaseScope === 'selected' ? ' active' : ''), onClick: () => { m.knowledgeBaseScope = 'selected'; if (m.allowedKbIds.length === 0 && kbs[0]) m.allowedKbIds = [kbs[0].id]; render(); } }, '指定知识库白名单')
            ),
            m.knowledgeBaseScope === 'selected' ? h('div', { class: 'perm-grid' },
              kbs.map(kb => {
                const checked = m.allowedKbIds.includes(kb.id);
                return h('label', { class: 'perm-option' + (checked ? ' checked' : '') },
                  h('input', {
                    type: 'checkbox',
                    checked,
                    onChange: (e) => {
                      if (e.target.checked) m.allowedKbIds = [...new Set([...m.allowedKbIds, kb.id])];
                      else m.allowedKbIds = m.allowedKbIds.filter(x => x !== kb.id);
                      if (m.allowedKbIds.length && !m.allowedKbIds.includes(m.defaultKbId)) m.defaultKbId = m.allowedKbIds[0];
                      render();
                    }
                  }),
                  h('div', { class: 'perm-option-body' },
                    h('span', { class: 'perm-option-title truncate' }, kb.name),
                    h('span', { class: 'perm-option-desc num' }, '文档 ' + (kb.knowledgeCount ?? 0))
                  )
                );
              })
            ) : null,
            h('div', { class: 'field' },
              h('label', { class: 'field-label' }, '默认知识库'),
              h('select', {
                class: 'select',
                onChange: (e) => { m.defaultKbId = e.target.value; }
              },
                (m.knowledgeBaseScope === 'selected' ? kbs.filter(k => m.allowedKbIds.includes(k.id)) : kbs).map(kb =>
                  h('option', { value: kb.id, selected: m.defaultKbId === kb.id }, kb.name)
                )
              )
            )
          ) : null
        ),
        h('div', { class: 'modal-footer' },
          h('button', { type: 'button', class: 'btn', onClick: () => { app.modal = null; render(); } }, '取消'),
          h('button', { type: 'submit', class: 'btn btn-primary', disabled: m.submitting }, m.submitting ? '保存中...' : (isEdit ? '保存授权' : '确认创建'))
        )
      )
    )
  );
}

function renderShell() {
  const currentNav = ALL_TABS.find(t => t.id === app.tab) || ALL_TABS[0];
  const mcpUrl = app.integrations?.mcpUrl || (location.origin + '/mcp');
  const host = new URL(mcpUrl).host;
  const services = app.overview?.services || {};
  const healthy = Object.values(services).every(v => v === 'healthy');
  const clients = allClients();

  let viewNode;
  if (app.tab === 'kb') viewNode = renderKnowledgeBases();
  else if (app.tab === 'clients') viewNode = renderClients();
  else if (app.tab === 'guide') viewNode = renderGuide();
  else if (app.tab === 'logs') viewNode = renderLogs();
  else viewNode = renderDashboard();

  return h('div', { class: 'app-shell' },
    h('div', { class: 'sidebar-backdrop' + (app.sidebarOpen ? ' open' : ''), onClick: () => { app.sidebarOpen = false; render(); } }),
    h('aside', { class: 'sidebar' + (app.sidebarOpen ? ' open' : '') },
      h('div', { class: 'sidebar-brand' },
        h('div', { class: 'brand-identity', role: 'button', tabindex: '0', onClick: () => navigate('dashboard') },
          h('span', { class: 'app-logo-mark' }, svgEl('brand')),
          h('div', { class: 'truncate' },
            h('div', { class: 'brand-title' }, 'WeKnora MCP'),
            h('div', { class: 'brand-sub mono truncate' }, host)
          )
        ),
        h('button', { type: 'button', class: 'btn btn-ghost btn-icon btn-sm mobile-menu-btn', 'aria-label': '关闭侧栏', onClick: () => { app.sidebarOpen = false; render(); } }, svgEl('close'))
      ),
      h('div', { class: 'sidebar-status' },
        h('span', { class: 'status-dot ' + (healthy ? 'on' : 'off') }),
        h('span', {}, healthy ? '网关运行中' : '部分服务异常')
      ),
      h('nav', { class: 'sidebar-nav', 'aria-label': 'MCP 接入与管理导航' },
        NAV_GROUPS.map(g => h('div', { class: 'nav-group' },
          g.title ? h('div', { class: 'nav-group-title' }, g.title) : null,
          g.items.map(item => h('button', {
            type: 'button',
            class: 'nav-item' + (app.tab === item.id ? ' active' : ''),
            'aria-current': app.tab === item.id ? 'page' : null,
            onClick: () => navigate(item.id)
          },
            svgEl(item.icon),
            h('span', { class: 'nav-item-label truncate' }, item.label),
            item.id === 'clients' && clients.length > 0 ? h('span', { class: 'nav-badge' }, String(clients.filter(c => c.enabled).length)) : null
          ))
        ))
      ),
      app.appearanceOpen ? h('div', { class: 'appearance-popover' },
        h('div', { class: 'appearance-pop-head' },
          h('span', {}, '外观设置'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-icon btn-sm', 'aria-label': '关闭外观设置', onClick: () => { app.appearanceOpen = false; render(); } }, svgEl('close'))
        ),
        h('div', { class: 'appearance-section' },
          h('span', { class: 'appearance-label' }, '主题色'),
          h('div', { class: 'swatch-row' },
            ACCENT_PRESETS.map(p => h('button', {
              type: 'button',
              class: 'accent-swatch swatch-' + p.key + (app.accent === p.key ? ' on' : ''),
              title: p.label,
              'aria-label': p.label,
              onClick: () => setAccent(p.key)
            }, app.accent === p.key ? svgEl('check') : null))
          )
        ),
        h('div', { class: 'appearance-row-switch' },
          h('span', {}, '毛玻璃效果'),
          h('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(app.glass), 'aria-label': '毛玻璃效果', onClick: () => setGlass(!app.glass) })
        )
      ) : null,
      h('div', { class: 'sidebar-footer' },
        h('div', { class: 'footer-row' },
          h('button', { type: 'button', class: 'nav-item footer-half', onClick: toggleTheme },
            svgEl(app.theme === 'dark' ? 'sun' : 'moon'),
            h('span', { class: 'nav-item-label truncate' }, app.theme === 'dark' ? '浅色' : '深色')
          ),
          h('button', { type: 'button', class: 'nav-item footer-half' + (app.appearanceOpen ? ' active' : ''), onClick: () => { app.appearanceOpen = !app.appearanceOpen; render(); } },
            svgEl('palette'),
            h('span', { class: 'nav-item-label truncate' }, '外观'),
            h('span', { class: 'accent-dot' })
          )
        ),
        h('button', {
          type: 'button',
          class: 'nav-item logout-btn',
          onClick: async () => {
            await mutate('/mcp-console/logout', 'POST').catch(() => {});
            location.assign('/mcp-console/login');
          }
        }, svgEl('logout'), h('span', { class: 'nav-item-label truncate' }, '退出 (' + (app.session?.username || 'admin') + ')'))
      )
    ),
    h('div', { class: 'main-column' },
      h('header', { class: 'topbar' },
        h('div', { class: 'topbar-left' },
          h('button', { type: 'button', class: 'btn btn-ghost btn-icon btn-sm mobile-menu-btn', 'aria-label': '打开导航菜单', onClick: () => { app.sidebarOpen = true; render(); } }, svgEl('menu')),
          h('h1', { class: 'topbar-title truncate' }, currentNav.label)
        ),
        h('div', { class: 'topbar-right' },
          app.lastSync ? h('span', { class: 'sync-time num' }, fmtTime(app.lastSync)) : null,
          h('button', { type: 'button', class: 'btn btn-sm', onClick: () => loadAll(true) }, svgEl('refresh'), h('span', {}, '刷新'))
        )
      ),
      h('div', { class: 'content-scroll' },
        h('main', { class: 'content-container' }, viewNode)
      )
    ),
    renderModal()
  );
}

function render() {
  const mount = document.getElementById('app');
  if (!mount) return;
  if (!app.session || !app.overview || !app.integrations) {
    mount.replaceChildren();
    return;
  }
  mount.replaceChildren(renderShell());
}

initAppearance();
app.tab = readInitialTab();
window.addEventListener('hashchange', () => {
  const next = readInitialTab();
  if (next !== app.tab) { app.tab = next; render(); }
});
loadAll(false);
