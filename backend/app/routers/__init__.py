"""Paket router tipis FastAPI (HTTP adapter menuju kelas kontrol Sistem)."""

from app.routers.akun_router import router as akun_router
from app.routers.auth_router import router as auth_router
from app.routers.barang_router import router as barang_router
from app.routers.laporan_router import router as laporan_router
from app.routers.riwayat_router import router as riwayat_router

__all__ = [
    "auth_router",
    "akun_router",
    "barang_router",
    "riwayat_router",
    "laporan_router",
]
