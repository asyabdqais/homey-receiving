"""Skrip verifikasi arsitektur OOP BCE, paket Artifacts/BusinessRules, exact camelCase UML murni, overload, UC-01..UC-09, dan koneksi DB."""

from __future__ import annotations

from abc import ABC
from contextlib import ExitStack
from datetime import date, datetime, timedelta
import inspect
from io import BytesIO
import json
from pathlib import Path
import sys
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi import UploadFile
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from app.Artifacts.Akun import Administrator, Akun, Karyawan
from app.Artifacts.BarangMasuk import BarangMasuk
from app.Artifacts.BaseEntity import BaseEntity
from app.BusinessRules.Exceptions import ValidasiError
from app.BusinessRules.Sistem import Sistem
from app.BusinessRules.StorageService import StorageService
from app.config import _normalize_database_url, _parse_cors_config, settings
from app.main import app


def verifikasi_guardrail_anti_sql_di_router() -> None:
    """Pastikan tidak ada `sqlalchemy.text` atau raw SQL di routers/ dan BusinessRules/."""
    for folder_name in ("routers", "BusinessRules"):
        folder = BACKEND_ROOT / "app" / folder_name
        assert folder.is_dir(), f"Folder paket {folder_name} tidak ditemukan!"
        for py_file in folder.glob("*.py"):
            isi = py_file.read_text(encoding="utf-8")
            assert "from sqlalchemy" not in isi, f"Pelanggaran SQLAlchemy di {py_file}"
            assert "text(" not in isi, f"Pelanggaran raw SQL text() di {py_file}"
    assert (BACKEND_ROOT / "app" / "Artifacts" / "Akun.py").is_file()
    assert (BACKEND_ROOT / "app" / "Artifacts" / "BarangMasuk.py").is_file()
    assert (BACKEND_ROOT / "app" / "BusinessRules" / "Sistem.py").is_file()
    print("[OK] Guardrail BCE & struktur paket Artifacts/BusinessRules valid (0 SQL di routers/ & BusinessRules/).")


