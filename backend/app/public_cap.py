"""Daily cap on AI calls from the public website, so visitors can't use up the Gemini quota.

Requests that reach the back end through Cloudflare (the public site at ceylon-sync.pages.dev,
via the tunnel) carry a `CF-Connecting-IP` header; on a hosted server set PUBLIC_MODE=true so every
request is treated as public. Local use (the team's own demo) is never capped. Only routes that may call Gemini are counted. Limits reset every UTC day and can be
changed in .env: PUBLIC_AI_DAILY_CAP (all visitors together) and PUBLIC_AI_PER_IP_CAP.
"""

from __future__ import annotations

import os
import re
import threading
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

# (method, path pattern) of every route that can call Gemini.
AI_ROUTES: list[tuple[str, re.Pattern[str]]] = [
    ("POST", re.compile(r"^/api/extract$")),
    ("POST", re.compile(r"^/api/factory/check$")),
    ("POST", re.compile(r"^/api/ask$")),
    ("POST", re.compile(r"^/api/ask/voice$")),
    ("POST", re.compile(r"^/api/payslip/audio$")),
    ("*", re.compile(r"^/api/payslip/[^/]+/audio$")),
    ("POST", re.compile(r"^/api/speak$")),
    ("GET", re.compile(r"^/api/demo/insights$")),
    ("GET", re.compile(r"^/api/market/tea-prices$")),
]

MESSAGE = (
    "The public demo has reached today's limit for AI requests (it runs on a free Gemini quota). "
    "Everything that doesn't need AI still works, and the limit resets tomorrow."
)


def _int_env(name: str, default: int) -> int:
    try:
        return max(0, int(os.environ.get(name, default)))
    except ValueError:
        return default


def is_ai_route(method: str, path: str) -> bool:
    return any((m == "*" or m == method) and p.match(path) for m, p in AI_ROUTES)


def public_mode() -> bool:
    """PUBLIC_MODE=true on a hosted server (e.g. Render): every request counts as public."""
    return os.environ.get("PUBLIC_MODE", "").strip().lower() in ("1", "true", "yes")


def visitor_ip(request: Request) -> str | None:
    """The visitor's IP for public requests; None for local use (never capped).

    Public means: the server runs with PUBLIC_MODE, or the request came through Cloudflare.
    The Pages Function forwards the original visitor's IP as X-Visitor-Ip.
    """
    cf_ip = request.headers.get("cf-connecting-ip")
    if not cf_ip and not public_mode():
        return None
    forwarded = (request.headers.get("x-forwarded-for") or "").split(",")[0].strip()
    client = request.client.host if request.client else ""
    return request.headers.get("x-visitor-ip") or cf_ip or forwarded or client or "unknown"


class PublicAICap:
    """Thread-safe daily counters: one for all public visitors, one per visitor IP."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._day = ""
        self._total = 0
        self._per_ip: dict[str, int] = defaultdict(int)

    def _roll(self) -> None:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        if today != self._day:
            self._day, self._total = today, 0
            self._per_ip.clear()

    def try_take(self, ip: str) -> bool:
        """Count one AI request for this IP; False if a limit is already reached."""
        daily = _int_env("PUBLIC_AI_DAILY_CAP", 60)
        per_ip = _int_env("PUBLIC_AI_PER_IP_CAP", 15)
        with self._lock:
            self._roll()
            if self._total >= daily or self._per_ip[ip] >= per_ip:
                return False
            self._total += 1
            self._per_ip[ip] += 1
            return True

    def reset(self) -> None:
        with self._lock:
            self._day, self._total = "", 0
            self._per_ip.clear()


CAP = PublicAICap()


class PublicAICapMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        ip = visitor_ip(request)
        if ip is not None and is_ai_route(request.method, request.url.path) and not CAP.try_take(ip):
            return JSONResponse(status_code=429, content={"detail": MESSAGE})
        return await call_next(request)
