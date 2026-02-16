"""Application configuration with environment-based settings."""
from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment."""

    app_name: str = "Facial Recognition System"
    debug: bool = False

    # Security
    secret_key: str = "change-me-in-production-use-openssl-rand-hex-32"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # Database (SQLite for dev; use DATABASE_URL for PostgreSQL)
    database_url: str = "sqlite+aiosqlite:///./facial_recognition.db"

    # CORS
    cors_origins: List[str] = [
        "http://localhost:5173", 
        "http://127.0.0.1:5173",
        "http://192.168.1.126:5173",
        "http://192.168.1.126:8000",
    ]
    # Face recognition
    face_model_name: str = "Facenet"  # Facenet, VGG-Face, OpenFace, etc.
    match_threshold: float = 3.0  # Distance below this = match (increased for practical use)
    match_confidence_scale: float = 100.0  # Scale distance to 0-100 confidence

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
