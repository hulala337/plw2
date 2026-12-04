"""Database policy and re-entrant thread-local WAL connection reuse."""
from __future__ import annotations

import atexit
import sqlite3
import threading
from contextlib import suppress
from pathlib import Path


class PooledSQLiteConnection(sqlite3.Connection):
    """Reusable, re-entrant thread-local SQLite connection avoiding per-tick handle churn."""

    _pool_path: str = ""
    _pool_configured: bool = False
    _lease_depth: int = 0
    _closed: bool = False

    def close(self) -> None:  # noqa: D401
        """Release one lease; rollback unfinished work only when outermost lease exits."""
        self._lease_depth = max(0, getattr(self, "_lease_depth", 1) - 1)
        if self._lease_depth == 0 and not getattr(self, "_closed", False):
            with suppress(Exception):
                if self.in_transaction:
                    self.rollback()

    def real_close(self) -> None:
        self._lease_depth = 0
        self._closed = True
        with suppress(Exception):
            if self.in_transaction:
                self.rollback()
        with suppress(Exception):
            super().close()


def configure_connection(conn: sqlite3.Connection) -> sqlite3.Connection:
    with suppress(Exception):
        conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA temp_store=MEMORY")
    conn.execute("PRAGMA cache_size=-4000")
    with suppress(Exception):
        conn.execute("PRAGMA mmap_size=67108864")
        conn.execute("PRAGMA wal_autocheckpoint=1000")
    conn.execute("PRAGMA busy_timeout=30000")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


class ThreadLocalConnectionManager:
    """Maintains one warm WAL SQLite connection per thread for the active DB_PATH."""

    def __init__(self) -> None:
        self._local = threading.local()
        self._all_lock = threading.Lock()
        self._all_conns: set[PooledSQLiteConnection] = set()

    def get(self, db_path: Path | str) -> PooledSQLiteConnection:
        target = str(Path(db_path).resolve())
        cached: PooledSQLiteConnection | None = getattr(self._local, "conn", None)
        if cached is not None:
            if not getattr(cached, "_closed", False) and getattr(cached, "_pool_path", "") == target:
                cached._lease_depth = getattr(cached, "_lease_depth", 0) + 1
                return cached
            cached.real_close()
            with self._all_lock:
                self._all_conns.discard(cached)
            self._local.conn = None

        Path(target).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(
            target,
            timeout=30,
            check_same_thread=False,
            factory=PooledSQLiteConnection,
        )
        conn.row_factory = sqlite3.Row
        configure_connection(conn)
        conn._pool_path = target
        conn._pool_configured = True
        conn._lease_depth = 1
        conn._closed = False
        self._local.conn = conn
        with self._all_lock:
            self._all_conns.add(conn)
        return conn

    def close_all(self) -> None:
        with self._all_lock:
            conns = list(self._all_conns)
            self._all_conns.clear()
        for c in conns:
            c.real_close()
        with suppress(Exception):
            self._local.conn = None


connection_manager = ThreadLocalConnectionManager()
atexit.register(connection_manager.close_all)
