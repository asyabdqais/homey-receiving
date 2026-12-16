"""Skrip verifikasi arsitektur OOP BCE, aturan UC-01..UC-09, endpoint /docs, dan koneksi DB."""

from __future__ import annotations

from abc import ABC
from datetime import date, datetime, timedelta
from io import BytesIO
from pathlib import Path
import sys
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi import UploadFile
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from app.artifacts.akun import Administrator, Akun, Karyawan
from app.artifacts.barang_masuk import BarangMasuk
from app.artifacts.base_entity import BaseEntity
from app.business_rules.exceptions import ValidasiError
from app.business_rules.sistem import Sistem
from app.business_rules.storage_service import StorageService
from app.config import settings
from app.main import app


def verifikasi_guardrail_anti_sql_di_router() -> None:
    """Pastikan tidak ada `sqlalchemy.text` atau raw SQL di routers/ dan business_rules/."""
    for folder_name in ("routers", "business_rules"):
        folder = BACKEND_ROOT / "app" / folder_name
        for py_file in folder.glob("*.py"):
            isi = py_file.read_text(encoding="utf-8")
            assert "from sqlalchemy" not in isi, f"Pelanggaran SQLAlchemy di {py_file}"
            assert "text(" not in isi, f"Pelanggaran raw SQL text() di {py_file}"
    print("[OK] Guardrail BCE: Tidak ada SQL langsung di routers/ maupun business_rules/.")


def verifikasi_4_pilar_oop() -> None:
    """Verifikasi Abstraction, Encapsulation, Inheritance, dan Polymorphism."""
    assert issubclass(BaseEntity, ABC)
    assert issubclass(Akun, BaseEntity)
    assert issubclass(BarangMasuk, BaseEntity)
    assert issubclass(Administrator, Akun)
    assert issubclass(Karyawan, Akun)

    try:
        BaseEntity()  # type: ignore[abstract]
        raise AssertionError("BaseEntity seharusnya tidak bisa diinstansiasi langsung.")
    except TypeError:
        pass

    admin = Administrator(
        id_akun="AKN001",
        nama_lengkap="Andi Pratama",
        nama_pengguna="admin",
        kata_sandi="rahasia",
        email="admin.homey@gmail.com",
    )
    rina = Karyawan(
        id_akun="AKN002",
        nama_lengkap="Rina",
        nama_pengguna="rina",
        kata_sandi="rahasia2",
    )
    budi = Karyawan(
        id_akun="AKN003",
        nama_lengkap="Budi",
        nama_pengguna="budi",
    )

    # Enkapsulasi: _kata_sandi tidak pernah bocor di to_dict()
    assert "kata_sandi" not in admin.to_dict()
    assert "_kata_sandi" not in admin.to_dict()
    assert "kata_sandi" not in rina.to_dict()

    sekarang = datetime(2026, 10, 24, 10, 0, 0)
    barang_baru_rina = BarangMasuk(
        id_barang="BRG001",
        tanggal_diterima=date(2026, 10, 24),
        nama_barang="Susu UHT Full Cream",
        kategori="Belanjaan",
        jumlah=12,
        satuan="liter",
        pemasok="Toko Segar Jaya",
        foto="uploads/susu.jpg",
        penambah="AKN002",
        waktu_ditambahkan=sekarang - timedelta(minutes=10),
        waktu_server=sekarang,
    )
    barang_lama_rina = BarangMasuk(
        id_barang="BRG002",
        tanggal_diterima=date(2026, 10, 24),
        nama_barang="Gula Pasir",
        kategori="Belanjaan",
        jumlah=7,
        satuan="unit",
        pemasok="Toko Segar Jaya",
        foto="uploads/gula.jpg",
        penambah="AKN002",
        waktu_ditambahkan=sekarang - timedelta(minutes=16),
        waktu_server=sekarang,
    )

    # Polimorfisme hak akses
    assert admin.boleh_kelola_akun() is True
    assert admin.boleh_ekspor_laporan() is True
    assert admin.boleh_ubah_barang(barang_baru_rina) is True
    assert admin.boleh_ubah_barang(barang_lama_rina) is True
    assert admin.boleh_hapus_barang(barang_lama_rina) is True

    assert rina.boleh_kelola_akun() is False
    assert rina.boleh_ekspor_laporan() is False
    assert rina.boleh_ubah_barang(barang_baru_rina) is True
    assert rina.boleh_ubah_barang(barang_lama_rina) is False  # > 15 menit ditolak
    assert rina.boleh_hapus_barang(barang_lama_rina) is True  # hapus milik sendiri tetap boleh

    assert budi.boleh_ubah_barang(barang_baru_rina) is False  # milik Rina
    assert budi.boleh_hapus_barang(barang_baru_rina) is False
    print("[OK] 4 Pilar OOP (Abstraction, Encapsulation, Inheritance, Polymorphism) valid.")


