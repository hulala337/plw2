"""Lightweight thread-safe Server-Sent Events (SSE) broadcaster."""
from __future__ import annotations

import asyncio
import json
import threading
import time
from typing import AsyncIterator


class EventBroadcaster:
    """Pushes low-latency state updates to subscribed Web UI and Desktop Pet clients."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._subscribers: set[tuple[asyncio.AbstractEventLoop, asyncio.Queue[str]]] = set()
        self._seq: int = 0

    def has_subscribers(self) -> bool:
        return bool(self._subscribers)

    def publish(self, event_type: str, data: dict | None = None) -> int:
        with self._lock:
            self._seq += 1
            seq = self._seq
            subs = list(self._subscribers)
        if not subs:
            return seq
        envelope = json.dumps(
            {"seq": seq, "type": event_type, "ts": round(time.time(), 3), "data": data or {}},
            ensure_ascii=False,
        )
        frame = f"id: {seq}\nevent: {event_type}\ndata: {envelope}\n\n"
        stale: list[tuple[asyncio.AbstractEventLoop, asyncio.Queue[str]]] = []
        for loop, q in subs:
            if loop.is_closed():
                stale.append((loop, q))
                continue
            try:
                loop.call_soon_threadsafe(self._enqueue_nowait, q, frame)
            except RuntimeError:
                stale.append((loop, q))
        if stale:
            with self._lock:
                for item in stale:
                    self._subscribers.discard(item)
        return seq

    @staticmethod
    def _enqueue_nowait(q: asyncio.Queue[str], frame: str) -> None:
        if q.full():
            try:
                q.get_nowait()
            except asyncio.QueueEmpty:
                pass
        try:
            q.put_nowait(frame)
        except asyncio.QueueFull:
            pass

    async def subscribe(self, stop_event: threading.Event, once: bool = False) -> AsyncIterator[str]:
        loop = asyncio.get_running_loop()
        q: asyncio.Queue[str] = asyncio.Queue(maxsize=64)
        entry = (loop, q)
        with self._lock:
            self._subscribers.add(entry)
            seq = self._seq
        try:
            hello = json.dumps({"seq": seq, "type": "connected", "ts": round(time.time(), 3)}, ensure_ascii=False)
            yield f"id: {seq}\nevent: connected\ndata: {hello}\n\n"
            if once:
                return
            while not stop_event.is_set():
                try:
                    frame = await asyncio.wait_for(q.get(), timeout=15.0)
                    yield frame
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            with self._lock:
                self._subscribers.discard(entry)


sse_bus = EventBroadcaster()
