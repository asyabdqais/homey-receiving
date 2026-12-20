import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { FormulirBarangMasuk } from "@/components/FormulirBarangMasuk";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

interface FormUbahBarangProps {
  idBarang: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBerhasil: () => void;
}

export function FormUbahBarang({
  idBarang,
  open,
  onOpenChange,
  onBerhasil,
}: FormUbahBarangProps) {
  const { akun } = useAuth();
  const { tampilkanToast } = useToast();

  const [dataBarang, setDataBarang] = useState<BarangMasuk | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");

  const onOpenChangeRef = useRef(onOpenChange);
  const onBerhasilRef = useRef(onBerhasil);
  onOpenChangeRef.current = onOpenChange;
  onBerhasilRef.current = onBerhasil;

  useEffect(() => {
    if (!open || !idBarang) {
      setDataBarang(null);
      setErrorServer("");
      setMemuat(false);
      return;
    }

    let aktif = true;
    async function ambilDetail() {
      setMemuat(true);
      setErrorServer("");
      setDataBarang(null);
      try {
        const detail = await apiClient.ambilDetailBarang(idBarang as string);
        if (!aktif) return;
        if (!detail.boleh_ubah) {
          const bukanMilikSendiri =
            akun?.peran !== "administrator" && detail.penambah !== akun?.id_akun;
          tampilkanToast(
            bukanMilikSendiri
              ? "Anda tidak memiliki hak akses untuk mengubah data barang ini."
              : "Batas waktu perubahan 15 menit sudah terlewati",
            "error"
          );
          onOpenChangeRef.current(false);
          onBerhasilRef.current();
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
    }

    void ambilDetail();
    return () => {
      aktif = false;
    };
  }, [open, idBarang, akun?.id_akun, akun?.peran, tampilkanToast]);

  const handleOpenChange = (terbuka: boolean) => {
    if (sedangMenyimpan && !terbuka) return;
    onOpenChange(terbuka);
  };

  const handleSimpan = async (formData: FormData) => {
    if (!idBarang) return;
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      await apiClient.ubahBarang(idBarang, formData);
      tampilkanToast("Data barang masuk berhasil diperbarui", "success");
      onOpenChange(false);
      onBerhasil();
    } catch (err) {
      if (err instanceof ApiError) {
        // UC-06 E2: Batas waktu perubahan 15 menit terlewati
        if (
          err.code === "TIME_LIMIT_EXCEEDED" ||
          err.message.includes("15 menit")
        ) {
          tampilkanToast(
            "Batas waktu perubahan 15 menit sudah terlewati",
            "error"
          );
          onOpenChange(false);
          onBerhasil();
          return;
        }
        // UC-06 E1: Data tidak valid — formulir tetap terbuka
        setErrorServer(err.message);
      } else {
        setErrorServer("Gagal memperbarui data barang masuk.");
      }
    } finally {
      setSedangMenyimpan(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[min(780px,calc(100vw-32px))] p-6 md:p-8">
        <DialogHeader className="mb-6 flex-row items-start justify-between space-y-0">
          <div>
            <DialogTitle className="text-[22px]">
              Formulir Ubah Barang Masuk
            </DialogTitle>
            <DialogDescription className="sr-only">
              Perbarui data barang masuk yang sudah tersimpan.
            </DialogDescription>
          </div>
          <button
            type="button"
            disabled={sedangMenyimpan}
            onClick={() => handleOpenChange(false)}
            aria-label="Tutup formulir ubah barang masuk"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DialogHeader>

        {memuat || !dataBarang ? (
          <div
            role="status"
            className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 text-[14px] text-homey-muted"
          >
            <Loader2
              className="h-5 w-5 animate-spin text-homey-forest"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Memuat data barang...</span>
          </div>
        ) : (
          <FormulirBarangMasuk
            key={dataBarang.id_barang}
            judul="Formulir Ubah Barang Masuk"
            modeUbah={true}
            inModal={true}
            dataAwal={dataBarang}
            sedangMenyimpan={sedangMenyimpan}
            errorServer={errorServer}
            onSimpan={handleSimpan}
            onBatal={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