def verifikasi_validasi_sistem_dan_excel() -> None:
    """Verifikasi aturan validasi Sistem, StorageService (<=2MB), dan ekspor Excel 58 baris."""
    sistem = Sistem()
    storage = StorageService()

    # Uji ukuran foto > 2 MB ditolak
    besar = UploadFile(
        filename="besar.jpg",
        file=BytesIO(b"\xff\xd8\xff" + b"x" * (2 * 1024 * 1024 + 10)),
    )
    try:
        storage.validasi_dan_baca_foto(besar, wajib=True)
        raise AssertionError("Foto > 2 MB seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Ukuran foto melebihi batas 2 MB"

    # Uji > 1 foto ditolak
    f1 = UploadFile(filename="1.jpg", file=BytesIO(b"123"))
    f2 = UploadFile(filename="2.jpg", file=BytesIO(b"456"))
    try:
        storage.validasi_jumlah_berkas([f1, f2])
        raise AssertionError("Upload 2 foto seharusnya ditolak.")
    except ValidasiError:
        pass

    # Uji validasi jumlah (bukan angka, <= 0, desimal)
    for nilai_salah, ekspektasi in [
        ("dua belas", "Jumlah harus berupa angka"),
        ("0", "Jumlah harus lebih dari 0"),
        ("-4", "Jumlah harus lebih dari 0"),
        ("2.5", "Jumlah harus berupa bilangan bulat"),
    ]:
        try:
            sistem.validasi_data(
                tanggal_diterima="2026-10-24",
                nama_barang="Susu",
                kategori="Belanjaan",
                jumlah=nilai_salah,
                satuan="liter",
                pemasok="Toko",
                ada_foto=True,
            )
            raise AssertionError(f"Jumlah {nilai_salah} seharusnya ditolak.")
        except ValidasiError as exc:
            assert exc.message == ekspektasi

    # Uji validasi rentang tanggal riwayat (UC-09 E1)
    try:
        sistem.validasi_tanggal(date(2026, 10, 24), date(2026, 10, 23))
        raise AssertionError("Rentang tanggal terbalik seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Tanggal akhir lebih awal dari tanggal awal"

    # Uji ekspor Excel seluruh 58 data (bukan 20 per halaman)
    daftar_58 = [
        BarangMasuk(
            id_barang=f"BRG{i:03d}",
            tanggal_diterima=date(2026, 10, 24),
            nama_barang=f"Barang Simulasi {i}",
            kategori="Belanjaan",
            jumlah=i,
            satuan="unit",
            pemasok="Toko Segar Jaya",
            foto="uploads/simulasi.jpg",
            nama_penambah="Rina",
        )
        for i in range(1, 59)
    ]
    xlsx_bytes = sistem.susun_berkas(daftar_58)
    wb = load_workbook(BytesIO(xlsx_bytes))
    assert "Riwayat" in wb.sheetnames
    ws = wb["Riwayat"]
    assert ws.max_row == 59  # 1 header + 58 baris data
    print("[OK] Validasi Sistem, StorageService (1 foto <= 2 MB), dan Ekspor Excel (58 baris) valid.")


def verifikasi_alur_http_uc01_sd_uc09() -> None:
    """Verifikasi seluruh kontrak endpoint HTTP UC-01 s.d. UC-09 melalui TestClient."""
    client = TestClient(app)

    assert client.get("/").status_code == 200
    assert client.get("/docs").status_code == 200

    paths = client.get("/openapi.json").json().get("paths", {})
    wajib_ada = [
        ("/api/auth/login", "post"),
        ("/api/auth/logout", "post"),
        ("/api/auth/me", "get"),
        ("/api/auth/reset-password", "post"),
        ("/api/akun", "get"),
        ("/api/akun", "post"),
        ("/api/akun/{id_akun}", "put"),
        ("/api/akun/{id_akun}/password", "put"),
        ("/api/akun/{id_akun}", "delete"),
        ("/api/barang", "get"),
        ("/api/barang/{id_barang}", "get"),
        ("/api/barang", "post"),
        ("/api/barang/{id_barang}", "put"),
        ("/api/barang/{id_barang}", "delete"),
        ("/api/riwayat", "get"),
        ("/api/laporan/excel", "get"),
    ]
    for path, method in wajib_ada:
        assert path in paths and method in paths[path], f"Endpoint {method.upper()} {path} hilang!"

    # CORS check
    origin_uji = settings.cors_origins[0]
    resp_cors = client.options(
        "/api/auth/login",
        headers={"Origin": origin_uji, "Access-Control-Request-Method": "POST"},
    )
    assert resp_cors.headers.get("access-control-allow-origin") == origin_uji

    admin_obj = Administrator(
        id_akun="AKN001",
        nama_lengkap="Andi Pratama",
        nama_pengguna="admin",
        email="admin.homey@gmail.com",
    )
    rina_obj = Karyawan(
        id_akun="AKN002",
        nama_lengkap="Rina",
        nama_pengguna="rina",
    )

    with (
        patch.object(
            Akun,
            "validasi",
            side_effect=lambda u, p: (
                admin_obj
                if (u == "admin" and p == "Admin#2026")
                else (rina_obj if (u == "rina" and p == "Rina#2026") else None)
            ),
        ),
        patch.object(
            Akun,
            "ambil_data_akun",
            side_effect=lambda id_a: (
                admin_obj if id_a == "AKN001" else (rina_obj if id_a == "AKN002" else None)
            ),
        ),
        patch.object(
            Akun,
            "cek_email",
            side_effect=lambda em: em.strip().lower() == "admin.homey@gmail.com",
        ),
    ):
        # UC-01: Case-sensitive login
        r_fail = client.post(
            "/api/auth/login", json={"nama_pengguna": "rina", "kata_sandi": "rina#2026"}
        )
        assert r_fail.status_code == 401
        assert r_fail.json()["detail"] == "Nama pengguna atau kata sandi tidak sesuai"

        r_rina = client.post(
            "/api/auth/login", json={"nama_pengguna": "rina", "kata_sandi": "Rina#2026"}
        )
        assert r_rina.status_code == 200
        token_rina = r_rina.json()["access_token"]

        r_admin = client.post(
            "/api/auth/login", json={"nama_pengguna": "admin", "kata_sandi": "Admin#2026"}
        )
        assert r_admin.status_code == 200
        token_admin = r_admin.json()["access_token"]

        # UC-02 & UC-08: Karyawan wajib ditolak 403 Forbidden
        assert (
            client.get(
                "/api/akun", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 403
        )
        assert (
            client.get(
                "/api/laporan/excel", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 403
        )

        # UC-02: Administrator ditolak menghapus akun administrator
        r_del_admin = client.delete(
            "/api/akun/AKN001", headers={"Authorization": f"Bearer {token_admin}"}
        )
        assert r_del_admin.status_code == 403

        # UC-04: Reset password tanpa login
        client.cookies.clear()
        r_rs_salah = client.post(
            "/api/auth/reset-password", json={"email": "admin.homey@gmail.co"}
        )
        assert r_rs_salah.status_code == 400
        assert r_rs_salah.json()["detail"] == "Email tidak terdaftar"

        r_rs_ok = client.post(
            "/api/auth/reset-password", json={"email": "admin.homey@gmail.com"}
        )
        assert r_rs_ok.status_code == 200
        assert "simulasi_tautan" in r_rs_ok.json()

        # UC-06: Karyawan ditolak mengubah barang > 15 menit (E2), Admin diizinkan
        sekarang = datetime(2026, 10, 24, 12, 0, 0)
        brg_lewat = BarangMasuk(
            id_barang="BRG001",
            tanggal_diterima=date(2026, 10, 24),
            nama_barang="Susu UHT Full Cream",
            kategori="Belanjaan",
            jumlah=12,
            satuan="liter",
            pemasok="Toko Segar Jaya",
            foto="uploads/susu.jpg",
            penambah="AKN002",
            waktu_ditambahkan=sekarang - timedelta(minutes=20),
            waktu_server=sekarang,
        )
        with patch.object(BarangMasuk, "ambil_data_barang", return_value=brg_lewat):
            r_edit_lewat = client.put(
                "/api/barang/BRG001",
                headers={"Authorization": f"Bearer {token_rina}"},
                data={
                    "tanggal_diterima": "2026-10-24",
                    "nama_barang": "Susu UHT Full Cream",
                    "kategori": "Belanjaan",
                    "jumlah": "10",
                    "satuan": "liter",
                    "pemasok": "Toko Segar Jaya",
                },
            )
            assert r_edit_lewat.status_code == 403
            assert (
                r_edit_lewat.json()["detail"]
                == "Batas waktu perubahan 15 menit sudah terlewati"
            )

        # UC-01 A3: Logout mencabut token sesi
        r_logout = client.post(
            "/api/auth/logout", headers={"Authorization": f"Bearer {token_rina}"}
        )
        assert r_logout.status_code == 200
        assert (
            client.get(
                "/api/auth/me", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 401
        )

    print("[OK] Alur HTTP UC-01 s.d. UC-09, /docs, OpenAPI, CORS, dan pencabutan sesi valid.")


def verifikasi_koneksi_supabase() -> None:
    """Uji koneksi langsung ke PostgreSQL Supabase menggunakan DATABASE_URL dari .env."""
    if "PROJECT_REF" in settings.database_url or "PASSWORD_DB" in settings.database_url:
        print(
            "[INFO] backend/.env di disk saat ini masih memuat placeholder "
            "'PROJECT_REF' / 'PASSWORD_DB'. Setelah mengganti nilai DATABASE_URL, "
            "SUPABASE_URL, dan SUPABASE_SERVICE_KEY di backend/.env lalu menekan Save (Ctrl+S), "
            "jalankan kembali skrip ini untuk menguji koneksi live ke Supabase."
        )
        return

    info = BaseEntity.cek_koneksi()
    print(f"[OK] Koneksi PostgreSQL Supabase berhasil: {info}")

    akun_valid = Akun.validasi("admin", "Admin#2026")
    assert akun_valid is not None and isinstance(akun_valid, Administrator), (
        "Login admin ('admin' / 'Admin#2026') gagal atau data seed belum tersedia."
    )
    akun_salah_case = Akun.validasi("admin", "admin#2026")
    assert akun_salah_case is None, "Login case-insensitive seharusnya ditolak!"
    print(
        f"[OK] Verifikasi login pgcrypto crypt() live berhasil untuk "
        f"{akun_valid.nama_lengkap} ({akun_valid.peran})."
    )


if __name__ == "__main__":
    verifikasi_guardrail_anti_sql_di_router()
    verifikasi_4_pilar_oop()
    verifikasi_validasi_sistem_dan_excel()
    verifikasi_alur_http_uc01_sd_uc09()
    verifikasi_koneksi_supabase()
