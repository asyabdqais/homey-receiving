import React, { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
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

export function HalamanKelolaAkun() {
  const { isAdministrator } = useAuth();
  const { tampilkanToast } = useToast();

  const [daftarAkun, setDaftarAkun] = useState<Akun[]>([]);
  const [memuat, setMemuat] = useState(true);
  const tampilkanSkeleton = useDelayedLoading(memuat, 150);

  const [modeDialog, setModeDialog] = useState<ModeDialogAkun>(null);
  const [akunDipilih, setAkunDipilih] = useState<Akun | null>(null);
  const [sedangMemproses, setSedangMemproses] = useState(false);

  // State input form dialog
  const [namaLengkap, setNamaLengkap] = useState("");
  const [namaPengguna, setNamaPengguna] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [konfirmasiKataSandi, setKonfirmasiKataSandi] = useState("");

  // State error inline
  const [errNamaLengkap, setErrNamaLengkap] = useState("");
  const [errNamaPengguna, setErrNamaPengguna] = useState("");
  const [errKataSandi, setErrKataSandi] = useState("");
  const [errKonfirmasi, setErrKonfirmasi] = useState("");

  const resetFormDialog = () => {
    setNamaLengkap("");
    setNamaPengguna("");
    setKataSandi("");
    setKonfirmasiKataSandi("");
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");
  };

  const tutupDialog = () => {
    if (sedangMemproses) return;
    setModeDialog(null);
    setAkunDipilih(null);
    resetFormDialog();
  };

  const muatDaftarAkun = useCallback(async () => {
    setMemuat(true);
    try {
      const data = await apiClient.ambilDaftarAkun();
      setDaftarAkun(data);
    } catch (err) {
      const pesan =
        err instanceof ApiError ? err.message : "Gagal memuat daftar akun.";
      tampilkanToast(pesan, "error");
    } finally {
      setMemuat(false);
    }
  }, [tampilkanToast]);

  useEffect(() => {
    if (isAdministrator) {
      void muatDaftarAkun();
    }
  }, [isAdministrator, muatDaftarAkun]);

  if (!isAdministrator) {
    return <Navigate to="/" replace />;
  }

  const bukaDialogTambah = () => {
    resetFormDialog();
    setAkunDipilih(null);
    setModeDialog("tambah");
  };

  const bukaDialogUbah = (target: Akun) => {
    resetFormDialog();
    setAkunDipilih(target);
    setNamaLengkap(target.nama_lengkap);
    setNamaPengguna(target.nama_pengguna);
    setModeDialog("ubah");
  };

  const bukaDialogGantiSandi = (target: Akun) => {
    resetFormDialog();
    setAkunDipilih(target);
    setModeDialog("sandi");
  };

  const bukaDialogHapus = (target: Akun) => {
    resetFormDialog();
    setAkunDipilih(target);
    setModeDialog("hapus");
  };

  // UC-02: Tambah Akun Baru
  const handleSimpanTambahAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrNamaLengkap("");
    setErrNamaPengguna("");
    setErrKataSandi("");
    setErrKonfirmasi("");

    let ok = true;
    if (!namaLengkap.trim()) {
      setErrNamaLengkap("Nama lengkap wajib diisi");
      ok = false;
    }
    if (!namaPengguna.trim()) {
      setErrNamaPengguna("Nama pengguna wajib diisi");
      ok = false;
    }
    if (!kataSandi.trim()) {
      setErrKataSandi("Kata sandi wajib diisi");
      ok = false;
    }
    if (!konfirmasiKataSandi.trim()) {
      setErrKonfirmasi("Konfirmasi kata sandi wajib diisi");
      ok = false;
    }
    if (!ok) return;

    if (kataSandi !== konfirmasiKataSandi) {
      setErrKonfirmasi("Kata sandi tidak cocok");
      return;
    }
    if (kataSandi.length < 8) {
      setErrKataSandi("Kata sandi minimal 8 karakter");
      return;
    }

    setSedangMemproses(true);
    try {
      await apiClient.tambahAkun({
        nama_lengkap: namaLengkap.trim(),
        nama_pengguna: namaPengguna.trim(),
        kata_sandi: kataSandi,
        konfirmasi_kata_sandi: konfirmasiKataSandi,
      });
      tampilkanToast("Akun baru berhasil disimpan", "success");
      setModeDialog(null);
      resetFormDialog();
      await muatDaftarAkun();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message.toLowerCase().includes("nama pengguna")) {
          setErrNamaPengguna(err.message);
        } else if (err.message.toLowerCase().includes("cocok")) {
          setErrKonfirmasi(err.message);
        } else if (err.message.toLowerCase().includes("karakter")) {
          setErrKataSandi(err.message);
        } else {
          tampilkanToast(err.message, "error");
        }
      } else {
        tampilkanToast("Gagal menyimpan akun baru.", "error");
      }
    } finally {
      setSedangMemproses(false);
    }
  };

  // UC-02: Ubah Akun
  const handleSimpanUbahAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!akunDipilih) return;

    setErrNamaLengkap("");
    setErrNamaPengguna("");

    let ok = true;
    if (!namaLengkap.trim()) {
      setErrNamaLengkap("Nama lengkap wajib diisi");
      ok = false;
    }
    if (!namaPengguna.trim()) {
      setErrNamaPengguna("Nama pengguna wajib diisi");
      ok = false;
    }
    if (!ok) return;

    setSedangMemproses(true);
    try {
      await apiClient.ubahAkun(akunDipilih.id_akun, {
        nama_lengkap: namaLengkap.trim(),
        nama_pengguna: namaPengguna.trim(),
      });
      tampilkanToast("Data akun berhasil diperbarui", "success");
      setModeDialog(null);
      setAkunDipilih(null);
      resetFormDialog();
      await muatDaftarAkun();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message.toLowerCase().includes("nama pengguna")) {
          setErrNamaPengguna(err.message);
        } else {
          tampilkanToast(err.message, "error");
        }
      } else {
        tampilkanToast("Gagal memperbarui data akun.", "error");
      }
    } finally {
      setSedangMemproses(false);
    }
  };

  // UC-02: Ganti Kata Sandi Karyawan
  const handleSimpanGantiSandi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!akunDipilih) return;

    setErrKataSandi("");
    setErrKonfirmasi("");

    if (!kataSandi) {
      setErrKataSandi("Kata sandi baru wajib diisi");
      return;
    }
    if (kataSandi.length < 8) {
      setErrKataSandi("Kata sandi minimal 8 karakter");
      return;
    }
    if (kataSandi !== konfirmasiKataSandi) {
      setErrKonfirmasi("Konfirmasi kata sandi tidak cocok");
      return;
    }

    setSedangMemproses(true);
    try {
      const res = await apiClient.gantiKataSandiAkun(akunDipilih.id_akun, {
        kata_sandi: kataSandi,
        konfirmasi_kata_sandi: konfirmasiKataSandi,
      });
      tampilkanToast(res.message || "Kata sandi berhasil diganti", "success");
      setModeDialog(null);
      setAkunDipilih(null);
      resetFormDialog();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message.toLowerCase().includes("cocok")) {
          setErrKonfirmasi(err.message);
        } else {
          setErrKataSandi(err.message);
        }
      } else {
        tampilkanToast("Gagal mengganti kata sandi.", "error");
      }
    } finally {
      setSedangMemproses(false);
    }
  };

  // UC-02: Soft Delete Akun Karyawan
  const handleKonfirmasiHapusAkun = async () => {
    if (!akunDipilih) return;
    setSedangMemproses(true);
    try {
      await apiClient.hapusAkun(akunDipilih.id_akun);
      tampilkanToast(
        `Akun ${akunDipilih.nama_lengkap} berhasil dihapus`,
        "success"
      );
      setModeDialog(null);
      setAkunDipilih(null);
      await muatDaftarAkun();
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Terjadi gangguan sistem. Akun tetap tersimpan.";
      setModeDialog(null);
      setAkunDipilih(null);
      tampilkanToast(pesan, "error");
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
        <Button type="button" onClick={bukaDialogTambah}>
          + Tambah Akun
        </Button>
      </div>

      {memuat && tampilkanSkeleton ? (
        <SkeletonTabelAkun jumlahBaris={6} />
      ) : memuat && daftarAkun.length === 0 ? (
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
              {daftarAkun.map((item) => {
                const isBarisAdmin = item.peran === "administrator";
                return (
                  <TableRow key={item.id_akun}>
                    <TableCell className="font-semibold text-homey-dark">
                      {item.nama_lengkap}
                    </TableCell>
                    <TableCell className="text-homey-muted">
                      {item.nama_pengguna}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          isBarisAdmin
                            ? "inline-flex items-center rounded-full bg-homey-forest px-2.5 py-0.5 text-[12px] font-semibold text-white"
                            : "inline-flex items-center rounded-full bg-homey-soft-tint px-2.5 py-0.5 text-[12px] font-semibold text-homey-forest"
                        }
                      >
                        {formatLabelPeran(item.peran)}
                      </span>
                    </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums text-homey-muted">
                    {formatTanggalIndo(item.tanggal_dibuat)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {/* Baris akun administrator tidak memiliki tombol aksi apa pun */}
                    {!isBarisAdmin && (
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => bukaDialogUbah(item)}
                        >
                          Ubah
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => bukaDialogGantiSandi(item)}
                        >
                          Ganti Kata Sandi
                        </Button>
                        <Button
                          type="button"
                          variant="dangerOutline"
                          size="sm"
                          onClick={() => bukaDialogHapus(item)}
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

          <form onSubmit={handleSimpanTambahAkun} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-tambah-nama" className="mb-1.5">
                Nama lengkap
              </Label>
              <Input
                id="ak-tambah-nama"
                value={namaLengkap}
                onChange={(e) => {
                  setNamaLengkap(e.target.value);
                  if (errNamaLengkap) setErrNamaLengkap("");
                }}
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
                value={namaPengguna}
                onChange={(e) => {
                  setNamaPengguna(e.target.value);
                  if (errNamaPengguna) setErrNamaPengguna("");
                }}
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
                value={kataSandi}
                onChange={(e) => {
                  setKataSandi(e.target.value);
                  if (errKataSandi) setErrKataSandi("");
                }}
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
                value={konfirmasiKataSandi}
                onChange={(e) => {
                  setKonfirmasiKataSandi(e.target.value);
                  if (errKonfirmasi) setErrKonfirmasi("");
                }}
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
                onClick={tutupDialog}
              >
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={sedangMemproses}
                loadingText="Menyimpan..."
              >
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

          <form onSubmit={handleSimpanUbahAkun} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-ubah-nama" className="mb-1.5">
                Nama lengkap
              </Label>
              <Input
                id="ak-ubah-nama"
                value={namaLengkap}
                onChange={(e) => {
                  setNamaLengkap(e.target.value);
                  if (errNamaLengkap) setErrNamaLengkap("");
                }}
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
                value={namaPengguna}
                onChange={(e) => {
                  setNamaPengguna(e.target.value);
                  if (errNamaPengguna) setErrNamaPengguna("");
                }}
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
                onClick={tutupDialog}
              >
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={sedangMemproses}
                loadingText="Menyimpan..."
              >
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

          <form onSubmit={handleSimpanGantiSandi} noValidate>
            <div className="mb-4">
              <Label htmlFor="ak-sandi-baru" className="mb-1.5">
                Kata sandi baru
              </Label>
              <PasswordInput
                id="ak-sandi-baru"
                value={kataSandi}
                onChange={(e) => {
                  setKataSandi(e.target.value);
                  if (errKataSandi) setErrKataSandi("");
                }}
                hasError={!!errKataSandi}
                aria-describedby={errKataSandi ? "err-ak-sandi-baru" : undefined}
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
                value={konfirmasiKataSandi}
                onChange={(e) => {
                  setKonfirmasiKataSandi(e.target.value);
                  if (errKonfirmasi) setErrKonfirmasi("");
                }}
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
                onClick={tutupDialog}
              >
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={sedangMemproses}
                loadingText="Menyimpan..."
              >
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
                {akunDipilih && (
                  <p className="font-semibold text-homey-dark">
                    {akunDipilih.nama_lengkap}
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
              onClick={tutupDialog}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              isLoading={sedangMemproses}
              loadingText="Menghapus..."
              onClick={handleKonfirmasiHapusAkun}
            >
              Ya, hapus akun
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
