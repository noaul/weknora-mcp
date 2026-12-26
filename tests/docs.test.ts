import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

describe("unified MCP documentation", () => {
  it("documents one endpoint with per-client permissions and an internal Tenant API key", async () => {
    const files = await Promise.all([
      readFile("README.md", "utf8"),
      readFile("docs/client-setup.md", "utf8"),
      readFile("docs/operations.md", "utf8"),
    ]);
    const text = files.join("\n");

    expect(text).toContain("weknora:mcp");
    expect(text).toContain("Tenant API Key");
    expect(text).toContain("按能力");
    expect(text).toContain("全权限");
    expect(text).toContain("ChatGPT");
    expect(text).toContain("Claude");
    expect(text).toContain("https://mcp.example.com/mcp");
    expect(text).not.toMatch(/\/mcp-admin|weknora:read|weknora:admin|18196|18197/);
  });

  it("keeps deployment URLs and knowledge base UUIDs out of public examples", async () => {
    for (const path of ["README.md", "docs/client-setup.md", "docs/operations.md", "scripts/screenshots.py"]) {
      const text = await readFile(path, "utf8");
      expect(text, path).not.toMatch(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/i);
      for (const [url] of text.matchAll(/https?:\/\/[^\s"'`<>)]+/gi)) {
        if (url === "https://github.com/Tencent/WeKnora") continue;
        expect(new URL(url).hostname, path).toMatch(/^(?:127\.0\.0\.1|localhost|(?:[\w-]+\.)*example\.com)$/);
      }
    }
  });
});
