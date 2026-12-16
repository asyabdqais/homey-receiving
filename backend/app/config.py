"""Konfigurasi aplikasi backend HOMEY yang membaca variabel lingkungan dari .env."""

from __future__ import annotations

import hashlib
import os
from pathlib import Path
import re
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BACKEND_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH, override=False)


def _normalize_database_url(raw_url: str) -> str:
    """Pastikan skema URL PostgreSQL memakai driver SQLAlchemy psycopg (v3)."""
    url = (raw_url or "").strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    if url.startswith("postgresql+psycopg2://"):
        return "postgresql+psycopg://" + url[len("postgresql+psycopg2://") :]
    return url


class Settings:
    """Enkapsulasi konfigurasi runtime backend HOMEY."""

    def __init__(self) -> None:
        self.backend_dir: Path = BACKEND_DIR
        self.database_url: str = _normalize_database_url(
            os.getenv(
                "DATABASE_URL",
                "postgresql+psycopg://postgres:postgres@localhost:5432/db_barang_masuk",
            )
        )
        raw_secret = os.getenv("JWT_SECRET", "homey-secret-key-2026")
        self.jwt_secret: str = (
            hashlib.sha256(raw_secret.encode("utf-8")).hexdigest()
            if len(raw_secret.encode("utf-8")) < 32
            else raw_secret
        )
        self.jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
        self.jwt_expire_hours: int = int(os.getenv("JWT_EXPIRE_HOURS", "12"))

        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
        parsed_origins = [
            origin.strip() for origin in raw_origins.split(",") if origin.strip()
        ] or ["http://localhost:5173"]
        if "http://localhost:5173" in parsed_origins and "http://127.0.0.1:5173" not in parsed_origins:
            parsed_origins.append("http://127.0.0.1:5173")
        self.cors_origins: list[str] = parsed_origins

        self.storage_mode: str = os.getenv("STORAGE_MODE", "local").strip().lower()
        upload_dir_raw = os.getenv("UPLOAD_DIR", "uploads").strip() or "uploads"
        self.upload_dir_name: str = upload_dir_raw.strip("/\\")
        self.upload_dir_path: Path = (BACKEND_DIR / self.upload_dir_name).resolve()

        raw_sb_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        self.supabase_url: str = re.sub(r"/rest/v1/?$", "", raw_sb_url)
        self.supabase_service_key: str = (
            os.getenv("SUPABASE_SERVICE_KEY")
            or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
            or os.getenv("SUPABASE_KEY")
            or ""
        ).strip()
        self.supabase_bucket: str = (
            os.getenv("SUPABASE_BUCKET", "barang-masuk").strip() or "barang-masuk"
        )


settings = Settings()
