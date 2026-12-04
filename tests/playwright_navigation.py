"""Optional browser interaction check for desk monitor channels & studio overlays."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=edge)
    page = browser.new_page()
    page.goto((root / "web/index.html").as_uri())
    for idx in range(5):
        page.locator(f'#monDots i[data-dot="{idx}"]').click()
        assert page.locator(f'.mon-slide[data-slide="{idx}"]').is_visible(), idx
    for btn_id, pop_id in (
        ("openTagBarBtn", "tagPopover"),
        ("openRemBarBtn", "reminderPopover"),
        ("openWardrobeBtn", "wardrobeDrawer"),
        ("openSettingsBtn", "settingsPopover"),
    ):
        page.locator(f"#{btn_id}").click()
        assert page.locator(f"#{pop_id}").is_visible(), pop_id
    browser.close()
