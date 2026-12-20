"""Entitas BarangMasuk (<<entity>>) pada paket Artifacts untuk tabel `barang_masuk` dan `v_riwayat_barang`."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Mapping, Optional, overload

from sqlalchemy import text

from app.Artifacts.BaseEntity import BaseEntity


class BarangMasuk(BaseEntity):
    """<<entity>> BarangMasuk yang merepresentasikan tabel `barang_masuk` di PostgreSQL.

    Seluruh atribut terenkapsulasi (`_camelCase`) dan diakses melalui `@property`
    serta metode resmi exact camelCase sesuai Class Diagram & Final Sequence Diagram.
    Seluruh helper teknis (`_namaTabel`, `_idEntitas`, `_toDict`, `_fromRow`,
    `_masihDalamBatasWaktu`) bersifat protected (`_`).
    """

    _SELECT_BARANG_JOIN = """
        SELECT
            b.id_barang,
            b.tanggal_diterima,
            b.nama_barang,
            b.kategori,
            b.jumlah,
            b.satuan,
            b.pemasok,
            b.catatan,
            b.foto,
            b.penambah,
            COALESCE(a1.nama_lengkap, 'Akun Terhapus') AS nama_penambah,
            b.waktu_ditambahkan,
            b.pengubah,
            a2.nama_lengkap AS nama_pengubah,
            b.waktu_diubah,
            CURRENT_TIMESTAMP::timestamp AS waktu_server
        FROM barang_masuk b
        LEFT JOIN akun a1 ON a1.id_akun = b.penambah
        LEFT JOIN akun a2 ON a2.id_akun = b.pengubah
    """

    def __init__(
        self,
        idBarang: Optional[str] = None,
        tanggalDiterima: Optional[date] = None,
        namaBarang: str = "",
        kategori: str = "",
        jumlah: int = 1,
        satuan: str = "",
        pemasok: str = "",
        catatan: Optional[str] = None,
        foto: str = "",
        penambah: Optional[str] = None,
        waktuDitambahkan: Optional[datetime] = None,
        pengubah: Optional[str] = None,
        waktuDiubah: Optional[datetime] = None,
        namaPenambah: Optional[str] = None,
        namaPengubah: Optional[str] = None,
        waktuServer: Optional[datetime] = None,
    ) -> None:
        self._idBarang: Optional[str] = idBarang
        self._tanggalDiterima: Optional[date] = tanggalDiterima
        self._namaBarang: str = namaBarang
        self._kategori: str = kategori
        self._jumlah: int = int(jumlah)
        self._satuan: str = satuan
        self._pemasok: str = pemasok
        self._catatan: Optional[str] = catatan
        self._foto: str = foto
        self._penambah: Optional[str] = penambah
        self._waktuDitambahkan: Optional[datetime] = waktuDitambahkan
        self._pengubah: Optional[str] = pengubah
        self._waktuDiubah: Optional[datetime] = waktuDiubah
        self._namaPenambah: Optional[str] = namaPenambah
        self._namaPengubah: Optional[str] = namaPengubah
        self._waktuServer: Optional[datetime] = waktuServer

    @classmethod
    def _namaTabel(cls) -> str:
        return "barang_masuk"

    @property
    def _idEntitas(self) -> Optional[str]:
        return self._idBarang

    @property
    def idBarang(self) -> Optional[str]:
        return self._idBarang

    @property
    def tanggalDiterima(self) -> Optional[date]:
        return self._tanggalDiterima

    @property
    def namaBarang(self) -> str:
        return self._namaBarang

    @property
    def kategori(self) -> str:
        return self._kategori

    @property
    def jumlah(self) -> int:
        return self._jumlah

    @property
    def satuan(self) -> str:
        return self._satuan

    @property
    def pemasok(self) -> str:
        return self._pemasok

    @property
    def catatan(self) -> Optional[str]:
        return self._catatan

    @property
    def foto(self) -> str:
        return self._foto

    @property
    def penambah(self) -> Optional[str]:
        return self._penambah

    @property
    def waktuDitambahkan(self) -> Optional[datetime]:
        return self._waktuDitambahkan

    @property
    def pengubah(self) -> Optional[str]:
        return self._pengubah

    @property
    def waktuDiubah(self) -> Optional[datetime]:
        return self._waktuDiubah

    @property
    def namaPenambah(self) -> str:
        return self._namaPenambah or "Akun Terhapus"

    @property
    def namaPengubah(self) -> Optional[str]:
        return self._namaPengubah

    @property
    def waktuServer(self) -> Optional[datetime]:
        return self._waktuServer

    def _masihDalamBatasWaktu(
        self,
        batasMenit: int = 15,
        waktuSekarang: Optional[datetime] = None,
    ) -> bool:
        """Periksa apakah usia data sejak `waktuDitambahkan` belum melewati `batasMenit`."""
        if self._waktuDitambahkan is None:
            return False

        acuan = waktuSekarang or self._waktuServer
        if acuan is None:
            if self._waktuDitambahkan.tzinfo is not None:
                acuan = datetime.now(self._waktuDitambahkan.tzinfo)
            else:
                acuan = datetime.now()

        waktuAwal = self._waktuDitambahkan
        if acuan.tzinfo is not None and waktuAwal.tzinfo is None:
            acuan = acuan.replace(tzinfo=None)
        elif acuan.tzinfo is None and waktuAwal.tzinfo is not None:
            waktuAwal = waktuAwal.replace(tzinfo=None)

        selisih = acuan - waktuAwal
        return selisih <= timedelta(minutes=batasMenit)

    def _toDict(self) -> dict[str, Any]:
        """Serialisasi entitas BarangMasuk menjadi dictionary JSON-ready."""
        tglStr = (
            self._tanggalDiterima.isoformat()
            if isinstance(self._tanggalDiterima, (date, datetime))
            else (str(self._tanggalDiterima) if self._tanggalDiterima else "")
        )
        waktuTambahStr = (
            self._waktuDitambahkan.isoformat()
            if isinstance(self._waktuDitambahkan, (datetime, date))
            else (str(self._waktuDitambahkan) if self._waktuDitambahkan else None)
        )
        waktuUbahStr = (
            self._waktuDiubah.isoformat()
            if isinstance(self._waktuDiubah, (datetime, date))
            else (str(self._waktuDiubah) if self._waktuDiubah else None)
        )

        return {
            "idBarang": self._idBarang,
            "tanggalDiterima": tglStr,
            "namaBarang": self._namaBarang,
            "kategori": self._kategori,
            "jumlah": self._jumlah,
            "satuan": self._satuan,
            "pemasok": self._pemasok,
            "catatan": self._catatan,
            "foto": self._foto,
            "penambah": self._penambah,
            "namaPenambah": self.namaPenambah,
            "waktuDitambahkan": waktuTambahStr,
            "pengubah": self._pengubah,
            "namaPengubah": self._namaPengubah,
            "waktuDiubah": waktuUbahStr,
        }

    @classmethod
    def _fromRow(cls, row: Mapping[str, Any]) -> "BarangMasuk":
        """Bangun objek BarangMasuk dari baris hasil query PostgreSQL."""
        return cls(
            idBarang=row.get("id_barang"),
            tanggalDiterima=row.get("tanggal_diterima"),
            namaBarang=row.get("nama_barang", ""),
            kategori=row.get("kategori", ""),
            jumlah=int(row.get("jumlah", 1)),
            satuan=row.get("satuan", ""),
            pemasok=row.get("pemasok", ""),
            catatan=row.get("catatan"),
            foto=row.get("foto", ""),
            penambah=row.get("penambah"),
            waktuDitambahkan=row.get("waktu_ditambahkan"),
            pengubah=row.get("pengubah"),
            waktuDiubah=row.get("waktu_diubah"),
            namaPenambah=row.get("nama_penambah"),
            namaPengubah=row.get("nama_pengubah"),
            waktuServer=row.get("waktu_server"),
        )

    @staticmethod
    def _formatBarisRiwayat(row: Mapping[str, Any]) -> dict[str, Any]:
        """Format satu baris dari view `v_riwayat_barang` ke dictionary JSON."""
        tgl = row.get("tanggal_diterima")
        wTambah = row.get("waktu_ditambahkan")
        wUbah = row.get("waktu_diubah")
        jumlah = int(row.get("jumlah", 0))
        satuan = str(row.get("satuan", ""))

        return {
            "idBarang": row.get("id_barang"),
            "tanggalDiterima": tgl.isoformat()
            if isinstance(tgl, (date, datetime))
            else str(tgl or ""),
            "namaBarang": row.get("nama_barang", ""),
            "kategori": row.get("kategori", ""),
            "jumlah": jumlah,
            "satuan": satuan,
            "jumlahSatuan": f"{jumlah} {satuan}".strip(),
            "pemasok": row.get("pemasok", ""),
            "catatan": row.get("catatan"),
            "foto": row.get("foto", ""),
            "namaPenambah": row.get("nama_penambah") or "Akun Terhapus",
            "waktuDitambahkan": wTambah.isoformat()
            if isinstance(wTambah, (datetime, date))
            else (str(wTambah) if wTambah else None),
            "namaPengubah": row.get("nama_pengubah"),
            "waktuDiubah": wUbah.isoformat()
            if isinstance(wUbah, (datetime, date))
            else (str(wUbah) if wUbah else None),
        }

    # ------------------------------------------------------------------
    # Metode query raw SQL exact camelCase sesuai Class & Sequence Diagram
    # ------------------------------------------------------------------
    @classmethod
    def simpanBarang(
        cls,
        tanggalDiterima: date,
        namaBarang: str,
        kategori: str,
        jumlah: int,
        satuan: str,
        pemasok: str,
        catatan: Optional[str],
        foto: str,
        penambah: str,
    ) -> "BarangMasuk":
        """UC-03: Simpan data penerimaan barang masuk baru ke tabel `barang_masuk`."""
        engine = cls._getEngine()
        with engine.begin() as conn:
            conn.execute(text("LOCK TABLE barang_masuk IN EXCLUSIVE MODE"))
            nextRow = (
                conn.execute(
                    text(
                        """
                        SELECT COALESCE(
                            MAX(CAST(SUBSTRING(id_barang FROM 4) AS INTEGER)), 0
                        ) + 1 AS next_num
                        FROM barang_masuk
                        WHERE id_barang ~ '^BRG[0-9]+$'
                        """
                    )
                )
                .mappings()
                .first()
            )
            nextNum = int((nextRow or {}).get("next_num", 1))
            idBaru = f"BRG{nextNum:03d}"

            conn.execute(
                text(
                    """
                    INSERT INTO barang_masuk (
                        id_barang,
                        tanggal_diterima,
                        nama_barang,
                        kategori,
                        jumlah,
                        satuan,
                        pemasok,
                        catatan,
                        foto,
                        penambah
                    )
                    VALUES (
                        :id_barang,
                        :tanggal_diterima,
                        :nama_barang,
                        :kategori,
                        :jumlah,
                        :satuan,
                        :pemasok,
                        :catatan,
                        :foto,
                        :penambah
                    )
                    """
                ),
                {
                    "id_barang": idBaru,
                    "tanggal_diterima": tanggalDiterima,
                    "nama_barang": namaBarang,
                    "kategori": kategori,
                    "jumlah": jumlah,
                    "satuan": satuan,
                    "pemasok": pemasok,
                    "catatan": catatan,
                    "foto": foto,
                    "penambah": penambah,
                },
            )

            fetched = (
                conn.execute(
                    text(cls._SELECT_BARANG_JOIN + " WHERE b.id_barang = :id_barang"),
                    {"id_barang": idBaru},
                )
                .mappings()
                .first()
            )
            if fetched is None:
                raise RuntimeError("Gagal mengambil data barang yang baru disimpan.")
            return cls._fromRow(dict(fetched))

    @classmethod
    def ambilDataBarang(cls, idBarang: str) -> Optional["BarangMasuk"]:
        """UC-05 & UC-06: Ambil detail 1 barang berdasarkan `idBarang`."""
        row = cls._fetchOne(
            cls._SELECT_BARANG_JOIN + " WHERE b.id_barang = :id_barang",
            {"id_barang": idBarang},
        )
        return cls._fromRow(row) if row is not None else None

    @classmethod
    def ambilDaftarBarang(
        cls, nomorHalaman: int = 1, batasPerHalaman: int = 20
    ) -> tuple[list["BarangMasuk"], int]:
        """UC-05: Ambil daftar barang dengan pagination maksimal 20 data/halaman."""
        return cls.cariBarang(
            nomorHalaman=nomorHalaman, batasPerHalaman=batasPerHalaman
        )

    @classmethod
    def ambilSemuaBarang(cls) -> list["BarangMasuk"]:
        """UC-08: Ambil SELURUH data barang masuk dari `v_riwayat_barang` untuk ekspor Excel."""
        rows = cls._fetchAll(
            """
            SELECT
                id_barang,
                tanggal_diterima,
                nama_barang,
                kategori,
                jumlah,
                satuan,
                pemasok,
                catatan,
                foto,
                nama_penambah,
                waktu_ditambahkan,
                nama_pengubah,
                waktu_diubah
            FROM v_riwayat_barang
            ORDER BY tanggal_diterima DESC, waktu_ditambahkan DESC, id_barang DESC
            """
        )
        return [cls._fromRow(r) for r in rows]

    @overload
    @classmethod
    def cariBarang(
        cls,
        tanggal: date,
        *,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> tuple[list["BarangMasuk"], int]: ...

    @overload
    @classmethod
    def cariBarang(
        cls,
        kataKunci: Optional[str] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[date] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> tuple[list["BarangMasuk"], int]: ...

    @classmethod
    def cariBarang(
        cls,
        kataKunci: Optional[str | date] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[date] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> tuple[list["BarangMasuk"], int]:
        """UC-05 & UC-05 A1: Cari dan filter data barang masuk.

        Mendukung 2 signature UML:
        1. `cariBarang(kataKunci, kategori, tanggal)` untuk Halaman Data Barang
        2. `cariBarang(tanggal)` atau `cariBarang(tanggal=...)` untuk Beranda
        """
        if isinstance(kataKunci, date) and kategori is None and tanggal is None:
            tanggal = kataKunci
            kataKunci = None

        if isinstance(tanggal, datetime):
            tanggal = tanggal.date()

        conditions: list[str] = []
        params: dict[str, Any] = {}

        if isinstance(kataKunci, str) and kataKunci.strip():
            conditions.append(
                "(b.nama_barang ILIKE :pola OR b.pemasok ILIKE :pola)"
            )
            params["pola"] = f"%{kataKunci.strip()}%"

        if kategori and kategori.strip() and kategori.strip().lower() != "semua":
            kat = kategori.strip()
            if kat.lower() == "dan lainnya":
                conditions.append("b.kategori NOT IN ('Belanjaan', 'Paket')")
            else:
                conditions.append("b.kategori = :kategori")
                params["kategori"] = kat

        if tanggal is not None:
            conditions.append("b.tanggal_diterima = :tanggal")
            params["tanggal"] = tanggal

        whereClause = (" WHERE " + " AND ".join(conditions)) if conditions else ""

        countRow = cls._fetchOne(
            f"SELECT COUNT(*) AS total FROM barang_masuk b{whereClause}",
            params,
        )
        jumlahData = int((countRow or {}).get("total", 0))

        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        offset = (halamanAman - 1) * batasAman

        query = (
            cls._SELECT_BARANG_JOIN
            + whereClause
            + " ORDER BY b.tanggal_diterima DESC, b.waktu_ditambahkan DESC, b.id_barang DESC"
            + " LIMIT :limit OFFSET :offset"
        )
        rows = cls._fetchAll(
            query,
            {**params, "limit": batasAman, "offset": offset},
        )
        return [cls._fromRow(r) for r in rows], jumlahData

    @classmethod
    def simpanPerubahan(
        cls,
        idBarang: str,
        namaBarang: str,
        kategori: str,
        jumlah: int,
        satuan: str,
        pemasok: str,
        catatan: Optional[str],
        foto: str,
        pengubah: str,
        tanggalDiterima: Optional[date] = None,
    ) -> Optional["BarangMasuk"]:
        """UC-06: Perbarui data barang masuk sesuai urutan 9 parameter PDF Class Diagram + opsional `tanggalDiterima`.

        Jika `tanggalDiterima` bernilai `None`, nilai kolom `tanggal_diterima` lama dipertahankan.
        Kolom `waktu_ditambahkan` dan `penambah` tidak pernah diubah.
        """
        params: dict[str, Any] = {
            "id_barang": idBarang,
            "nama_barang": namaBarang,
            "kategori": kategori,
            "jumlah": jumlah,
            "satuan": satuan,
            "pemasok": pemasok,
            "catatan": catatan,
            "foto": foto,
            "pengubah": pengubah,
        }
        if tanggalDiterima is not None:
            params["tanggal_diterima"] = tanggalDiterima
            sql = """
                UPDATE barang_masuk
                SET tanggal_diterima = :tanggal_diterima,
                    nama_barang = :nama_barang,
                    kategori = :kategori,
                    jumlah = :jumlah,
                    satuan = :satuan,
                    pemasok = :pemasok,
                    catatan = :catatan,
                    foto = :foto,
                    pengubah = :pengubah,
                    waktu_diubah = CURRENT_TIMESTAMP
                WHERE id_barang = :id_barang
            """
        else:
            sql = """
                UPDATE barang_masuk
                SET nama_barang = :nama_barang,
                    kategori = :kategori,
                    jumlah = :jumlah,
                    satuan = :satuan,
                    pemasok = :pemasok,
                    catatan = :catatan,
                    foto = :foto,
                    pengubah = :pengubah,
                    waktu_diubah = CURRENT_TIMESTAMP
                WHERE id_barang = :id_barang
            """
        affected = cls._execute(sql, params)
        if affected == 0:
            return None
        return cls.ambilDataBarang(idBarang)

    @classmethod
    def hapusBarang(cls, idBarang: str) -> bool:
        """UC-07: Hapus satu baris data barang masuk secara permanen."""
        affected = cls._execute(
            "DELETE FROM barang_masuk WHERE id_barang = :id_barang",
            {"id_barang": idBarang},
        )
        return affected > 0

    @classmethod
    def ambilRiwayat(
        cls, nomorHalaman: int = 1, batasPerHalaman: int = 20
    ) -> tuple[list[dict[str, Any]], int]:
        """UC-09 A1: Ambil seluruh riwayat aktivitas dari view `v_riwayat_barang`."""
        return cls.cariRiwayat(
            nomorHalaman=nomorHalaman, batasPerHalaman=batasPerHalaman
        )

    @classmethod
    def cariRiwayat(
        cls,
        tanggalAwal: Optional[date] = None,
        tanggalAkhir: Optional[date] = None,
        nomorHalaman: int = 1,
        batasPerHalaman: int = 20,
    ) -> tuple[list[dict[str, Any]], int]:
        """UC-09: Ambil riwayat aktivitas read-only dari `v_riwayat_barang` dengan filter rentang tanggal."""
        conditions: list[str] = []
        params: dict[str, Any] = {}

        if tanggalAwal is not None:
            conditions.append("tanggal_diterima >= :tanggal_awal")
            params["tanggal_awal"] = tanggalAwal
        if tanggalAkhir is not None:
            conditions.append("tanggal_diterima <= :tanggal_akhir")
            params["tanggal_akhir"] = tanggalAkhir

        whereClause = (" WHERE " + " AND ".join(conditions)) if conditions else ""

        countRow = cls._fetchOne(
            f"SELECT COUNT(*) AS total FROM v_riwayat_barang{whereClause}",
            params,
        )
        jumlahData = int((countRow or {}).get("total", 0))

        halamanAman = max(1, int(nomorHalaman))
        batasAman = min(20, max(1, int(batasPerHalaman)))
        offset = (halamanAman - 1) * batasAman

        rows = cls._fetchAll(
            f"""
            SELECT
                id_barang,
                tanggal_diterima,
                nama_barang,
                kategori,
                jumlah,
                satuan,
                pemasok,
                catatan,
                foto,
                nama_penambah,
                waktu_ditambahkan,
                nama_pengubah,
                waktu_diubah
            FROM v_riwayat_barang
            {whereClause}
            ORDER BY tanggal_diterima DESC, waktu_ditambahkan DESC, id_barang DESC
            LIMIT :limit OFFSET :offset
            """,
            {**params, "limit": batasAman, "offset": offset},
        )
        return [cls._formatBarisRiwayat(r) for r in rows], jumlahData
