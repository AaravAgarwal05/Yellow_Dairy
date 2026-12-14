from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.enums import AvailabilityStatus, VerificationStatus


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ServiceProvider(Base):
    __tablename__ = "service_providers"
    __table_args__ = (
        Index("idx_provider_fast_search", "category_id", "city", "district", "verification_status", "is_active"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    provider_code: Mapped[str | None] = mapped_column(
        String(32), unique=True, index=True, nullable=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("service_categories.id"), index=True, nullable=False
    )
    business_name: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    experience_years: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    visiting_charge: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=True)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    locality: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    city: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    district: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    state: Mapped[str] = mapped_column(String(50), default="MP", index=True, nullable=False)
    pincode: Mapped[str] = mapped_column(String(10), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    working_hours: Mapped[str] = mapped_column(String(120), default="9:00 AM - 7:00 PM", nullable=False)
    profile_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    availability: Mapped[AvailabilityStatus] = mapped_column(
        Enum(AvailabilityStatus, native_enum=False),
        default=AvailabilityStatus.AVAILABLE,
        nullable=False,
    )
    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(VerificationStatus, native_enum=False),
        default=VerificationStatus.UNVERIFIED,
        index=True,
        nullable=False,
    )
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verification_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    avg_rating: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    weighted_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User", back_populates="provider_profile")
    category = relationship("ServiceCategory", back_populates="providers")
    reviews = relationship("Review", back_populates="provider", cascade="all, delete-orphan")
    verification_requests = relationship(
        "VerificationRequest", back_populates="provider", cascade="all, delete-orphan"
    )
