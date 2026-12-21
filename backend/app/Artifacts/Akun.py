"""Entitas Akun beserta subkelas polimorfik Administrator dan Karyawan (paket Artifacts)."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING, Any, Mapping, Optional, overload

from sqlalchemy import text

from app.Artifacts.BaseEntity import BaseEntity

if TYPE_CHECKING:
    from app.Artifacts.BarangMasuk import BarangMasuk


class Akun(BaseEntity):
    """<<entity>> Akun yang merepresentasikan tabel `akun` di PostgreSQL.

    Menerapkan enkapsulasi atribut protected (`_camelCase`) dengan `@property`
    sesuai Class Diagram serta menjadi kelas induk bagi `Administrator` dan `Karyawan`.
    Seluruh helper teknis (`_namaTabel`, `_idEntitas`, `_toDict`, `_fromRow`) bersifat protected (`_`).
    """

    def __init__(
        self,
        idAkun: Optional[str] = None,
        namaLengkap: str = "",
        namaPengguna: str = "",
        kataSandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "karyawan",
        tanggalDibuat: Optional[datetime] = None,
        isActive: bool = True,
    ) -> None:
        self._idAkun: Optional[str] = idAkun
        self._namaLengkap: str = namaLengkap
        self._namaPengguna: str = namaPengguna
        self._kataSandi: Optional[str] = kataSandi
        self._email: Optional[str] = email
        self._peran: str = peran
        self._tanggalDibuat: Optional[datetime] = tanggalDibuat
        self._isActive: bool = bool(isActive)

    @classmethod
    def _namaTabel(cls) -> str:
        return "akun"

    @property
    def _idEntitas(self) -> Optional[str]:
        return self._idAkun

    @property
    def idAkun(self) -> Optional[str]:
        return self._idAkun

    @property
    def namaLengkap(self) -> str:
        return self._namaLengkap

    @property
    def namaPengguna(self) -> str:
        return self._namaPengguna

    @property
    def email(self) -> Optional[str]:
        return self._email

    @property
    def peran(self) -> str:
        return self._peran

    @property
    def tanggalDibuat(self) -> Optional[datetime]:
        return self._tanggalDibuat

    @property
    def isActive(self) -> bool:
        return self._isActive

    def _toDict(self) -> dict[str, Any]:
        """Serialisasi data akun tanpa pernah membocorkan `_kataSandi`."""
        tgl: Optional[str]
        if isinstance(self._tanggalDibuat, (datetime, date)):
            tgl = self._tanggalDibuat.isoformat()
        elif self._tanggalDibuat is not None:
            tgl = str(self._tanggalDibuat)
        else:
            tgl = None

        return {
            "idAkun": self._idAkun,
            "namaLengkap": self._namaLengkap,
            "namaPengguna": self._namaPengguna,
            "email": self._email,
            "peran": self._peran,
            "isActive": self._isActive,
            "tanggalDibuat": tgl,
        }

    # ------------------------------------------------------------------
    # Kontrak polimorfisme hak akses (di-override Administrator & Karyawan)
    # ------------------------------------------------------------------
    def bolehUbahBarang(
        self,
        barang: "BarangMasuk",
        waktuSekarang: Optional[datetime] = None,
    ) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def bolehHapusBarang(self, barang: "BarangMasuk") -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def bolehKelolaAkun(self) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    def bolehEksporLaporan(self) -> bool:
        raise NotImplementedError(
            "Gunakan subkelas konkret Administrator atau Karyawan."
        )

    @classmethod
    def _fromRow(cls, row: Mapping[str, Any]) -> "Akun":
        """Instansiasi polimorfik ke subkelas `Administrator` atau `Karyawan`."""
        peran = str(row.get("peran", "karyawan")).strip().lower()
        targetCls: type[Akun] = (
            Administrator if peran == "administrator" else Karyawan
        )
        return targetCls(
            idAkun=row.get("id_akun"),
            namaLengkap=row.get("nama_lengkap", ""),
            namaPengguna=row.get("nama_pengguna", ""),
            kataSandi=None,
            email=row.get("email"),
            peran=peran,
            tanggalDibuat=row.get("tanggal_dibuat"),
            isActive=bool(row.get("is_active", True)),
        )

    # ------------------------------------------------------------------
    # Metode query raw SQL exact camelCase sesuai Class & Sequence Diagram
    # ------------------------------------------------------------------
    @classmethod
    def validasi(cls, namaPengguna: str, kataSandi: str) -> Optional["Akun"]:
        """UC-01: Validasi login case-sensitive memakai pgcrypto crypt() & is_active=TRUE."""
        row = cls._fetchOne(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE nama_pengguna = :nama_pengguna
              AND kata_sandi = crypt(:kata_sandi, kata_sandi)
              AND is_active = TRUE
            """,
            {"nama_pengguna": namaPengguna, "kata_sandi": kataSandi},
        )
        return cls._fromRow(row) if row is not None else None

    @classmethod
    def ambilDaftarAkun(cls) -> list["Akun"]:
        """UC-02: Ambil daftar seluruh akun aktif (administrator di baris teratas)."""
        rows = cls._fetchAll(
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
        return [cls._fromRow(r) for r in rows]

    @classmethod
    def ambilDataAkun(cls, idAkun: str) -> Optional["Akun"]:
        """UC-02: Ambil satu akun aktif berdasarkan `idAkun`."""
        row = cls._fetchOne(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE id_akun = :id_akun
              AND is_active = TRUE
            """,
            {"id_akun": idAkun},
        )
        return cls._fromRow(row) if row is not None else None

    @overload
    @classmethod
    def cekNamaPengguna(cls, namaPengguna: str) -> bool: ...

    @overload
    @classmethod
    def cekNamaPengguna(cls, namaPengguna: str, idAkun: str) -> bool: ...

    @classmethod
    def cekNamaPengguna(
        cls, namaPengguna: str, idAkun: Optional[str] = None
    ) -> bool:
        """UC-02: Periksa ketersediaan `namaPengguna` (True = tersedia, False = sudah dipakai).

        Mendukung 2 signature UML:
        - `cekNamaPengguna(namaPengguna)` untuk tambah akun baru
        - `cekNamaPengguna(namaPengguna, idAkun)` untuk ubah akun (kecualikan idAkun sendiri)
        """
        if idAkun:
            row = cls._fetchOne(
                """
                SELECT COUNT(*) AS jumlah
                FROM akun
                WHERE nama_pengguna = :nama_pengguna
                  AND id_akun <> :id_akun
                """,
                {"nama_pengguna": namaPengguna, "id_akun": idAkun},
            )
        else:
            row = cls._fetchOne(
                """
                SELECT COUNT(*) AS jumlah
                FROM akun
                WHERE nama_pengguna = :nama_pengguna
                """,
                {"nama_pengguna": namaPengguna},
            )
        jumlah = int((row or {}).get("jumlah", 0))
        return jumlah == 0

    @classmethod
    def _ambilAdminByEmail(cls, email: str) -> Optional["Akun"]:
        """Helper internal untuk mengambil akun administrator aktif berdasarkan email."""
        row = cls._fetchOne(
            """
            SELECT id_akun, nama_lengkap, nama_pengguna, email, peran, is_active, tanggal_dibuat
            FROM akun
            WHERE LOWER(TRIM(email)) = LOWER(TRIM(:email))
              AND peran = 'administrator'
              AND is_active = TRUE
            """,
            {"email": email},
        )
        return cls._fromRow(row) if row is not None else None

    @classmethod
    def cekEmail(cls, email: str) -> bool:
        """UC-04: Periksa apakah email terdaftar pada akun administrator aktif."""
        row = cls._fetchOne(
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
    def simpanAkunBaru(
        cls,
        namaLengkap: str,
        namaPengguna: str,
        kataSandi: str,
        peran: str = "karyawan",
    ) -> "Akun":
        """UC-02: Simpan akun karyawan baru dengan hash bcrypt pgcrypto."""
        engine = cls._getEngine()
        with engine.begin() as conn:
            conn.execute(text("LOCK TABLE akun IN EXCLUSIVE MODE"))
            nextRow = (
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
            nextNum = int((nextRow or {}).get("next_num", 1))
            idBaru = f"AKN{nextNum:03d}"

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
                        "id_akun": idBaru,
                        "nama_lengkap": namaLengkap,
                        "nama_pengguna": namaPengguna,
                        "kata_sandi": kataSandi,
                        "peran": "karyawan" if peran != "karyawan" else peran,
                    },
                )
                .mappings()
                .first()
            )
            if inserted is None:
                raise RuntimeError("Gagal menyimpan akun baru ke database.")
            return cls._fromRow(dict(inserted))

    @classmethod
    def simpanPerubahan(
        cls, idAkun: str, namaLengkap: str, namaPengguna: str
    ) -> Optional["Akun"]:
        """UC-02: Perbarui nama lengkap dan nama pengguna akun karyawan aktif."""
        row = cls._executeReturning(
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
                "id_akun": idAkun,
                "nama_lengkap": namaLengkap,
                "nama_pengguna": namaPengguna,
            },
        )
        return cls._fromRow(row) if row is not None else None

    @classmethod
    def simpanKataSandi(
        cls,
        idAkun: str,
        kataSandi: str,
        *,
        izinkanAdministrator: bool = False,
    ) -> bool:
        """UC-02 & UC-04: Ganti kata sandi akun aktif memakai pgcrypto crypt().

        Secara default (`izinkanAdministrator=False`, dipakai UC-02 Kelola Akun) hanya
        memperbarui akun karyawan (`peran <> 'administrator'`). Khusus alur reset token
        UC-04 (`izinkanAdministrator=True`), memperbarui akun administrator aktif.
        """
        filterPeran = (
            "AND peran = 'administrator'"
            if izinkanAdministrator
            else "AND peran <> 'administrator'"
        )
        affected = cls._execute(
            f"""
            UPDATE akun
            SET kata_sandi = crypt(:kata_sandi, gen_salt('bf'))
            WHERE id_akun = :id_akun
              {filterPeran}
              AND is_active = TRUE
            """,
            {"id_akun": idAkun, "kata_sandi": kataSandi},
        )
        return affected > 0

    @classmethod
    def hapusAkun(cls, idAkun: str) -> bool:
        """UC-02: Soft delete akun karyawan (is_active = FALSE), tolak administrator."""
        affected = cls._execute(
            """
            UPDATE akun
            SET is_active = FALSE
            WHERE id_akun = :id_akun
              AND peran <> 'administrator'
              AND is_active = TRUE
            """,
            {"id_akun": idAkun},
        )
        return affected > 0


class Administrator(Akun):
    """Subkelas konkret Akun untuk peran `administrator`."""

    def __init__(
        self,
        idAkun: Optional[str] = None,
        namaLengkap: str = "",
        namaPengguna: str = "",
        kataSandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "administrator",
        tanggalDibuat: Optional[datetime] = None,
        isActive: bool = True,
    ) -> None:
        super().__init__(
            idAkun=idAkun,
            namaLengkap=namaLengkap,
            namaPengguna=namaPengguna,
            kataSandi=kataSandi,
            email=email,
            peran="administrator",
            tanggalDibuat=tanggalDibuat,
            isActive=isActive,
        )

    def bolehUbahBarang(
        self,
        barang: "BarangMasuk",
        waktuSekarang: Optional[datetime] = None,
    ) -> bool:
        """Administrator dapat mengubah seluruh data barang tanpa batas waktu."""
        return True

    def bolehHapusBarang(self, barang: "BarangMasuk") -> bool:
        """Administrator dapat menghapus seluruh data barang."""
        return True

    def bolehKelolaAkun(self) -> bool:
        return True

    def bolehEksporLaporan(self) -> bool:
        return True


class Karyawan(Akun):
    """Subkelas konkret Akun untuk peran `karyawan`."""

    def __init__(
        self,
        idAkun: Optional[str] = None,
        namaLengkap: str = "",
        namaPengguna: str = "",
        kataSandi: Optional[str] = None,
        email: Optional[str] = None,
        peran: str = "karyawan",
        tanggalDibuat: Optional[datetime] = None,
        isActive: bool = True,
    ) -> None:
        super().__init__(
            idAkun=idAkun,
            namaLengkap=namaLengkap,
            namaPengguna=namaPengguna,
            kataSandi=kataSandi,
            email=email,
            peran="karyawan",
            tanggalDibuat=tanggalDibuat,
            isActive=isActive,
        )

    def bolehUbahBarang(
        self,
        barang: "BarangMasuk",
        waktuSekarang: Optional[datetime] = None,
    ) -> bool:
        """Karyawan hanya boleh mengubah barang miliknya sendiri dalam <= 15 menit."""
        if not self._idAkun or barang.penambah != self._idAkun:
            return False
        return barang._masihDalamBatasWaktu(
            batasMenit=15, waktuSekarang=waktuSekarang
        )

    def bolehHapusBarang(self, barang: "BarangMasuk") -> bool:
        """Karyawan hanya boleh menghapus barang yang ditambahkan dirinya sendiri."""
        return bool(self._idAkun and barang.penambah == self._idAkun)

    def bolehKelolaAkun(self) -> bool:
        return False

    def bolehEksporLaporan(self) -> bool:
        return False
