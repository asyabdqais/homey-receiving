"""Dependency injection FastAPI untuk mengambil objek Sistem dan pengguna aktif."""

from __future__ import annotations

from typing import Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem, sistem_utama

COOKIE_TOKEN_NAME = "homey_access_token"
bearer_scheme = HTTPBearer(auto_error=False)


def dapatkan_sistem() -> Sistem:
    """Kembalikan instance kontrol `Sistem` aktif."""
    return sistem_utama


def ekstrak_token_request(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[str]:
    """Ambil JWT token dari header `Authorization: Bearer` atau httpOnly cookie."""
    if credentials and credentials.credentials:
        return credentials.credentials
    return request.cookies.get(COOKIE_TOKEN_NAME)


def dapatkan_akun_aktif(
    token: Optional[str] = Depends(ekstrak_token_request),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> Akun:
    """Kembalikan objek polimorfik `Administrator` atau `Karyawan` yang sedang login."""
    return sistem.ambil_akun_dari_token(token)