def verifikasi_kontrak_nama_uml_camelcase() -> None:
    """Pastikan 100% permukaan method publik Akun, BarangMasuk, dan Sistem tepat sama dengan UML tanpa nama tambahan di luar diagram."""
    wajib_akun = [
        "validasi",
        "ambilDaftarAkun",
        "ambilDataAkun",
        "cekNamaPengguna",
        "cekEmail",
        "simpanAkunBaru",
        "simpanPerubahan",
        "simpanKataSandi",
        "hapusAkun",
    ]
    for m in wajib_akun:
        assert callable(getattr(Akun, m, None)), f"Akun.{m} hilang!"

    # Pastikan seluruh helper teknis Akun bersifat protected (_)
    for helper_priv in ("_fromRow", "_toDict", "_namaTabel", "_idEntitas", "_cekKoneksi"):
        assert hasattr(Akun, helper_priv), f"Helper protected Akun.{helper_priv} hilang!"
        assert not hasattr(Akun, helper_priv.lstrip("_")), (
            f"Helper teknis {helper_priv.lstrip('_')} tidak boleh publik di Akun!"
        )

    wajib_barang = [
        "simpanBarang",
        "ambilDataBarang",
        "ambilDaftarBarang",
        "ambilSemuaBarang",
        "cariBarang",
        "simpanPerubahan",
        "hapusBarang",
        "ambilRiwayat",
        "cariRiwayat",
    ]
    for m in wajib_barang:
        assert callable(getattr(BarangMasuk, m, None)), f"BarangMasuk.{m} hilang!"

    # Pastikan seluruh helper teknis BarangMasuk bersifat protected (_)
    for helper_priv in (
        "_fromRow",
        "_toDict",
        "_namaTabel",
        "_idEntitas",
        "_cekKoneksi",
        "_masihDalamBatasWaktu",
    ):
        assert hasattr(BarangMasuk, helper_priv), f"Helper protected BarangMasuk.{helper_priv} hilang!"
        assert not hasattr(BarangMasuk, helper_priv.lstrip("_")), (
            f"Helper teknis {helper_priv.lstrip('_')} tidak boleh publik di BarangMasuk!"
        )

    # Pastikan urutan 9 parameter utama BarangMasuk.simpanPerubahan identik dengan PDF Class Diagram
    sig_simpan = list(inspect.signature(BarangMasuk.simpanPerubahan).parameters.keys())
    assert sig_simpan == [
        "idBarang",
        "namaBarang",
        "kategori",
        "jumlah",
        "satuan",
        "pemasok",
        "catatan",
        "foto",
        "pengubah",
        "tanggalDiterima",
    ], f"Urutan parameter BarangMasuk.simpanPerubahan tidak sesuai PDF: {sig_simpan}"
    assert inspect.signature(BarangMasuk.simpanPerubahan).parameters["tanggalDiterima"].default is None

    # Permukaan publik Sistem HARUS 100% tepat sama dengan 29 nama method unik (31 operasi) pada Class Diagram revisi hlm. 2
    ekspektasi_publik_sistem = {
        "validasi",
        "keluar",
        "akhiriSesi",
        "ambilDaftarAkun",
        "ambilDataAkun",
        "validasiData",
        "validasiAkun",
        "validasiKataSandi",
        "hapusAkun",
        "ambilDaftarBarang",
        "ambilDataBarang",
        "ambilHalamanData",
        "cariBarang",
        "ambilRiwayatBarang",
        "cekHakAkses",
        "bukaKamera",
        "simpanBarang",
        "simpanPerubahan",
        "cekBatasWaktu",
        "hapusDataBarang",
        "batalkanPerubahan",
        "batalkan",
        "ambilRiwayat",
        "ambilSemuaRiwayat",
        "ambilHalamanRiwayat",
        "validasiTanggal",
        "cariRiwayat",
        "eksporLaporan",
        "susunBerkas",
    }
    aktual_publik_sistem = {m for m in dir(Sistem) if not m.startswith("_")}
    assert aktual_publik_sistem == ekspektasi_publik_sistem, (
        f"Permukaan publik Sistem tidak 100% identik dengan Class Diagram revisi!\n"
        f"Kurang : {ekspektasi_publik_sistem - aktual_publik_sistem}\n"
        f"Berlebih: {aktual_publik_sistem - ekspektasi_publik_sistem}"
    )

    # Pastikan urutan 10 parameter utama Sistem.simpanPerubahan 100% identik dengan Class Diagram revisi hlm. 2
    sig_sistem_simpan = [
        p.name
        for p in inspect.signature(Sistem.simpanPerubahan).parameters.values()
        if p.name != "self" and p.kind in (inspect.Parameter.POSITIONAL_ONLY, inspect.Parameter.POSITIONAL_OR_KEYWORD)
    ]
    assert sig_sistem_simpan == [
        "idBarang",
        "tanggalDiterima",
        "namaBarang",
        "kategori",
        "jumlah",
        "satuan",
        "pemasok",
        "catatan",
        "foto",
        "pengubah",
    ], f"Urutan parameter Sistem.simpanPerubahan tidak sesuai Class Diagram revisi: {sig_sistem_simpan}"

    # Pastikan orkestrasi pesan data Sequence Diagram dienkapsulasi sebagai method private (_)
    for helper_priv in ("_kirimTautanReset", "_simpanAkunBaru", "_simpanPerubahanAkun", "_simpanKataSandi"):
        assert callable(getattr(Sistem, helper_priv, None)), f"Helper private Sistem.{helper_priv} hilang!"

    # Pastikan revisi HalamanRiwayat.tsx memakai `tampilHalaman` (bukan typo lama `ampilHalaman`)
    halaman_riwayat_path = BACKEND_ROOT.parent / "frontend" / "src" / "Interfaces" / "HalamanRiwayat.tsx"
    isi_riwayat = halaman_riwayat_path.read_text(encoding="utf-8")
    assert "tampilHalaman" in isi_riwayat, "HalamanRiwayat.tsx harus memiliki method tampilHalaman!"
    assert "ampilHalaman" not in isi_riwayat.replace("tampilHalaman", ""), (
        "Typo lama ampilHalaman tidak boleh tersisa di HalamanRiwayat.tsx!"
    )

    print(
        f"[OK] Kontrak 100% exact camelCase UML revisi valid "
        f"(Sistem memiliki tepat {len(aktual_publik_sistem)} method publik / 31 operasi sesuai Class Diagram hlm. 2, 0 method tambahan)."
    )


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
        idAkun="AKN001",
        namaLengkap="Andi Pratama",
        namaPengguna="admin",
        kataSandi="rahasia",
        email="homeyadminbangau@gmail.com",
    )
    rina = Karyawan(
        idAkun="AKN002",
        namaLengkap="Rina",
        namaPengguna="rina",
        kataSandi="rahasia2",
    )
    budi = Karyawan(
        idAkun="AKN003",
        namaLengkap="Budi",
        namaPengguna="budi",
    )

    # Enkapsulasi atribut exact camelCase pada Akun
    for attr in (
        "_idAkun",
        "_namaLengkap",
        "_namaPengguna",
        "_kataSandi",
        "_email",
        "_peran",
        "_tanggalDibuat",
        "_isActive",
    ):
        assert hasattr(admin, attr), f"Atribut terenkapsulasi Akun.{attr} hilang!"
    assert admin.idAkun == "AKN001"
    assert admin.namaLengkap == "Andi Pratama"
    assert admin.namaPengguna == "admin"
    assert admin.isActive is True
    assert not hasattr(admin, "kataSandi"), "kataSandi tidak boleh diekspos lewat getter publik!"

    # _kataSandi tidak pernah bocor di _toDict()
    assert "kata_sandi" not in admin._toDict()
    assert "_kataSandi" not in admin._toDict()
    assert "kataSandi" not in admin._toDict()
    assert "kata_sandi" not in rina._toDict()

    sekarang = datetime(2026, 10, 24, 10, 0, 0)
    barang_baru_rina = BarangMasuk(
        idBarang="BRG001",
        tanggalDiterima=date(2026, 10, 24),
        namaBarang="Susu UHT Full Cream",
        kategori="Belanjaan",
        jumlah=12,
        satuan="liter",
        pemasok="Toko Segar Jaya",
        foto="uploads/susu.jpg",
        penambah="AKN002",
        waktuDitambahkan=sekarang - timedelta(minutes=10),
        waktuServer=sekarang,
    )
    barang_lama_rina = BarangMasuk(
        idBarang="BRG002",
        tanggalDiterima=date(2026, 10, 24),
        namaBarang="Gula Pasir",
        kategori="Belanjaan",
        jumlah=7,
        satuan="unit",
        pemasok="Toko Segar Jaya",
        foto="uploads/gula.jpg",
        penambah="AKN002",
        waktuDitambahkan=sekarang - timedelta(minutes=16),
        waktuServer=sekarang,
    )

    # Enkapsulasi atribut exact camelCase pada BarangMasuk
    for attr in (
        "_idBarang",
        "_tanggalDiterima",
        "_namaBarang",
        "_kategori",
        "_jumlah",
        "_satuan",
        "_pemasok",
        "_catatan",
        "_foto",
        "_penambah",
        "_waktuDitambahkan",
        "_pengubah",
        "_waktuDiubah",
    ):
        assert hasattr(barang_baru_rina, attr), f"Atribut terenkapsulasi BarangMasuk.{attr} hilang!"
    assert barang_baru_rina.idBarang == "BRG001"
    assert barang_baru_rina.namaBarang == "Susu UHT Full Cream"

    # Polimorfisme hak akses
    assert admin.bolehKelolaAkun() is True
    assert admin.bolehEksporLaporan() is True
    assert admin.bolehUbahBarang(barang_baru_rina) is True
    assert admin.bolehUbahBarang(barang_lama_rina) is True
    assert admin.bolehHapusBarang(barang_lama_rina) is True

    assert rina.bolehKelolaAkun() is False
    assert rina.bolehEksporLaporan() is False
    assert rina.bolehUbahBarang(barang_baru_rina) is True
    assert rina.bolehUbahBarang(barang_lama_rina) is False  # > 15 menit ditolak
    assert rina.bolehHapusBarang(barang_lama_rina) is True  # hapus milik sendiri tetap boleh

    assert budi.bolehUbahBarang(barang_baru_rina) is False  # milik Rina
    assert budi.bolehHapusBarang(barang_baru_rina) is False

    # Sistem.cekHakAkses(idBarang, idPengguna, peran)
    sistem = Sistem()
    with patch.object(BarangMasuk, "ambilDataBarang", return_value=barang_baru_rina):
        assert sistem.cekHakAkses("BRG001", "AKN001", "administrator") is True
        assert sistem.cekHakAkses("BRG001", "AKN002", "karyawan") is True
        assert sistem.cekHakAkses("BRG001", "AKN003", "karyawan") is False
    with patch.object(BarangMasuk, "ambilDataBarang", return_value=barang_lama_rina):
        assert sistem.cekHakAkses("BRG002", "AKN001", "administrator") is True
        assert sistem.cekHakAkses("BRG002", "AKN002", "karyawan") is False
        assert sistem.cekHakAkses("BRG002", "AKN002", "karyawan", aksi="hapus") is True

    print("[OK] 4 Pilar OOP (Abstraction, Encapsulation, Inheritance, Polymorphism) & cekHakAkses valid.")


