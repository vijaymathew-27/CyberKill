from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class SMSEvent(Base):
    """Authorized SMS threat intelligence record."""

    __tablename__ = "sms_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    sender_id: Mapped[str] = mapped_column(String(64), index=True)
    message_preview: Mapped[str] = mapped_column(String(512), default="")
    authorized_content_scan: Mapped[bool] = mapped_column(Boolean, default=False)
    risk_score: Mapped[float] = mapped_column(Float, default=0.0, index=True)
    risk_level: Mapped[str] = mapped_column(String(16), default="LOW", index=True)
    phishing_patterns: Mapped[str] = mapped_column(Text, default="[]")
    suspicious_urls: Mapped[str] = mapped_column(Text, default="[]")
    explanation: Mapped[str] = mapped_column(Text, default="")
    provider: Mapped[str] = mapped_column(String(64), default="user_submission")
    provider_message_sid: Mapped[str | None] = mapped_column(String(128), nullable=True)
    data_state: Mapped[str] = mapped_column(String(16), default="LIVE", index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
