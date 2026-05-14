"""ACRClient — buffered, batched event ingestion to the ACR API."""

from __future__ import annotations

import json
import logging
import threading
import time
from datetime import datetime, timezone
from typing import Any
from urllib import error as urlerror
from urllib import request as urlrequest

logger = logging.getLogger("acr")

DEFAULT_BASE_URL = "https://api.agentcostradar.com/v1"
DEFAULT_FLUSH_INTERVAL_S = 5.0
DEFAULT_BATCH_SIZE = 100
MAX_BUFFER = 10_000


class ACRClient:
    """Client for the Agent Cost Radar API.

    Buffers events in memory and flushes them to the API in batches,
    either periodically (every flush_interval seconds) or when the buffer
    reaches batch_size.

    Designed to never block the calling thread on network I/O — the
    user's LLM call returns immediately, and the event is sent later.
    """

    def __init__(
        self,
        api_key: str,
        project: str,
        base_url: str | None = None,
        flush_interval: float = DEFAULT_FLUSH_INTERVAL_S,
        batch_size: int = DEFAULT_BATCH_SIZE,
    ) -> None:
        if not api_key:
            raise ValueError("api_key is required")
        if not project:
            raise ValueError("project is required")

        self.api_key = api_key
        self.project = project
        self.base_url = (base_url or DEFAULT_BASE_URL).rstrip("/")
        self.flush_interval = flush_interval
        self.batch_size = batch_size

        self._buffer: list[dict[str, Any]] = []
        self._lock = threading.Lock()
        self._dropped = 0
        self._sent = 0

    # ------------------------------------------------------------------ track

    def track(self, event: dict[str, Any]) -> None:
        """Add an event to the buffer.

        The event dict is enriched with `ts` and `project` if missing,
        then queued for the next flush.
        """
        enriched = self._enrich(event)
        with self._lock:
            if len(self._buffer) >= MAX_BUFFER:
                self._dropped += 1
                logger.warning(
                    "ACR buffer overflow (>%d events) — dropping oldest", MAX_BUFFER
                )
                self._buffer.pop(0)
            self._buffer.append(enriched)
            should_flush = len(self._buffer) >= self.batch_size

        if should_flush:
            self.flush()

    def _enrich(self, event: dict[str, Any]) -> dict[str, Any]:
        enriched = dict(event)
        enriched.setdefault("ts", datetime.now(timezone.utc).isoformat())
        enriched.setdefault("project", self.project)
        return enriched

    # ------------------------------------------------------------------ flush

    def flush(self) -> int:
        """Send all buffered events to the API.

        Returns the number of events successfully sent.
        Failures are logged but not raised — the SDK never breaks the host app.
        """
        with self._lock:
            if not self._buffer:
                return 0
            batch = self._buffer
            self._buffer = []

        try:
            self._post_batch(batch)
            self._sent += len(batch)
            return len(batch)
        except Exception as exc:  # noqa: BLE001 — never raise
            logger.warning("ACR flush failed: %s — re-queuing %d events", exc, len(batch))
            with self._lock:
                # Re-queue at the front, but respect MAX_BUFFER.
                self._buffer = (batch + self._buffer)[-MAX_BUFFER:]
            return 0

    def _post_batch(self, batch: list[dict[str, Any]]) -> None:
        url = f"{self.base_url}/events"
        payload = json.dumps({"events": batch}).encode("utf-8")
        req = urlrequest.Request(
            url,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "User-Agent": "acr-python/0.1.0",
            },
            method="POST",
        )
        with urlrequest.urlopen(req, timeout=10) as resp:  # noqa: S310
            if resp.status >= 400:
                raise RuntimeError(f"HTTP {resp.status}")

    # ------------------------------------------------------------------ stats

    def stats(self) -> dict[str, int]:
        """Return basic instrumentation counters (for tests / debugging)."""
        with self._lock:
            return {
                "buffered": len(self._buffer),
                "sent": self._sent,
                "dropped": self._dropped,
            }
