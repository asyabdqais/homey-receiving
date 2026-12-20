"""Ekspor kelas lapisan <<entity>> paket Artifacts."""

from app.Artifacts.Akun import Administrator, Akun, Karyawan
from app.Artifacts.BarangMasuk import BarangMasuk
from app.Artifacts.BaseEntity import BaseEntity

__all__ = [
    "BaseEntity",
    "Akun",
    "Administrator",
    "Karyawan",
    "BarangMasuk",
]
