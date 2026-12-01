from sqlalchemy import String, Integer, BigInteger, Boolean, ForeignKey, Text, JSON, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
from app.models.base import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    # Notification settings
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    marketing_notifications: Mapped[bool] = mapped_column(Boolean, default=False)
    order_notifications: Mapped[bool] = mapped_column(Boolean, default=True)

    # Display settings
    theme: Mapped[str] = mapped_column(String(20), default="dark")  # dark, light, system
    language: Mapped[str] = mapped_column(String(10), default="ru")
    currency: Mapped[str] = mapped_column(String(3), default="RUB")

    # Privacy settings
    show_profile: Mapped[bool] = mapped_column(Boolean, default=True)
    analytics_consent: Mapped[bool] = mapped_column(Boolean, default=False)

    # Custom data
    custom_data: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="settings", lazy="selectin")

    def __repr__(self) -> str:
        return f"<UserSettings(user_id={self.user_id}, theme='{self.theme}')>"