import os
import re
import hmac
import hashlib
import base64
import json
import time
from typing import Optional, Dict, Any, Callable
from urllib.parse import urlparse

try:
    from fastapi import HTTPException, Security, Depends, status
    from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
    FASTAPI_AVAILABLE = True
    security = HTTPBearer(auto_error=False)
except ImportError:
    FASTAPI_AVAILABLE = False
    HTTPException = Exception
    Security = lambda x: None
    Depends = lambda x: None
    status = None
    security = None

_raw_jwt_secret = os.environ.get("ADMIN_JWT_SECRET", "")
if not _raw_jwt_secret:
    _env = os.environ.get("APP_ENV", os.environ.get("ENVIRONMENT", "development")).lower()
    if _env in ("production", "prod", "staging"):
        raise RuntimeError(
            "FATAL: ADMIN_JWT_SECRET environment variable is not set. "
            "Refusing to start in production without a secure secret."
        )
    else:
        import warnings
        warnings.warn(
            "ADMIN_JWT_SECRET is not set — using insecure default. "
            "This is acceptable only in local development.",
            stacklevel=2,
        )
        _raw_jwt_secret = "cortenex_ai_local_dev_only_insecure_jwt_secret_2026"
JWT_SECRET = _raw_jwt_secret
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_SECONDS = 60 * 60 * 24 * 7  # 7 days


def validate_password_strength(password: str) -> Optional[str]:
    """Return error message if password does not meet strength rules, else None."""
    if not password or len(password) < 10:
        return "Password must be at least 10 characters long."
    if not re.search(r"[A-Z]", password):
        return "Password must contain at least one uppercase letter."
    if not re.search(r"[a-z]", password):
        return "Password must contain at least one lowercase letter."
    if not re.search(r"[0-9]", password):
        return "Password must contain at least one digit."
    if not re.search(r"[^A-Za-z0-9]", password):
        return "Password must contain at least one special character."
    return None


def is_safe_url(url: Optional[str], allow_relative: bool = True) -> bool:
    """Validate URL to allow only safe http/https schemes (or relative paths) and block javascript:/data:."""
    if not url or not isinstance(url, str):
        return True
    cleaned = url.strip()
    if not cleaned:
        return True
    lower = cleaned.lower()
    if lower.startswith(("javascript:", "data:", "vbscript:", "file:")):
        return False
    if allow_relative and cleaned.startswith("/") and not cleaned.startswith("//"):
        return True
    parsed = urlparse(cleaned)
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


def hash_password(password: str, salt: Optional[str] = None) -> str:
    """Generate secure password hash using PBKDF2-HMAC-SHA256."""
    if not salt:
        salt = base64.b64encode(os.urandom(16)).decode("utf-8")
    pwd_bytes = password.encode("utf-8")
    salt_bytes = salt.encode("utf-8")
    derived = hashlib.pbkdf2_hmac("sha256", pwd_bytes, salt_bytes, 100000)
    hash_b64 = base64.b64encode(derived).decode("utf-8")
    return f"{salt}${hash_b64}"


def verify_password(plain_password: str, hashed_str: str) -> bool:
    """Verify password against stored salt$hash."""
    try:
        parts = hashed_str.split("$")
        if len(parts) != 2:
            return False
        salt, _ = parts
        expected = hash_password(plain_password, salt)
        return hmac.compare_digest(expected, hashed_str)
    except Exception:
        return False


def _b64_url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("utf-8")


def _b64_url_decode(data: str) -> bytes:
    padding = 4 - (len(data) % 4)
    if padding < 4:
        data += "=" * padding
    return base64.urlsafe_b64decode(data)


def create_access_token(payload: Dict[str, Any]) -> str:
    """Generate self-contained signed HS256 JWT with token_version (tv)."""
    header = {"typ": "JWT", "alg": "HS256"}
    body = payload.copy()
    now = int(time.time())
    body.setdefault("iat", now)
    body.setdefault("exp", now + JWT_EXPIRATION_SECONDS)
    body.setdefault("tv", 1)

    header_b64 = _b64_url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64_url_encode(json.dumps(body, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")

    signature = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = _b64_url_encode(signature)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_access_token(token: str) -> Dict[str, Any]:
    """Decode and verify HS256 JWT."""
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token structure")

        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
        expected_sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
        actual_sig = _b64_url_decode(sig_b64)

        if not hmac.compare_digest(expected_sig, actual_sig):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token signature mismatch")

        payload_bytes = _b64_url_decode(payload_b64)
        payload = json.loads(payload_bytes.decode("utf-8"))

        now = int(time.time())
        if payload.get("exp", 0) < now:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired")

        return payload
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication failure")


async def get_current_admin(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> Dict[str, Any]:
    """Dependency for securing admin endpoints with token_version revocation check."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(credentials.credentials)

    # Verify token_version against persisted admin user (supports session revocation on logout/password change)
    try:
        from admin_db import admin_db
        user = await admin_db.get_admin_user_by_id(payload.get("sub", ""))
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Admin account no longer exists.")
        current_tv = int(user.get("token_version", 1))
        token_tv = int(payload.get("tv", 1))
        if token_tv != current_tv:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been invalidated. Please log in again.",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except HTTPException:
        raise
    except RuntimeError:
        # Fail closed if postgres pool is uninitialized
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Authentication service unavailable.")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session verification failed.")

    return payload


def require_role(*allowed_roles: str) -> Callable:
    """Dependency enforcing role-based access control on privileged endpoints."""
    async def _check_role(current_admin: Dict[str, Any] = Depends(get_current_admin)) -> Dict[str, Any]:
        role = (current_admin.get("role") or "").lower()
        if role not in [r.lower() for r in allowed_roles]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this operation."
            )
        return current_admin
    return _check_role
