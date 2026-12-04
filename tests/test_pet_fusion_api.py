import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit

try:
    from fastapi.testclient import TestClient as _StarletteTestClient
except Exception:
    _StarletteTestClient = None

import workbench.application as app_mod


class _InProcessAsgiResponse:
    def __init__(self, status_code: int, headers: dict[str, str], body: bytes) -> None:
        self.status_code = status_code
        self.headers = headers
        self._body = body

    @property
    def text(self) -> str:
        return self._body.decode("utf-8", errors="replace")

    def json(self):
        return json.loads(self._body.decode("utf-8"))


class _InProcessAsgiClient:
    """Zero-dependency ASGI test client fallback when httpx is not installed locally."""

    def __init__(self, asgi_app) -> None:
        self._app = asgi_app

    def request(self, method: str, path: str, json_body=None) -> _InProcessAsgiResponse:
        parts = urlsplit(path)
        raw = json.dumps(json_body).encode("utf-8") if json_body is not None else b""
        headers = [(b"host", b"testserver")]
        if json_body is not None:
            headers.append((b"content-type", b"application/json"))
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": method.upper(),
            "scheme": "http",
            "path": parts.path or "/",
            "raw_path": (parts.path or "/").encode("ascii", errors="ignore"),
            "query_string": parts.query.encode("ascii", errors="ignore"),
            "headers": headers,
            "client": ("127.0.0.1", 50000),
            "server": ("testserver", 80),
        }
        sent = False
        status_code = 500
        resp_headers: dict[str, str] = {}
        chunks: list[bytes] = []

        async def receive():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": raw, "more_body": False}
            return {"type": "http.disconnect"}

        async def send(msg):
            nonlocal status_code
            if msg["type"] == "http.response.start":
                status_code = int(msg["status"])
                for k, v in msg.get("headers", []):
                    resp_headers[k.decode("latin1").lower()] = v.decode("latin1")
            elif msg["type"] == "http.response.body":
                chunks.append(msg.get("body", b""))

        asyncio.run(self._app(scope, receive, send))
        return _InProcessAsgiResponse(status_code, resp_headers, b"".join(chunks))

    def get(self, path: str) -> _InProcessAsgiResponse:
        return self.request("GET", path)

    def post(self, path: str, json=None) -> _InProcessAsgiResponse:
        return self.request("POST", path, json_body=json)

    def patch(self, path: str, json=None) -> _InProcessAsgiResponse:
        return self.request("PATCH", path, json_body=json)

    def delete(self, path: str) -> _InProcessAsgiResponse:
        return self.request("DELETE", path)


def _make_client(asgi_app):
    if _StarletteTestClient is not None:
        return _StarletteTestClient(asgi_app)
    return _InProcessAsgiClient(asgi_app)


