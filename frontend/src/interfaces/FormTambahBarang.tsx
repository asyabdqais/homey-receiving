import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { FormulirBarangMasuk } from "@/components/FormulirBarangMasuk";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError } from "@/services/ApiClient";

interface FormTambahBarangProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FormTambahBarang({
  open,
  onOpenChange,
}: FormTambahBarangProps) {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();

  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (open) {
      setErrorServer("");
      setResetKey((prev) => prev + 1);
    }
  }, [open]);

  const handleOpenChange = (terbuka: boolean) => {
    if (sedangMenyimpan && !terbuka) return;
    onOpenChange(terbuka);
  };

  const handleSimpan = async (formData: FormData) => {
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      await apiClient.tambahBarang(formData);
      tampilkanToast("Data barang masuk berhasil disimpan", "success");
      onOpenChange(false);
      navigate("/");
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan data barang masuk.";
      setErrorServer(pesan);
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
              Formulir Tambah Barang Masuk
            </DialogTitle>
            <DialogDescription className="sr-only">
              Isi data barang yang baru diterima beserta satu foto barang.
            </DialogDescription>
          </div>
          <button
            type="button"
            disabled={sedangMenyimpan}
            onClick={() => handleOpenChange(false)}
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
          onSimpan={handleSimpan}
          onBatal={() => handleOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
