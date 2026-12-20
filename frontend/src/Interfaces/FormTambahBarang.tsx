import { useCallback, useEffect, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { X } from "lucide-react";
import {
  FormulirBarangMasuk,
  type SnapshotInputBarang,
} from "@/components/FormulirBarangMasuk";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { halamanSebelumnya } from "@/Interfaces/HalamanSebelumnya";
import { Kamera } from "@/Interfaces/Kamera";
import { apiClient, ApiError } from "@/services/ApiClient";

interface LocationStateAsal {
  from?: string;
}

interface FormTambahBarangProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * UC-03: Aksi navigasi menuju Formulir Tambah Barang Masuk (membuka pop-up card di Data Barang Masuk).
 */
export function klikMenuTambahBarang(
  navigate: NavigateFunction,
  ruteAsal?: string
): void {
  const asal = ruteAsal && ruteAsal !== "/barang/tambah" ? ruteAsal : "/data-barang";
  try {
    window.sessionStorage.setItem("homey_halaman_sebelumnya", asal);
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
  navigate("/data-barang", { state: { bukaTambah: true, from: asal } });
}

/**
 * <<boundary>> FormTambahBarang (paket Interfaces — UC-03 Input Barang Masuk).
 * Ditampilkan sebagai pop-up card dialog yang dipicu dari tombol Tambah Barang Masuk
 * pada HalamanDataBarang.
 */
export function FormTambahBarang({
  open,
  onOpenChange,
}: FormTambahBarangProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const kameraRef = useRef<Kamera>(new Kamera());
  const draftInputRef = useRef<Omit<SnapshotInputBarang, "foto"> | null>(null);
  const pratinjauFotoRef = useRef<string>("");

  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");
  const [resetKey, setResetKey] = useState(0);

  const stateAsal = location.state as LocationStateAsal | null;

  useEffect(() => {
    if (open) {
      setErrorServer("");
      setResetKey((prev) => prev + 1);
    }
  }, [open]);

  const tampilPesanKesalahan = useCallback((pesan: string) => {
    setErrorServer(pesan);
  }, []);

  const tampilPratinjauFoto = useCallback((foto: string) => {
    pratinjauFotoRef.current = foto;
  }, []);

  const inputDataBarang = useCallback(
    (
      tanggalDiterima: string,
      namaBarang: string,
      kategori: string,
      jumlah: number,
      satuan: string,
      pemasok: string,
      catatan: string
    ) => {
      draftInputRef.current = {
        tanggalDiterima,
        namaBarang,
        kategori,
        jumlah,
        satuan,
        pemasok,
        catatan,
      };
    },
    []
  );

  const pilihFoto = useCallback(() => {
    setErrorServer("");
  }, []);

  const pilihAmbilFoto = useCallback(() => {
    setErrorServer("");
    kameraRef.current.klikBatal();
  }, []);

  const klikSimpan = async (formData: FormData) => {
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      const dataBaru = await apiClient.simpanBarang(formData);
      onOpenChange(false);
      navigate("/", { state: { dataBaru } });
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan data barang masuk.";
      tampilPesanKesalahan(pesan);
    } finally {
      setSedangMenyimpan(false);
    }
  };

  const klikBatal = () => {
    if (sedangMenyimpan) return;
    kameraRef.current.klikBatal();
    onOpenChange(false);
    if (stateAsal?.from && stateAsal.from !== "/data-barang") {
      halamanSebelumnya.tampil(navigate, stateAsal.from);
    }
  };

  const tampilForm = () => (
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
              Formulir Tambah Barang Masuk
            </DialogTitle>
            <DialogDescription className="sr-only">
              Isi data barang yang baru diterima beserta satu foto barang.
            </DialogDescription>
          </div>
          <button
            type="button"
            disabled={sedangMenyimpan}
            onClick={klikBatal}
            aria-label="Tutup formulir tambah barang masuk"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DialogHeader>

        <FormulirBarangMasuk
          key={resetKey}
          judul="Formulir Tambah Barang Masuk"
          modeUbah={false}
          inModal={true}
          sedangMenyimpan={sedangMenyimpan}
          errorServer={errorServer}
          kamera={kameraRef.current}
          onInputChange={(snapshot) =>
            inputDataBarang(
              snapshot.tanggalDiterima,
              snapshot.namaBarang,
              snapshot.kategori,
              snapshot.jumlah,
              snapshot.satuan,
              snapshot.pemasok,
              snapshot.catatan
            )
          }
          onPilihFoto={pilihFoto}
          onPilihAmbilFoto={pilihAmbilFoto}
          onPratinjauFoto={tampilPratinjauFoto}
          onSimpan={klikSimpan}
          onBatal={klikBatal}
        />
      </DialogContent>
    </Dialog>
  );

  return tampilForm();
}
