import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FormulirBarangMasuk } from "@/components/FormulirBarangMasuk";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError } from "@/services/ApiClient";

interface LocationStateAsal {
  from?: string;
}

export function FormTambahBarang() {
  const navigate = useNavigate();
  const location = useLocation();
  const { tampilkanToast } = useToast();

  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");

  const stateAsal = location.state as LocationStateAsal | null;
  const halamanSebelumnya =
    stateAsal?.from && stateAsal.from !== "/barang/tambah"
      ? stateAsal.from
      : "/";

  const handleSimpan = async (formData: FormData) => {
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      await apiClient.tambahBarang(formData);
      tampilkanToast("Data barang masuk berhasil disimpan", "success");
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

  const handleBatal = () => {
    navigate(halamanSebelumnya);
  };

  return (
    <FormulirBarangMasuk
      judul="Formulir Tambah Barang Masuk"
      modeUbah={false}
      sedangMenyimpan={sedangMenyimpan}
      errorServer={errorServer}
      onSimpan={handleSimpan}
      onBatal={handleBatal}
    />
  );
}
