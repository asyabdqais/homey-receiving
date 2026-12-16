"""Kelas kontrol Sistem (<<control>>) yang memegang seluruh aturan bisnis UC-01 s.d. UC-09."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from io import BytesIO
import math
import re
from typing import Any, Optional, Sequence
from urllib.parse import quote
import uuid

from fastapi import UploadFile
import jwt
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from app.artifacts.akun import Akun
from app.artifacts.barang_masuk import BarangMasuk
from app.artifacts.base_entity import BaseEntity
from app.business_rules.exceptions import (
    AutentikasiError,
    DataTidakDitemukanError,
    GangguanSistemError,
    HakAksesError,
    ValidasiError,
)
from app.business_rules.storage_service import StorageService
from app.config import settings

NAMA_BULAN_ID = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
]


def _format_tanggal_indonesia(nilai: Optional[date | datetime | str]) -> str:
    """Format objek tanggal / string YYYY-MM-DD menjadi contoh `24 Oktober 2026`."""
    if nilai is None:
        return ""
    if isinstance(nilai, datetime):
        tgl = nilai.date()
    elif isinstance(nilai, date):
        tgl = nilai
    else:
        teks = str(nilai).strip()
        if not teks:
            return ""
        try:
            tgl = date.fromisoformat(teks[:10])
        except ValueError:
            return teks
    return f"{tgl.day} {NAMA_BULAN_ID[tgl.month - 1]} {tgl.year}"


class Sistem:
    """<<control>> Sistem pada paket BusinessRules sesuai Class & Sequence Diagram.

    Menangani seluruh validasi input, autentikasi sesi JWT, pemeriksaan hak akses
    polimorfik (`Administrator` vs `Karyawan`), batas waktu ubah 15 menit,
    penyimpanan foto melalui `StorageService`, dan penyusunan laporan Excel `.xlsx`.
    """

    def __init__(self, storage_service: Optional[StorageService] = None) -> None:
        self._storage: StorageService = storage_service or StorageService()
        self._token_dicabut: set[str] = set()

    @property
    def storage_service(self) -> StorageService:
        return self._storage

    def cek_kesehatan(self) -> dict[str, Any]:
        """Uji konektivitas aplikasi dengan database PostgreSQL melalui BaseEntity."""
        info_db = BaseEntity.cek_koneksi()
        return {
            "status": "ok",
            "storage_mode": self._storage.storage_mode,
            "database": info_db.get("database"),
            "pengguna_db": info_db.get("pengguna_db"),
            "waktu_server": (
                info_db["waktu_server"].isoformat()
                if hasattr(info_db.get("waktu_server"), "isoformat")
                else str(info_db.get("waktu_server", ""))
            ),
        }

    # ==================================================================
    # UC-01: Login & Logout
    # ==================================================================
    def validasi(self, nama_pengguna: str, kata_sandi: str) -> dict[str, Any]:
        """UC-01: Validasi kredensial login (case-sensitive & is_active = TRUE)."""
        if not nama_pengguna or not nama_pengguna.strip() or not kata_sandi:
            raise ValidasiError("Kolom wajib diisi")

        akun = Akun.validasi(nama_pengguna, kata_sandi)
        if akun is None:
            raise AutentikasiError("Nama pengguna atau kata sandi tidak sesuai")

        token = self.buat_token_sesi(akun)
        return {
            "message": "Login berhasil",
            "access_token": token,
            "token_type": "bearer",
            "akun": akun.to_dict(),
        }

    def buat_token_sesi(self, akun: Akun) -> str:
        """Buat JWT access token untuk sesi login pengguna."""
        sekarang = datetime.now(timezone.utc)
        kedaluwarsa = sekarang + timedelta(hours=settings.jwt_expire_hours)
        payload = {
            "sub": akun.id_akun,
            "nama_pengguna": akun.nama_pengguna,
            "peran": akun.peran,
            "iat": int(sekarang.timestamp()),
            "exp": int(kedaluwarsa.timestamp()),
            "jti": uuid.uuid4().hex,
        }
        return jwt.encode(
            payload, settings.jwt_secret, algorithm=settings.jwt_algorithm
        )

    def ambil_akun_dari_token(self, token: Optional[str]) -> Akun:
        """Verifikasi token sesi dan kembalikan objek polimorfik Administrator/Karyawan."""
        if not token or not token.strip():
            raise AutentikasiError("Sesi login tidak ditemukan. Silakan masuk terlebih dahulu.")

        bersih = token.strip()
        if bersih in self._token_dicabut:
            raise AutentikasiError("Sesi login telah berakhir. Silakan masuk kembali.")

        try:
            payload = jwt.decode(
                bersih,
                settings.jwt_secret,
                algorithms=[settings.jwt_algorithm],
            )
        except jwt.ExpiredSignatureError as exc:
            raise AutentikasiError(
                "Sesi login telah kedaluwarsa. Silakan masuk kembali."
            ) from exc
        except jwt.InvalidTokenError as exc:
            raise AutentikasiError("Token sesi tidak valid.") from exc

        jti = payload.get("jti")
        if jti and jti in self._token_dicabut:
            raise AutentikasiError("Sesi login telah berakhir. Silakan masuk kembali.")

        id_akun = payload.get("sub")
        if not id_akun:
            raise AutentikasiError("Data sesi pengguna tidak valid.")

        akun = Akun.ambil_data_akun(str(id_akun))
        if akun is None or not akun.is_active:
            raise AutentikasiError("Akun sudah tidak aktif atau tidak ditemukan.")
        return akun

    def keluar(self, token: Optional[str] = None) -> dict[str, str]:
        """UC-01 A3: Logout pengguna dan akhiri sesi aktif."""
        self.akhiri_sesi(token)
        return {"message": "Berhasil keluar dari sistem"}

    def akhiri_sesi(self, token: Optional[str] = None) -> None:
        """Cabut token sesi aktif agar tidak bisa dipakai kembali."""
        if not token:
            return
        bersih = token.strip()
        self._token_dicabut.add(bersih)
        try:
            payload = jwt.decode(
                bersih,
                settings.jwt_secret,
                algorithms=[settings.jwt_algorithm],
                options={"verify_exp": False},
            )
            jti = payload.get("jti")
            if jti:
                self._token_dicabut.add(str(jti))
        except jwt.InvalidTokenError:
            pass

    # ==================================================================
    # UC-04: Reset Password (Khusus Administrator, Tanpa Login)
    # ==================================================================
    def reset_password(self, email: str) -> dict[str, str]:
        """UC-04: Cek email administrator terdaftar & kirim respons simulasi tautan."""
        email_bersih = (email or "").strip()
        if not email_bersih:
            raise ValidasiError("Kolom wajib diisi")

        if not Akun.cek_email(email_bersih):
            raise ValidasiError("Email tidak terdaftar")

        tautan = self.kirim_tautan_reset(email_bersih)
        return {
            "message": (
                "Tautan reset dikirim ke email. Atur kata sandi baru lewat "
                "tautan itu, lalu masuk kembali di HOMEY."
            ),
            "email": email_bersih.lower(),
            "simulasi_tautan": tautan,
        }

    def kirim_tautan_reset(self, email: str) -> str:
        """Simulasi pengiriman tautan reset kata sandi ke sistem email eksternal."""
        token_simulasi = uuid.uuid4().hex
        return (
            f"https://mail-reset.external.homey/reset-password"
            f"?email={quote(email.lower())}&token={token_simulasi}"
        )

    # ==================================================================
    # UC-02: Registrasi dan Kelola Akun (Khusus Administrator)
    # ==================================================================
    def _pastikan_hak_kelola_akun(self, pemohon: Akun) -> None:
        if not pemohon.boleh_kelola_akun():
            raise HakAksesError(
                "Akses ditolak. Hanya administrator yang dapat mengelola akun."
            )

    def ambil_daftar_akun(self, pemohon: Akun) -> list[dict[str, Any]]:
        """UC-02: Ambil daftar seluruh akun aktif (khusus administrator)."""
        self._pastikan_hak_kelola_akun(pemohon)
        daftar = Akun.ambil_daftar_akun()
        return [akun.to_dict() for akun in daftar]

    def ambil_data_akun(self, pemohon: Akun, id_akun: str) -> dict[str, Any]:
        """UC-02: Ambil detail satu akun aktif berdasarkan `id_akun`."""
        self._pastikan_hak_kelola_akun(pemohon)
        akun = Akun.ambil_data_akun(id_akun)
        if akun is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        return akun.to_dict()

    def validasi_data_akun(
        self,
        nama_lengkap: str,
        nama_pengguna: str,
        kata_sandi: str,
        konfirmasi_kata_sandi: str,
    ) -> bool:
        """UC-02 E1: Validasi kelengkapan dan aturan kata sandi saat tambah akun."""
        if not (nama_lengkap or "").strip():
            raise ValidasiError("Nama lengkap wajib diisi")
        if not (nama_pengguna or "").strip():
            raise ValidasiError("Nama pengguna wajib diisi")
        if not kata_sandi or not kata_sandi.strip():
            raise ValidasiError("Kata sandi wajib diisi")
        if not konfirmasi_kata_sandi or not konfirmasi_kata_sandi.strip():
            raise ValidasiError("Konfirmasi kata sandi wajib diisi")

        if kata_sandi != konfirmasi_kata_sandi:
            raise ValidasiError("Kata sandi tidak cocok")
        if len(kata_sandi) < 8:
            raise ValidasiError("Kata sandi minimal 8 karakter")

        if not Akun.cek_nama_pengguna(nama_pengguna.strip()):
            raise ValidasiError(
                f"Nama pengguna {nama_pengguna.strip()} sudah dipakai"
            )
        return True

    def tambah_akun(
        self,
        pemohon: Akun,
        nama_lengkap: str,
        nama_pengguna: str,
        kata_sandi: str,
        konfirmasi_kata_sandi: str,
    ) -> dict[str, Any]:
        """UC-02: Tambah akun baru yang otomatis berperan `karyawan`."""
        self._pastikan_hak_kelola_akun(pemohon)
        self.validasi_data_akun(
            nama_lengkap=nama_lengkap,
            nama_pengguna=nama_pengguna,
            kata_sandi=kata_sandi,
            konfirmasi_kata_sandi=konfirmasi_kata_sandi,
        )
        akun_baru = Akun.simpan_akun_baru(
            nama_lengkap=nama_lengkap.strip(),
            nama_pengguna=nama_pengguna.strip(),
            kata_sandi=kata_sandi,
            peran="karyawan",
        )
        return akun_baru.to_dict()

    def validasi_akun(self, nama_lengkap: str, nama_pengguna: str) -> bool:
        """UC-02 E2: Validasi kelengkapan nama lengkap & nama pengguna saat ubah akun."""
        if not (nama_lengkap or "").strip():
            raise ValidasiError("Nama lengkap wajib diisi")
        if not (nama_pengguna or "").strip():
            raise ValidasiError("Nama pengguna wajib diisi")
        return True

    def ubah_akun(
        self,
        pemohon: Akun,
        id_akun: str,
        nama_lengkap: str,
        nama_pengguna: str,
    ) -> dict[str, Any]:
        """UC-02: Ubah nama lengkap dan nama pengguna akun karyawan."""
        self._pastikan_hak_kelola_akun(pemohon)
        target = Akun.ambil_data_akun(id_akun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError("Akun administrator tidak memiliki aksi ubah.")

        self.validasi_akun(nama_lengkap, nama_pengguna)
        if not Akun.cek_nama_pengguna(nama_pengguna.strip(), id_akun=id_akun):
            raise ValidasiError(
                f"Nama pengguna {nama_pengguna.strip()} sudah dipakai"
            )

        diperbarui = Akun.simpan_perubahan(
            id_akun=id_akun,
            nama_lengkap=nama_lengkap.strip(),
            nama_pengguna=nama_pengguna.strip(),
        )
        if diperbarui is None:
            raise GangguanSistemError("Gagal memperbarui data akun.")
        return diperbarui.to_dict()

    def validasi_kata_sandi(
        self, kata_sandi: str, konfirmasi_kata_sandi: str
    ) -> bool:
        """UC-02 E3: Validasi penggantian kata sandi karyawan (minimal 8 karakter & cocok)."""
        if not kata_sandi:
            raise ValidasiError("Kata sandi baru wajib diisi")
        if len(kata_sandi) < 8:
            raise ValidasiError("Kata sandi minimal 8 karakter")
        if kata_sandi != konfirmasi_kata_sandi:
            raise ValidasiError("Konfirmasi kata sandi tidak cocok")
        return True

    def ganti_kata_sandi(
        self,
        pemohon: Akun,
        id_akun: str,
        kata_sandi: str,
        konfirmasi_kata_sandi: str,
    ) -> dict[str, str]:
        """UC-02: Ganti kata sandi akun karyawan oleh administrator."""
        self._pastikan_hak_kelola_akun(pemohon)
        target = Akun.ambil_data_akun(id_akun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError(
                "Akun administrator tidak dapat diganti kata sandinya lewat menu Kelola Akun."
            )

        self.validasi_kata_sandi(kata_sandi, konfirmasi_kata_sandi)
        berhasil = Akun.simpan_kata_sandi(id_akun=id_akun, kata_sandi=kata_sandi)
        if not berhasil:
            raise GangguanSistemError("Gagal memperbarui kata sandi akun.")
        return {"message": "Kata sandi berhasil diganti"}

    def hapus_akun(self, pemohon: Akun, id_akun: str) -> dict[str, str]:
        """UC-02: Soft delete akun karyawan (is_active = FALSE); tolak administrator."""
        self._pastikan_hak_kelola_akun(pemohon)
        target = Akun.ambil_data_akun(id_akun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError("Akun administrator tidak dapat dihapus")

        try:
            berhasil = Akun.hapus_akun(id_akun)
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Akun tetap tersimpan."
            ) from exc

        if not berhasil:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Akun tetap tersimpan."
            )
        return {"message": f"Akun {target.nama_lengkap} berhasil dihapus"}

    # ==================================================================
    # UC-03, UC-05, UC-06, UC-07: Pengelolaan Barang Masuk
    # ==================================================================
    def _serialisasi_barang_dengan_akses(
        self, barang: BarangMasuk, pemohon: Akun
    ) -> dict[str, Any]:
        data = barang.to_dict()
        data["boleh_ubah"] = pemohon.boleh_ubah_barang(barang)
        data["boleh_hapus"] = pemohon.boleh_hapus_barang(barang)
        return data

    @staticmethod
    def _parse_tanggal(nilai: Optional[str], label_error: str) -> date:
        teks = (nilai or "").strip()
        if not teks:
            raise ValidasiError(label_error)
        try:
            return date.fromisoformat(teks)
        except ValueError as exc:
            raise ValidasiError("Format tanggal tidak valid (gunakan YYYY-MM-DD)") from exc

    def validasi_data(
        self,
        tanggal_diterima: Optional[str],
        nama_barang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        ada_foto: bool,
        kategori_lainnya: Optional[str] = None,
        satuan_lainnya: Optional[str] = None,
    ) -> tuple[date, str, str, int, str, str]:
        """UC-03 & UC-06 E1: Validasi seluruh kolom formulir barang masuk."""
        tgl = self._parse_tanggal(tanggal_diterima, "Tanggal diterima wajib diisi")

        nama_bersih = (nama_barang or "").strip()
        if not nama_bersih:
            raise ValidasiError("Nama barang wajib diisi")

        kat_awal = (kategori or "").strip()
        if not kat_awal:
            raise ValidasiError("Kolom wajib diisi")
        if kat_awal.lower() == "dan lainnya":
            kat_manual = (kategori_lainnya or "").strip()
            if not kat_manual:
                raise ValidasiError("Jenis kategori wajib diisi")
            kat_final = kat_manual
        else:
            kat_final = kat_awal

        if jumlah is None or (isinstance(jumlah, str) and not jumlah.strip()):
            raise ValidasiError("Jumlah wajib diisi")
        if isinstance(jumlah, bool):
            raise ValidasiError("Jumlah harus berupa angka")

        raw_jumlah = str(jumlah).strip()
        try:
            nilai_float = float(raw_jumlah.replace(",", "."))
        except ValueError as exc:
            raise ValidasiError("Jumlah harus berupa angka") from exc

        if math.isnan(nilai_float) or math.isinf(nilai_float):
            raise ValidasiError("Jumlah harus berupa angka")
        if nilai_float <= 0:
            raise ValidasiError("Jumlah harus lebih dari 0")
        if not re.fullmatch(r"\+?\d+", raw_jumlah):
            raise ValidasiError("Jumlah harus berupa bilangan bulat")
        jumlah_int = int(raw_jumlah)

        sat_awal = (satuan or "").strip()
        if not sat_awal:
            raise ValidasiError("Kolom wajib diisi")
        if sat_awal.lower() == "dan lainnya":
            sat_manual = (satuan_lainnya or "").strip()
            if not sat_manual:
                raise ValidasiError("Jenis satuan wajib diisi")
            sat_final = sat_manual
        else:
            sat_final = sat_awal

        pemasok_bersih = (pemasok or "").strip()
        if not pemasok_bersih:
            raise ValidasiError("Pemasok atau pengirim wajib diisi")

        if not ada_foto:
            raise ValidasiError("Foto barang wajib dilampirkan")

        return tgl, nama_bersih, kat_final, jumlah_int, sat_final, pemasok_bersih

    def cek_hak_akses(
        self, barang: BarangMasuk, akun: Akun, aksi: str = "ubah"
    ) -> bool:
        """Periksa hak akses ubah/hapus barang menggunakan polimorfisme Akun."""
        if aksi == "hapus":
            return akun.boleh_hapus_barang(barang)
        return akun.boleh_ubah_barang(barang)

    def cek_batas_waktu(
        self,
        waktu_ditambahkan: Optional[datetime],
        peran: str,
        waktu_acuan: Optional[datetime] = None,
    ) -> bool:
        """UC-06: Batas waktu 15 menit sejak `waktu_ditambahkan` khusus karyawan."""
        if (peran or "").strip().lower() == "administrator":
            return True
        if waktu_ditambahkan is None:
            return False

        acuan = waktu_acuan
        if acuan is None:
            acuan = (
                datetime.now(waktu_ditambahkan.tzinfo)
                if waktu_ditambahkan.tzinfo is not None
                else datetime.now()
            )

        w_awal = waktu_ditambahkan
        if acuan.tzinfo is not None and w_awal.tzinfo is None:
            acuan = acuan.replace(tzinfo=None)
        elif acuan.tzinfo is None and w_awal.tzinfo is not None:
            w_awal = w_awal.replace(tzinfo=None)

        return (acuan - w_awal) <= timedelta(minutes=15)

    def simpan_barang(
        self,
        pemohon: Akun,
        tanggal_diterima: Optional[str],
        nama_barang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        catatan: Optional[str],
        berkas_foto: Optional[UploadFile],
        daftar_berkas: Optional[Sequence[Any]] = None,
        kategori_lainnya: Optional[str] = None,
        satuan_lainnya: Optional[str] = None,
    ) -> dict[str, Any]:
        """UC-03: Validasi data & foto (1 gambar <= 2 MB), simpan foto, lalu simpan barang."""
        self._storage.validasi_jumlah_berkas(daftar_berkas)
        ada_foto = berkas_foto is not None and bool(
            (berkas_foto.filename or "").strip()
        )
        tgl, nama, kat, jml, sat, pmsk = self.validasi_data(
            tanggal_diterima=tanggal_diterima,
            nama_barang=nama_barang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            ada_foto=ada_foto,
            kategori_lainnya=kategori_lainnya,
            satuan_lainnya=satuan_lainnya,
        )

        # Validasi ukuran & tipe foto sebelum menyimpan
        assert berkas_foto is not None
        lokasi_foto = self._storage.simpan_foto(berkas_foto)

        catatan_bersih = (catatan or "").strip() or None
        barang_baru = BarangMasuk.simpan_barang(
            tanggal_diterima=tgl,
            nama_barang=nama,
            kategori=kat,
            jumlah=jml,
            satuan=sat,
            pemasok=pmsk,
            catatan=catatan_bersih,
            foto=lokasi_foto,
            penambah=str(pemohon.id_akun),
        )
        return self._serialisasi_barang_dengan_akses(barang_baru, pemohon)

    def ambil_daftar_barang(
        self, pemohon: Akun, page: int = 1, limit: int = 20
    ) -> dict[str, Any]:
        """UC-05: Ambil daftar kartu barang masuk dengan pagination (maks 20/halaman)."""
        return self.cari_barang(pemohon=pemohon, page=page, limit=limit)

    def ambil_riwayat_barang(
        self, pemohon: Akun, page: int = 1, limit: int = 20
    ) -> dict[str, Any]:
        """UC-05 A1 (Beranda): Ambil seluruh riwayat kartu barang per tanggal."""
        return self.cari_barang(pemohon=pemohon, page=page, limit=limit)

    def ambil_halaman_data(
        self, pemohon: Akun, nomor_halaman: int = 1
    ) -> dict[str, Any]:
        """UC-05 A2: Berpindah halaman data barang masuk."""
        return self.cari_barang(pemohon=pemohon, page=nomor_halaman, limit=20)

    def cari_barang(
        self,
        pemohon: Akun,
        kata_kunci: Optional[str] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict[str, Any]:
        """UC-05: Lihat, cari (nama/pemasok), dan filter (kategori & tanggal) data barang."""
        tgl_filter: Optional[date] = None
        if tanggal and tanggal.strip():
            tgl_filter = self._parse_tanggal(
                tanggal, "Format tanggal filter tidak valid"
            )

        safe_page = max(1, int(page))
        safe_limit = min(20, max(1, int(limit)))

        daftar, total = BarangMasuk.cari_barang(
            kata_kunci=kata_kunci,
            kategori=kategori,
            tanggal=tgl_filter,
            page=safe_page,
            limit=safe_limit,
        )
        items = [
            self._serialisasi_barang_dengan_akses(b, pemohon) for b in daftar
        ]
        total_pages = max(1, math.ceil(total / safe_limit)) if total > 0 else 0
        pesan = (
            f"{len(items)} dari {total} data"
            if total > 0
            else "Data tidak ditemukan"
        )
        return {
            "items": items,
            "total": total,
            "page": safe_page,
            "limit": safe_limit,
            "total_pages": total_pages,
            "message": pesan,
        }

    def ambil_data_barang(self, pemohon: Akun, id_barang: str) -> dict[str, Any]:
        """UC-05 & UC-06: Ambil detail 1 barang untuk pra-isi Form Ubah Barang."""
        barang = BarangMasuk.ambil_data_barang(id_barang)
        if barang is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")
        return self._serialisasi_barang_dengan_akses(barang, pemohon)

    def simpan_perubahan(
        self,
        pemohon: Akun,
        id_barang: str,
        tanggal_diterima: Optional[str],
        nama_barang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        catatan: Optional[str],
        berkas_foto: Optional[UploadFile] = None,
        daftar_berkas: Optional[Sequence[Any]] = None,
        kategori_lainnya: Optional[str] = None,
        satuan_lainnya: Optional[str] = None,
    ) -> dict[str, Any]:
        """UC-06: Ubah data barang masuk (cek kepemilikan & batas 15 menit khusus karyawan)."""
        barang_lama = BarangMasuk.ambil_data_barang(id_barang)
        if barang_lama is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")

        # Cek kepemilikan terlebih dahulu untuk karyawan
        if pemohon.peran != "administrator" and barang_lama.penambah != pemohon.id_akun:
            raise HakAksesError(
                "Anda tidak memiliki hak akses untuk mengubah data barang ini."
            )

        self._storage.validasi_jumlah_berkas(daftar_berkas)
        ada_foto_baru = berkas_foto is not None and bool(
            (berkas_foto.filename or "").strip()
        )
        if ada_foto_baru and berkas_foto is not None:
            # Validasi berkas baru terlebih dahulu (E1 mendahului penyimpanan)
            self._storage.validasi_dan_baca_foto(berkas_foto, wajib=True)

        tgl, nama, kat, jml, sat, pmsk = self.validasi_data(
            tanggal_diterima=tanggal_diterima,
            nama_barang=nama_barang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            ada_foto=bool(ada_foto_baru or barang_lama.foto),
            kategori_lainnya=kategori_lainnya,
            satuan_lainnya=satuan_lainnya,
        )

        # E2: Cek batas waktu 15 menit khusus karyawan memakai polimorfisme & waktu server DB
        masih_boleh = self.cek_batas_waktu(
            waktu_ditambahkan=barang_lama.waktu_ditambahkan,
            peran=pemohon.peran,
            waktu_acuan=barang_lama.waktu_server,
        ) and pemohon.boleh_ubah_barang(barang_lama)

        if not masih_boleh:
            raise HakAksesError(
                "Batas waktu perubahan 15 menit sudah terlewati",
                code="TIME_LIMIT_EXCEEDED",
            )

        lokasi_foto = (
            self._storage.simpan_foto(berkas_foto)
            if (ada_foto_baru and berkas_foto is not None)
            else barang_lama.foto
        )
        catatan_bersih = (catatan or "").strip() or None

        diperbarui = BarangMasuk.simpan_perubahan(
            id_barang=id_barang,
            tanggal_diterima=tgl,
            nama_barang=nama,
            kategori=kat,
            jumlah=jml,
            satuan=sat,
            pemasok=pmsk,
            catatan=catatan_bersih,
            foto=lokasi_foto,
            pengubah=str(pemohon.id_akun),
        )
        if diperbarui is None:
            raise GangguanSistemError("Gagal menyimpan perubahan data barang.")
        return self._serialisasi_barang_dengan_akses(diperbarui, pemohon)

    def hapus_data_barang(
        self, pemohon: Akun, id_barang: str
    ) -> dict[str, str]:
        """UC-07: Hapus data barang masuk (administrator semua, karyawan milik sendiri)."""
        barang = BarangMasuk.ambil_data_barang(id_barang)
        if barang is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")

        if not pemohon.boleh_hapus_barang(barang):
            raise HakAksesError(
                "Anda tidak memiliki hak akses untuk menghapus data barang ini."
            )

        try:
            berhasil = BarangMasuk.hapus_barang(id_barang)
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Data tetap tersimpan."
            ) from exc

        if not berhasil:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Data tetap tersimpan."
            )
        return {"message": f"Data barang {barang.nama_barang} berhasil dihapus"}

    def buka_kamera(self) -> bool:
        """UC-03 A1: Representasi metode kontrol sesuai Class Diagram."""
        return True

    def batalkan(self) -> None:
        """UC-02 / UC-03 / UC-07: Pembatalan aksi dialog/form sesuai Class Diagram."""
        return None

    def batalkan_perubahan(self) -> None:
        """UC-06 A1: Pembatalan perubahan form ubah barang sesuai Class Diagram."""
        return None

    # ==================================================================
    # UC-09: Riwayat Aktivitas (Read-Only, Administrator & Karyawan)
    # ==================================================================
    def validasi_tanggal(
        self, tanggal_awal: Optional[date], tanggal_akhir: Optional[date]
    ) -> bool:
        """UC-09 E1: Tolak jika `tanggal_akhir < tanggal_awal`."""
        if (
            tanggal_awal is not None
            and tanggal_akhir is not None
            and tanggal_akhir < tanggal_awal
        ):
            raise ValidasiError("Tanggal akhir lebih awal dari tanggal awal")
        return True

    def ambil_riwayat(
        self, pemohon: Akun, page: int = 1, limit: int = 20
    ) -> dict[str, Any]:
        """UC-09: Ambil tabel riwayat read-only halaman pertama."""
        return self.cari_riwayat(pemohon=pemohon, page=page, limit=limit)

    def ambil_semua_riwayat(
        self, pemohon: Akun, page: int = 1, limit: int = 20
    ) -> dict[str, Any]:
        """UC-09 A1: Tampilkan seluruh riwayat tanpa rentang tanggal."""
        return self.cari_riwayat(pemohon=pemohon, page=page, limit=limit)

    def ambil_halaman_riwayat(
        self, pemohon: Akun, nomor_halaman: int = 1
    ) -> dict[str, Any]:
        """UC-09 A2: Berpindah halaman pada tabel riwayat."""
        return self.cari_riwayat(pemohon=pemohon, page=nomor_halaman, limit=20)

    def cari_riwayat(
        self,
        pemohon: Akun,
        tanggal_awal: Optional[str] = None,
        tanggal_akhir: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict[str, Any]:
        """UC-09: Ambil data riwayat dari `v_riwayat_barang` dengan filter rentang tanggal."""
        _ = pemohon  # Terproteksi login bagi administrator maupun karyawan
        tgl_awal: Optional[date] = None
        tgl_akhir: Optional[date] = None

        if tanggal_awal and tanggal_awal.strip():
            tgl_awal = self._parse_tanggal(
                tanggal_awal, "Format tanggal awal tidak valid"
            )
        if tanggal_akhir and tanggal_akhir.strip():
            tgl_akhir = self._parse_tanggal(
                tanggal_akhir, "Format tanggal akhir tidak valid"
            )

        self.validasi_tanggal(tgl_awal, tgl_akhir)

        safe_page = max(1, int(page))
        safe_limit = min(20, max(1, int(limit)))

        items, total = BarangMasuk.cari_riwayat(
            tanggal_awal=tgl_awal,
            tanggal_akhir=tgl_akhir,
            page=safe_page,
            limit=safe_limit,
        )
        total_pages = max(1, math.ceil(total / safe_limit)) if total > 0 else 0
        pesan = (
            f"{len(items)} dari {total} data"
            if total > 0
            else "Data tidak ditemukan"
        )
        return {
            "items": items,
            "total": total,
            "page": safe_page,
            "limit": safe_limit,
            "total_pages": total_pages,
            "message": pesan,
        }

    # ==================================================================
    # UC-08: Laporan Penerimaan Barang (.xlsx, Khusus Administrator)
    # ==================================================================
    def ekspor_laporan(self, pemohon: Akun) -> bytes:
        """UC-08: Ekspor SELURUH data barang masuk dari semua halaman ke berkas Excel (.xlsx)."""
        if not pemohon.boleh_ekspor_laporan():
            raise HakAksesError(
                "Akses ditolak. Hanya administrator yang dapat mengekspor laporan Excel."
            )

        daftar_barang = BarangMasuk.ambil_semua_barang()
        if not daftar_barang:
            raise ValidasiError("Data tidak tersedia")

        return self.susun_berkas(daftar_barang)

    def susun_berkas(self, daftar_barang: list[BarangMasuk]) -> bytes:
        """UC-08: Susun berkas `.xlsx` memakai `openpyxl` sesuai kolom spesifikasi analis."""
        try:
            wb = Workbook()
            ws = wb.active
            assert ws is not None
            ws.title = "Riwayat"

            headers = [
                "Tanggal",
                "Nama barang",
                "Kategori",
                "Jumlah",
                "Pemasok/Pengirim",
                "Diinput oleh",
            ]
            ws.append(headers)

            header_fill = PatternFill(
                start_color="E3E8D3", end_color="E3E8D3", fill_type="solid"
            )
            header_font = Font(name="Calibri", size=11, bold=True, color="2D3E30")
            thin_side = Side(border_style="thin", color="CBD3BC")
            cell_border = Border(
                left=thin_side, right=thin_side, top=thin_side, bottom=thin_side
            )

            for col_idx in range(1, len(headers) + 1):
                cell = ws.cell(row=1, column=col_idx)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.border = cell_border

            for barang in daftar_barang:
                baris = [
                    _format_tanggal_indonesia(barang.tanggal_diterima),
                    barang.nama_barang,
                    barang.kategori,
                    f"{barang.jumlah} {barang.satuan}".strip(),
                    barang.pemasok,
                    barang.nama_penambah,
                ]
                ws.append(baris)

            for row in ws.iter_rows(
                min_row=2, max_row=ws.max_row, min_col=1, max_col=len(headers)
            ):
                for cell in row:
                    cell.border = cell_border
                    cell.alignment = Alignment(vertical="center")

            lebar_kolom = [20, 30, 18, 16, 26, 22]
            for idx, lebar in enumerate(lebar_kolom, start=1):
                kolom_huruf = ws.cell(row=1, column=idx).column_letter
                ws.column_dimensions[kolom_huruf].width = lebar

            buffer = BytesIO()
            wb.save(buffer)
            buffer.seek(0)
            return buffer.getvalue()
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi kesalahan saat menyusun berkas"
            ) from exc


# Singleton objek kontrol Sistem untuk digunakan oleh thin routers FastAPI
sistem_utama = Sistem()
