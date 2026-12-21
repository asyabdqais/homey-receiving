"""Kelas kontrol Sistem (<<control>>) pada paket BusinessRules (UC-01 s.d. UC-09)."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from io import BytesIO
import math
import re
from typing import Any, Optional, Sequence, overload
from urllib.parse import quote
import uuid

from fastapi import UploadFile
import httpx
import jwt
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from app.Artifacts.Akun import Administrator, Akun, Karyawan
from app.Artifacts.BarangMasuk import BarangMasuk
from app.Artifacts.BaseEntity import BaseEntity
from app.BusinessRules.Exceptions import (
    AutentikasiError,
    DataTidakDitemukanError,
    GangguanSistemError,
    HakAksesError,
    ValidasiError,
)
from app.BusinessRules.StorageService import StorageService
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


def _formatTanggalIndonesia(nilai: Optional[date | datetime | str]) -> str:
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
    """<<control>> Sistem pada paket BusinessRules sesuai Class & Final Sequence Diagram.

    Seluruh method publik pada kelas ini 100% identik (exact camelCase) dengan
    Class Diagram & Final Sequence Diagram tanpa penambahan nama method publik di luar diagram.
    Seluruh helper infrastruktur (JWT/health/normalisasi internal) dienkapsulasi sebagai private (`_`).
    """

    def __init__(self, storageService: Optional[StorageService] = None) -> None:
        self._storage: StorageService = storageService or StorageService()
        self._tokenDicabut: set[str] = set()

    # ==================================================================
    # Helper internal terenkapsulasi (private, bukan permukaan publik UML)
    # ==================================================================
    def _cekKesehatan(self) -> dict[str, Any]:
        """Uji konektivitas aplikasi dengan database PostgreSQL melalui BaseEntity."""
        infoDb = BaseEntity._cekKoneksi()
        return {
            "status": "ok",
            "storageMode": self._storage.storageMode,
            "database": infoDb.get("database"),
            "penggunaDb": infoDb.get("pengguna_db"),
            "waktuServer": (
                infoDb["waktu_server"].isoformat()
                if hasattr(infoDb.get("waktu_server"), "isoformat")
                else str(infoDb.get("waktu_server", ""))
            ),
        }

    def _buatTokenSesi(self, akun: Akun) -> str:
        """Buat JWT access token untuk sesi login pengguna."""
        sekarang = datetime.now(timezone.utc)
        kedaluwarsa = sekarang + timedelta(hours=settings.jwt_expire_hours)
        payload = {
            "sub": akun.idAkun,
            "namaPengguna": akun.namaPengguna,
            "peran": akun.peran,
            "iat": int(sekarang.timestamp()),
            "exp": int(kedaluwarsa.timestamp()),
            "jti": uuid.uuid4().hex,
        }
        return jwt.encode(
            payload, settings.jwt_secret, algorithm=settings.jwt_algorithm
        )

    def _ambilAkunDariToken(self, token: Optional[str]) -> Akun:
        """Verifikasi token sesi dan kembalikan objek polimorfik Administrator/Karyawan."""
        if not token or not token.strip():
            raise AutentikasiError(
                "Sesi login tidak ditemukan. Silakan masuk terlebih dahulu."
            )

        bersih = token.strip()
        if bersih in self._tokenDicabut:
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
        if jti and jti in self._tokenDicabut:
            raise AutentikasiError("Sesi login telah berakhir. Silakan masuk kembali.")

        idAkun = payload.get("sub")
        if not idAkun:
            raise AutentikasiError("Data sesi pengguna tidak valid.")

        akun = Akun.ambilDataAkun(str(idAkun))
        if akun is None or not akun.isActive:
            raise AutentikasiError("Akun sudah tidak aktif atau tidak ditemukan.")
        return akun

    def _pastikanHakKelolaAkun(self, pemohon: Akun) -> None:
        if not pemohon.bolehKelolaAkun():
            raise HakAksesError(
                "Akses ditolak. Hanya administrator yang dapat mengelola akun."
            )

    def _serialisasiBarangDenganAkses(
        self, barang: BarangMasuk, pemohon: Optional[Akun]
    ) -> dict[str, Any]:
        data = barang._toDict()
        if pemohon is not None:
            data["bolehUbah"] = pemohon.bolehUbahBarang(barang)
            data["bolehHapus"] = pemohon.bolehHapusBarang(barang)
        else:
            data["bolehUbah"] = False
            data["bolehHapus"] = False
        return data

    @staticmethod
    def _parseTanggal(
        nilai: Optional[str | date | datetime], labelError: str
    ) -> date:
        if isinstance(nilai, datetime):
            return nilai.date()
        if isinstance(nilai, date):
            return nilai
        teks = (nilai or "").strip()
        if not teks:
            raise ValidasiError(labelError)
        try:
            return date.fromisoformat(teks)
        except ValueError as exc:
            raise ValidasiError(
                "Format tanggal tidak valid (gunakan YYYY-MM-DD)"
            ) from exc

    def _validasiDataAkun(
        self,
        namaLengkap: str,
        namaPengguna: str,
        kataSandi: str,
        konfirmasiKataSandi: str,
    ) -> bool:
        """UC-02 E1: Validasi kelengkapan dan aturan kata sandi saat tambah akun."""
        if not (namaLengkap or "").strip():
            raise ValidasiError("Nama lengkap wajib diisi")
        if not (namaPengguna or "").strip():
            raise ValidasiError("Nama pengguna wajib diisi")
        if not kataSandi or not kataSandi.strip():
            raise ValidasiError("Kata sandi wajib diisi")
        if not konfirmasiKataSandi or not konfirmasiKataSandi.strip():
            raise ValidasiError("Konfirmasi kata sandi wajib diisi")

        if kataSandi != konfirmasiKataSandi:
            raise ValidasiError("Kata sandi tidak cocok")
        if len(kataSandi) < 8:
            raise ValidasiError("Kata sandi minimal 8 karakter")
        return True

    def _normalisasiDataBarang(
        self,
        tanggalDiterima: Optional[str | date],
        namaBarang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        foto: Any,
        kategoriLainnya: Optional[str] = None,
        satuanLainnya: Optional[str] = None,
    ) -> tuple[date, str, str, int, str, str]:
        """UC-03 & UC-06 E1: Validasi & normalisasi seluruh kolom formulir barang masuk."""
        tgl = self._parseTanggal(tanggalDiterima, "Tanggal diterima wajib diisi")

        namaBersih = (namaBarang or "").strip()
        if not namaBersih:
            raise ValidasiError("Nama barang wajib diisi")

        katAwal = (kategori or "").strip()
        if not katAwal:
            raise ValidasiError("Kolom wajib diisi")
        if katAwal.lower() == "dan lainnya":
            katManual = (kategoriLainnya or "").strip()
            if not katManual:
                raise ValidasiError("Jenis kategori wajib diisi")
            katFinal = katManual
        else:
            katFinal = katAwal

        if jumlah is None or (isinstance(jumlah, str) and not jumlah.strip()):
            raise ValidasiError("Jumlah wajib diisi")
        if isinstance(jumlah, bool):
            raise ValidasiError("Jumlah harus berupa angka")

        rawJumlah = str(jumlah).strip()
        try:
            nilaiFloat = float(rawJumlah.replace(",", "."))
        except ValueError as exc:
            raise ValidasiError("Jumlah harus berupa angka") from exc

        if math.isnan(nilaiFloat) or math.isinf(nilaiFloat):
            raise ValidasiError("Jumlah harus berupa angka")
        if nilaiFloat <= 0:
            raise ValidasiError("Jumlah harus lebih dari 0")
        if not re.fullmatch(r"\+?\d+", rawJumlah):
            raise ValidasiError("Jumlah harus berupa bilangan bulat")
        jumlahInt = int(rawJumlah)

        satAwal = (satuan or "").strip()
        if not satAwal:
            raise ValidasiError("Kolom wajib diisi")
        if satAwal.lower() == "dan lainnya":
            satManual = (satuanLainnya or "").strip()
            if not satManual:
                raise ValidasiError("Jenis satuan wajib diisi")
            satFinal = satManual
        else:
            satFinal = satAwal

        pemasokBersih = (pemasok or "").strip()
        if not pemasokBersih:
            raise ValidasiError("Pemasok atau pengirim wajib diisi")

        if isinstance(foto, bool):
            adaFoto = foto
        elif isinstance(foto, str):
            adaFoto = bool(foto.strip())
        elif hasattr(foto, "filename"):
            adaFoto = bool((getattr(foto, "filename", None) or "").strip())
        else:
            adaFoto = bool(foto)

        if not adaFoto:
            raise ValidasiError("Foto barang wajib dilampirkan")

        return tgl, namaBersih, katFinal, jumlahInt, satFinal, pemasokBersih

    def _buatTokenReset(self, akun: Akun) -> str:
        """Buat JWT token sekali pakai berbatas waktu untuk tautan reset kata sandi UC-04."""
        sekarang = datetime.now(timezone.utc)
        kedaluwarsa = sekarang + timedelta(
            minutes=settings.reset_token_expire_minutes
        )
        payload = {
            "sub": akun.idAkun,
            "email": (akun.email or "").strip().lower(),
            "peran": akun.peran,
            "purpose": "reset_password",
            "iat": int(sekarang.timestamp()),
            "exp": int(kedaluwarsa.timestamp()),
            "jti": uuid.uuid4().hex,
        }
        return jwt.encode(
            payload, settings.jwt_secret, algorithm=settings.jwt_algorithm
        )

    def _verifikasiTokenReset(self, token: str) -> tuple[Akun, str]:
        """Verifikasi token reset kata sandi administrator dari tautan email."""
        bersih = (token or "").strip()
        if not bersih or bersih in self._tokenDicabut:
            raise ValidasiError(
                "Tautan reset kata sandi tidak valid atau sudah digunakan. Silakan minta tautan baru."
            )
        try:
            payload = jwt.decode(
                bersih,
                settings.jwt_secret,
                algorithms=[settings.jwt_algorithm],
            )
        except jwt.ExpiredSignatureError as exc:
            raise ValidasiError(
                "Tautan reset kata sandi sudah kedaluwarsa. Silakan minta tautan baru."
            ) from exc
        except jwt.InvalidTokenError as exc:
            raise ValidasiError(
                "Tautan reset kata sandi tidak valid. Silakan minta tautan baru."
            ) from exc

        if payload.get("purpose") != "reset_password":
            raise ValidasiError("Token reset kata sandi tidak valid.")

        jti = str(payload.get("jti") or "")
        if jti and jti in self._tokenDicabut:
            raise ValidasiError(
                "Tautan reset kata sandi sudah digunakan. Silakan minta tautan baru."
            )

        idAkun = str(payload.get("sub") or "")
        akun = Akun.ambilDataAkun(idAkun) if idAkun else None
        if akun is None or not akun.isActive or akun.peran != "administrator":
            raise ValidasiError("Akun administrator tidak ditemukan atau tidak aktif.")
        return akun, jti

    def _kirimEmailViaResend(
        self, emailTujuan: str, namaAdmin: str, tautanReset: str
    ) -> bool:
        """Kirim email tautan reset kata sandi ke inbox administrator memakai Resend HTTP API."""
        if not settings.resend_api_key:
            return False

        menit = settings.reset_token_expire_minutes
        htmlBody = f"""
        <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F2F3EB;padding:32px 16px;color:#18241D;">
          <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E1E4D8;border-radius:16px;padding:32px;">
            <h2 style="margin:0 0 12px;color:#224E34;font-size:22px;">Reset Kata Sandi HOMEY</h2>
            <p style="margin:0 0 16px;line-height:1.6;color:#18241D;">
              Halo <strong>{namaAdmin}</strong>,<br/>
              Kami menerima permintaan untuk mengatur ulang kata sandi akun administrator HOMEY Anda.
            </p>
            <p style="margin:24px 0;">
              <a href="{tautanReset}"
                 style="display:inline-block;background:#224E34;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px;">
                Atur Kata Sandi Baru
              </a>
            </p>
            <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#68736B;">
              Tautan ini berlaku selama {menit} menit dan hanya dapat digunakan satu kali.
              Jika tombol di atas tidak berfungsi, salin tautan berikut ke browser Anda:
            </p>
            <p style="margin:0;font-size:12px;word-break:break-all;color:#224E34;">
              {tautanReset}
            </p>
          </div>
        </div>
        """
        textBody = (
            f"Halo {namaAdmin},\n\n"
            f"Gunakan tautan berikut untuk mengatur kata sandi baru akun administrator HOMEY Anda "
            f"(berlaku {menit} menit):\n{tautanReset}\n"
        )

        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.resend_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": settings.resend_from_email,
                        "to": [emailTujuan],
                        "subject": "Reset Kata Sandi Administrator — HOMEY",
                        "html": htmlBody,
                        "text": textBody,
                    },
                )
        except httpx.HTTPError as exc:
            raise GangguanSistemError(
                "Gagal menghubungi layanan pengiriman email reset kata sandi."
            ) from exc

        if resp.status_code not in (200, 201, 202):
            raise GangguanSistemError(
                f"Gagal mengirim email reset kata sandi (HTTP {resp.status_code})."
            )
        return True

    def _kirimTautanReset(self, email: str) -> dict[str, str]:
        """UC-04 (SD hlm. 21-22): Terima `data email`, panggil `Akun.cekEmail(email)`, lalu kirim tautan ke boundary Email."""
        emailBersih = (email or "").strip()
        if not emailBersih:
            raise ValidasiError("Kolom wajib diisi")
        if not Akun.cekEmail(emailBersih):
            raise ValidasiError("Email tidak terdaftar")

        akunAdmin = Akun._ambilAdminByEmail(emailBersih)
        if akunAdmin is not None:
            tokenReset = self._buatTokenReset(akunAdmin)
            namaAdmin = akunAdmin.namaLengkap or "Administrator"
        else:
            tokenReset = uuid.uuid4().hex
            namaAdmin = "Administrator"

        tautan = (
            f"{settings.frontend_url}/email/reset-password"
            f"?token={quote(tokenReset)}"
        )
        terkirimNyata = self._kirimEmailViaResend(
            emailTujuan=emailBersih.lower(),
            namaAdmin=namaAdmin,
            tautanReset=tautan,
        )
        return {
            "pesan": (
                "Tautan reset dikirim ke email. Atur kata sandi baru lewat "
                "tautan itu, lalu masuk kembali di HOMEY."
            ),
            "email": emailBersih.lower(),
            "simulasiTautan": "" if terkirimNyata else tautan,
        }

    def _simpanKataSandiReset(
        self, token: str, kataSandi: str, konfirmasiKataSandi: str
    ) -> dict[str, str]:
        """UC-04 (SD hlm. 21): Simpan kata sandi baru administrator dari tautan email."""
        akunAdmin, jti = self._verifikasiTokenReset(token)
        self.validasiKataSandi(kataSandi, konfirmasiKataSandi)

        berhasil = Akun.simpanKataSandi(
            idAkun=str(akunAdmin.idAkun),
            kataSandi=kataSandi,
            izinkanAdministrator=True,
        )
        if not berhasil:
            raise GangguanSistemError(
                "Gagal memperbarui kata sandi administrator."
            )

        self._tokenDicabut.add(token.strip())
        if jti:
            self._tokenDicabut.add(jti)

        return {
            "pesan": "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru."
        }

    def _simpanAkunBaru(
        self,
        namaLengkap: str,
        namaPengguna: str,
        kataSandi: str,
        konfirmasiKataSandi: Optional[str] = None,
        peran: str = "karyawan",
        *,
        pemohon: Optional[Akun] = None,
    ) -> dict[str, Any]:
        """UC-02 (SD hlm. 7 & 13): Terima `data akun baru`, panggil `validasiData`, `Akun.cekNamaPengguna`, dan `Akun.simpanAkunBaru`."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)

        konfirmasi = (
            kataSandi if konfirmasiKataSandi is None else konfirmasiKataSandi
        )
        self.validasiData(
            namaLengkap=namaLengkap,
            namaPengguna=namaPengguna,
            kataSandi=kataSandi,
            konfirmasiKataSandi=konfirmasi,
        )

        namaPenggunaBersih = namaPengguna.strip()
        if not Akun.cekNamaPengguna(namaPenggunaBersih):
            raise ValidasiError(
                f"Nama pengguna {namaPenggunaBersih} sudah dipakai"
            )

        akunBaru = Akun.simpanAkunBaru(
            namaLengkap=namaLengkap.strip(),
            namaPengguna=namaPenggunaBersih,
            kataSandi=kataSandi,
            peran="karyawan" if peran != "karyawan" else peran,
        )
        return akunBaru._toDict()

    def _simpanPerubahanAkun(
        self,
        idAkun: str,
        namaLengkap: str,
        namaPengguna: str,
        *,
        pemohon: Optional[Akun] = None,
    ) -> dict[str, Any]:
        """UC-02 (SD hlm. 8 & 14): Terima `data akun terubah`, panggil `validasiAkun`, `Akun.cekNamaPengguna`, dan `Akun.simpanPerubahan`."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)

        target = Akun.ambilDataAkun(idAkun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError("Akun administrator tidak memiliki aksi ubah.")

        self.validasiAkun(namaLengkap, namaPengguna)
        namaPenggunaBersih = namaPengguna.strip()
        if not Akun.cekNamaPengguna(namaPenggunaBersih, idAkun):
            raise ValidasiError(
                f"Nama pengguna {namaPenggunaBersih} sudah dipakai"
            )

        diperbarui = Akun.simpanPerubahan(
            idAkun=idAkun,
            namaLengkap=namaLengkap.strip(),
            namaPengguna=namaPenggunaBersih,
        )
        if diperbarui is None:
            raise GangguanSistemError("Gagal memperbarui data akun.")
        return diperbarui._toDict()

    def _simpanKataSandi(
        self,
        idAkun: str,
        kataSandi: str,
        konfirmasiKataSandi: Optional[str] = None,
        *,
        pemohon: Optional[Akun] = None,
    ) -> dict[str, str]:
        """UC-02 (SD hlm. 9 & 15): Terima `kata sandi baru`, panggil `validasiKataSandi` dan `Akun.simpanKataSandi`."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)

        target = Akun.ambilDataAkun(idAkun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError(
                "Akun administrator tidak dapat diganti kata sandinya lewat menu Kelola Akun."
            )

        konfirmasi = (
            kataSandi if konfirmasiKataSandi is None else konfirmasiKataSandi
        )
        self.validasiKataSandi(kataSandi, konfirmasi)
        berhasil = Akun.simpanKataSandi(idAkun=idAkun, kataSandi=kataSandi)
        if not berhasil:
            raise GangguanSistemError("Gagal memperbarui kata sandi akun.")
        return {"pesan": "Kata sandi berhasil diganti"}

    def _formatHasilDaftarBarang(
        self,
        daftarBarang: list[BarangMasuk],
        jumlahData: int,
        nomorHalaman: int,
        batasPerHalaman: int,
        pemohon: Optional[Akun],
    ) -> dict[str, Any]:
        hasilBarang = [
            self._serialisasiBarangDenganAkses(b, pemohon) for b in daftarBarang
        ]
        jumlahHalaman = (
            max(1, math.ceil(jumlahData / batasPerHalaman))
            if jumlahData > 0
            else 0
        )
        pesan = (
            f"{len(hasilBarang)} dari {jumlahData} data"
            if jumlahData > 0
            else "Data tidak ditemukan"
        )
        return {
            "daftarBarang": hasilBarang,
            "jumlahData": jumlahData,
            "nomorHalaman": nomorHalaman,
            "batasPerHalaman": batasPerHalaman,
            "jumlahHalaman": jumlahHalaman,
            "pesan": pesan,
        }

    @staticmethod
    def _formatHasilRiwayat(
        daftarRiwayat: list[dict[str, Any]],
        jumlahData: int,
        nomorHalaman: int,
        batasPerHalaman: int,
    ) -> dict[str, Any]:
        jumlahHalaman = (
            max(1, math.ceil(jumlahData / batasPerHalaman))
            if jumlahData > 0
            else 0
        )
        pesan = (
            f"{len(daftarRiwayat)} dari {jumlahData} data"
            if jumlahData > 0
            else "Data tidak ditemukan"
        )
        return {
            "daftarRiwayat": daftarRiwayat,
            "jumlahData": jumlahData,
            "nomorHalaman": nomorHalaman,
            "batasPerHalaman": batasPerHalaman,
            "jumlahHalaman": jumlahHalaman,
            "pesan": pesan,
        }

    # ==================================================================
    # UC-01: Login & Logout (Operasi Publik Exact UML)
    # ==================================================================
    def validasi(self, namaPengguna: str, kataSandi: str) -> dict[str, Any]:
        """UC-01: Validasi kredensial login (case-sensitive & is_active = TRUE)."""
        if not namaPengguna or not namaPengguna.strip() or not kataSandi:
            raise ValidasiError("Kolom wajib diisi")

        akun = Akun.validasi(namaPengguna, kataSandi)
        if akun is None:
            raise AutentikasiError("Nama pengguna atau kata sandi tidak sesuai")

        token = self._buatTokenSesi(akun)
        return {
            "pesan": "Login berhasil",
            "accessToken": token,
            "tokenType": "bearer",
            "akun": akun._toDict(),
        }

    def keluar(self, token: Optional[str] = None) -> dict[str, str]:
        """UC-01 A3: Logout pengguna dan akhiri sesi aktif."""
        self.akhiriSesi(token)
        return {"pesan": "Berhasil keluar dari sistem"}

    def akhiriSesi(self, token: Optional[str] = None) -> None:
        """UC-01 A3: Cabut token sesi aktif agar tidak bisa dipakai kembali."""
        if not token:
            return
        bersih = token.strip()
        self._tokenDicabut.add(bersih)
        try:
            payload = jwt.decode(
                bersih,
                settings.jwt_secret,
                algorithms=[settings.jwt_algorithm],
                options={"verify_exp": False},
            )
            jti = payload.get("jti")
            if jti:
                self._tokenDicabut.add(str(jti))
        except jwt.InvalidTokenError:
            pass

    # ==================================================================
    # UC-02: Registrasi dan Kelola Akun (Operasi Publik Exact UML)
    # ==================================================================
    def ambilDaftarAkun(
        self, pemohon: Optional[Akun] = None
    ) -> list[dict[str, Any]]:
        """UC-02: Ambil daftar seluruh akun aktif (khusus administrator)."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)
        daftar = Akun.ambilDaftarAkun()
        return [akun._toDict() for akun in daftar]

    def ambilDataAkun(
        self, idAkun: str, pemohon: Optional[Akun] = None
    ) -> dict[str, Any]:
        """UC-02: Ambil detail satu akun aktif berdasarkan `idAkun`."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)
        akun = Akun.ambilDataAkun(idAkun)
        if akun is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        return akun._toDict()

    @overload
    def validasiData(
        self,
        namaLengkap: str,
        namaPengguna: str,
        kataSandi: str,
        konfirmasiKataSandi: str,
    ) -> bool: ...

    @overload
    def validasiData(
        self,
        tanggalDiterima: Optional[str | date],
        namaBarang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        foto: Any,
        *,
        kategoriLainnya: Optional[str] = None,
        satuanLainnya: Optional[str] = None,
    ) -> bool: ...

    def validasiData(self, *args: Any, **kwargs: Any) -> bool:
        """Overloaded dispatcher sesuai Class Diagram & Final Sequence Diagram:

        1. Validasi tambah akun (UC-02):
           `validasiData(namaLengkap, namaPengguna, kataSandi, konfirmasiKataSandi)`
        2. Validasi input/ubah barang masuk (UC-03 & UC-06):
           `validasiData(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, foto)`
        """
        kunciAkun = {
            "namaLengkap",
            "namaPengguna",
            "kataSandi",
            "konfirmasiKataSandi",
        }
        kunciBarang = {
            "tanggalDiterima",
            "namaBarang",
            "kategori",
            "jumlah",
            "satuan",
            "pemasok",
            "foto",
            "kategoriLainnya",
            "satuanLainnya",
        }

        if any(k in kwargs for k in kunciAkun):
            return self._validasiDataAkun(*args, **kwargs)

        if any(k in kwargs for k in kunciBarang):
            self._normalisasiDataBarang(*args, **kwargs)
            return True

        if len(args) == 4:
            return self._validasiDataAkun(*args)

        if len(args) == 7:
            self._normalisasiDataBarang(*args)
            return True

        raise TypeError(
            "validasiData() mengharapkan 4 argumen (namaLengkap, namaPengguna, "
            "kataSandi, konfirmasiKataSandi) atau 7 argumen (tanggalDiterima, "
            "namaBarang, kategori, jumlah, satuan, pemasok, foto)."
        )

    def validasiAkun(self, namaLengkap: str, namaPengguna: str) -> bool:
        """UC-02 E2: Validasi kelengkapan nama lengkap & nama pengguna saat ubah akun."""
        if not (namaLengkap or "").strip():
            raise ValidasiError("Nama lengkap wajib diisi")
        if not (namaPengguna or "").strip():
            raise ValidasiError("Nama pengguna wajib diisi")
        return True

    def validasiKataSandi(
        self, kataSandi: str, konfirmasiKataSandi: str
    ) -> bool:
        """UC-02 E3: Validasi penggantian kata sandi karyawan (minimal 8 karakter & cocok)."""
        if not kataSandi:
            raise ValidasiError("Kata sandi baru wajib diisi")
        if len(kataSandi) < 8:
            raise ValidasiError("Kata sandi minimal 8 karakter")
        if kataSandi != konfirmasiKataSandi:
            raise ValidasiError("Konfirmasi kata sandi tidak cocok")
        return True

    def hapusAkun(
        self, idAkun: str, *, pemohon: Optional[Akun] = None
    ) -> dict[str, str]:
        """UC-02: Soft delete akun karyawan (is_active = FALSE); tolak administrator."""
        if pemohon is not None:
            self._pastikanHakKelolaAkun(pemohon)

        target = Akun.ambilDataAkun(idAkun)
        if target is None:
            raise DataTidakDitemukanError("Akun tidak ditemukan")
        if target.peran == "administrator":
            raise HakAksesError("Akun administrator tidak dapat dihapus")

        try:
            berhasil = Akun.hapusAkun(idAkun)
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Akun tetap tersimpan."
            ) from exc

        if not berhasil:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Akun tetap tersimpan."
            )
        return {"pesan": f"Akun {target.namaLengkap} berhasil dihapus"}

    # ==================================================================
    # UC-03, UC-05, UC-06, UC-07: Pengelolaan Barang Masuk (Exact UML)
    # ==================================================================
    def cekHakAkses(
        self,
        idBarang: str | BarangMasuk,
        idPengguna: str | Akun,
        peran: Optional[str] = None,
        *,
        aksi: str = "ubah",
    ) -> bool:
        """Periksa hak akses ubah/hapus barang sesuai signature UML `cekHakAkses(idBarang, idPengguna, peran)`."""
        barang: Optional[BarangMasuk]
        if isinstance(idBarang, BarangMasuk):
            barang = idBarang
        else:
            barang = BarangMasuk.ambilDataBarang(str(idBarang))
        if barang is None:
            return False

        akun: Optional[Akun]
        if isinstance(idPengguna, Akun):
            akun = idPengguna
        else:
            peranBersih = (peran or "").strip().lower()
            if peranBersih == "administrator":
                akun = Administrator(idAkun=str(idPengguna))
            elif peranBersih == "karyawan":
                akun = Karyawan(idAkun=str(idPengguna))
            else:
                akun = Akun.ambilDataAkun(str(idPengguna))
        if akun is None:
            return False

        if aksi == "hapus":
            return akun.bolehHapusBarang(barang)
        return akun.bolehUbahBarang(barang)

    def cekBatasWaktu(
        self,
        waktuDitambahkan: Optional[datetime | date],
        peran: str,
        *,
        waktuAcuan: Optional[datetime] = None,
    ) -> bool:
        """UC-06: Batas waktu 15 menit sejak `waktuDitambahkan` khusus karyawan."""
        if (peran or "").strip().lower() == "administrator":
            return True
        if waktuDitambahkan is None:
            return False

        wAwal: datetime
        if isinstance(waktuDitambahkan, datetime):
            wAwal = waktuDitambahkan
        else:
            wAwal = datetime.combine(waktuDitambahkan, datetime.min.time())

        acuan = waktuAcuan
        if acuan is None:
            acuan = (
                datetime.now(wAwal.tzinfo)
                if wAwal.tzinfo is not None
                else datetime.now()
            )

        if acuan.tzinfo is not None and wAwal.tzinfo is None:
            acuan = acuan.replace(tzinfo=None)
        elif acuan.tzinfo is None and wAwal.tzinfo is not None:
            wAwal = wAwal.replace(tzinfo=None)

        return (acuan - wAwal) <= timedelta(minutes=15)

    def bukaKamera(self) -> bool:
        """UC-03 A1: Buka layanan kamera sesuai Class & Sequence Diagram."""
        return True

    def simpanBarang(
        self,
        tanggalDiterima: Optional[str | date],
        namaBarang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        catatan: Optional[str],
        foto: Optional[UploadFile | str],
        penambah: str,
        *,
        pemohon: Optional[Akun] = None,
        daftarBerkas: Optional[Sequence[Any]] = None,
        kategoriLainnya: Optional[str] = None,
        satuanLainnya: Optional[str] = None,
    ) -> dict[str, Any]:
        """UC-03: Validasi data & foto (1 gambar <= 2 MB), simpan foto, lalu simpan barang."""
        self._storage.validasiJumlahBerkas(daftarBerkas)

        self.validasiData(
            tanggalDiterima=tanggalDiterima,
            namaBarang=namaBarang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            foto=foto,
            kategoriLainnya=kategoriLainnya,
            satuanLainnya=satuanLainnya,
        )
        tgl, nama, kat, jml, sat, pmsk = self._normalisasiDataBarang(
            tanggalDiterima=tanggalDiterima,
            namaBarang=namaBarang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            foto=foto,
            kategoriLainnya=kategoriLainnya,
            satuanLainnya=satuanLainnya,
        )

        if isinstance(foto, str):
            lokasiFoto = foto.strip()
        else:
            assert foto is not None
            lokasiFoto = self._storage.simpanFoto(foto)

        catatanBersih = (catatan or "").strip() or None
        idPenambah = str(penambah or (pemohon.idAkun if pemohon else ""))
        barangBaru = BarangMasuk.simpanBarang(
            tanggalDiterima=tgl,
            namaBarang=nama,
            kategori=kat,
            jumlah=jml,
            satuan=sat,
            pemasok=pmsk,
            catatan=catatanBersih,
            foto=lokasiFoto,
            penambah=idPenambah,
        )
        return self._serialisasiBarangDenganAkses(barangBaru, pemohon)

    def ambilDaftarBarang(
        self,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-05: Ambil daftar kartu barang masuk dengan pagination (maks 20/halaman)."""
        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        daftarBarang, jumlahData = BarangMasuk.ambilDaftarBarang(
            nomorHalaman=halamanAman, batasPerHalaman=batasAman
        )
        return self._formatHasilDaftarBarang(
            daftarBarang, jumlahData, halamanAman, batasAman, pemohon
        )

    def ambilRiwayatBarang(
        self,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-05 A1 (Beranda): Ambil seluruh riwayat kartu barang per tanggal."""
        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        daftarBarang, jumlahData = BarangMasuk.ambilDaftarBarang(
            nomorHalaman=halamanAman, batasPerHalaman=batasAman
        )
        return self._formatHasilDaftarBarang(
            daftarBarang, jumlahData, halamanAman, batasAman, pemohon
        )

    def ambilHalamanData(
        self,
        nomorHalaman: int = 1,
        *,
        pemohon: Optional[Akun] = None,
        kataKunci: Optional[str] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[str | date] = None,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-05 A2: Berpindah halaman pada daftar data barang masuk."""
        return self.cariBarang(
            kataKunci=kataKunci,
            kategori=kategori,
            tanggal=tanggal,
            pemohon=pemohon,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )

    @overload
    def cariBarang(
        self,
        tanggal: date,
        *,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]: ...

    @overload
    def cariBarang(
        self,
        kataKunci: Optional[str] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[str | date] = None,
        *,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]: ...

    def cariBarang(
        self,
        kataKunci: Optional[str | date] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[str | date] = None,
        *,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-05 & UC-05 A1: Cari/filter barang masuk (overloaded untuk Data Barang & Beranda)."""
        if isinstance(kataKunci, date) and kategori is None and tanggal is None:
            tanggal = kataKunci
            kataKunci = None

        tglFilter: Optional[date] = None
        if isinstance(tanggal, datetime):
            tglFilter = tanggal.date()
        elif isinstance(tanggal, date):
            tglFilter = tanggal
        elif isinstance(tanggal, str) and tanggal.strip():
            tglFilter = self._parseTanggal(
                tanggal, "Format tanggal filter tidak valid"
            )

        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))

        kataKunciStr = kataKunci if isinstance(kataKunci, str) else None
        if tglFilter is not None and not kataKunciStr and not kategori:
            daftarBarang, jumlahData = BarangMasuk.cariBarang(
                tglFilter, nomorHalaman=halamanAman, batasPerHalaman=batasAman
            )
        else:
            daftarBarang, jumlahData = BarangMasuk.cariBarang(
                kataKunci=kataKunciStr,
                kategori=kategori,
                tanggal=tglFilter,
                nomorHalaman=halamanAman,
                batasPerHalaman=batasAman,
            )

        return self._formatHasilDaftarBarang(
            daftarBarang, jumlahData, halamanAman, batasAman, pemohon
        )

    def ambilDataBarang(
        self, idBarang: str, pemohon: Optional[Akun] = None
    ) -> dict[str, Any]:
        """UC-05 & UC-06: Ambil detail 1 barang untuk pra-isi Form Ubah Barang."""
        barang = BarangMasuk.ambilDataBarang(idBarang)
        if barang is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")
        return self._serialisasiBarangDenganAkses(barang, pemohon)

    def simpanPerubahan(
        self,
        idBarang: str,
        tanggalDiterima: Optional[str | date],
        namaBarang: Optional[str],
        kategori: Optional[str],
        jumlah: Any,
        satuan: Optional[str],
        pemasok: Optional[str],
        catatan: Optional[str],
        foto: Optional[UploadFile | str],
        pengubah: str,
        *,
        pemohon: Optional[Akun] = None,
        daftarBerkas: Optional[Sequence[Any]] = None,
        kategoriLainnya: Optional[str] = None,
        satuanLainnya: Optional[str] = None,
    ) -> dict[str, Any]:
        """UC-06: Perbarui data barang masuk sesuai exact 10 parameter Class Diagram hlm. 2."""
        barangLama = BarangMasuk.ambilDataBarang(idBarang)
        if barangLama is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")

        aktor = pemohon
        if aktor is None and pengubah:
            aktor = Akun.ambilDataAkun(str(pengubah))

        if (
            aktor is not None
            and aktor.peran != "administrator"
            and barangLama.penambah != aktor.idAkun
        ):
            raise HakAksesError(
                "Anda tidak memiliki hak akses untuk mengubah data barang ini."
            )

        self._storage.validasiJumlahBerkas(daftarBerkas)
        adaUploadBaru = (
            foto is not None
            and not isinstance(foto, str)
            and bool((getattr(foto, "filename", None) or "").strip())
        )
        if adaUploadBaru and isinstance(foto, UploadFile):
            self._storage.validasiDanBacaFoto(foto, wajib=True)

        fotoEfektif: Any
        if adaUploadBaru:
            fotoEfektif = foto
        elif isinstance(foto, str) and foto.strip():
            fotoEfektif = foto.strip()
        else:
            fotoEfektif = barangLama.foto

        self.validasiData(
            tanggalDiterima=tanggalDiterima,
            namaBarang=namaBarang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            foto=fotoEfektif,
            kategoriLainnya=kategoriLainnya,
            satuanLainnya=satuanLainnya,
        )
        tgl, nama, kat, jml, sat, pmsk = self._normalisasiDataBarang(
            tanggalDiterima=tanggalDiterima,
            namaBarang=namaBarang,
            kategori=kategori,
            jumlah=jumlah,
            satuan=satuan,
            pemasok=pemasok,
            foto=fotoEfektif,
            kategoriLainnya=kategoriLainnya,
            satuanLainnya=satuanLainnya,
        )

        # E2: Cek batas waktu 15 menit khusus karyawan memakai polimorfisme & waktu server DB
        peranAktor = aktor.peran if aktor is not None else "karyawan"
        masihBoleh = self.cekBatasWaktu(
            waktuDitambahkan=barangLama.waktuDitambahkan,
            peran=peranAktor,
            waktuAcuan=barangLama.waktuServer,
        )
        if aktor is not None:
            masihBoleh = masihBoleh and self.cekHakAkses(
                barangLama, aktor, aktor.peran, aksi="ubah"
            )

        if not masihBoleh:
            raise HakAksesError(
                "Batas waktu perubahan 15 menit sudah terlewati",
                code="TIME_LIMIT_EXCEEDED",
            )

        if adaUploadBaru and isinstance(foto, UploadFile):
            lokasiFoto = self._storage.simpanFoto(foto)
        elif isinstance(foto, str) and foto.strip():
            lokasiFoto = foto.strip()
        else:
            lokasiFoto = barangLama.foto

        catatanBersih = (catatan or "").strip() or None
        idPengubah = str(pengubah or (aktor.idAkun if aktor else ""))

        diperbarui = BarangMasuk.simpanPerubahan(
            idBarang=idBarang,
            namaBarang=nama,
            kategori=kat,
            jumlah=jml,
            satuan=sat,
            pemasok=pmsk,
            catatan=catatanBersih,
            foto=lokasiFoto,
            pengubah=idPengubah,
            tanggalDiterima=tgl,
        )
        if diperbarui is None:
            raise GangguanSistemError("Gagal menyimpan perubahan data barang.")
        return self._serialisasiBarangDenganAkses(diperbarui, aktor)

    def hapusDataBarang(
        self, idBarang: str, *, pemohon: Optional[Akun] = None
    ) -> dict[str, str]:
        """UC-07: Hapus data barang masuk (administrator semua, karyawan milik sendiri)."""
        barang = BarangMasuk.ambilDataBarang(idBarang)
        if barang is None:
            raise DataTidakDitemukanError("Data barang tidak ditemukan")

        if pemohon is not None and not self.cekHakAkses(
            barang, pemohon, pemohon.peran, aksi="hapus"
        ):
            raise HakAksesError(
                "Anda tidak memiliki hak akses untuk menghapus data barang ini."
            )

        try:
            berhasil = BarangMasuk.hapusBarang(idBarang)
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Data tetap tersimpan."
            ) from exc

        if not berhasil:
            raise GangguanSistemError(
                "Terjadi gangguan sistem. Data tetap tersimpan."
            )
        return {"pesan": f"Data barang {barang.namaBarang} berhasil dihapus"}

    def batalkanPerubahan(self) -> None:
        """UC-06 A1: Pembatalan perubahan form ubah barang sesuai Class Diagram."""
        return None

    def batalkan(self) -> None:
        """UC-02 / UC-03 / UC-06 / UC-07: Pembatalan aksi dialog/form sesuai Class Diagram."""
        return None

    # ==================================================================
    # UC-09: Riwayat Aktivitas (Operasi Publik Exact UML)
    # ==================================================================
    def validasiTanggal(
        self,
        tanggalAwal: Optional[date | str],
        tanggalAkhir: Optional[date | str],
    ) -> bool:
        """UC-09 E1: Tolak jika `tanggalAkhir < tanggalAwal`."""
        tglAwal: Optional[date] = None
        tglAkhir: Optional[date] = None

        if isinstance(tanggalAwal, datetime):
            tglAwal = tanggalAwal.date()
        elif isinstance(tanggalAwal, date):
            tglAwal = tanggalAwal
        elif isinstance(tanggalAwal, str) and tanggalAwal.strip():
            tglAwal = self._parseTanggal(
                tanggalAwal, "Format tanggal awal tidak valid"
            )

        if isinstance(tanggalAkhir, datetime):
            tglAkhir = tanggalAkhir.date()
        elif isinstance(tanggalAkhir, date):
            tglAkhir = tanggalAkhir
        elif isinstance(tanggalAkhir, str) and tanggalAkhir.strip():
            tglAkhir = self._parseTanggal(
                tanggalAkhir, "Format tanggal akhir tidak valid"
            )

        if tglAwal is not None and tglAkhir is not None and tglAkhir < tglAwal:
            raise ValidasiError("Tanggal akhir lebih awal dari tanggal awal")
        return True

    def ambilRiwayat(
        self,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-09: Ambil tabel riwayat aktivitas read-only."""
        _ = pemohon
        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        daftarRiwayat, jumlahData = BarangMasuk.ambilRiwayat(
            nomorHalaman=halamanAman, batasPerHalaman=batasAman
        )
        return self._formatHasilRiwayat(
            daftarRiwayat, jumlahData, halamanAman, batasAman
        )

    def ambilSemuaRiwayat(
        self,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-09 A1: Tampilkan seluruh riwayat tanpa rentang tanggal."""
        _ = pemohon
        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        daftarRiwayat, jumlahData = BarangMasuk.ambilRiwayat(
            nomorHalaman=halamanAman, batasPerHalaman=batasAman
        )
        return self._formatHasilRiwayat(
            daftarRiwayat, jumlahData, halamanAman, batasAman
        )

    def ambilHalamanRiwayat(
        self,
        nomorHalaman: int = 1,
        *,
        pemohon: Optional[Akun] = None,
        tanggalAwal: Optional[str | date] = None,
        tanggalAkhir: Optional[str | date] = None,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-09 A2: Berpindah halaman pada tabel riwayat."""
        if tanggalAwal or tanggalAkhir:
            return self.cariRiwayat(
                tanggalAwal=tanggalAwal,
                tanggalAkhir=tanggalAkhir,
                pemohon=pemohon,
                nomorHalaman=nomorHalaman,
                batasPerHalaman=batasPerHalaman,
            )
        return self.ambilRiwayat(
            pemohon=pemohon,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )

    def cariRiwayat(
        self,
        tanggalAwal: Optional[str | date] = None,
        tanggalAkhir: Optional[str | date] = None,
        *,
        pemohon: Optional[Akun] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> dict[str, Any]:
        """UC-09: Ambil data riwayat dari `v_riwayat_barang` dengan filter rentang tanggal."""
        _ = pemohon
        tglAwal: Optional[date] = None
        tglAkhir: Optional[date] = None

        if isinstance(tanggalAwal, datetime):
            tglAwal = tanggalAwal.date()
        elif isinstance(tanggalAwal, date):
            tglAwal = tanggalAwal
        elif isinstance(tanggalAwal, str) and tanggalAwal.strip():
            tglAwal = self._parseTanggal(
                tanggalAwal, "Format tanggal awal tidak valid"
            )

        if isinstance(tanggalAkhir, datetime):
            tglAkhir = tanggalAkhir.date()
        elif isinstance(tanggalAkhir, date):
            tglAkhir = tanggalAkhir
        elif isinstance(tanggalAkhir, str) and tanggalAkhir.strip():
            tglAkhir = self._parseTanggal(
                tanggalAkhir, "Format tanggal akhir tidak valid"
            )

        self.validasiTanggal(tglAwal, tglAkhir)

        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))

        hasilRiwayat, jumlahData = BarangMasuk.cariRiwayat(
            tanggalAwal=tglAwal,
            tanggalAkhir=tglAkhir,
            nomorHalaman=halamanAman,
            batasPerHalaman=batasAman,
        )
        return self._formatHasilRiwayat(
            hasilRiwayat, jumlahData, halamanAman, batasAman
        )

    # ==================================================================
    # UC-08: Laporan Penerimaan Barang (.xlsx, Operasi Publik Exact UML)
    # ==================================================================
    def eksporLaporan(self, pemohon: Optional[Akun] = None) -> bytes:
        """UC-08: Ekspor SELURUH data barang masuk dari semua halaman ke berkas Excel (.xlsx)."""
        if pemohon is not None and not pemohon.bolehEksporLaporan():
            raise HakAksesError(
                "Akses ditolak. Hanya administrator yang dapat mengekspor laporan Excel."
            )

        daftarBarang = BarangMasuk.ambilSemuaBarang()
        if not daftarBarang:
            raise ValidasiError("Data tidak tersedia")

        return self.susunBerkas(daftarBarang)

    def susunBerkas(self, daftarBarang: list[BarangMasuk]) -> bytes:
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

            headerFill = PatternFill(
                start_color="E3E8D3", end_color="E3E8D3", fill_type="solid"
            )
            headerFont = Font(name="Calibri", size=11, bold=True, color="2D3E30")
            thinSide = Side(border_style="thin", color="CBD3BC")
            cellBorder = Border(
                left=thinSide, right=thinSide, top=thinSide, bottom=thinSide
            )

            for colIdx in range(1, len(headers) + 1):
                cell = ws.cell(row=1, column=colIdx)
                cell.fill = headerFill
                cell.font = headerFont
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.border = cellBorder

            for barang in daftarBarang:
                baris = [
                    _formatTanggalIndonesia(barang.tanggalDiterima),
                    barang.namaBarang,
                    barang.kategori,
                    f"{barang.jumlah} {barang.satuan}".strip(),
                    barang.pemasok,
                    barang.namaPenambah,
                ]
                ws.append(baris)

            for row in ws.iter_rows(
                min_row=2, max_row=ws.max_row, min_col=1, max_col=len(headers)
            ):
                for cell in row:
                    cell.border = cellBorder
                    cell.alignment = Alignment(vertical="center")

            lebarKolom = [20, 30, 18, 16, 26, 22]
            for idx, lebar in enumerate(lebarKolom, start=1):
                kolomHuruf = ws.cell(row=1, column=idx).column_letter
                ws.column_dimensions[kolomHuruf].width = lebar

            buffer = BytesIO()
            wb.save(buffer)
            buffer.seek(0)
            return buffer.getvalue()
        except Exception as exc:
            raise GangguanSistemError(
                "Terjadi kesalahan saat menyusun berkas"
            ) from exc


# Singleton objek kontrol Sistem untuk digunakan oleh thin routers FastAPI
sistemUtama = Sistem()
