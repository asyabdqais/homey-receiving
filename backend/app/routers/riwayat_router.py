"""Thin HTTP router untuk modul Riwayat Aktivitas (UC-09, Read-Only)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, Query

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem
from app.dependencies import dapatkan_akun_aktif, dapatkan_sistem
from app.schemas import DaftarRiwayatResponse

router = APIRouter(prefix="/api/riwayat", tags=["Riwayat"])


@router.get("", response_model=DaftarRiwayatResponse)
def daftar_riwayat(
    tanggal_awal: Optional[str] = Query(
        default=None, description="Dari tanggal (YYYY-MM-DD)"
    ),
    tanggal_akhir: Optional[str] = Query(
        default=None, description="Sampai tanggal (YYYY-MM-DD)"
    ),
    page: int = Query(default=1, ge=1, description="Nomor halaman"),
    limit: int = Query(default=20, ge=1, le=20, description="Maksimal 20 data/halaman"),
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-09: Ambil tabel riwayat aktivitas read-only dengan filter rentang tanggal."""
    return sistem.cari_riwayat(
        pemohon=akun_aktif,
        tanggal_awal=tanggal_awal,
        tanggal_akhir=tanggal_akhir,
        page=page,
        limit=limit,
    )
