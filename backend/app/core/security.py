"""Password hashing and JWT token handling."""
from datetime import datetime, timedelta
from typing import Any
import time
import bcrypt
from jose import JWTError, jwt
from app.config import get_settings

settings = get_settings()


def get_password_hash(password: str) -> str:
    # bcrypt has a 72-byte limit; hash the utf-8 bytes
    pw_bytes = password.encode("utf-8")
    if len(pw_bytes) > 72:
        pw_bytes = pw_bytes[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    pw_bytes = plain_password.encode("utf-8")
    if len(pw_bytes) > 72:
        pw_bytes = pw_bytes[:72]
    return bcrypt.checkpw(pw_bytes, hashed_password.encode("utf-8"))


def create_access_token(sub: int, email: str, role: str) -> str:
    now = int(time.time())
    expire = now + (settings.access_token_expire_minutes * 60)
    payload = {"sub": str(sub), "email": email, "role": role, "exp": expire, "type": "access"}
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def create_refresh_token(sub: int) -> str:
    now = int(time.time())
    expire = now + (settings.refresh_token_expire_days * 24 * 60 * 60)
    payload = {"sub": str(sub), "exp": expire, "type": "refresh"}
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_token(token: str) -> dict[str, Any] | None:
    try:
        return jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    except JWTError:
        return None
