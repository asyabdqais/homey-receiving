import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FormulirBarangMasuk } from "@/components/FormulirBarangMasuk";
import {
  SkeletonFormulirBarang,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

export function FormUbahBarang() {
  const { idBarang } = useParams<{ idBarang: string }>();
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();

  const [dataBarang, setDataBarang] = useState<BarangMasuk | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  useEffect(() => {
    let aktif = true;
    async function ambilDetail() {
      if (!idBarang) {
        navigate("/data-barang", { replace: true });
        return;
      }
      setMemuat(true);
      try {
        const detail = await apiClient.ambilDetailBarang(idBarang);
        if (!aktif) return;
        if (!detail.boleh_ubah) {
          tampilkanToast(
            "Batas waktu perubahan 15 menit sudah terlewati",
            "error"
          );
          navigate("/data-barang", { replace: true });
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
        navigate("/data-barang", { replace: true });
      } finally {
        if (aktif) setMemuat(false);
      }
    }

    void ambilDetail();
    return () => {
      aktif = false;
    };
  }, [idBarang, navigate, tampilkanToast]);

  const handleSimpan = async (formData: FormData) => {
    if (!idBarang) return;
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      await apiClient.ubahBarang(idBarang, formData);
      tampilkanToast("Data barang masuk berhasil diperbarui", "success");
      navigate("/data-barang");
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
          navigate("/data-barang", { replace: true });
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

  if (memuat) {
    return tampilkanSkeleton ? (
      <SkeletonFormulirBarang />
    ) : (
      <div className="mx-auto min-h-[460px] max-w-[780px]" aria-busy="true" />
    );
  }

  if (!dataBarang) return null;

  return (
    <FormulirBarangMasuk
      key={dataBarang.id_barang}
      judul="Formulir Ubah Barang Masuk"
      modeUbah={true}
      dataAwal={dataBarang}
      sedangMenyimpan={sedangMenyimpan}
      errorServer={errorServer}
      onSimpan={handleSimpan}
      onBatal={() => navigate("/data-barang")}
    />
  );
}
