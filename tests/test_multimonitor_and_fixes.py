from __future__ import annotations

import os
import tempfile
import time
import unittest
from datetime import date, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

try:
    from tests.test_pet_fusion_api import _make_client
except ImportError:
    from test_pet_fusion_api import _make_client

import workbench.application as app_mod
from workbench.monitors import calibrate_cursor_step, find_monitor_at, normalize_monitor_spec


class TestMultiMonitorAndFunctionalFixes(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self._orig_data_dir = app_mod.DATA_DIR
        self._orig_db_path = app_mod.DB_PATH
        tmp_path = Path(self._tmp.name)
        app_mod.DATA_DIR = tmp_path
        app_mod.DB_PATH = tmp_path / "test_fixes.db"
        app_mod.connection_manager.close_all()
        app_mod._schema_initialized_for.clear()
        app_mod._settings_cache.clear()
        app_mod._growth_cache = None
        app_mod.pet_input_last_ts = 0.0
        app_mod.pet_privacy_guard = False
        app_mod.mood_override = "auto"
        app_mod.mood_override_until = 0.0
        app_mod.last_xy = None
        app_mod.last_move_ts = 0.0
        app_mod.last_monitor_spec = None
        app_mod.last_monitor_index = None
        app_mod.pomodoro_timer.stop()
        app_mod.init_db(force=True)
        app_mod.seed_progression_catalog()
        app_mod.ensure_today()
        self.client = _make_client(app_mod.api)

    def tearDown(self) -> None:
        app_mod.pomodoro_timer.stop()
        app_mod.connection_manager.close_all()
        app_mod.DATA_DIR = self._orig_data_dir
        app_mod.DB_PATH = self._orig_db_path
        self._tmp.cleanup()

    def test_heterogeneous_4k_1080p_seam_warp_and_dpi_ppi_parity(self) -> None:
        mon_4k = normalize_monitor_spec(
            {
                "index": 0,
                "name": "DISPLAY_4K_27",
                "primary": True,
                "left": 0,
                "top": 0,
                "right": 3840,
                "bottom": 2160,
                "effective_dpi": 192,  # 200% scaling
                "ppi": 163.0,          # 27-inch 4K
            }
        )
        mon_1080 = normalize_monitor_spec(
            {
                "index": 1,
                "name": "DISPLAY_FHD_27",
                "primary": False,
                "left": 3840,
                "top": 0,
                "right": 5760,
                "bottom": 1080,
                "effective_dpi": 96,   # 100% scaling
                "ppi": 81.5,           # 27-inch 1080p
            }
        )

        # 1. Win11 proportional seam-warp: (3839, 2000) -> (3840, 1000) is 1mm hand move, NOT 1000px!
        log_px, phys_m, switched = calibrate_cursor_step(
            (3839, 2000), mon_4k, 100.0, (3840, 1000), mon_1080, 100.016
        )
        self.assertEqual(switched, 1)
        self.assertLess(log_px, 5.0, "Cross-seam Y-warp must not inflate cursor_distance_px by 1000px")
        self.assertLess(phys_m, 0.002)

        # 2. Same physical travel (~6.23 cm = 2.454 in) on 27" 4K vs 27" 1080p produces matching logical px & meters!
        px_4k, m_4k, sw_4k = calibrate_cursor_step((500, 500), mon_4k, 100.0, (900, 500), mon_4k, 100.05)
        px_fhd, m_fhd, sw_fhd = calibrate_cursor_step((4000, 500), mon_1080, 100.0, (4200, 500), mon_1080, 100.05)
        self.assertEqual(sw_4k, 0)
        self.assertEqual(sw_fhd, 0)
        self.assertAlmostEqual(px_4k, 200.0, places=2)
        self.assertAlmostEqual(px_fhd, 200.0, places=2)
        self.assertAlmostEqual(m_4k, m_fhd, places=4)

        # 3. Negative secondary monitor + stale sleep/wake teleport (>1.5s gap) resets cleanly
        mon_left_neg = normalize_monitor_spec(
            {"index": 2, "left": -1920, "top": -240, "right": 0, "bottom": 840, "effective_dpi": 120, "ppi": 92.0}
        )
        self.assertIsNotNone(find_monitor_at([mon_left_neg, mon_4k], -850, -100))
        stale_px, stale_m, stale_sw = calibrate_cursor_step(
            (-1500, -100), mon_left_neg, 100.0, (3200, 1800), mon_4k, 106.0
        )
        self.assertEqual(stale_sw, 1)
        self.assertEqual(stale_px, 0.0)
        self.assertEqual(stale_m, 0.0)

    def test_pet_input_pulse_cursor_meters_and_monitor_tracking(self) -> None:
        res = self.client.post(
            "/api/pet/input-pulse",
            json={
                "keys_delta": 10,
                "text_chars_delta": 8,
                "cursor_distance_px_delta": 1200.0,
                "cursor_distance_m_delta": 0.3125,
                "monitor_switches_delta": 2,
                "cursor_x": 640,
                "cursor_y": 420,
                "privacy_active": False,
            },
        )
        self.assertEqual(res.status_code, 200)
        app_mod.persist_tracker_tick(app_mod.today_key(), f"{app_mod.today_key()}T10:00", "focus", 1.0, 1)

        dash = self.client.get("/api/dashboard?range=today").json()
        self.assertAlmostEqual(dash["summary"]["cursor_distance_px"], 1200.0, places=1)
        self.assertAlmostEqual(dash["summary"]["cursor_distance_m"], 0.3125, places=3)
        self.assertEqual(dash["summary"]["monitor_switches"], 2)
        self.assertEqual(dash["display"]["current_cursor"], {"x": 640, "y": 420})

    def test_cross_midnight_session_split_xp_and_safe_forget_today(self) -> None:
        yesterday_dt = datetime.combine(date.today() - timedelta(days=1), datetime.min.time()) + timedelta(hours=23, minutes=20)
        y_iso = yesterday_dt.isoformat(timespec="seconds")
        y_epoch = yesterday_dt.timestamp()

        conn = app_mod.db()
        cur = conn.execute("INSERT INTO focus_sessions(started_at, active_seconds) VALUES(?, ?)", (y_iso, 1900.0))
        old_sid = cur.lastrowid
        conn.commit()
        conn.close()

        xp_before = self.client.get("/api/growth").json()["profile"]["xp"]
        today_str = app_mod.today_key()
        new_sid, new_started, new_active, _, _, _, rolled = app_mod.rollover_midnight_session(
            old_sid, y_epoch, 1900.0, y_epoch + 1900.0, 42, ["ai_coding"], cur_day=today_str
        )
        self.assertTrue(rolled)
        self.assertNotEqual(new_sid, old_sid)
        self.assertEqual(new_active, 0.0)

        xp_after = self.client.get("/api/growth").json()["profile"]["xp"]
        self.assertGreater(xp_after, xp_before, "Closing >=30m focus session must award Session + Milestone XP")

        # Today's longest_focus_seconds must NOT include yesterday's 1900s!
        dash_today = self.client.get("/api/dashboard?range=today").json()
        self.assertEqual(dash_today["longest_focus_seconds"], 0)

        # Forget Today must NOT delete yesterday's rolled-over session!
        self.assertEqual(self.client.post("/api/forget-today").status_code, 200)
        conn = app_mod.db()
        preserved = conn.execute("SELECT * FROM focus_sessions WHERE id=?", (old_sid,)).fetchone()
        conn.close()
        self.assertIsNotNone(preserved, "Forget Today must preserve yesterday's session history")
        self.assertEqual(preserved["ended_reason"], "midnight_rollover")

    def test_active_pomodoro_survives_restart_hydration(self) -> None:
        r = self.client.post("/api/pomodoro/start", json={"minutes": 25, "phase": "focus", "label": "跨重启冲刺"})
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["active"])

        # Simulate process restart wiping RAM state, then re-running init_db(force=True)
        app_mod.pomodoro_timer._phase = "idle"
        app_mod.pomodoro_timer._started_mono = 0.0
        app_mod.init_db(force=True)

        restored = self.client.get("/api/pomodoro/status").json()
        self.assertTrue(restored["active"], "Running Pomodoro countdown must survive app restart")
        self.assertEqual(restored["phase"], "focus")
        self.assertEqual(restored["label"], "跨重启冲刺")
        self.assertGreater(restored["remaining_seconds"], 1400)

    def test_universal_outfit_visual_skin_and_10_states(self) -> None:
        conn = app_mod.db()
        now_ts = datetime.now().isoformat(timespec="seconds")
        for itype, iid in [("pelican", "scholar_pelican"), ("outfit", "captain_coat")]:
            conn.execute("INSERT OR IGNORE INTO unlocks(item_type,item_id,unlocked_at) VALUES(?,?,?)", (itype, iid, now_ts))
        conn.commit()
        conn.close()
        app_mod._bump_mutation_seq()

        # Equipping captain_coat on classic pelican projects visual_pelican_skin='captain_pelican'
        eq_out = self.client.patch("/api/equipment", json={"slot": "outfit", "item_id": "captain_coat"})
        self.assertEqual(eq_out.status_code, 200)
        w1 = self.client.get("/api/world").json()
        self.assertEqual(w1["pelican"], "classic")
        self.assertEqual(w1["outfit"], "captain_coat")
        self.assertEqual(w1["visual_pelican_skin"], "captain_pelican")

        # Switching to scholar_pelican immediately clears overriding costume so visual_pelican_skin updates at once!
        self.assertEqual(self.client.patch("/api/equipment", json={"slot": "pelican", "item_id": "scholar_pelican"}).status_code, 200)
        w_immediate = self.client.get("/api/world").json()
        self.assertEqual(w_immediate["outfit"], "default")
        self.assertEqual(w_immediate["visual_pelican_skin"], "scholar_pelican")
        eq_def = self.client.patch("/api/equipment", json={"slot": "outfit", "item_id": "default"})
        self.assertEqual(eq_def.status_code, 200)
        w2 = self.client.get("/api/world").json()
        self.assertEqual(w2["visual_pelican_skin"], "scholar_pelican")

        # Pure Lite edition must never inherit stale 'workbench' ui_mode from a shared pelican.db
        app_mod.setting_set("ui_mode", "workbench")
        app_mod.setting_set("lite_ui_mode", "lite")
        self.assertEqual(app_mod._resolve_startup_mode(), "lite")

        for state_mode in ("thinking", "coffee", "happy", "sleepy", "greeting", "celebrating", "focused", "tired"):
            rm = self.client.post("/api/pet/mood", json={"mode": state_mode, "duration_seconds": 30})
            self.assertEqual(rm.status_code, 200)
            self.assertEqual(rm.json()["world"]["pelican_state"], state_mode)

    def test_weather_fallback_and_autostart_entry_script(self) -> None:
        # Offline / mock fallback returns valid visual weather without failing
        with patch("workbench.weather._http_get_json", return_value=None):
            rw = self.client.get("/api/weather?city=北京")
            self.assertEqual(rw.status_code, 200)
            body = rw.json()
            self.assertTrue(body["ok"])
            self.assertTrue(body["enabled"])
            self.assertIn("temperature", body)

        # Disabling weather makes zero external calls and returns enabled=False
        self.client.patch("/api/settings", json={"weather_enabled": False, "weather_city": "上海"})
        rw_off = self.client.get("/api/weather").json()
        self.assertFalse(rw_off["enabled"])

        # Autostart launch command in Python mode must point to root app.py, never workbench/application.py!
        cmd = app_mod.app_launch_command()
        if "python" in Path(app_mod.sys.executable).name.lower():
            self.assertIn(str((app_mod.BASE / "app.py").resolve()), cmd)
            self.assertNotIn("application.py", cmd)

    def test_v4_updater_onboarding_and_frameless_mini_endpoints(self) -> None:
        from workbench.updater import is_newer_version, parse_semver

        self.assertEqual(parse_semver("v4.0.0"), (4, 0, 0))
        self.assertTrue(is_newer_version("4.1.0", "4.0.0"))
        self.assertFalse(is_newer_version("3.9.1", "4.0.0"))

        with patch(
            "workbench.updater._fetch_latest_release_json",
            return_value={
                "tag_name": "v9.9.9",
                "name": "Pelican Workbench v9.9.9",
                "html_url": "https://github.com/hulala337/plw2/releases/tag/v9.9.9",
                "published_at": "2026-12-05T08:00:00Z",
                "body": "Test release notes",
            },
        ):
            ru = self.client.get("/api/update-check?force=1")
            self.assertEqual(ru.status_code, 200)
            body = ru.json()
            self.assertTrue(body["ok"])
            self.assertTrue(body["has_update"])
            self.assertEqual(body["latest_version"], "9.9.9")

        with patch("workbench.updater._fetch_latest_release_json", return_value=None):
            ru_off = self.client.get("/api/update-check?force=1")
            self.assertEqual(ru_off.status_code, 200)
            self.assertTrue(ru_off.json()["offline"])
            self.assertFalse(ru_off.json()["has_update"])

        with patch("workbench.application.webbrowser.open", return_value=True):
            ok_ext = self.client.post("/api/open-external", json={"url": "https://github.com/hulala337/plw2/releases/latest"})
            self.assertEqual(ok_ext.status_code, 200)
        bad_ext = self.client.post("/api/open-external", json={"url": "https://evil.example.com/phish"})
        self.assertEqual(bad_ext.status_code, 400)

        self.assertFalse(self.client.get("/api/settings").json()["onboarding_done"])
        self.assertEqual(self.client.patch("/api/settings", json={"onboarding_done": True}).status_code, 200)
        self.assertTrue(self.client.get("/api/settings").json()["onboarding_done"])
        self.assertEqual(self.client.post("/api/window/start-drag").status_code, 200)
        self.assertEqual(self.client.post("/api/window/hide").status_code, 200)


if __name__ == "__main__":
    unittest.main()
