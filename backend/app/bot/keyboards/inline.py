from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
from app.core.config import settings


def get_main_keyboard() -> InlineKeyboardMarkup:
    """Main menu keyboard with WebApp button."""
    return InlineKeyboardMarkup(inline_keyboard=[
        [
            InlineKeyboardButton(
                text="🛍 Открыть каталог",
                web_app=WebAppInfo(url=settings.webapp_public_url),
            )
        ],
        [
            InlineKeyboardButton(text="📦 Мои заказы", callback_data="my_orders"),
            InlineKeyboardButton(text="⚙️ Настройки", callback_data="settings"),
        ],
        [
            InlineKeyboardButton(text="ℹ️ О нас", callback_data="about"),
            InlineKeyboardButton(text="📞 Поддержка", callback_data="support"),
        ],
    ])


def get_webapp_keyboard() -> InlineKeyboardMarkup:
    """Keyboard with just WebApp button."""
    return InlineKeyboardMarkup(inline_keyboard=[
        [
            InlineKeyboardButton(
                text="🛍 Открыть приложение",
                web_app=WebAppInfo(url=settings.webapp_public_url),
            )
        ]
    ])


def get_back_keyboard() -> InlineKeyboardMarkup:
    """Back to main menu keyboard."""
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="« Назад в меню", callback_data="back_to_main")],
    ])