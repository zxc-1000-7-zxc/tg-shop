from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import validate_telegram_webapp_data
from app.schemas.user import WebAppAuthRequest, WebAppAuthResponse, UserRead
from app.services.user_service import UserService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/webapp", response_model=WebAppAuthResponse)
async def auth_webapp(
    request: WebAppAuthRequest,
    db: AsyncSession = Depends(get_db),
):
    """Authenticate user via Telegram Web App initData."""
    if not settings.bot_token:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bot token not configured",
        )

    # Validate initData
    init_data = validate_telegram_webapp_data(request.init_data, settings.bot_token)
    if not init_data or not init_data.user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid initData",
        )

    # Get or create user
    user_service = UserService(db)
    user = await user_service.get_or_create_from_webapp(init_data.user)

    # Create token
    token = await user_service.create_token(user, settings.bot_token)

    return WebAppAuthResponse(
        access_token=token,
        user=UserRead.model_validate(user),
    )


@router.get("/me", response_model=UserRead)
async def get_current_user(
    current_user = Depends(lambda: None),  # Will be overridden by deps.get_current_user
):
    """Get current authenticated user."""
    # This endpoint uses the get_current_user dependency from deps
    pass


@router.post("/refresh", response_model=WebAppAuthResponse)
async def refresh_token(
    current_user = Depends(lambda: None),  # Will be overridden by deps.get_current_user
    db: AsyncSession = Depends(get_db),
):
    """Refresh access token."""
    user_service = UserService(db)
    token = await user_service.create_token(current_user, settings.bot_token)
    return WebAppAuthResponse(
        access_token=token,
        user=UserRead.model_validate(current_user),
    )