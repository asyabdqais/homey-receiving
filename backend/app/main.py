"""Entrypoint aplikasi FastAPI Sistem Penerimaan Barang Masuk HOMEY."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.BusinessRules.Exceptions import HomeyDomainError
from app.BusinessRules.Sistem import sistemUtama
from app.config import settings
from app.routers import (
    akun_router,
    auth_router,
    barang_router,
    laporan_router,
    riwayat_router,
)

app = FastAPI(
    title="HOMEY — Sistem Penerimaan Barang Masuk API",
    description=(
        "Backend FastAPI dengan arsitektur OOP BCE (Artifacts, BusinessRules, Routers) "
        "dan raw SQL PostgreSQL (SQLAlchemy + psycopg)."
    ),
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

# Pastikan folder lokal uploads/ tersedia dan dilayani via StaticFiles
settings.upload_dir_path.mkdir(parents=True, exist_ok=True)
app.mount(
    f"/{settings.upload_dir_name}",
    StaticFiles(directory=str(settings.upload_dir_path)),
    name="uploads",
)


@app.exception_handler(HomeyDomainError)
async def homeyDomainExceptionHandler(
    _request: Request, exc: HomeyDomainError
) -> JSONResponse:
    """Petakan exception domain dari objek `Sistem` ke respons JSON HTTP standar."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.message,
            "pesan": exc.message,
            "code": exc.code,
        },
    )


app.include_router(auth_router)
app.include_router(akun_router)
app.include_router(barang_router)
app.include_router(riwayat_router)
app.include_router(laporan_router)


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    """Endpoint status dasar layanan backend HOMEY."""
    return {
        "service": "HOMEY Backend API",
        "version": "2.1.0",
        "storageMode": settings.storage_mode,
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health() -> dict[str, str]:
    """Endpoint healthcheck ringan untuk verifikasi container Railway."""
    return {"status": "ok"}


@app.get("/api/health", tags=["Health"])
def cekKesehatan() -> dict[str, object]:
    """Endpoint pemeriksaan koneksi aktif ke database PostgreSQL."""
    return sistemUtama._cekKesehatan()
