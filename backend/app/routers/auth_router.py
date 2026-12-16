"""Thin HTTP router untuk modul Autentikasi & Reset Password (UC-01 & UC-04)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, Response

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem
from app.config import settings
from app.dependencies import (
    COOKIE_TOKEN_NAME,
    dapatkan_akun_aktif,
    dapatkan_sistem,
    ekstrak_token_request,
)
from app.schemas import (
    AkunResponse,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    response: Response,
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-01: Validasi login case-sensitive dan buat sesi aktif."""
    hasil = sistem.validasi(
        nama_pengguna=payload.nama_pengguna,
        kata_sandi=payload.kata_sandi,
    )
    response.set_cookie(
        key=COOKIE_TOKEN_NAME,
        value=hasil["access_token"],
        httponly=True,
        max_age=settings.jwt_expire_hours * 3600,
        samesite="lax",
        path="/",
    )
    return hasil


@router.post("/logout", response_model=MessageResponse)
def logout(
    response: Response,
    token: Optional[str] = Depends(ekstrak_token_request),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, str]:
    """UC-01 A3: Akhiri sesi login pengguna aktif."""
    hasil = sistem.keluar(token)
    response.delete_cookie(key=COOKIE_TOKEN_NAME, path="/")
    return hasil


@router.get("/me", response_model=AkunResponse)
def profil_aktif(
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
) -> dict[str, Any]:
    """Ambil profil dan peran pengguna yang sedang login."""
    return akun_aktif.to_dict()


@router.post("/reset-password", response_model=ResetPasswordResponse)
def reset_password(
    payload: ResetPasswordRequest,
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, str]:
    """UC-04: Cek email administrator & kirim respons simulasi tautan (tanpa login)."""
    return sistem.reset_password(payload.email)
