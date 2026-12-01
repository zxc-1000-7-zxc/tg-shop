from aiogram import Router, F
from aiogram.types import Message, CallbackQuery
from aiogram.filters import CommandStart, Command

from app.bot.keyboards.inline import get_main_keyboard, get_webapp_keyboard

router = Router(name="start")


@router.message(CommandStart())
async def cmd_start(message: Message):
    """Handle /start command."""
    welcome_text = (
        "👋 <b>Добро пожаловать в «тест»!</b>\n\n"
        "Это Telegram Mini App — мобильный каталог товаров с удобным интерфейсом.\n\n"
        "Нажмите кнопку ниже, чтобы открыть приложение:"
    )

    await message.answer(
        welcome_text,
        parse_mode="HTML",
        reply_markup=get_webapp_keyboard(),
    )


@router.message(Command("menu"))
async def cmd_menu(message: Message):
    """Handle /menu command."""
    await message.answer(
        "🏠 <b>Главное меню</b>\n\nВыберите действие:",
        parse_mode="HTML",
        reply_markup=get_main_keyboard(),
    )


@router.callback_query(F.data == "back_to_main")
async def callback_back_to_main(callback: CallbackQuery):
    """Handle back to main menu."""
    await callback.message.edit_text(
        "🏠 <b>Главное меню</b>\n\nВыберите действие:",
        parse_mode="HTML",
        reply_markup=get_main_keyboard(),
    )
    await callback.answer()