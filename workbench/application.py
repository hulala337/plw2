from __future__ import annotations

import atexit
import csv
import hashlib
import secrets
import io
import json
import logging
import math
import os
import socket
import sys
import threading
import time
import webbrowser
from contextlib import suppress
from datetime import date, datetime, timedelta
from pathlib import Path

import psutil
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

try:
    from pynput import keyboard, mouse
except Exception:
    keyboard = mouse = None
import uvicorn

try:
    import win32api
    import win32gui
    import win32process
    import winreg
except Exception:
    win32gui = win32process = winreg = win32api = None

try:
    import pystray
    from PIL import Image, ImageDraw
except Exception:
    pystray = None
    Image = ImageDraw = None

try:
    import webview
except Exception:
    webview = None

from workbench.catalog import (
    ACCESSORY_SEEDS,
    ACHIEVEMENT_CATALOG as _CATALOG_ACHIEVEMENTS,
    DECORATION_SEEDS,
    EFFECT_SEEDS,
    FISHING_LOOT_TABLE,
    MAX_LEVEL,
    OUTFIT_SEEDS,
    PELICAN_SEEDS,
    RARE_CATCH_UNLOCKS,
    SCENE_SEEDS,
    UNLOCK_CATALOG as _CATALOG_UNLOCKS,
)
from workbench.database import connection_manager
from workbench.monitors import (
    calibrate_cursor_step,
    enumerate_monitors_win32,
    find_monitor_at,
    monitor_rect_tuple,
    normalize_monitor_spec,
)
from workbench.pomodoro import pomodoro_timer
from workbench.progression import level_for_xp
from workbench.sse import sse_bus
from workbench.updater import check_for_updates, is_allowed_external_url
from workbench.weather import resolve_visual_weather

BASE = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
VERSION = (BASE / "VERSION.txt").read_text(encoding="utf-8").strip()


def _resolve_data_dir(base: Path) -> Path:
    explicit = os.environ.get("PELICAN_DATA_DIR", "").strip()
    candidates = [Path(explicit)] if explicit else []
    local_app = os.environ.get("LOCALAPPDATA", "").strip()
    if local_app:
        candidates.append(Path(local_app) / "PelicanWorkbench")
    candidates.append(base / ".pelican_data")
    for cand in candidates:
        try:
            cand.mkdir(parents=True, exist_ok=True)
            probe = cand / ".write_probe"
            probe.write_bytes(b"ok")
            probe.unlink(missing_ok=True)
            return cand
        except Exception:
            continue
    return base


DATA_DIR = _resolve_data_dir(BASE)
DB_PATH = DATA_DIR / "pelican.db"
WEB = BASE / "web"
STARTUP_REG_NAME = "PelicanWorkbench"
APP_INSTANCE_ID = "PelicanWorkbench"
_SINGLE_INSTANCE_MUTEX = None
_TRACKER_LEADER_MUTEX = None
_IS_TRACKER_LEADER = True


def _release_process_mutexes() -> None:
    """Release leader/instance Win32 mutexes cleanly so peer instances take over immediately."""
    global _TRACKER_LEADER_MUTEX, _SINGLE_INSTANCE_MUTEX, _IS_TRACKER_LEADER
    if os.name == "nt":
        with suppress(Exception):
            import ctypes
            k32 = ctypes.WinDLL("kernel32", use_last_error=True)
            k32.ReleaseMutex.argtypes = [ctypes.c_void_p]
            k32.CloseHandle.argtypes = [ctypes.c_void_p]
            if _TRACKER_LEADER_MUTEX:
                if _IS_TRACKER_LEADER:
                    k32.ReleaseMutex(_TRACKER_LEADER_MUTEX)
                k32.CloseHandle(_TRACKER_LEADER_MUTEX)
                _TRACKER_LEADER_MUTEX = None
            if _SINGLE_INSTANCE_MUTEX:
                k32.CloseHandle(_SINGLE_INSTANCE_MUTEX)
                _SINGLE_INSTANCE_MUTEX = None
    _IS_TRACKER_LEADER = False
    with suppress(Exception):
        inst_file = DATA_DIR / f"instance_{APP_INSTANCE_ID}.json"
        if inst_file.is_file():
            info = json.loads(inst_file.read_text(encoding="utf-8"))
            if int(info.get("pid") or 0) == os.getpid():
                inst_file.unlink(missing_ok=True)


def _acquire_single_instance_or_wakeup() -> None:
    """Ensure double-clicking the same app wakes the existing window instead of spawning duplicate processes."""
    global _SINGLE_INSTANCE_MUTEX
    if os.name != "nt" or "--self-test" in sys.argv:
        return
    with suppress(Exception):
        import ctypes
        k32 = ctypes.WinDLL("kernel32", use_last_error=True)
        k32.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_wchar_p]
        k32.CreateMutexW.restype = ctypes.c_void_p
        handle = k32.CreateMutexW(None, 0, f"Local\\{APP_INSTANCE_ID}_SingleInstance_v1")
        err = ctypes.get_last_error()
        if handle and err == 183:  # ERROR_ALREADY_EXISTS
            inst_file = DATA_DIR / f"instance_{APP_INSTANCE_ID}.json"
            if inst_file.is_file():
                info = json.loads(inst_file.read_text(encoding="utf-8"))
                port = int(info.get("port") or 0)
                if port > 0:
                    import urllib.request
                    req_mode = None
                    if "--mini" in sys.argv:
                        req_mode = "mini"
                    elif "--lite" in sys.argv:
                        req_mode = "lite"
                    q = f"?mode={req_mode}" if req_mode else ""
                    req = urllib.request.Request(f"http://127.0.0.1:{port}/api/window/show{q}", data=b"{}", headers={"Content-Type": "application/json"}, method="POST")
                    with suppress(Exception):
                        urllib.request.urlopen(req, timeout=2.0).read()
            raise SystemExit(0)
        _SINGLE_INSTANCE_MUTEX = handle


def _ensure_tracker_leader() -> bool:
    """Elect exactly one input/DB tracker leader when Full and Lite editions run side-by-side."""
    global _TRACKER_LEADER_MUTEX, _IS_TRACKER_LEADER
    if os.name != "nt" or "--self-test" in sys.argv:
        _IS_TRACKER_LEADER = True
        return True
    try:
        import ctypes
        k32 = ctypes.WinDLL("kernel32", use_last_error=True)
        if _TRACKER_LEADER_MUTEX is None:
            k32.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_wchar_p]
            k32.CreateMutexW.restype = ctypes.c_void_p
            _TRACKER_LEADER_MUTEX = k32.CreateMutexW(None, 0, "Local\\PelicanWorkbench_TrackerLeader_v1")
            _IS_TRACKER_LEADER = False
        if _IS_TRACKER_LEADER:
            return True
        if _TRACKER_LEADER_MUTEX:
            k32.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
            k32.WaitForSingleObject.restype = ctypes.c_uint32
            res = k32.WaitForSingleObject(_TRACKER_LEADER_MUTEX, 0)
            if res in (0x00000000, 0x00000080):  # WAIT_OBJECT_0 or WAIT_ABANDONED
                _IS_TRACKER_LEADER = True
                return True
        _IS_TRACKER_LEADER = False
        return False
    except Exception:
        _IS_TRACKER_LEADER = True
        return True


def _ensure_stdio_streams(data_dir: Path) -> None:
    """Prevent NoneType stdout/stderr crashes in PyInstaller console=False GUI builds."""
    if sys.stdout is not None and sys.stderr is not None:
        return
    try:
        stream = (data_dir / "pelican_runtime.log").open("a", encoding="utf-8", buffering=1)
    except Exception:
        stream = open(os.devnull, "w", encoding="utf-8")
    if sys.stdout is None:
        sys.stdout = stream
    if sys.stderr is None:
        sys.stderr = stream


_ensure_stdio_streams(DATA_DIR)

try:
    from security.runtime_verify import verify_release_integrity
except Exception:
    verify_release_integrity = None

from workbench.notifications import send_system_notification
from workbench.tags_reminders import (
    ALLOWED_REPEAT_RULES,
    ALLOWED_TAG_COLORS,
    DEFAULT_SLACKING_KEYWORDS,
    STICKER_SLOTS,
    next_recurring_remind_at,
    parse_reminder_schedule,
)

DEFAULT_UI_MODE = os.environ.get("PELICAN_UI_MODE", "workbench").strip().lower()

IDLE_SECONDS = 120
TRACK_INTERVAL = 1.0
FOCUS_BREAK_SECONDS = 120
PET_INPUT_SOURCE_TTL = 12.0
MCP_AGENT_ACTIVE_TTL = 90.0

LOCK = threading.RLock()
STOP = threading.Event()
PORT = 0

# FastAPI application must be created before any @api route decorators below.
api = FastAPI(title="Pelican Workbench", version=VERSION if "VERSION" in globals() else "3.6")
api.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^(https?://(127\.0\.0\.1|localhost)(:\d+)?|https?://tauri\.localhost|tauri://localhost)$",
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("pelican.workbench")


@api.exception_handler(HTTPException)
async def api_http_error(_request: Request, exc: HTTPException):
    detail = exc.detail if isinstance(exc.detail, str) else "请求失败"
    return JSONResponse(status_code=exc.status_code, content={"error": {"code": f"HTTP_{exc.status_code}", "message": detail}})


@api.middleware("http")
async def request_logging(request: Request, call_next):
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("request failed method=%s path=%s", request.method, request.url.path)
        raise
    elapsed_ms = (time.perf_counter() - started) * 1000
    if request.url.path in {"/api/pet/input-pulse", "/api/health"} and response.status_code < 400:
        logger.debug("request method=%s path=%s status=%s duration_ms=%.1f", request.method, request.url.path, response.status_code, elapsed_ms)
    else:
        logger.info("request method=%s path=%s status=%s duration_ms=%.1f", request.method, request.url.path, response.status_code, elapsed_ms)
    return response


CATEGORY_LABELS = {
    "document": "文档编辑",
    "web": "网页检索",
    "excel": "Excel",
    "ppt": "PPT",
    "ai_coding": "AI 协同编码",
    "wechat": "微信",
    "meeting": "会议",
    "slacking": "摸鱼休闲",
    "focus": "其他工作",
    "idle": "发呆 / 离开",
}
CATEGORY_ORDER = ["document", "web", "excel", "ppt", "ai_coding", "wechat", "meeting", "slacking", "focus", "idle"]
CATEGORY_ICONS = {
    "document": "▤",
    "web": "◌",
    "excel": "▦",
    "ppt": "◫",
    "ai_coding": "🤖",
    "wechat": "◉",
    "meeting": "◍",
    "slacking": "🐟",
    "focus": "✦",
    "idle": "☾",
}

state = {
    "keys": 0, "text_chars": 0, "backspace": 0, "delete": 0, "enter": 0,
    "space": 0, "left_click": 0, "right_click": 0, "middle_click": 0,
    "scroll_events": 0, "scroll_distance_px": 0.0, "cursor_distance_px": 0.0,
    "cursor_distance_m": 0.0, "activity_events": 0, "event_seq": 0,
}
last_xy: tuple[int, int] | None = None
last_move_ts: float = 0.0
last_monitor_spec: dict | None = None
last_monitor_index: tuple[int, int, int, int] | None = None
monitor_layout = []
monitor_layout_signature = ()
monitor_layout_ts = 0.0
last_input_ts = 0.0
listener_refs = []
listener_restart_lock = threading.Lock()
listener_last_ok = 0.0
listener_restart_count = 0
listener_error = ""
tracker_reset_seq = 0
listener_last_keyboard_event = 0.0
listener_last_mouse_event = 0.0

# Single-source Desktop Pet input bridge & shared privacy guard state
pet_input_last_ts = 0.0
pet_privacy_guard = False
mcp_agent_active_until = 0.0
last_key_press_ts = 0.0
last_mouse_activity_ts = 0.0
casual_scroll_streak = 0
mood_override = "auto"
mood_override_until = 0.0

# Low-footprint in-memory caches invalidated on mutation or DB_PATH switch
_cache_db_path = ""
_db_mutation_seq = 0
_settings_cache: dict[str, str] = {}
_growth_cache: tuple[str, int, float, dict] | None = None
_schema_initialized_for: set[str] = set()

pending_lock = threading.Lock()
pending_key_counts: dict[str, int] = {}
pending = {
    "keys": 0, "text_chars": 0, "backspace": 0, "delete_count": 0,
    "enter_count": 0, "space_count": 0, "left_click": 0, "right_click": 0,
    "middle_click": 0, "scroll_events": 0, "scroll_distance_px": 0.0,
    "cursor_distance_px": 0.0, "cursor_distance_m": 0.0, "activity_events": 0, "monitor_switches": 0,
}
pending_time = {"active_seconds": 0.0, "idle_seconds": 0.0}
tray_icon = None
webview_window = None

UNLOCK_CATALOG = list(_CATALOG_UNLOCKS)
ACHIEVEMENT_CATALOG = list(_CATALOG_ACHIEVEMENTS)


def _bump_mutation_seq() -> None:
    global _db_mutation_seq, _growth_cache
    _db_mutation_seq += 1
    _growth_cache = None


def _sync_cache_db_path() -> str:
    global _cache_db_path, _growth_cache
    cur = str(Path(DB_PATH).resolve())
    if _cache_db_path != cur:
        _cache_db_path = cur
        _settings_cache.clear()
        _growth_cache = None
    return cur


class TodoIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=120)


class TodoPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    done: bool


class SettingsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    autostart: bool | None = None
    idle_seconds: int | None = Field(default=None, ge=10, le=3600)
    weather_enabled: bool | None = None
    weather_city: str | None = Field(default=None, max_length=60)
    desktop_pet: bool | None = None
    sounds_enabled: bool | None = None
    slacking_keywords: str | None = Field(default=None, max_length=600)
    work_keywords: str | None = Field(default=None, max_length=600)
    ui_mode: str | None = Field(default=None, max_length=20)
    onboarding_done: bool | None = None


class ExternalUrlIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    url: str = Field(min_length=8, max_length=320)


class TagCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(..., min_length=1, max_length=160)
    color: str = Field(default="yellow", max_length=24)
    group_name: str = Field(default="灵感", max_length=24)
    pos_x: float | None = Field(default=None, ge=4.0, le=92.0)
    pos_y: float | None = Field(default=None, ge=6.0, le=84.0)


class TagPatchIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str | None = Field(default=None, max_length=160)
    color: str | None = Field(default=None, max_length=24)
    group_name: str | None = Field(default=None, max_length=24)
    pos_x: float | None = Field(default=None, ge=4.0, le=92.0)
    pos_y: float | None = Field(default=None, ge=6.0, le=84.0)
    done: bool | None = None


class TagConvertIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    target: str = Field(default="reminder", max_length=20)
    minutes_from_now: int = Field(default=15, ge=1, le=1440)


class ReminderCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(..., min_length=1, max_length=160)
    seconds_from_now: int | None = Field(default=None, ge=1, le=86400)
    minutes_from_now: int | None = Field(default=None, ge=1, le=1440)
    time_hm: str | None = Field(default=None, max_length=16)
    repeat_rule: str = Field(default="once", max_length=16)


class ReminderAckIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: str = Field(default="dismiss", max_length=16)
    snooze_minutes: int = Field(default=5, ge=1, le=180)


class PetMoodOverrideIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    mode: str = Field(default="auto", max_length=20)
    duration_seconds: int = Field(default=90, ge=5, le=3600)


class WindowPinIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    on_top: bool = True


class WindowModeIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    mode: str = Field(..., max_length=20)


class PomodoroStartIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    minutes: int = Field(default=25, ge=1, le=120)
    phase: str = Field(default="focus", max_length=16)
    label: str = Field(default="", max_length=40)


def db() -> __import__("sqlite3").Connection:
    # Thread-local pooled connection configured with PRAGMA journal_mode=WAL.
    _sync_cache_db_path()
    return connection_manager.get(DB_PATH)


def enforce_release_integrity() -> None:
    is_bundled = bool(getattr(sys, "frozen", False) or globals().get("__compiled__", False))
    if not is_bundled:
        return
    if verify_release_integrity is None:
        reason = "完整性校验模块不可用"
    else:
        ok, reason = verify_release_integrity(BASE)
        if ok:
            return
    if "--headless" not in sys.argv and "--self-test" not in sys.argv:
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(0, f"鹈鹕工作台启动被阻止。\n\n{reason}\n\n请从正版渠道重新安装。", "鹈鹕工作台 · 完整性保护", 0x10)
        except Exception:
            pass
    raise SystemExit(f"Pelican Workbench integrity check failed: {reason}")


