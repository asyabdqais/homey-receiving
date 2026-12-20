"""Thin HTTP router untuk modul Laporan Penerimaan Barang (UC-08, Khusus Administrator)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem
from app.dependencies import dapatkanAkunAktif, dapatkanSistem

router = APIRouter(prefix="/api/Sistem", tags=["Sistem"])


@router.get("/eksporLaporan")
def eksporLaporan(
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> Response:
    """UC-08: Unduh laporan Excel (.xlsx) berisi SELURUH data barang masuk."""
    berkasBytes = sistem.eksporLaporan(pemohon=akunAktif)
    return Response(
        content=berkasBytes,
        media_type=(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition": 'attachment; filename="riwayat-barang-masuk.xlsx"'
        },
    )
