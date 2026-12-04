from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class ThreatEvent(Base):
    """Unified real-time cyber intelligence event with geolocation and data-state separation."""

    __tablename__ = "threat_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    event_type: Mapped[str] = mapped_column(String(64), index=True)
    # LIVE | HISTORICAL | TEST — strictly separated
    data_state: Mapped[str] = mapped_column(String(16), default="LIVE", index=True)
    source: Mapped[str] = mapped_column(String(64), index=True)

    # Approximate IP geolocation (never represented as exact physical location)
    ip_address: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    country: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    region: Mapped[str | None] = mapped_column(String(128), nullable=True)
    city: Mapped[str | None] = mapped_column(String(128), nullable=True)
    isp: Mapped[str | None] = mapped_column(String(256), nullable=True)
    asn: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_vpn_or_proxy: Mapped[bool] = mapped_column(Boolean, default=False)
    is_hosting: Mapped[bool] = mapped_column(Boolean, default=False)

    # Optional monitored destination for connection path arcs
    dest_latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    dest_longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    dest_label: Mapped[str | None] = mapped_column(String(128), nullable=True)

    threat_classification: Mapped[str] = mapped_column(String(64), index=True)
    risk_score: Mapped[float] = mapped_column(Float, default=0.0, index=True)
    severity: Mapped[str] = mapped_column(String(16), default="LOW", index=True)
    confidence_level: Mapped[float] = mapped_column(Float, default=0.5)

    summary: Mapped[str] = mapped_column(Text, default="")
    metadata_json: Mapped[str] = mapped_column(Text, default="{}")
    dedup_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
