# WeKnora MCP Access Gateway

让多个 AI 客户端通过同一个 `/mcp` 地址访问 WeKnora，并为每个客户端单独设置工具权限和知识库范围。例如，给问答助手开放产品手册检索和对话，给自动化脚本只开放常见问题库的读取权限。停用其中一个凭据，其他连接仍可使用。

这是一个独立的自托管网关，配合 [Tencent/WeKnora](https://github.com/Tencent/WeKnora) 的官方 `tencent-weknora-mcp` 使用，无需修改 WeKnora 镜像。网关内置 OAuth 授权服务和中文管理台，适合由一位管理员管理多个客户端。

[系统架构](#系统架构) · [客户端接入](docs/client-setup.md) · [部署与运维](docs/operations.md) · [权限配置](#权限配置) · [本地开发](#本地开发)

## 系统架构

本项目不是知识库后端本身，而是部署在 **AI 客户端**与**腾讯官方 `tencent-weknora-mcp`** 之间的远程 MCP 权限网关与 OAuth 2.1 授权管理服务。客户端配置的 `https://mcp.example.com/mcp` 实际连接的是**本项目网关**；官方 `tencent-weknora-mcp` 与 WeKnora REST API 仅监听本机回环地址，作为下游执行层使用。

```mermaid
flowchart TB
  subgraph Clients["调用方"]
    AI["AI 客户端（OAuth 2.1）<br/>ChatGPT · Gemini · Codex · Claude 等"]
    TokenApp["令牌客户端 / 脚本<br/>LobeHub · 移动端 · 自动化应用"]
    Browser["管理员浏览器"]
  end

  subgraph Gateway["本项目 · WeKnora MCP Access Gateway（HTTPS 反代后）"]
    direction TB
    McpEntry["MCP 网关入口与鉴权（:18194）<br/>客户端实际连接的 /mcp 服务端<br/>OAuth 2.1 / Bearer 验签 · 限流 · 工具基线过滤"]
    Policy["权限与作用域隔离层<br/>按能力裁剪可见工具 · 知识库白名单与默认库注入<br/>会话按客户端归属隔离 · 受限导入目录校验"]
    Console["管理台与内置 OAuth 2.1 服务（:18198）<br/>/mcp-console/ 管理台 · /oauth/realms/weknora/*<br/>DCR 动态注册 · PKCE S256 · 凭据签发与即时吊销"]
    Storage["网关本地独立存储<br/>access-policy.json (能力与白名单) · oauth-clients.json (授权会话)<br/>static-tokens.json (令牌哈希) · 会话归属 · audit.ndjson"]
    McpEntry --> Policy
    Policy --> Storage
    Console --> Storage
    Console -.->|"JWKS 公钥"| McpEntry
  end

  subgraph UpstreamMCP["上游官方 MCP 适配层 · tencent-weknora-mcp"]
    OfficialMCP["官方 weknora-mcp-server（127.0.0.1:18193）<br/>Tencent/WeKnora 官方 Python MCP 服务<br/>将 MCP 工具调用转为 REST 请求（无多客户端隔离）"]
  end

  subgraph WeKnora["上游知识库后端 · WeKnora (Tencent/WeKnora)"]
    API["WeKnora REST API（127.0.0.1:18091）<br/>知识库与分块 · 混合检索 · Wiki 图谱 · 会话与 Agent"]
    Engine["检索存储与文档解析<br/>ParadeDB (PostgreSQL) · Redis · DocReader"]
    API --> Engine
  end

  AI -->|"Streamable HTTP /mcp"| McpEntry
  TokenApp -->|"Bearer /mcp"| McpEntry
  Browser -->|"管理台与 OAuth 授权"| Console

  Policy -->|"内部 MCP (:18193)"| OfficialMCP
  OfficialMCP -->|"REST /api/v1/*"| API
  Console -.->|"同步知识库列表"| API
```

### 请求与凭据隔离链路

- **MCP 工具调用链路（数据面）**：客户端携带 OAuth 访问令牌或独立签发的 Bearer 令牌请求 `/mcp`（经 OpenResty / Nginx HTTPS 反代转发至 `:18194`）。本项目网关完成验签与会话活性检查后，按该客户端策略裁剪可见工具、复核目标知识库白名单（省略 `kb_id` 时自动注入默认库）、校验会话创建归属及 `ADMIN_IMPORT_ROOT` 本地导入路径；通过后剥离客户端凭据，改用服务器侧专用的**上游 MCP Token** 调用本机 `:18193` 官方 `tencent-weknora-mcp`，再由官方 MCP 使用 **Tenant API Key** 请求 WeKnora REST API。
- **授权与策略管理链路（控制面）**：管理员浏览器访问 `/mcp-console/`，或客户端首次接入触发 `/oauth/realms/weknora/*`（OAuth 2.1 自动发现、DCR 动态注册与 PKCE S256 授权码流程），由 `:18198` 管理台进程处理。管理台使用服务器侧 Tenant API Key 从 WeKnora 同步知识库列表，并将客户端策略、令牌哈希和授权会话原子写入本地受限目录；网关每次请求实时读取策略，停用客户端或撤销会话立即生效，日常 `/mcp` 调用不经过管理台进程。
- **三层凭据边界**：外部客户端仅接触自己的 OAuth 令牌或具名 Bearer 令牌；**上游 MCP Token** 仅用于本项目网关与官方 MCP 的本机回环通信；**Tenant API Key**、OAuth 签名私钥与管理员密码哈希仅留在服务器受限文件中，不会返回给客户端或写入审计日志。

### 网关核心模块

- **入口、鉴权与上游隔离层**（`src/index.ts`、`src/app.ts`、`src/auth.ts`、`src/static-tokens.ts`、`src/upstream-client.ts`）：承载 Streamable HTTP `/mcp` 与受保护资源发现文档，执行 ES256 JWT 与静态令牌联合验签、滑动窗口限流，以及转发上游时的请求头凭据替换。
- **策略、工具基线与作用域层**（`src/unified-gateway-server.ts`、`src/tool-baseline.ts`、`src/tool-capabilities.ts`、`src/policy.ts`、`src/admin-policy.ts`、`src/session-ownership.ts`）：对照审核基线校验上游工具 schema（新增未审核或参数变化的工具逐个隐藏），执行按能力授权、知识库名称/UUID 解析与白名单校验、会话归属过滤及本地导入路径沙箱检查。
- **管理台与内置 OAuth 2.1 服务**（`src/console-index.ts`、`src/console-app.ts`、`src/oauth-server.ts`、`console/`）：内置 OAuth 2.1 授权服务器（DCR、PKCE S256、refresh token 轮换与 RFC 7009 吊销）与中文可视化管理界面，无需额外部署外部身份服务或数据库。

## 管理台预览

仪表盘汇总网关状态、已授权的客户端、活跃会话和近期审计记录。本文和截图使用保留示例域名与虚构数据，接入时请将 `mcp.example.com` 替换为自己的 HTTPS 域名。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/console-dark.png">
  <img alt="管理台仪表盘，显示三个示例客户端、网关状态和授权记录" src="docs/screenshots/console-light.png">
</picture>

## 连接第一个客户端

如果还没有运行中的网关，请先按[部署与运维指南](docs/operations.md)配置 WeKnora、官方 MCP 服务、网关、管理台和 HTTPS 反向代理。

在 ChatGPT、Claude、Gemini 或其他支持远程 MCP 的应用中添加服务器，填写 **`https://mcp.example.com/mcp`**。需要指定 OAuth scope 时填写 `weknora:mcp`。根据客户端支持的方式完成授权。

| 客户端支持的方式 | 接入步骤 |
| --- | --- |
| OAuth 动态注册（DCR + PKCE S256） | 选择 OAuth，留空可选的 Client ID 和 Client Secret。跳转到网关后，核对回调主机、选择能力，再登录确认。 |
| 手动填写 OAuth 凭据 | 在管理台「客户端授权」中选择「预建 OAuth 凭据」，填入应用提供的精确回调地址，将生成的 Client ID 和 Client Secret 填回应用。 |
| Bearer 令牌 | 在「客户端授权」中选择「新建客户端令牌」，为应用单独签发令牌。将令牌填入应用的密钥栏，或设置请求头 `Authorization: Bearer <令牌>`。 |

**请勿把 WeKnora 的 Tenant API Key 或上游 MCP 令牌填入客户端。** 这两项凭据只供服务器使用。新建或轮换时显示的客户端密钥和令牌请及时保存，之后无法查看原值。

## 权限配置

打开 `https://mcp.example.com/mcp-console/`，进入「客户端授权」并选择「编辑权限」。这里还可以停用单个客户端、撤销 OAuth 会话或重置令牌。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/clients-dark.png">
  <img alt="客户端授权列表，展示 OAuth 和 Bearer 凭据各自的能力、知识库范围及操作按钮" src="docs/screenshots/clients-light.png">
</picture>

### 先验证只读访问

1. 选择**按能力授权**，仅勾选「读取与检索」。
2. 在「知识库范围」中选择「指定知识库白名单」，勾选一个测试库并将它设为默认库。
3. 保存后刷新客户端工具列表。调用 `list_allowed_knowledge_bases` 核对范围，再用 `hybrid_search` 检索一段已知内容。省略 `kb_id` 时会使用默认库。此时工具列表中应没有导入和删除工具。

网关会在每次调用时复核权限。按能力授权时，客户端只能管理自己创建的会话。选择**全权限**会开放全部可用的已审核工具和所有知识库，包括删除及管理操作，仅建议授予可信的管理客户端。

### 能力与操作

| 能力 | 允许的操作 |
| --- | --- |
| `knowledge.read` | 读取文档、混合检索、查询 Wiki 页面、索引和图谱 |
| `conversation.use` | 创建会话、对话、列出和删除本客户端的会话 |
| `knowledge.write` | 导入文件、URL 或文本，更新文本知识，**删除文档或分块** |
| `knowledge.manage` | 创建和删除知识库 |
| `agents.read` | 查看 Agent，调用 `agent_chat` 还需 `conversation.use` |
| `models.manage` | 查看和创建模型 |
| `tenants.manage` | 列出和创建租户 |

- 自定义 Agent 可以在 WeKnora 中单独关联知识库。开放 Agent 对话前，请检查它关联的数据范围。
- 文件导入读取服务器上 `ADMIN_IMPORT_ROOT` 目录内的文件。客户端本机的文件路径无法直接使用。
- 上游版本决定可用工具。网关会隐藏未经审核或输入结构与基线不匹配的工具，其他通过审核的工具仍可用。

## 本地开发

需要 Node.js 20.20 或更高版本。在仓库根目录安装依赖并验证构建。

```bash
npm ci
npm test
npm run typecheck
npm run build
```

按[运维指南](docs/operations.md)为两个进程分别配置环境变量和密钥文件。构建后用 `npm start` 启动网关，用 `npm run start:console` 启动管理台和 OAuth 服务。开发时可用 `npm run dev` 监听网关源码变更。

升级官方 MCP 后，在已设置 `UPSTREAM_MCP_URL` 和 `UPSTREAM_MCP_TOKEN_FILE` 的环境中运行 `npm run check:baseline`，核对上游工具及其参数。

<details>
<summary>重新生成管理台截图</summary>

在已安装 Python Playwright、Chromium 和中文字体的环境中运行 `python3 scripts/screenshots.py`。脚本只加载仓库内的前端资源和模拟接口数据，无需登录部署实例。

</details>

## 许可证

[MIT](LICENSE)
