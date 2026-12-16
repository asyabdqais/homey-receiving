"""Thin HTTP router untuk modul Barang Masuk (UC-03, UC-05, UC-06, UC-07)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status

from app.artifacts.akun import Akun
from app.business_rules.sistem import Sistem
from app.dependencies import dapatkan_akun_aktif, dapatkan_sistem
from app.schemas import BarangMasukResponse, DaftarBarangResponse, MessageResponse

router = APIRouter(prefix="/api/barang", tags=["Barang"])


@router.get("", response_model=DaftarBarangResponse)
def daftar_barang(
    q: Optional[str] = Query(
        default=None, description="Kata kunci pencarian nama barang atau pemasok"
    ),
    kategori: Optional[str] = Query(
        default=None, description="Filter kategori (Semua, Belanjaan, Paket, dan lainnya)"
    ),
    tanggal: Optional[str] = Query(
        default=None, description="Filter tanggal diterima (YYYY-MM-DD)"
    ),
    page: int = Query(default=1, ge=1, description="Nomor halaman"),
    limit: int = Query(default=20, ge=1, le=20, description="Maksimal 20 barang/halaman"),
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-05: Lihat, cari, dan filter data penerimaan barang masuk."""
    return sistem.cari_barang(
        pemohon=akun_aktif,
        kata_kunci=q,
        kategori=kategori,
        tanggal=tanggal,
        page=page,
        limit=limit,
    )


@router.get("/{id_barang}", response_model=BarangMasukResponse)
def detail_barang(
    id_barang: str,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-05 & UC-06: Ambil detail 1 barang untuk pra-isi Form Ubah Barang."""
    return sistem.ambil_data_barang(pemohon=akun_aktif, id_barang=id_barang)


@router.post(
    "", response_model=BarangMasukResponse, status_code=status.HTTP_201_CREATED
)
async def tambah_barang(
    request: Request,
    tanggal_diterima: str = Form(default=""),
    nama_barang: str = Form(default=""),
    kategori: str = Form(default=""),
    kategori_lainnya: Optional[str] = Form(default=None),
    jumlah: str = Form(default=""),
    satuan: str = Form(default=""),
    satuan_lainnya: Optional[str] = Form(default=None),
    pemasok: str = Form(default=""),
    catatan: Optional[str] = Form(default=None),
    foto: Optional[UploadFile] = File(default=None),
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-03: Tambah barang masuk baru (foto wajib 1 gambar <= 2 MB, jumlah int > 0)."""
    form_data = await request.form()
    daftar_foto = form_data.getlist("foto")
    return sistem.simpan_barang(
        pemohon=akun_aktif,
        tanggal_diterima=tanggal_diterima,
        nama_barang=nama_barang,
        kategori=kategori,
        kategori_lainnya=kategori_lainnya,
        jumlah=jumlah,
        satuan=satuan,
        satuan_lainnya=satuan_lainnya,
        pemasok=pemasok,
        catatan=catatan,
        berkas_foto=foto,
        daftar_berkas=daftar_foto,
    )


@router.put("/{id_barang}", response_model=BarangMasukResponse)
async def ubah_barang(
    id_barang: str,
    request: Request,
    tanggal_diterima: str = Form(default=""),
    nama_barang: str = Form(default=""),
    kategori: str = Form(default=""),
    kategori_lainnya: Optional[str] = Form(default=None),
    jumlah: str = Form(default=""),
    satuan: str = Form(default=""),
    satuan_lainnya: Optional[str] = Form(default=None),
    pemasok: str = Form(default=""),
    catatan: Optional[str] = Form(default=None),
    foto: Optional[UploadFile] = File(default=None),
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, Any]:
    """UC-06: Ubah data barang masuk (cek hak akses & batas 15 menit khusus karyawan)."""
    form_data = await request.form()
    daftar_foto = form_data.getlist("foto")
    return sistem.simpan_perubahan(
        pemohon=akun_aktif,
        id_barang=id_barang,
        tanggal_diterima=tanggal_diterima,
        nama_barang=nama_barang,
        kategori=kategori,
        kategori_lainnya=kategori_lainnya,
        jumlah=jumlah,
        satuan=satuan,
        satuan_lainnya=satuan_lainnya,
        pemasok=pemasok,
        catatan=catatan,
        berkas_foto=foto,
        daftar_berkas=daftar_foto,
    )


@router.delete("/{id_barang}", response_model=MessageResponse)
def hapus_barang(
    id_barang: str,
    akun_aktif: Akun = Depends(dapatkan_akun_aktif),
    sistem: Sistem = Depends(dapatkan_sistem),
) -> dict[str, str]:
    """UC-07: Hapus data barang masuk (administrator semua, karyawan milik sendiri)."""
    return sistem.hapus_data_barang(pemohon=akun_aktif, id_barang=id_barang)
