# Client setup

Replace `mcp.example.com` with your gateway host. All clients connect to the same
MCP URL. Give each application its own credential so you can revoke its access
without interrupting the others.

| Setting | Example |
| --- | --- |
| MCP server URL | `https://mcp.example.com/mcp` |
| OAuth scope | `weknora:mcp` |
| Console | `https://mcp.example.com/mcp-console/` |
| OAuth issuer | `https://mcp.example.com/oauth/realms/weknora` |
| Protected resource metadata | `https://mcp.example.com/.well-known/oauth-protected-resource/mcp` |
| Authorization server metadata | `https://mcp.example.com/.well-known/oauth-authorization-server/oauth/realms/weknora` |

## OAuth with dynamic registration

1. Add a remote MCP server in the application and select OAuth. If the client
   supports dynamic client registration (DCR), leave optional credentials blank.
2. The client discovers the registration endpoint and starts the authorization
   code flow with PKCE S256. Check that the callback host belongs to the app
   you opened. The client supplies its own display name.
3. Select only the capabilities you need, then sign in on the gateway and
   approve the connection. Pending registrations expire after 30 minutes or
   when the console restarts. If this happens, start again from the client.
4. Open **客户端授权 → 编辑权限** in the console to review the knowledge bases
   available to this credential. Refresh tools in the application after changes.

## OAuth with a preconfigured client

If the application requires a Client ID and Client Secret, open
**客户端授权 → 预建 OAuth 凭据**. Choose the application type, enter the exact
redirect URI supplied by the client, and select permissions. Wildcards are
rejected. Copy the resulting Client ID and one-time secret into the application.

- **ChatGPT and Claude** — use the callback URI displayed in the connector
  setup or the authorization request. Copy the Client ID from your console.
  The server policy determines permissions even if a legacy ID ends in `-read`.
- **Gemini web** — in Connected Apps, choose **Connect to an MCP server**.
  Enter the MCP URL and open **Additional settings** for the Client ID and
  Client secret. Use the actual `redirect_uri` from Gemini when creating the
  credential. Do not guess a callback URL.

## Bearer tokens

For a script or app that accepts an HTTP header, open **客户端授权 → 新建客户端令牌**.
Choose the capabilities and knowledge bases, then save the one-time token in
the application’s secret store. Send it as `Authorization: Bearer <token>`.
The console also provides HTTP and `mcpServers` configuration examples.
If a token is lost, reset it and update the application.

## Permission choices

按能力 mode exposes only tools mapped to the selected capability groups. The
knowledge-base scope can be all or selected. Selected scope requires at least
one knowledge base and a default inside that allow-list.

全权限 mode exposes the complete reviewed official tool baseline and all
knowledge bases. Destructive tools remain marked destructive, but clients can
present confirmations differently. Assign this mode only to trusted clients.

Since WeKnora v0.8 a chat session is not bound to a knowledge base. In 按能力
mode the gateway therefore records which client created each session; a client
can read, chat in, or delete only its own sessions. When a selected-scope client
calls `chat` or `agent_chat` without `knowledge_base_ids`, the gateway fills in
the client's allow-list. A custom agent may still have its own knowledge-base
configuration in WeKnora, so grant `agents.read` only where that is acceptable.

## File ingestion

`create_knowledge_from_file` reads a server-local path. Stage approved files
under `/var/lib/weknora-mcp-import`; paths outside that directory are rejected.
For content already available to the client, prefer text or URL ingestion.

The Tenant API Key remains inside the server. ChatGPT, Claude, and Gemini do not
need or receive it.
