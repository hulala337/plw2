"""Built-in Pomodoro focus companion timer with SQLite cross-restart persistence."""
from __future__ import annotations

import json
import threading
import time
from contextlib import suppress
from datetime import date, datetime
from typing import Callable


class PomodoroTimer:
    """Thread-safe Pomodoro timer synchronized between Workbench UI, SQLite, and PelicanPet."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._phase: str = "idle"  # "idle" | "focus" | "break"
        self._duration_sec: int = 25 * 60
        self._started_mono: float = 0.0
        self._started_epoch: float = 0.0
        self._started_iso: str | None = None
        self._label: str = "专注冲刺"
        self._completed_day: str = date.today().isoformat()
        self._completed_today: int = 0
        self._total_completed: int = 0
        self._persister: Callable[[str], None] | None = None

    def set_persister(self, fn: Callable[[str], None] | None) -> None:
        """Register callback persisting serialized active Pomodoro JSON into SQLite settings."""
        self._persister = fn

    def _emit_persist(self, raw_json: str) -> None:
        fn = self._persister
        if fn is not None:
            with suppress(Exception):
                fn(raw_json)

    def _serialize_unlocked(self) -> str:
        if self._phase == "idle" or self._started_epoch <= 0.0:
            return ""
        return json.dumps(
            {
                "phase": self._phase,
                "duration_sec": self._duration_sec,
                "started_epoch": round(self._started_epoch, 3),
                "started_iso": self._started_iso,
                "label": self._label,
            },
            ensure_ascii=False,
        )

    def _roll_day_unlocked(self) -> None:
        today = date.today().isoformat()
        if self._completed_day != today:
            self._completed_day = today
            self._completed_today = 0

    def start(self, minutes: int = 25, phase: str = "focus", label: str = "") -> dict:
        dur = max(1, min(120, int(minutes))) * 60
        clean_phase = "break" if phase == "break" else "focus"
        clean_label = (label or ("小憩放松" if clean_phase == "break" else "专注冲刺")).strip()[:40]
        with self._lock:
            self._roll_day_unlocked()
            self._phase = clean_phase
            self._duration_sec = dur
            self._started_mono = time.monotonic()
            self._started_epoch = time.time()
            self._started_iso = datetime.now().isoformat(timespec="seconds")
            self._label = clean_label
            snap = self._snapshot_unlocked()
            serialized = self._serialize_unlocked()
        self._emit_persist(serialized)
        return snap

    def stop(self) -> dict:
        with self._lock:
            self._roll_day_unlocked()
            self._phase = "idle"
            self._started_mono = 0.0
            self._started_epoch = 0.0
            self._started_iso = None
            snap = self._snapshot_unlocked()
        self._emit_persist("")
        return snap

    def tick(self) -> dict | None:
        """Advance timer; returns completion event dict when a phase finishes."""
        serialized_to_save: str | None = None
        result: dict | None = None
        with self._lock:
            self._roll_day_unlocked()
            if self._phase == "idle" or self._started_mono <= 0:
                return None
            elapsed = max(0.0, time.monotonic() - self._started_mono)
            if elapsed < self._duration_sec:
                return None
            finished_phase = self._phase
            finished_minutes = max(1, round(self._duration_sec / 60))
            finished_at = datetime.now().isoformat(timespec="seconds")
            if finished_phase == "focus":
                self._completed_today += 1
                self._total_completed += 1
                # Auto-transition into a gentle 5-minute companion break
                self._phase = "break"
                self._duration_sec = 5 * 60
                self._started_mono = time.monotonic()
                self._started_epoch = time.time()
                self._started_iso = finished_at
                self._label = "番茄小憩 · 起身喝口水"
            else:
                self._phase = "idle"
                self._started_mono = 0.0
                self._started_epoch = 0.0
                self._started_iso = None
            serialized_to_save = self._serialize_unlocked()
            result = {
                "finished_phase": finished_phase,
                "finished_minutes": finished_minutes,
                "finished_at": finished_at,
                "total_completed": self._total_completed,
                "status": self._snapshot_unlocked(),
            }
        if serialized_to_save is not None:
            self._emit_persist(serialized_to_save)
        return result

    def status(self) -> dict:
        with self._lock:
            self._roll_day_unlocked()
            return self._snapshot_unlocked()

    def hydrate(self, completed_today: int = 0, total_completed: int = 0, active_json: str = "") -> None:
        """Restore persisted Pomodoro counters AND any running countdown across process restarts."""
        new_serialized: str | None = None
        with self._lock:
            self._completed_day = date.today().isoformat()
            self._completed_today = max(0, int(completed_today))
            self._total_completed = max(self._completed_today, int(total_completed))
            self._phase = "idle"
            self._started_mono = 0.0
            self._started_epoch = 0.0
            self._started_iso = None
            if active_json.strip():
                with suppress(Exception):
                    saved = json.loads(active_json)
                    phase = str(saved.get("phase") or "idle")
                    dur = int(saved.get("duration_sec") or 0)
                    epoch = float(saved.get("started_epoch") or 0.0)
                    label = str(saved.get("label") or "专注冲刺")[:40]
                    started_iso = saved.get("started_iso")
                    if phase in ("focus", "break") and dur > 0 and epoch > 0.0:
                        elapsed = max(0.0, time.time() - epoch)
                        if elapsed < dur:
                            self._phase = phase
                            self._duration_sec = dur
                            self._started_epoch = epoch
                            self._started_mono = time.monotonic() - elapsed
                            self._started_iso = str(started_iso) if started_iso else None
                            self._label = label
                        else:
                            new_serialized = ""
        if new_serialized is not None:
            self._emit_persist(new_serialized)

    def _snapshot_unlocked(self) -> dict:
        if self._phase == "idle" or self._started_mono <= 0:
            return {
                "active": False,
                "phase": "idle",
                "label": self._label,
                "duration_seconds": self._duration_sec,
                "remaining_seconds": 0,
                "progress_pct": 0.0,
                "started_at": None,
                "completed_today": self._completed_today,
                "total_completed": self._total_completed,
            }
        elapsed = max(0.0, time.monotonic() - self._started_mono)
        rem = max(0, int(round(self._duration_sec - elapsed)))
        pct = round(min(100.0, (elapsed / max(1, self._duration_sec)) * 100.0), 1)
        return {
            "active": True,
            "phase": self._phase,
            "label": self._label,
            "duration_seconds": self._duration_sec,
            "remaining_seconds": rem,
            "progress_pct": pct,
            "started_at": self._started_iso,
            "completed_today": self._completed_today,
            "total_completed": self._total_completed,
        }


pomodoro_timer = PomodoroTimer()
