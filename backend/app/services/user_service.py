from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import Optional
from app.models.user import User
from app.models.settings import UserSettings
from app.schemas.user import UserCreate, UserUpdate
from app.core.security import create_webapp_token


class UserService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, user_id: int) -> Optional[User]:
        query = select(User).options(selectinload(User.settings)).where(User.id == user_id)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_or_create_from_webapp(self, webapp_user) -> User:
        user = await self.get_by_id(webapp_user.id)
        if not user:
            user = User(
                id=webapp_user.id,
                username=webapp_user.username,
                first_name=webapp_user.first_name,
                last_name=webapp_user.last_name,
                language_code=webapp_user.language_code,
                is_premium=webapp_user.is_premium or False,
                photo_url=webapp_user.photo_url,
            )
            self.db.add(user)
            await self.db.flush()

            # Create default settings
            settings = UserSettings(user_id=user.id)
            self.db.add(settings)
            await self.db.flush()
        else:
            # Update user info
            user.username = webapp_user.username
            user.first_name = webapp_user.first_name
            user.last_name = webapp_user.last_name
            user.language_code = webapp_user.language_code
            user.is_premium = webapp_user.is_premium or False
            user.photo_url = webapp_user.photo_url
            await self.db.flush()

        await self.db.refresh(user, ["settings"])
        return user

    async def update(self, user_id: int, data: UserUpdate) -> Optional[User]:
        user = await self.get_by_id(user_id)
        if not user:
            return None
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(user, key, value)
        await self.db.flush()
        await self.db.refresh(user)
        return user

    async def create_token(self, user: User, bot_token: str) -> str:
        return create_webapp_token(user.id, bot_token)

    async def update_activity(self, user_id: int) -> None:
        from datetime import datetime
        user = await self.get_by_id(user_id)
        if user:
            user.last_activity_at = datetime.utcnow()
            await self.db.flush()