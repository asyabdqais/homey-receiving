"""Layanan penyimpanan foto barang dual-mode (local & Supabase Storage) pada paket BusinessRules."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Optional, Sequence
import uuid

from fastapi import UploadFile
import httpx

from app.BusinessRules.Exceptions import GangguanSistemError, ValidasiError
from app.config import settings


class StorageService:
    """Mengelola validasi dan penyimpanan foto barang masuk (maks 1 gambar <= 2 MB).

    Mendukung 2 mode berdasarkan `STORAGE_MODE` di `.env`:
    - `local`: menyimpan berkas ke folder lokal `uploads/` (dilayani lewat StaticFiles).
    - `supabase`: mengunggah berkas ke Supabase Storage bucket melalui REST API `httpx`
      dan mengembalikan public URL-nya.
    """

    MAX_FILE_SIZE_BYTES: int = 2 * 1024 * 1024  # 2 MB (2.097.152 byte)
    ALLOWED_EXTENSIONS: set[str] = {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".gif",
        ".bmp",
        ".heic",
        ".avif",
    }
    MIME_TO_EXT: dict[str, str] = {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
        "image/bmp": ".bmp",
        "image/heic": ".heic",
        "image/avif": ".avif",
    }

    def __init__(self) -> None:
        self._storageMode: str = settings.storage_mode
        self._uploadDirName: str = settings.upload_dir_name
        self._uploadDirPath: Path = settings.upload_dir_path
        self._supabaseUrl: str = settings.supabase_url
        self._supabaseServiceKey: str = settings.supabase_service_key
        self._supabaseBucket: str = settings.supabase_bucket

        if self._storageMode == "local":
            self._uploadDirPath.mkdir(parents=True, exist_ok=True)

    @property
    def storageMode(self) -> str:
        return self._storageMode

    def validasiJumlahBerkas(
        self, daftarBerkas: Optional[Sequence[Any]]
    ) -> None:
        """Pastikan maksimal hanya 1 foto yang dikirim pada satu permintaan."""
        if not daftarBerkas:
            return
        berkasValid = [
            f for f in daftarBerkas if getattr(f, "filename", None)
        ]
        if len(berkasValid) > 1:
            raise ValidasiError(
                "Hanya bisa mengunggah maksimal 1 foto dengan ukuran maksimal 2 MB."
            )

    def validasiDanBacaFoto(
        self, berkas: Optional[UploadFile], wajib: bool = True
    ) -> Optional[tuple[bytes, str, str]]:
        """Validasi keberadaan, tipe gambar, dan batas ukuran <= 2 MB."""
        if berkas is None or not (berkas.filename or "").strip():
            if wajib:
                raise ValidasiError("Foto barang wajib dilampirkan")
            return None

        namaAsli = berkas.filename.strip()
        ext = Path(namaAsli).suffix.lower()
        contentType = (berkas.content_type or "").strip().lower()

        isMimeImage = contentType.startswith("image/")
        isExtImage = ext in self.ALLOWED_EXTENSIONS

        if not isMimeImage and not isExtImage:
            raise ValidasiError("Berkas foto barang harus berupa gambar")
        if (
            contentType
            and not isMimeImage
            and contentType != "application/octet-stream"
        ):
            raise ValidasiError("Berkas foto barang harus berupa gambar")

        if not isExtImage:
            ext = self.MIME_TO_EXT.get(contentType, ".jpg")
        if not isMimeImage:
            contentType = (
                "image/jpeg"
                if ext in {".jpg", ".jpeg"}
                else f"image/{ext.lstrip('.')}"
            )

        berkas.file.seek(0)
        data = berkas.file.read(self.MAX_FILE_SIZE_BYTES + 1)
        berkas.file.seek(0)

        if len(data) == 0:
            raise ValidasiError("Foto barang wajib dilampirkan")
        if len(data) > self.MAX_FILE_SIZE_BYTES:
            raise ValidasiError("Ukuran foto melebihi batas 2 MB")

        return data, ext, contentType

    def simpanFoto(self, berkas: UploadFile) -> str:
        """Validasi lalu simpan foto sesuai `STORAGE_MODE` (`local` atau `supabase`)."""
        hasil = self.validasiDanBacaFoto(berkas, wajib=True)
        if hasil is None:
            raise ValidasiError("Foto barang wajib dilampirkan")

        content, ext, contentType = hasil
        namaUnik = f"{uuid.uuid4().hex}{ext}"

        mode = (self._storageMode or "local").lower()
        if mode == "supabase":
            return self._simpanKeSupabase(namaUnik, content, contentType)
        if mode == "local":
            return self._simpanKeLokal(namaUnik, content)
        raise GangguanSistemError(
            f"Konfigurasi STORAGE_MODE '{self._storageMode}' tidak dikenali."
        )

    def _simpanKeLokal(self, namaUnik: str, content: bytes) -> str:
        """Simpan foto ke direktori lokal `uploads/` dan kembalikan path relatif."""
        try:
            self._uploadDirPath.mkdir(parents=True, exist_ok=True)
            tujuan = self._uploadDirPath / namaUnik
            tujuan.write_bytes(content)
            return f"{self._uploadDirName}/{namaUnik}"
        except OSError as exc:
            raise GangguanSistemError(
                f"Gagal menyimpan foto ke penyimpanan lokal: {exc}"
            ) from exc

    def _simpanKeSupabase(
        self, namaUnik: str, content: bytes, contentType: str
    ) -> str:
        """Unggah foto ke Supabase Storage via REST API httpx dan kembalikan public URL."""
        if not self._supabaseUrl or not self._supabaseServiceKey:
            raise GangguanSistemError(
                "Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur di .env."
            )

        uploadUrl = (
            f"{self._supabaseUrl}/storage/v1/object/"
            f"{self._supabaseBucket}/{namaUnik}"
        )
        headers = {
            "Authorization": f"Bearer {self._supabaseServiceKey}",
            "apikey": self._supabaseServiceKey,
            "Content-Type": contentType,
            "x-upsert": "true",
        }

        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(uploadUrl, content=content, headers=headers)
        except httpx.HTTPError as exc:
            raise GangguanSistemError(
                f"Gagal menghubungi layanan Supabase Storage: {exc}"
            ) from exc

        if resp.status_code not in (200, 201):
            raise GangguanSistemError(
                f"Gagal mengunggah foto ke Supabase Storage (HTTP {resp.status_code}): {resp.text}"
            )

        return (
            f"{self._supabaseUrl}/storage/v1/object/public/"
            f"{self._supabaseBucket}/{namaUnik}"
        )
