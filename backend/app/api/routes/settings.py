from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.settings import UserSettings
from app.models.user import User
from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingsRead(BaseModel):
    notifications_enabled: bool
    marketing_notifications: bool
    order_notifications: bool
    theme: str
    language: str
    currency: str
    show_profile: bool
    analytics_consent: bool
    custom_data: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)


class SettingsUpdate(BaseModel):
    notifications_enabled: Optional[bool] = None
    marketing_notifications: Optional[bool] = None
    order_notifications: Optional[bool] = None
    theme: Optional[str] = None
    language: Optional[str] = None
    currency: Optional[str] = None
    show_profile: Optional[bool] = None
    analytics_consent: Optional[bool] = None
    custom_data: Optional[Dict[str, Any]] = None


@router.get("", response_model=SettingsRead)
async def get_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user settings."""
    if not current_user.settings:
        # Create default settings
        settings = UserSettings(user_id=current_user.id)
        db.add(settings)
        await db.flush()
        await db.refresh(settings)
        current_user.settings = settings

    return current_user.settings


@router.patch("", response_model=SettingsRead)
async def update_settings(
    data: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user settings."""
    if not current_user.settings:
        settings = UserSettings(user_id=current_user.id)
        db.add(settings)
        await db.flush()
        await db.refresh(settings)
        current_user.settings = settings

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(current_user.settings, key, value)

    await db.flush()
    await db.refresh(current_user.settings)
    return current_user.settings