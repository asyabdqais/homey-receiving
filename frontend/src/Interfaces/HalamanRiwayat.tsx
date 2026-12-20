import React, { useCallback, useEffect, useState } from "react";
import type { NavigateFunction } from "react-router-dom";
import {
  SkeletonTabelRiwayat,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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

/**
 * UC-08 & UC-09: Aksi navigasi menu Riwayat (dipanggil oleh sidebar/navbar).
 */
export function klikMenuRiwayat(navigate: NavigateFunction): void {
  navigate("/riwayat");
}

/**
 * <<boundary>> HalamanRiwayat (paket Interfaces — UC-08 Laporan Excel & UC-09 Riwayat Aktivitas).
 * Menggunakan seluruh nama method persis seperti revisi terbaru PDF Class Diagram termasuk `tampilHalaman` dan `operation`.
 */
export function HalamanRiwayat() {
  const { isAdministrator } = useAuth();
  const { tampilkanToast } = useToast();

  const [tanggalAwalInput, setTanggalAwalInput] = useState("");
  const [tanggalAkhirInput, setTanggalAkhirInput] = useState("");
  const [tanggalAwalAktif, setTanggalAwalAktif] = useState("");
  const [tanggalAkhirAktif, setTanggalAkhirAktif] = useState("");
  const [modeSemua, setModeSemua] = useState(false);
  const [versiMuat, setVersiMuat] = useState(0);
  const [errRentang, setErrRentang] = useState("");

  const [daftarRiwayatState, setDaftarRiwayatState] = useState<
    RiwayatBarangItem[]
  >([]);
  const [jumlahDataState, setJumlahDataState] = useState(0);
  const [jumlahHalaman, setJumlahHalaman] = useState(0);
  const [nomorHalamanAktif, setNomorHalamanAktif] = useState(1);
  const [memuat, setMemuat] = useState(true);
  const [sedangEkspor, setSedangEkspor] = useState(false);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const tampilRiwayat = useCallback((daftarRiwayat: RiwayatBarangItem[]) => {
    setDaftarRiwayatState(daftarRiwayat);
  }, []);

  const tampilSeluruhRiwayat = useCallback(
    (daftarRiwayat: RiwayatBarangItem[]) => {
      setDaftarRiwayatState(daftarRiwayat);
    },
    []
  );

  const tampilHalaman = useCallback(
    (daftarRiwayat: RiwayatBarangItem[], nomorHalaman: number) => {
      setDaftarRiwayatState(daftarRiwayat);
      setNomorHalamanAktif(nomorHalaman);
    },
    []
  );

  const tampilHasil = useCallback(
    (hasilRiwayat: RiwayatBarangItem[], jumlahData: number) => {
      setDaftarRiwayatState(hasilRiwayat);
      setJumlahDataState(jumlahData);
    },
    []
  );

  const tampilPesanDataKosong = useCallback(
    (pesan = "Data tidak tersedia") => {
      tampilkanToast(pesan, "error");
    },
    [tampilkanToast]
  );

  const tampilPesanKesalahan = useCallback(
    (pesan: string, bidangRentang = false) => {
      if (bidangRentang) {
        setErrRentang(pesan);
      } else {
        tampilkanToast(pesan, "error");
      }
    },
    [tampilkanToast]
  );

  const operation = useCallback(() => {
    setErrRentang("");
  }, []);

  useEffect(() => {
    operation();
    let aktif = true;
    void (async () => {
      setMemuat(true);
      try {
        const hasil =
          tanggalAwalAktif || tanggalAkhirAktif
            ? await apiClient.cariRiwayat({
                tanggalAwal: tanggalAwalAktif || undefined,
                tanggalAkhir: tanggalAkhirAktif || undefined,
                nomorHalaman: nomorHalamanAktif,
                batasPerHalaman: 20,
              })
            : await apiClient.ambilRiwayat({
                semua: modeSemua ? true : undefined,
                nomorHalaman: nomorHalamanAktif,
                batasPerHalaman: 20,
              });
        if (!aktif) return;

        if (tanggalAwalAktif || tanggalAkhirAktif) {
          tampilHasil(hasil.daftarRiwayat, hasil.jumlahData);
        } else if (modeSemua) {
          tampilSeluruhRiwayat(hasil.daftarRiwayat);
          setJumlahDataState(hasil.jumlahData);
        } else if (nomorHalamanAktif > 1) {
          tampilHalaman(hasil.daftarRiwayat, hasil.nomorHalaman);
          setJumlahDataState(hasil.jumlahData);
        } else {
          tampilRiwayat(hasil.daftarRiwayat);
          setJumlahDataState(hasil.jumlahData);
        }
        setJumlahHalaman(hasil.jumlahHalaman);
      } catch (err) {
        if (!aktif) return;
        if (
          err instanceof ApiError &&
          err.message === "Tanggal akhir lebih awal dari tanggal awal"
        ) {
          tampilPesanKesalahan(err.message, true);
        } else {
          const pesan =
            err instanceof ApiError
              ? err.message
              : "Gagal memuat riwayat barang masuk.";
          tampilPesanKesalahan(pesan, false);
        }
      } finally {
        if (aktif) setMemuat(false);
      }
    })();

    return () => {
      aktif = false;
    };
  }, [
    operation,
    nomorHalamanAktif,
    tanggalAwalAktif,
    tanggalAkhirAktif,
    modeSemua,
    versiMuat,
    tampilHalaman,
    tampilHasil,
    tampilPesanKesalahan,
    tampilRiwayat,
    tampilSeluruhRiwayat,
  ]);

  const inputRentangTanggal = (tanggalAwal: string, tanggalAkhir: string) => {
    setTanggalAwalInput(tanggalAwal);
    setTanggalAkhirInput(tanggalAkhir);
    if (errRentang) setErrRentang("");
  };

  const klikTampilkanTanpaTanggal = () => {
    setErrRentang("");
    setNomorHalamanAktif(1);
    setTanggalAwalAktif("");
    setTanggalAkhirAktif("");
    setModeSemua(true);
    setVersiMuat((v) => v + 1);
  };

  const klikTampilkan = () => {
    setErrRentang("");
    const d = tanggalAwalInput.trim();
    const s = tanggalAkhirInput.trim();

    if (!d && !s) {
      klikTampilkanTanpaTanggal();
      return;
    }

    // UC-09 E1: Tanggal akhir lebih awal dari tanggal awal
    if (d && s && s < d) {
      tampilPesanKesalahan("Tanggal akhir lebih awal dari tanggal awal", true);
      return;
    }

    setModeSemua(false);
    setNomorHalamanAktif(1);
    setTanggalAwalAktif(d);
    setTanggalAkhirAktif(s);
    setVersiMuat((v) => v + 1);
  };

  const klikNomorHalaman = (nomorHalaman: number) => {
    setNomorHalamanAktif(nomorHalaman);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const klikSebelumnya = () => {
    if (nomorHalamanAktif > 1) {
      klikNomorHalaman(nomorHalamanAktif - 1);
    }
  };

  const klikBerikutnya = () => {
    if (nomorHalamanAktif < jumlahHalaman) {
      klikNomorHalaman(nomorHalamanAktif + 1);
    }
  };

  const unduhBerkas = (berkas: File | Blob) => {
    const url = URL.createObjectURL(berkas);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      berkas instanceof File ? berkas.name : "riwayat-barang-masuk.xlsx";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    tampilkanToast(
      "Berkas Excel berhasil dibuat dan proses unduhan dimulai melalui browser.",
      "success"
    );
  };

  const klikEksporExcel = async () => {
    setSedangEkspor(true);
    try {
      const blob = await apiClient.eksporLaporan();
      const berkas = new File([blob], "riwayat-barang-masuk.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      unduhBerkas(berkas);
    } catch (err) {
      if (err instanceof ApiError && err.message === "Data tidak tersedia") {
        tampilPesanDataKosong(err.message);
      } else {
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Terjadi kesalahan saat menyusun berkas";
        tampilPesanKesalahan(pesan, false);
      }
    } finally {
      setSedangEkspor(false);
    }
  };

  const tampilTabelRiwayat = (daftarRiwayat: RiwayatBarangItem[]) => (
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
        {daftarRiwayat.map((baris, idx) => {
          const tglSaatIni = (baris.tanggalDiterima || "").slice(0, 10);
          const tglSebelumnya =
            idx > 0
              ? (daftarRiwayat[idx - 1].tanggalDiterima || "").slice(0, 10)
              : "";
          const tampilkanHeaderTanggal =
            idx === 0 || tglSaatIni !== tglSebelumnya;

          return (
            <React.Fragment key={baris.idBarang}>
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
                  {baris.namaBarang}
                </TableCell>
                <TableCell>{baris.kategori}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {baris.jumlah} {baris.satuan}
                </TableCell>
                <TableCell>{baris.pemasok}</TableCell>
                <TableCell className="text-homey-muted">
                  {baris.namaPenambah}
                </TableCell>
              </TableRow>
            </React.Fragment>
          );
        })}
      </TableBody>
    </Table>
  );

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
            onClick={klikEksporExcel}
          >
            Ekspor ke Excel (.xlsx)
          </Button>
        )}
      </div>

      {/* Filter Rentang Tanggal (UC-09) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          klikTampilkan();
        }}
        noValidate
        className="mb-6 flex flex-wrap items-start gap-4"
      >
        <div className="min-w-[175px] flex-1 max-w-[260px]">
          <Label htmlFor="riwayat-dari-tanggal" className="mb-1.5">
            Dari tanggal
          </Label>
          <DatePicker
            id="riwayat-dari-tanggal"
            value={tanggalAwalInput}
            onChange={(tgl) => inputRentangTanggal(tgl, tanggalAkhirInput)}
          />
        </div>

        <div className="min-w-[175px] flex-1 max-w-[260px]">
          <Label htmlFor="riwayat-sampai-tanggal" className="mb-1.5">
            Sampai tanggal
          </Label>
          <DatePicker
            id="riwayat-sampai-tanggal"
            value={tanggalAkhirInput}
            onChange={(tgl) => inputRentangTanggal(tanggalAwalInput, tgl)}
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
          <Button type="submit" disabled={memuat}>
            Tampilkan
          </Button>
        </div>
      </form>

      {!memuat && jumlahDataState > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarRiwayatState.length} dari {jumlahDataState} data
        </p>
      )}

      {memuat && tampilkanSkeleton ? (
        <SkeletonTabelRiwayat jumlahBaris={7} />
      ) : memuat && daftarRiwayatState.length === 0 ? (
        <div className="min-h-[320px]" aria-busy="true" />
      ) : daftarRiwayatState.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-homey-soft-border bg-white p-12 text-center text-[14px] text-homey-muted">
          Data tidak ditemukan
        </p>
      ) : (
        <div
          aria-busy={memuat || undefined}
          className={memuat ? "opacity-70 transition-opacity duration-150" : ""}
        >
          {tampilTabelRiwayat(daftarRiwayatState)}

          <PaginationBar
            currentPage={nomorHalamanAktif}
            totalPages={jumlahHalaman}
            onPageChange={klikNomorHalaman}
            onPrevious={klikSebelumnya}
            onNext={klikBerikutnya}
          />
        </div>
      )}
    </section>
  );
}
