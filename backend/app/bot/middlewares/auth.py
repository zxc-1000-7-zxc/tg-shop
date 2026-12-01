from typing import Callable, Awaitable, Dict, Any
from aiogram import BaseMiddleware
from aiogram.types import TelegramObject, User as TgUser
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_maker
from app.services.user_service import UserService
from app.models.user import User


class AuthMiddleware(BaseMiddleware):
    """Middleware to attach user to handler data."""

    async def __call__(
        self,
        handler: Callable[[TelegramObject, Dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: Dict[str, Any],
    ) -> Any:
        # Extract Telegram user from event
        tg_user: TgUser | None = data.get("event_from_user")
        if not tg_user:
            return await handler(event, data)

        # Get or create user in DB
        async with async_session_maker() as session:
            user_service = UserService(session)
            user = await user_service.get_by_id(tg_user.id)

            if not user:
                # Create user from Telegram data
                from app.core.security import WebAppUser
                webapp_user = WebAppUser(
                    id=tg_user.id,
                    first_name=tg_user.first_name or "",
                    last_name=tg_user.last_name,
                    username=tg_user.username,
                    language_code=tg_user.language_code,
                    is_premium=tg_user.is_premium,
                )
                user = await user_service.get_or_create_from_webapp(webapp_user)
            else:
                # Update user info
                user.username = tg_user.username
                user.first_name = tg_user.first_name
                user.last_name = tg_user.last_name
                user.language_code = tg_user.language_code
                user.is_premium = tg_user.is_premium or False
                await user_service.update_activity(user.id)

            data["db_user"] = user
            data["db_session"] = session

        return await handler(event, data)