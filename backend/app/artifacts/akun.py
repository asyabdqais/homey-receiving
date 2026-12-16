"""Entitas Akun beserta subkelas polimorfik Administrator dan Karyawan."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING, Any, Mapping, Optional

from sqlalchemy import text

from app.artifacts.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.artifacts.barang_masuk import BarangMasuk


class Akun(BaseEntity):
    """<<entity>> Akun yang merepresentasikan tabel `akun` di PostgreSQL.

    Menerapkan enkapsulasi atribut protected (`_prefix`) dengan `@property`
    serta menjadi kelas induk bagi `Administrator` dan `Karyawan`.
    """

    def __init__(
        self,
        id_akun: Optional[str] = None,
        nama_lengkap: str = "",
        nama_pengguna: str = "",
        kata_sandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "karyawan",
        is_active: bool = True,
        tanggal_dibuat: Optional[datetime] = None,
    ) -> None:
        self._id_akun: Optional[str] = id_akun
        self._nama_lengkap: str = nama_lengkap
        self._nama_pengguna: str = nama_pengguna
        self._kata_sandi: Optional[str] = kata_sandi
        self._email: Optional[str] = email
        self._peran: str = peran
        self._is_active: bool = bool(is_active)
        self._tanggal_dibuat: Optional[datetime] = tanggal_dibuat

    @classmethod
    def nama_tabel(cls) -> str:
        return "akun"

    @property
    def id_entitas(self) -> Optional[str]:
        return self._id_akun

    @property
    def id_akun(self) -> Optional[str]:
        return self._id_akun

    @property
    def nama_lengkap(self) -> str:
        return self._nama_lengkap

    @property
    def nama_pengguna(self) -> str:
        return self._nama_pengguna

    @property
    def email(self) -> Optional[str]:
        return self._email

    @property
    def peran(self) -> str:
        return self._peran

    @property
    def is_active(self) -> bool:
        return self._is_active

    @property
    def tanggal_dibuat(self) -> Optional[datetime]:
        return self._tanggal_dibuat

    def to_dict(self) -> dict[str, Any]:
        """Serialisasi data akun tanpa pernah membocorkan `_kata_sandi`."""
        tgl: Optional[str]
        if isinstance(self._tanggal_dibuat, (datetime, date)):
            tgl = self._tanggal_dibuat.isoformat()
        elif self._tanggal_dibuat is not None:
            tgl = str(self._tanggal_dibuat)
        else:
            tgl = None

        return {
            "id_akun": self._id_akun,
            "nama_lengkap": self._nama_lengkap,
            "nama_pengguna": self._nama_pengguna,
            "email": self._email,
            "peran": self._peran,
            "is_active": self._is_active,
            "tanggal_dibuat": tgl,
        }

    # ------------------------------------------------------------------
    # Kontrak polimorfisme hak akses (di-override Administrator & Karyawan)
    # ------------------------------------------------------------------
    def boleh_ubah_barang(
        self,
        barang: "BarangMasuk",
        waktu_sekarang: Optional[datetime] = None,
    ) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def boleh_hapus_barang(self, barang: "BarangMasuk") -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def boleh_kelola_akun(self) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def boleh_ekspor_laporan(self) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    @classmethod
    def from_row(cls, row: Mapping[str, Any]) -> "Akun":
        """Instansiasi polimorfik ke subkelas `Administrator` atau `Karyawan`."""
        peran = str(row.get("peran", "karyawan")).strip().lower()
        target_cls: type[Akun] = (
            Administrator if peran == "administrator" else Karyawan
        )
        return target_cls(
            id_akun=row.get("id_akun"),
            nama_lengkap=row.get("nama_lengkap", ""),
            nama_pengguna=row.get("nama_pengguna", ""),
            kata_sandi=None,
            email=row.get("email"),
            peran=peran,
            is_active=bool(row.get("is_active", True)),
            tanggal_dibuat=row.get("tanggal_dibuat"),
        )

    # ------------------------------------------------------------------
    # Metode query raw SQL sesuai Class Diagram & Sequence Diagram
    # ------------------------------------------------------------------
    @classmethod
    def validasi(cls, nama_pengguna: str, kata_sandi: str) -> Optional["Akun"]:
        """UC-01: Validasi login case-sensitive memakai pgcrypto crypt() & is_active=TRUE."""
        row = cls._fetch_one(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE nama_pengguna = :nama_pengguna
              AND kata_sandi = crypt(:kata_sandi, kata_sandi)
              AND is_active = TRUE
            """,
            {"nama_pengguna": nama_pengguna, "kata_sandi": kata_sandi},
        )
        return cls.from_row(row) if row is not None else None

    @classmethod
    def ambil_daftar_akun(cls) -> list["Akun"]:
        """UC-02: Ambil daftar seluruh akun aktif (administrator di baris teratas)."""
        rows = cls._fetch_all(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE is_active = TRUE
            ORDER BY
                CASE WHEN peran = 'administrator' THEN 0 ELSE 1 END,
                tanggal_dibuat ASC,
                id_akun ASC
            """
        )
        return [cls.from_row(r) for r in rows]

    @classmethod
    def ambil_data_akun(cls, id_akun: str) -> Optional["Akun"]:
        """Ambil satu akun aktif berdasarkan `id_akun`."""
        row = cls._fetch_one(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE id_akun = :id_akun
              AND is_active = TRUE
            """,
            {"id_akun": id_akun},
        )
        return cls.from_row(row) if row is not None else None

    @classmethod
    def cek_nama_pengguna(
        cls, nama_pengguna: str, id_akun: Optional[str] = None
    ) -> bool:
        """UC-02: Periksa ketersediaan `nama_pengguna` (True = tersedia, False = sudah dipakai).

        Memeriksa seluruh baris tabel `akun` (termasuk nonaktif) agar konsisten
        dengan constraint UNIQUE pada kolom `akun.nama_pengguna` di PostgreSQL.
        """
        if id_akun:
            row = cls._fetch_one(
                """
                SELECT COUNT(*) AS jumlah
                FROM akun
                WHERE nama_pengguna = :nama_pengguna
                  AND id_akun <> :id_akun
                """,
                {"nama_pengguna": nama_pengguna, "id_akun": id_akun},
            )
        else:
            row = cls._fetch_one(
                """
                SELECT COUNT(*) AS jumlah
                FROM akun
                WHERE nama_pengguna = :nama_pengguna
                """,
                {"nama_pengguna": nama_pengguna},
            )
        jumlah = int((row or {}).get("jumlah", 0))
        return jumlah == 0

    @classmethod
    def cek_email(cls, email: str) -> bool:
        """UC-04: Periksa apakah email terdaftar pada akun administrator aktif."""
        row = cls._fetch_one(
            """
            SELECT id_akun
            FROM akun
            WHERE LOWER(TRIM(email)) = LOWER(TRIM(:email))
              AND peran = 'administrator'
              AND is_active = TRUE
            """,
            {"email": email},
        )
        return row is not None

    @classmethod
    def simpan_akun_baru(
        cls,
        nama_lengkap: str,
        nama_pengguna: str,
        kata_sandi: str,
        peran: str = "karyawan",
    ) -> "Akun":
        """UC-02: Simpan akun karyawan baru dengan hash bcrypt pgcrypto."""
        engine = cls._get_engine()
        with engine.begin() as conn:
            conn.execute(text("LOCK TABLE akun IN EXCLUSIVE MODE"))
            next_row = (
                conn.execute(
                    text(
                        """
                        SELECT COALESCE(
                            MAX(CAST(SUBSTRING(id_akun FROM 4) AS INTEGER)), 0
                        ) + 1 AS next_num
                        FROM akun
                        WHERE id_akun ~ '^AKN[0-9]+$'
                        """
                    )
                )
                .mappings()
                .first()
            )
            next_num = int((next_row or {}).get("next_num", 1))
            id_baru = f"AKN{next_num:03d}"

            inserted = (
                conn.execute(
                    text(
                        """
                        INSERT INTO akun (
                            id_akun, nama_lengkap, nama_pengguna, kata_sandi, email, peran, is_active
                        )
                        VALUES (
                            :id_akun,
                            :nama_lengkap,
                            :nama_pengguna,
                            crypt(:kata_sandi, gen_salt('bf')),
                            NULL,
                            :peran,
                            TRUE
                        )
                        RETURNING id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
                        """
                    ),
                    {
                        "id_akun": id_baru,
                        "nama_lengkap": nama_lengkap,
                        "nama_pengguna": nama_pengguna,
                        "kata_sandi": kata_sandi,
                        "peran": "karyawan" if peran != "karyawan" else peran,
                    },
                )
                .mappings()
                .first()
            )
            if inserted is None:
                raise RuntimeError("Gagal menyimpan akun baru ke database.")
            return cls.from_row(dict(inserted))

    @classmethod
    def simpan_perubahan(
        cls, id_akun: str, nama_lengkap: str, nama_pengguna: str
    ) -> Optional["Akun"]:
        """UC-02: Perbarui nama lengkap dan nama pengguna akun karyawan aktif."""
        row = cls._execute_returning(
            """
            UPDATE akun
            SET nama_lengkap = :nama_lengkap,
                nama_pengguna = :nama_pengguna
            WHERE id_akun = :id_akun
              AND peran <> 'administrator'
              AND is_active = TRUE
            RETURNING id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            """,
            {
                "id_akun": id_akun,
                "nama_lengkap": nama_lengkap,
                "nama_pengguna": nama_pengguna,
            },
        )
        return cls.from_row(row) if row is not None else None

    @classmethod
    def simpan_kata_sandi(cls, id_akun: str, kata_sandi: str) -> bool:
        """UC-02: Ganti kata sandi akun karyawan aktif memakai pgcrypto crypt()."""
        affected = cls._execute(
            """
            UPDATE akun
            SET kata_sandi = crypt(:kata_sandi, gen_salt('bf'))
            WHERE id_akun = :id_akun
              AND peran <> 'administrator'
              AND is_active = TRUE
            """,
            {"id_akun": id_akun, "kata_sandi": kata_sandi},
        )
        return affected > 0

    @classmethod
    def hapus_akun(cls, id_akun: str) -> bool:
        """UC-02: Soft delete akun karyawan (is_active = FALSE), tolak administrator."""
        affected = cls._execute(
            """
            UPDATE akun
            SET is_active = FALSE
            WHERE id_akun = :id_akun
              AND peran <> 'administrator'
              AND is_active = TRUE
            """,
            {"id_akun": id_akun},
        )
        return affected > 0


