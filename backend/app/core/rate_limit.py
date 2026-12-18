import time
from collections import defaultdict
from threading import Lock
from fastapi import HTTPException, Request, status

from app.core.cache import _get_client

_memory_buckets: dict[str, tuple[int, float]] = defaultdict(lambda: (0, 0.0))
_memory_lock = Lock()


def rate_limit(key_prefix: str, max_requests: int = 30, window_seconds: int = 60):
    """FastAPI dependency enforcing per-IP rate limiting via Redis (with in-memory fallback)."""

    def _dependency(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        bucket_key = f"rl:{key_prefix}:{client_ip}"

        redis_client = _get_client()
        if redis_client is not None:
            try:
                count = redis_client.incr(bucket_key)
                if count == 1:
                    redis_client.expire(bucket_key, window_seconds)
                if count > max_requests:
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail="Too many requests. Please wait a moment and try again.",
                    )
                return
            except HTTPException:
                raise
            except Exception:
                pass

        now = time.monotonic()
        with _memory_lock:
            count, reset_at = _memory_buckets[bucket_key]
            if now >= reset_at:
                count = 0
                reset_at = now + window_seconds
            count += 1
            _memory_buckets[bucket_key] = (count, reset_at)
            if count > max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )

    return _dependency
