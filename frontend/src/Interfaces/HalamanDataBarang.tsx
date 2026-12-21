import { useCallback, useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { Search } from "lucide-react";
import { KartuBarang } from "@/components/KartuBarang";
import { FormTambahBarang } from "@/Interfaces/FormTambahBarang";
import { FormUbahBarang } from "@/Interfaces/FormUbahBarang";
import {
  SkeletonGridBarang,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/context/ToastContext";
import { formatTanggalIndo, kelompokkanPerTanggal } from "@/lib/utils";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

interface DataBarangLocationState {
  barangDiubah?: BarangMasuk;
  waktuHabisIdBarang?: string;
  bukaTambah?: boolean;
  ubahIdBarang?: string;
}

interface RingkasanKonfirmasiHapus {
  namaBarang: string;
  tanggalDiterima: string;
  jumlah: number;
}

/**
 * UC-05: Aksi navigasi menu Data Barang Masuk (dipanggil oleh sidebar/navbar).
 */
export function klikMenuDataBarang(navigate: NavigateFunction): void {
  navigate("/data-barang");
}

/**
 * <<boundary>> HalamanDataBarang (paket Interfaces — UC-05, UC-06, UC-07).
 */
export function HalamanDataBarang() {
  const navigate = useNavigate();
  const location = useLocation();
  const { tampilkanToast } = useToast();

  const [nilaiKataKunci, setNilaiKataKunci] = useState("");
  const [kataKunciDebounced, setKataKunciDebounced] = useState("");
  const [nilaiKategori, setNilaiKategori] = useState("");
  const [nilaiTanggal, setNilaiTanggal] = useState("");
  const [nomorHalamanAktif, setNomorHalamanAktif] = useState(1);

  const [daftarBarangState, setDaftarBarangState] = useState<BarangMasuk[]>([]);
  const [jumlahDataState, setJumlahDataState] = useState(0);
  const [jumlahHalaman, setJumlahHalaman] = useState(0);
  const [memuat, setMemuat] = useState(true);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const [dialogTambahTerbuka, setDialogTambahTerbuka] = useState(false);
  const [idBarangDiubah, setIdBarangDiubah] = useState<string | null>(null);
  const [versiMuat, setVersiMuat] = useState(0);
  const [targetHapus, setTargetHapus] = useState<BarangMasuk | null>(null);
  const [ringkasanHapus, setRingkasanHapus] =
    useState<RingkasanKonfirmasiHapus | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);

  useEffect(() => {
    const state = location.state as DataBarangLocationState | null;
    if (state?.bukaTambah) {
      setDialogTambahTerbuka(true);
      navigate(location.pathname, { replace: true, state: null });
    } else if (state?.ubahIdBarang) {
      setIdBarangDiubah(state.ubahIdBarang);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKataKunciDebounced(nilaiKataKunci);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [nilaiKataKunci]);

  const tampilKartuBarang = useCallback((daftarBarang: BarangMasuk[]) => {
    setDaftarBarangState(daftarBarang);
  }, []);

  const tampilDaftarBarang = useCallback((daftarBarang: BarangMasuk[]) => {
    setDaftarBarangState(daftarBarang);
  }, []);

  const tampilDaftarTanpaEdit = useCallback(
    (daftarBarang: BarangMasuk[], idBarangHabisWaktu?: string) => {
      setDaftarBarangState(
        daftarBarang.map((dataBarang) =>
          idBarangHabisWaktu && dataBarang.idBarang === idBarangHabisWaktu
            ? { ...dataBarang, bolehUbah: false }
            : dataBarang
        )
      );
    },
    []
  );

  const tampilHalaman = useCallback(
    (daftarBarang: BarangMasuk[], nomorHalaman: number) => {
      setDaftarBarangState(daftarBarang);
      setNomorHalamanAktif(nomorHalaman);
    },
    []
  );

  const tampilHasil = useCallback(
    (daftarBarang: BarangMasuk[], jumlahData: number) => {
      setDaftarBarangState(daftarBarang);
      setJumlahDataState(jumlahData);
    },
    []
  );

  const tampilBarangDiubah = useCallback(
    (dataBarang: BarangMasuk, pengubah: string, waktuDiubah: string) => {
      const diperbarui: BarangMasuk = {
        ...dataBarang,
        namaPengubah: pengubah || dataBarang.namaPengubah,
        waktuDiubah: waktuDiubah || dataBarang.waktuDiubah,
      };
      setDaftarBarangState((prev) => {
        const ada = prev.some((b) => b.idBarang === diperbarui.idBarang);
        if (!ada) return [diperbarui, ...prev];
        return prev.map((b) =>
          b.idBarang === diperbarui.idBarang ? diperbarui : b
        );
      });
    },
    []
  );

  const tampilPesanKesalahan = useCallback(
    (pesan: string) => {
      tampilkanToast(pesan, "error");
    },
    [tampilkanToast]
  );

  const tampilKonfirmasiHapus = (
    namaBarang: string,
    tanggalDiterima: string,
    jumlah: number
  ) => {
    setRingkasanHapus({ namaBarang, tanggalDiterima, jumlah });
  };

  const tutupDialog = () => {
    if (sedangMenghapus) return;
    setTargetHapus(null);
    setRingkasanHapus(null);
  };

  const klikBatal = () => {
    tutupDialog();
  };

  useEffect(() => {
    let aktif = true;
    const state = location.state as DataBarangLocationState | null;
    if (state?.barangDiubah) {
      tampilBarangDiubah(
        state.barangDiubah,
        state.barangDiubah.namaPengubah || "",
        state.barangDiubah.waktuDiubah || ""
      );
    }
    const idBarangHabisWaktu = state?.waktuHabisIdBarang;

    void (async () => {
      setMemuat(true);
      try {
        const adaFilter = Boolean(
          kataKunciDebounced || nilaiKategori || nilaiTanggal
        );
        const hasil = adaFilter
          ? await apiClient.cariBarang({
              kataKunci: kataKunciDebounced || undefined,
              kategori: nilaiKategori || undefined,
              tanggal: nilaiTanggal || undefined,
              nomorHalaman: nomorHalamanAktif,
              batasPerHalaman: 20,
            })
          : await apiClient.ambilDaftarBarang({
              nomorHalaman: nomorHalamanAktif,
              batasPerHalaman: 20,
            });
        if (!aktif) return;
        if (idBarangHabisWaktu) {
          tampilDaftarTanpaEdit(hasil.daftarBarang, idBarangHabisWaktu);
          setJumlahDataState(hasil.jumlahData);
        } else if (adaFilter) {
          tampilHasil(hasil.daftarBarang, hasil.jumlahData);
        } else if (nomorHalamanAktif > 1) {
          tampilHalaman(hasil.daftarBarang, hasil.nomorHalaman);
          setJumlahDataState(hasil.jumlahData);
        } else {
          tampilKartuBarang(hasil.daftarBarang);
          setJumlahDataState(hasil.jumlahData);
        }
        setJumlahHalaman(hasil.jumlahHalaman);
        if (hasil.jumlahHalaman > 0 && nomorHalamanAktif > hasil.jumlahHalaman) {
          setNomorHalamanAktif(hasil.jumlahHalaman);
        }
      } catch (err) {
        if (!aktif) return;
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Gagal memuat daftar data barang masuk.";
        tampilPesanKesalahan(pesan);
      } finally {
        if (aktif) setMemuat(false);
      }
    })();

    return () => {
      aktif = false;
    };
  }, [
    location.state,
    nomorHalamanAktif,
    kataKunciDebounced,
    nilaiKategori,
    nilaiTanggal,
    versiMuat,
    tampilBarangDiubah,
    tampilDaftarTanpaEdit,
    tampilHalaman,
    tampilHasil,
    tampilKartuBarang,
    tampilPesanKesalahan,
  ]);

  // Segarkan status tombol Edit karyawan (batas 15 menit) secara berkala tanpa kedipan
  useEffect(() => {
    let aktif = true;
    const interval = window.setInterval(() => {
      void (async () => {
        try {
          const adaFilter = Boolean(
            kataKunciDebounced || nilaiKategori || nilaiTanggal
          );
          const hasil = adaFilter
            ? await apiClient.cariBarang({
                kataKunci: kataKunciDebounced || undefined,
                kategori: nilaiKategori || undefined,
                tanggal: nilaiTanggal || undefined,
                nomorHalaman: nomorHalamanAktif,
                batasPerHalaman: 20,
              })
            : await apiClient.ambilDaftarBarang({
                nomorHalaman: nomorHalamanAktif,
                batasPerHalaman: 20,
              });
          if (!aktif) return;
          if (adaFilter) {
            tampilHasil(hasil.daftarBarang, hasil.jumlahData);
          } else if (nomorHalamanAktif > 1) {
            tampilHalaman(hasil.daftarBarang, hasil.nomorHalaman);
            setJumlahDataState(hasil.jumlahData);
          } else {
            tampilKartuBarang(hasil.daftarBarang);
            setJumlahDataState(hasil.jumlahData);
          }
          setJumlahHalaman(hasil.jumlahHalaman);
        } catch {
          // Abaikan kesalahan penyegaran latar belakang
        }
      })();
    }, 30000);
    return () => {
      aktif = false;
      window.clearInterval(interval);
    };
  }, [
    nomorHalamanAktif,
    kataKunciDebounced,
    nilaiKategori,
    nilaiTanggal,
    tampilHalaman,
    tampilHasil,
    tampilKartuBarang,
  ]);

  const klikTombolTambahBarang = () => {
    try {
      window.sessionStorage.setItem("homey_halaman_sebelumnya", "/data-barang");
    } catch {
      // Abaikan bila sessionStorage dibatasi
    }
    setDialogTambahTerbuka(true);
  };

  const inputKataKunci = (kataKunci: string) => {
    setNilaiKataKunci(kataKunci);
    setNomorHalamanAktif(1);
  };

  const pilihFilter = (kategori: string, tanggal: string) => {
    setNilaiKategori(kategori);
    setNilaiTanggal(tanggal);
    setNomorHalamanAktif(1);
  };

  const klikNomorHalaman = (nomorHalaman: number) => {
    setNomorHalamanAktif(nomorHalaman);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const klikEdit = (idBarang: string) => {
    setIdBarangDiubah(idBarang);
  };

  const klikHapus = (idBarang: string) => {
    const target = daftarBarangState.find((b) => b.idBarang === idBarang);
    if (!target) return;
    setTargetHapus(target);
    tampilKonfirmasiHapus(
      target.namaBarang,
      target.tanggalDiterima,
      target.jumlah
    );
  };

  const klikYaHapus = async () => {
    if (!targetHapus) return;
    setSedangMenghapus(true);
    try {
      await apiClient.hapusDataBarang(targetHapus.idBarang);
      setTargetHapus(null);
      setRingkasanHapus(null);
      setMemuat(true);
      const adaFilter = Boolean(
        kataKunciDebounced || nilaiKategori || nilaiTanggal
      );
      const hasil = adaFilter
        ? await apiClient.cariBarang({
            kataKunci: kataKunciDebounced || undefined,
            kategori: nilaiKategori || undefined,
            tanggal: nilaiTanggal || undefined,
            nomorHalaman: nomorHalamanAktif,
            batasPerHalaman: 20,
          })
        : await apiClient.ambilDaftarBarang({
            nomorHalaman: nomorHalamanAktif,
            batasPerHalaman: 20,
          });
      tampilDaftarBarang(hasil.daftarBarang);
      setJumlahDataState(hasil.jumlahData);
      setJumlahHalaman(hasil.jumlahHalaman);
      if (hasil.jumlahHalaman > 0 && nomorHalamanAktif > hasil.jumlahHalaman) {
        setNomorHalamanAktif(hasil.jumlahHalaman);
      }
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Terjadi gangguan sistem. Data tetap tersimpan.";
      setTargetHapus(null);
      setRingkasanHapus(null);
      tampilPesanKesalahan(pesan);
    } finally {
      setMemuat(false);
      setSedangMenghapus(false);
    }
  };

  const tampilPesanTidakDitemukan = () => (
    <p className="rounded-2xl border border-dashed border-homey-soft-border bg-white p-12 text-center text-[14px] text-homey-muted">
      Data tidak ditemukan
    </p>
  );

  const grupPerTanggal = kelompokkanPerTanggal(daftarBarangState);

  return (
    <section aria-labelledby="judul-data-barang">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-data-barang"
          className="font-sans text-[26px] md:text-[30px] font-bold leading-tight tracking-[-0.025em] text-homey-dark"
        >
          Data Barang Masuk
        </h1>
        <Button type="button" onClick={klikTombolTambahBarang}>
          Tambah Barang Masuk
        </Button>
      </div>

      {/* Bar Pencarian dan Filter */}
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="min-w-[220px] flex-[2]">
          <Label htmlFor="filter-cari-barang" className="mb-1.5">
            Cari barang
          </Label>
          <Input
            id="filter-cari-barang"
            placeholder="Nama barang atau pemasok"
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.6} />}
            value={nilaiKataKunci}
            onChange={(e) => inputKataKunci(e.target.value)}
          />
        </div>

        <div className="min-w-[170px] flex-1">
          <Label htmlFor="filter-kategori" className="mb-1.5">
            Kategori
          </Label>
          <Select
            value={nilaiKategori || "semua"}
            onValueChange={(val) =>
              pilihFilter(val === "semua" ? "" : val, nilaiTanggal)
            }
          >
            <SelectTrigger id="filter-kategori">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua</SelectItem>
              <SelectItem value="Belanjaan">Belanjaan</SelectItem>
              <SelectItem value="Paket">Paket</SelectItem>
              <SelectItem value="dan lainnya">dan lainnya</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-[170px] flex-1">
          <Label htmlFor="filter-tanggal" className="mb-1.5">
            Tanggal
          </Label>
          <DatePicker
            id="filter-tanggal"
            value={nilaiTanggal}
            onChange={(tgl) => pilihFilter(nilaiKategori, tgl)}
          />
        </div>
      </div>

      {!memuat && jumlahDataState > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarBarangState.length} dari {jumlahDataState} data
        </p>
      )}

      {memuat && tampilkanSkeleton ? (
        <SkeletonGridBarang tampilkanAksi={true} jumlahKartu={8} />
      ) : memuat && daftarBarangState.length === 0 ? (
        <div className="min-h-[380px]" aria-busy="true" />
      ) : daftarBarangState.length === 0 ? (
        tampilPesanTidakDitemukan()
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
                    tampilkanAksi={true}
                    onEdit={(b) => klikEdit(b.idBarang)}
                    onHapus={(b) => klikHapus(b.idBarang)}
                  />
                ))}
              </div>
            </div>
          ))}

          <PaginationBar
            currentPage={nomorHalamanAktif}
            totalPages={jumlahHalaman}
            onPageChange={klikNomorHalaman}
          />
        </div>
      )}

      {/* Pop-up Card Formulir Tambah Barang Masuk (UC-03) */}
      <FormTambahBarang
        open={dialogTambahTerbuka}
        onOpenChange={setDialogTambahTerbuka}
      />

      {/* Pop-up Card Formulir Ubah Barang Masuk (UC-06) */}
      <FormUbahBarang
        open={!!idBarangDiubah}
        idBarang={idBarangDiubah}
        onOpenChange={(terbuka) => {
          if (!terbuka) setIdBarangDiubah(null);
        }}
        onBerhasil={(barangDiubah) => {
          tampilBarangDiubah(
            barangDiubah,
            barangDiubah.namaPengubah || "",
            barangDiubah.waktuDiubah || ""
          );
          setVersiMuat((v) => v + 1);
        }}
        onBatasWaktuHabis={(idHabis) => {
          tampilDaftarTanpaEdit(daftarBarangState, idHabis);
          setVersiMuat((v) => v + 1);
        }}
      />

      {/* Dialog Konfirmasi Hapus Barang (UC-07) */}
      <Dialog
        open={!!targetHapus}
        onOpenChange={(terbuka) => !terbuka && tutupDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus data ini?</DialogTitle>
            <DialogDescription asChild>
              <div className="mt-2 text-[14px] text-homey-dark">
                {targetHapus && (
                  <p className="leading-relaxed tabular-nums">
                    <strong className="font-semibold">
                      {ringkasanHapus?.namaBarang ?? targetHapus.namaBarang}
                    </strong>
                    <br />
                    {formatTanggalIndo(
                      ringkasanHapus?.tanggalDiterima ??
                        targetHapus.tanggalDiterima
                    )}
                    <br />
                    {ringkasanHapus?.jumlah ?? targetHapus.jumlah}{" "}
                    {targetHapus.satuan}
                  </p>
                )}
                <p className="mt-3 rounded-xl border border-homey-danger-border bg-homey-danger-tint px-3.5 py-2.5 text-[13.5px] font-medium text-homey-danger">
                  Data tidak bisa dikembalikan.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={sedangMenghapus}
              onClick={klikBatal}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={sedangMenghapus}
              onClick={klikYaHapus}
            >
              Ya, hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
