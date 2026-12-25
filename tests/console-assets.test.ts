import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

describe("console assets", () => {
  it("contains the unified Mail Hub MCP / DaMail management surface", async () => {
    const html = await readFile("console/index.html", "utf8");
    const css = await readFile("console/app.css", "utf8");
    const script = await readFile("console/app.js", "utf8");

    expect(html).toContain("WeKnora MCP 管理台");
    expect(html).toContain('aria-live="polite"');
    expect(css).toContain("@media (max-width: 760px)");
    expect(css).toContain("radial-gradient");
    expect(css).toContain("backdrop-filter");
    expect(css).toContain("data-accent='purple'");
    expect(css).toContain("data-glass='off'");

    expect(script).toContain("外观设置");
    expect(script).toContain("毛玻璃效果");
    expect(script).toContain("客户端授权");
    expect(script).toContain("新建客户端令牌");
    expect(script).toContain("按能力授权");
    expect(script).toContain("全权限");
    expect(script).toContain("知识库范围");
    expect(script).toContain("PKCE S256");
    expect(script).toContain("/mcp-console/api/session");
    expect(script).toContain("/mcp-console/api/overview");
    expect(script).toContain("/mcp-console/api/integrations");
    expect(script).toContain("/mcp-console/api/credentials/");
    expect(script).toContain("access-policy");
    expect(script).toContain("knowledge.read");
    expect(script).toContain("knowledge.manage");
    expect(script).toContain("models.manage");
    expect(script).toContain("rotate-secret");
    expect(script).toContain("revoke-sessions");
    expect(script).toContain("连接信息");
    expect(script).toContain("HTTP 配置");
    expect(script).toContain("mcpServers");
    expect(script).toContain("x-csrf-token");

    expect(`${html}${script}`).not.toContain("must-not-leak");
    expect(`${html}${script}`).not.toContain("mcp-admin");
    expect(`${html}${script}`).not.toContain("profile-badge");
  });
});
