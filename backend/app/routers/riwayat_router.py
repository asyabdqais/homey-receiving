"""Thin HTTP router untuk modul Riwayat Aktivitas (UC-09, Read-Only)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, Query

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem
from app.dependencies import dapatkanAkunAktif, dapatkanSistem
from app.schemas import DaftarRiwayatResponse

router = APIRouter(prefix="/api/Sistem", tags=["Sistem"])


@router.get("/ambilRiwayat", response_model=DaftarRiwayatResponse)
def cariRiwayat(
    tanggalAwal: Optional[str] = Query(
        default=None, description="Dari tanggal (YYYY-MM-DD)"
    ),
    tanggalAkhir: Optional[str] = Query(
        default=None, description="Sampai tanggal (YYYY-MM-DD)"
    ),
    semua: bool = Query(
        default=False, description="Tampilkan seluruh riwayat tanpa filter tanggal"
    ),
    nomorHalaman: int = Query(default=1, ge=1, description="Nomor halaman"),
    batasPerHalaman: int = Query(
        default=20, ge=1, le=20, description="Maksimal 20 data/halaman"
    ),
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-09: Ambil tabel riwayat aktivitas read-only dengan filter rentang tanggal."""
    if tanggalAwal or tanggalAkhir:
        return sistem.cariRiwayat(
            tanggalAwal=tanggalAwal,
            tanggalAkhir=tanggalAkhir,
            pemohon=akunAktif,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )
    if semua:
        return sistem.ambilSemuaRiwayat(
            pemohon=akunAktif,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )
    if nomorHalaman > 1:
        return sistem.ambilHalamanRiwayat(
            nomorHalaman=nomorHalaman,
            pemohon=akunAktif,
            batasPerHalaman=batasPerHalaman,
        )
    return sistem.ambilRiwayat(
        pemohon=akunAktif,
        nomorHalaman=nomorHalaman,
        batasPerHalaman=batasPerHalaman,
    )
