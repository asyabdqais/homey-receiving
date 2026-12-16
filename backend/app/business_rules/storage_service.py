"""Layanan penyimpanan foto barang dual-mode (local & Supabase Storage)."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Optional, Sequence
import uuid

from fastapi import UploadFile
import httpx

from app.business_rules.exceptions import GangguanSistemError, ValidasiError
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
        self._storage_mode: str = settings.storage_mode
        self._upload_dir_name: str = settings.upload_dir_name
        self._upload_dir_path: Path = settings.upload_dir_path
        self._supabase_url: str = settings.supabase_url
        self._supabase_service_key: str = settings.supabase_service_key
        self._supabase_bucket: str = settings.supabase_bucket

        if self._storage_mode == "local":
            self._upload_dir_path.mkdir(parents=True, exist_ok=True)

    @property
    def storage_mode(self) -> str:
        return self._storage_mode

    def validasi_jumlah_berkas(
        self, daftar_berkas: Optional[Sequence[Any]]
    ) -> None:
        """Pastikan maksimal hanya 1 foto yang dikirim pada satu permintaan."""
        if not daftar_berkas:
            return
        berkas_valid = [
            f for f in daftar_berkas if getattr(f, "filename", None)
        ]
        if len(berkas_valid) > 1:
            raise ValidasiError(
                "Hanya bisa mengunggah maksimal 1 foto dengan ukuran maksimal 2 MB."
            )

    def validasi_dan_baca_foto(
        self, berkas: Optional[UploadFile], wajib: bool = True
    ) -> Optional[tuple[bytes, str, str]]:
        """Validasi keberadaan, tipe gambar, dan batas ukuran <= 2 MB."""
        if berkas is None or not (berkas.filename or "").strip():
            if wajib:
                raise ValidasiError("Foto barang wajib dilampirkan")
            return None

        nama_asli = berkas.filename.strip()
        ext = Path(nama_asli).suffix.lower()
        content_type = (berkas.content_type or "").strip().lower()

        is_mime_image = content_type.startswith("image/")
        is_ext_image = ext in self.ALLOWED_EXTENSIONS

        if not is_mime_image and not is_ext_image:
            raise ValidasiError("Berkas foto barang harus berupa gambar")
        if content_type and not is_mime_image and content_type != "application/octet-stream":
            raise ValidasiError("Berkas foto barang harus berupa gambar")

        if not is_ext_image:
            ext = self.MIME_TO_EXT.get(content_type, ".jpg")
        if not is_mime_image:
            content_type = (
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

        return data, ext, content_type

    def simpan_foto(self, berkas: UploadFile) -> str:
        """Validasi lalu simpan foto sesuai `STORAGE_MODE` (`local` atau `supabase`)."""
        hasil = self.validasi_dan_baca_foto(berkas, wajib=True)
        if hasil is None:
            raise ValidasiError("Foto barang wajib dilampirkan")

        content, ext, content_type = hasil
        nama_unik = f"{uuid.uuid4().hex}{ext}"

        mode = (self._storage_mode or "local").lower()
        if mode == "supabase":
            return self._simpan_ke_supabase(nama_unik, content, content_type)
        if mode == "local":
            return self._simpan_ke_lokal(nama_unik, content)
        raise GangguanSistemError(
            f"Konfigurasi STORAGE_MODE '{self._storage_mode}' tidak dikenali."
        )

    def _simpan_ke_lokal(self, nama_unik: str, content: bytes) -> str:
        """Simpan foto ke direktori lokal `uploads/` dan kembalikan path relatif."""
        try:
            self._upload_dir_path.mkdir(parents=True, exist_ok=True)
            tujuan = self._upload_dir_path / nama_unik
            tujuan.write_bytes(content)
            return f"{self._upload_dir_name}/{nama_unik}"
        except OSError as exc:
            raise GangguanSistemError(
                f"Gagal menyimpan foto ke penyimpanan lokal: {exc}"
            ) from exc

    def _simpan_ke_supabase(
        self, nama_unik: str, content: bytes, content_type: str
    ) -> str:
        """Unggah foto ke Supabase Storage via REST API httpx dan kembalikan public URL."""
        if not self._supabase_url or not self._supabase_service_key:
            raise GangguanSistemError(
                "Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_KEY belum diatur di .env."
            )

        upload_url = (
            f"{self._supabase_url}/storage/v1/object/"
            f"{self._supabase_bucket}/{nama_unik}"
        )
        headers = {
            "Authorization": f"Bearer {self._supabase_service_key}",
            "apikey": self._supabase_service_key,
            "Content-Type": content_type,
            "x-upsert": "true",
        }

        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(upload_url, content=content, headers=headers)
        except httpx.HTTPError as exc:
            raise GangguanSistemError(
                f"Gagal menghubungi layanan Supabase Storage: {exc}"
            ) from exc

        if resp.status_code not in (200, 201):
            raise GangguanSistemError(
                f"Gagal mengunggah foto ke Supabase Storage (HTTP {resp.status_code}): {resp.text}"
            )

        return (
            f"{self._supabase_url}/storage/v1/object/public/"
            f"{self._supabase_bucket}/{nama_unik}"
        )
