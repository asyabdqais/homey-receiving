import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FormulirBarangMasuk,
  type SnapshotInputBarang,
} from "@/components/FormulirBarangMasuk";
import {
  SkeletonFormulirBarang,
  useDelayedLoading,
} from "@/components/SkeletonHomey";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Kamera } from "@/Interfaces/Kamera";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

/**
 * <<boundary>> FormUbahBarang (paket Interfaces — UC-06 Ubah Data Barang Masuk).
 */
export function FormUbahBarang() {
  const { idBarang } = useParams<{ idBarang: string }>();
  const navigate = useNavigate();
  const { akun } = useAuth();
  const { tampilkanToast } = useToast();

  const kameraRef = useRef<Kamera>(new Kamera());
  const draftPerubahanRef = useRef<SnapshotInputBarang | null>(null);

  const [dataBarang, setDataBarang] = useState<BarangMasuk | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [errorServer, setErrorServer] = useState("");
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const tampilPesanBatasWaktu = useCallback(() => {
    tampilkanToast(
      "Batas waktu perubahan 15 menit sudah terlewati",
      "error"
    );
    navigate("/data-barang", {
      replace: true,
      state: { waktuHabisIdBarang: idBarang },
    });
  }, [idBarang, navigate, tampilkanToast]);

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
    let aktif = true;
    void (async () => {
      if (!idBarang) {
        navigate("/data-barang", { replace: true });
        return;
      }
      setMemuat(true);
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
            navigate("/data-barang", { replace: true });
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
        navigate("/data-barang", { replace: true });
      } finally {
        if (aktif) setMemuat(false);
      }
    })();
    return () => {
      aktif = false;
    };
  }, [akun, idBarang, navigate, tampilPesanBatasWaktu, tampilkanToast]);

  const klikSimpan = async (formData: FormData) => {
    if (!idBarang) return;
    setErrorServer("");
    setSedangMenyimpan(true);
    try {
      const barangDiubah = await apiClient.simpanPerubahan(idBarang, formData);
      navigate("/data-barang", { state: { barangDiubah } });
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
    kameraRef.current.klikBatal();
    navigate("/data-barang");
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

  if (memuat) {
    return tampilkanSkeleton ? (
      <SkeletonFormulirBarang />
    ) : (
      <div className="mx-auto min-h-[460px] max-w-[780px]" aria-busy="true" />
    );
  }

  if (!dataBarang) return null;

  return tampilForm(
    dataBarang.tanggalDiterima,
    dataBarang.namaBarang,
    dataBarang.kategori,
    dataBarang.jumlah,
    dataBarang.satuan,
    dataBarang.pemasok,
    dataBarang.foto,
    dataBarang.catatan || ""
  );
}
