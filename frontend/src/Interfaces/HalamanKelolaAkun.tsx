import React, { useCallback, useEffect, useState } from "react";
import { Navigate, type NavigateFunction } from "react-router-dom";
import {
  SkeletonTabelAkun,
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
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatLabelPeran, formatTanggalIndo } from "@/lib/utils";
import { type Akun, apiClient, ApiError } from "@/services/ApiClient";

type ModeDialogAkun = "tambah" | "ubah" | "sandi" | "hapus" | null;
type BidangErrorAkun =
  | "namaLengkap"
  | "namaPengguna"
  | "kataSandi"
  | "konfirmasiKataSandi"
  | "toast";

/**
 * UC-02: Aksi navigasi menu Kelola Akun (dipanggil oleh sidebar/navbar).
 */
export function klikMenuKelolaAkun(navigate: NavigateFunction): void {
  navigate("/kelola-akun");
}

/**
 * <<boundary>> HalamanKelolaAkun (paket Interfaces — UC-02 Registrasi & Kelola Akun).
 */
export function HalamanKelolaAkun() {
  const { isAdministrator } = useAuth();
  const { tampilkanToast } = useToast();

  const [daftarAkunState, setDaftarAkunState] = useState<Akun[]>([]);
  const [memuat, setMemuat] = useState(true);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const [modeDialog, setModeDialog] = useState<ModeDialogAkun>(null);
  const [akunDipilih, setAkunDipilih] = useState<Akun | null>(null);
  const [namaKonfirmasiHapus, setNamaKonfirmasiHapus] = useState("");
  const [sedangMemproses, setSedangMemproses] = useState(false);

  // State input form dialog
  const [nilaiNamaLengkap, setNilaiNamaLengkap] = useState("");
  const [nilaiNamaPengguna, setNilaiNamaPengguna] = useState("");
  const [nilaiKataSandi, setNilaiKataSandi] = useState("");
  const [nilaiKonfirmasiKataSandi, setNilaiKonfirmasiKataSandi] = useState("");

  // State error inline
  const [errNamaLengkap, setErrNamaLengkap] = useState("");
  const [errNamaPengguna, setErrNamaPengguna] = useState("");
  const [errKataSandi, setErrKataSandi] = useState("");
  const [errKonfirmasi, setErrKonfirmasi] = useState("");

  const tampilDaftarAkun = useCallback((daftarAkun: Akun[]) => {
    setDaftarAkunState(daftarAkun);
  }, []);

  const tampilPesanBerhasil = useCallback(
    (pesan = "Kata sandi berhasil diganti") => {
      tampilkanToast(pesan, "success");
    },
    [tampilkanToast]
  );

  const tampilPesanKesalahan = useCallback(
    (pesan: string, bidang: BidangErrorAkun = "toast") => {
      if (bidang === "namaLengkap") {
        setErrNamaLengkap(pesan);
      } else if (bidang === "namaPengguna") {
        setErrNamaPengguna(pesan);
      } else if (bidang === "kataSandi") {
        setErrKataSandi(pesan);
      } else if (bidang === "konfirmasiKataSandi") {
        setErrKonfirmasi(pesan);
      } else {
        tampilkanToast(pesan, "error");
      }
    },
    [tampilkanToast]
  );

  const tutupDialog = () => {
    if (sedangMemproses) return;
    setModeDialog(null);
    setAkunDipilih(null);
    setNamaKonfirmasiHapus("");
    setNilaiNamaLengkap("");
    setNilaiNamaPengguna("");
    setNilaiKataSandi("");
    setNilaiKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
  };

  const klikBatal = () => {
    tutupDialog();
  };

  useEffect(() => {
    if (!isAdministrator) return;
    let aktif = true;
    void (async () => {
      setMemuat(true);
      try {
        const data = await apiClient.ambilDaftarAkun();
        if (aktif) tampilDaftarAkun(data);
      } catch (err) {
        if (!aktif) return;
        const pesan =
          err instanceof ApiError ? err.message : "Gagal memuat daftar akun.";
        tampilPesanKesalahan(pesan, "toast");
      } finally {
        if (aktif) setMemuat(false);
      }
    })();
    return () => {
      aktif = false;
    };
  }, [isAdministrator, tampilDaftarAkun, tampilPesanKesalahan]);

  if (!isAdministrator) {
    return <Navigate to="/" replace />;
  }

  const tampilFormTambahAkun = () => {
    setNilaiNamaLengkap("");
    setNilaiNamaPengguna("");
    setNilaiKataSandi("");
    setNilaiKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
    setAkunDipilih(null);
    setModeDialog("tambah");
  };

  const tampilFormUbahAkun = (namaLengkap: string, namaPengguna: string) => {
    setNilaiKataSandi("");
    setNilaiKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
    setNilaiNamaLengkap(namaLengkap);
    setNilaiNamaPengguna(namaPengguna);
    setModeDialog("ubah");
  };

  const tampilFormGantiKataSandi = () => {
    setNilaiNamaLengkap("");
    setNilaiNamaPengguna("");
    setNilaiKataSandi("");
    setNilaiKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
    setModeDialog("sandi");
  };

  const tampilKonfirmasiHapus = (namaAkun: string) => {
    setNilaiNamaLengkap("");
    setNilaiNamaPengguna("");
    setNilaiKataSandi("");
    setNilaiKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
    setNamaKonfirmasiHapus(namaAkun);
    setModeDialog("hapus");
  };

  const klikTambahAkun = () => {
    tampilFormTambahAkun();
  };

  const klikUbah = async (idAkun: string) => {
    const lokal = daftarAkunState.find((a) => a.idAkun === idAkun);
    try {
      const detail = await apiClient.ambilDataAkun(idAkun);
      setAkunDipilih(detail);
      tampilFormUbahAkun(detail.namaLengkap, detail.namaPengguna);
    } catch (err) {
      if (lokal) {
        setAkunDipilih(lokal);
        tampilFormUbahAkun(lokal.namaLengkap, lokal.namaPengguna);
      } else {
        const pesan =
          err instanceof ApiError ? err.message : "Akun tidak ditemukan";
        tampilPesanKesalahan(pesan, "toast");
      }
    }
  };

  const klikGantiKataSandi = (idAkun: string) => {
    const target = daftarAkunState.find((a) => a.idAkun === idAkun);
    if (!target) return;
    setAkunDipilih(target);
    tampilFormGantiKataSandi();
  };

  const klikHapus = (idAkun: string) => {
    const target = daftarAkunState.find((a) => a.idAkun === idAkun);
    if (!target) return;
    setAkunDipilih(target);
    tampilKonfirmasiHapus(target.namaLengkap);
  };

  const inputDataAkun = (
    namaLengkap: string,
    namaPengguna: string,
    kataSandi: string,
    konfirmasiKataSandi: string
  ) => {
    if (namaLengkap !== nilaiNamaLengkap) {
      setNilaiNamaLengkap(namaLengkap);
      if (errNamaLengkap) setErrNamaLengkap("");
    }
    if (namaPengguna !== nilaiNamaPengguna) {
      setNilaiNamaPengguna(namaPengguna);
      if (errNamaPengguna) setErrNamaPengguna("");
    }
    if (kataSandi !== nilaiKataSandi) {
      setNilaiKataSandi(kataSandi);
      if (errKataSandi) setErrKataSandi("");
    }
    if (konfirmasiKataSandi !== nilaiKonfirmasiKataSandi) {
      setNilaiKonfirmasiKataSandi(konfirmasiKataSandi);
      if (errKonfirmasi) setErrKonfirmasi("");
    }
  };

  const inputPerubahanAkun = (namaLengkap: string, namaPengguna: string) => {
    if (namaLengkap !== nilaiNamaLengkap) {
      setNilaiNamaLengkap(namaLengkap);
      if (errNamaLengkap) setErrNamaLengkap("");
    }
    if (namaPengguna !== nilaiNamaPengguna) {
      setNilaiNamaPengguna(namaPengguna);
      if (errNamaPengguna) setErrNamaPengguna("");
    }
  };

  const inputKataSandiBaru = (
    kataSandi: string,
    konfirmasiKataSandi: string
  ) => {
    if (kataSandi !== nilaiKataSandi) {
      setNilaiKataSandi(kataSandi);
      if (errKataSandi) setErrKataSandi("");
    }
    if (konfirmasiKataSandi !== nilaiKonfirmasiKataSandi) {
      setNilaiKonfirmasiKataSandi(konfirmasiKataSandi);
      if (errKonfirmasi) setErrKonfirmasi("");
    }
  };

  // UC-02: Tambah Akun Baru
  const klikSimpanAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");

    let ok = true;
    if (!nilaiNamaLengkap.trim()) {
      tampilPesanKesalahan("Nama lengkap wajib diisi", "namaLengkap");
      ok = false;
    }
    if (!nilaiNamaPengguna.trim()) {
      tampilPesanKesalahan("Nama pengguna wajib diisi", "namaPengguna");
      ok = false;
    }
    if (!nilaiKataSandi.trim()) {
      tampilPesanKesalahan("Kata sandi wajib diisi", "kataSandi");
      ok = false;
    }
    if (!nilaiKonfirmasiKataSandi.trim()) {
      tampilPesanKesalahan(
        "Konfirmasi kata sandi wajib diisi",
        "konfirmasiKataSandi"
      );
      ok = false;
    }
    if (!ok) return;

    if (nilaiKataSandi !== nilaiKonfirmasiKataSandi) {
      tampilPesanKesalahan("Kata sandi tidak cocok", "konfirmasiKataSandi");
      return;
    }
    if (nilaiKataSandi.length < 8) {
      tampilPesanKesalahan("Kata sandi minimal 8 karakter", "kataSandi");
      return;
    }

    setSedangMemproses(true);
    try {
      await apiClient.simpanAkunBaru({
        namaLengkap: nilaiNamaLengkap.trim(),
        namaPengguna: nilaiNamaPengguna.trim(),
        kataSandi: nilaiKataSandi,
        konfirmasiKataSandi: nilaiKonfirmasiKataSandi,
      });
      setModeDialog(null);
      setNilaiNamaLengkap("");
      setNilaiNamaPengguna("");
      setNilaiKataSandi("");
      setNilaiKonfirmasiKataSandi("");
      const dataTerbaru = await apiClient.ambilDaftarAkun();
      tampilDaftarAkun(dataTerbaru);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message.toLowerCase().includes("nama pengguna")) {
          tampilPesanKesalahan(err.message, "namaPengguna");
        } else if (err.message.toLowerCase().includes("cocok")) {
          tampilPesanKesalahan(err.message, "konfirmasiKataSandi");
        } else if (err.message.toLowerCase().includes("karakter")) {
          tampilPesanKesalahan(err.message, "kataSandi");
        } else {
          tampilPesanKesalahan(err.message, "toast");
        }
      } else {
        tampilPesanKesalahan("Gagal menyimpan akun baru.", "toast");
      }
    } finally {
      setSedangMemproses(false);
    }
  };

  // UC-02: Simpan perubahan Ubah Akun atau Ganti Kata Sandi Karyawan
  const klikSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!akunDipilih) return;

    if (modeDialog === "ubah") {
      setErrNamaLengkap("");
      setErrNamaPengguna("");

      let ok = true;
      if (!nilaiNamaLengkap.trim()) {
        tampilPesanKesalahan("Nama lengkap wajib diisi", "namaLengkap");
        ok = false;
      }
      if (!nilaiNamaPengguna.trim()) {
        tampilPesanKesalahan("Nama pengguna wajib diisi", "namaPengguna");
        ok = false;
      }
      if (!ok) return;

      setSedangMemproses(true);
      try {
        await apiClient.simpanPerubahan(akunDipilih.idAkun, {
          namaLengkap: nilaiNamaLengkap.trim(),
          namaPengguna: nilaiNamaPengguna.trim(),
        });
        setModeDialog(null);
        setAkunDipilih(null);
        setNilaiNamaLengkap("");
        setNilaiNamaPengguna("");
        const dataTerbaru = await apiClient.ambilDaftarAkun();
        tampilDaftarAkun(dataTerbaru);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.message.toLowerCase().includes("nama pengguna")) {
            tampilPesanKesalahan(err.message, "namaPengguna");
          } else {
            tampilPesanKesalahan(err.message, "toast");
          }
        } else {
          tampilPesanKesalahan("Gagal memperbarui data akun.", "toast");
        }
      } finally {
        setSedangMemproses(false);
      }
      return;
    }

    if (modeDialog === "sandi") {
      setErrKataSandi("");
      setErrKonfirmasi("");

      if (!nilaiKataSandi) {
        tampilPesanKesalahan("Kata sandi baru wajib diisi", "kataSandi");
        return;
      }
      if (nilaiKataSandi.length < 8) {
        tampilPesanKesalahan("Kata sandi minimal 8 karakter", "kataSandi");
        return;
      }
      if (nilaiKataSandi !== nilaiKonfirmasiKataSandi) {
        tampilPesanKesalahan(
          "Konfirmasi kata sandi tidak cocok",
          "konfirmasiKataSandi"
        );
        return;
      }

      setSedangMemproses(true);
      try {
        const hasil = await apiClient.simpanKataSandi(akunDipilih.idAkun, {
          kataSandi: nilaiKataSandi,
          konfirmasiKataSandi: nilaiKonfirmasiKataSandi,
        });
        tampilPesanBerhasil(hasil.pesan || "Kata sandi berhasil diganti");
        setModeDialog(null);
        setAkunDipilih(null);
        setNilaiKataSandi("");
        setNilaiKonfirmasiKataSandi("");
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.message.toLowerCase().includes("cocok")) {
            tampilPesanKesalahan(err.message, "konfirmasiKataSandi");
          } else {
            tampilPesanKesalahan(err.message, "kataSandi");
          }
        } else {
          tampilPesanKesalahan("Gagal mengganti kata sandi.", "toast");
        }
      } finally {
        setSedangMemproses(false);
      }
    }
  };

  // UC-02: Soft Delete Akun Karyawan
  const klikYaHapus = async () => {
    if (!akunDipilih) return;
    setSedangMemproses(true);
    try {
      await apiClient.hapusAkun(akunDipilih.idAkun);
      setModeDialog(null);
      setAkunDipilih(null);
      setNamaKonfirmasiHapus("");
      const dataTerbaru = await apiClient.ambilDaftarAkun();
      tampilDaftarAkun(dataTerbaru);
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Terjadi gangguan sistem. Akun tetap tersimpan.";
      setModeDialog(null);
      setAkunDipilih(null);
      setNamaKonfirmasiHapus("");
      tampilPesanKesalahan(pesan, "toast");
    } finally {
      setSedangMemproses(false);
    }
  };

  return (
    <section aria-labelledby="judul-kelola-akun">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-kelola-akun"
          className="font-sans text-[26px] md:text-[30px] font-bold leading-tight tracking-[-0.025em] text-homey-dark"
        >
          Kelola Akun
        </h1>
        <Button type="button" onClick={klikTambahAkun}>
          + Tambah Akun
        </Button>
      </div>

      {memuat && tampilkanSkeleton ? (
        <SkeletonTabelAkun jumlahBaris={6} />
      ) : memuat && daftarAkunState.length === 0 ? (
        <div className="min-h-[280px]" aria-busy="true" />
      ) : (
        <div
          aria-busy={memuat || undefined}
          className={memuat ? "opacity-70 transition-opacity duration-150" : ""}
        >
          <Table>
            <TableHeader>
              <TableRow className="border-t-0 hover:bg-transparent">
                <TableHead>Nama</TableHead>
                <TableHead>Nama pengguna</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Tanggal dibuat</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftarAkunState.map((akunItem) => {
                const isBarisAdmin = akunItem.peran === "administrator";
                return (
                  <TableRow key={akunItem.idAkun}>
                    <TableCell className="font-semibold text-homey-dark">
                      {akunItem.namaLengkap}
                    </TableCell>
                    <TableCell className="text-homey-muted">
                      {akunItem.namaPengguna}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          isBarisAdmin
                            ? "inline-flex items-center rounded-full bg-homey-forest px-2.5 py-0.5 text-[12px] font-semibold text-white"
                            : "inline-flex items-center rounded-full bg-homey-soft-tint px-2.5 py-0.5 text-[12px] font-semibold text-homey-forest"
                        }
                      >
                        {formatLabelPeran(akunItem.peran)}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums text-homey-muted">
                      {formatTanggalIndo(akunItem.tanggalDibuat)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {/* Baris akun administrator tidak memiliki tombol aksi apa pun */}
                      {!isBarisAdmin && (
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void klikUbah(akunItem.idAkun)}
                          >
                            Ubah
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => klikGantiKataSandi(akunItem.idAkun)}
                          >
                            Ganti Kata Sandi
                          </Button>
                          <Button
                            type="button"
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => klikHapus(akunItem.idAkun)}
                          >
                            Hapus
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialog 1: Tambah Akun Baru */}
      <Dialog
        open={modeDialog === "tambah"}
        onOpenChange={(open) => !open && tutupDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Akun Baru</DialogTitle>
            <DialogDescription className="sr-only">
              Isi data akun karyawan baru.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={klikSimpanAkun} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-tambah-nama" className="mb-1.5">
                Nama lengkap
              </Label>
              <Input
                id="ak-tambah-nama"
                value={nilaiNamaLengkap}
                onChange={(e) =>
                  inputDataAkun(
                    e.target.value,
                    nilaiNamaPengguna,
                    nilaiKataSandi,
                    nilaiKonfirmasiKataSandi
                  )
                }
                hasError={!!errNamaLengkap}
                aria-describedby={
                  errNamaLengkap ? "err-ak-tambah-nama" : undefined
                }
              />
              {errNamaLengkap && (
                <p
                  id="err-ak-tambah-nama"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errNamaLengkap}
                </p>
              )}
            </div>

            <div className="mb-4">
              <Label htmlFor="ak-tambah-user" className="mb-1.5">
                Nama pengguna
              </Label>
              <Input
                id="ak-tambah-user"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={nilaiNamaPengguna}
                onChange={(e) =>
                  inputDataAkun(
                    nilaiNamaLengkap,
                    e.target.value,
                    nilaiKataSandi,
                    nilaiKonfirmasiKataSandi
                  )
                }
                hasError={!!errNamaPengguna}
                aria-describedby={
                  errNamaPengguna ? "err-ak-tambah-user" : undefined
                }
              />
              {errNamaPengguna && (
                <p
                  id="err-ak-tambah-user"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errNamaPengguna}
                </p>
              )}
            </div>

            <div className="mb-4">
              <Label htmlFor="ak-tambah-sandi" className="mb-1.5">
                Kata sandi
              </Label>
              <PasswordInput
                id="ak-tambah-sandi"
                value={nilaiKataSandi}
                onChange={(e) =>
                  inputDataAkun(
                    nilaiNamaLengkap,
                    nilaiNamaPengguna,
                    e.target.value,
                    nilaiKonfirmasiKataSandi
                  )
                }
                hasError={!!errKataSandi}
                aria-describedby={
                  errKataSandi ? "err-ak-tambah-sandi" : undefined
                }
              />
              {errKataSandi && (
                <p
                  id="err-ak-tambah-sandi"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errKataSandi}
                </p>
              )}
            </div>

            <div className="mb-3">
              <Label htmlFor="ak-tambah-konfirmasi" className="mb-1.5">
                Konfirmasi kata sandi
              </Label>
              <PasswordInput
                id="ak-tambah-konfirmasi"
                value={nilaiKonfirmasiKataSandi}
                onChange={(e) =>
                  inputDataAkun(
                    nilaiNamaLengkap,
                    nilaiNamaPengguna,
                    nilaiKataSandi,
                    e.target.value
                  )
                }
                hasError={!!errKonfirmasi}
                aria-describedby={
                  errKonfirmasi ? "err-ak-tambah-konfirmasi" : undefined
                }
              />
              {errKonfirmasi && (
                <p
                  id="err-ak-tambah-konfirmasi"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errKonfirmasi}
                </p>
              )}
            </div>

            <p className="mb-2 text-[13px] text-homey-muted">
              Peran akun: Karyawan
            </p>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={sedangMemproses}
                onClick={klikBatal}
              >
                Batal
              </Button>
              <Button type="submit" isLoading={sedangMemproses}>
                Simpan Akun
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog 2: Ubah Akun */}
      <Dialog
        open={modeDialog === "ubah"}
        onOpenChange={(open) => !open && tutupDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Akun</DialogTitle>
            <DialogDescription className="sr-only">
              Perbarui nama lengkap atau nama pengguna akun karyawan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={klikSimpan} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-ubah-nama" className="mb-1.5">
                Nama lengkap
              </Label>
              <Input
                id="ak-ubah-nama"
                value={nilaiNamaLengkap}
                onChange={(e) =>
                  inputPerubahanAkun(e.target.value, nilaiNamaPengguna)
                }
                hasError={!!errNamaLengkap}
                aria-describedby={
                  errNamaLengkap ? "err-ak-ubah-nama" : undefined
                }
              />
              {errNamaLengkap && (
                <p
                  id="err-ak-ubah-nama"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errNamaLengkap}
                </p>
              )}
            </div>

            <div className="mb-4">
              <Label htmlFor="ak-ubah-user" className="mb-1.5">
                Nama pengguna
              </Label>
              <Input
                id="ak-ubah-user"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={nilaiNamaPengguna}
                onChange={(e) =>
                  inputPerubahanAkun(nilaiNamaLengkap, e.target.value)
                }
                hasError={!!errNamaPengguna}
                aria-describedby={
                  errNamaPengguna ? "err-ak-ubah-user" : undefined
                }
              />
              {errNamaPengguna && (
                <p
                  id="err-ak-ubah-user"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errNamaPengguna}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={sedangMemproses}
                onClick={klikBatal}
              >
                Batal
              </Button>
              <Button type="submit" isLoading={sedangMemproses}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog 3: Ganti Kata Sandi */}
      <Dialog
        open={modeDialog === "sandi"}
        onOpenChange={(open) => !open && tutupDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ganti Kata Sandi</DialogTitle>
            <DialogDescription className="sr-only">
              Masukkan kata sandi baru minimal 8 karakter untuk akun karyawan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={klikSimpan} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-sandi-baru" className="mb-1.5">
                Kata sandi baru
              </Label>
              <PasswordInput
                id="ak-sandi-baru"
                value={nilaiKataSandi}
                onChange={(e) =>
                  inputKataSandiBaru(e.target.value, nilaiKonfirmasiKataSandi)
                }
                hasError={!!errKataSandi}
                aria-describedby={
                  errKataSandi ? "err-ak-sandi-baru" : undefined
                }
              />
              {errKataSandi && (
                <p
                  id="err-ak-sandi-baru"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errKataSandi}
                </p>
              )}
            </div>

            <div className="mb-4">
              <Label htmlFor="ak-sandi-konfirmasi" className="mb-1.5">
                Konfirmasi kata sandi
              </Label>
              <PasswordInput
                id="ak-sandi-konfirmasi"
                value={nilaiKonfirmasiKataSandi}
                onChange={(e) =>
                  inputKataSandiBaru(nilaiKataSandi, e.target.value)
                }
                hasError={!!errKonfirmasi}
                aria-describedby={
                  errKonfirmasi ? "err-ak-sandi-konfirmasi" : undefined
                }
              />
              {errKonfirmasi && (
                <p
                  id="err-ak-sandi-konfirmasi"
                  role="alert"
                  className="mt-1 text-[13px] text-homey-danger"
                >
                  {errKonfirmasi}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={sedangMemproses}
                onClick={klikBatal}
              >
                Batal
              </Button>
              <Button type="submit" isLoading={sedangMemproses}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog 4: Konfirmasi Hapus Akun */}
      <Dialog
        open={modeDialog === "hapus"}
        onOpenChange={(open) => !open && tutupDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus akun ini?</DialogTitle>
            <DialogDescription asChild>
              <div className="mt-2 text-[14px] text-homey-dark">
                {(namaKonfirmasiHapus || akunDipilih?.namaLengkap) && (
                  <p className="font-semibold text-homey-dark">
                    {namaKonfirmasiHapus || akunDipilih?.namaLengkap}
                  </p>
                )}
                <p className="mt-3 rounded-xl border border-homey-danger-border bg-homey-danger-tint px-3.5 py-2.5 text-[13.5px] font-medium leading-relaxed text-homey-danger">
                  Akun tidak bisa login lagi, sedangkan data barang yang pernah
                  ditambahkan tetap tersimpan.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={sedangMemproses}
              onClick={klikBatal}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={sedangMemproses}
              onClick={klikYaHapus}
            >
              Ya, hapus akun
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
