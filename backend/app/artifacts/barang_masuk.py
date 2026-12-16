"""Entitas BarangMasuk (<<entity>>) untuk tabel `barang_masuk` dan `v_riwayat_barang`."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Mapping, Optional

from sqlalchemy import text

from app.artifacts.base_entity import BaseEntity


class BarangMasuk(BaseEntity):
    """<<entity>> BarangMasuk yang merepresentasikan tabel `barang_masuk` di PostgreSQL.

    Seluruh atribut bersifat protected (`_prefix`) dan diakses melalui `@property`
    serta metode resmi kelas sesuai prinsip enkapsulasi OOP.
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
        id_barang: Optional[str] = None,
        tanggal_diterima: Optional[date] = None,
        nama_barang: str = "",
        kategori: str = "",
        jumlah: int = 1,
        satuan: str = "",
        pemasok: str = "",
        catatan: Optional[str] = None,
        foto: str = "",
        penambah: Optional[str] = None,
        waktu_ditambahkan: Optional[datetime] = None,
        pengubah: Optional[str] = None,
        waktu_diubah: Optional[datetime] = None,
        nama_penambah: Optional[str] = None,
        nama_pengubah: Optional[str] = None,
        waktu_server: Optional[datetime] = None,
    ) -> None:
        self._id_barang: Optional[str] = id_barang
        self._tanggal_diterima: Optional[date] = tanggal_diterima
        self._nama_barang: str = nama_barang
        self._kategori: str = kategori
        self._jumlah: int = int(jumlah)
        self._satuan: str = satuan
        self._pemasok: str = pemasok
        self._catatan: Optional[str] = catatan
        self._foto: str = foto
        self._penambah: Optional[str] = penambah
        self._waktu_ditambahkan: Optional[datetime] = waktu_ditambahkan
        self._pengubah: Optional[str] = pengubah
        self._waktu_diubah: Optional[datetime] = waktu_diubah
        self._nama_penambah: Optional[str] = nama_penambah
        self._nama_pengubah: Optional[str] = nama_pengubah
        self._waktu_server: Optional[datetime] = waktu_server

    @classmethod
    def nama_tabel(cls) -> str:
        return "barang_masuk"

    @property
    def id_entitas(self) -> Optional[str]:
        return self._id_barang

    @property
    def id_barang(self) -> Optional[str]:
        return self._id_barang

    @property
    def tanggal_diterima(self) -> Optional[date]:
        return self._tanggal_diterima

    @property
    def nama_barang(self) -> str:
        return self._nama_barang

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
    def waktu_ditambahkan(self) -> Optional[datetime]:
        return self._waktu_ditambahkan

    @property
    def pengubah(self) -> Optional[str]:
        return self._pengubah

    @property
    def waktu_diubah(self) -> Optional[datetime]:
        return self._waktu_diubah

    @property
    def nama_penambah(self) -> str:
        return self._nama_penambah or "Akun Terhapus"

    @property
    def nama_pengubah(self) -> Optional[str]:
        return self._nama_pengubah

    @property
    def waktu_server(self) -> Optional[datetime]:
        return self._waktu_server

    def masih_dalam_batas_waktu(
        self,
        batas_menit: int = 15,
        waktu_sekarang: Optional[datetime] = None,
    ) -> bool:
        """Periksa apakah usia data sejak `waktu_ditambahkan` belum melewati `batas_menit`."""
        if self._waktu_ditambahkan is None:
            return False

        acuan = waktu_sekarang or self._waktu_server
        if acuan is None:
            if self._waktu_ditambahkan.tzinfo is not None:
                acuan = datetime.now(self._waktu_ditambahkan.tzinfo)
            else:
                acuan = datetime.now()

        # Samakan naive/aware jika salah satu memiliki tzinfo
        waktu_awal = self._waktu_ditambahkan
        if acuan.tzinfo is not None and waktu_awal.tzinfo is None:
            acuan = acuan.replace(tzinfo=None)
        elif acuan.tzinfo is None and waktu_awal.tzinfo is not None:
            waktu_awal = waktu_awal.replace(tzinfo=None)

        selisih = acuan - waktu_awal
        return selisih <= timedelta(minutes=batas_menit)

    def to_dict(self) -> dict[str, Any]:
        """Serialisasi entitas BarangMasuk menjadi dictionary JSON-ready."""
        tgl_str = (
            self._tanggal_diterima.isoformat()
            if isinstance(self._tanggal_diterima, (date, datetime))
            else (str(self._tanggal_diterima) if self._tanggal_diterima else "")
        )
        waktu_tambah_str = (
            self._waktu_ditambahkan.isoformat()
            if isinstance(self._waktu_ditambahkan, (datetime, date))
            else (str(self._waktu_ditambahkan) if self._waktu_ditambahkan else None)
        )
        waktu_ubah_str = (
            self._waktu_diubah.isoformat()
            if isinstance(self._waktu_diubah, (datetime, date))
            else (str(self._waktu_diubah) if self._waktu_diubah else None)
        )

        return {
            "id_barang": self._id_barang,
            "tanggal_diterima": tgl_str,
            "nama_barang": self._nama_barang,
            "kategori": self._kategori,
            "jumlah": self._jumlah,
            "satuan": self._satuan,
            "pemasok": self._pemasok,
            "catatan": self._catatan,
            "foto": self._foto,
            "penambah": self._penambah,
            "nama_penambah": self.nama_penambah,
            "waktu_ditambahkan": waktu_tambah_str,
            "pengubah": self._pengubah,
            "nama_pengubah": self._nama_pengubah,
            "waktu_diubah": waktu_ubah_str,
        }

    @classmethod
    def from_row(cls, row: Mapping[str, Any]) -> "BarangMasuk":
        """Bangun objek BarangMasuk dari baris hasil query PostgreSQL."""
        return cls(
            id_barang=row.get("id_barang"),
            tanggal_diterima=row.get("tanggal_diterima"),
            nama_barang=row.get("nama_barang", ""),
            kategori=row.get("kategori", ""),
            jumlah=int(row.get("jumlah", 1)),
            satuan=row.get("satuan", ""),
            pemasok=row.get("pemasok", ""),
            catatan=row.get("catatan"),
            foto=row.get("foto", ""),
            penambah=row.get("penambah"),
            waktu_ditambahkan=row.get("waktu_ditambahkan"),
            pengubah=row.get("pengubah"),
            waktu_diubah=row.get("waktu_diubah"),
            nama_penambah=row.get("nama_penambah"),
            nama_pengubah=row.get("nama_pengubah"),
            waktu_server=row.get("waktu_server"),
        )

    @staticmethod
    def _format_baris_riwayat(row: Mapping[str, Any]) -> dict[str, Any]:
        """Format satu baris dari view `v_riwayat_barang` ke dictionary JSON."""
        tgl = row.get("tanggal_diterima")
        w_tambah = row.get("waktu_ditambahkan")
        w_ubah = row.get("waktu_diubah")
        jumlah = int(row.get("jumlah", 0))
        satuan = str(row.get("satuan", ""))

        return {
            "id_barang": row.get("id_barang"),
            "tanggal_diterima": tgl.isoformat()
            if isinstance(tgl, (date, datetime))
            else str(tgl or ""),
            "nama_barang": row.get("nama_barang", ""),
            "kategori": row.get("kategori", ""),
            "jumlah": jumlah,
            "satuan": satuan,
            "jumlah_satuan": f"{jumlah} {satuan}".strip(),
            "pemasok": row.get("pemasok", ""),
            "catatan": row.get("catatan"),
            "foto": row.get("foto", ""),
            "nama_penambah": row.get("nama_penambah") or "Akun Terhapus",
            "waktu_ditambahkan": w_tambah.isoformat()
            if isinstance(w_tambah, (datetime, date))
            else (str(w_tambah) if w_tambah else None),
            "nama_pengubah": row.get("nama_pengubah"),
            "waktu_diubah": w_ubah.isoformat()
            if isinstance(w_ubah, (datetime, date))
            else (str(w_ubah) if w_ubah else None),
        }

    # ------------------------------------------------------------------
    # Metode query raw SQL sesuai Class Diagram & Sequence Diagram
    # ------------------------------------------------------------------
    @classmethod
    def simpan_barang(
        cls,
        tanggal_diterima: date,
        nama_barang: str,
        kategori: str,
        jumlah: int,
        satuan: str,
        pemasok: str,
        catatan: Optional[str],
        foto: str,
        penambah: str,
    ) -> "BarangMasuk":
        """UC-03: Simpan data penerimaan barang masuk baru ke tabel `barang_masuk`."""
        engine = cls._get_engine()
        with engine.begin() as conn:
            conn.execute(text("LOCK TABLE barang_masuk IN EXCLUSIVE MODE"))
            next_row = (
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
            next_num = int((next_row or {}).get("next_num", 1))
            id_baru = f"BRG{next_num:03d}"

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
                    "id_barang": id_baru,
                    "tanggal_diterima": tanggal_diterima,
                    "nama_barang": nama_barang,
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
                    {"id_barang": id_baru},
                )
                .mappings()
                .first()
            )
            if fetched is None:
                raise RuntimeError("Gagal mengambil data barang yang baru disimpan.")
            return cls.from_row(dict(fetched))

    @classmethod
    def ambil_data_barang(cls, id_barang: str) -> Optional["BarangMasuk"]:
        """UC-05 & UC-06: Ambil detail 1 barang berdasarkan `id_barang`."""
        row = cls._fetch_one(
            cls._SELECT_BARANG_JOIN + " WHERE b.id_barang = :id_barang",
            {"id_barang": id_barang},
        )
        return cls.from_row(row) if row is not None else None

    @classmethod
    def ambil_daftar_barang(
        cls, page: int = 1, limit: int = 20
    ) -> tuple[list["BarangMasuk"], int]:
        """UC-05: Ambil daftar barang dengan pagination maksimal 20 data/halaman."""
        return cls.cari_barang(page=page, limit=limit)

    @classmethod
    def ambil_semua_barang(cls) -> list["BarangMasuk"]:
        """UC-08: Ambil SELURUH data barang masuk dari `v_riwayat_barang` untuk ekspor Excel."""
        rows = cls._fetch_all(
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
        return [cls.from_row(r) for r in rows]

    @classmethod
    def cari_barang(
        cls,
        kata_kunci: Optional[str] = None,
        kategori: Optional[str] = None,
        tanggal: Optional[date] = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list["BarangMasuk"], int]:
        """UC-05: Cari dan filter data barang berdasarkan nama/pemasok, kategori, dan tanggal."""
        conditions: list[str] = []
        params: dict[str, Any] = {}

        if kata_kunci and kata_kunci.strip():
            conditions.append(
                "(b.nama_barang ILIKE :pola OR b.pemasok ILIKE :pola)"
            )
            params["pola"] = f"%{kata_kunci.strip()}%"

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

        where_clause = (" WHERE " + " AND ".join(conditions)) if conditions else ""

        count_row = cls._fetch_one(
            f"SELECT COUNT(*) AS total FROM barang_masuk b{where_clause}",
            params,
        )
        total = int((count_row or {}).get("total", 0))

        safe_page = max(1, int(page))
        safe_limit = min(20, max(1, int(limit)))
        offset = (safe_page - 1) * safe_limit

        query = (
            cls._SELECT_BARANG_JOIN
            + where_clause
            + " ORDER BY b.tanggal_diterima DESC, b.waktu_ditambahkan DESC, b.id_barang DESC"
            + " LIMIT :limit OFFSET :offset"
        )
        rows = cls._fetch_all(
            query,
            {**params, "limit": safe_limit, "offset": offset},
        )
        return [cls.from_row(r) for r in rows], total

    @classmethod
    def cari_barang_per_tanggal(
        cls, tanggal: date, page: int = 1, limit: int = 20
    ) -> tuple[list["BarangMasuk"], int]:
        """UC-05 A1 (Beranda): Telusuri kartu barang berdasarkan tanggal tertentu."""
        return cls.cari_barang(tanggal=tanggal, page=page, limit=limit)

    @classmethod
    def simpan_perubahan(
        cls,
        id_barang: str,
        tanggal_diterima: date,
        nama_barang: str,
        kategori: str,
        jumlah: int,
        satuan: str,
        pemasok: str,
        catatan: Optional[str],
        foto: str,
        pengubah: str,
    ) -> Optional["BarangMasuk"]:
        """UC-06: Perbarui data barang masuk tanpa mengubah `waktu_ditambahkan` & `penambah`."""
        affected = cls._execute(
            """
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
            """,
            {
                "id_barang": id_barang,
                "tanggal_diterima": tanggal_diterima,
                "nama_barang": nama_barang,
                "kategori": kategori,
                "jumlah": jumlah,
                "satuan": satuan,
                "pemasok": pemasok,
                "catatan": catatan,
                "foto": foto,
                "pengubah": pengubah,
            },
        )
        if affected == 0:
            return None
        return cls.ambil_data_barang(id_barang)

    @classmethod
    def hapus_barang(cls, id_barang: str) -> bool:
        """UC-07: Hapus satu baris data barang masuk secara permanen."""
        affected = cls._execute(
            "DELETE FROM barang_masuk WHERE id_barang = :id_barang",
            {"id_barang": id_barang},
        )
        return affected > 0

    @classmethod
    def ambil_riwayat(
        cls, page: int = 1, limit: int = 20
    ) -> tuple[list[dict[str, Any]], int]:
        """UC-09 A1: Ambil seluruh riwayat aktivitas dari view `v_riwayat_barang`."""
        return cls.cari_riwayat(page=page, limit=limit)

    @classmethod
    def cari_riwayat(
        cls,
        tanggal_awal: Optional[date] = None,
        tanggal_akhir: Optional[date] = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], int]:
        """UC-09: Ambil riwayat aktivitas read-only dari `v_riwayat_barang` dengan filter rentang tanggal."""
        conditions: list[str] = []
        params: dict[str, Any] = {}

        if tanggal_awal is not None:
            conditions.append("tanggal_diterima >= :tanggal_awal")
            params["tanggal_awal"] = tanggal_awal
        if tanggal_akhir is not None:
            conditions.append("tanggal_diterima <= :tanggal_akhir")
            params["tanggal_akhir"] = tanggal_akhir

        where_clause = (" WHERE " + " AND ".join(conditions)) if conditions else ""

        count_row = cls._fetch_one(
            f"SELECT COUNT(*) AS total FROM v_riwayat_barang{where_clause}",
            params,
        )
        total = int((count_row or {}).get("total", 0))

        safe_page = max(1, int(page))
        safe_limit = min(20, max(1, int(limit)))
        offset = (safe_page - 1) * safe_limit

        rows = cls._fetch_all(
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
            {where_clause}
            ORDER BY tanggal_diterima DESC, waktu_ditambahkan DESC, id_barang DESC
            LIMIT :limit OFFSET :offset
            """,
            {**params, "limit": safe_limit, "offset": offset},
        )
        return [cls._format_baris_riwayat(r) for r in rows], total