class TestPelicanFusionAndUpgrades(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db_path = app_mod.DB_PATH
        app_mod.DB_PATH = Path(self.tmp.name) / "test_pelican.db"
        app_mod.pet_input_last_ts = 0.0
        app_mod.pet_privacy_guard = False
        app_mod.mcp_agent_active_until = 0.0
        app_mod.mood_override = "auto"
        app_mod.mood_override_until = 0.0
        app_mod.casual_scroll_streak = 0
        app_mod.last_key_press_ts = 0.0
        app_mod.last_mouse_activity_ts = 0.0
        app_mod.pomodoro_timer.stop()
        with app_mod.pending_lock:
            for k in app_mod.pending:
                app_mod.pending[k] = 0
            app_mod.pending_key_counts.clear()
        app_mod.init_db(force=True)
        app_mod.seed_progression_catalog()
        app_mod.ensure_today()
        self.client = _make_client(app_mod.api)

    def tearDown(self):
        app_mod.pet_input_last_ts = 0.0
        app_mod.pet_privacy_guard = False
        app_mod.mcp_agent_active_until = 0.0
        app_mod.mood_override = "auto"
        app_mod.mood_override_until = 0.0
        app_mod.casual_scroll_streak = 0
        app_mod.pomodoro_timer.stop()
        app_mod.connection_manager.close_all()
        app_mod.DB_PATH = self.orig_db_path
        self.tmp.cleanup()

    def test_single_source_input_pulse_and_privacy_guard(self):
        r = self.client.post(
            "/api/pet/input-pulse",
            json={
                "keys_delta": 520,
                "text_chars_delta": 480,
                "backspace_delta": 12,
                "enter_delta": 8,
                "space_delta": 20,
                "left_click_delta": 15,
                "right_click_delta": 3,
                "scroll_events_delta": 6,
                "scroll_distance_px_delta": 720.0,
                "cursor_distance_px_delta": 1850.5,
                "privacy_active": False,
            },
        )
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["input_source"], "pelican_pet")
        self.assertTrue(body["pynput_suspended"])
        self.assertEqual(body["fishing"]["rods_available"], 6)
        self.assertEqual(body["fishing"]["keys_toward_rod"], 20)

        h = self.client.get("/api/health").json()
        self.assertEqual(h["input_source"], "pelican_pet")
        self.assertTrue(h["keyboard_listener"])
        self.assertTrue(h["mouse_listener"])

        day = app_mod.today_key()
        app_mod.persist_tracker_tick(day, f"{day}T10:00", "focus", 1.0, 1)
        dash = self.client.get("/api/dashboard?range=today").json()
        self.assertEqual(dash["summary"]["keys"], 520)
        self.assertEqual(dash["summary"]["text_chars"], 480)
        self.assertEqual(dash["summary"]["left_click"], 15)
        self.assertEqual(dash["summary"]["right_click"], 3)
        self.assertAlmostEqual(dash["summary"]["cursor_distance_px"], 1850.5, places=1)

        r_priv = self.client.post(
            "/api/pet/input-pulse",
            json={"keys_delta": 300, "text_chars_delta": 300, "privacy_active": True},
        )
        self.assertEqual(r_priv.status_code, 200)
        self.assertEqual(r_priv.json()["fishing"]["keys_toward_rod"], 20)
        app_mod.persist_tracker_tick(day, f"{day}T10:01", "focus", 1.0, 0)
        dash_after = self.client.get("/api/dashboard?range=today").json()
        self.assertEqual(dash_after["summary"]["keys"], 520)

    def test_expanded_lv24_catalog_rare_catch_unlock_and_quick_cast(self):
        gp = self.client.get("/api/growth").json()
        self.assertEqual(gp["profile"]["max_level"], 24)
        self.assertGreaterEqual(len(gp["collection"]["scenes"]), 9)
        self.assertGreaterEqual(len(gp["collection"]["pelicans"]), 8)
        self.assertGreaterEqual(len(gp["collection"]["decorations"]), 16)
        self.assertGreaterEqual(len(gp["collection"]["accessories"]), 6)
        self.assertGreaterEqual(len(gp["collection"]["effects"]), 6)
        self.assertGreaterEqual(len(gp["unlock_catalog"]), 48)
        self.assertGreaterEqual(len(gp["achievement_catalog"]), 12)

        # Catching rare golden_koi unlocks golden_crown & golden_rod_trophy immediately at Lv.1
        rc = self.client.post("/api/pet/fishing/catch", json={"catch_id": "golden_koi", "rare": True, "use_rod": True})
        self.assertEqual(rc.status_code, 200)
        unlocked_ids = {u["item_id"] for u in rc.json()["newly_unlocked"]}
        self.assertIn("golden_crown", unlocked_ids)
        self.assertIn("golden_rod_trophy", unlocked_ids)

        # Catching rare silver_feather_fish unlocks feather_brooch & feather_quill
        rc2 = self.client.post("/api/pet/fishing/catch", json={"catch_id": "silver_feather_fish", "rare": True, "use_rod": True})
        self.assertEqual(rc2.status_code, 200)
        unlocked_ids2 = {u["item_id"] for u in rc2.json()["newly_unlocked"]}
        self.assertIn("feather_brooch", unlocked_ids2)
        self.assertIn("feather_quill", unlocked_ids2)

        # Studio Quick-Cast endpoint consumes 1 rod and returns catch details
        qcast = self.client.post("/api/pet/fishing/cast")
        self.assertEqual(qcast.status_code, 200)
        self.assertTrue(qcast.json()["ok"])
        self.assertIn("catch_name", qcast.json())
        self.assertEqual(qcast.json()["fishing"]["rods_available"], 2)

        # Equip newly unlocked accessory & decoration
        eq1 = self.client.patch("/api/equipment", json={"slot": "accessory", "item_id": "feather_brooch"})
        self.assertEqual(eq1.status_code, 200)
        eq2 = self.client.patch("/api/equipment", json={"slot": "decoration", "item_id": "feather_quill"})
        self.assertEqual(eq2.status_code, 200)

        ps = self.client.get("/api/pet/status").json()
        self.assertEqual(ps["equipment"]["accessory"], "feather_brooch")
        self.assertIn("feather_quill", ps["equipment"]["decorations"])

        un = self.client.delete("/api/equipment/accessory")
        self.assertEqual(un.status_code, 200)
        ps2 = self.client.get("/api/pet/status").json()
        self.assertIsNone(ps2["equipment"]["accessory"])

        rf = self.client.post("/api/pet/fishing/feed", json={"catch_id": "golden_koi", "count": 1})
        self.assertEqual(rf.status_code, 200)
        self.assertEqual(rf.json()["lucky_casts_added"], 3)

    def test_pomodoro_persistence_mcp_ai_coding_and_sse(self):
        p_start = self.client.post("/api/pomodoro/start", json={"minutes": 25, "phase": "focus", "label": "深度编码"})
        self.assertEqual(p_start.status_code, 200)
        self.assertTrue(p_start.json()["active"])
        self.assertEqual(p_start.json()["phase"], "focus")

        world = self.client.get("/api/world").json()
        self.assertTrue(world["pomodoro"]["active"])
        self.assertEqual(world["work_state"], "working")

        p_stop = self.client.post("/api/pomodoro/stop")
        self.assertEqual(p_stop.status_code, 200)
        self.assertFalse(p_stop.json()["active"])

        # Simulate persisted Pomodoro event and verify hydration across init_db(force=True)
        conn = app_mod.db()
        now_iso = f"{app_mod.today_key()}T09:30:00"
        app_mod.award_progress_event(conn, f"pomodoro:completed:1:{now_iso}", "pomodoro", 45, now_iso)
        conn.commit()
        conn.close()
        app_mod.pomodoro_timer.hydrate(0, 0)
        app_mod.init_db(force=True)
        p_hydrated = self.client.get("/api/pomodoro/status").json()
        self.assertEqual(p_hydrated["completed_today"], 1)
        self.assertEqual(p_hydrated["total_completed"], 1)

        # MCP AI coding sync classifies activity as ai_coding on 24h timeline
        rm = self.client.post(
            "/api/pet/mcp-sync",
            json={"agent_status": "working", "agent_summary": "Refactoring SQLite pool", "pelican_skin": "classic"},
        )
        self.assertEqual(rm.status_code, 200)
        self.assertTrue(rm.json()["ai_coding_active"])
        cat = app_mod.classify_activity("code.exe", "", False)
        self.assertEqual(cat, "ai_coding")

        day = app_mod.today_key()
        app_mod.persist_tracker_tick(day, f"{day}T14:20", cat, 310.0, 5)
        dash = self.client.get("/api/dashboard?range=today").json()
        app_cats = {a["category"]: a["seconds"] for a in dash["apps"]}
        self.assertGreaterEqual(app_cats.get("ai_coding", 0), 310.0)

        gp = self.client.get("/api/growth").json()
        ach_ids = {a["achievement_id"] for a in gp["achievements"]}
        self.assertIn("ai_pair_coder", ach_ids)

        sse_res = self.client.get("/api/events?once=true")
        self.assertEqual(sse_res.status_code, 200)
        self.assertIn("text/event-stream", sse_res.headers.get("content-type", ""))
        self.assertIn("event: connected", sse_res.text)

    def test_thread_local_sqlite_connection_reuse_and_no_leak(self):
        c1 = app_mod.db()
        c1.close()
        c2 = app_mod.db()
        c2.close()
        self.assertIs(c1, c2)
        self.assertEqual(len(app_mod.connection_manager._all_conns), 1)

    def test_slacking_detection_and_mood_override(self):
        import time

        # 1. Entertainment keyword detection -> slacking
        self.assertEqual(app_mod.classify_activity("msedge.exe", "哔哩哔哩 bilibili", True), "slacking")
        self.assertEqual(app_mod.classify_activity("steam.exe", "Steam", True), "slacking")

        # 2. Behavioral casual mouse-scroll with zero typing -> slacking
        app_mod.last_key_press_ts = time.time() - 60.0
        app_mod.last_mouse_activity_ts = time.time()
        app_mod.casual_scroll_streak = 5
        self.assertEqual(app_mod.classify_activity("chrome.exe", "Feed", True), "slacking")

        # Typing resets slacking back to web/working
        app_mod.queue_input(keys=3)
        self.assertEqual(app_mod.casual_scroll_streak, 0)
        self.assertEqual(app_mod.classify_activity("chrome.exe", "Docs", True), "web")

        # Persist slacking ticks and verify world_payload tracks slacking_seconds_today
        day = app_mod.today_key()
        app_mod.persist_tracker_tick(day, f"{day}T15:10", "slacking", 120.0, 4)
        dash = self.client.get("/api/dashboard?range=today").json()
        self.assertGreaterEqual(dash["world"]["slacking_seconds_today"], 120)

        # 3. Preview mood override endpoint
        m_slack = self.client.post("/api/pet/mood", json={"mode": "slacking", "duration_seconds": 60})
        self.assertEqual(m_slack.status_code, 200)
        self.assertEqual(m_slack.json()["world"]["pelican_state"], "slacking")
        self.assertEqual(m_slack.json()["world"]["work_state"], "slacking")

        m_rest = self.client.post("/api/pet/mood", json={"mode": "resting", "duration_seconds": 60})
        self.assertEqual(m_rest.status_code, 200)
        self.assertEqual(m_rest.json()["world"]["pelican_state"], "resting")

        m_auto = self.client.post("/api/pet/mood", json={"mode": "auto"})
        self.assertEqual(m_auto.status_code, 200)
        self.assertEqual(m_auto.json()["mood_override"], "auto")

    def test_sticky_tags_crud_and_reposition(self):
        t_create = self.client.post("/api/tags", json={"text": "下午三点评审原型", "color": "mint"})
        self.assertEqual(t_create.status_code, 200)
        item = t_create.json()["item"]
        tid = item["id"]
        self.assertEqual(item["text"], "下午三点评审原型")
        self.assertEqual(item["color"], "mint")

        # Reposition via drag coordinates & mark done
        t_patch = self.client.patch(f"/api/tags/{tid}", json={"pos_x": 36.5, "pos_y": 24.2, "done": True})
        self.assertEqual(t_patch.status_code, 200)
        patched = t_patch.json()["item"]
        self.assertAlmostEqual(patched["pos_x"], 36.5, places=1)
        self.assertAlmostEqual(patched["pos_y"], 24.2, places=1)
        self.assertEqual(patched["done"], 1)

        dash = self.client.get("/api/dashboard?range=today").json()
        self.assertEqual(len(dash["tags"]), 1)

        t_del = self.client.delete(f"/api/tags/{tid}")
        self.assertEqual(t_del.status_code, 200)
        self.assertEqual(len(t_del.json()["items"]), 0)

    def test_reminders_due_alert_snooze_and_dismiss(self):
        from datetime import datetime, timedelta

        r_create = self.client.post("/api/reminders", json={"text": "喝水拉伸活动肩膀", "seconds_from_now": 5})
        self.assertEqual(r_create.status_code, 200)
        rem_id = r_create.json()["item"]["id"]
        self.assertEqual(len(r_create.json()["pending"]), 1)

        # Backdate remind_at so _check_due_reminders triggers immediately
        past_iso = (datetime.now() - timedelta(seconds=3)).isoformat(timespec="seconds")
        conn = app_mod.db()
        conn.execute("UPDATE reminders SET remind_at=? WHERE id=?", (past_iso, rem_id))
        conn.commit()
        conn.close()

        newly_fired = app_mod._check_due_reminders()
        self.assertEqual(len(newly_fired), 1)
        self.assertEqual(newly_fired[0]["id"], rem_id)

        # World payload must switch pelican into exaggerated reminder_alert state!
        world_due = self.client.get("/api/world").json()
        self.assertEqual(world_due["pelican_state"], "reminder_alert")
        self.assertEqual(len(world_due["fired_reminders"]), 1)
        self.assertEqual(world_due["fired_reminders"][0]["text"], "喝水拉伸活动肩膀")

        # Snooze reminder -> returns to pending and clears reminder_alert
        r_snooze = self.client.post(f"/api/reminders/{rem_id}/ack", json={"action": "snooze", "snooze_minutes": 5})
        self.assertEqual(r_snooze.status_code, 200)
        self.assertEqual(len(r_snooze.json()["fired"]), 0)
        self.assertEqual(len(r_snooze.json()["pending"]), 1)
        self.assertNotEqual(self.client.get("/api/world").json()["pelican_state"], "reminder_alert")

        # Fire again and dismiss permanently
        conn = app_mod.db()
        conn.execute("UPDATE reminders SET remind_at=? WHERE id=?", (past_iso, rem_id))
        conn.commit()
        conn.close()
        app_mod._check_due_reminders()

        r_ack = self.client.post(f"/api/reminders/{rem_id}/ack", json={"action": "dismiss"})
        self.assertEqual(r_ack.status_code, 200)
        self.assertEqual(len(r_ack.json()["fired"]), 0)
        self.assertEqual(len(r_ack.json()["pending"]), 0)

        # Window pin toggle
        r_pin = self.client.post("/api/window/on-top", json={"on_top": True})
        self.assertEqual(r_pin.status_code, 200)
        self.assertTrue(r_pin.json()["window_on_top"])
        self.assertTrue(self.client.get("/api/world").json()["window_on_top"])


if __name__ == "__main__":
    unittest.main()
