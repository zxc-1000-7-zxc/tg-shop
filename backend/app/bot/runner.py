import asyncio
import logging
from contextlib import asynccontextmanager

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.fsm.storage.memory import MemoryStorage

from app.core.config import settings
from app.bot import (
    start,
    menu,
    webapp,
    AuthMiddleware,
)

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.app_debug else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def create_bot():
    """Create and configure bot instance."""
    if not settings.bot_token:
        raise ValueError("BOT_TOKEN is not set in environment variables")

    bot = Bot(
        token=settings.bot_token,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )

    dp = Dispatcher(storage=MemoryStorage())

    # Register middlewares
    dp.update.middleware(AuthMiddleware())

    # Register routers
    dp.include_router(start.router)
    dp.include_router(menu.router)
    dp.include_router(webapp.router)

    try:
        # Verify bot token
        me = await bot.get_me()
        logger.info(f"Bot started: @{me.username} ({me.id})")
        yield bot, dp
    finally:
        await bot.session.close()
        logger.info("Bot stopped")


async def run_polling():
    """Run bot in polling mode."""
    async with create_bot() as (bot, dp):
        # Delete webhook if exists
        await bot.delete_webhook(drop_pending_updates=True)
        # Start polling
        await dp.start_polling(bot)


async def set_webhook(webhook_url: str):
    """Set webhook for bot."""
    async with create_bot() as (bot, dp):
        await bot.set_webhook(
            url=webhook_url,
            allowed_updates=dp.resolve_used_update_types(),
            drop_pending_updates=True,
        )
        logger.info(f"Webhook set to {webhook_url}")


async def delete_webhook():
    """Delete webhook."""
    if not settings.bot_token:
        return
    bot = Bot(token=settings.bot_token)
    await bot.delete_webhook()
    await bot.session.close()
    logger.info("Webhook deleted")


if __name__ == "__main__":
    asyncio.run(run_polling())