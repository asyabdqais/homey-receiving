"""Thin HTTP router untuk modul Laporan Penerimaan Barang (UC-08, Khusus Administrator)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem
from app.dependencies import dapatkan_akun_aktif, dapatkan_sistem

router = APIRouter(prefix="/api/laporan", tags=["Laporan"])


@router.get("/excel")
def ekspor_excel(
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> Response:
    """UC-08: Unduh laporan Excel (.xlsx) berisi SELURUH data barang masuk."""
    berkas_bytes = sistem.ekspor_laporan(akun_aktif)
    return Response(
        content=berkas_bytes,
        media_type=(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition": 'attachment; filename="riwayat-barang-masuk.xlsx"'
        },
    )
