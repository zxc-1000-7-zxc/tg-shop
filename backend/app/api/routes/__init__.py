from app.api.routes.auth import router as auth_router
from app.api.routes.bot import router as bot_router
from app.api.routes.categories import router as categories_router
from app.api.routes.products import router as products_router
from app.api.routes.settings import router as settings_router
from app.api.routes.admin import router as admin_router

__all__ = ["auth_router", "bot_router", "categories_router", "products_router", "settings_router", "admin_router"]