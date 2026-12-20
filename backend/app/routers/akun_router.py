"""Thin HTTP router untuk modul Registrasi & Kelola Akun (UC-02, Khusus Administrator)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, status

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem
from app.dependencies import dapatkanAkunAktif, dapatkanSistem
from app.schemas import (
    AkunResponse,
    GantiKataSandiRequest,
    MessageResponse,
    TambahAkunRequest,
    UbahAkunRequest,
)

router = APIRouter(prefix="/api/Akun", tags=["Akun"])


@router.get("", response_model=list[AkunResponse])
def ambilDaftarAkun(
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> list[dict[str, Any]]:
    """UC-02: Ambil daftar seluruh akun aktif (khusus administrator)."""
    return sistem.ambilDaftarAkun(akunAktif)


@router.get("/{idAkun}", response_model=AkunResponse)
def ambilDataAkun(
    idAkun: str,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-02: Ambil detail 1 akun aktif untuk pra-isi dialog Ubah Akun."""
    return sistem.ambilDataAkun(idAkun, pemohon=akunAktif)


@router.post("", response_model=AkunResponse, status_code=status.HTTP_201_CREATED)
def simpanAkunBaru(
    payload: TambahAkunRequest,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-02: Tambah akun baru berperan `karyawan` (khusus administrator)."""
    return sistem._simpanAkunBaru(
        namaLengkap=payload.namaLengkap,
        namaPengguna=payload.namaPengguna,
        kataSandi=payload.kataSandi,
        konfirmasiKataSandi=payload.konfirmasiKataSandi,
        peran="karyawan",
        pemohon=akunAktif,
    )


@router.put("/{idAkun}", response_model=AkunResponse)
def simpanPerubahan(
    idAkun: str,
    payload: UbahAkunRequest,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-02: Ubah nama lengkap & nama pengguna akun karyawan."""
    return sistem._simpanPerubahanAkun(
        idAkun=idAkun,
        namaLengkap=payload.namaLengkap,
        namaPengguna=payload.namaPengguna,
        pemohon=akunAktif,
    )


@router.put("/{idAkun}/kataSandi", response_model=MessageResponse)
def simpanKataSandi(
    idAkun: str,
    payload: GantiKataSandiRequest,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-02: Ganti kata sandi akun karyawan oleh administrator."""
    return sistem._simpanKataSandi(
        idAkun=idAkun,
        kataSandi=payload.kataSandi,
        konfirmasiKataSandi=payload.konfirmasiKataSandi,
        pemohon=akunAktif,
    )


@router.delete("/{idAkun}", response_model=MessageResponse)
def hapusAkun(
    idAkun: str,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-02: Soft delete akun karyawan (is_active = FALSE); tolak administrator."""
    return sistem.hapusAkun(idAkun=idAkun, pemohon=akunAktif)
