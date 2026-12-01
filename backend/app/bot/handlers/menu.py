from aiogram import Router, F
from aiogram.types import CallbackQuery
from aiogram.filters import Command

from app.bot.keyboards.inline import get_main_keyboard, get_back_keyboard

router = Router(name="menu")


@router.callback_query(F.data == "my_orders")
async def callback_my_orders(callback: CallbackQuery):
    """Handle 'My Orders' button."""
    await callback.message.edit_text(
        "📦 <b>Мои заказы</b>\n\nЗдесь будут отображаться ваши заказы.\nФункция в разработке.",
        parse_mode="HTML",
        reply_markup=get_back_keyboard(),
    )
    await callback.answer()


@router.callback_query(F.data == "settings")
async def callback_settings(callback: CallbackQuery):
    """Handle 'Settings' button."""
    await callback.message.edit_text(
        "⚙️ <b>Настройки</b>\n\nНастройки доступны внутри Mini App.\nОткройте приложение для изменения параметров.",
        parse_mode="HTML",
        reply_markup=get_back_keyboard(),
    )
    await callback.answer()


@router.callback_query(F.data == "about")
async def callback_about(callback: CallbackQuery):
    """Handle 'About' button."""
    await callback.message.edit_text(
        "ℹ️ <b>О нас</b>\n\n«тест» — это демонстрационный Telegram Mini App\n"
        "для каталога товаров с чёрно-жёлтым дизайном.\n\n"
        "Версия: 1.0.0",
        parse_mode="HTML",
        reply_markup=get_back_keyboard(),
    )
    await callback.answer()


@router.callback_query(F.data == "support")
async def callback_support(callback: CallbackQuery):
    """Handle 'Support' button."""
    await callback.message.edit_text(
        "📞 <b>Поддержка</b>\n\nПо вопросам обращайтесь:\n"
        "• Email: support@example.com\n"
        "• Telegram: @support_bot",
        parse_mode="HTML",
        reply_markup=get_back_keyboard(),
    )
    await callback.answer()