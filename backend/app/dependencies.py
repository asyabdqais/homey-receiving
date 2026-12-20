"""Dependency injection FastAPI untuk mengambil objek Sistem dan pengguna aktif."""

from __future__ import annotations

from typing import Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem, sistemUtama

COOKIE_TOKEN_NAME = "homey_access_token"
bearerScheme = HTTPBearer(auto_error=False)


def dapatkanSistem() -> Sistem:
    """Kembalikan instance kontrol `Sistem` aktif."""
    return sistemUtama


def ekstrakTokenRequest(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearerScheme),
) -> Optional[str]:
    """Ambil JWT token dari header `Authorization: Bearer` atau httpOnly cookie."""
    if credentials and credentials.credentials:
        return credentials.credentials
    return request.cookies.get(COOKIE_TOKEN_NAME)


def dapatkanAkunAktif(
    token: Optional[str] = Depends(ekstrakTokenRequest),
    sistem: Sistem = Depends(dapatkanSistem),
) -> Akun:
    """Kembalikan objek polimorfik `Administrator` atau `Karyawan` yang sedang login."""
    return sistem._ambilAkunDariToken(token)
