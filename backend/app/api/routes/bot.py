from fastapi import APIRouter, Request, HTTPException, Header
from aiogram import Bot, Dispatcher
from aiogram.types import Update
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties

from app.core.config import settings
from app.bot import start, menu, webapp, AuthMiddleware

router = APIRouter(prefix="/bot", tags=["Bot Webhook"])

# Bot instance for webhook
bot_instance: Bot | None = None
dp_instance: Dispatcher | None = None


async def get_bot_and_dispatcher() -> tuple[Bot, Dispatcher]:
    """Get or create bot and dispatcher instances."""
    global bot_instance, dp_instance

    if bot_instance is None or dp_instance is None:
        if not settings.bot_token:
            raise HTTPException(
                status_code=500,
                detail="Bot token not configured"
            )

        bot_instance = Bot(
            token=settings.bot_token,
            default=DefaultBotProperties(parse_mode=ParseMode.HTML),
        )

        dp_instance = Dispatcher()
        dp_instance.update.middleware(AuthMiddleware())
        dp_instance.include_router(start.router)
        dp_instance.include_router(menu.router)
        dp_instance.include_router(webapp.router)

    return bot_instance, dp_instance


@router.post("/webhook")
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(None),
):
    """Handle Telegram webhook updates."""
    # Verify secret token if configured
    if settings.bot_webhook_secret and x_telegram_bot_api_secret_token != settings.bot_webhook_secret:
        raise HTTPException(status_code=403, detail="Invalid secret token")

    try:
        data = await request.json()
        update = Update.model_validate(data)

        bot, dp = await get_bot_and_dispatcher()
        await dp.feed_update(bot, update)

        return {"ok": True}
    except Exception as e:
        # Log error but return 200 to prevent Telegram from retrying
        import logging
        logging.error(f"Webhook error: {e}")
        return {"ok": True}


@router.post("/set-webhook")
async def set_webhook():
    """Set webhook URL for the bot."""
    if not settings.bot_token:
        raise HTTPException(status_code=500, detail="Bot token not configured")

    webhook_url = f"https://{settings.webapp_public_url.replace('https://', '').replace('http://', '')}/bot/webhook"

    bot = Bot(token=settings.bot_token)
    try:
        await bot.set_webhook(
            url=webhook_url,
            secret_token=settings.bot_webhook_secret,
            drop_pending_updates=True,
            allowed_updates=["message", "callback_query", "web_app_data"],
        )
        return {"ok": True, "url": webhook_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await bot.session.close()


@router.post("/delete-webhook")
async def delete_webhook():
    """Delete webhook."""
    if not settings.bot_token:
        raise HTTPException(status_code=500, detail="Bot token not configured")

    bot = Bot(token=settings.bot_token)
    try:
        await bot.delete_webhook()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await bot.session.close()


@router.get("/webhook-info")
async def webhook_info():
    """Get current webhook info."""
    if not settings.bot_token:
        raise HTTPException(status_code=500, detail="Bot token not configured")

    bot = Bot(token=settings.bot_token)
    try:
        info = await bot.get_webhook_info()
        return info.model_dump()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        await bot.session.close()