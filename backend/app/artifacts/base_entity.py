"""Abstract Base Class BaseEntity (<<entity>>) untuk akses raw SQL PostgreSQL."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Optional

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from app.config import settings


class BaseEntity(ABC):
    """Kontrak dasar abstraksi seluruh entitas database di paket Artifacts.

    Hanya kelas turunan BaseEntity di dalam paket `artifacts` yang diizinkan
    mengeksekusi query raw SQL (`sqlalchemy.text`) ke PostgreSQL.
    """

    _engine: Optional[Engine] = None

    @classmethod
    def _get_engine(cls) -> Engine:
        """Inisialisasi lazy SQLAlchemy Engine menggunakan driver psycopg v3."""
        if BaseEntity._engine is None:
            BaseEntity._engine = create_engine(
                settings.database_url,
                pool_pre_ping=True,
                pool_size=5,
                max_overflow=10,
                connect_args={"prepare_threshold": None},
            )
        return BaseEntity._engine

    @classmethod
    def _fetch_one(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> Optional[dict[str, Any]]:
        """Eksekusi SELECT raw SQL dan kembalikan satu baris sebagai dictionary."""
        engine = cls._get_engine()
        with engine.connect() as conn:
            result = conn.execute(text(sql), params or {})
            row = result.mappings().first()
            return dict(row) if row is not None else None

    @classmethod
    def _fetch_all(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> list[dict[str, Any]]:
        """Eksekusi SELECT raw SQL dan kembalikan seluruh baris sebagai list[dict]."""
        engine = cls._get_engine()
        with engine.connect() as conn:
            result = conn.execute(text(sql), params or {})
            return [dict(row) for row in result.mappings().all()]

    @classmethod
    def _execute(cls, sql: str, params: Optional[dict[str, Any]] = None) -> int:
        """Eksekusi DML raw SQL (INSERT/UPDATE/DELETE) di dalam transaksi."""
        engine = cls._get_engine()
        with engine.begin() as conn:
            result = conn.execute(text(sql), params or {})
            return int(result.rowcount or 0)

    @classmethod
    def _execute_returning(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> Optional[dict[str, Any]]:
        """Eksekusi DML raw SQL dengan klausa RETURNING di dalam transaksi."""
        engine = cls._get_engine()
        with engine.begin() as conn:
            result = conn.execute(text(sql), params or {})
            row = result.mappings().first()
            return dict(row) if row is not None else None

    @classmethod
    def cek_koneksi(cls) -> dict[str, Any]:
        """Uji koneksi aktif ke database PostgreSQL."""
        row = cls._fetch_one(
            """
            SELECT
                current_database() AS database,
                current_user AS pengguna_db,
                CURRENT_TIMESTAMP AS waktu_server
            """
        )
        return row or {}

    @classmethod
    @abstractmethod
    def nama_tabel(cls) -> str:
        """Nama tabel utama di PostgreSQL yang direpresentasikan oleh entitas."""

    @property
    @abstractmethod
    def id_entitas(self) -> Optional[str]:
        """Primary key milik instance entitas."""

    @abstractmethod
    def to_dict(self) -> dict[str, Any]:
        """Serialisasi aman objek entitas ke dictionary Python."""
