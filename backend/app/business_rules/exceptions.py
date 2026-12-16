"""Hierarki exception domain untuk lapisan BusinessRules HOMEY."""

from __future__ import annotations


class HomeyDomainError(Exception):
    """Exception dasar aturan bisnis HOMEY yang dipetakan ke respons HTTP."""

    status_code: int = 400
    default_code: str = "DOMAIN_ERROR"

    def __init__(self, message: str, code: str | None = None) -> None:
        super().__init__(message)
        self.message: str = message
        self.code: str = code or self.default_code


class ValidasiError(HomeyDomainError):
    """Kesalahan validasi input pengguna (HTTP 400)."""

    status_code = 400
    default_code = "VALIDATION_ERROR"


class AutentikasiError(HomeyDomainError):
    """Kesalahan kredensial login atau sesi tidak valid (HTTP 401)."""

    status_code = 401
    default_code = "AUTHENTICATION_ERROR"


class HakAksesError(HomeyDomainError):
    """Pelanggaran hak akses peran atau batas waktu edit 15 menit (HTTP 403)."""

    status_code = 403
    default_code = "FORBIDDEN"


class DataTidakDitemukanError(HomeyDomainError):
    """Entitas yang diminta tidak ditemukan di database (HTTP 404)."""

    status_code = 404
    default_code = "NOT_FOUND"


class GangguanSistemError(HomeyDomainError):
    """Gangguan infrastruktur / penyimpanan berkas / penyusunan laporan (HTTP 500)."""

    status_code = 500
    default_code = "SYSTEM_ERROR"
