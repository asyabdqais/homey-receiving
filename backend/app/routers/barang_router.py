"""Thin HTTP router untuk modul Barang Masuk (UC-03, UC-05, UC-06, UC-07)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status

from app.Artifacts.Akun import Akun
from app.BusinessRules.Sistem import Sistem
from app.dependencies import dapatkanAkunAktif, dapatkanSistem
from app.schemas import BarangMasukResponse, DaftarBarangResponse, MessageResponse

router = APIRouter(prefix="/api/BarangMasuk", tags=["BarangMasuk"])


@router.get("", response_model=DaftarBarangResponse)
def cariBarang(
    kataKunci: Optional[str] = Query(
        default=None, description="Kata kunci pencarian nama barang atau pemasok"
    ),
    kategori: Optional[str] = Query(
        default=None, description="Filter kategori (Semua, Belanjaan, Paket, dan lainnya)"
    ),
    tanggal: Optional[str] = Query(
        default=None, description="Filter tanggal diterima (YYYY-MM-DD)"
    ),
    sumber: Optional[str] = Query(
        default=None, description="Konteks pemanggilan (beranda atau data)"
    ),
    nomorHalaman: int = Query(default=1, ge=1, description="Nomor halaman"),
    batasPerHalaman: int = Query(
        default=20, ge=1, le=20, description="Maksimal 20 barang/halaman"
    ),
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-05: Lihat, cari, dan filter data penerimaan barang masuk."""
    if kataKunci or kategori or tanggal:
        if tanggal and not kataKunci and not kategori:
            return sistem.cariBarang(
                tanggal=tanggal,
                pemohon=akunAktif,
                nomorHalaman=nomorHalaman,
                batasPerHalaman=batasPerHalaman,
            )
        return sistem.cariBarang(
            kataKunci=kataKunci,
            kategori=kategori,
            tanggal=tanggal,
            pemohon=akunAktif,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )

    if sumber == "beranda":
        return sistem.ambilRiwayatBarang(
            pemohon=akunAktif,
            nomorHalaman=nomorHalaman,
            batasPerHalaman=batasPerHalaman,
        )

    if nomorHalaman > 1:
        return sistem.ambilHalamanData(
            nomorHalaman=nomorHalaman,
            pemohon=akunAktif,
            batasPerHalaman=batasPerHalaman,
        )

    return sistem.ambilDaftarBarang(
        pemohon=akunAktif,
        nomorHalaman=nomorHalaman,
        batasPerHalaman=batasPerHalaman,
    )


@router.get("/{idBarang}", response_model=BarangMasukResponse)
def ambilDataBarang(
    idBarang: str,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-05 & UC-06: Ambil detail 1 barang untuk pra-isi Form Ubah Barang."""
    return sistem.ambilDataBarang(idBarang=idBarang, pemohon=akunAktif)


@router.post(
    "", response_model=BarangMasukResponse, status_code=status.HTTP_201_CREATED
)
async def simpanBarang(
    request: Request,
    tanggalDiterima: str = Form(default=""),
    namaBarang: str = Form(default=""),
    kategori: str = Form(default=""),
    kategoriLainnya: Optional[str] = Form(default=None),
    jumlah: str = Form(default=""),
    satuan: str = Form(default=""),
    satuanLainnya: Optional[str] = Form(default=None),
    pemasok: str = Form(default=""),
    catatan: Optional[str] = Form(default=None),
    foto: Optional[UploadFile] = File(default=None),
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-03: Tambah barang masuk baru (foto wajib 1 gambar <= 2 MB, jumlah int > 0)."""
    formData = await request.form()
    daftarFoto = formData.getlist("foto")
    return sistem.simpanBarang(
        tanggalDiterima=tanggalDiterima,
        namaBarang=namaBarang,
        kategori=kategori,
        jumlah=jumlah,
        satuan=satuan,
        pemasok=pemasok,
        catatan=catatan,
        foto=foto,
        penambah=str(akunAktif.idAkun),
        pemohon=akunAktif,
        daftarBerkas=daftarFoto,
        kategoriLainnya=kategoriLainnya,
        satuanLainnya=satuanLainnya,
    )


@router.put("/{idBarang}", response_model=BarangMasukResponse)
async def simpanPerubahan(
    idBarang: str,
    request: Request,
    tanggalDiterima: str = Form(default=""),
    namaBarang: str = Form(default=""),
    kategori: str = Form(default=""),
    kategoriLainnya: Optional[str] = Form(default=None),
    jumlah: str = Form(default=""),
    satuan: str = Form(default=""),
    satuanLainnya: Optional[str] = Form(default=None),
    pemasok: str = Form(default=""),
    catatan: Optional[str] = Form(default=None),
    foto: Optional[UploadFile] = File(default=None),
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, Any]:
    """UC-06: Ubah data barang masuk (cek hak akses & batas 15 menit khusus karyawan)."""
    formData = await request.form()
    daftarFoto = formData.getlist("foto")
    return sistem.simpanPerubahan(
        idBarang=idBarang,
        tanggalDiterima=tanggalDiterima,
        namaBarang=namaBarang,
        kategori=kategori,
        jumlah=jumlah,
        satuan=satuan,
        pemasok=pemasok,
        catatan=catatan,
        foto=foto,
        pengubah=str(akunAktif.idAkun),
        pemohon=akunAktif,
        daftarBerkas=daftarFoto,
        kategoriLainnya=kategoriLainnya,
        satuanLainnya=satuanLainnya,
    )


@router.delete("/{idBarang}", response_model=MessageResponse)
def hapusDataBarang(
    idBarang: str,
    akunAktif: Akun = Depends(dapatkanAkunAktif),
    sistem: Sistem = Depends(dapatkanSistem),
) -> dict[str, str]:
    """UC-07: Hapus data barang masuk (administrator semua, karyawan milik sendiri)."""
    return sistem.hapusDataBarang(idBarang=idBarang, pemohon=akunAktif)
