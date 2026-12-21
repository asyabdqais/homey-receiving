"""Skema request dan response Pydantic untuk kontrak HTTP API HOMEY (100% istilah domain analis)."""

from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    namaPengguna: str = Field(
        default="", description="Nama pengguna (case-sensitive)"
    )
    kataSandi: str = Field(
        default="", description="Kata sandi (case-sensitive)"
    )


class ResetPasswordRequest(BaseModel):
    email: str = Field(default="", description="Email administrator terdaftar")


class SimpanKataSandiResetRequest(BaseModel):
    token: str = Field(default="", description="Token reset dari tautan email")
    kataSandi: str = Field(
        default="", description="Kata sandi baru minimal 8 karakter"
    )
    konfirmasiKataSandi: str = Field(
        default="", description="Konfirmasi kata sandi baru"
    )


class TambahAkunRequest(BaseModel):
    namaLengkap: str = Field(default="", description="Nama lengkap karyawan")
    namaPengguna: str = Field(
        default="", description="Nama pengguna unik karyawan"
    )
    kataSandi: str = Field(
        default="", description="Kata sandi minimal 8 karakter"
    )
    konfirmasiKataSandi: str = Field(
        default="", description="Konfirmasi kata sandi baru"
    )


class UbahAkunRequest(BaseModel):
    namaLengkap: str = Field(default="", description="Nama lengkap karyawan")
    namaPengguna: str = Field(
        default="", description="Nama pengguna unik karyawan"
    )


class GantiKataSandiRequest(BaseModel):
    kataSandi: str = Field(
        default="", description="Kata sandi baru minimal 8 karakter"
    )
    konfirmasiKataSandi: str = Field(
        default="", description="Konfirmasi kata sandi baru"
    )


class AkunResponse(BaseModel):
    idAkun: str
    namaLengkap: str
    namaPengguna: str
    email: Optional[str] = None
    peran: str
    isActive: bool
    tanggalDibuat: Optional[str] = None


class LoginResponse(BaseModel):
    pesan: str
    accessToken: str
    tokenType: str = "bearer"
    akun: AkunResponse


class ResetPasswordResponse(BaseModel):
    pesan: str
    email: str
    simulasiTautan: str


class MessageResponse(BaseModel):
    pesan: str


class BarangMasukResponse(BaseModel):
    idBarang: str
    tanggalDiterima: str
    namaBarang: str
    kategori: str
    jumlah: int
    satuan: str
    pemasok: str
    catatan: Optional[str] = None
    foto: str
    penambah: Optional[str] = None
    namaPenambah: str
    waktuDitambahkan: Optional[str] = None
    pengubah: Optional[str] = None
    namaPengubah: Optional[str] = None
    waktuDiubah: Optional[str] = None
    bolehUbah: bool = False
    bolehHapus: bool = False


class DaftarBarangResponse(BaseModel):
    daftarBarang: list[BarangMasukResponse]
    jumlahData: int
    nomorHalaman: int
    batasPerHalaman: int
    jumlahHalaman: int
    pesan: str


class RiwayatBarangResponse(BaseModel):
    idBarang: str
    tanggalDiterima: str
    namaBarang: str
    kategori: str
    jumlah: int
    satuan: str
    jumlahSatuan: str
    pemasok: str
    catatan: Optional[str] = None
    foto: str
    namaPenambah: str
    waktuDitambahkan: Optional[str] = None
    namaPengubah: Optional[str] = None
    waktuDiubah: Optional[str] = None


class DaftarRiwayatResponse(BaseModel):
    daftarRiwayat: list[RiwayatBarangResponse]
    jumlahData: int
    nomorHalaman: int
    batasPerHalaman: int
    jumlahHalaman: int
    pesan: str
