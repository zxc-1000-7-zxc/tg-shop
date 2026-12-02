from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import init_db
from app.api.routes import auth_router, bot_router, categories_router, products_router, settings_router, admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    yield
    # Shutdown
    pass


app = FastAPI(
    title="TG Mini App API",
    description="Backend API for Telegram Mini App",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.app_debug else None,
    redoc_url="/redoc" if settings.app_debug else None,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(bot_router)
app.include_router(categories_router)
app.include_router(products_router)
app.include_router(settings_router)
app.include_router(admin_router)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "tg-mini-app-api"}


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    if settings.app_debug:
        raise exc
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )