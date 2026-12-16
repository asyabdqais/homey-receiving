"""Skema request dan response Pydantic untuk kontrak HTTP API HOMEY."""

from __future__ import annotations

from typing import Any, Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    nama_pengguna: str = Field(default="", description="Nama pengguna (case-sensitive)")
    kata_sandi: str = Field(default="", description="Kata sandi (case-sensitive)")


class ResetPasswordRequest(BaseModel):
    email: str = Field(default="", description="Email administrator terdaftar")


class TambahAkunRequest(BaseModel):
    nama_lengkap: str = Field(default="", description="Nama lengkap karyawan")
    nama_pengguna: str = Field(default="", description="Nama pengguna unik karyawan")
    kata_sandi: str = Field(default="", description="Kata sandi minimal 8 karakter")
    konfirmasi_kata_sandi: str = Field(
        default="", description="Konfirmasi kata sandi baru"
    )


class UbahAkunRequest(BaseModel):
    nama_lengkap: str = Field(default="", description="Nama lengkap karyawan")
    nama_pengguna: str = Field(default="", description="Nama pengguna unik karyawan")


class GantiKataSandiRequest(BaseModel):
    kata_sandi: Optional[str] = Field(
        default=None, description="Kata sandi baru minimal 8 karakter"
    )
    kata_sandi_baru: Optional[str] = Field(
        default=None, description="Alias opsional untuk kata_sandi"
    )
    konfirmasi_kata_sandi: str = Field(
        default="", description="Konfirmasi kata sandi baru"
    )

    def ambil_kata_sandi(self) -> str:
        if self.kata_sandi is not None:
            return self.kata_sandi
        return self.kata_sandi_baru or ""


class AkunResponse(BaseModel):
    id_akun: str
    nama_lengkap: str
    nama_pengguna: str
    email: Optional[str] = None
    peran: str
    is_active: bool
    tanggal_dibuat: Optional[str] = None


class LoginResponse(BaseModel):
    message: str
    access_token: str
    token_type: str = "bearer"
    akun: AkunResponse


class ResetPasswordResponse(BaseModel):
    message: str
    email: str
    simulasi_tautan: str


class MessageResponse(BaseModel):
    message: str


class BarangMasukResponse(BaseModel):
    id_barang: str
    tanggal_diterima: str
    nama_barang: str
    kategori: str
    jumlah: int
    satuan: str
    pemasok: str
    catatan: Optional[str] = None
    foto: str
    penambah: Optional[str] = None
    nama_penambah: str
    waktu_ditambahkan: Optional[str] = None
    pengubah: Optional[str] = None
    nama_pengubah: Optional[str] = None
    waktu_diubah: Optional[str] = None
    boleh_ubah: bool = False
    boleh_hapus: bool = False


class DaftarBarangResponse(BaseModel):
    items: list[BarangMasukResponse]
    total: int
    page: int
    limit: int
    total_pages: int
    message: str


class DaftarRiwayatResponse(BaseModel):
    items: list[dict[str, Any]]
    total: int
    page: int
    limit: int
    total_pages: int
    message: str
