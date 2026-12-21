"""Konfigurasi aplikasi backend HOMEY yang membaca variabel lingkungan dari .env."""

from __future__ import annotations

import hashlib
import os
from pathlib import Path
import re
from typing import Optional
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BACKEND_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH, override=False)


def _normalize_database_url(raw_url: str) -> str:
    """Pastikan URL PostgreSQL memakai driver psycopg (v3) dan sslmode=require untuk Supabase."""
    url = (raw_url or "").strip()
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    elif url.startswith("postgresql+psycopg2://"):
        url = "postgresql+psycopg://" + url[len("postgresql+psycopg2://") :]

    lower_url = url.lower()
    if (
        (".supabase.co" in lower_url or ".supabase.com" in lower_url)
        and "sslmode=" not in lower_url
    ):
        separator = "&" if "?" in url else "?"
        url = f"{url}{separator}sslmode=require"
    return url


def _parse_cors_config(
    raw_origins: str, raw_regex: str = ""
) -> tuple[list[str], Optional[str]]:
    """Pisahkan origin exact dan pola wildcard (mis. https://*.vercel.app) untuk CORSMiddleware."""
    exact_origins: list[str] = []
    regex_patterns: list[str] = []

    for item in (raw_origins or "").split(","):
        origin = item.strip().rstrip("/")
        if not origin:
            continue
        if "*" in origin:
            escaped = re.escape(origin).replace(r"\*", r"[^/]+")
            regex_patterns.append(f"^{escaped}$")
        else:
            exact_origins.append(origin)

    if raw_regex.strip():
        regex_patterns.append(raw_regex.strip())

    if not exact_origins and not regex_patterns:
        exact_origins = ["http://localhost:5173"]

    if (
        "http://localhost:5173" in exact_origins
        and "http://127.0.0.1:5173" not in exact_origins
    ):
        exact_origins.append("http://127.0.0.1:5173")

    combined_regex = (
        "|".join(f"(?:{pattern})" for pattern in regex_patterns)
        if regex_patterns
        else None
    )
    return exact_origins, combined_regex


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
        raw_regex = os.getenv("CORS_ORIGIN_REGEX", "")
        self.cors_origins: list[str]
        self.cors_origin_regex: Optional[str]
        self.cors_origins, self.cors_origin_regex = _parse_cors_config(
            raw_origins, raw_regex
        )

        self.storage_mode: str = os.getenv("STORAGE_MODE", "local").strip().lower()
        upload_dir_raw = os.getenv("UPLOAD_DIR", "uploads").strip() or "uploads"
        self.upload_dir_name: str = upload_dir_raw.strip("/\\")
        self.upload_dir_path: Path = (BACKEND_DIR / self.upload_dir_name).resolve()

        raw_sb_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        self.supabase_url: str = re.sub(r"/rest/v1/?$", "", raw_sb_url)
        self.supabase_service_key: str = (
            os.getenv("SUPABASE_SERVICE_ROLE_KEY")
            or os.getenv("SUPABASE_SERVICE_KEY")
            or os.getenv("SUPABASE_KEY")
            or ""
        ).strip()
        self.supabase_bucket: str = (
            os.getenv("SUPABASE_BUCKET", "barang-masuk").strip() or "barang-masuk"
        )

        self.resend_api_key: str = os.getenv("RESEND_API_KEY", "").strip()
        self.resend_from_email: str = (
            os.getenv("RESEND_FROM_EMAIL", "HOMEY <onboarding@resend.dev>").strip()
            or "HOMEY <onboarding@resend.dev>"
        )
        self.reset_token_expire_minutes: int = int(
            os.getenv("RESET_TOKEN_EXPIRE_MINUTES", "15")
        )
        raw_tz = os.getenv("APP_TIMEZONE", "Asia/Jakarta").strip() or "Asia/Jakarta"
        self.app_timezone: str = (
            raw_tz if re.fullmatch(r"[A-Za-z0-9_/+:-]+", raw_tz) else "Asia/Jakarta"
        )
        env_frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
        if env_frontend_url:
            self.frontend_url: str = env_frontend_url
        else:
            https_origin = next(
                (o for o in self.cors_origins if o.startswith("https://")), ""
            )
            self.frontend_url = https_origin or (
                self.cors_origins[0] if self.cors_origins else "http://localhost:5173"
            )


settings = Settings()
