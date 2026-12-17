import React, { useCallback, useEffect, useState } from "react";
import {
  SkeletonTabelRiwayat,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination-bar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatTanggalIndo } from "@/lib/utils";
import {
  apiClient,
  ApiError,
  type RiwayatBarangItem,
} from "@/services/ApiClient";

export function HalamanRiwayat() {
  const { isAdministrator } = useAuth();
  const { tampilkanToast } = useToast();

  const [inputDari, setInputDari] = useState("");
  const [inputSampai, setInputSampai] = useState("");
  const [aktifDari, setAktifDari] = useState("");
  const [aktifSampai, setAktifSampai] = useState("");
  const [errRentang, setErrRentang] = useState("");

  const [daftarRiwayat, setDaftarRiwayat] = useState<RiwayatBarangItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [memuat, setMemuat] = useState(true);
  const [sedangEkspor, setSedangEkspor] = useState(false);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const muatRiwayat = useCallback(
    async (targetPage: number, tglAwal: string, tglAkhir: string) => {
      setMemuat(true);
      try {
        const res = await apiClient.ambilRiwayat({
          tanggal_awal: tglAwal || undefined,
          tanggal_akhir: tglAkhir || undefined,
          page: targetPage,
          limit: 20,
        });
        setDaftarRiwayat(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      } catch (err) {
        if (
          err instanceof ApiError &&
          err.message === "Tanggal akhir lebih awal dari tanggal awal"
        ) {
          setErrRentang(err.message);
        } else {
          const pesan =
            err instanceof ApiError
              ? err.message
              : "Gagal memuat riwayat barang masuk.";
          tampilkanToast(pesan, "error");
        }
      } finally {
        setMemuat(false);
      }
    },
    [tampilkanToast]
  );

  useEffect(() => {
    void muatRiwayat(page, aktifDari, aktifSampai);
  }, [muatRiwayat, page, aktifDari, aktifSampai]);

  const handleTampilkan = () => {
    setErrRentang("");
    const d = inputDari.trim();
    const s = inputSampai.trim();

    // UC-09 E1: Tanggal akhir lebih awal dari tanggal awal
    if (d && s && s < d) {
      setErrRentang("Tanggal akhir lebih awal dari tanggal awal");
      return;
    }

    setPage(1);
    setAktifDari(d);
    setAktifSampai(s);
    if (d === aktifDari && s === aktifSampai && page === 1) {
      void muatRiwayat(1, d, s);
    }
  };

  const handleEksporExcel = async () => {
    setSedangEkspor(true);
    try {
      const blob = await apiClient.eksporLaporanExcel();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "riwayat-barang-masuk.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      tampilkanToast(
        "Berkas Excel berhasil dibuat dan proses unduhan dimulai melalui browser.",
        "success"
      );
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Terjadi kesalahan saat menyusun berkas";
      tampilkanToast(pesan, "error");
    } finally {
      setSedangEkspor(false);
    }
  };

  return (
    <section aria-labelledby="judul-riwayat">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-riwayat"
          className="font-sans text-[26px] md:text-[30px] font-bold leading-tight tracking-[-0.025em] text-homey-dark"
        >
          Riwayat Barang Masuk
        </h1>

        {isAdministrator && (
          <Button
            type="button"
            isLoading={sedangEkspor}
            loadingText="Menyusun Excel..."
            onClick={handleEksporExcel}
          >
            Ekspor ke Excel (.xlsx)
          </Button>
        )}
      </div>

      {/* Filter Rentang Tanggal (UC-09) */}
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <div className="min-w-[175px] flex-1 max-w-[260px]">
          <Label htmlFor="riwayat-dari-tanggal" className="mb-1.5">
            Dari tanggal
          </Label>
          <Input
            id="riwayat-dari-tanggal"
            type="date"
            value={inputDari}
            onChange={(e) => {
              setInputDari(e.target.value);
              if (errRentang) setErrRentang("");
            }}
          />
        </div>

        <div className="min-w-[175px] flex-1 max-w-[260px]">
          <Label htmlFor="riwayat-sampai-tanggal" className="mb-1.5">
            Sampai tanggal
          </Label>
          <Input
            id="riwayat-sampai-tanggal"
            type="date"
            value={inputSampai}
            onChange={(e) => {
              setInputSampai(e.target.value);
              if (errRentang) setErrRentang("");
            }}
            hasError={!!errRentang}
            aria-describedby={errRentang ? "err-riwayat-sampai" : undefined}
          />
          {errRentang && (
            <p
              id="err-riwayat-sampai"
              role="alert"
              className="mt-1.5 text-[13px] text-homey-danger"
            >
              {errRentang}
            </p>
          )}
        </div>

        <div className="pt-6">
          <Button type="button" disabled={memuat} onClick={handleTampilkan}>
            Tampilkan
          </Button>
        </div>
      </div>

      {!memuat && total > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarRiwayat.length} dari {total} data
        </p>
      )}

      {memuat && tampilkanSkeleton ? (
        <SkeletonTabelRiwayat jumlahBaris={7} />
      ) : memuat && daftarRiwayat.length === 0 ? (
        <div className="min-h-[320px]" aria-busy="true" />
      ) : daftarRiwayat.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-homey-soft-border bg-white p-12 text-center text-[14px] text-homey-muted">
          Data tidak ditemukan
        </p>
      ) : (
        <div
          aria-busy={memuat || undefined}
          className={memuat ? "opacity-70 transition-opacity duration-150" : ""}
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-t-0">
                <TableHead>Tanggal</TableHead>
                <TableHead>Nama barang</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Jumlah</TableHead>
                <TableHead>Pemasok/Pengirim</TableHead>
                <TableHead>Diinput oleh</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftarRiwayat.map((item, idx) => {
                const tglSaatIni = (item.tanggal_diterima || "").slice(0, 10);
                const tglSebelumnya =
                  idx > 0
                    ? (daftarRiwayat[idx - 1].tanggal_diterima || "").slice(
                        0,
                        10
                      )
                    : "";
                const tampilkanHeaderTanggal =
                  idx === 0 || tglSaatIni !== tglSebelumnya;

                return (
                  <React.Fragment key={item.id_barang}>
                    {tampilkanHeaderTanggal && (
                      <TableRow className="bg-homey-soft-tint/70 hover:bg-homey-soft-tint/70">
                        <TableCell
                          colSpan={6}
                          className="border-l-4 border-l-homey-forest py-2.5 font-sans text-[13px] font-semibold tabular-nums text-homey-forest"
                        >
                          {formatTanggalIndo(tglSaatIni)}
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow>
                      <TableCell className="whitespace-nowrap tabular-nums text-homey-muted">
                        {formatTanggalIndo(tglSaatIni)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.nama_barang}
                      </TableCell>
                      <TableCell>{item.kategori}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {item.jumlah} {item.satuan}
                      </TableCell>
                      <TableCell>{item.pemasok}</TableCell>
                      <TableCell className="text-homey-muted">
                        {item.nama_penambah}
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>

          <PaginationBar
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}
    </section>
  );
}
