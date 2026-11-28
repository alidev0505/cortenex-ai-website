"""
Thread-safe in-memory sliding-window rate limiter for FastAPI endpoints.
Reliable across async workers without private SlowAPI internals.
"""

import time
import threading
from collections import defaultdict, deque
from typing import Deque, Dict
from fastapi import HTTPException, Request, status


class SlidingWindowLimiter:
    def __init__(self, max_requests: int, window_seconds: int, detail: str = "Too many requests. Please wait before trying again."):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.detail = detail
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _client_key(self, request: Request, scope: str) -> str:
        forwarded = request.headers.get("x-forwarded-for", "")
        ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        return f"{scope}:{ip}"

    def check(self, request: Request, scope: str = "default") -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        key = self._client_key(request, scope)
        with self._lock:
            q = self._hits[key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=self.detail,
                )
            q.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


login_limiter = SlidingWindowLimiter(
    max_requests=10,
    window_seconds=60,
    detail="Too many login attempts. Please wait 60 seconds before trying again.",
)
public_form_limiter = SlidingWindowLimiter(
    max_requests=20,
    window_seconds=60,
    detail="Too many submissions. Please wait a moment.",
)
cro_event_limiter = SlidingWindowLimiter(
    max_requests=120,
    window_seconds=60,
    detail="Event rate limit exceeded.",
)

