"""Capture the local dashboard using only synthetic responses."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
output = root/"docs"/"screenshots"
output.mkdir(parents=True,exist_ok=True)
base = "https://mcp.example.org/mcp-console/"
apps = [("chatgpt","ChatGPT"),("claude","Claude"),("gemini","Gemini"),("other","其他 OAuth"),("apikey","API Key")]
api = {"session":{"username":"admin"},"overview":{"knowledgeBases":[{},{}],"services":{"gateway":"healthy"},"audit":[]},
       "integrations":{"scope":"weknora:mcp","mcpUrl":"https://mcp.example.org/mcp","oauth":{"unavailable":False},
       "integrations":[dict(id=k,label=v,kind="oauth" if k!="apikey" else "token",
       credentials=[dict(label="工作空间",enabled=True,sessionCount=1)] if k in ("chatgpt","gemini") else []) for k,v in apps]}}
def intercept(route):
    url=route.request.url
    path=url.removeprefix(base)
    if not url.startswith(base):route.abort()
    elif path.startswith('api/') and path[4:] in api:route.fulfill(json=api[path[4:]])
    elif path in ('','assets/app.js','assets/app.css'):route.fulfill(path=root/'console'/(path[7:] or 'index.html'))
    else:route.abort()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("MCP_TEST_BROWSER"))
    for theme in ["light","dark"]:
        page=browser.new_page(color_scheme=theme,viewport={"width":1366,"height":860})
        page.set_default_timeout(4000)
        page.route("**/*",intercept)
        page.on('pageerror',lambda e:print(str(e)))
        page.goto(base)
        page.locator("#overview-clients .row").first.wait_for()
        assert page.locator("#oauth-client-list button").count()==5
        page.screenshot(path=output/f"console-{theme}.png",animations="disabled")
        page.set_viewport_size({"width":390,"height":860})
        assert page.evaluate('document.documentElement.scrollWidth')<=390
        page.close()
    browser.close()
