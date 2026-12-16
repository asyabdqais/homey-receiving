"""Thin HTTP router untuk modul Registrasi & Kelola Akun (UC-02, Khusus Administrator)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, status

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem
from app.dependencies import dapatkan_akun_aktif, dapatkan_sistem
from app.schemas import (
    AkunResponse,
    GantiKataSandiRequest,
    MessageResponse,
    TambahAkunRequest,
    UbahAkunRequest,
)

router = APIRouter(prefix="/api/akun", tags=["Akun"])


@router.get("", response_model=list[AkunResponse])
def daftar_akun(
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> list[dict[str, Any]]:
    """UC-02: Ambil daftar seluruh akun aktif (khusus administrator)."""
    return sistem.ambil_daftar_akun(akun_aktif)


@router.get("/{id_akun}", response_model=AkunResponse)
def detail_akun(
    id_akun: str,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-02: Ambil detail 1 akun aktif untuk pra-isi dialog Ubah Akun."""
    return sistem.ambil_data_akun(akun_aktif, id_akun)


@router.post("", response_model=AkunResponse, status_code=status.HTTP_201_CREATED)
def tambah_akun(
    payload: TambahAkunRequest,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-02: Tambah akun baru berperan `karyawan` (khusus administrator)."""
    return sistem.tambah_akun(
        pemohon=akun_aktif,
        nama_lengkap=payload.nama_lengkap,
        nama_pengguna=payload.nama_pengguna,
        kata_sandi=payload.kata_sandi,
        konfirmasi_kata_sandi=payload.konfirmasi_kata_sandi,
    )


@router.put("/{id_akun}", response_model=AkunResponse)
def ubah_akun(
    id_akun: str,
    payload: UbahAkunRequest,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-02: Ubah nama lengkap & nama pengguna akun karyawan."""
    return sistem.ubah_akun(
        pemohon=akun_aktif,
        id_akun=id_akun,
        nama_lengkap=payload.nama_lengkap,
        nama_pengguna=payload.nama_pengguna,
    )


@router.put("/{id_akun}/password", response_model=MessageResponse)
def ganti_kata_sandi_akun(
    id_akun: str,
    payload: GantiKataSandiRequest,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, str]:
    """UC-02: Ganti kata sandi akun karyawan oleh administrator."""
    return sistem.ganti_kata_sandi(
        pemohon=akun_aktif,
        id_akun=id_akun,
        kata_sandi=payload.ambil_kata_sandi(),
        konfirmasi_kata_sandi=payload.konfirmasi_kata_sandi,
    )


@router.delete("/{id_akun}", response_model=MessageResponse)
def hapus_akun(
    id_akun: str,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, str]:
    """UC-02: Soft delete akun karyawan (is_active = FALSE); tolak administrator."""
    return sistem.hapus_akun(pemohon=akun_aktif, id_akun=id_akun)
