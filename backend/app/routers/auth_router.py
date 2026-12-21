"""Thin HTTP router untuk modul Autentikasi & Reset Password (UC-01 & UC-04)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, Request, Response

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem
from app.config import settings
from app.dependencies import (
    COOKIE_TOKEN_NAME,
    dapatkanAkunAktif,
    dapatkanSistem,
    ekstrakTokenRequest,
)
from app.schemas import (
    AkunResponse,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
    SimpanKataSandiResetRequest,
)

router = APIRouter(prefix="/api/Sistem", tags=["Sistem"])


def _isPermintaanHttps(request: Request) -> bool:
    """Deteksi HTTPS (langsung maupun di balik reverse proxy Render/Railway)."""
    forwardedProto = (
        request.headers.get("x-forwarded-proto", "")
        .split(",")[0]
        .strip()
        .lower()
    )
    if forwardedProto:
        return forwardedProto == "https"
    return request.url.scheme == "https"


@router.post("/validasi", response_model=LoginResponse)
def validasi(
    payload: LoginRequest,
    request: Request,
    response: Response,
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-01: Validasi login case-sensitive dan buat sesi aktif."""
    hasil = sistem.validasi(
        namaPengguna=payload.namaPengguna,
        kataSandi=payload.kataSandi,
    )
    isHttps = _isPermintaanHttps(request)
    response.set_cookie(
        key=COOKIE_TOKEN_NAME,
        value=hasil["accessToken"],
        httponly=True,
        max_age=settings.jwt_expire_hours * 3600,
        samesite="none" if isHttps else "lax",
        secure=isHttps,
        path="/",
    )
    return hasil


@router.post("/keluar", response_model=MessageResponse)
def keluar(
    request: Request,
    response: Response,
    token: Optional[str] = Depends(ekstrakTokenRequest),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-01 A3: Akhiri sesi login pengguna aktif."""
    hasil = sistem.keluar(token)
    isHttps = _isPermintaanHttps(request)
    response.delete_cookie(
        key=COOKIE_TOKEN_NAME,
        path="/",
        samesite="none" if isHttps else "lax",
        secure=isHttps,
    )
    return hasil


@router.get("/akunAktif", response_model=AkunResponse)
def profilAktif(
    akunAktif: Akun = Depends(dapatkanAkunAktif),
) -> dict[str, Any]:
    """Ambil profil dan peran pengguna yang sedang login."""
    return akunAktif._toDict()


@router.post("/kirimTautanReset", response_model=ResetPasswordResponse)
def kirimTautanReset(
    payload: ResetPasswordRequest,
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-04: Cek email administrator & kirim tautan reset ke email (tanpa login)."""
    return sistem._kirimTautanReset(payload.email)


@router.post("/simpanKataSandiReset", response_model=MessageResponse)
def simpanKataSandiReset(
    payload: SimpanKataSandiResetRequest,
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-04 (SD hlm. 21): Simpan kata sandi baru administrator dari tautan email."""
    return sistem._simpanKataSandiReset(
        token=payload.token,
        kataSandi=payload.kataSandi,
        konfirmasiKataSandi=payload.konfirmasiKataSandi,
    )
