"""Capture the unified Mail Hub-style WeKnora MCP dashboard using synthetic fixtures."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
output = root / "docs" / "screenshots"
output.mkdir(parents=True, exist_ok=True)
base = "https://wek.uov.me/mcp-console/"

KB_LIST = [
    {"id": "51adf856-2722-4a62-be49-b7d1f2cd20b4", "name": "高温腐蚀与合金文献库", "knowledgeCount": 1420, "updatedAt": "2026-12-24T10:15:00Z", "capabilities": {"vector": True, "keyword": True, "wiki": True}},
    {"id": "14f18c87-26b4-4b51-ac9f-cb57ace46df7", "name": "实验方法与规范手册", "knowledgeCount": 318, "updatedAt": "2026-12-23T18:30:00Z", "capabilities": {"vector": True, "keyword": True, "wiki": False}},
]

API = {
    "session": {"username": "admin", "csrfToken": "demo-csrf", "roles": ["weknora-admin"]},
    "overview": {
        "knowledgeBases": KB_LIST,
        "services": {"gateway": "healthy"},
        "audit": [
            {"action": "oauth_client.dynamic_registered", "actor": {"username": "admin"}, "at": "2026-12-24T11:20:00Z", "details": {"label": "ChatGPT (chatgpt.com)"}},
            {"action": "api_key.created", "actor": {"username": "admin"}, "at": "2026-12-24T09:45:00Z", "details": {"label": "小米手机"}},
        ],
    },
    "integrations": {
        "scope": "weknora:mcp",
        "mcpUrl": "https://wek.uov.me/mcp",
        "oauth": {"issuer": "https://wek.uov.me/oauth/realms/weknora", "unavailable": False},
        "integrations": [
            {
                "id": "chatgpt", "label": "ChatGPT", "kind": "oauth",
                "credentials": [{
                    "clientId": "chatgpt-dcr-9a4e12", "label": "ChatGPT (chatgpt.com)", "kind": "oauth",
                    "enabled": True, "sessionCount": 1, "tokenEndpointAuthMethod": "none", "hasSecret": False,
                    "redirectUri": "https://chatgpt.com/connector_platform_oauth_redirect",
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read", "conversation.use"], "knowledgeBaseScope": "all"}
                }]
            },
            {"id": "claude", "label": "Claude", "kind": "oauth", "credentials": []},
            {
                "id": "gemini", "label": "Gemini", "kind": "oauth",
                "credentials": [{
                    "clientId": "gemini-dcr-3c8b01", "label": "Gemini Web", "kind": "oauth",
                    "enabled": True, "sessionCount": 1, "tokenEndpointAuthMethod": "none", "hasSecret": False,
                    "redirectUri": "https://gemini.google.com/oauth/callback",
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read"], "knowledgeBaseScope": "selected", "knowledgeBases": [KB_LIST[0]]}
                }]
            },
            {"id": "other", "label": "其他 OAuth", "kind": "oauth", "credentials": []},
            {
                "id": "apikey", "label": "API Key", "kind": "token",
                "credentials": [{
                    "clientId": "apikey-7f12b9", "label": "小米手机", "kind": "token",
                    "enabled": True,
                    "access": {"accessType": "capabilities", "capabilities": ["knowledge.read", "conversation.use"], "knowledgeBaseScope": "all"}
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
        page = browser.new_page(color_scheme=theme, viewport={"width": 1366, "height": 860})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.route("**/*", intercept)
        page.add_init_script(f"localStorage.setItem('weknora-mcp-theme', '{theme}');")
        page.goto(base)
        page.locator(".kpi-grid").wait_for()
        # Verify DaMail appearance popover
        page.get_by_role("button", name="外观", exact=True).click()
        page.get_by_role("button", name="酱紫", exact=True).click()
        assert page.evaluate("document.documentElement.getAttribute('data-accent')") == "purple"
        page.get_by_role("button", name="拂晓蓝", exact=True).click()
        page.get_by_role("button", name="关闭外观设置", exact=True).click()
        page.screenshot(path=output / f"console-{theme}.png", animations="disabled")

        # Verify unified client authorization view & responsive width
        page.locator(".sidebar-nav").get_by_role("button", name="客户端授权").click()
        page.locator(".client-list").wait_for()
        assert "小米手机" in page.locator(".client-list").inner_text()
        assert "ChatGPT" in page.locator(".client-list").inner_text()
        page.screenshot(path=output / f"clients-{theme}.png", animations="disabled")

        page.set_viewport_size({"width": 390, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth") <= 390
        assert not errors, errors
        page.close()
    browser.close()
print("WeKnora MCP UI tests and screenshots passed.")
