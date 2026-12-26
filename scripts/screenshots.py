"""Render README screenshots offline with local assets and fictional sample data."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
output = root / "docs" / "screenshots"
output.mkdir(parents=True, exist_ok=True)
origin = "https://mcp.example.com"
base = f"{origin}/mcp-console/"

KB_LIST = [
    {"id": "demo-docs", "name": "示例产品手册", "knowledgeCount": 48, "updatedAt": "2025-01-02T10:15:00Z", "capabilities": {"vector": True, "keyword": True, "wiki": True}},
    {"id": "demo-faq", "name": "示例常见问题", "knowledgeCount": 12, "updatedAt": "2025-01-01T18:30:00Z", "capabilities": {"vector": True, "keyword": True, "wiki": False}},
]

API = {
    "session": {"username": "demo", "csrfToken": "demo-csrf", "roles": ["weknora-admin"]},
    "overview": {
        "knowledgeBases": KB_LIST,
        "services": {"gateway": "healthy"},
        "audit": [
            {"action": "oauth_client.dynamic_registered", "actor": {"username": "demo"}, "at": "2025-01-02T11:20:00Z", "details": {"label": "ChatGPT 示例"}},
            {"action": "api_key.created", "actor": {"username": "demo"}, "at": "2025-01-02T09:45:00Z", "details": {"label": "示例检索脚本"}},
        ],
    },
    "integrations": {
        "scope": "weknora:mcp",
        "mcpUrl": f"{origin}/mcp",
        "oauth": {"issuer": f"{origin}/oauth/realms/weknora", "unavailable": False},
        "integrations": [
            {
                "id": "chatgpt", "label": "ChatGPT", "kind": "oauth",
                "credentials": [{
                    "clientId": "demo-chatgpt", "label": "ChatGPT 示例", "kind": "oauth",
                    "enabled": True, "sessionCount": 1, "tokenEndpointAuthMethod": "none", "hasSecret": False,
                    "redirectUri": "https://client.example.com/callback",
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read", "conversation.use"], "knowledgeBaseScope": "all"}
                }]
            },
            {"id": "claude", "label": "Claude", "kind": "oauth", "credentials": []},
            {
                "id": "gemini", "label": "Gemini", "kind": "oauth",
                "credentials": [{
                    "clientId": "demo-gemini", "label": "Gemini 示例", "kind": "oauth",
                    "enabled": True, "sessionCount": 1, "tokenEndpointAuthMethod": "none", "hasSecret": False,
                    "redirectUri": "https://app.example.com/callback",
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read"], "knowledgeBaseScope": "selected", "knowledgeBases": [KB_LIST[0]]}
                }]
            },
            {"id": "other", "label": "其他 OAuth", "kind": "oauth", "credentials": []},
            {
                "id": "apikey", "label": "API Key", "kind": "token",
                "credentials": [{
                    "clientId": "demo-script", "label": "示例检索脚本", "kind": "token",
                    "enabled": True,
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read"], "knowledgeBaseScope": "selected", "knowledgeBases": [KB_LIST[1]]}
                }]
            },
        ],
    },
}


def intercept(route):
    url = route.request.url
    path = url.removeprefix(base)
    if not url.startswith(base):
        route.abort()
    elif path.startswith("api/") and path[4:] in API:
        route.fulfill(json=API[path[4:]])
    elif path in ("", "assets/app.js", "assets/app.css"):
        target = root / "console" / (path[7:] or "index.html")
        ctype = "text/css" if target.suffix == ".css" else ("text/javascript" if target.suffix == ".js" else "text/html")
        route.fulfill(path=target, content_type=f"{ctype}; charset=utf-8")
    else:
        route.abort()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("MCP_TEST_BROWSER"))
    for theme in ["light", "dark"]:
        page = browser.new_page(
            color_scheme=theme, viewport={"width": 1366, "height": 860},
            locale="zh-CN", timezone_id="UTC", service_workers="block",
        )
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.clock.set_fixed_time("2025-01-02T11:30:00Z")
        page.route("**/*", intercept)
        page.add_init_script(f"localStorage.setItem('weknora-mcp-theme', '{theme}');")
        page.goto(base)
        page.locator(".kpi-grid").wait_for()
        # Verify the appearance popover
        page.get_by_role("button", name="外观", exact=True).click()
        page.get_by_role("button", name="酱紫", exact=True).click()
        assert page.evaluate("document.documentElement.getAttribute('data-accent')") == "purple"
        page.get_by_role("button", name="拂晓蓝", exact=True).click()
        page.get_by_role("button", name="关闭外观设置", exact=True).click()
        page.mouse.move(0, 0)
        page.screenshot(path=output / f"console-{theme}.png", animations="disabled")

        # Verify unified client authorization view & responsive width
        page.locator(".sidebar-nav").get_by_role("button", name="客户端授权").click()
        page.locator(".client-list").wait_for()
        assert "示例检索脚本" in page.locator(".client-list").inner_text()
        assert "ChatGPT" in page.locator(".client-list").inner_text()
        page.mouse.move(0, 0)
        page.screenshot(path=output / f"clients-{theme}.png", animations="disabled")

        page.set_viewport_size({"width": 390, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth") <= 390
        assert not errors, errors
        page.close()
    browser.close()
print("WeKnora MCP UI tests and screenshots passed.")
