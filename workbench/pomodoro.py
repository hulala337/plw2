"""Built-in Pomodoro focus companion timer."""
from __future__ import annotations

import threading
import time
from datetime import date, datetime


class PomodoroTimer:
    """Thread-safe Pomodoro timer synchronized between Workbench UI and PelicanPet."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._phase: str = "idle"  # "idle" | "focus" | "break"
        self._duration_sec: int = 25 * 60
        self._started_mono: float = 0.0
        self._started_iso: str | None = None
        self._label: str = "专注冲刺"
        self._completed_day: str = date.today().isoformat()
        self._completed_today: int = 0
        self._total_completed: int = 0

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
            self._started_iso = datetime.now().isoformat(timespec="seconds")
            self._label = clean_label
            return self._snapshot_unlocked()

    def stop(self) -> dict:
        with self._lock:
            self._roll_day_unlocked()
            self._phase = "idle"
            self._started_mono = 0.0
            self._started_iso = None
            return self._snapshot_unlocked()

    def tick(self) -> dict | None:
        """Advance timer; returns completion event dict when a phase finishes."""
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
                self._started_iso = finished_at
                self._label = "番茄小憩 · 起身喝口水"
            else:
                self._phase = "idle"
                self._started_mono = 0.0
                self._started_iso = None
            return {
                "finished_phase": finished_phase,
                "finished_minutes": finished_minutes,
                "finished_at": finished_at,
                "total_completed": self._total_completed,
                "status": self._snapshot_unlocked(),
            }

    def status(self) -> dict:
        with self._lock:
            self._roll_day_unlocked()
            return self._snapshot_unlocked()

    def hydrate(self, completed_today: int = 0, total_completed: int = 0) -> None:
        """Restore persisted Pomodoro counters from SQLite on database init/switch."""
        with self._lock:
            self._completed_day = date.today().isoformat()
            self._completed_today = max(0, int(completed_today))
            self._total_completed = max(self._completed_today, int(total_completed))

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