class Administrator(Akun):
    """Subkelas konkret Akun untuk peran `administrator`."""

    def __init__(
        self,
        id_akun: Optional[str] = None,
        nama_lengkap: str = "",
        nama_pengguna: str = "",
        kata_sandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "administrator",
        is_active: bool = True,
        tanggal_dibuat: Optional[datetime] = None,
    ) -> None:
        super().__init__(
            id_akun=id_akun,
            nama_lengkap=nama_lengkap,
            nama_pengguna=nama_pengguna,
            kata_sandi=kata_sandi,
            email=email,
            peran="administrator",
            is_active=is_active,
            tanggal_dibuat=tanggal_dibuat,
        )

    def boleh_ubah_barang(
        self,
        barang: "BarangMasuk",
        waktu_sekarang: Optional[datetime] = None,
    ) -> bool:
        """Administrator dapat mengubah seluruh data barang tanpa batas waktu."""
        return True

    def boleh_hapus_barang(self, barang: "BarangMasuk") -> bool:
        """Administrator dapat menghapus seluruh data barang."""
        return True

    def boleh_kelola_akun(self) -> bool:
        return True

    def boleh_ekspor_laporan(self) -> bool:
        return True


class Karyawan(Akun):
    """Subkelas konkret Akun untuk peran `karyawan`."""

    def __init__(
        self,
        id_akun: Optional[str] = None,
        nama_lengkap: str = "",
        nama_pengguna: str = "",
        kata_sandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "karyawan",
        is_active: bool = True,
        tanggal_dibuat: Optional[datetime] = None,
    ) -> None:
        super().__init__(
            id_akun=id_akun,
            nama_lengkap=nama_lengkap,
            nama_pengguna=nama_pengguna,
            kata_sandi=kata_sandi,
            email=email,
            peran="karyawan",
            is_active=is_active,
            tanggal_dibuat=tanggal_dibuat,
        )

    def boleh_ubah_barang(
        self,
        barang: "BarangMasuk",
        waktu_sekarang: Optional[datetime] = None,
    ) -> bool:
        """Karyawan hanya boleh mengubah barang miliknya sendiri dalam <= 15 menit."""
        if not self._id_akun or barang.penambah != self._id_akun:
            return False
        return barang.masih_dalam_batas_waktu(
            batas_menit=15, waktu_sekarang=waktu_sekarang
        )

    def boleh_hapus_barang(self, barang: "BarangMasuk") -> bool:
        """Karyawan hanya boleh menghapus barang yang ditambahkan dirinya sendiri."""
        return bool(self._id_akun and barang.penambah == self._id_akun)

    def boleh_kelola_akun(self) -> bool:
        return False

    def boleh_ekspor_laporan(self) -> bool:
        return False
