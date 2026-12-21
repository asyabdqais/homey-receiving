import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  FormulirBarangMasuk,
  type SnapshotInputBarang,
} from "@/components/FormulirBarangMasuk";
import {
  SkeletonFormulirBarang,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Kamera } from "@/Interfaces/Kamera";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

interface FormUbahBarangProps {
  open: boolean;
  idBarang: string | null;
  onOpenChange: (open: boolean) => void;
  onBerhasil: (barangDiubah: BarangMasuk) => void;
  onBatasWaktuHabis: (idBarang: string) => void;
}

/**
 * <<boundary>> FormUbahBarang (paket Interfaces — UC-06 Ubah Data Barang Masuk).
 * Ditampilkan sebagai pop-up card dialog yang sama dengan FormTambahBarang
 * ketika pengguna menekan tombol Edit pada kartu di HalamanDataBarang.
 */
export function FormUbahBarang({
  open,
  idBarang,
  onOpenChange,
  onBerhasil,
  onBatasWaktuHabis,
}: FormUbahBarangProps) {
  const { akun } = useAuth();
  const { tampilkanToast } = useToast();

  const kameraRef = useRef<Kamera>(new Kamera());
  const draftPerubahanRef = useRef<SnapshotInputBarang | null>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  const onBatasWaktuHabisRef = useRef(onBatasWaktuHabis);
  onOpenChangeRef.current = onOpenChange;
  onBatasWaktuHabisRef.current = onBatasWaktuHabis;

  const [dataBarang, setDataBarang] = useState<BarangMasuk | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const tampilPesanBatasWaktu = useCallback(() => {
    tampilkanToast(
      "Batas waktu perubahan 15 menit sudah terlewati",
      "error"
    );
    kameraRef.current.klikBatal();
    onOpenChangeRef.current(false);
    if (idBarang) {
      onBatasWaktuHabisRef.current(idBarang);
    }
  }, [idBarang, tampilkanToast]);

  const tampilPesanKesalahan = useCallback((pesan: string) => {
    setErrorServer(pesan);
  }, []);

  const inputPerubahanBarang = useCallback(
    (
      tanggalDiterima: string,
      namaBarang: string,
      kategori: string,
      jumlah: number,
      satuan: string,
      pemasok: string,
      catatan: string,
      foto: string
    ) => {
      draftPerubahanRef.current = {
        tanggalDiterima,
        namaBarang,
        kategori,
        jumlah,
        satuan,
        pemasok,
        catatan,
        foto,
      };
    },
    []
  );

  useEffect(() => {
    if (!open || !idBarang) {
      setDataBarang(null);
      setErrorServer("");
      setMemuat(false);
      kameraRef.current.klikBatal();
      return;
    }

    let aktif = true;
    setErrorServer("");
    setDataBarang(null);
    setMemuat(true);

    void (async () => {
      try {
        const detail = await apiClient.ambilDataBarang(idBarang);
        if (!aktif) return;
        if (!detail.bolehUbah) {
          if (
            akun &&
            akun.peran !== "administrator" &&
            detail.penambah !== akun.idAkun
          ) {
            tampilkanToast(
              "Anda tidak memiliki hak akses untuk mengubah data barang ini.",
              "error"
            );
            onOpenChangeRef.current(false);
            return;
          }
          tampilPesanBatasWaktu();
          return;
        }
        setDataBarang(detail);
      } catch (err) {
        if (!aktif) return;
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Data barang tidak ditemukan.";
        tampilkanToast(pesan, "error");
        onOpenChangeRef.current(false);
      } finally {
        if (aktif) setMemuat(false);
      }
    })();

    return () => {
      aktif = false;
    };
  }, [open, idBarang, akun, tampilPesanBatasWaktu, tampilkanToast]);

  const klikSimpan = async (formData: FormData) => {
    if (!idBarang) return;
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      const barangDiubah = await apiClient.simpanPerubahan(idBarang, formData);
      kameraRef.current.klikBatal();
      onOpenChange(false);
      onBerhasil(barangDiubah);
    } catch (err) {
      if (err instanceof ApiError) {
        // UC-06 E2: Batas waktu perubahan 15 menit terlewati
        if (
          err.code === "TIME_LIMIT_EXCEEDED" ||
          err.message.includes("15 menit")
        ) {
          tampilPesanBatasWaktu();
          return;
        }
        // UC-06 E1: Data tidak valid — formulir tetap terbuka
        tampilPesanKesalahan(err.message);
      } else {
        tampilPesanKesalahan("Gagal memperbarui data barang masuk.");
      }
    } finally {
      setSedangMenyimpan(false);
    }
  };

  const klikBatal = () => {
    if (sedangMenyimpan) return;
    kameraRef.current.klikBatal();
    onOpenChange(false);
  };

  const tampilForm = (
    tanggalDiterima: string,
    namaBarang: string,
    kategori: string,
    jumlah: number,
    satuan: string,
    pemasok: string,
    foto: string,
    catatan: string
  ) => {
    if (!dataBarang) return null;
    const dataPrefill: BarangMasuk = {
      ...dataBarang,
      tanggalDiterima,
      namaBarang,
      kategori,
      jumlah,
      satuan,
      pemasok,
      foto,
      catatan: catatan || null,
    };
    return (
      <FormulirBarangMasuk
        key={dataBarang.idBarang}
        judul="Formulir Ubah Barang Masuk"
        modeUbah={true}
        inModal={true}
        dataAwal={dataPrefill}
        sedangMenyimpan={sedangMenyimpan}
        errorServer={errorServer}
        kamera={kameraRef.current}
        onInputChange={(snapshot) =>
          inputPerubahanBarang(
            snapshot.tanggalDiterima,
            snapshot.namaBarang,
            snapshot.kategori,
            snapshot.jumlah,
            snapshot.satuan,
            snapshot.pemasok,
            snapshot.catatan,
            snapshot.foto
          )
        }
        onSimpan={klikSimpan}
        onBatal={klikBatal}
      />
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(terbuka) => {
        if (!terbuka) {
          klikBatal();
        } else {
          onOpenChange(true);
        }
      }}
    >
      <DialogContent className="w-[min(780px,calc(100vw-32px))] p-6 md:p-8">
        <DialogHeader className="mb-6 flex-row items-start justify-between space-y-0">
          <div>
            <DialogTitle className="text-[22px]">
              Formulir Ubah Barang Masuk
            </DialogTitle>
            <DialogDescription className="sr-only">
              Perbarui data barang masuk yang dipilih.
            </DialogDescription>
          </div>
          <button
            type="button"
            disabled={sedangMenyimpan}
            onClick={klikBatal}
            aria-label="Tutup formulir ubah barang masuk"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DialogHeader>

        {memuat ? (
          tampilkanSkeleton ? (
            <SkeletonFormulirBarang inModal={true} />
          ) : (
            <div className="min-h-[420px]" aria-busy="true" />
          )
        ) : dataBarang ? (
          tampilForm(
            dataBarang.tanggalDiterima,
            dataBarang.namaBarang,
            dataBarang.kategori,
            dataBarang.jumlah,
            dataBarang.satuan,
            dataBarang.pemasok,
            dataBarang.foto,
            dataBarang.catatan || ""
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
