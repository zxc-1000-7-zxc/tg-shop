from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
import json


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # Application
    app_env: str = "local"
    app_debug: bool = True
    app_host: str = "0.0.0.0"
    app_port: int = 8000

    # Database
    db_host: str = "db"
    db_port: int = 3306
    db_name: str = "tg_mini_app"
    db_user: str = "tg_user"
    db_password: str = "tg_password"

    @property
    def database_url(self) -> str:
        return f"mysql+asyncmy://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"

    # Telegram Bot
    bot_token: str = ""
    bot_username: str = ""
    bot_webhook_secret: str = ""

    # Telegram Web App
    webapp_url: str = "http://localhost:3000"
    webapp_public_url: str = "http://localhost:3000"

    # Security
    secret_key: str = "dev-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # CORS
    cors_origins: str = '["http://localhost:3000", "http://127.0.0.1:3000"]'

    @property
    def cors_origins_list(self) -> List[str]:
        return json.loads(self.cors_origins)

    # Admin Panel
    # Hardcoded admin Telegram IDs (comma-separated)
    admin_telegram_ids: str = "123456789,987654321"

    @property
    def admin_telegram_ids_list(self) -> List[int]:
        return [int(x.strip()) for x in self.admin_telegram_ids.split(",") if x.strip().isdigit()]

    # Admin panel password (for web login)
    admin_password: str = "admin123"


settings = Settings()