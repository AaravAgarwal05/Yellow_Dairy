from sqlalchemy import Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class IndiaState(Base):
    __tablename__ = "india_states"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(10), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)

    cities = relationship("IndiaCity", back_populates="state", cascade="all, delete-orphan")


class IndiaCity(Base):
    __tablename__ = "india_cities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    code: Mapped[str] = mapped_column(String(10), index=True, nullable=False)
    state_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("india_states.id", ondelete="CASCADE"), index=True, nullable=False
    )
    state_code: Mapped[str] = mapped_column(String(10), index=True, nullable=False)
    state_name: Mapped[str] = mapped_column(String(120), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)

    state = relationship("IndiaState", back_populates="cities")