def verifikasi_overload_dan_validasi_sistem() -> None:
    """Verifikasi seluruh method overloaded (`cekNamaPengguna`, `cariBarang`, `validasiData`, `simpanPerubahan`), StorageService, dan Excel."""
    sistem = Sistem()
    storage = StorageService()

    # 1. Overload Akun.cekNamaPengguna(namaPengguna) & Akun.cekNamaPengguna(namaPengguna, idAkun)
    dipanggil_sql: list[tuple[str, dict[str, object]]] = []

    def fake_fetch_one(sql: str, params: dict[str, object] | None = None) -> dict[str, int]:
        dipanggil_sql.append((sql, params or {}))
        return {"jumlah": 0}

    with patch.object(Akun, "_fetchOne", side_effect=fake_fetch_one):
        assert Akun.cekNamaPengguna("rina") is True
        assert "id_akun <>" not in dipanggil_sql[-1][0]
        assert dipanggil_sql[-1][1] == {"nama_pengguna": "rina"}

        assert Akun.cekNamaPengguna("rina", "AKN002") is True
        assert "id_akun <>" in dipanggil_sql[-1][0]
        assert dipanggil_sql[-1][1] == {"nama_pengguna": "rina", "id_akun": "AKN002"}

    # 2. Overload BarangMasuk.cariBarang & Sistem.cariBarang
    captured_queries: list[tuple[str, dict[str, object]]] = []

    def fake_barang_fetch_one(sql: str, params: dict[str, object] | None = None) -> dict[str, int]:
        captured_queries.append((sql, params or {}))
        return {"total": 0}

    with (
        patch.object(BarangMasuk, "_fetchOne", side_effect=fake_barang_fetch_one),
        patch.object(BarangMasuk, "_fetchAll", return_value=[]),
    ):
        items1, total1 = BarangMasuk.cariBarang("Susu", "Belanjaan", date(2026, 10, 24))
        assert items1 == [] and total1 == 0
        assert captured_queries[-1][1]["pola"] == "%Susu%"
        assert captured_queries[-1][1]["kategori"] == "Belanjaan"
        assert captured_queries[-1][1]["tanggal"] == date(2026, 10, 24)

        items2, total2 = BarangMasuk.cariBarang(date(2026, 10, 24))
        assert items2 == [] and total2 == 0
        assert "pola" not in captured_queries[-1][1]
        assert captured_queries[-1][1]["tanggal"] == date(2026, 10, 24)

        items3, total3 = BarangMasuk.cariBarang(tanggal=date(2026, 10, 25))
        assert items3 == [] and total3 == 0
        assert captured_queries[-1][1]["tanggal"] == date(2026, 10, 25)

        assert sistem.cariBarang(date(2026, 10, 24))["jumlahData"] == 0
        assert sistem.cariBarang("Susu", "Belanjaan", "2026-10-24")["jumlahData"] == 0

    # 3. Overload Sistem.validasiData — Bentuk 1: Akun (4 argumen) & Bentuk 2: Barang (7 argumen)
    assert sistem.validasiData("Rina Sari", "rina", "Rina#2026", "Rina#2026") is True
    try:
        sistem.validasiData("Rina Sari", "rina", "Rina#2026", "Beda#2026")
        raise AssertionError("Konfirmasi kata sandi berbeda seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Kata sandi tidak cocok"

    try:
        sistem.validasiData("Rina Sari", "rina", "pendek", "pendek")
        raise AssertionError("Kata sandi < 8 karakter seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Kata sandi minimal 8 karakter"

    assert (
        sistem.validasiData(
            "2026-10-24",
            "Susu UHT",
            "Belanjaan",
            12,
            "liter",
            "Toko Segar Jaya",
            "uploads/susu.jpg",
        )
        is True
    )
    for nilai_salah, ekspektasi in [
        ("dua belas", "Jumlah harus berupa angka"),
        ("0", "Jumlah harus lebih dari 0"),
        ("-4", "Jumlah harus lebih dari 0"),
        ("2.5", "Jumlah harus berupa bilangan bulat"),
    ]:
        try:
            sistem.validasiData(
                tanggalDiterima="2026-10-24",
                namaBarang="Susu",
                kategori="Belanjaan",
                jumlah=nilai_salah,
                satuan="liter",
                pemasok="Toko",
                foto="uploads/susu.jpg",
            )
            raise AssertionError(f"Jumlah {nilai_salah} seharusnya ditolak.")
        except ValidasiError as exc:
            assert exc.message == ekspektasi

    # 4. Sistem._simpanPerubahanAkun (SD UC-02) & Sistem.simpanPerubahan (exact 10 params Class Diagram UC-06)
    admin_obj = Administrator(idAkun="AKN001", namaLengkap="Andi", namaPengguna="admin")
    rina_obj = Karyawan(idAkun="AKN002", namaLengkap="Rina", namaPengguna="rina")
    sekarang = datetime(2026, 10, 24, 10, 0, 0)
    brg_obj = BarangMasuk(
        idBarang="BRG001",
        tanggalDiterima=date(2026, 10, 24),
        namaBarang="Susu",
        kategori="Belanjaan",
        jumlah=5,
        satuan="liter",
        pemasok="Toko",
        foto="uploads/susu.jpg",
        penambah="AKN002",
        waktuDitambahkan=sekarang - timedelta(minutes=2),
        waktuServer=sekarang,
    )
    with (
        patch.object(Akun, "ambilDataAkun", return_value=rina_obj),
        patch.object(Akun, "cekNamaPengguna", return_value=True),
        patch.object(Akun, "simpanPerubahan", return_value=rina_obj),
        patch.object(BarangMasuk, "ambilDataBarang", return_value=brg_obj),
        patch.object(BarangMasuk, "simpanPerubahan", return_value=brg_obj),
    ):
        res_akun = sistem._simpanPerubahanAkun("AKN002", "Rina Baru", "rina", pemohon=admin_obj)
        assert res_akun["idAkun"] == "AKN002"
        res_brg = sistem.simpanPerubahan(
            "BRG001",
            "2026-10-24",
            "Susu UHT",
            "Belanjaan",
            8,
            "liter",
            "Toko Segar",
            None,
            "uploads/susu.jpg",
            "AKN001",
            pemohon=admin_obj,
        )
        assert res_brg["idBarang"] == "BRG001"

    # Uji BarangMasuk.simpanPerubahan (9 argumen PDF tanpa tanggalDiterima vs 10 argumen dengan tanggalDiterima)
    dml_calls: list[tuple[str, dict[str, object]]] = []

    def fake_execute(sql: str, params: dict[str, object] | None = None) -> int:
        dml_calls.append((sql, params or {}))
        return 1

    with (
        patch.object(BarangMasuk, "_execute", side_effect=fake_execute),
        patch.object(BarangMasuk, "ambilDataBarang", return_value=brg_obj),
    ):
        BarangMasuk.simpanPerubahan(
            "BRG001", "Susu", "Belanjaan", 5, "liter", "Toko", None, "uploads/susu.jpg", "AKN001"
        )
        assert "tanggal_diterima =" not in dml_calls[-1][0]
        assert "tanggal_diterima" not in dml_calls[-1][1]

        BarangMasuk.simpanPerubahan(
            "BRG001",
            "Susu",
            "Belanjaan",
            5,
            "liter",
            "Toko",
            None,
            "uploads/susu.jpg",
            "AKN001",
            date(2026, 10, 25),
        )
        assert "tanggal_diterima = :tanggal_diterima" in dml_calls[-1][0]
        assert dml_calls[-1][1]["tanggal_diterima"] == date(2026, 10, 25)

    # 5. Method validasi tambahan & helper kontrol
    assert sistem.validasiAkun("Rina", "rina") is True
    assert sistem.validasiKataSandi("Password#1", "Password#1") is True
    assert sistem.bukaKamera() is True
    assert sistem.batalkan() is None
    assert sistem.batalkanPerubahan() is None
    assert sistem.cekBatasWaktu(datetime.now() - timedelta(minutes=5), "karyawan") is True
    assert sistem.cekBatasWaktu(datetime.now() - timedelta(minutes=20), "karyawan") is False
    assert sistem.cekBatasWaktu(datetime.now() - timedelta(hours=5), "administrator") is True

    assert sistem.validasiTanggal(date(2026, 10, 20), date(2026, 10, 24)) is True
    try:
        sistem.validasiTanggal(date(2026, 10, 24), date(2026, 10, 23))
        raise AssertionError("Rentang tanggal terbalik seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Tanggal akhir lebih awal dari tanggal awal"

    besar = UploadFile(
        filename="besar.jpg",
        file=BytesIO(b"\xff\xd8\xff" + b"x" * (2 * 1024 * 1024 + 10)),
    )
    try:
        storage.validasiDanBacaFoto(besar, wajib=True)
        raise AssertionError("Foto > 2 MB seharusnya ditolak.")
    except ValidasiError as exc:
        assert exc.message == "Ukuran foto melebihi batas 2 MB"

    f1 = UploadFile(filename="1.jpg", file=BytesIO(b"123"))
    f2 = UploadFile(filename="2.jpg", file=BytesIO(b"456"))
    try:
        storage.validasiJumlahBerkas([f1, f2])
        raise AssertionError("Upload 2 foto seharusnya ditolak.")
    except ValidasiError:
        pass

    daftar_58 = [
        BarangMasuk(
            idBarang=f"BRG{i:03d}",
            tanggalDiterima=date(2026, 10, 24),
            namaBarang=f"Barang Simulasi {i}",
            kategori="Belanjaan",
            jumlah=i,
            satuan="unit",
            pemasok="Toko Segar Jaya",
            foto="uploads/simulasi.jpg",
            namaPenambah="Rina",
        )
        for i in range(1, 59)
    ]
    xlsx_bytes = sistem.susunBerkas(daftar_58)
    wb = load_workbook(BytesIO(xlsx_bytes))
    assert "Riwayat" in wb.sheetnames
    ws = wb["Riwayat"]
    assert ws.max_row == 59  # 1 header + 58 baris data
    print("[OK] Overload (`cekNamaPengguna`, `cariBarang`, `validasiData`, `simpanPerubahan`), StorageService, dan `susunBerkas` (58 baris) valid.")


def verifikasi_alur_http_uc01_sd_uc09() -> None:
    """Verifikasi seluruh kontrak endpoint HTTP UC-01 s.d. UC-09 melalui TestClient."""
    client = TestClient(app)

    assert client.get("/").status_code == 200
    r_health = client.get("/health")
    assert r_health.status_code == 200 and r_health.json() == {"status": "ok"}
    assert client.get("/docs").status_code == 200

    paths = client.get("/openapi.json").json().get("paths", {})
    wajib_ada = [
        ("/api/Sistem/validasi", "post"),
        ("/api/Sistem/keluar", "post"),
        ("/api/Sistem/akunAktif", "get"),
        ("/api/Sistem/kirimTautanReset", "post"),
        ("/api/Akun", "get"),
        ("/api/Akun/{idAkun}", "get"),
        ("/api/Akun", "post"),
        ("/api/Akun/{idAkun}", "put"),
        ("/api/Akun/{idAkun}/kataSandi", "put"),
        ("/api/Akun/{idAkun}", "delete"),
        ("/api/BarangMasuk", "get"),
        ("/api/BarangMasuk/{idBarang}", "get"),
        ("/api/BarangMasuk", "post"),
        ("/api/BarangMasuk/{idBarang}", "put"),
        ("/api/BarangMasuk/{idBarang}", "delete"),
        ("/api/Sistem/ambilRiwayat", "get"),
        ("/api/Sistem/eksporLaporan", "get"),
    ]
    for path, method in wajib_ada:
        assert path in paths and method in paths[path], f"Endpoint {method.upper()} {path} hilang!"

    assert "/api/Sistem/reset-password/confirm" not in paths

    origin_uji = settings.cors_origins[0]
    resp_cors = client.options(
        "/api/Sistem/validasi",
        headers={"Origin": origin_uji, "Access-Control-Request-Method": "POST"},
    )
    assert resp_cors.headers.get("access-control-allow-origin") == origin_uji

    admin_obj = Administrator(
        idAkun="AKN001",
        namaLengkap="Andi Pratama",
        namaPengguna="admin",
        email="homeyadminbangau@gmail.com",
    )
    rina_obj = Karyawan(
        idAkun="AKN002",
        namaLengkap="Rina",
        namaPengguna="rina",
    )

    sekarang = datetime(2026, 10, 24, 12, 0, 0)
    brg_aktif = BarangMasuk(
        idBarang="BRG001",
        tanggalDiterima=date(2026, 10, 24),
        namaBarang="Susu UHT Full Cream",
        kategori="Belanjaan",
        jumlah=12,
        satuan="liter",
        pemasok="Toko Segar Jaya",
        foto="uploads/susu.jpg",
        penambah="AKN002",
        namaPenambah="Rina",
        waktuDitambahkan=sekarang - timedelta(minutes=5),
        waktuServer=sekarang,
    )
    brg_lewat = BarangMasuk(
        idBarang="BRG002",
        tanggalDiterima=date(2026, 10, 24),
        namaBarang="Gula Pasir",
        kategori="Belanjaan",
        jumlah=7,
        satuan="unit",
        pemasok="Toko Segar Jaya",
        foto="uploads/gula.jpg",
        penambah="AKN002",
        namaPenambah="Rina",
        waktuDitambahkan=sekarang - timedelta(minutes=20),
        waktuServer=sekarang,
    )

    patches = [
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
            "ambilDataAkun",
            side_effect=lambda id_a: (
                admin_obj if id_a == "AKN001" else (rina_obj if id_a == "AKN002" else None)
            ),
        ),
        patch.object(Akun, "ambilDaftarAkun", return_value=[admin_obj, rina_obj]),
        patch.object(
            Akun,
            "cekEmail",
            side_effect=lambda em: em.strip().lower() == "homeyadminbangau@gmail.com",
        ),
        patch.object(
            Akun,
            "_ambilAdminByEmail",
            side_effect=lambda em: (
                admin_obj if em.strip().lower() == "homeyadminbangau@gmail.com" else None
            ),
        ),
        patch.object(Akun, "cekNamaPengguna", return_value=True),
        patch.object(Akun, "simpanAkunBaru", return_value=rina_obj),
        patch.object(Akun, "simpanPerubahan", return_value=rina_obj),
        patch.object(Akun, "simpanKataSandi", return_value=True),
        patch.object(Akun, "hapusAkun", return_value=True),
        patch.object(BarangMasuk, "ambilDaftarBarang", return_value=([brg_aktif], 1)),
        patch.object(BarangMasuk, "cariBarang", return_value=([brg_aktif], 1)),
        patch.object(
            BarangMasuk,
            "ambilDataBarang",
            side_effect=lambda id_b: (
                brg_aktif if id_b == "BRG001" else (brg_lewat if id_b == "BRG002" else None)
            ),
        ),
        patch.object(BarangMasuk, "ambilSemuaBarang", return_value=[brg_aktif]),
        patch.object(BarangMasuk, "simpanBarang", return_value=brg_aktif),
        patch.object(BarangMasuk, "simpanPerubahan", return_value=brg_aktif),
        patch.object(StorageService, "simpanFoto", return_value="https://example.supabase.co/storage/v1/object/public/barang-masuk/uji.jpg"),
        patch.object(Sistem, "_kirimEmailViaResend", return_value=False),
        patch.object(BarangMasuk, "hapusBarang", return_value=True),
        patch.object(
            BarangMasuk,
            "ambilRiwayat",
            return_value=([{**brg_aktif._toDict(), "jumlahSatuan": "12 liter"}], 1),
        ),
        patch.object(
            BarangMasuk,
            "cariRiwayat",
            return_value=([{**brg_aktif._toDict(), "jumlahSatuan": "12 liter"}], 1),
        ),
    ]

    with ExitStack() as stack:
        for p in patches:
            stack.enter_context(p)
        r_fail = client.post(
            "/api/Sistem/validasi", json={"namaPengguna": "rina", "kataSandi": "rina#2026"}
        )
        assert r_fail.status_code == 401
        assert r_fail.json()["detail"] == "Nama pengguna atau kata sandi tidak sesuai"

        r_rina = client.post(
            "/api/Sistem/validasi", json={"namaPengguna": "rina", "kataSandi": "Rina#2026"}
        )
        assert r_rina.status_code == 200
        token_rina = r_rina.json()["accessToken"]

        r_admin = client.post(
            "/api/Sistem/validasi", json={"namaPengguna": "admin", "kataSandi": "Admin#2026"}
        )
        assert r_admin.status_code == 200
        token_admin = r_admin.json()["accessToken"]

        # Verifikasi cookie lintas domain HTTPS (Vercel <-> Render/Railway)
        r_https = client.post(
            "/api/Sistem/validasi",
            json={"namaPengguna": "admin", "kataSandi": "Admin#2026"},
            headers={"X-Forwarded-Proto": "https"},
        )
        assert r_https.status_code == 200
        set_cookie_https = r_https.headers.get("set-cookie", "").lower()
        assert "samesite=none" in set_cookie_https and "secure" in set_cookie_https, (
            f"Cookie lintas domain HTTPS wajib SameSite=None; Secure, aktual: {set_cookie_https}"
        )

        assert (
            client.get(
                "/api/Akun", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 403
        )
        assert (
            client.get(
                "/api/Sistem/eksporLaporan", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 403
        )

        assert (
            client.get(
                "/api/Akun", headers={"Authorization": f"Bearer {token_admin}"}
            ).status_code
            == 200
        )
        assert (
            client.get(
                "/api/Akun/AKN002", headers={"Authorization": f"Bearer {token_admin}"}
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/api/Akun",
                headers={"Authorization": f"Bearer {token_admin}"},
                json={
                    "namaLengkap": "Rina",
                    "namaPengguna": "rina_baru",
                    "kataSandi": "Rina#2026",
                    "konfirmasiKataSandi": "Rina#2026",
                },
            ).status_code
            == 201
        )
        assert (
            client.put(
                "/api/Akun/AKN002",
                headers={"Authorization": f"Bearer {token_admin}"},
                json={"namaLengkap": "Rina Update", "namaPengguna": "rina"},
            ).status_code
            == 200
        )
        assert (
            client.put(
                "/api/Akun/AKN002/kataSandi",
                headers={"Authorization": f"Bearer {token_admin}"},
                json={
                    "kataSandi": "Baru#2026",
                    "konfirmasiKataSandi": "Baru#2026",
                },
            ).status_code
            == 200
        )
        assert (
            client.delete(
                "/api/Akun/AKN002", headers={"Authorization": f"Bearer {token_admin}"}
            ).status_code
            == 200
        )
        assert (
            client.delete(
                "/api/Akun/AKN001", headers={"Authorization": f"Bearer {token_admin}"}
            ).status_code
            == 403
        )

        client.cookies.clear()
        r_rs_salah = client.post(
            "/api/Sistem/kirimTautanReset", json={"email": "homeyadminbangau@gmail.co"}
        )
        assert r_rs_salah.status_code == 400
        assert r_rs_salah.json()["detail"] == "Email tidak terdaftar"

        r_rs_ok = client.post(
            "/api/Sistem/kirimTautanReset", json={"email": "homeyadminbangau@gmail.com"}
        )
        assert r_rs_ok.status_code == 200
        assert "simulasiTautan" in r_rs_ok.json()
        tautan_reset = r_rs_ok.json()["simulasiTautan"]
        assert "/email/reset-password?token=" in tautan_reset
        token_reset = tautan_reset.split("token=", 1)[1]

        # Validasi kata sandi reset (pendek / tidak cocok / sukses / single-use)
        assert (
            client.post(
                "/api/Sistem/simpanKataSandiReset",
                json={
                    "token": token_reset,
                    "kataSandi": "pendek",
                    "konfirmasiKataSandi": "pendek",
                },
            ).status_code
            == 400
        )
        assert (
            client.post(
                "/api/Sistem/simpanKataSandiReset",
                json={
                    "token": token_reset,
                    "kataSandi": "Admin#2027",
                    "konfirmasiKataSandi": "Beda#2027",
                },
            ).status_code
            == 400
        )
        r_rs_save = client.post(
            "/api/Sistem/simpanKataSandiReset",
            json={
                "token": token_reset,
                "kataSandi": "Admin#2027",
                "konfirmasiKataSandi": "Admin#2027",
            },
        )
        assert r_rs_save.status_code == 200

        # Replay token sekali pakai wajib ditolak
        assert (
            client.post(
                "/api/Sistem/simpanKataSandiReset",
                json={
                    "token": token_reset,
                    "kataSandi": "Admin#2028",
                    "konfirmasiKataSandi": "Admin#2028",
                },
            ).status_code
            == 400
        )

        for url in (
            "/api/BarangMasuk",
            "/api/BarangMasuk?sumber=beranda",
            "/api/BarangMasuk?nomorHalaman=2",
            "/api/BarangMasuk?tanggal=2026-10-24",
            "/api/BarangMasuk?kataKunci=Susu&kategori=Belanjaan&tanggal=2026-10-24",
            "/api/BarangMasuk/BRG001",
        ):
            assert (
                client.get(
                    url, headers={"Authorization": f"Bearer {token_admin}"}
                ).status_code
                == 200
            )

        # UC-03: Input Barang Masuk (valid, kategori/satuan 'dan lainnya', dan penolakan tanpa foto)
        r_tambah_ok = client.post(
            "/api/BarangMasuk",
            headers={"Authorization": f"Bearer {token_rina}"},
            data={
                "tanggalDiterima": "2026-10-24",
                "namaBarang": "Susu UHT Full Cream",
                "kategori": "dan lainnya",
                "kategoriLainnya": "Bahan Minuman",
                "jumlah": "12",
                "satuan": "dan lainnya",
                "satuanLainnya": "karton",
                "pemasok": "Toko Segar Jaya",
                "catatan": "",
            },
            files={"foto": ("susu.jpg", b"\xff\xd8\xff\xe0dummyjpg", "image/jpeg")},
        )
        assert r_tambah_ok.status_code == 201

        r_tambah_tanpa_foto = client.post(
            "/api/BarangMasuk",
            headers={"Authorization": f"Bearer {token_rina}"},
            data={
                "tanggalDiterima": "2026-10-24",
                "namaBarang": "Susu UHT Full Cream",
                "kategori": "Belanjaan",
                "jumlah": "12",
                "satuan": "liter",
                "pemasok": "Toko Segar Jaya",
            },
        )
        assert r_tambah_tanpa_foto.status_code == 400
        assert r_tambah_tanpa_foto.json()["detail"] == "Foto barang wajib dilampirkan"

        # UC-06: Ubah Barang Masuk valid (dalam 15 menit untuk karyawan & bebas waktu untuk admin)
        r_edit_ok = client.put(
            "/api/BarangMasuk/BRG001",
            headers={"Authorization": f"Bearer {token_rina}"},
            data={
                "tanggalDiterima": "2026-10-24",
                "namaBarang": "Susu UHT Full Cream",
                "kategori": "Belanjaan",
                "jumlah": "10",
                "satuan": "liter",
                "pemasok": "Toko Segar Jaya",
            },
        )
        assert r_edit_ok.status_code == 200

        r_edit_admin_lewat = client.put(
            "/api/BarangMasuk/BRG002",
            headers={"Authorization": f"Bearer {token_admin}"},
            data={
                "tanggalDiterima": "2026-10-24",
                "namaBarang": "Gula Pasir",
                "kategori": "Belanjaan",
                "jumlah": "8",
                "satuan": "unit",
                "pemasok": "Toko Segar Jaya",
            },
        )
        assert r_edit_admin_lewat.status_code == 200

        r_edit_lewat = client.put(
            "/api/BarangMasuk/BRG002",
            headers={"Authorization": f"Bearer {token_rina}"},
            data={
                "tanggalDiterima": "2026-10-24",
                "namaBarang": "Gula Pasir",
                "kategori": "Belanjaan",
                "jumlah": "10",
                "satuan": "unit",
                "pemasok": "Toko Segar Jaya",
            },
        )
        assert r_edit_lewat.status_code == 403
        assert (
            r_edit_lewat.json()["detail"]
            == "Batas waktu perubahan 15 menit sudah terlewati"
        )

        assert (
            client.delete(
                "/api/BarangMasuk/BRG001", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 200
        )

        r_excel = client.get(
            "/api/Sistem/eksporLaporan", headers={"Authorization": f"Bearer {token_admin}"}
        )
        assert r_excel.status_code == 200
        assert (
            r_excel.headers["content-type"]
            == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )

        for url in (
            "/api/Sistem/ambilRiwayat",
            "/api/Sistem/ambilRiwayat?semua=true",
            "/api/Sistem/ambilRiwayat?nomorHalaman=2",
            "/api/Sistem/ambilRiwayat?tanggalAwal=2026-10-01&tanggalAkhir=2026-10-31",
        ):
            assert (
                client.get(
                    url, headers={"Authorization": f"Bearer {token_rina}"}
                ).status_code
                == 200
            )
        assert (
            client.get(
                "/api/Sistem/ambilRiwayat?tanggalAwal=2026-10-24&tanggalAkhir=2026-10-20",
                headers={"Authorization": f"Bearer {token_rina}"},
            ).status_code
            == 400
        )

        assert (
            client.post(
                "/api/Sistem/keluar", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 200
        )
        assert (
            client.get(
                "/api/Sistem/akunAktif", headers={"Authorization": f"Bearer {token_rina}"}
            ).status_code
            == 401
        )

    print("[OK] Alur HTTP UC-01 s.d. UC-09, /docs, OpenAPI, CORS, dan pencabutan sesi valid.")


def verifikasi_koneksi_supabase() -> None:
    """Uji koneksi langsung ke PostgreSQL Supabase menggunakan DATABASE_URL dari .env."""
    if "PROJECT_REF" in settings.database_url or "PASSWORD_DB" in settings.database_url:
        print(
            "[INFO] backend/.env masih memuat placeholder 'PROJECT_REF' / 'PASSWORD_DB'."
        )
        return

    info = BaseEntity._cekKoneksi()
    print(f"[OK] Koneksi PostgreSQL Supabase berhasil: {info}")

    akun_valid = Akun.validasi("admin", "Admin#2026")
    assert akun_valid is not None and isinstance(akun_valid, Administrator), (
        "Login admin ('admin' / 'Admin#2026') gagal atau data seed belum tersedia."
    )
    akun_salah_case = Akun.validasi("admin", "admin#2026")
    assert akun_salah_case is None, "Login case-insensitive seharusnya ditolak!"
    print(
        f"[OK] Verifikasi login pgcrypto crypt() live berhasil untuk "
        f"{akun_valid.namaLengkap} ({akun_valid.peran})."
    )


def verifikasi_kesiapan_produksi_dan_ui_analis() -> None:
    """Verifikasi kesiapan deploy produksi (Linux/Vercel/Supabase) dan kebersihan konten UI analis."""
    repo_root = BACKEND_ROOT.parent
    frontend_src = repo_root / "frontend" / "src"

    # 1. Pastikan tidak ada folder sisa huruf kecil di backend/app & frontend/src (case-sensitivity Linux)
    aktual_dir_backend = {p.name for p in (BACKEND_ROOT / "app").iterdir() if p.is_dir()}
    assert "Artifacts" in aktual_dir_backend and "BusinessRules" in aktual_dir_backend
    assert "artifacts" not in aktual_dir_backend and "business_rules" not in aktual_dir_backend
    aktual_dir_frontend = {p.name for p in frontend_src.iterdir() if p.is_dir()}
    assert "Interfaces" in aktual_dir_frontend and "interfaces" not in aktual_dir_frontend

    # 2. Pastikan 0 URL localhost:8000 / 127.0.0.1:8000, 0 <input type="date">, dan 0 <select> native di frontend/src
    for src_file in list(frontend_src.rglob("*.ts")) + list(frontend_src.rglob("*.tsx")):
        isi = src_file.read_text(encoding="utf-8")
        assert "http://localhost:8000" not in isi and "http://127.0.0.1:8000" not in isi, (
            f"Hardcoded URL backend lokal ditemukan di {src_file}"
        )
        assert 'type="date"' not in isi and "type='date'" not in isi, (
            f"Native <input type=\"date\"> ditemukan di {src_file}"
        )
        assert "<select" not in isi, f"Native <select> ditemukan di {src_file}"

    # 3. Pastikan elemen wajib UC-01 ada di HalamanLogin.tsx dengan istilah analis Bahasa Indonesia
    isi_login = (frontend_src / "Interfaces" / "HalamanLogin.tsx").read_text(encoding="utf-8")
    for wajib_login in (
        "Nama pengguna",
        "Kata sandi",
        "Masuk",
        "Reset kata sandi",
        "Karyawan lupa kata sandi? Hubungi administrator",
    ):
        assert wajib_login in isi_login, f"Elemen wajib UC-01 '{wajib_login}' hilang di HalamanLogin.tsx"

    # 4. Pastikan konsistensi pop-up Dialog pada FormTambahBarang & FormUbahBarang
    isi_tambah = (frontend_src / "Interfaces" / "FormTambahBarang.tsx").read_text(encoding="utf-8")
    isi_ubah = (frontend_src / "Interfaces" / "FormUbahBarang.tsx").read_text(encoding="utf-8")
    assert "DialogContent" in isi_tambah and "Formulir Tambah Barang Masuk" in isi_tambah
    assert "DialogContent" in isi_ubah and "Formulir Ubah Barang Masuk" in isi_ubah

    # 5. Pastikan konfigurasi Railway (Dockerfile, .dockerignore, railway.json, Procfile, requirements.txt, SSL Supabase, wildcard CORS)
    dockerfile_txt = (BACKEND_ROOT / "Dockerfile").read_text(encoding="utf-8")
    assert "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}" in dockerfile_txt
    dockerignore_txt = (BACKEND_ROOT / ".dockerignore").read_text(encoding="utf-8")
    assert ".env" in dockerignore_txt and ".venv/" in dockerignore_txt

    railway_cfg = json.loads((BACKEND_ROOT / "railway.json").read_text(encoding="utf-8"))
    assert railway_cfg.get("build", {}).get("builder") == "DOCKERFILE"
    deploy_cfg = railway_cfg.get("deploy", {})
    assert "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}" in deploy_cfg.get("startCommand", "")
    assert deploy_cfg.get("healthcheckPath") == "/health"

    procfile = (BACKEND_ROOT / "Procfile").read_text(encoding="utf-8")
    assert "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}" in procfile

    reqs = (BACKEND_ROOT / "requirements.txt").read_text(encoding="utf-8")
    for pkg in (
        "fastapi",
        "uvicorn[standard]",
        "sqlalchemy",
        "psycopg[binary]",
        "httpx",
        "openpyxl>=3.1.5",
        "PyJWT",
        "python-multipart",
        "python-dotenv",
    ):
        assert pkg in reqs, f"backend/requirements.txt belum mencantumkan {pkg}"

    base_entity_src = (BACKEND_ROOT / "app" / "Artifacts" / "BaseEntity.py").read_text(encoding="utf-8")
    assert "pool_pre_ping=True" in base_entity_src

    sb_norm = _normalize_database_url(
        "postgresql://postgres.ref:pwd@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
    )
    assert sb_norm.startswith("postgresql+psycopg://") and "sslmode=require" in sb_norm

    exact_cors, regex_cors = _parse_cors_config(
        "https://homey.vercel.app/,https://*.vercel.app"
    )
    assert exact_cors == ["https://homey.vercel.app"]
    assert regex_cors is not None
    import re as _re
    assert _re.match(regex_cors, "https://homey-preview-123.vercel.app") is not None
    assert _re.match(regex_cors, "https://evil.com") is None

    # 6. Pastikan frontend/vercel.json memiliki rewrite SPA & .env.example lengkap
    vercel_cfg = json.loads((repo_root / "frontend" / "vercel.json").read_text(encoding="utf-8"))
    assert any(
        r.get("source") == "/(.*)" and r.get("destination") == "/index.html"
        for r in vercel_cfg.get("rewrites", [])
    ), "frontend/vercel.json wajib memiliki rewrite SPA /(.*) -> /index.html"

    backend_env_ex = (BACKEND_ROOT / ".env.example").read_text(encoding="utf-8")
    for wajib in (
        "DATABASE_URL=",
        "JWT_SECRET=",
        "STORAGE_MODE=supabase",
        "SUPABASE_URL=",
        "SUPABASE_SERVICE_ROLE_KEY=",
        "SUPABASE_BUCKET=barang-masuk",
        "CORS_ORIGINS=",
        "RESEND_API_KEY=",
        "FRONTEND_URL=",
    ):
        assert wajib in backend_env_ex, f"backend/.env.example belum mencantumkan {wajib}"

    frontend_env_ex = (repo_root / "frontend" / ".env.example").read_text(encoding="utf-8")
    assert "VITE_API_BASE_URL=" in frontend_env_ex, "frontend/.env.example belum mencantumkan VITE_API_BASE_URL="

    print("[OK] Kesiapan deploy produksi (Linux case-sensitivity, Vercel SPA, .env.example, 0 hardcoded URL, UI analis, pop-up konsisten) valid.")


if __name__ == "__main__":
    verifikasi_guardrail_anti_sql_di_router()
    verifikasi_kontrak_nama_uml_camelcase()
    verifikasi_4_pilar_oop()
    verifikasi_overload_dan_validasi_sistem()
    verifikasi_alur_http_uc01_sd_uc09()
    verifikasi_kesiapan_produksi_dan_ui_analis()
    verifikasi_koneksi_supabase()
