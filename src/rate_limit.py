"""Lightweight thread-safe in-memory sliding-window rate limiter.

Designed for single-node FastAPI deployments (e.g. Docker Compose + Caddy).
For multi-instance horizontal scaling, swap the backing store for Redis.
"""

from __future__ import annotations

import math
import threading
import time
from collections import defaultdict, deque


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window_seconds: int = 3600) -> tuple[bool, int]:
        """Return `(allowed, retry_after_seconds)` for the given key."""
        if limit <= 0:
            return False, window_seconds
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, math.ceil(window_seconds - (now - bucket[0])))
                return False, retry_after
            bucket.append(now)
            return True, 0


rate_limiter = SlidingWindowRateLimiter()