def init_db(force: bool = False) -> None:
    target = _sync_cache_db_path()
    if not force and target in _schema_initialized_for and Path(target).is_file():
        return
    conn = db()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS daily (
            day TEXT PRIMARY KEY,
            keys INTEGER NOT NULL DEFAULT 0,
            text_chars INTEGER NOT NULL DEFAULT 0,
            backspace INTEGER NOT NULL DEFAULT 0,
            delete_count INTEGER NOT NULL DEFAULT 0,
            enter_count INTEGER NOT NULL DEFAULT 0,
            space_count INTEGER NOT NULL DEFAULT 0,
            left_click INTEGER NOT NULL DEFAULT 0,
            right_click INTEGER NOT NULL DEFAULT 0,
            middle_click INTEGER NOT NULL DEFAULT 0,
            scroll_events INTEGER NOT NULL DEFAULT 0,
            scroll_distance_px REAL NOT NULL DEFAULT 0,
            cursor_distance_px REAL NOT NULL DEFAULT 0,
            cursor_distance_m REAL NOT NULL DEFAULT 0,
            active_seconds REAL NOT NULL DEFAULT 0,
            idle_seconds REAL NOT NULL DEFAULT 0,
            activity_events INTEGER NOT NULL DEFAULT 0,
            monitor_switches INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS key_counts (
            day TEXT NOT NULL,
            key_name TEXT NOT NULL,
            count INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(day, key_name)
        );
        CREATE TABLE IF NOT EXISTS activity_slices (
            slice_start TEXT NOT NULL,
            category TEXT NOT NULL,
            seconds INTEGER NOT NULL DEFAULT 0,
            events INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(slice_start, category)
        );
        CREATE TABLE IF NOT EXISTS app_usage (
            day TEXT NOT NULL,
            category TEXT NOT NULL,
            seconds REAL NOT NULL DEFAULT 0,
            PRIMARY KEY(day, category)
        );
        CREATE TABLE IF NOT EXISTS focus_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            started_at TEXT NOT NULL,
            ended_at TEXT,
            active_seconds REAL NOT NULL DEFAULT 0,
            break_seconds REAL NOT NULL DEFAULT 0,
            event_count INTEGER NOT NULL DEFAULT 0,
            categories TEXT NOT NULL DEFAULT '',
            ended_reason TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            done INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            completed_at TEXT,
            completion_count INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS progress_profile (
            id INTEGER PRIMARY KEY CHECK(id=1),
            xp INTEGER NOT NULL DEFAULT 0,
            total_active_seconds REAL NOT NULL DEFAULT 0,
            level INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS unlocks (
            item_type TEXT NOT NULL,
            item_id TEXT NOT NULL,
            unlocked_at TEXT NOT NULL,
            PRIMARY KEY(item_type, item_id)
        );
        CREATE TABLE IF NOT EXISTS achievements (
            achievement_id TEXT PRIMARY KEY,
            unlocked_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS progress_events (event_key TEXT PRIMARY KEY,event_type TEXT NOT NULL,xp INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS equipment (
            slot TEXT PRIMARY KEY,
            item_type TEXT NOT NULL,
            item_id TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS scenes (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1,
            base_id TEXT NOT NULL DEFAULT 'office',
            weather TEXT NOT NULL DEFAULT 'clear',
            time_mode TEXT NOT NULL DEFAULT 'auto',
            monitor_mode TEXT NOT NULL DEFAULT 'auto'
        );
        CREATE TABLE IF NOT EXISTS pelicans (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1,
            body_id TEXT NOT NULL DEFAULT 'classic',
            outfit_id TEXT NOT NULL DEFAULT 'default'
        );
        CREATE TABLE IF NOT EXISTS outfits (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1,
            pelican_id TEXT,
            FOREIGN KEY(pelican_id) REFERENCES pelicans(id) ON DELETE SET NULL
        );
        CREATE TABLE IF NOT EXISTS accessories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS decorations (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1,
            slot TEXT NOT NULL DEFAULT 'room'
        );
        CREATE TABLE IF NOT EXISTS effects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            required_level INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS pet_fishing (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            keys_toward_rod INTEGER NOT NULL DEFAULT 0,
            rods_available INTEGER NOT NULL DEFAULT 5,
            lucky_casts INTEGER NOT NULL DEFAULT 0,
            total_catches INTEGER NOT NULL DEFAULT 0,
            total_fed INTEGER NOT NULL DEFAULT 0,
            catches_json TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS pet_companion (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            agent_status TEXT NOT NULL DEFAULT 'idle',
            agent_summary TEXT NOT NULL DEFAULT '',
            privacy_active INTEGER NOT NULL DEFAULT 0,
            render_mode TEXT NOT NULL DEFAULT '2d',
            pelican_skin TEXT NOT NULL DEFAULT 'classic',
            updated_at TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS sticky_tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            color TEXT NOT NULL DEFAULT 'yellow',
            group_name TEXT NOT NULL DEFAULT '灵感',
            pos_x REAL NOT NULL DEFAULT 24.0,
            pos_y REAL NOT NULL DEFAULT 20.0,
            tilt REAL NOT NULL DEFAULT -2.0,
            done INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            remind_at TEXT NOT NULL,
            repeat_rule TEXT NOT NULL DEFAULT 'once',
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL,
            fired_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_activity_slices_start ON activity_slices(slice_start);
        CREATE INDEX IF NOT EXISTS idx_focus_sessions_bounds ON focus_sessions(started_at, ended_at);
        CREATE INDEX IF NOT EXISTS idx_todos_status ON todos(done, completed_at);
        CREATE INDEX IF NOT EXISTS idx_reminders_status_time ON reminders(status, remind_at);
        """
    )
    tag_cols = {r[1] for r in conn.execute("PRAGMA table_info(sticky_tags)").fetchall()}
    if "group_name" not in tag_cols:
        conn.execute("ALTER TABLE sticky_tags ADD COLUMN group_name TEXT NOT NULL DEFAULT '灵感'")
    rem_cols = {r[1] for r in conn.execute("PRAGMA table_info(reminders)").fetchall()}
    if "repeat_rule" not in rem_cols:
        conn.execute("ALTER TABLE reminders ADD COLUMN repeat_rule TEXT NOT NULL DEFAULT 'once'")
    daily_cols = {r[1] for r in conn.execute("PRAGMA table_info(daily)").fetchall()}
    if "activity_events" not in daily_cols:
        conn.execute("ALTER TABLE daily ADD COLUMN activity_events INTEGER NOT NULL DEFAULT 0")
    if "monitor_switches" not in daily_cols:
        conn.execute("ALTER TABLE daily ADD COLUMN monitor_switches INTEGER NOT NULL DEFAULT 0")
    if "cursor_distance_m" not in daily_cols:
        conn.execute("ALTER TABLE daily ADD COLUMN cursor_distance_m REAL NOT NULL DEFAULT 0")
    todo_cols = {r[1] for r in conn.execute("PRAGMA table_info(todos)").fetchall()}
    if "completion_count" not in todo_cols:
        conn.execute("ALTER TABLE todos ADD COLUMN completion_count INTEGER NOT NULL DEFAULT 0")

    cols = conn.execute("PRAGMA table_info(activity_slices)").fetchall()
    pk_cols = [r for r in cols if r[5]]
    if len(pk_cols) == 1 and pk_cols[0][1] == "slice_start":
        conn.execute("ALTER TABLE activity_slices RENAME TO activity_slices_mvp")
        conn.execute("""CREATE TABLE activity_slices (
            slice_start TEXT NOT NULL,
            category TEXT NOT NULL,
            seconds INTEGER NOT NULL DEFAULT 0,
            events INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(slice_start, category)
        )""")
        conn.execute("INSERT OR IGNORE INTO activity_slices SELECT slice_start,category,seconds,events FROM activity_slices_mvp")
        conn.execute("DROP TABLE activity_slices_mvp")
    now_ts = datetime.now().isoformat(timespec="seconds")
    conn.execute("INSERT OR IGNORE INTO pet_fishing(id, keys_toward_rod, rods_available, lucky_casts, total_catches, total_fed, catches_json, updated_at) VALUES(1, 0, 5, 0, 0, 0, '{}', ?)", (now_ts,))
    conn.execute("INSERT OR IGNORE INTO pet_companion(id, agent_status, agent_summary, privacy_active, render_mode, pelican_skin, updated_at) VALUES(1, 'idle', '', 0, '2d', 'classic', ?)", (now_ts,))
    today_prefix = date.today().isoformat()
    pomo_total = int(conn.execute("SELECT COUNT(*) AS c FROM progress_events WHERE event_type='pomodoro'").fetchone()["c"] or 0)
    pomo_today = int(conn.execute("SELECT COUNT(*) AS c FROM progress_events WHERE event_type='pomodoro' AND created_at LIKE ?", (today_prefix + "%",)).fetchone()["c"] or 0)
    pomo_active_row = conn.execute("SELECT value FROM settings WHERE key='pomodoro_active_json'").fetchone()
    pomo_active_json = str(pomo_active_row["value"]) if pomo_active_row else ""
    conn.commit()
    conn.close()
    pomodoro_timer.set_persister(lambda raw: setting_set("pomodoro_active_json", raw))
    pomodoro_timer.hydrate(completed_today=pomo_today, total_completed=pomo_total, active_json=pomo_active_json)
    _schema_initialized_for.add(target)


def today_key() -> str:
    return date.today().isoformat()


def ensure_today(day: str | None = None) -> None:
    conn = db()
    conn.execute("INSERT OR IGNORE INTO daily(day) VALUES(?)", (day or today_key(),))
    conn.commit()
    conn.close()


def setting_get(key: str, default: str = "") -> str:
    _sync_cache_db_path()
    if key in _settings_cache:
        return _settings_cache[key]
    conn = db()
    row = conn.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    conn.close()
    if row is None:
        return default
    val = str(row["value"])
    _settings_cache[key] = val
    return val


def setting_set(key: str, value: str) -> None:
    _sync_cache_db_path()
    conn = db()
    conn.execute("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, value))
    conn.commit()
    conn.close()
    _settings_cache[key] = str(value)
    _bump_mutation_seq()


def pet_source_active() -> bool:
    return pet_input_last_ts > 0.0 and (time.time() - pet_input_last_ts) <= PET_INPUT_SOURCE_TTL


def mcp_agent_is_working() -> bool:
    return mcp_agent_active_until > time.time()


def mark_event() -> None:
    global last_input_ts
    last_input_ts = time.time()
    with LOCK:
        state["event_seq"] += 1


def queue_input(*, count_event: bool = True, **kwargs) -> None:
    """Fast, exception-safe input hook path. SQLite is flushed by tracker()."""
    global last_input_ts, last_key_press_ts, last_mouse_activity_ts, casual_scroll_streak
    now = time.time()
    last_input_ts = now
    if kwargs.get("keys"):
        last_key_press_ts = now
        casual_scroll_streak = 0
    if any(kwargs.get(k) for k in ("left_click", "right_click", "middle_click", "scroll_events", "cursor_distance_px")):
        last_mouse_activity_ts = now
        if not kwargs.get("keys") and (last_key_press_ts == 0.0 or (now - last_key_press_ts) >= 10.0):
            casual_scroll_streak += int(kwargs.get("scroll_events", 0)) + (
                1 if (kwargs.get("left_click") or kwargs.get("right_click")) else 0
            )
    if count_event:
        with LOCK:
            state["event_seq"] += 1
    with pending_lock:
        key_name = kwargs.pop("key_name", None)
        if key_name:
            pending_key_counts[str(key_name)[:40]] = pending_key_counts.get(str(key_name)[:40], 0) + 1
        for key, value in kwargs.items():
            if key in pending and value:
                pending[key] += value
        if count_event:
            pending["activity_events"] += 1


def flush_pending() -> None:
    ensure_today()
    with pending_lock:
        batch = {k: v for k, v in pending.items() if v}
    if not batch:
        return
    with LOCK:
        conn = db()
        try:
            sets = ", ".join("%s=%s+?" % (k, k) for k in batch)
            conn.execute("UPDATE daily SET %s WHERE day=?" % sets, [*batch.values(), today_key()])
            conn.commit()
            _bump_mutation_seq()
        except Exception:
            with suppress(Exception):
                conn.rollback()
            raise
        finally:
            conn.close()
    with pending_lock:
        for key, value in batch.items():
            pending[key] = max(0, pending[key] - value)


def persist_tracker_tick(day: str, slice_key: str, category: str, dt: float, events: int = 0) -> None:
    """Atomically persist one tracker tick and all queued input counters."""
    with LOCK:
        with pending_lock:
            batch = {k: v for k, v in pending.items() if v}
            key_batch = dict(pending_key_counts)
        conn = db()
        try:
            now_iso = datetime.now().isoformat(timespec="seconds")
            conn.execute("INSERT OR IGNORE INTO daily(day) VALUES(?)", (day,))
            conn.execute("INSERT OR IGNORE INTO progress_profile(id,xp,total_active_seconds,level,updated_at) VALUES(1,0,0,1,?)", (now_iso,))
            updates = dict(batch)
            time_field = "active_seconds" if category != "idle" else "idle_seconds"
            updates[time_field] = updates.get(time_field, 0) + dt
            sets = ", ".join(f"{k}={k}+?" for k in updates)
            conn.execute(f"UPDATE daily SET {sets} WHERE day=?", [*updates.values(), day])
            if time_field == "active_seconds" and dt > 0:
                conn.execute("UPDATE progress_profile SET total_active_seconds=total_active_seconds+?,updated_at=? WHERE id=1", (dt, now_iso))
            conn.execute(
                """INSERT INTO activity_slices(slice_start,category,seconds,events)
                   VALUES(?,?,?,?)
                   ON CONFLICT(slice_start,category) DO UPDATE
                   SET seconds=seconds+excluded.seconds,events=events+excluded.events""",
                (slice_key, category, int(round(dt)), events),
            )
            conn.execute(
                """INSERT INTO app_usage(day,category,seconds) VALUES(?,?,?)
                   ON CONFLICT(day,category) DO UPDATE SET seconds=seconds+excluded.seconds""",
                (day, category, dt),
            )
            for key_name, count in key_batch.items():
                conn.execute("INSERT INTO key_counts(day,key_name,count) VALUES(?,?,?) ON CONFLICT(day,key_name) DO UPDATE SET count=count+excluded.count", (day, key_name, count))
            # Also advance fishing rod progress when Python pynput is the active source
            pynput_keys = int(batch.get("keys", 0))
            if pynput_keys > 0 and not pet_source_active() and not pet_privacy_guard:
                fishing = _load_pet_fishing(conn)
                total_k = fishing["keys_toward_rod"] + pynput_keys
                conn.execute(
                    "UPDATE pet_fishing SET keys_toward_rod=?, rods_available=rods_available+?, updated_at=? WHERE id=1",
                    (total_k % ROD_KEY_THRESHOLD, total_k // ROD_KEY_THRESHOLD, now_iso),
                )
            conn.commit()
            _bump_mutation_seq()
        except Exception:
            with suppress(Exception):
                conn.rollback()
            raise
        finally:
            conn.close()
    if batch:
        with pending_lock:
            for key, value in batch.items():
                pending[key] = max(0, pending[key] - value)
            for key_name, count in key_batch.items():
                pending_key_counts[key_name] = max(0, pending_key_counts.get(key_name, 0) - count)
                if not pending_key_counts[key_name]:
                    pending_key_counts.pop(key_name, None)


def incr(**kwargs) -> None:
    ensure_today()
    if not kwargs:
        return
    with LOCK:
        conn = db()
        sets = ", ".join(f"{k}={k}+?" for k in kwargs)
        conn.execute(f"UPDATE daily SET {sets} WHERE day=?", [*kwargs.values(), today_key()])
        conn.commit()
        conn.close()
        _bump_mutation_seq()


def key_is_text(key) -> bool:
    with suppress(Exception):
        ch = key.char
        return bool(ch) and (ch.isprintable() or ch == "\t")
    return False


_KEY_VIZ_SALT = secrets.token_bytes(16)
_LIVE_MOUSE_SSE_TS = 0.0


def _visual_key_slot(key) -> str:
    """Map a pynput key to a 100% privacy-safe 65% mechanical keyboard slot ID.

    Special/modifier keys map to their ergonomic slot; printable characters are hashed
    with an ephemeral per-process random salt into k0..k25 so typed text can NEVER be
    inferred or reconstructed from live animation frames.
    """
    raw_name = (getattr(key, "name", None) or "").lower()
    if raw_name:
        if raw_name == "space":
            return "space"
        if raw_name == "enter":
            return "enter"
        if raw_name == "backspace":
            return "backspace"
        if raw_name == "delete":
            return "del"
        if raw_name == "tab":
            return "tab"
        if raw_name == "esc":
            return "esc"
        if raw_name == "caps_lock":
            return "caps"
        if raw_name in ("shift", "shift_l"):
            return "shift_l"
        if raw_name == "shift_r":
            return "shift_r"
        if raw_name in ("ctrl", "ctrl_l", "ctrl_r"):
            return "ctrl_l"
        if raw_name in ("alt", "alt_l", "alt_gr", "alt_r", "cmd", "cmd_l", "cmd_r"):
            return "alt_l"
        if raw_name in ("up", "down", "left", "right"):
            return raw_name
        digest = hashlib.blake2b(raw_name.encode("utf-8"), key=_KEY_VIZ_SALT, digest_size=2).digest()
        return f"k{int.from_bytes(digest, 'little') % 26}"
    vk = getattr(key, "vk", None)
    token = str(vk if vk is not None else id(key)).encode("ascii", errors="ignore")
    digest = hashlib.blake2b(token, key=_KEY_VIZ_SALT, digest_size=2).digest()
    return f"k{int.from_bytes(digest, 'little') % 26}"


def on_press(key) -> None:
    global listener_last_keyboard_event
    try:
        listener_last_keyboard_event = time.time()
        # Shared privacy guard & single-source deduplication: never count keys during password entry or when Pet hook is live
        if pet_privacy_guard:
            if sse_bus.has_subscribers():
                sse_bus.publish("live_input", {"kind": "privacy_key"})
            return
        if sse_bus.has_subscribers():
            sse_bus.publish("live_input", {"kind": "key_down", "slot": _visual_key_slot(key)})
        if pet_source_active() or not _IS_TRACKER_LEADER:
            return
        # Never store actual printable characters in key_counts; map printable chars to sanitized bucket
        raw_name = getattr(key, "name", None)
        safe_bucket = raw_name if raw_name else ("char" if key_is_text(key) else "key")
        payload = {"keys": 1, "key_name": safe_bucket}
        if key == keyboard.Key.backspace:
            payload["backspace"] = 1
        elif key == keyboard.Key.delete:
            payload["delete_count"] = 1
        elif key == keyboard.Key.enter:
            payload["enter_count"] = 1
        elif key == keyboard.Key.space:
            payload["space_count"] = 1
        elif key_is_text(key):
            payload["text_chars"] = 1
        queue_input(**payload)
    except Exception:
        return


def on_release(key) -> None:
    try:
        if not pet_privacy_guard and sse_bus.has_subscribers():
            sse_bus.publish("live_input", {"kind": "key_up", "slot": _visual_key_slot(key)})
    except Exception:
        return


def on_click(x, y, button, pressed) -> None:
    global listener_last_mouse_event
    try:
        listener_last_mouse_event = time.time()
        btn_name = "left" if button == mouse.Button.left else ("right" if button == mouse.Button.right else "middle")
        if sse_bus.has_subscribers():
            sse_bus.publish("live_input", {"kind": "mouse_btn", "button": btn_name, "pressed": bool(pressed)})
        if not pressed or pet_source_active() or not _IS_TRACKER_LEADER:
            return
        if button == mouse.Button.left:
            queue_input(left_click=1)
        elif button == mouse.Button.right:
            queue_input(right_click=1)
        elif button == mouse.Button.middle:
            queue_input(middle_click=1)
    except Exception:
        return


def on_scroll(x, y, dx, dy) -> None:
    global listener_last_mouse_event
    try:
        listener_last_mouse_event = time.time()
        if sse_bus.has_subscribers():
            sse_bus.publish("live_input", {"kind": "wheel", "dy": round(float(dy), 2)})
        if pet_source_active() or not _IS_TRACKER_LEADER:
            return
        queue_input(scroll_events=1, scroll_distance_px=abs(dy) * 120)
    except Exception:
        return


def refresh_monitor_layout(force: bool = False) -> list[dict]:
    global monitor_layout, monitor_layout_signature, monitor_layout_ts, last_xy, last_move_ts, last_monitor_spec, last_monitor_index
    if not force and time.time() - monitor_layout_ts < 5:
        return monitor_layout
    monitors = enumerate_monitors_win32(win32api) if win32api is not None else []
    signature = tuple(
        sorted(
            (m["left"], m["top"], m["right"], m["bottom"], int(m.get("effective_dpi", 96)))
            for m in monitors
        )
    )
    if monitor_layout_signature and signature != monitor_layout_signature:
        last_xy = None
        last_move_ts = 0.0
        last_monitor_spec = None
        last_monitor_index = None
    monitor_layout = monitors
    monitor_layout_signature = signature
    monitor_layout_ts = time.time()
    return monitor_layout


def monitor_spec_at(x: int, y: int) -> dict | None:
    layout = refresh_monitor_layout()
    found = find_monitor_at(layout, x, y, edge_Grace_px=0)
    if found is not None:
        return found
    layout = refresh_monitor_layout(force=True)
    return find_monitor_at(layout, x, y, edge_Grace_px=4)


def monitor_at(x: int, y: int) -> tuple[int, int, int, int] | None:
    return monitor_rect_tuple(monitor_spec_at(x, y))


last_move_event_ts = 0.0


def on_move(x, y) -> None:
    global last_xy, last_move_ts, last_move_event_ts, _LIVE_MOUSE_SSE_TS, last_monitor_spec, last_monitor_index, listener_last_mouse_event
    try:
        now_ts = time.time()
        listener_last_mouse_event = now_ts
        xi, yi = int(x), int(y)
        cur_spec = monitor_spec_at(xi, yi)
        if sse_bus.has_subscribers() and (now_ts - _LIVE_MOUSE_SSE_TS) >= 0.032:
            _LIVE_MOUSE_SSE_TS = now_ts
            if cur_spec:
                mw = max(1.0, float(cur_spec["right"] - cur_spec["left"]))
                mh = max(1.0, float(cur_spec["bottom"] - cur_spec["top"]))
                nx = max(-1.0, min(1.0, ((xi - float(cur_spec["left"])) / mw) * 2.0 - 1.0))
                ny = max(-1.0, min(1.0, ((yi - float(cur_spec["top"])) / mh) * 2.0 - 1.0))
                mon_idx = int(cur_spec.get("index", 0))
            else:
                nx, ny, mon_idx = 0.0, 0.0, 0
            sse_bus.publish("live_input", {"kind": "mouse_move", "nx": round(nx, 3), "ny": round(ny, 3), "mon": mon_idx})
        if pet_source_active() or not _IS_TRACKER_LEADER:
            return
        current_monitor = monitor_rect_tuple(cur_spec)
        if last_xy is not None:
            prev_spec = last_monitor_spec
            if prev_spec is None and last_monitor_index is not None:
                l0, t0, r0, b0 = last_monitor_index
                prev_spec = normalize_monitor_spec({"left": l0, "top": t0, "right": r0, "bottom": b0})
            dist_px, dist_m, switched = calibrate_cursor_step(
                last_xy,
                prev_spec,
                last_move_ts,
                (xi, yi),
                cur_spec,
                now_ts,
            )
            payload: dict[str, int | float] = {}
            if dist_px > 0:
                payload["cursor_distance_px"] = dist_px
            if dist_m > 0:
                payload["cursor_distance_m"] = dist_m
            if switched > 0:
                payload["monitor_switches"] = switched
            if payload:
                count_evt = switched > 0 or (now_ts - last_move_event_ts) >= 0.35
                if count_evt:
                    last_move_event_ts = now_ts
                queue_input(count_event=count_evt, **payload)
        last_xy = (xi, yi)
        last_move_ts = now_ts
        last_monitor_spec = cur_spec
        last_monitor_index = current_monitor
    except Exception:
        return


def foreground_context() -> tuple[str, str]:
    # Transient classification only: name/title are never persisted.
    if win32gui and win32process:
        with suppress(Exception):
            hwnd = win32gui.GetForegroundWindow()
            _, pid = win32process.GetWindowThreadProcessId(hwnd)
            proc = psutil.Process(pid)
            return (proc.name() or "").lower(), win32gui.GetWindowText(hwnd) or ""
    return "", ""


def active_mood_override() -> str:
    if mood_override != "auto" and mood_override_until > time.time():
        return mood_override
    return "auto"


def _configured_keyword_list(setting_key: str, defaults: list[str]) -> list[str]:
    raw = setting_get(setting_key, "").strip()
    if not raw:
        return defaults
    custom = [x.strip().lower() for x in raw.replace("，", ",").split(",") if x.strip()]
    return list(dict.fromkeys([*defaults, *custom])) if setting_key == "slacking_keywords" else custom


def classify_activity(name: str, title: str, active: bool) -> str:
    ovr = active_mood_override()
    if ovr == "slacking":
        return "slacking"
    if ovr == "resting":
        return "idle"
    if ovr == "working":
        return "focus"
    mcp_live = mcp_agent_is_working()
    if not active and not mcp_live:
        return "idle"
    text = f"{name} {title}".lower()
    custom_work = _configured_keyword_list("work_keywords", [])
    if custom_work and any(k in text for k in custom_work):
        return "focus"
    if any(k in text for k in ["teams.exe", "zoom.exe", "slack.exe", "meeting"]):
        return "meeting"
    if mcp_live:
        return "ai_coding"
    if any(k in text for k in ["cursor.exe", "windsurf.exe", "claude.exe", "aider"]):
        return "ai_coding"
    slack_kws = _configured_keyword_list("slacking_keywords", DEFAULT_SLACKING_KEYWORDS)
    if any(k in text for k in slack_kws):
        return "slacking"
    if any(k in text for k in ["excel", "et.exe", "calc.exe", "libreoffice calc"]):
        return "excel"
    if any(k in text for k in ["powerpnt", "powerpoint", "wps演示", "wpp"]):
        return "ppt"
    if any(k in text for k in ["winword", "word", "wps", "writer", "libreoffice writer"]):
        return "document"
    if any(k in text for k in ["wechat", "weixin"]):
        now_t = time.time()
        if (last_key_press_ts == 0.0 or (now_t - last_key_press_ts) >= 30.0) and casual_scroll_streak >= 3:
            return "slacking"
        return "wechat"
    now_t = time.time()
    if (
        last_mouse_activity_ts > 0.0
        and (now_t - last_mouse_activity_ts) <= 18.0
        and (last_key_press_ts == 0.0 or (now_t - last_key_press_ts) >= 32.0)
        and casual_scroll_streak >= 4
    ):
        return "slacking"
    if any(k in text for k in ["chrome", "msedge", "firefox", "brave", "opera", "arc.exe"]):
        return "web"
    return "focus"


def ops_from_row(row) -> int:
    return int((row["keys"] or 0) + (row["left_click"] or 0) + (row["right_click"] or 0) + (row["middle_click"] or 0) + (row["scroll_events"] or 0))


def longest_focus_for_range(start_day: date, end_day: date) -> int:
    start_dt = datetime.combine(start_day, datetime.min.time())
    end_dt = datetime.combine(end_day + timedelta(days=1), datetime.min.time())
    start_bound = start_dt.isoformat(timespec="seconds")
    end_bound = end_dt.isoformat(timespec="seconds")
    conn = db()
    rows = conn.execute(
        "SELECT started_at, ended_at, active_seconds FROM focus_sessions WHERE started_at < ? AND (ended_at IS NULL OR ended_at >= ?)",
        (end_bound, start_bound),
    ).fetchall()
    conn.close()
    best = 0
    now_dt = datetime.now()
    for r in rows:
        raw_active = int(round(float(r["active_seconds"] or 0)))
        if raw_active <= 0:
            continue
        with suppress(Exception):
            s_dt = datetime.fromisoformat(str(r["started_at"]))
            e_dt = datetime.fromisoformat(str(r["ended_at"])) if r["ended_at"] else now_dt
            clipped_start = max(s_dt, start_dt)
            clipped_end = min(e_dt, end_dt)
            overlap = max(0, int(round((clipped_end - clipped_start).total_seconds())))
            raw_active = min(raw_active, overlap) if s_dt < start_dt or e_dt > end_dt else raw_active
        if raw_active > best:
            best = raw_active
    return best


def work_rhythm(total, longest_focus: int) -> int:
    active = min(float(total.get("active_seconds", 0)) / (8 * 3600), 1)
    ops = min(ops_from_row(total) / 60000, 1)
    focus = min(longest_focus / 7200, 1)
    return round(active * 40 + ops * 25 + focus * 35)


def range_bounds(kind: str) -> tuple[date, date]:
    end = date.today()
    if kind == "week":
        return end - timedelta(days=end.weekday()), end
    if kind == "month":
        return end.replace(day=1), end
    return end, end


def fetch_summary(start_day: date, end_day: date):
    conn = db()
    rows = conn.execute("SELECT * FROM daily WHERE day BETWEEN ? AND ? ORDER BY day", (start_day.isoformat(), end_day.isoformat())).fetchall()
    fields = [
        "keys", "text_chars", "backspace", "delete_count", "enter_count", "space_count",
        "left_click", "right_click", "middle_click", "scroll_events", "scroll_distance_px",
        "cursor_distance_px", "cursor_distance_m", "active_seconds", "idle_seconds", "activity_events", "monitor_switches",
    ]
    total = {k: 0 for k in fields}
    by_day = []
    for r in rows:
        d = dict(r)
        by_day.append(d)
        for k in fields:
            total[k] += d.get(k, 0) or 0
    conn.close()
    longest = longest_focus_for_range(start_day, end_day)
    rhythm = work_rhythm(total, longest)
    return total, by_day, longest, rhythm


def persist_slice(day: str, slice_key: str, category: str, dt: float, events: int = 0) -> None:
    with LOCK:
        conn = db()
        conn.execute(
            "INSERT INTO activity_slices(slice_start,category,seconds,events) VALUES(?,?,?,?) ON CONFLICT(slice_start,category) DO UPDATE SET seconds=seconds+excluded.seconds,events=events+excluded.events",
            (slice_key, category, int(round(dt)), events),
        )
        conn.execute(
            "INSERT INTO app_usage(day,category,seconds) VALUES(?,?,?) ON CONFLICT(day,category) DO UPDATE SET seconds=seconds+excluded.seconds",
            (day, category, dt),
        )
        conn.commit()
        conn.close()
        _bump_mutation_seq()


def _close_focus_session(
    session_id,
    session_started,
    session_active,
    session_last_active,
    session_events,
    categories,
    reason,
    ended_at_iso: str | None = None,
):
    if not session_id or not session_started:
        return
    end_dt = ended_at_iso or datetime.fromtimestamp(session_last_active or time.time()).isoformat(timespec="seconds")
    break_sec = 0 if ended_at_iso else max(0, round(time.time() - (session_last_active or time.time())))
    conn = db()
    conn.execute(
        "UPDATE focus_sessions SET ended_at=?,active_seconds=?,break_seconds=?,event_count=?,categories=?,ended_reason=? WHERE id=?",
        (end_dt, round(session_active), break_sec, session_events, ",".join(categories), reason, session_id),
    )
    # Award idempotent Focus Session XP (+10..+60 XP for >=5m session, +20 XP milestone for >=30m deep session)
    if session_active >= 300:
        sess_xp = max(10, min(60, int(round(float(session_active) / 180.0))))
        award_progress_event(conn, f"session:{session_id}:completed", "focus_session", sess_xp, end_dt)
        if session_active >= 1800:
            award_progress_event(conn, f"session:{session_id}:deep30m", "focus_session_milestone", 20, end_dt)
    conn.commit()
    conn.close()
    _bump_mutation_seq()


def recover_stale_sessions() -> None:
    """Close focus sessions left open by a crash or forced termination."""
    conn = db()
    now = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        "UPDATE focus_sessions SET ended_at=COALESCE(ended_at, ?), ended_reason=CASE WHEN ended_reason='' THEN 'recovered' ELSE ended_reason END WHERE ended_at IS NULL",
        (now,),
    )
    conn.commit()
    conn.close()
    _bump_mutation_seq()


def self_test() -> int:
    """Offline + hook smoke test used by the Windows release pipeline."""
    try:
        init_db(force=True)
        recover_stale_sessions()
        ensure_today()
        if not (WEB / "index.html").is_file():
            raise RuntimeError("web/index.html missing")
        if not (WEB / "assets").is_dir():
            raise RuntimeError("web/assets missing")
        paths = {getattr(route, "path", "") for route in api.routes}
        required_paths = {
            "/", "/api/dashboard", "/api/world", "/api/health", "/api/display-info",
            "/api/settings", "/api/growth", "/api/todos", "/api/forget-today",
            "/api/replay", "/api/export/csv", "/api/export/xlsx", "/api/equipment",
            "/api/events", "/api/pomodoro/status", "/api/pet/status",
        }
        missing = required_paths - paths
        if missing:
            raise RuntimeError("required API routes missing: " + ", ".join(sorted(missing)))
        html = (WEB / "index.html").read_text(encoding="utf-8")
        js = (WEB / "assets" / "app.js").read_text(encoding="utf-8")
        if 'data-view="growth"' not in html or 'id="view-growth"' not in html:
            raise RuntimeError("Growth UI navigation/view missing")
        import re
        html_ids = set(re.findall(r'id="([^"]+)"', html))
        js_ids = set(re.findall(r"\$\('([^']+)'\)", js))
        missing_dom = sorted(js_ids - html_ids)
        if missing_dom:
            raise RuntimeError("frontend DOM contract missing IDs: " + ", ".join(missing_dom))
        for view in ("home", "replay", "timeline", "stats", "growth", "settings"):
            if f'id="view-{view}"' not in html:
                raise RuntimeError("frontend view missing: " + view)
        seed_progression_catalog()
        conn = db()
        required_tables = {
            "progress_profile", "progress_events", "unlocks", "achievements",
            "equipment", "scenes", "pelicans", "outfits", "accessories", "decorations", "effects",
        }
        actual_tables = {r["name"] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if required_tables - actual_tables:
            conn.close()
            raise RuntimeError("P1 tables missing: " + ", ".join(sorted(required_tables - actual_tables)))
        conn.close()
        gp = growth_payload()
        if not {"profile", "collection", "equipment", "scenes", "pelicans", "unlock_catalog", "achievement_catalog"}.issubset(gp):
            raise RuntimeError("P1 growth payload incomplete")
        if set(gp["collection"]) != {"pelicans", "outfits", "accessories", "scenes", "decorations", "effects"}:
            raise RuntimeError("P1 collection categories incomplete")
        xp_before = gp["profile"]["xp"]
        xp_after = growth_payload()["profile"]["xp"]
        if xp_before != xp_after:
            raise RuntimeError("P1 progression is not idempotent")
        if not any(x["id"] == "office" and x["unlocked"] for x in gp["scenes"]):
            raise RuntimeError("default scene not unlocked")
        if not any(x["id"] == "classic" and x["unlocked"] for x in gp["pelicans"]):
            raise RuntimeError("default pelican not unlocked")
        equipment_by_slot = {x["slot"]: x for x in gp["equipment"] if not x["slot"].startswith("decoration:")}
        for slot, item_id in (("scene", "office"), ("pelican", "classic"), ("outfit", "default")):
            if equipment_by_slot.get(slot, {}).get("item_id") != item_id:
                raise RuntimeError("default equipment missing: " + slot)
        world = world_payload()
        required_world = {"scene", "selected_scene", "pelican", "outfit", "decorations", "display_count", "work_state", "pelican_state", "time_phase", "weather_enabled"}
        if not required_world.issubset(world):
            raise RuntimeError("world projection incomplete")

        info = display_info()
        if not isinstance(info.get("count"), int):
            raise RuntimeError("display detection returned invalid data")

        headless_mode = ("--headless" in sys.argv) or (keyboard is None or mouse is None)
        if not headless_mode:
            if not listeners_start():
                raise RuntimeError(f"input listeners failed to start: {listener_error}")
            time.sleep(0.35)
            if not listeners_healthy():
                raise RuntimeError(f"input listeners stopped immediately: {listener_error}")

        day = today_key()
        conn = db()
        before_row = conn.execute("SELECT * FROM daily WHERE day=?", (day,)).fetchone()
        if before_row is None:
            conn.close()
            raise RuntimeError("daily row missing")
        before = dict(before_row)
        conn.close()

        self_test_slice = "__self_test__"
        queue_input(keys=1, text_chars=1, cursor_distance_px=123.0, monitor_switches=1)
        persist_tracker_tick(day, self_test_slice, self_test_slice, 0.0, 1)
        conn = db()
        after = dict(conn.execute("SELECT * FROM daily WHERE day=?", (day,)).fetchone())
        expected = {"keys": 1, "text_chars": 1, "cursor_distance_px": 123.0, "activity_events": 1, "monitor_switches": 1}
        for key, delta in expected.items():
            if (after.get(key) or 0) != (before.get(key) or 0) + delta:
                raise RuntimeError("input pipeline persistence check failed: " + key)
        columns = [key for key in before if key != "day"]
        assignments = ", ".join("%s=?" % key for key in columns)
        conn.execute("UPDATE daily SET %s WHERE day=?" % assignments, [before[key] for key in columns] + [day])
        conn.commit()
        conn.close()

        before_pending = before
        original_db = db
        failure = {"armed": True}

        def fail_once_db():
            if failure["armed"]:
                failure["armed"] = False
                raise RuntimeError("self-test simulated database outage")
            return original_db()

        queue_input(keys=1)
        globals()["db"] = fail_once_db
        try:
            try:
                persist_tracker_tick(day, self_test_slice, self_test_slice, 0.0, 1)
            except RuntimeError:
                pass
            else:
                raise RuntimeError("pending recovery failure was not simulated")
        finally:
            globals()["db"] = original_db
        with pending_lock:
            if pending["keys"] != 1:
                raise RuntimeError("pending input was lost during database failure")
        persist_tracker_tick(day, self_test_slice, self_test_slice, 0.0, 1)
        with pending_lock:
            if pending["keys"] != 0:
                raise RuntimeError("pending input was not cleared after recovery")
        conn = db()
        conn.execute("DELETE FROM activity_slices WHERE slice_start=? AND category=?", (self_test_slice, self_test_slice))
        conn.execute("DELETE FROM app_usage WHERE day=? AND category=?", (day, self_test_slice))
        columns = [key for key in before_pending if key != "day"]
        assignments = ", ".join("%s=?" % key for key in columns)
        conn.execute("UPDATE daily SET %s WHERE day=?" % assignments, [before_pending[key] for key in columns] + [day])
        conn.commit()
        conn.close()

        conn = db()
        cur = conn.execute("INSERT INTO focus_sessions(started_at) VALUES(?)", ((datetime.now() - timedelta(hours=1)).isoformat(timespec="seconds"),))
        stale_id = cur.lastrowid
        conn.commit()
        conn.close()
        recover_stale_sessions()
        conn = db()
        stale = conn.execute("SELECT ended_at,ended_reason FROM focus_sessions WHERE id=?", (stale_id,)).fetchone()
        conn.execute("DELETE FROM focus_sessions WHERE id=?", (stale_id,))
        conn.commit()
        conn.close()
        if not stale or not stale["ended_at"] or stale["ended_reason"] != "recovered":
            raise RuntimeError("stale Session recovery failed")

        threading.Thread(target=tracker, daemon=True, name="self-test-tracker").start()
        run_server()
        if not wait_for_server():
            raise RuntimeError("local API server failed to start during self-test")
        import urllib.request

        def http_json(path, method="GET", body=None):
            req = urllib.request.Request(
                f"http://127.0.0.1:{PORT}{path}",
                data=(json.dumps(body).encode("utf-8") if body is not None else None),
                headers={"Content-Type": "application/json"},
                method=method,
            )
            with urllib.request.urlopen(req, timeout=3) as response:
                return response.status, json.loads(response.read().decode("utf-8"))

        status, health = http_json("/api/health")
        if status != 200 or health.get("database") is not True or health.get("tracker") is not True or (not headless_mode and (health.get("keyboard_listener") is not True or health.get("mouse_listener") is not True)):
            raise RuntimeError("HTTP health contract failed: " + json.dumps(health, ensure_ascii=False, sort_keys=True))
        for path in ("/api/dashboard?range=today", "/api/growth", "/api/world", "/api/display-info", "/api/settings", "/api/replay", "/api/pet/status", "/api/pet/fishing", "/api/pomodoro/status"):
            status, payload = http_json(path)
            if status != 200 or not isinstance(payload, dict):
                raise RuntimeError("HTTP API contract failed: " + path)

        conn = db()
        original_equipment = [dict(x) for x in conn.execute("SELECT * FROM equipment").fetchall()]
        conn.execute("INSERT OR REPLACE INTO scenes(id,name,required_level,base_id,weather,time_mode,monitor_mode) VALUES(?,?,?,?,?,?,?)", ("__self_test_locked__", "Self Test Locked", 999, "office", "clear", "auto", "auto"))
        conn.execute("INSERT OR REPLACE INTO decorations(id,name,required_level,slot) VALUES(?,?,?,?)", ("__self_test_dec_a__", "Self Test A", 1, "room"))
        conn.execute("INSERT OR REPLACE INTO decorations(id,name,required_level,slot) VALUES(?,?,?,?)", ("__self_test_dec_b__", "Self Test B", 1, "room"))
        conn.commit()
        conn.close()
        _bump_mutation_seq()
        try:
            import urllib.error

            def expect_http_error(path, expected_status, body):
                try:
                    http_json(path, "PATCH", body)
                except urllib.error.HTTPError as exc:
                    if exc.code != expected_status:
                        raise RuntimeError("unexpected equipment error status: " + str(exc.code))
                    return
                raise RuntimeError("expected equipment HTTP error was not raised")

            expect_http_error("/api/equipment", 404, {"slot": "scene", "item_id": "__self_test_missing__"})
            expect_http_error("/api/equipment", 403, {"slot": "scene", "item_id": "__self_test_locked__"})
            http_json("/api/equipment", "PATCH", {"slot": "decoration", "item_id": "__self_test_dec_a__"})
            http_json("/api/equipment", "PATCH", {"slot": "decoration", "item_id": "__self_test_dec_b__"})
            status, equip = http_json("/api/equipment", "PATCH", {"slot": "decoration", "item_id": "__self_test_dec_a__"})
            if status != 200 or not any(x["slot"] == "decoration:__self_test_dec_a__" for x in equip["equipment"]) or not any(x["slot"] == "decoration:__self_test_dec_b__" for x in equip["equipment"]):
                raise RuntimeError("multiple decoration equipment did not coexist")
        finally:
            conn = db()
            conn.execute("DELETE FROM equipment WHERE slot LIKE 'decoration:__self_test_%'")
            conn.execute("DELETE FROM scenes WHERE id='__self_test_locked__'")
            conn.execute("DELETE FROM decorations WHERE id IN ('__self_test_dec_a__','__self_test_dec_b__')")
            for row in original_equipment:
                conn.execute("INSERT INTO equipment(slot,item_type,item_id,updated_at) VALUES(?,?,?,?) ON CONFLICT(slot) DO UPDATE SET item_type=excluded.item_type,item_id=excluded.item_id,updated_at=excluded.updated_at", (row["slot"], row["item_type"], row["item_id"], row["updated_at"]))
            conn.commit()
            conn.close()
            _bump_mutation_seq()

        status, todo = http_json("/api/todos", "POST", {"title": "__self_test_todo__"})
        if status != 200 or "id" not in todo:
            raise RuntimeError("Todo create API failed")
        tid = todo["id"]
        try:
            xp0 = growth_payload()["profile"]["xp"]
            first = http_json(f"/api/todos/{tid}", "PATCH", {"done": True})[1]
            xp1 = growth_payload()["profile"]["xp"]
            if first.get("completion_count") != 1 or xp1 < xp0 + 20:
                raise RuntimeError("Todo first-completion reward failed")
            http_json(f"/api/todos/{tid}", "PATCH", {"done": True})
            xp2 = growth_payload()["profile"]["xp"]
            if xp2 != xp1:
                raise RuntimeError("Todo completion reward is not idempotent")
            http_json(f"/api/todos/{tid}", "PATCH", {"done": False})
            second = http_json(f"/api/todos/{tid}", "PATCH", {"done": True})[1]
            xp3 = growth_payload()["profile"]["xp"]
            if second.get("completion_count") != 2 or xp3 < xp2 + 20:
                raise RuntimeError("Todo re-completion reward failed")
        finally:
            with suppress(Exception):
                http_json(f"/api/todos/{tid}", "DELETE")
        print("Pelican Workbench self-test: PASS (DB + real hooks + display + HTTP API + frontend contract)")
        return 0
    except Exception as exc:
        print(f"Pelican Workbench self-test: FAIL: {exc}")
        return 1
    finally:
        listeners_suspend_for_pet()


def _handle_pomodoro_tick() -> None:
    event = pomodoro_timer.tick()
    if not event:
        return
    if event["finished_phase"] == "focus":
        now_ts = event["finished_at"]
        conn = db()
        try:
            award_progress_event(conn, f"pomodoro:completed:{event['total_completed']}:{now_ts}", "pomodoro", 45, now_ts)
            conn.execute("INSERT OR IGNORE INTO unlocks(item_type,item_id,unlocked_at) VALUES('decoration','pomodoro_clock',?)", (now_ts,))
            conn.execute("INSERT OR IGNORE INTO achievements(achievement_id,unlocked_at) VALUES('first_pomodoro',?)", (now_ts,))
            award_progress_event(conn, "achievement:first_pomodoro", "achievement", 45, now_ts)
            conn.commit()
            _bump_mutation_seq()
        finally:
            conn.close()
        sync_progression()
    sse_bus.publish("pomodoro", event["status"])


def _bring_window_to_front() -> None:
    if webview_window is not None:
        with suppress(Exception):
            webview_window.show()
            webview_window.restore()
            webview_window.bring_to_front()


def _list_tags() -> list[dict]:
    conn = db()
    try:
        rows = conn.execute(
            "SELECT id, text, color, group_name, pos_x, pos_y, tilt, done, created_at FROM sticky_tags ORDER BY done ASC, id DESC"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def _list_reminders() -> dict:
    now_dt = datetime.now()
    conn = db()
    try:
        fired_rows = conn.execute(
            "SELECT * FROM reminders WHERE status='fired' ORDER BY fired_at DESC, id DESC"
        ).fetchall()
        pending_rows = conn.execute(
            "SELECT * FROM reminders WHERE status='pending' ORDER BY remind_at ASC, id ASC"
        ).fetchall()
    finally:
        conn.close()
    pending_list = []
    for r in pending_rows:
        d = dict(r)
        try:
            rem_dt = datetime.fromisoformat(d["remind_at"])
            d["remaining_seconds"] = max(0, int((rem_dt - now_dt).total_seconds()))
        except Exception:
            d["remaining_seconds"] = 0
        pending_list.append(d)
    return {"fired": [dict(r) for r in fired_rows], "pending": pending_list}


def _check_due_reminders() -> list[dict]:
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn = db()
    due_items: list[dict] = []
    try:
        rows = conn.execute(
            "SELECT * FROM reminders WHERE status='pending' AND remind_at<=? ORDER BY remind_at ASC",
            (now_iso,),
        ).fetchall()
        if not rows:
            return []
        for r in rows:
            conn.execute(
                "UPDATE reminders SET status='fired', fired_at=? WHERE id=?",
                (now_iso, r["id"]),
            )
            item = dict(r)
            item["status"] = "fired"
            item["fired_at"] = now_iso
            due_items.append(item)
        conn.commit()
        _bump_mutation_seq()
    finally:
        conn.close()
    if due_items:
        _bring_window_to_front()
        for item in due_items:
            send_system_notification("⏰ 鹈鹕桌宠提醒时间到！", item["text"], tray_icon=tray_icon)
            sse_bus.publish("reminder_due", item)
    return due_items


def rollover_midnight_session(
    session_id: int | None,
    session_started: float | None,
    session_active: float,
    session_last_active: float | None,
    session_events: int,
    categories: list[str],
    cur_day: str | None = None,
) -> tuple[int | None, float | None, float, float | None, int, list[str], bool]:
    """Split an open Focus Session cleanly at local 00:00:00 so yesterday and today never bleed."""
    target_day = cur_day or today_key()
    if session_id is None or session_started is None:
        return session_id, session_started, session_active, session_last_active, session_events, categories, False
    started_day = datetime.fromtimestamp(session_started).date().isoformat()
    if started_day == target_day:
        return session_id, session_started, session_active, session_last_active, session_events, categories, False

    midnight_iso = f"{target_day}T00:00:00"
    midnight_epoch = datetime.fromisoformat(midnight_iso).timestamp()
    _close_focus_session(
        session_id,
        session_started,
        session_active,
        session_last_active,
        session_events,
        categories,
        "midnight_rollover",
        ended_at_iso=midnight_iso,
    )
    conn = db()
    cur = conn.execute("INSERT INTO focus_sessions(started_at) VALUES(?)", (midnight_iso,))
    new_id = cur.lastrowid
    conn.commit()
    conn.close()
    _bump_mutation_seq()
    return new_id, midnight_epoch, 0.0, midnight_epoch, 0, [], True


def tracker() -> None:
    global tracker_reset_seq
    prev = time.time()
    session_id = None
    session_started = None
    session_active = 0.0
    session_last_active = None
    session_last_db_sync = 0.0
    idle_accum = 0.0
    last_sse_push = 0.0
    last_seq = state["event_seq"]
    session_events = 0
    categories: list[str] = []
    local_reset_seq = tracker_reset_seq

    was_leader = False
    while not STOP.is_set():
        now = time.time()
        dt = min(now - prev, 5.0)
        if not _ensure_tracker_leader():
            if listener_refs:
                listeners_suspend_for_pet()
            was_leader = False
            _bump_mutation_seq()
            if now - last_sse_push >= 2.0:
                last_sse_push = now
                with suppress(Exception):
                    sse_bus.publish("pulse", {"active": False, "follower_synced": True})
            prev = now
            STOP.wait(TRACK_INTERVAL)
            continue
        if not was_leader:
            was_leader = True
            if not pet_source_active() and not listeners_healthy() and "--self-test" not in sys.argv:
                listeners_start()
        with suppress(Exception):
            _handle_pomodoro_tick()
        with suppress(Exception):
            _check_due_reminders()

        idle_limit = int(setting_get("idle_seconds", str(IDLE_SECONDS)))
        human_active = last_input_ts > 0 and (now - last_input_ts) <= idle_limit
        mcp_live = mcp_agent_is_working()
        active = human_active or mcp_live

        if local_reset_seq != tracker_reset_seq:
            session_id = None
            session_started = None
            session_active = 0.0
            session_last_active = None
            session_events = 0
            categories = []
            idle_accum = 0.0
            local_reset_seq = tracker_reset_seq

        name, title = foreground_context()
        category = classify_activity(name, title, active)
        with LOCK:
            current_seq = state["event_seq"]
        new_events = max(0, current_seq - last_seq)
        last_seq = current_seq
        time_field = "active_seconds" if active else "idle_seconds"

        # Low-footprint batching: coalesce pure idle ticks to once every 5s unless input events are pending
        if not active and new_events == 0:
            idle_accum += dt
            if idle_accum < 5.0 and not (session_id and session_last_active and now - session_last_active > FOCUS_BREAK_SECONDS):
                prev = now
                STOP.wait(TRACK_INTERVAL)
                continue
            step_dt = idle_accum
            idle_accum = 0.0
        else:
            step_dt = dt + idle_accum
            idle_accum = 0.0

        with pending_lock:
            elapsed_to_persist = step_dt + pending_time[time_field]
        try:
            slice_key = datetime.now().replace(second=0, microsecond=0).isoformat(timespec="minutes")
            persist_tracker_tick(today_key(), slice_key, category, elapsed_to_persist, new_events)
            with pending_lock:
                pending_time[time_field] = 0.0
        except Exception:
            with pending_lock:
                pending_time[time_field] += step_dt
            prev = now
            STOP.wait(TRACK_INTERVAL)
            continue

        try:
            active_credit = 0.0
            with pending_lock:
                active_credit = pending_time["active_seconds"]
            if active:
                eff_ts = last_input_ts if human_active else now
                cur_day_str = today_key()
                if session_id is not None and session_started is not None:
                    (
                        session_id,
                        session_started,
                        session_active,
                        session_last_active,
                        session_events,
                        categories,
                        rolled,
                    ) = rollover_midnight_session(
                        session_id,
                        session_started,
                        session_active,
                        session_last_active,
                        session_events,
                        categories,
                        cur_day=cur_day_str,
                    )
                    if rolled:
                        session_last_db_sync = 0.0
                if session_id is None:
                    conn = db()
                    cur = conn.execute("INSERT INTO focus_sessions(started_at) VALUES(?)", (datetime.fromtimestamp(eff_ts).isoformat(timespec="seconds"),))
                    session_id = cur.lastrowid
                    conn.commit()
                    conn.close()
                    session_started = eff_ts
                    session_active = 0.0
                    session_last_active = eff_ts
                    session_last_db_sync = 0.0
                    session_events = 0
                    categories = []
                session_active += elapsed_to_persist
                session_last_active = eff_ts
                session_events += new_events
                if category not in categories:
                    categories.append(category)
                if now - session_last_db_sync >= 5.0:
                    with suppress(Exception):
                        conn = db()
                        conn.execute(
                            "UPDATE focus_sessions SET active_seconds=?,event_count=?,categories=? WHERE id=? AND ended_at IS NULL",
                            (session_active, session_events, ",".join(categories), session_id),
                        )
                        conn.commit()
                        conn.close()
                        session_last_db_sync = now
            else:
                if session_id and session_last_active and now - session_last_active > FOCUS_BREAK_SECONDS:
                    session_active += active_credit
                    _close_focus_session(session_id, session_started, session_active, session_last_active, session_events, categories, "idle")
                    with pending_lock:
                        pending_time["active_seconds"] = 0.0
                    session_id = session_started = session_last_active = None
                    session_active = 0.0
                    session_events = 0
                    categories = []
        except Exception:
            prev = now
            STOP.wait(TRACK_INTERVAL)
            continue

        if active and (now - last_sse_push >= 5.0):
            last_sse_push = now
            sse_bus.publish("tracker_tick", {"category": category, "active": True, "event_seq": current_seq})

        prev = now
        STOP.wait(TRACK_INTERVAL)
    if session_id:
        _close_focus_session(session_id, session_started, session_active, session_last_active, session_events, categories, "shutdown")


def active_session() -> dict | None:
    conn = db()
    row = conn.execute("SELECT * FROM focus_sessions WHERE ended_at IS NULL ORDER BY id DESC LIMIT 1").fetchone()
    conn.close()
    if not row:
        return None
    item = dict(row)
    item["live_seconds"] = max(0, round(float(item.get("active_seconds") or 0)))
    return item


def progression_xp_from_events(conn) -> int:
    row = conn.execute("SELECT COALESCE(SUM(xp),0) AS xp FROM progress_events").fetchone()
    return int(row["xp"] or 0)


def award_progress_event(conn, event_key: str, event_type: str, xp: int, now: str) -> None:
    if xp > 0:
        conn.execute(
            "INSERT OR IGNORE INTO progress_events(event_key,event_type,xp,created_at) VALUES(?,?,?,?)",
            (event_key, event_type, int(xp), now),
        )


def sync_progression() -> dict:
    """Materialize Growth from durable work facts and idempotent progression events."""
    conn = db()
    row = conn.execute("SELECT total_active_seconds FROM progress_profile WHERE id=1").fetchone()
    daily_active = float(conn.execute("SELECT COALESCE(SUM(active_seconds),0) AS active FROM daily").fetchone()["active"] or 0)
    if row is None:
        conn.execute(
            "INSERT INTO progress_profile(id,xp,total_active_seconds,level,updated_at) VALUES(1,0,?,1,?)",
            (daily_active, datetime.now().isoformat(timespec="seconds")),
        )
        active = daily_active
    else:
        active = float(row["total_active_seconds"] or 0)
        if active <= 0 and daily_active > 0:
            active = daily_active
            conn.execute("UPDATE progress_profile SET total_active_seconds=? WHERE id=1", (active,))
    chars = int(conn.execute("SELECT COALESCE(SUM(text_chars),0) AS chars FROM daily").fetchone()["chars"] or 0)
    fishing_row = conn.execute("SELECT total_catches, total_fed, catches_json FROM pet_fishing WHERE id=1").fetchone()
    total_catches = int(fishing_row["total_catches"] or 0) if fishing_row else 0
    total_fed = int(fishing_row["total_fed"] or 0) if fishing_row else 0
    catches_dict = {}
    if fishing_row and fishing_row["catches_json"]:
        with suppress(Exception):
            catches_dict = json.loads(fishing_row["catches_json"]) or {}
    ai_coding_sec = float(
        conn.execute("SELECT COALESCE(SUM(seconds),0) AS s FROM app_usage WHERE category='ai_coding'").fetchone()["s"] or 0
    )
    pomo_done = max(
        int(pomodoro_timer.status().get("total_completed", 0)),
        int(conn.execute("SELECT COUNT(*) AS c FROM progress_events WHERE event_type='pomodoro'").fetchone()["c"] or 0),
    )
    todos_done_total = int(
        conn.execute("SELECT COALESCE(SUM(completion_count),0) AS c FROM todos").fetchone()["c"] or 0
    )
    now = datetime.now().isoformat(timespec="seconds")

    for r in conn.execute("SELECT id,completed_at,completion_count FROM todos WHERE done=1 AND completed_at IS NOT NULL AND completion_count>0").fetchall():
        award_progress_event(conn, "todo:%s:completed:%s" % (r["id"], r["completion_count"]), "todo", 20, r["completed_at"] or now)

    streak = streak_days()
    mon_count = len(refresh_monitor_layout())
    has_rare = any(k in catches_dict for k in RARE_CATCH_UNLOCKS)
    cur_unlock_count = int(conn.execute("SELECT COUNT(*) AS c FROM unlocks").fetchone()["c"] or 0)
    for ach in ACHIEVEMENT_CATALOG:
        aid = ach["id"]
        ready = (
            (aid == "first_session" and active >= 60)
            or (aid == "ten_hours" and active >= 36000)
            or (aid == "hundred_hours" and active >= 360000)
            or (aid == "multi_monitor" and mon_count >= 2)
            or (aid == "seven_day_streak" and streak >= 7)
            or (aid == "first_catch" and total_catches >= 1)
            or (aid == "master_angler" and (total_catches >= 15 or has_rare))
            or (aid == "pouch_gourmet" and total_fed >= 5)
            or (aid == "first_pomodoro" and pomo_done >= 1)
            or (aid == "ai_pair_coder" and ai_coding_sec >= 300)
            or (aid == "todo_finisher" and todos_done_total >= 5)
            or (aid == "collector_legend" and cur_unlock_count >= 20)
        )
        if ready:
            conn.execute("INSERT OR IGNORE INTO achievements(achievement_id,unlocked_at) VALUES(?,?)", (aid, now))
            award_progress_event(conn, "achievement:" + aid, "achievement", ach["xp"], now)

    xp = int(active / 60.0) + progression_xp_from_events(conn)
    level = level_for_xp(xp, max_level=MAX_LEVEL)
    conn.execute(
        """INSERT INTO progress_profile(id,xp,total_active_seconds,level,updated_at)
           VALUES(1,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET
             xp=excluded.xp,
             total_active_seconds=excluded.total_active_seconds,
             level=excluded.level,
             updated_at=excluded.updated_at""",
        (xp, active, level, now),
    )
    for item in UNLOCK_CATALOG:
        if level >= item["required_level"]:
            conn.execute(
                "INSERT OR IGNORE INTO unlocks(item_type,item_id,unlocked_at) VALUES(?,?,?)",
                (item["item_type"], item["item_id"], now),
            )
    final_unlock_count = int(conn.execute("SELECT COUNT(*) AS c FROM unlocks").fetchone()["c"] or 0)
    if final_unlock_count >= 20:
        conn.execute("INSERT OR IGNORE INTO achievements(achievement_id,unlocked_at) VALUES('collector_legend',?)", (now,))
        collector_xp = next((a["xp"] for a in ACHIEVEMENT_CATALOG if a["id"] == "collector_legend"), 120)
        award_progress_event(conn, "achievement:collector_legend", "achievement", collector_xp, now)
        xp = int(active / 60.0) + progression_xp_from_events(conn)
        level = level_for_xp(xp, max_level=MAX_LEVEL)
        conn.execute("UPDATE progress_profile SET xp=?, level=?, updated_at=? WHERE id=1", (xp, level, now))
    conn.commit()
    unlock_rows = conn.execute("SELECT item_type,item_id,unlocked_at FROM unlocks ORDER BY unlocked_at,item_type,item_id").fetchall()
    achievement_rows = conn.execute("SELECT achievement_id,unlocked_at FROM achievements ORDER BY unlocked_at,achievement_id").fetchall()
    conn.close()
    return {
        "xp": xp,
        "level": level,
        "active_hours": round(active / 3600.0, 2),
        "text_chars": chars,
        "unlocks": [dict(x) for x in unlock_rows],
        "achievements": [dict(x) for x in achievement_rows],
    }


def lifetime_stats() -> dict:
    p = sync_progression()
    return {
        "active_hours": p["active_hours"],
        "text_chars": p["text_chars"],
        "level": p["level"],
        "xp": p["xp"],
        "unlocked": [x["item_id"] for x in p["unlocks"]],
    }


def growth_payload() -> dict:
    global _growth_cache
    target = _sync_cache_db_path()
    now_mono = time.monotonic()
    if _growth_cache is not None:
        c_path, c_seq, c_ts, c_val = _growth_cache
        if c_path == target and c_seq == _db_mutation_seq and (now_mono - c_ts) < 2.0:
            return c_val

    seed_progression_catalog()
    p = sync_progression()
    conn = db()
    tables = {
        "scenes": "scenes",
        "pelicans": "pelicans",
        "outfits": "outfits",
        "accessories": "accessories",
        "decorations": "decorations",
        "effects": "effects",
    }
    rows = {k: [dict(x) for x in conn.execute("SELECT * FROM " + v + " ORDER BY required_level,id").fetchall()] for k, v in tables.items()}
    equipment = [dict(x) for x in conn.execute("SELECT * FROM equipment ORDER BY slot").fetchall()]
    conn.close()
    unlocked = {(x["item_type"], x["item_id"]) for x in p["unlocks"]}

    def decorate(items, kind):
        return [{**x, "unlocked": (kind, x["id"]) in unlocked or x["required_level"] <= 1} for x in items]

    xp = p["xp"]
    level = p["level"]
    start = (level - 1) * 600
    nxt = level * 600 if level < MAX_LEVEL else start
    into = max(0, xp - start)
    result = {
        "profile": {
            "xp": xp,
            "level": level,
            "max_level": MAX_LEVEL,
            "active_hours": p["active_hours"],
            "level_xp_start": start,
            "next_level_xp": nxt,
            "xp_into_level": into,
            "xp_to_next_level": max(0, nxt - xp),
            "progress_pct": 100 if level >= MAX_LEVEL else round(min(1, into / max(1, nxt - start)) * 100, 1),
        },
        "unlocks": p["unlocks"],
        "achievements": p["achievements"],
        "unlock_catalog": [{**x, "unlocked": (x["item_type"], x["item_id"]) in unlocked} for x in UNLOCK_CATALOG],
        "achievement_catalog": [{**x, "unlocked": x["id"] in {a["achievement_id"] for a in p["achievements"]}} for x in ACHIEVEMENT_CATALOG],
        "collection": {
            "pelicans": decorate(rows["pelicans"], "pelican"),
            "outfits": decorate(rows["outfits"], "outfit"),
            "accessories": decorate(rows["accessories"], "accessory"),
            "scenes": decorate(rows["scenes"], "scene"),
            "decorations": decorate(rows["decorations"], "decoration"),
            "effects": decorate(rows["effects"], "effect"),
        },
        "scenes": decorate(rows["scenes"], "scene"),
        "pelicans": decorate(rows["pelicans"], "pelican"),
        "equipment": equipment,
    }
    _growth_cache = (target, _db_mutation_seq, now_mono, result)
    return result


def seed_progression_catalog() -> None:
    conn = db()
    now = datetime.now().isoformat(timespec="seconds")
    conn.executemany(
        """INSERT INTO scenes(id,name,required_level,base_id,weather,time_mode,monitor_mode)
           VALUES(?,?,?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, required_level=excluded.required_level,
             base_id=excluded.base_id, weather=excluded.weather,
             time_mode=excluded.time_mode, monitor_mode=excluded.monitor_mode""",
        SCENE_SEEDS,
    )
    conn.executemany(
        """INSERT INTO pelicans(id,name,required_level,body_id,outfit_id)
           VALUES(?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, required_level=excluded.required_level,
             body_id=excluded.body_id, outfit_id=excluded.outfit_id""",
        PELICAN_SEEDS,
    )
    conn.executemany(
        """INSERT INTO outfits(id,name,required_level,pelican_id)
           VALUES(?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, required_level=excluded.required_level,
             pelican_id=excluded.pelican_id""",
        OUTFIT_SEEDS,
    )
    conn.executemany(
        """INSERT INTO accessories(id,name,required_level)
           VALUES(?,?,?)
           ON CONFLICT(id) DO UPDATE SET name=excluded.name, required_level=excluded.required_level""",
        ACCESSORY_SEEDS,
    )
    conn.executemany(
        """INSERT INTO decorations(id,name,required_level,slot)
           VALUES(?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, required_level=excluded.required_level, slot=excluded.slot""",
        DECORATION_SEEDS,
    )
    conn.executemany(
        """INSERT INTO effects(id,name,required_level)
           VALUES(?,?,?)
           ON CONFLICT(id) DO UPDATE SET name=excluded.name, required_level=excluded.required_level""",
        EFFECT_SEEDS,
    )
    for slot, item_type, item_id in [("scene", "scene", "office"), ("pelican", "pelican", "classic"), ("outfit", "outfit", "default")]:
        conn.execute("INSERT OR IGNORE INTO equipment(slot,item_type,item_id,updated_at) VALUES(?,?,?,?)", (slot, item_type, item_id, now))
    conn.commit()
    conn.close()


def streak_days() -> int:
    conn = db()
    rows = conn.execute("SELECT day,active_seconds FROM daily WHERE active_seconds>60 ORDER BY day DESC LIMIT 60").fetchall()
    conn.close()
    streak = 0
    cursor = date.today()
    days = {date.fromisoformat(r["day"]): r["active_seconds"] for r in rows}
    while cursor in days:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


OUTFIT_TO_SKIN_MAP: dict[str, str] = {
    "coffee_outfit": "coffee_pelican",
    "rain_poncho": "raincoat_pelican",
    "explorer_vest": "explorer_pelican",
    "scholar_cardigan": "scholar_pelican",
    "captain_coat": "captain_pelican",
    "starlight_hoodie": "starlight_pelican",
    "champion_hoodie": "champion_pelican",
}


def world_payload() -> dict:
    """Return the normalized, data-driven work-world projection consumed by UI."""
    g = growth_payload()
    eq = {x["slot"]: x["item_id"] for x in g["equipment"]}
    displays = display_info()
    unlocked = {(x["item_type"], x["item_id"]) for x in g["unlocks"]}

    selected_scene = eq.get("scene", "office")
    effective_scene = selected_scene
    if selected_scene == "office" and displays["count"] >= 2 and ("scene", "dual_monitor_office") in unlocked:
        effective_scene = "dual_monitor_office"
    scene_meta = next((s for s in g.get("scenes", []) if s["id"] == effective_scene), None)
    scene_weather = str(scene_meta.get("weather") or "clear") if scene_meta else "clear"

    selected_pelican = eq.get("pelican", "classic")
    selected_outfit = eq.get("outfit", "default")
    visual_pelican_skin = OUTFIT_TO_SKIN_MAP.get(selected_outfit, selected_pelican)

    now = datetime.now()
    now_epoch = time.time()
    hour = now.hour
    if effective_scene == "aurora_night_office":
        time_phase = "night"
    elif effective_scene == "sunset_office":
        time_phase = "dusk"
    elif effective_scene == "misty_harbor_office":
        time_phase = "morning"
    elif effective_scene == "snowy_chalet_office":
        time_phase = "day"
    elif hour >= 19 or hour < 6:
        time_phase = "night"
    elif hour >= 17:
        time_phase = "dusk"
    elif hour < 9:
        time_phase = "morning"
    else:
        time_phase = "day"

    idle_seconds = int(setting_get("idle_seconds", str(IDLE_SECONDS)))
    since_last_input = (now_epoch - last_input_ts) if last_input_ts > 0 else 999999.0
    recent_input = (last_input_ts > 0 and since_last_input <= idle_seconds) or mcp_agent_is_working()
    pomo = pomodoro_timer.status()
    cur_sess = active_session()
    cur_sess_sec = float(cur_sess.get("live_seconds") or 0.0) if cur_sess else 0.0
    active = bool(cur_sess) or (pomo["active"] and pomo["phase"] == "focus")
    if pomo["active"] and pomo["phase"] == "break":
        work_state = "resting"
    elif active:
        work_state = "working"
    elif recent_input:
        work_state = "active"
    else:
        work_state = "resting"

    weather_enabled = setting_get("weather_enabled", "1") != "0"
    weather_city = setting_get("weather_city", "").strip()
    desktop_pet = setting_get("desktop_pet", "1") != "0"
    window_on_top = setting_get("window_on_top", "0") == "1"
    ui_mode = setting_get("ui_mode", DEFAULT_UI_MODE)
    daily_active = float(fetch_summary(date.today(), date.today())[0].get("active_seconds", 0))
    slacking_today = 0.0
    recent_todo = False
    recent_fish_joy = False
    recent_coffee_pause = False
    fired_reminders: list[dict] = []
    latest_slice_cat = ""
    with suppress(Exception):
        conn = db()
        iso_90s = (now - timedelta(seconds=90)).isoformat(timespec="seconds")
        iso_5m = (now - timedelta(minutes=5)).isoformat(timespec="seconds")
        recent_todo = conn.execute(
            "SELECT 1 FROM todos WHERE done=1 AND completed_at>=? LIMIT 1",
            (iso_90s,),
        ).fetchone() is not None
        recent_fish_joy = conn.execute(
            "SELECT 1 FROM progress_events WHERE event_type IN ('pet_fishing_catch','pet_pelican_feed','pomodoro') AND created_at>=? LIMIT 1",
            (iso_90s,),
        ).fetchone() is not None
        recent_coffee_pause = conn.execute(
            "SELECT 1 FROM focus_sessions WHERE ended_at IS NOT NULL AND ended_at>=? AND active_seconds>=600 LIMIT 1",
            (iso_5m,),
        ).fetchone() is not None
        sl_row = conn.execute(
            "SELECT COALESCE(seconds, 0) AS s FROM app_usage WHERE day=? AND category='slacking'",
            (today_key(),),
        ).fetchone()
        if sl_row:
            slacking_today = float(sl_row["s"] or 0.0)
        latest_row = conn.execute(
            "SELECT category FROM activity_slices WHERE slice_start >= ? ORDER BY slice_start DESC LIMIT 1",
            (today_key(),),
        ).fetchone()
        if latest_row:
            latest_slice_cat = str(latest_row["category"] or "")
        fired_reminders = [
            dict(r) for r in conn.execute("SELECT * FROM reminders WHERE status='fired' ORDER BY fired_at DESC, id DESC").fetchall()
        ]
        conn.close()

    ovr = active_mood_override()
    is_slacking_now = (
        ovr == "slacking"
        or (
            ovr == "auto"
            and recent_input
            and (
                latest_slice_cat == "slacking"
                or (
                    last_mouse_activity_ts > 0.0
                    and (now_epoch - last_mouse_activity_ts) <= 18.0
                    and (last_key_press_ts == 0.0 or (now_epoch - last_key_press_ts) >= 32.0)
                    and casual_scroll_streak >= 4
                )
            )
        )
    )
    if ovr in {"resting", "sleepy", "coffee"}:
        work_state = "resting"
    elif ovr in {"working", "focused", "thinking"}:
        work_state = "working"
    elif is_slacking_now:
        work_state = "slacking"

    thinking_pause = (
        active
        and last_input_ts > 0.0
        and 18.0 <= since_last_input <= idle_seconds
        and latest_slice_cat in {"ai_coding", "document", "excel", "ppt", "web"}
    )

    if fired_reminders:
        pelican_state = "reminder_alert"
    elif ovr != "auto":
        pelican_state = ovr
    elif recent_todo:
        pelican_state = "celebrating"
    elif pomo["active"] and pomo["phase"] == "break":
        pelican_state = "coffee" if (8 <= hour <= 18 or effective_scene == "rainy_cafe_office") else "resting"
    elif is_slacking_now:
        pelican_state = "slacking"
    elif active and daily_active >= 4 * 3600:
        pelican_state = "tired"
    elif active and recent_fish_joy:
        pelican_state = "happy"
    elif active and 0.0 < daily_active <= 75.0 and recent_input:
        pelican_state = "greeting"
    elif thinking_pause:
        pelican_state = "thinking"
    elif active and ((pomo["active"] and pomo["phase"] == "focus") or cur_sess_sec >= 900.0):
        pelican_state = "focused"
    elif active:
        pelican_state = "working"
    elif recent_input:
        pelican_state = "focused"
    elif hour >= 23 or hour < 6:
        pelican_state = "sleepy"
    elif recent_coffee_pause or (visual_pelican_skin == "coffee_pelican" and 8 <= hour <= 18):
        pelican_state = "coffee"
    else:
        pelican_state = "resting"
    return {
        "scene": effective_scene,
        "selected_scene": selected_scene,
        "pelican": selected_pelican,
        "outfit": selected_outfit,
        "visual_pelican_skin": visual_pelican_skin,
        "accessory": eq.get("accessory"),
        "decorations": [x["item_id"] for x in g["equipment"] if x["item_type"] == "decoration"],
        "effect": eq.get("effect"),
        "display_count": displays["count"],
        "current_monitor_index": displays.get("current_monitor_index"),
        "work_state": work_state,
        "pelican_state": pelican_state,
        "mood_override": ovr,
        "slacking_seconds_today": round(slacking_today),
        "fired_reminders": fired_reminders,
        "window_on_top": window_on_top,
        "ui_mode": ui_mode,
        "time_phase": time_phase,
        "scene_weather": scene_weather,
        "weather_enabled": weather_enabled,
        "weather_city": weather_city,
        "weather_source": "local_visual" if weather_enabled else "disabled",
        "desktop_pet": desktop_pet,
        "pomodoro": pomo,
        "ai_coding_active": mcp_agent_is_working(),
    }


def api_payload(kind: str = "today") -> dict:
    start, end = range_bounds(kind)
    total, by_day, longest, rhythm = fetch_summary(start, end)
    start_ts = start.isoformat()
    end_ts_excl = (end + timedelta(days=1)).isoformat()
    conn = db()
    timeline = conn.execute(
        "SELECT slice_start,category,seconds,events FROM activity_slices WHERE slice_start >= ? AND slice_start < ? ORDER BY slice_start",
        (start_ts, end_ts_excl),
    ).fetchall()
    apps = conn.execute(
        "SELECT category,COALESCE(SUM(seconds),0) AS seconds FROM app_usage WHERE day BETWEEN ? AND ? GROUP BY category ORDER BY seconds DESC",
        (start.isoformat(), end.isoformat()),
    ).fetchall()
    sessions = conn.execute(
        "SELECT id,started_at,ended_at,active_seconds,categories,ended_reason FROM focus_sessions WHERE started_at < ? AND (ended_at IS NULL OR ended_at >= ?) ORDER BY started_at DESC",
        (end_ts_excl + "T00:00:00", start_ts + "T00:00:00"),
    ).fetchall()
    todos = conn.execute("SELECT id,title,done,created_at,completed_at FROM todos ORDER BY done ASC,id DESC").fetchall()
    conn.close()
    _check_due_reminders()
    world = world_payload()
    return {
        "version": VERSION,
        "range": kind,
        "summary": total,
        "display": display_info(),
        "days": by_day,
        "longest_focus_seconds": longest,
        "rhythm": rhythm,
        "timeline": [dict(x) for x in timeline],
        "apps": [dict(x) for x in apps],
        "sessions": [dict(x) for x in sessions],
        "active_session": active_session(),
        "todos": [dict(x) for x in todos],
        "tags": _list_tags(),
        "reminders": _list_reminders(),
        "lifetime": lifetime_stats(),
        "streak": streak_days(),
        "world": world,
        "pomodoro": world["pomodoro"],
        "privacy": {
            "stores_actual_input": False,
            "stores_window_titles": False,
            "stores_urls": False,
            "local_only": setting_get("weather_enabled", "1") == "0",
            "weather_external": setting_get("weather_enabled", "1") != "0",
            "weather_provider": "Open-Meteo",
        },
    }


def startup_enabled() -> bool:
    if not winreg:
        return False
    with suppress(Exception):
        key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Run", 0, winreg.KEY_READ)
        val, _ = winreg.QueryValueEx(key, STARTUP_REG_NAME)
        winreg.CloseKey(key)
        return bool(val)
    return False


def app_launch_command() -> str:
    exe = Path(sys.executable)
    entry_script = (BASE / "app.py").resolve()
    if exe.name.lower().startswith("python"):
        return f'"{exe}" "{entry_script}" --tray'
    return f'"{exe}" --tray'


def set_startup(enabled: bool) -> bool:
    if not winreg:
        return False
    key = winreg.CreateKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Run")
    if enabled:
        winreg.SetValueEx(key, STARTUP_REG_NAME, 0, winreg.REG_SZ, app_launch_command())
    else:
        with suppress(FileNotFoundError):
            winreg.DeleteValue(key, STARTUP_REG_NAME)
    winreg.CloseKey(key)
    return startup_enabled()


def make_tray_image():
    tray_png = WEB / "assets" / "tray_icon.png"
    if Image is not None and tray_png.is_file():
        with suppress(Exception):
            return Image.open(tray_png).convert("RGBA").resize((64, 64))
    if Image is None:
        return None
    im = Image.new("RGBA", (64, 64), (24, 43, 63, 255))
    d = ImageDraw.Draw(im)
    d.ellipse((8, 10, 48, 53), fill=(248, 248, 241), outline=(117, 157, 179), width=2)
    d.polygon([(34, 27), (60, 34), (36, 43)], fill=(241, 155, 31))
    d.ellipse((25, 20, 29, 24), fill=(28, 44, 54))
    d.arc((12, 28, 38, 53), 20, 140, fill=(206, 218, 224), width=3)
    return im


def run_server() -> int:
    global PORT
    preferred = 0 if "--self-test" in sys.argv else 8765
    sock = socket.socket()
    try:
        sock.bind(("127.0.0.1", preferred))
    except OSError:
        sock.bind(("127.0.0.1", 0))
    PORT = sock.getsockname()[1]
    sock.close()
    port_payload = json.dumps({"port": PORT, "url": f"http://127.0.0.1:{PORT}", "pid": os.getpid(), "app": APP_INSTANCE_ID})
    with suppress(Exception):
        (DATA_DIR / "workbench_port.json").write_text(port_payload, encoding="utf-8")
    with suppress(Exception):
        (DATA_DIR / f"instance_{APP_INSTANCE_ID}.json").write_text(port_payload, encoding="utf-8")
    threading.Thread(
        target=uvicorn.run,
        kwargs={"app": api, "host": "127.0.0.1", "port": PORT, "log_level": "warning"},
        daemon=True,
    ).start()
    return PORT


def wait_for_server(timeout: float = 5.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        with suppress(Exception):
            sock = socket.create_connection(("127.0.0.1", PORT), timeout=0.25)
            sock.close()
            return True
        time.sleep(0.05)
    return False


def _resolve_startup_mode() -> str:
    for idx, arg in enumerate(sys.argv):
        if arg == "--lite":
            return "lite"
        if arg == "--mini":
            return "mini"
        if arg == "--mode" and idx + 1 < len(sys.argv):
            cand = sys.argv[idx + 1].strip().lower()
            if cand in {"workbench", "lite", "mini"}:
                return cand
    saved = setting_get("ui_mode", DEFAULT_UI_MODE).strip().lower()
    return saved if saved in {"workbench", "lite", "mini"} else "workbench"


def _get_winforms_browser_form():
    if webview_window is None:
        return None
    native = getattr(webview_window, "native", None)
    if native is not None:
        return native
    with suppress(Exception):
        from webview.platforms.winforms import BrowserView
        uid = getattr(webview_window, "uid", None)
        if uid and uid in BrowserView.instances:
            return BrowserView.instances[uid]
    return None


def _run_on_winforms_ui(callback) -> bool:
    form = _get_winforms_browser_form()
    if form is None:
        return False
    try:
        if getattr(form, "InvokeRequired", False):
            from System import Func, Type
            form.Invoke(Func[Type](lambda: (callback(form), None)[1]))
        else:
            callback(form)
        return True
    except Exception:
        return False


def _set_webview_frameless(enabled: bool) -> None:
    if os.name != "nt" or webview_window is None:
        return

    def _apply(form) -> None:
        import ctypes
        import System.Windows.Forms as WinForms

        form.FormBorderStyle = (
            getattr(WinForms.FormBorderStyle, "None")
            if enabled
            else WinForms.FormBorderStyle.Sizable
        )
        with suppress(Exception):
            hwnd = int(form.Handle.ToInt64())
            # DWMWA_WINDOW_CORNER_PREFERENCE (33) -> DWMWCP_ROUND (2) for crisp Win11 rounded corners
            pref = ctypes.c_int(2)
            ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, 33, ctypes.byref(pref), ctypes.sizeof(pref))

    _run_on_winforms_ui(_apply)


def _start_native_window_drag() -> bool:
    if os.name != "nt" or webview_window is None:
        return False

    def _drag(form) -> None:
        import ctypes
        hwnd = int(form.Handle.ToInt64())
        ctypes.windll.user32.ReleaseCapture()
        # WM_NCLBUTTONDOWN (0x00A1), HTCAPTION (2) -> native 144Hz DWM drag across multi-DPI monitors
        ctypes.windll.user32.SendMessageW(hwnd, 0x00A1, 2, 0)

    return _run_on_winforms_ui(_drag)


def _apply_webview_geometry(mode: str) -> None:
    if webview_window is None:
        return
    with suppress(Exception):
        if mode == "mini":
            _set_webview_frameless(True)
            webview_window.resize(420, 350)
            webview_window.on_top = True
            displays = display_info().get("monitors") or []
            if displays:
                m0 = displays[0]
                webview_window.move(int(m0["right"]) - 442, int(m0["bottom"]) - 396)
        elif mode == "lite":
            _set_webview_frameless(False)
            webview_window.resize(980, 620)
            webview_window.on_top = setting_get("window_on_top", "0") == "1"
        else:
            _set_webview_frameless(False)
            webview_window.resize(1460, 920)
            webview_window.on_top = False


def open_ui(initial_mode: str | None = None) -> bool:
    global webview_window
    mode = initial_mode or _resolve_startup_mode()
    path = "/mini" if mode == "mini" else ("/lite" if mode == "lite" else "/")
    url = f"http://127.0.0.1:{PORT}{path}"
    if webview:
        if webview_window:
            with suppress(Exception):
                webview_window.load_url(url)
                _apply_webview_geometry(mode)
                webview_window.show()
                webview_window.restore()
                webview_window.bring_to_front()
            return False
        try:
            win_w, win_h = (420, 350) if mode == "mini" else ((980, 620) if mode == "lite" else (1460, 920))
            pin_top = True if mode == "mini" else (setting_get("window_on_top", "0") == "1")
            webview_window = webview.create_window(
                "鹈鹕办公桌宠" if mode in {"lite", "mini"} else "鹈鹕工作台",
                url,
                width=win_w,
                height=win_h,
                min_size=(240, 260),
                on_top=pin_top,
                frameless=(mode == "mini"),
                easy_drag=(mode == "mini"),
                background_color="#13293a" if mode in {"lite", "mini"} else "#eef4f8",
            )

            def on_shown():
                if mode == "mini":
                    _set_webview_frameless(True)

            def on_closing():
                if STOP.is_set():
                    return True
                with suppress(Exception):
                    webview_window.hide()
                return False

            webview_window.events.shown += on_shown
            webview_window.events.closing += on_closing
            webview.start(gui="edgechromium", debug=False)
            return True
        except Exception:
            logger.exception("pywebview native window failed to start; falling back to system browser")
            with suppress(Exception):
                webbrowser.open(url)
            return False
    webbrowser.open(url)
    return False


def start_tray() -> None:
    global tray_icon
    if not pystray:
        return

    def quit_app(icon, item):
        STOP.set()
        # Synchronously unhook WH_MOUSE_LL / WH_KEYBOARD_LL (<1ms) BEFORE UI/CLR/PyInstaller teardown
        # so Windows win32k never stalls mouse movement via LowLevelHooksTimeout during process exit.
        listeners_suspend_for_pet(join_timeout=0.5)
        with suppress(Exception):
            icon.visible = False
        with suppress(Exception):
            if webview_window:
                webview_window.destroy()
        with suppress(Exception):
            icon.stop()

    def switch_mode(mode: str):
        setting_set("ui_mode", mode)
        if webview_window:
            open_ui(mode)
        else:
            threading.Thread(target=open_ui, args=(mode,), daemon=True, name="ui-request").start()

    menu = pystray.Menu(
        pystray.MenuItem("打开完整工作台", lambda icon, item: switch_mode("workbench"), default=DEFAULT_UI_MODE == "workbench"),
        pystray.MenuItem("打开精简办公桌宠", lambda icon, item: switch_mode("lite"), default=DEFAULT_UI_MODE == "lite"),
        pystray.MenuItem("切换角落迷你桌宠", lambda icon, item: switch_mode("mini")),
        pystray.MenuItem("开机启动", lambda icon, item: set_startup(not startup_enabled())),
        pystray.MenuItem("退出程序", quit_app),
    )
    tray_icon = pystray.Icon("PelicanWorkbench", make_tray_image(), "鹈鹕工作台 · 办公桌宠", menu)
    tray_icon.run()


def set_windows_dpi_awareness() -> None:
    if os.name != "nt":
        return
    with suppress(Exception):
        import ctypes
        if ctypes.windll.shcore.SetProcessDpiAwareness(2) == 0:
            return
    with suppress(Exception):
        import ctypes
        ctypes.windll.user32.SetProcessDPIAware()


def listeners_suspend_for_pet(join_timeout: float = 0.4) -> None:
    """Synchronously stop & unhook WH_MOUSE_LL / WH_KEYBOARD_LL so Windows never stalls cursor input."""
    global listener_refs
    with listener_restart_lock:
        active = list(listener_refs)
        listener_refs = []
    for listener in active:
        with suppress(Exception):
            listener.stop()
    if join_timeout > 0 and active:
        cur = threading.current_thread()
        for listener in active:
            if listener is not cur:
                with suppress(Exception):
                    listener.join(timeout=join_timeout)


def listeners_start() -> bool:
    global listener_refs, listener_last_ok, listener_error
    if STOP.is_set():
        return False
    if pet_source_active() or not _IS_TRACKER_LEADER:
        listeners_suspend_for_pet()
        listener_last_ok = time.time()
        listener_error = ""
        return True
    if keyboard is None or mouse is None:
        listener_error = "pynput unavailable in headless environment"
        listener_refs = []
        return False
    new_refs = []
    try:
        k = keyboard.Listener(on_press=on_press, on_release=on_release)
        m = mouse.Listener(on_click=on_click, on_scroll=on_scroll, on_move=on_move)
        new_refs = [k, m]
        k.start()
        m.start()
        listener_refs = new_refs
        listener_last_ok = time.time()
        listener_error = ""
        return True
    except Exception as exc:
        listener_error = f"{type(exc).__name__}: {exc}"
        for listener in new_refs:
            with suppress(Exception):
                listener.stop()
        listener_refs = []
        return False


def listeners_healthy() -> bool:
    if pet_source_active() or not _IS_TRACKER_LEADER:
        return True
    return len(listener_refs) == 2 and all(
        bool(getattr(listener, "is_alive", lambda: False)())
        for listener in listener_refs
    )


def listener_watchdog() -> None:
    global listener_restart_count, listener_last_ok
    while not STOP.wait(5):
        if STOP.is_set():
            break
        if pet_source_active() or not _ensure_tracker_leader():
            if listener_refs:
                listeners_suspend_for_pet()
            listener_last_ok = time.time()
            continue
        if listeners_healthy():
            listener_last_ok = time.time()
            continue
        with listener_restart_lock:
            if STOP.is_set() or listeners_healthy():
                continue
            if listeners_start():
                listener_restart_count += 1


def display_info() -> dict:
    monitors = []
    if win32api is not None:
        try:
            for m in refresh_monitor_layout(force=True):
                monitors.append(dict(m))
        except Exception:
            monitors = []
    if not monitors and os.name == "nt":
        with suppress(Exception):
            import ctypes
            user32 = ctypes.windll.user32
            monitors = [
                normalize_monitor_spec(
                    {
                        "index": 0,
                        "name": "PRIMARY",
                        "primary": True,
                        "left": 0,
                        "top": 0,
                        "right": user32.GetSystemMetrics(0),
                        "bottom": user32.GetSystemMetrics(1),
                    },
                    index_fallback=0,
                )
            ]
    current = None
    if last_xy is not None:
        current = monitor_at(last_xy[0], last_xy[1])
    current_index = None
    if current is not None:
        for m in monitors:
            if (m["left"], m["top"], m["right"], m["bottom"]) == current:
                current_index = m["index"]
                break
    return {
        "count": len(monitors),
        "mode": "single" if len(monitors) <= 1 else "multi",
        "monitors": monitors,
        "current_monitor_index": current_index,
        "current_cursor": {"x": last_xy[0], "y": last_xy[1]} if last_xy is not None else None,
    }


@api.get("/api/display-info")
def api_display_info():
    return display_info()


@api.get("/api/health")
def api_health():
    pet_live = pet_source_active()
    follower_mode = not _IS_TRACKER_LEADER
    listener_ok = listeners_healthy()
    tracker_ok = any(t.name in {"tracker", "self-test-tracker"} and t.is_alive() for t in threading.enumerate())
    db_ok = False
    db_error = ""
    try:
        conn = db()
        conn.execute("SELECT 1").fetchone()
        conn.close()
        db_ok = True
    except Exception as exc:
        db_error = str(exc)
    web_ok = WEB.is_dir() and (WEB / "index.html").is_file()
    checks = {
        "keyboard_listener": pet_live or follower_mode or bool(listener_refs and len(listener_refs) >= 1 and listener_refs[0].is_alive()),
        "mouse_listener": pet_live or follower_mode or bool(listener_refs and len(listener_refs) >= 2 and listener_refs[1].is_alive()),
        "tracker": tracker_ok,
        "database": db_ok,
        "web": web_ok,
        "display": isinstance(display_info().get("count"), int),
    }
    return {
        "status": "ok" if all(checks.values()) else "degraded",
        "listeners": listener_ok,
        "tracker_role": "follower_synced" if follower_mode else "leader",
        "input_source": "pelican_pet" if pet_live else ("leader_sqlite_sync" if follower_mode else "pynput"),
        "pynput_suspended_for_pet": pet_live and len(listener_refs) == 0,
        "privacy_guard_active": bool(pet_privacy_guard),
        **checks,
        "db_error": db_error,
        "last_listener_ok": listener_last_ok,
        "last_keyboard_event": listener_last_keyboard_event,
        "last_mouse_event": listener_last_mouse_event,
        "listener_restarts": listener_restart_count,
        "listener_error": "" if pet_live else listener_error,
    }


def export_rows(start: date, end: date):
    start_ts = start.isoformat()
    end_ts_excl = (end + timedelta(days=1)).isoformat()
    conn = db()
    daily = conn.execute("SELECT * FROM daily WHERE day BETWEEN ? AND ? ORDER BY day", (start.isoformat(), end.isoformat())).fetchall()
    tl = conn.execute(
        "SELECT slice_start,category,seconds FROM activity_slices WHERE slice_start >= ? AND slice_start < ? ORDER BY slice_start",
        (start_ts, end_ts_excl),
    ).fetchall()
    apps = conn.execute("SELECT day,category,seconds FROM app_usage WHERE day BETWEEN ? AND ? ORDER BY day,seconds DESC", (start.isoformat(), end.isoformat())).fetchall()
    sessions = conn.execute(
        "SELECT * FROM focus_sessions WHERE started_at < ? AND (ended_at IS NULL OR ended_at >= ?) ORDER BY started_at",
        (end_ts_excl + "T00:00:00", start_ts + "T00:00:00"),
    ).fetchall()
    conn.close()
    return daily, tl, apps, sessions


api.mount("/assets", StaticFiles(directory=str(WEB / "assets")), name="assets")


@api.get("/")
def index():
    if DEFAULT_UI_MODE == "lite" and (WEB / "lite.html").is_file():
        return FileResponse(WEB / "lite.html")
    return FileResponse(WEB / "index.html")


@api.get("/workbench")
def workbench_page():
    return FileResponse(WEB / "index.html")


@api.get("/lite")
def lite_page():
    target = WEB / "lite.html" if (WEB / "lite.html").is_file() else WEB / "index.html"
    return FileResponse(target)


@api.get("/mini")
def mini_page():
    target = WEB / "mini.html" if (WEB / "mini.html").is_file() else WEB / "lite.html"
    return FileResponse(target)


@api.get("/api/events")
async def sse_events(once: bool = False):
    return StreamingResponse(
        sse_bus.subscribe(STOP, once=once),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@api.get("/api/pomodoro/status")
def api_pomodoro_status():
    _handle_pomodoro_tick()
    return pomodoro_timer.status()


@api.post("/api/pomodoro/start")
def api_pomodoro_start(item: PomodoroStartIn):
    status = pomodoro_timer.start(minutes=item.minutes, phase=item.phase, label=item.label)
    sse_bus.publish("pomodoro", status)
    return status


@api.post("/api/pomodoro/stop")
def api_pomodoro_stop():
    status = pomodoro_timer.stop()
    sse_bus.publish("pomodoro", status)
    return status


@api.get("/api/growth")
def growth():
    return growth_payload()


class EquipmentPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    slot: str = Field(min_length=1, max_length=32)
    item_id: str = Field(min_length=1, max_length=80)


@api.patch("/api/equipment")
def patch_equipment(item: EquipmentPatch):
    seed_progression_catalog()
    slot = item.slot.strip().lower()
    allowed = {
        "scene": "scenes",
        "pelican": "pelicans",
        "outfit": "outfits",
        "accessory": "accessories",
        "decoration": "decorations",
        "effect": "effects",
    }
    if slot not in allowed:
        raise HTTPException(400, "不支持的装备槽位")
    conn = db()
    try:
        row = conn.execute("SELECT * FROM " + allowed[slot] + " WHERE id=?", (item.item_id,)).fetchone()
        if not row:
            raise HTTPException(404, "内容不存在")
        unlocked = conn.execute("SELECT 1 FROM unlocks WHERE item_type=? AND item_id=?", (slot, item.item_id)).fetchone()
        if not unlocked and int(row["required_level"] or 1) > 1:
            raise HTTPException(403, "内容尚未解锁")
        now = datetime.now().isoformat(timespec="seconds")
        if slot == "outfit":
            current_pelican = conn.execute("SELECT item_id FROM equipment WHERE slot='pelican'").fetchone()
            target_pelican = current_pelican["item_id"] if current_pelican else "classic"
            if row["pelican_id"] and row["pelican_id"] != target_pelican:
                raise HTTPException(409, "该鹈鹕与当前服装不匹配")
        elif slot == "pelican":
            # Explicitly choosing a Pelican skin always resets any overriding costume back to 'default'
            # so the user immediately sees the newly selected Pelican character!
            conn.execute(
                "INSERT INTO equipment(slot,item_type,item_id,updated_at) VALUES('outfit','outfit','default',?) ON CONFLICT(slot) DO UPDATE SET item_id='default',updated_at=excluded.updated_at",
                (now,),
            )
        storage_slot = ("decoration:" + item.item_id) if slot == "decoration" else slot
        conn.execute(
            "INSERT INTO equipment(slot,item_type,item_id,updated_at) VALUES(?,?,?,?) ON CONFLICT(slot) DO UPDATE SET item_type=excluded.item_type,item_id=excluded.item_id,updated_at=excluded.updated_at",
            (storage_slot, slot, item.item_id, now),
        )
        conn.commit()
        _bump_mutation_seq()
        equipment = [dict(x) for x in conn.execute("SELECT * FROM equipment ORDER BY slot").fetchall()]
        sse_bus.publish("equipment", {"slot": storage_slot, "item_id": item.item_id})
        return {"ok": True, "equipment": equipment}
    finally:
        conn.close()


@api.delete("/api/equipment/{slot_key}")
def unequip_item(slot_key: str):
    key = slot_key.strip()
    if key in {"scene", "pelican", "outfit"}:
        raise HTTPException(400, "核心槽位不可卸载，请直接切换其他已解锁项")
    conn = db()
    try:
        conn.execute("DELETE FROM equipment WHERE slot=?", (key,))
        conn.commit()
        _bump_mutation_seq()
        equipment = [dict(x) for x in conn.execute("SELECT * FROM equipment ORDER BY slot").fetchall()]
        sse_bus.publish("equipment", {"unequipped": key})
        return {"ok": True, "equipment": equipment}
    finally:
        conn.close()


@api.get("/api/world")
def world():
    return world_payload()


@api.get("/api/dashboard")
def dashboard(range: str = "today"):
    if range not in {"today", "week", "month"}:
        raise HTTPException(400, "invalid range")
    return api_payload(range)


@api.get("/api/keys/top")
def key_top(range: str = "today"):
    if range not in {"today", "week", "month"}:
        raise HTTPException(400, "invalid range")
    start, end = range_bounds(range)
    conn = db()
    rows = conn.execute(
        "SELECT key_name, SUM(count) AS count FROM key_counts WHERE day BETWEEN ? AND ? GROUP BY key_name ORDER BY count DESC, key_name LIMIT 5",
        (start.isoformat(), end.isoformat()),
    ).fetchall()
    conn.close()
    return {"range": range, "items": [dict(row) for row in rows]}


@api.get("/api/settings")
def get_settings():
    weather_on = setting_get("weather_enabled", "1") != "0"
    return {
        "version": VERSION,
        "autostart": startup_enabled(),
        "idle_seconds": int(setting_get("idle_seconds", str(IDLE_SECONDS))),
        "weather_enabled": weather_on,
        "weather_city": setting_get("weather_city", ""),
        "desktop_pet": setting_get("desktop_pet", "1") != "0",
        "sounds_enabled": setting_get("sounds_enabled", "0") != "0",
        "slacking_keywords": setting_get("slacking_keywords", ""),
        "work_keywords": setting_get("work_keywords", ""),
        "ui_mode": setting_get("ui_mode", DEFAULT_UI_MODE),
        "onboarding_done": setting_get("onboarding_done", "0") == "1",
        "privacy": {
            "local_only": not weather_on,
            "actual_input": False,
            "window_titles": False,
            "urls": False,
            "weather_external": weather_on,
            "weather_provider": "Open-Meteo",
        },
    }


@api.patch("/api/settings")
def patch_settings(item: SettingsPatch):
    if item.autostart is not None:
        set_startup(bool(item.autostart))
    if item.idle_seconds is not None:
        setting_set("idle_seconds", str(max(30, min(900, int(item.idle_seconds)))))
    if item.weather_enabled is not None:
        setting_set("weather_enabled", "1" if item.weather_enabled else "0")
    if item.weather_city is not None:
        setting_set("weather_city", item.weather_city.strip()[:60])
    if item.desktop_pet is not None:
        setting_set("desktop_pet", "1" if item.desktop_pet else "0")
    if item.sounds_enabled is not None:
        setting_set("sounds_enabled", "1" if item.sounds_enabled else "0")
    if item.slacking_keywords is not None:
        setting_set("slacking_keywords", item.slacking_keywords.strip()[:500])
    if item.work_keywords is not None:
        setting_set("work_keywords", item.work_keywords.strip()[:500])
    if item.ui_mode is not None and item.ui_mode.strip().lower() in {"workbench", "lite", "mini"}:
        setting_set("ui_mode", item.ui_mode.strip().lower())
    if item.onboarding_done is not None:
        setting_set("onboarding_done", "1" if item.onboarding_done else "0")
    payload = get_settings()
    sse_bus.publish("settings", payload)
    return payload


@api.get("/api/weather")
def api_weather(lat: float | None = None, lon: float | None = None, city: str | None = None):
    weather_on = setting_get("weather_enabled", "1") != "0"
    eff_city = (city if city is not None else setting_get("weather_city", "")).strip()
    return resolve_visual_weather(weather_enabled=weather_on, lat=lat, lon=lon, city=eff_city)


@api.post("/api/todos")
def add_todo(item: TodoIn):
    title = item.title.strip()
    if not title:
        raise HTTPException(400, "任务不能为空")
    conn = db()
    cur = conn.execute("INSERT INTO todos(title,created_at) VALUES(?,?)", (title, datetime.now().isoformat(timespec="seconds")))
    conn.commit()
    tid = cur.lastrowid
    conn.close()
    _bump_mutation_seq()
    sse_bus.publish("todo", {"action": "created", "id": tid})
    return {"id": tid, "title": title, "done": 0}


@api.patch("/api/todos/{todo_id}")
def toggle_todo(todo_id: int, item: TodoPatch):
    conn = db()
    try:
        row = conn.execute("SELECT done,completion_count FROM todos WHERE id=?", (todo_id,)).fetchone()
        if not row:
            raise HTTPException(404, "任务不存在")
        was_done = bool(row["done"])
        now = datetime.now().isoformat(timespec="microseconds")
        if item.done and not was_done:
            count = int(row["completion_count"] or 0) + 1
            conn.execute("UPDATE todos SET done=1,completed_at=?,completion_count=? WHERE id=?", (now, count, todo_id))
        elif not item.done:
            conn.execute("UPDATE todos SET done=0,completed_at=NULL WHERE id=?", (todo_id,))
        conn.commit()
        _bump_mutation_seq()
        comp = int(row["completion_count"] or 0) + (1 if item.done and not was_done else 0)
        sse_bus.publish("todo", {"action": "toggled", "id": todo_id, "done": bool(item.done)})
        return {"ok": True, "done": bool(item.done), "completion_count": comp}
    finally:
        conn.close()


@api.delete("/api/todos/{todo_id}")
def delete_todo(todo_id: int):
    conn = db()
    cur = conn.execute("DELETE FROM todos WHERE id=?", (todo_id,))
    conn.commit()
    conn.close()
    if not cur.rowcount:
        raise HTTPException(404, "任务不存在")
    _bump_mutation_seq()
    sse_bus.publish("todo", {"action": "deleted", "id": todo_id})
    return {"ok": True}


@api.post("/api/forget-today")
def forget_today():
    global last_input_ts, last_xy, last_move_ts, last_monitor_spec, last_monitor_index, tracker_reset_seq
    target = today_key()
    start = target + "T00:00:00"
    end = (date.today() + timedelta(days=1)).isoformat() + "T00:00:00"
    next_day = (date.today() + timedelta(days=1)).isoformat()
    with pending_lock:
        for key in pending:
            pending[key] = 0
        pending_time["active_seconds"] = 0.0
        pending_time["idle_seconds"] = 0.0
        pending_key_counts.clear()
    last_input_ts = 0.0
    last_xy = None
    last_move_ts = 0.0
    last_monitor_spec = None
    last_monitor_index = None
    tracker_reset_seq += 1
    conn = db()
    conn.execute("DELETE FROM daily WHERE day=?", (target,))
    conn.execute("DELETE FROM activity_slices WHERE slice_start >= ? AND slice_start < ?", (target, next_day))
    conn.execute("DELETE FROM app_usage WHERE day=?", (target,))
    conn.execute("DELETE FROM key_counts WHERE day=?", (target,))
    # Preserve pre-midnight sessions started yesterday by clamping them at 00:00:00 instead of deleting yesterday's history
    conn.execute(
        "UPDATE focus_sessions SET ended_at=?, ended_reason=CASE WHEN ended_reason='' THEN 'midnight_rollover' ELSE ended_reason END WHERE started_at < ? AND (ended_at IS NULL OR ended_at > ?)",
        (start, start, start),
    )
    conn.execute("DELETE FROM focus_sessions WHERE started_at >= ? AND started_at < ?", (start, end))
    conn.commit()
    conn.close()
    _bump_mutation_seq()
    ensure_today(target)
    sse_bus.publish("forget_today", {"day": target})
    return {"ok": True, "day": target}


@api.get("/api/replay")
def replay(day: str | None = None):
    target = day or today_key()
    try:
        next_day = (date.fromisoformat(target) + timedelta(days=1)).isoformat()
    except ValueError:
        raise HTTPException(400, "日期格式无效")
    conn = db()
    rows = conn.execute(
        "SELECT slice_start,category,seconds,events FROM activity_slices WHERE slice_start >= ? AND slice_start < ? ORDER BY slice_start",
        (target, next_day),
    ).fetchall()
    conn.close()
    return {"day": target, "events": [dict(r) for r in rows]}


@api.get("/api/export/csv")
def export_csv(range: str = "today"):
    start, end = range_bounds(range if range in {"today", "week", "month"} else "today")
    daily, tl, apps, sessions = export_rows(start, end)
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["类型", "日期/时间", "分类", "秒数", "键盘", "字符数", "左键", "右键", "中键", "滚轮", "光标像素", "物理距离(m)", "活跃秒", "空闲秒", "行为事件", "跨屏次数", "会话分类", "结束原因"])
    for r in daily:
        w.writerow(["daily", r["day"], "", "", r["keys"], r["text_chars"], r["left_click"], r["right_click"], r["middle_click"], r["scroll_events"], round(r["cursor_distance_px"]), round(float(r["cursor_distance_m"] or 0.0), 2), round(r["active_seconds"]), round(r["idle_seconds"]), r["activity_events"], r["monitor_switches"], "", ""])
    for r in tl:
        w.writerow(["timeline", r["slice_start"], CATEGORY_LABELS.get(r["category"], r["category"]), r["seconds"], "", "", "", "", "", "", "", "", "", "", "", "", "", ""])
    for r in apps:
        w.writerow(["usage", r["day"], CATEGORY_LABELS.get(r["category"], r["category"]), round(r["seconds"]), "", "", "", "", "", "", "", "", "", "", "", "", "", ""])
    for r in sessions:
        w.writerow(["focus_session", r["started_at"], "", round(r["active_seconds"]), "", "", "", "", "", "", "", "", "", "", "", "", r["categories"], r["ended_reason"]])
    data = out.getvalue().encode("utf-8-sig")
    return StreamingResponse(io.BytesIO(data), media_type="text/csv; charset=utf-8", headers={"Content-Disposition": f'attachment; filename="pelican_{range}.csv"'})


@api.get("/api/export/xlsx")
def export_xlsx(range: str = "today"):
    from openpyxl import Workbook
    start, end = range_bounds(range if range in {"today", "week", "month"} else "today")
    daily, tl, apps, sessions = export_rows(start, end)
    wb = Workbook()
    ws = wb.active
    ws.title = "日报"
    ws.append(["日期", "键盘", "输入字符数", "鼠标左键", "鼠标右键", "滚轮", "鼠标移动(px)", "物理距离(m)", "活跃(s)", "空闲(s)", "行为事件", "跨屏次数"])
    for r in daily:
        ws.append([r["day"], r["keys"], r["text_chars"], r["left_click"], r["right_click"], r["scroll_events"], round(r["cursor_distance_px"]), round(float(r["cursor_distance_m"] or 0.0), 2), round(r["active_seconds"]), round(r["idle_seconds"]), r["activity_events"], r["monitor_switches"]])
    ws2 = wb.create_sheet("时间轴")
    ws2.append(["时间", "分类", "秒数"])
    for r in tl:
        ws2.append([r["slice_start"], CATEGORY_LABELS.get(r["category"], r["category"]), r["seconds"]])
    ws3 = wb.create_sheet("专注Session")
    ws3.append(["开始", "结束", "活跃秒", "分类序列", "结束原因"])
    for r in sessions:
        ws3.append([r["started_at"], r["ended_at"], r["active_seconds"], r["categories"], r["ended_reason"]])
    ws4 = wb.create_sheet("工作类型")
    ws4.append(["日期", "分类", "秒数"])
    for r in apps:
        ws4.append([r["day"], CATEGORY_LABELS.get(r["category"], r["category"]), round(r["seconds"])])
    mem = io.BytesIO()
    wb.save(mem)
    mem.seek(0)
    return StreamingResponse(mem, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers={"Content-Disposition": f'attachment; filename="pelican_{range}.xlsx"'})


# ---------------------------------------------------------------------------
# Pelican Desktop Pet & KuroCat Fusion Bridge APIs
# ---------------------------------------------------------------------------
ROD_KEY_THRESHOLD = 500
FISHING_XP_REWARDS = {
    "small_fry": 8,
    "silver_carp": 12,
    "salmon": 18,
    "golden_koi": 35,
    "lobster": 45,
    "silver_feather_fish": 55,
    "deep_pearl": 75,
}


class PetInputPulseIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    keys_delta: int = Field(default=0, ge=0, le=5000)
    text_chars_delta: int = Field(default=0, ge=0, le=5000)
    backspace_delta: int = Field(default=0, ge=0, le=2000)
    delete_delta: int = Field(default=0, ge=0, le=2000)
    enter_delta: int = Field(default=0, ge=0, le=2000)
    space_delta: int = Field(default=0, ge=0, le=2000)
    clicks_delta: int = Field(default=0, ge=0, le=5000)
    left_click_delta: int = Field(default=0, ge=0, le=5000)
    right_click_delta: int = Field(default=0, ge=0, le=5000)
    middle_click_delta: int = Field(default=0, ge=0, le=5000)
    scroll_events_delta: int = Field(default=0, ge=0, le=5000)
    scroll_distance_px_delta: float = Field(default=0.0, ge=0.0, le=5_000_000.0)
    cursor_distance_px_delta: float = Field(default=0.0, ge=0.0, le=10_000_000.0)
    cursor_distance_m_delta: float = Field(default=0.0, ge=0.0, le=50_000.0)
    monitor_switches_delta: int = Field(default=0, ge=0, le=500)
    cursor_x: int | None = None
    cursor_y: int | None = None
    privacy_active: bool = False


class PetFishingCatchIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    catch_id: str = Field(min_length=1, max_length=64)
    rare: bool = False
    use_rod: bool = True


class PetFishingFeedIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    catch_id: str = Field(min_length=1, max_length=64)
    count: int = Field(default=1, ge=1, le=20)


class PetMcpSyncIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    agent_status: str = Field(min_length=1, max_length=32)
    agent_summary: str = Field(default="", max_length=200)
    privacy_active: bool | None = None
    pelican_skin: str | None = Field(default=None, max_length=64)


def _load_pet_fishing(conn) -> dict:
    row = conn.execute("SELECT * FROM pet_fishing WHERE id=1").fetchone()
    if not row:
        now_ts = datetime.now().isoformat(timespec="seconds")
        conn.execute(
            "INSERT OR IGNORE INTO pet_fishing(id, keys_toward_rod, rods_available, lucky_casts, total_catches, total_fed, catches_json, updated_at) VALUES(1, 0, 5, 0, 0, 0, '{}', ?)",
            (now_ts,),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM pet_fishing WHERE id=1").fetchone()
    try:
        catches = json.loads(row["catches_json"] or "{}")
        if not isinstance(catches, dict):
            catches = {}
    except Exception:
        catches = {}
    return {
        "keys_toward_rod": int(row["keys_toward_rod"] or 0),
        "rod_threshold": ROD_KEY_THRESHOLD,
        "rods_available": int(row["rods_available"] or 0),
        "lucky_casts": int(row["lucky_casts"] or 0),
        "total_catches": int(row["total_catches"] or 0),
        "total_fed": int(row["total_fed"] or 0),
        "catches": catches,
        "updated_at": row["updated_at"] or "",
    }


def _load_pet_companion(conn) -> dict:
    row = conn.execute("SELECT * FROM pet_companion WHERE id=1").fetchone()
    if not row:
        now_ts = datetime.now().isoformat(timespec="seconds")
        conn.execute(
            "INSERT OR IGNORE INTO pet_companion(id, agent_status, agent_summary, privacy_active, render_mode, pelican_skin, updated_at) VALUES(1, 'idle', '', 0, '2d', 'classic', ?)",
            (now_ts,),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM pet_companion WHERE id=1").fetchone()
    return {
        "agent_status": row["agent_status"] or "idle",
        "agent_summary": row["agent_summary"] or "",
        "privacy_active": bool(row["privacy_active"]),
        "render_mode": row["render_mode"] or "2d",
        "pelican_skin": row["pelican_skin"] or "classic",
        "updated_at": row["updated_at"] or "",
    }


@api.get("/api/pet/status")
def pet_status():
    init_db()
    ensure_today()
    conn = db()
    try:
        today = today_key()
        daily_row = conn.execute(
            "SELECT keys, text_chars, left_click, right_click, active_seconds, idle_seconds FROM daily WHERE day=?",
            (today,),
        ).fetchone()
        todo_stats = conn.execute(
            "SELECT COUNT(*) AS total, SUM(CASE WHEN done=1 THEN 1 ELSE 0 END) AS completed FROM todos"
        ).fetchone()
        profile = conn.execute("SELECT level, xp FROM progress_profile WHERE id=1").fetchone()
        fishing = _load_pet_fishing(conn)
        companion = _load_pet_companion(conn)
        world_state = world_payload()
        pelican_val = world_state.get("pelican")
        pelican_id = pelican_val.get("id", "classic") if isinstance(pelican_val, dict) else str(pelican_val or "classic")
        pelican_row = conn.execute("SELECT name FROM pelicans WHERE id=?", (pelican_id,)).fetchone()
        pelican_name = pelican_row["name"] if pelican_row else "经典鹈鹕"
        outfit_val = world_state.get("outfit")
        outfit_id = outfit_val.get("id", "default") if isinstance(outfit_val, dict) else str(outfit_val or "default")
        return {
            "ok": True,
            "input_source": "pelican_pet" if pet_source_active() else "pynput",
            "pelican": {
                "id": pelican_id,
                "name": pelican_name,
                "outfit": outfit_id,
                "visual_skin": world_state.get("visual_pelican_skin", pelican_id),
                "accessory": world_state.get("accessory"),
                "effect": world_state.get("effect"),
                "state": world_state.get("pelican_state", "working"),
                "work_state": world_state.get("work_state", "working"),
                "slacking_seconds_today": world_state.get("slacking_seconds_today", 0),
                "fired_reminders": world_state.get("fired_reminders", []),
                "time_phase": world_state.get("time_phase", "day"),
            },
            "equipment": {
                "scene": world_state.get("scene", "office"),
                "pelican": pelican_id,
                "outfit": outfit_id,
                "accessory": world_state.get("accessory"),
                "effect": world_state.get("effect"),
                "decorations": world_state.get("decorations", []),
            },
            "pomodoro": world_state.get("pomodoro"),
            "today": {
                "day": today,
                "keys": int(daily_row["keys"] if daily_row else 0),
                "text_chars": int(daily_row["text_chars"] if daily_row else 0),
                "clicks": int((daily_row["left_click"] or 0) + (daily_row["right_click"] or 0)) if daily_row else 0,
                "active_seconds": round(float(daily_row["active_seconds"] if daily_row else 0.0), 1),
            },
            "growth": {
                "level": int(profile["level"] if profile else 1),
                "xp": int(profile["xp"] if profile else 0),
                "streak_days": streak_days(),
            },
            "todos": {
                "total": int(todo_stats["total"] if todo_stats else 0),
                "completed": int(todo_stats["completed"] or 0) if todo_stats else 0,
            },
            "fishing": fishing,
            "companion": companion,
        }
    finally:
        conn.close()


@api.get("/api/pet/fishing")
def pet_fishing_status():
    init_db()
    conn = db()
    try:
        return {"ok": True, **_load_pet_fishing(conn)}
    finally:
        conn.close()


@api.post("/api/pet/input-pulse")
def pet_input_pulse(item: PetInputPulseIn):
    global pet_input_last_ts, pet_privacy_guard, listener_last_keyboard_event, listener_last_mouse_event
    global last_xy, last_move_ts, last_monitor_spec, last_monitor_index
    init_db()
    now_epoch = time.time()
    pet_input_last_ts = now_epoch
    prev_privacy = pet_privacy_guard
    pet_privacy_guard = bool(item.privacy_active)
    # Single-source handoff: immediately suspend redundant Python pynput hooks while PelicanPet is pulsing
    listeners_suspend_for_pet()

    inferred_switches = 0
    cur_mon_spec = last_monitor_spec
    if item.cursor_x is not None and item.cursor_y is not None:
        cx, cy = int(item.cursor_x), int(item.cursor_y)
        cur_mon_spec = monitor_spec_at(cx, cy)
        cur_rect = monitor_rect_tuple(cur_mon_spec)
        if last_monitor_index is not None and cur_rect is not None and cur_rect != last_monitor_index:
            inferred_switches = 1
        last_xy = (cx, cy)
        last_move_ts = now_epoch
        last_monitor_spec = cur_mon_spec
        last_monitor_index = cur_rect

    left_clicks = int(item.left_click_delta)
    right_clicks = int(item.right_click_delta)
    middle_clicks = int(item.middle_click_delta)
    if item.clicks_delta > (left_clicks + right_clicks + middle_clicks):
        left_clicks += int(item.clicks_delta) - (left_clicks + right_clicks + middle_clicks)

    if not item.privacy_active:
        delta_payload: dict[str, int | float] = {}
        if item.keys_delta > 0:
            listener_last_keyboard_event = now_epoch
            delta_payload["keys"] = int(item.keys_delta)
            delta_payload["text_chars"] = int(item.text_chars_delta) if item.text_chars_delta > 0 else max(0, int(item.keys_delta) - int(item.backspace_delta) - int(item.delete_delta) - int(item.enter_delta) - int(item.space_delta))
        if item.backspace_delta > 0:
            delta_payload["backspace"] = int(item.backspace_delta)
        if item.delete_delta > 0:
            delta_payload["delete_count"] = int(item.delete_delta)
        if item.enter_delta > 0:
            delta_payload["enter_count"] = int(item.enter_delta)
        if item.space_delta > 0:
            delta_payload["space_count"] = int(item.space_delta)
        if left_clicks > 0:
            listener_last_mouse_event = now_epoch
            delta_payload["left_click"] = left_clicks
        if right_clicks > 0:
            listener_last_mouse_event = now_epoch
            delta_payload["right_click"] = right_clicks
        if middle_clicks > 0:
            listener_last_mouse_event = now_epoch
            delta_payload["middle_click"] = middle_clicks
        if item.scroll_events_delta > 0:
            listener_last_mouse_event = now_epoch
            delta_payload["scroll_events"] = int(item.scroll_events_delta)
        if item.scroll_distance_px_delta > 0:
            delta_payload["scroll_distance_px"] = float(item.scroll_distance_px_delta)
        if item.cursor_distance_px_delta > 0:
            listener_last_mouse_event = now_epoch
            px_delta = float(item.cursor_distance_px_delta)
            delta_payload["cursor_distance_px"] = px_delta
            if item.cursor_distance_m_delta > 0:
                delta_payload["cursor_distance_m"] = float(item.cursor_distance_m_delta)
            else:
                ppi = float(cur_mon_spec.get("ppi", 96.0)) if cur_mon_spec else 96.0
                delta_payload["cursor_distance_m"] = round((px_delta / max(50.0, ppi)) * 0.0254, 6)
        elif item.cursor_distance_m_delta > 0:
            delta_payload["cursor_distance_m"] = float(item.cursor_distance_m_delta)
        eff_switches = max(int(item.monitor_switches_delta), inferred_switches)
        if eff_switches > 0:
            delta_payload["monitor_switches"] = eff_switches
        if delta_payload:
            queue_input(**delta_payload)

    conn = db()
    try:
        now_ts = datetime.now().isoformat(timespec="seconds")
        conn.execute(
            "UPDATE pet_companion SET privacy_active=?, updated_at=? WHERE id=1",
            (1 if item.privacy_active else 0, now_ts),
        )
        fishing = _load_pet_fishing(conn)
        if not item.privacy_active and item.keys_delta > 0:
            total_keys = fishing["keys_toward_rod"] + int(item.keys_delta)
            earned_rods = total_keys // ROD_KEY_THRESHOLD
            remainder = total_keys % ROD_KEY_THRESHOLD
            conn.execute(
                "UPDATE pet_fishing SET keys_toward_rod=?, rods_available=rods_available+?, updated_at=? WHERE id=1",
                (remainder, earned_rods, now_ts),
            )
            fishing = _load_pet_fishing(conn)
        conn.commit()
        if prev_privacy != pet_privacy_guard:
            sse_bus.publish("privacy", {"privacy_active": pet_privacy_guard})
        return {
            "ok": True,
            "input_source": "pelican_pet",
            "pynput_suspended": len(listener_refs) == 0,
            "fishing": fishing,
            "privacy_active": item.privacy_active,
        }
    finally:
        conn.close()


@api.post("/api/pet/fishing/catch")
def pet_fishing_catch(item: PetFishingCatchIn):
    init_db()
    seed_progression_catalog()
    conn = db()
    try:
        fishing = _load_pet_fishing(conn)
        if item.use_rod and fishing["rods_available"] <= 0:
            raise HTTPException(400, "可用鱼竿不足，请先敲键盘积攒鱼竿")
        catches = dict(fishing["catches"])
        cid = item.catch_id.strip().lower()
        catches[cid] = int(catches.get(cid, 0)) + 1
        rod_delta = -1 if item.use_rod else 0
        lucky_delta = -1 if fishing["lucky_casts"] > 0 else 0
        now_ts = datetime.now().isoformat(timespec="seconds")
        conn.execute(
            "UPDATE pet_fishing SET rods_available=MAX(0, rods_available+?), lucky_casts=MAX(0, lucky_casts+?), total_catches=total_catches+1, catches_json=?, updated_at=? WHERE id=1",
            (rod_delta, lucky_delta, json.dumps(catches, ensure_ascii=False), now_ts),
        )
        xp_gain = FISHING_XP_REWARDS.get(cid, 15 if item.rare else 10)
        event_key = f"pet_catch:{cid}:{fishing['total_catches'] + 1}"
        award_progress_event(conn, event_key, "pet_fishing_catch", xp_gain, now_ts)

        newly_unlocked: list[dict[str, str]] = []
        for u_type, u_id in RARE_CATCH_UNLOCKS.get(cid, []):
            exists = conn.execute("SELECT 1 FROM unlocks WHERE item_type=? AND item_id=?", (u_type, u_id)).fetchone()
            if not exists:
                conn.execute("INSERT OR IGNORE INTO unlocks(item_type,item_id,unlocked_at) VALUES(?,?,?)", (u_type, u_id, now_ts))
                newly_unlocked.append({"item_type": u_type, "item_id": u_id})
        conn.commit()
        _bump_mutation_seq()
        sync_progression()
        updated_fishing = _load_pet_fishing(conn)
        sse_bus.publish("fishing", {"catch_id": cid, "newly_unlocked": newly_unlocked, "fishing": updated_fishing})
        return {"ok": True, "catch_id": cid, "xp_gained": xp_gain, "newly_unlocked": newly_unlocked, "fishing": updated_fishing}
    finally:
        conn.close()


@api.post("/api/pet/fishing/cast")
def pet_fishing_cast():
    """Studio Quick-Cast: spend 1 earned rod directly from Workbench UI with lucky-cast boost."""
    import random

    init_db()
    conn = db()
    try:
        fishing = _load_pet_fishing(conn)
    finally:
        conn.close()
    if fishing["rods_available"] <= 0:
        raise HTTPException(400, "可用鱼竿不足，请先敲击键盘积攒鱼竿")
    lucky_mult = 2.6 if fishing["lucky_casts"] > 0 else 1.0
    weights = [w * (lucky_mult if rare else 1.0) for (_cid, _n, _r, w, rare) in FISHING_LOOT_TABLE]
    chosen_id, chosen_name, chosen_rarity, _w, is_rare = random.choices(FISHING_LOOT_TABLE, weights=weights, k=1)[0]
    res = pet_fishing_catch(PetFishingCatchIn(catch_id=chosen_id, rare=is_rare, use_rod=True))
    return {**res, "catch_name": chosen_name, "rarity": chosen_rarity, "rare": is_rare}


@api.post("/api/pet/fishing/feed")
def pet_fishing_feed(item: PetFishingFeedIn):
    init_db()
    conn = db()
    try:
        fishing = _load_pet_fishing(conn)
        catches = dict(fishing["catches"])
        cid = item.catch_id.strip().lower()
        available = int(catches.get(cid, 0))
        if available < item.count:
            raise HTTPException(400, "大喉囊中该鱼获库存不足")
        remaining = available - item.count
        if remaining > 0:
            catches[cid] = remaining
        else:
            catches.pop(cid, None)
        now_ts = datetime.now().isoformat(timespec="seconds")
        lucky_bonus = 3 * item.count
        conn.execute(
            "UPDATE pet_fishing SET lucky_casts=lucky_casts+?, total_fed=total_fed+?, catches_json=?, updated_at=? WHERE id=1",
            (lucky_bonus, item.count, json.dumps(catches, ensure_ascii=False), now_ts),
        )
        xp_gain = 12 * item.count
        event_key = f"pet_feed:{cid}:{fishing['total_fed'] + item.count}"
        award_progress_event(conn, event_key, "pet_pelican_feed", xp_gain, now_ts)
        conn.commit()
        _bump_mutation_seq()
        sync_progression()
        updated_fishing = _load_pet_fishing(conn)
        sse_bus.publish("fishing", {"fed": cid, "fishing": updated_fishing})
        return {"ok": True, "xp_gained": xp_gain, "lucky_casts_added": lucky_bonus, "fishing": updated_fishing}
    finally:
        conn.close()


@api.post("/api/pet/mcp-sync")
def pet_mcp_sync(item: PetMcpSyncIn):
    global mcp_agent_active_until, pet_privacy_guard
    init_db()
    conn = db()
    try:
        now_ts = datetime.now().isoformat(timespec="seconds")
        current = _load_pet_companion(conn)
        status_clean = item.agent_status.strip().lower()[:32]
        if status_clean in {"working", "coding", "thinking", "executing", "tool_use", "running", "busy"}:
            mcp_agent_active_until = time.time() + MCP_AGENT_ACTIVE_TTL
        elif status_clean in {"idle", "done", "completed", "stopped", "error"}:
            mcp_agent_active_until = 0.0
        if item.privacy_active is not None:
            pet_privacy_guard = bool(item.privacy_active)
        privacy = int(item.privacy_active) if item.privacy_active is not None else int(current["privacy_active"])
        skin = item.pelican_skin.strip() if item.pelican_skin else current["pelican_skin"]
        conn.execute(
            "UPDATE pet_companion SET agent_status=?, agent_summary=?, privacy_active=?, pelican_skin=?, updated_at=? WHERE id=1",
            (status_clean, item.agent_summary.strip()[:200], privacy, skin[:64], now_ts),
        )
        conn.commit()
        _bump_mutation_seq()
        comp = _load_pet_companion(conn)
        sse_bus.publish("mcp", comp)
        return {"ok": True, "ai_coding_active": mcp_agent_is_working(), "companion": comp}
    finally:
        conn.close()


@api.post("/api/pet/launch")
def pet_launch():
    import subprocess

    candidates = [
        BASE / "PelicanPet.exe",
        BASE / "KuroCat.exe",
        BASE / "desktop-pet" / "src-tauri" / "target" / "release" / "PelicanPet.exe",
        BASE / "desktop-pet" / "src-tauri" / "target" / "release" / "KuroCat.exe",
        BASE / "desktop-pet" / "src-tauri" / "target" / "release" / "kuro-cat-pet.exe",
        BASE / "desktop-pet" / "src-tauri" / "target" / "release" / "KuroCat",
        BASE / "desktop-pet" / "src-tauri" / "target" / "release" / "kuro-cat-pet",
        BASE.parent / "PelicanPet.exe",
        BASE.parent / "KuroCat.exe",
    ]
    for exe in candidates:
        if exe.is_file():
            try:
                creationflags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
                child_env = os.environ.copy()
                if PORT:
                    child_env["PELICAN_WORKBENCH_URL"] = f"http://127.0.0.1:{PORT}"
                subprocess.Popen([str(exe)], cwd=str(exe.parent), env=child_env, creationflags=creationflags)
                return {"ok": True, "launched": str(exe.name)}
            except Exception as exc:
                raise HTTPException(500, f"启动桌宠进程失败: {exc}")
    return {
        "ok": False,
        "built": False,
        "message": "尚未检测到本地编译的桌宠可执行文件，请在 desktop-pet 目录执行 npm run tauri:dev 或 npm run tauri:build",
    }


@api.get("/api/tags")
def api_get_tags():
    init_db()
    return {"ok": True, "items": _list_tags()}


@api.post("/api/tags")
def api_create_tag(item: TagCreateIn):
    init_db()
    txt = item.text.strip()
    if not txt:
        raise HTTPException(400, "标签内容不能为空")
    color = item.color.strip().lower()
    if color not in ALLOWED_TAG_COLORS:
        color = "yellow"
    grp = (item.group_name or "灵感").strip()[:24] or "灵感"
    conn = db()
    try:
        count = int(conn.execute("SELECT COUNT(*) AS c FROM sticky_tags").fetchone()["c"] or 0)
        slot_x, slot_y, slot_tilt = STICKER_SLOTS[count % len(STICKER_SLOTS)]
        jitter = (count // len(STICKER_SLOTS)) * 2.2
        px = round(item.pos_x if item.pos_x is not None else min(90.0, slot_x + (jitter % 5.0)), 2)
        py = round(item.pos_y if item.pos_y is not None else min(80.0, slot_y + (jitter % 6.0)), 2)
        now_ts = datetime.now().isoformat(timespec="seconds")
        cur = conn.execute(
            "INSERT INTO sticky_tags(text, color, group_name, pos_x, pos_y, tilt, done, created_at) VALUES(?,?,?,?,?,?,0,?)",
            (txt, color, grp, px, py, slot_tilt, now_ts),
        )
        tid = cur.lastrowid
        conn.commit()
        _bump_mutation_seq()
        created = dict(conn.execute("SELECT * FROM sticky_tags WHERE id=?", (tid,)).fetchone())
        sse_bus.publish("tags", {"action": "created", "item": created})
        return {"ok": True, "item": created, "items": _list_tags()}
    finally:
        conn.close()


@api.patch("/api/tags/{tag_id}")
def api_patch_tag(tag_id: int, item: TagPatchIn):
    init_db()
    conn = db()
    try:
        row = conn.execute("SELECT * FROM sticky_tags WHERE id=?", (tag_id,)).fetchone()
        if not row:
            raise HTTPException(404, "贴纸标签不存在")
        updates: dict[str, object] = {}
        if item.text is not None:
            clean_txt = item.text.strip()
            if not clean_txt:
                raise HTTPException(400, "标签内容不能为空")
            updates["text"] = clean_txt
        if item.color is not None and item.color.strip().lower() in ALLOWED_TAG_COLORS:
            updates["color"] = item.color.strip().lower()
        if item.group_name is not None:
            updates["group_name"] = item.group_name.strip()[:24] or "灵感"
        if item.pos_x is not None:
            updates["pos_x"] = round(float(item.pos_x), 2)
        if item.pos_y is not None:
            updates["pos_y"] = round(float(item.pos_y), 2)
        if item.done is not None:
            updates["done"] = 1 if item.done else 0
            if item.done and not row["done"]:
                now_ts = datetime.now().isoformat(timespec="seconds")
                award_progress_event(conn, f"sticky_tag_done:{tag_id}", "sticky_tag", 15, now_ts)
        if updates:
            set_sql = ", ".join(f"{k}=?" for k in updates)
            conn.execute(f"UPDATE sticky_tags SET {set_sql} WHERE id=?", [*updates.values(), tag_id])
            conn.commit()
            _bump_mutation_seq()
        updated = dict(conn.execute("SELECT * FROM sticky_tags WHERE id=?", (tag_id,)).fetchone())
    finally:
        conn.close()
    if item.done:
        sync_progression()
    sse_bus.publish("tags", {"action": "updated", "item": updated})
    return {"ok": True, "item": updated, "items": _list_tags()}


@api.post("/api/tags/{tag_id}/convert")
def api_convert_tag(tag_id: int, item: TagConvertIn):
    """One-click convert a sticky-note tag into a scheduled Reminder or a Todo."""
    init_db()
    conn = db()
    try:
        row = conn.execute("SELECT * FROM sticky_tags WHERE id=?", (tag_id,)).fetchone()
        if not row:
            raise HTTPException(404, "贴纸标签不存在")
        txt = str(row["text"])
        now_dt = datetime.now()
        now_iso = now_dt.isoformat(timespec="seconds")
        target = item.target.strip().lower()
        if target == "todo":
            cur = conn.execute("INSERT INTO todos(title,created_at) VALUES(?,?)", (txt, now_iso))
            conn.commit()
            _bump_mutation_seq()
            sse_bus.publish("todo", {"action": "created", "id": cur.lastrowid})
            return {"ok": True, "converted_to": "todo", "todo_id": cur.lastrowid}
        clean_txt, rem_dt, rep = parse_reminder_schedule(txt, minutes_from_now=item.minutes_from_now, now_dt=now_dt)
        cur = conn.execute(
            "INSERT INTO reminders(text, remind_at, repeat_rule, status, created_at) VALUES(?,?,?,'pending',?)",
            (clean_txt, rem_dt.isoformat(timespec="seconds"), rep, now_iso),
        )
        conn.commit()
        _bump_mutation_seq()
        created_rem = dict(conn.execute("SELECT * FROM reminders WHERE id=?", (cur.lastrowid,)).fetchone())
    finally:
        conn.close()
    sse_bus.publish("reminders", {"action": "created", "item": created_rem})
    return {"ok": True, "converted_to": "reminder", "reminder": created_rem, **_list_reminders()}


@api.delete("/api/tags/{tag_id}")
def api_delete_tag(tag_id: int):
    init_db()
    conn = db()
    try:
        cur = conn.execute("DELETE FROM sticky_tags WHERE id=?", (tag_id,))
        conn.commit()
        if not cur.rowcount:
            raise HTTPException(404, "贴纸标签不存在")
        _bump_mutation_seq()
    finally:
        conn.close()
    sse_bus.publish("tags", {"action": "deleted", "id": tag_id})
    return {"ok": True, "items": _list_tags()}


@api.get("/api/reminders")
def api_get_reminders():
    init_db()
    _check_due_reminders()
    return {"ok": True, **_list_reminders()}


@api.post("/api/reminders")
def api_create_reminder(item: ReminderCreateIn):
    init_db()
    raw_txt = item.text.strip()
    if not raw_txt:
        raise HTTPException(400, "提醒内容不能为空")
    now_dt = datetime.now()
    try:
        clean_txt, target_dt, rep = parse_reminder_schedule(
            raw_txt,
            seconds_from_now=item.seconds_from_now,
            minutes_from_now=item.minutes_from_now,
            time_hm=item.time_hm,
            repeat_rule=item.repeat_rule,
            now_dt=now_dt,
        )
    except ValueError:
        raise HTTPException(400, "提醒时间格式无效，请使用 HH:MM 或自然语言（如 下午3点半开会）")

    now_iso = now_dt.isoformat(timespec="seconds")
    remind_iso = target_dt.isoformat(timespec="seconds")
    conn = db()
    try:
        cur = conn.execute(
            "INSERT INTO reminders(text, remind_at, repeat_rule, status, created_at) VALUES(?,?,?,'pending',?)",
            (clean_txt, remind_iso, rep, now_iso),
        )
        rid = cur.lastrowid
        conn.commit()
        _bump_mutation_seq()
        created = dict(conn.execute("SELECT * FROM reminders WHERE id=?", (rid,)).fetchone())
    finally:
        conn.close()
    sse_bus.publish("reminders", {"action": "created", "item": created})
    return {"ok": True, "item": created, **_list_reminders()}


@api.post("/api/reminders/{reminder_id}/ack")
def api_ack_reminder(reminder_id: int, item: ReminderAckIn):
    init_db()
    now_dt = datetime.now()
    now_iso = now_dt.isoformat(timespec="seconds")
    act = item.action.strip().lower()
    conn = db()
    try:
        row = conn.execute("SELECT * FROM reminders WHERE id=?", (reminder_id,)).fetchone()
        if not row:
            raise HTTPException(404, "提醒不存在")
        rep_rule = str(row["repeat_rule"] or "once")
        if act == "snooze":
            next_iso = (now_dt + timedelta(minutes=int(item.snooze_minutes))).isoformat(timespec="seconds")
            conn.execute(
                "UPDATE reminders SET status='pending', remind_at=?, fired_at=NULL WHERE id=?",
                (next_iso, reminder_id),
            )
        else:
            next_rec = next_recurring_remind_at(str(row["remind_at"]), rep_rule, now_dt=now_dt)
            if next_rec:
                conn.execute(
                    "UPDATE reminders SET status='pending', remind_at=?, fired_at=NULL WHERE id=?",
                    (next_rec, reminder_id),
                )
            else:
                conn.execute("UPDATE reminders SET status='dismissed' WHERE id=?", (reminder_id,))
            award_progress_event(conn, f"reminder_ack:{reminder_id}:{now_dt.date().isoformat()}", "reminder", 10, now_iso)
        conn.commit()
        _bump_mutation_seq()
    finally:
        conn.close()
    if act != "snooze":
        sync_progression()
    payload = _list_reminders()
    sse_bus.publish("reminders", {"action": act, "id": reminder_id, **payload})
    return {"ok": True, **payload}


@api.delete("/api/reminders/{reminder_id}")
def api_delete_reminder(reminder_id: int):
    init_db()
    conn = db()
    try:
        cur = conn.execute("DELETE FROM reminders WHERE id=?", (reminder_id,))
        conn.commit()
        if not cur.rowcount:
            raise HTTPException(404, "提醒不存在")
        _bump_mutation_seq()
    finally:
        conn.close()
    payload = _list_reminders()
    sse_bus.publish("reminders", {"action": "deleted", "id": reminder_id, **payload})
    return {"ok": True, **payload}


@api.post("/api/pet/mood")
def api_set_pet_mood(item: PetMoodOverrideIn):
    global mood_override, mood_override_until
    mode = item.mode.strip().lower()
    allowed_modes = {
        "auto", "working", "focused", "thinking", "coffee",
        "happy", "slacking", "tired", "resting", "sleepy", "greeting", "celebrating",
    }
    if mode not in allowed_modes:
        raise HTTPException(400, "不支持的状态模式")
    mood_override = mode
    mood_override_until = 0.0 if mode == "auto" else (time.time() + int(item.duration_seconds))
    w = world_payload()
    sse_bus.publish("equipment", {"mood_override": mode})
    return {"ok": True, "mood_override": mode, "world": w}


@api.post("/api/window/on-top")
def api_window_on_top(item: WindowPinIn):
    setting_set("window_on_top", "1" if item.on_top else "0")
    if webview_window is not None:
        with suppress(Exception):
            webview_window.on_top = bool(item.on_top)
    sse_bus.publish("settings", {"window_on_top": bool(item.on_top)})
    return {"ok": True, "window_on_top": bool(item.on_top)}


@api.post("/api/window/mode")
def api_window_mode(item: WindowModeIn):
    mode = item.mode.strip().lower()
    if mode not in {"workbench", "lite", "mini"}:
        raise HTTPException(400, "不支持的界面模式")
    setting_set("ui_mode", mode)
    url_path = "/mini" if mode == "mini" else ("/lite" if mode == "lite" else "/workbench")
    if webview_window is not None:
        _apply_webview_geometry(mode)
    sse_bus.publish("settings", {"ui_mode": mode})
    return {"ok": True, "mode": mode, "url": url_path}


@api.post("/api/window/show")
def api_window_show(mode: str | None = None):
    target_mode = mode.strip().lower() if isinstance(mode, str) and mode.strip() else None
    if target_mode and target_mode not in {"workbench", "lite", "mini"}:
        target_mode = None
    if webview_window is not None:
        with suppress(Exception):
            if target_mode:
                setting_set("ui_mode", target_mode)
                path = "/mini" if target_mode == "mini" else ("/lite" if target_mode == "lite" else "/")
                webview_window.load_url(f"http://127.0.0.1:{PORT}{path}")
                _apply_webview_geometry(target_mode)
            webview_window.show()
            webview_window.restore()
            webview_window.bring_to_front()
        return {"ok": True, "shown": True}
    threading.Thread(target=open_ui, args=(target_mode,), daemon=True, name="ui-reopen").start()
    return {"ok": True, "shown": True}


@api.post("/api/window/hide")
def api_window_hide():
    if webview_window is not None:
        with suppress(Exception):
            webview_window.hide()
        return {"ok": True, "hidden": True}
    return {"ok": True, "hidden": False}


@api.post("/api/window/start-drag")
def api_window_start_drag():
    return {"ok": True, "dragging": _start_native_window_drag()}


@api.get("/api/update-check")
def api_update_check(force: bool = False):
    return check_for_updates(VERSION, force=force)


@api.post("/api/open-external")
def api_open_external(item: ExternalUrlIn):
    url = item.url.strip()
    if not is_allowed_external_url(url):
        raise HTTPException(400, "仅允许打开官方 GitHub 发布页链接")
    with suppress(Exception):
        webbrowser.open(url)
    return {"ok": True, "url": url}


def initiate_graceful_shutdown(tracker_thread: threading.Thread | None = None) -> None:
    """Guarantee WH_MOUSE_LL unhook, final DB flush, and mutex release before Py_FinalizeEx."""
    STOP.set()
    listeners_suspend_for_pet(join_timeout=0.5)
    with suppress(Exception):
        flush_pending()
    if tracker_thread is not None and tracker_thread.is_alive() and threading.current_thread() is not tracker_thread:
        with suppress(Exception):
            tracker_thread.join(timeout=0.8)
    _release_process_mutexes()


atexit.register(initiate_graceful_shutdown)


@api.post("/api/app/quit")
def api_app_quit():
    def _do_quit():
        time.sleep(0.05)
        STOP.set()
        listeners_suspend_for_pet(join_timeout=0.5)
        with suppress(Exception):
            if tray_icon:
                tray_icon.visible = False
                tray_icon.stop()
        with suppress(Exception):
            if webview_window:
                webview_window.destroy()
    threading.Thread(target=_do_quit, daemon=True, name="app-quit").start()
    return {"ok": True, "quitting": True}


def main() -> None:
    enforce_release_integrity()
    if "--self-test" in sys.argv:
        raise SystemExit(self_test())
    _acquire_single_instance_or_wakeup()
    init_db()
    seed_progression_catalog()
    recover_stale_sessions()
    ensure_today()
    set_windows_dpi_awareness()
    run_server()
    if not wait_for_server():
        raise SystemExit("Pelican Workbench local server failed to start")
    if _ensure_tracker_leader():
        listeners_start()
    tracker_thread = threading.Thread(target=tracker, daemon=True, name="tracker")
    tracker_thread.start()
    threading.Thread(target=listener_watchdog, daemon=True, name="listener-watchdog").start()

    try:
        if "--tray" in sys.argv:
            start_tray()
        elif os.name == "nt" and pystray:
            tray_thread = threading.Thread(target=start_tray, daemon=True, name="tray")
            tray_thread.start()
            ui_owned_loop = open_ui()
            if ui_owned_loop:
                STOP.set()
            else:
                while not STOP.wait(0.5):
                    pass
        else:
            ui_owned_loop = open_ui()
            if ui_owned_loop:
                STOP.set()
            else:
                while not STOP.wait(0.5):
                    pass
    finally:
        initiate_graceful_shutdown(tracker_thread)


if __name__ == "__main__":
    main()
