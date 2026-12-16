"""Ekspor kelas lapisan <<entity>> Artifacts."""

from app.artifacts.akun import Administrator, Akun, Karyawan
from app.artifacts.barang_masuk import BarangMasuk
from app.artifacts.base_entity import BaseEntity

__all__ = [
    "BaseEntity",
    "Akun",
    "Administrator",
    "Karyawan",
    "BarangMasuk",
]
