import hmac
import hashlib
import json
import time
from urllib.parse import parse_qsl, unquote
from typing import Optional, Dict, Any
from dataclasses import dataclass

from app.core.config import settings


@dataclass
class WebAppUser:
    id: int
    first_name: str
    last_name: Optional[str] = None
    username: Optional[str] = None
    language_code: Optional[str] = None
    is_premium: Optional[bool] = None
    photo_url: Optional[str] = None


@dataclass
class WebAppInitData:
    query_id: Optional[str] = None
    user: Optional[WebAppUser] = None
    receiver: Optional[WebAppUser] = None
    chat: Optional[WebAppUser] = None
    chat_type: Optional[str] = None
    chat_instance: Optional[str] = None
    start_param: Optional[str] = None
    can_send_after: Optional[int] = None
    auth_date: int = 0
    hash: str = ""


def validate_telegram_webapp_data(init_data: str, bot_token: str, max_age: int = 86400) -> Optional[WebAppInitData]:
    """
    Validate Telegram Web App initData.
    Returns parsed data if valid, None otherwise.
    """
    try:
        parsed = dict(parse_qsl(init_data, strict_parsing=True))
    except ValueError:
        return None

    received_hash = parsed.pop("hash", "")
    if not received_hash:
        return None

    # Check auth_date
    auth_date_str = parsed.get("auth_date", "0")
    try:
        auth_date = int(auth_date_str)
    except ValueError:
        return None

    if time.time() - auth_date > max_age:
        return None

    # Build data check string
    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(parsed.items()))

    # Calculate secret key
    secret_key = hmac.new(
        key=b"WebAppData",
        msg=bot_token.encode(),
        digestmod=hashlib.sha256
    ).digest()

    # Calculate hash
    calculated_hash = hmac.new(
        key=secret_key,
        msg=data_check_string.encode(),
        digestmod=hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        return None

    # Parse user data
    user_data = None
    if "user" in parsed:
        try:
            user_json = json.loads(unquote(parsed["user"]))
            user_data = WebAppUser(**user_json)
        except (json.JSONDecodeError, TypeError):
            pass

    return WebAppInitData(
        query_id=parsed.get("query_id"),
        user=user_data,
        auth_date=auth_date,
        hash=received_hash,
        start_param=parsed.get("start_param"),
        chat_type=parsed.get("chat_type"),
        chat_instance=parsed.get("chat_instance"),
    )


def create_webapp_token(user_id: int, bot_token: str) -> str:
    """Create a JWT token for WebApp user session."""
    from jose import jwt
    import time

    payload = {
        "sub": str(user_id),
        "iat": int(time.time()),
        "exp": int(time.time()) + settings.access_token_expire_minutes * 60,
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_webapp_token(token: str) -> Optional[int]:
    """Decode JWT token and return user_id."""
    from jose import jwt, JWTError

    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        return int(payload.get("sub", 0))
    except (JWTError, ValueError, TypeError):
        return None