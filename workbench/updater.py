"""Privacy-safe, read-only GitHub Release update checker for Pelican Workbench."""
from __future__ import annotations

import json
import re
import time
import urllib.request
from typing import Any

GITHUB_REPO = "hulala337/plw2"
RELEASES_API_URL = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
RELEASES_PAGE_URL = f"https://github.com/{GITHUB_REPO}/releases/latest"
ALLOWED_EXTERNAL_PREFIXES = (
    f"https://github.com/{GITHUB_REPO}/releases",
    f"https://github.com/{GITHUB_REPO}",
)

_CACHE_TTL_SECONDS = 6 * 3600
_cache_ts: float = 0.0
_cache_payload: dict[str, Any] | None = None


def parse_semver(raw: str) -> tuple[int, int, int]:
    """Extract numeric (major, minor, patch) from strings like 'v4.0.0' or '3.9.1'."""
    m = re.search(r"(\d+)\.(\d+)(?:\.(\d+))?", str(raw or ""))
    if not m:
        return (0, 0, 0)
    return (int(m.group(1)), int(m.group(2)), int(m.group(3) or 0))


def is_newer_version(latest: str, current: str) -> bool:
    return parse_semver(latest) > parse_semver(current)


def is_allowed_external_url(url: str) -> bool:
    clean = str(url or "").strip()
    return any(clean.startswith(prefix) for prefix in ALLOWED_EXTERNAL_PREFIXES)


def _fetch_latest_release_json(timeout: float = 4.0) -> dict[str, Any] | None:
    req = urllib.request.Request(
        RELEASES_API_URL,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "PelicanWorkbench-UpdateChecker",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception:
        return None


def check_for_updates(current_version: str, *, force: bool = False) -> dict[str, Any]:
    """Query GitHub latest release metadata without sending any user/telemetry data."""
    global _cache_ts, _cache_payload
    now = time.time()
    if not force and _cache_payload is not None and (now - _cache_ts) < _CACHE_TTL_SECONDS:
        cached = dict(_cache_payload)
        cached["current_version"] = current_version
        cached["has_update"] = is_newer_version(str(cached.get("latest_version", "")), current_version)
        return cached

    data = _fetch_latest_release_json(timeout=4.0)
    if not isinstance(data, dict) or not data.get("tag_name"):
        return {
            "ok": False,
            "offline": True,
            "current_version": current_version,
            "latest_version": current_version,
            "has_update": False,
            "release_url": RELEASES_PAGE_URL,
            "message": "当前处于离线状态或 GitHub 连接超时，可稍后重试。",
        }

    tag = str(data.get("tag_name", "")).strip()
    latest = tag.lstrip("vV")
    release_url = str(data.get("html_url") or RELEASES_PAGE_URL).strip()
    if not is_allowed_external_url(release_url):
        release_url = RELEASES_PAGE_URL
    body_text = str(data.get("body") or "").strip()
    preview_lines = [ln.strip() for ln in body_text.splitlines() if ln.strip() and not ln.strip().startswith("#")][:4]
    result = {
        "ok": True,
        "offline": False,
        "current_version": current_version,
        "latest_version": latest,
        "tag_name": tag,
        "has_update": is_newer_version(latest, current_version),
        "release_name": str(data.get("name") or f"Pelican Workbench {tag}"),
        "release_url": release_url,
        "published_at": str(data.get("published_at") or ""),
        "notes_preview": " ".join(preview_lines)[:240],
        "message": f"发现新版本 v{latest}" if is_newer_version(latest, current_version) else f"当前已是最新版本 v{current_version}",
    }
    _cache_ts = now
    _cache_payload = dict(result)
    return result
