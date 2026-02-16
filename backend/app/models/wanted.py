"""Wanted criminal profiles and face embeddings."""
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text, Boolean, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.sqlite import BLOB
import json
from app.database import Base


class WantedProfile(Base):
    __tablename__ = "wanted_profiles"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    aliases: Mapped[str | None] = mapped_column(String(512), nullable=True)  # JSON array of strings
    date_of_birth: Mapped[str | None] = mapped_column(String(32), nullable=True)
    nationality: Mapped[str | None] = mapped_column(String(128), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    charges: Mapped[str | None] = mapped_column(Text, nullable=True)
    alert_level: Mapped[str] = mapped_column(String(32), default="medium", nullable=False)  # low, medium, high, critical
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)

    embeddings: Mapped[list["FaceEmbedding"]] = relationship("FaceEmbedding", back_populates="profile", cascade="all, delete-orphan")

    @property
    def aliases_list(self) -> list[str]:
        if not self.aliases:
            return []
        try:
            return json.loads(self.aliases)
        except Exception:
            return []


class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("wanted_profiles.id"), nullable=False, index=True)
    embedding_data: Mapped[bytes] = mapped_column(BLOB, nullable=False)  # Serialized numpy array
    image_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)  # For dedup
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    profile: Mapped["WantedProfile"] = relationship("WantedProfile", back_populates="embeddings")
