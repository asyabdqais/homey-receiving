"""Abstract Base Class BaseEntity (<<entity>>) untuk akses raw SQL PostgreSQL pada paket Artifacts."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Optional

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine

from app.config import settings


class BaseEntity(ABC):
    """Kontrak dasar abstraksi seluruh entitas database di paket `Artifacts`.

    Hanya kelas turunan BaseEntity di dalam paket `Artifacts` yang diizinkan
    mengeksekusi query raw SQL (`sqlalchemy.text`) ke PostgreSQL.
    Seluruh helper teknis bersifat protected (`_`) agar permukaan publik entitas
    tetap bersih sesuai Class Diagram.
    """

    _engine: Optional[Engine] = None

    @classmethod
    def _getEngine(cls) -> Engine:
        """Inisialisasi lazy SQLAlchemy Engine menggunakan driver psycopg v3."""
        if BaseEntity._engine is None:
            engine = create_engine(
                settings.database_url,
                pool_pre_ping=True,
                pool_recycle=300,
                pool_size=5,
                max_overflow=5,
                connect_args={"prepare_threshold": None},
            )

            @event.listens_for(engine, "connect")
            def _aturZonaWaktuSesi(
                dbapiConnection: Any, _connectionRecord: Any
            ) -> None:
                zonaWaktu = settings.app_timezone
                with dbapiConnection.cursor() as cursor:
                    cursor.execute(f"SET TIME ZONE '{zonaWaktu}'")
                if not getattr(dbapiConnection, "autocommit", False):
                    dbapiConnection.commit()

            BaseEntity._engine = engine
        return BaseEntity._engine

    @classmethod
    def _fetchOne(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> Optional[dict[str, Any]]:
        """Eksekusi SELECT raw SQL dan kembalikan satu baris sebagai dictionary."""
        engine = cls._getEngine()
        with engine.connect() as conn:
            result = conn.execute(text(sql), params or {})
            row = result.mappings().first()
            return dict(row) if row is not None else None

    @classmethod
    def _fetchAll(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> list[dict[str, Any]]:
        """Eksekusi SELECT raw SQL dan kembalikan seluruh baris sebagai list[dict]."""
        engine = cls._getEngine()
        with engine.connect() as conn:
            result = conn.execute(text(sql), params or {})
            return [dict(row) for row in result.mappings().all()]

    @classmethod
    def _execute(cls, sql: str, params: Optional[dict[str, Any]] = None) -> int:
        """Eksekusi DML raw SQL (INSERT/UPDATE/DELETE) di dalam transaksi."""
        engine = cls._getEngine()
        with engine.begin() as conn:
            result = conn.execute(text(sql), params or {})
            return int(result.rowcount or 0)

    @classmethod
    def _executeReturning(
        cls, sql: str, params: Optional[dict[str, Any]] = None
    ) -> Optional[dict[str, Any]]:
        """Eksekusi DML raw SQL dengan klausa RETURNING di dalam transaksi."""
        engine = cls._getEngine()
        with engine.begin() as conn:
            result = conn.execute(text(sql), params or {})
            row = result.mappings().first()
            return dict(row) if row is not None else None

    @classmethod
    def _cekKoneksi(cls) -> dict[str, Any]:
        """Uji koneksi aktif ke database PostgreSQL."""
        row = cls._fetchOne(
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
    def _namaTabel(cls) -> str:
        """Nama tabel utama di PostgreSQL yang direpresentasikan oleh entitas."""

    @property
    @abstractmethod
    def _idEntitas(self) -> Optional[str]:
        """Primary key milik instance entitas."""

    @abstractmethod
    def _toDict(self) -> dict[str, Any]:
        """Serialisasi aman objek entitas ke dictionary Python."""
