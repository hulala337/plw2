"""Optional browser smoke test for Pelican Studio Pet (Lite Edition)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
    page = browser.new_page()
    page.goto((root / "web" / "index.html").as_uri())
    page.wait_for_timeout(400)
    assert page.locator("#scene").is_visible()
    assert page.locator("#pelican").is_visible()
    assert page.locator("#deskMonitor").is_visible()
    assert page.locator("#stickerWall").count() == 1
    page.locator("#openWardrobeBtn").click()
    assert page.locator("#wardrobeDrawer").is_visible()
    browser.close()
