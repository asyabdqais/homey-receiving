import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, type NavigateFunction } from "react-router-dom";
import { Calendar } from "lucide-react";
import { KartuBarang } from "@/components/KartuBarang";
import {
  SkeletonGridBarang,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatTanggalIndo, kelompokkanPerTanggal } from "@/lib/utils";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

interface BerandaLocationState {
  dataBaru?: BarangMasuk;
}

/**
 * UC-05 A1: Aksi navigasi menu Beranda (dipanggil oleh sidebar/navbar).
 */
export function klikMenuBeranda(navigate: NavigateFunction): void {
  navigate("/");
}

/**
 * UC-01 A3: Aksi keluar dari sesi aktif menuju HalamanLogin (dipanggil oleh sidebar/navbar).
 */
export async function klikKeluar(
  prosesKeluar: () => Promise<void>,
  navigate: NavigateFunction
): Promise<void> {
  await prosesKeluar();
  navigate("/login", { replace: true });
}

/**
 * <<boundary>> Beranda (paket Interfaces — UC-01, UC-03, UC-05 A1).
 */
export function Beranda() {
  const { akun } = useAuth();
  const location = useLocation();
  const { tampilkanToast } = useToast();

  const [daftarBarang, setDaftarBarang] = useState<BarangMasuk[]>([]);
  const [jumlahData, setJumlahData] = useState(0);
  const [jumlahHalaman, setJumlahHalaman] = useState(0);
  const [nomorHalaman, setNomorHalaman] = useState(1);
  const [memuat, setMemuat] = useState(true);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const [bukaTelusuriTanggal, setBukaTelusuriTanggal] = useState(false);
  const [tanggal, setTanggal] = useState("");
  const inputTanggalRef = useRef<HTMLButtonElement | null>(null);

  const tampilDataBaru = useCallback((dataBarang: BarangMasuk) => {
    setDaftarBarang((prev) => {
      const tanpaDuplikat = prev.filter(
        (b) => b.idBarang !== dataBarang.idBarang
      );
      return [dataBarang, ...tanpaDuplikat];
    });
    setJumlahData((prev) => Math.max(prev, 1));
  }, []);

  const tampilRiwayat = useCallback(
    (daftarRiwayat: BarangMasuk[], kataSandi = "") => {
      void kataSandi;
      setDaftarBarang(daftarRiwayat);
    },
    []
  );

  const tampilHasil = useCallback(
    (daftarBarang: BarangMasuk[], jumlahData: number) => {
      setDaftarBarang(daftarBarang);
      setJumlahData(jumlahData);
    },
    []
  );

  useEffect(() => {
    const state = location.state as BerandaLocationState | null;
    if (state?.dataBaru) {
      tampilDataBaru(state.dataBaru);
    }
  }, [location.state, tampilDataBaru]);

  useEffect(() => {
    let aktif = true;
    void (async () => {
      setMemuat(true);
      try {
        const hasil = tanggal
          ? await apiClient.cariBarang({
              tanggal,
              nomorHalaman,
              batasPerHalaman: 20,
            })
          : await apiClient.ambilRiwayatBarang({
              nomorHalaman,
              batasPerHalaman: 20,
            });
        if (!aktif) return;
        if (tanggal) {
          tampilHasil(hasil.daftarBarang, hasil.jumlahData);
        } else {
          tampilRiwayat(hasil.daftarBarang);
          setJumlahData(hasil.jumlahData);
        }
        setJumlahHalaman(hasil.jumlahHalaman);
      } catch (err) {
        if (!aktif) return;
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Gagal memuat riwayat barang di Beranda.";
        tampilkanToast(pesan, "error");
      } finally {
        if (aktif) setMemuat(false);
      }
    })();
    return () => {
      aktif = false;
    };
  }, [nomorHalaman, tanggal, tampilHasil, tampilRiwayat, tampilkanToast]);

  const klikTautanTelusuri = () => {
    setBukaTelusuriTanggal((prev) => {
      const selanjutnya = !prev;
      if (!selanjutnya) {
        setTanggal("");
        setNomorHalaman(1);
      } else {
        window.setTimeout(() => inputTanggalRef.current?.focus(), 0);
      }
      return selanjutnya;
    });
  };

  const grupPerTanggal = kelompokkanPerTanggal(daftarBarang);

  const tampil = (peran: string) => (
    <section aria-labelledby="judul-beranda" data-peran={peran}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-beranda"
          className="font-sans text-[26px] md:text-[30px] font-bold leading-tight tracking-[-0.025em] text-homey-dark"
        >
          Beranda
        </h1>
        <button
          type="button"
          onClick={klikTautanTelusuri}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-homey-forest transition-colors duration-150 hover:bg-homey-soft-tint/70 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
        >
          <Calendar className="h-4 w-4" strokeWidth={1.65} aria-hidden="true" />
          {bukaTelusuriTanggal
            ? "Tutup telusuri tanggal"
            : "Telusuri per tanggal"}
        </button>
      </div>

      {bukaTelusuriTanggal && (
        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div className="min-w-[200px] max-w-[280px] flex-1">
            <Label htmlFor="beranda-pilih-tanggal" className="mb-1.5">
              Pilih tanggal
            </Label>
            <DatePicker
              ref={inputTanggalRef}
              id="beranda-pilih-tanggal"
              value={tanggal}
              onChange={(tgl) => {
                setTanggal(tgl);
                setNomorHalaman(1);
              }}
            />
          </div>
          {tanggal && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTanggal("");
                setNomorHalaman(1);
              }}
            >
              Tampilkan Semua
            </Button>
          )}
        </div>
      )}

      {tanggal && !memuat && jumlahData > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarBarang.length} dari {jumlahData} data pada{" "}
          {formatTanggalIndo(tanggal)}
        </p>
      )}

      {memuat && tampilkanSkeleton ? (
        <SkeletonGridBarang tampilkanAksi={false} jumlahKartu={8} />
      ) : memuat && daftarBarang.length === 0 ? (
        <div className="min-h-[380px]" aria-busy="true" />
      ) : daftarBarang.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-homey-soft-border bg-white p-12 text-center text-[14px] text-homey-muted">
          Data tidak ditemukan
        </p>
      ) : (
        <div
          aria-busy={memuat || undefined}
          className={memuat ? "opacity-70 transition-opacity duration-150" : ""}
        >
          {grupPerTanggal.map((grup) => (
            <div key={grup.tanggal} className="mb-8">
              <h2 className="mb-4 inline-flex items-center rounded-full bg-homey-soft-tint px-3.5 py-1 font-sans text-[13px] font-semibold tabular-nums text-homey-forest">
                {formatTanggalIndo(grup.tanggal)}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
                {grup.daftarBarang.map((dataBarang) => (
                  <KartuBarang
                    key={dataBarang.idBarang}
                    barang={dataBarang}
                    tampilkanAksi={false}
                  />
                ))}
              </div>
            </div>
          ))}

          <PaginationBar
            currentPage={nomorHalaman}
            totalPages={jumlahHalaman}
            onPageChange={(halamanBaru) => {
              setNomorHalaman(halamanBaru);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}
    </section>
  );

  return tampil(akun?.peran ?? "karyawan");
}
