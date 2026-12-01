from aiogram import Router, F
from aiogram.types import Message, WebAppData

router = Router(name="webapp")


@router.message(F.web_app_data)
async def handle_webapp_data(message: Message):
    """Handle data sent from Web App."""
    data = message.web_app_data.data
    # Process data from Mini App (e.g., order confirmation, etc.)
    await message.answer(
        f"📥 Получены данные из Mini App:\n<code>{data}</code>",
        parse_mode="HTML",
    )


@router.message(F.web_app_data.button_text == "MainButton")
async def handle_main_button(message: Message):
    """Handle MainButton press from Web App."""
    await message.answer("✅ Главная кнопка нажата")