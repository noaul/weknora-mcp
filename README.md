# WeKnora MCP Access Gateway

让多个 AI 客户端通过同一个 `/mcp` 地址访问 WeKnora，并为每个客户端单独设置工具权限和知识库范围。例如，给问答助手开放产品手册检索和对话，给自动化脚本只开放常见问题库的读取权限。停用其中一个凭据，其他连接仍可使用。

这是一个独立的自托管网关，配合 [Tencent/WeKnora](https://github.com/Tencent/WeKnora) 的官方 `tencent-weknora-mcp` 使用，无需修改 WeKnora 镜像。网关内置 OAuth 授权服务和中文管理台，适合由一位管理员管理多个客户端。

[客户端接入](docs/client-setup.md) · [部署与运维](docs/operations.md) · [权限配置](#权限配置) · [本地开发](#本地开发)

## 架构

网关把公网 MCP 连接和 WeKnora 服务隔开。客户端只携带自己的 OAuth access
token 或 Bearer 令牌，服务器凭据始终留在受保护的文件中。

```text
┌──────────────────────────────────────────────────────────┐
│ ChatGPT / Claude / Gemini / 其他 MCP 客户端              │
└──────────────────────────────┬───────────────────────────┘
                               │ HTTPS
                               │ OAuth access token
                               │ 或 Bearer 令牌
                               ▼
┌──────────────────────────────────────────────────────────┐
│ OpenResty / Nginx                                        │
│  /mcp                 /mcp-console/       /oauth/...      │
└───────────────┬──────────────────┬───────────────────────┘
                │                  │
                ▼                  ▼
┌────────────────────────┐  ┌──────────────────────────────┐
│ Access Gateway         │  │ Management Console            │
│ 统一 MCP · :18194      │  │ 管理台 + OAuth 授权服务 · :18198│
│ 认证、工具过滤、权限   │  │ 客户端、能力、知识库范围     │
└───────────────┬────────┘  └──────────────┬───────────────┘
                │                           │
                │ 上游 MCP Bearer Token     │ Tenant API Key
                ▼                           ▼
       ┌──────────────────────┐   ┌────────────────────────┐
       │ 官方 tencent-        │   │ WeKnora REST API       │
       │ weknora-mcp · :18193 │──▶│ 知识库、文档、模型     │
       └──────────────────────┘   └────────────────────────┘
```

### 请求路径

1. OpenResty 负责 HTTPS、公开路由和 MCP 请求体大小限制。公网只发布 `/mcp`、管理台路径和 OAuth 发现及令牌路径，后端服务仍绑定在本机回环地址。
2. Access Gateway 验证签名、issuer、audience、scope、客户端和授权 grant。它根据客户端策略筛选已审核的上游工具，复核能力和知识库白名单，并记录会话归属。
3. 通过检查的请求由网关使用服务器保存的上游 MCP Bearer Token 转发给官方 `tencent-weknora-mcp`。客户端提供的 Token 不会传给 WeKnora。
4. 官方 MCP 使用服务器保存的 Tenant API Key 调用 WeKnora REST API。管理台也使用同一服务器侧 API Key 读取知识库列表和服务状态，不向浏览器返回该密钥。

### 控制面与数据面

- **控制面**：管理台负责管理员登录、OAuth 客户端、能力、知识库范围、令牌轮换和审计记录。策略文件和 OAuth 状态保存在服务器本地受限目录。
- **数据面**：Access Gateway 负责每次 `tools/call` 的认证和授权，再把请求转发给官方 MCP。上游工具基线变化时，未审核或 schema 不匹配的工具会单独隐藏。
- **凭据边界**：客户端只接触自己的访问凭据。上游 MCP Token、Tenant API Key、OAuth 签名密钥和管理员密码哈希都不会写入客户端响应或审计日志。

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
