import React, { useEffect, useRef, useState } from "react";
import { DialogKamera } from "@/components/DialogKamera";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Kamera } from "@/Interfaces/Kamera";
import { apiClient, type BarangMasuk } from "@/services/ApiClient";

const KATEGORI_BAKU = ["Belanjaan", "Paket"] as const;
const SATUAN_BAKU = ["liter", "unit", "gram", "kilogram", "buah"] as const;
const MAX_FOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export interface NilaiFormulirBarang {
  tanggalDiterima: string;
  namaBarang: string;
  kategori: string;
  kategoriLainnya: string;
  jumlah: string;
  satuan: string;
  satuanLainnya: string;
  pemasok: string;
  catatan: string;
  fileFoto: File | null;
}

interface ErrorKolomBarang {
  tanggalDiterima?: string;
  namaBarang?: string;
  kategori?: string;
  jumlah?: string;
  satuan?: string;
  pemasok?: string;
  foto?: string;
}

export interface SnapshotInputBarang {
  tanggalDiterima: string;
  namaBarang: string;
  kategori: string;
  jumlah: number;
  satuan: string;
  pemasok: string;
  catatan: string;
  foto: string;
}

interface FormulirBarangMasukProps {
  judul: string;
  modeUbah?: boolean;
  inModal?: boolean;
  dataAwal?: BarangMasuk | null;
  sedangMenyimpan: boolean;
  errorServer?: string;
  kamera?: Kamera;
  onInputChange?: (snapshot: SnapshotInputBarang) => void;
  onPilihFoto?: () => void;
  onPilihAmbilFoto?: () => void;
  onPratinjauFoto?: (foto: string) => void;
  onSimpan: (formData: FormData) => Promise<void>;
  onBatal: () => void;
}

export function FormulirBarangMasuk({
  judul,
  modeUbah = false,
  inModal = false,
  dataAwal = null,
  sedangMenyimpan,
  errorServer,
  kamera,
  onInputChange,
  onPilihFoto,
  onPilihAmbilFoto,
  onPratinjauFoto,
  onSimpan,
  onBatal,
}: FormulirBarangMasukProps) {
  const isKategoriLainAwal =
    !!dataAwal?.kategori &&
    !KATEGORI_BAKU.includes(
      dataAwal.kategori as (typeof KATEGORI_BAKU)[number]
    );
  const isSatuanLainAwal =
    !!dataAwal?.satuan &&
    !SATUAN_BAKU.includes(dataAwal.satuan as (typeof SATUAN_BAKU)[number]);

  const [tanggalDiterima, setTanggalDiterima] = useState(
    dataAwal?.tanggalDiterima?.slice(0, 10) || ""
  );
  const [namaBarang, setNamaBarang] = useState(dataAwal?.namaBarang || "");
  const [kategori, setKategori] = useState(
    dataAwal?.kategori
      ? isKategoriLainAwal
        ? "dan lainnya"
        : dataAwal.kategori
      : ""
  );
  const [kategoriLainnya, setKategoriLainnya] = useState(
    isKategoriLainAwal ? dataAwal?.kategori || "" : ""
  );
  const [jumlah, setJumlah] = useState(
    dataAwal?.jumlah !== undefined ? String(dataAwal.jumlah) : ""
  );
  const [satuan, setSatuan] = useState(
    dataAwal?.satuan
      ? isSatuanLainAwal
        ? "dan lainnya"
        : dataAwal.satuan
      : ""
  );
  const [satuanLainnya, setSatuanLainnya] = useState(
    isSatuanLainAwal ? dataAwal?.satuan || "" : ""
  );
  const [pemasok, setPemasok] = useState(dataAwal?.pemasok || "");
  const [catatan, setCatatan] = useState(dataAwal?.catatan || "");
  const [fileFoto, setFileFoto] = useState<File | null>(null);
  const [pratinjauLokal, setPratinjauLokal] = useState<string>("");
  const [gambarLamaGagal, setGambarLamaGagal] = useState(false);

  const [errors, setErrors] = useState<ErrorKolomBarang>({});
  const [dialogKameraTerbuka, setDialogKameraTerbuka] = useState(false);

  const inputPilihFotoRef = useRef<HTMLInputElement | null>(null);
  const inputKameraFallbackRef = useRef<HTMLInputElement | null>(null);
  const onInputChangeRef = useRef(onInputChange);
  const onPratinjauFotoRef = useRef(onPratinjauFoto);
  onInputChangeRef.current = onInputChange;
  onPratinjauFotoRef.current = onPratinjauFoto;

  useEffect(() => {
    if (!fileFoto) {
      setPratinjauLokal("");
      onPratinjauFotoRef.current?.(
        dataAwal?.foto ? apiClient.resolveFotoUrl(dataAwal.foto) : ""
      );
      return;
    }
    const objUrl = URL.createObjectURL(fileFoto);
    setPratinjauLokal(objUrl);
    onPratinjauFotoRef.current?.(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [fileFoto, dataAwal?.foto]);

  useEffect(() => {
    const katEfektif = kategori === "dan lainnya" ? kategoriLainnya : kategori;
    const satEfektif = satuan === "dan lainnya" ? satuanLainnya : satuan;
    const jumlahAngka = Number(jumlah.replace(",", ".")) || 0;
    const fotoLabel = fileFoto?.name || dataAwal?.foto || "";
    onInputChangeRef.current?.({
      tanggalDiterima,
      namaBarang,
      kategori: katEfektif,
      jumlah: jumlahAngka,
      satuan: satEfektif,
      pemasok,
      catatan,
      foto: fotoLabel,
    });
  }, [
    tanggalDiterima,
    namaBarang,
    kategori,
    kategoriLainnya,
    jumlah,
    satuan,
    satuanLainnya,
    pemasok,
    catatan,
    fileFoto,
    dataAwal?.foto,
  ]);

  const terapkanFileFoto = (file: File | undefined) => {
    if (!file) return;
    setFileFoto(file);
    if (file.size > MAX_FOTO_BYTES) {
      setErrors((prev) => ({
        ...prev,
        foto: "Ukuran foto melebihi batas 2 MB",
      }));
    } else if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({
        ...prev,
        foto: "Berkas foto barang harus berupa gambar",
      }));
    } else {
      setErrors((prev) => ({ ...prev, foto: undefined }));
    }
  };

  const validasiFormulir = (): boolean => {
    const nextErr: ErrorKolomBarang = {};

    if (!tanggalDiterima.trim()) {
      nextErr.tanggalDiterima = "Tanggal diterima wajib diisi";
    }
    if (!namaBarang.trim()) {
      nextErr.namaBarang = "Nama barang wajib diisi";
    }

    if (!kategori) {
      nextErr.kategori = "Kolom wajib diisi";
    } else if (kategori === "dan lainnya" && !kategoriLainnya.trim()) {
      nextErr.kategori = "Jenis kategori wajib diisi";
    }

    const qRaw = jumlah.trim();
    if (!qRaw) {
      nextErr.jumlah = "Jumlah wajib diisi";
    } else {
      const qNum = Number(qRaw.replace(",", "."));
      if (Number.isNaN(qNum)) {
        nextErr.jumlah = "Jumlah harus berupa angka";
      } else if (qNum <= 0) {
        nextErr.jumlah = "Jumlah harus lebih dari 0";
      } else if (!/^\d+$/.test(qRaw)) {
        nextErr.jumlah = "Jumlah harus berupa bilangan bulat";
      }
    }

    if (!satuan) {
      nextErr.satuan = "Kolom wajib diisi";
    } else if (satuan === "dan lainnya" && !satuanLainnya.trim()) {
      nextErr.satuan = "Jenis satuan wajib diisi";
    }

    if (!pemasok.trim()) {
      nextErr.pemasok = "Pemasok atau pengirim wajib diisi";
    }

    if (!fileFoto && !modeUbah) {
      nextErr.foto = "Foto barang wajib dilampirkan";
    } else if (fileFoto && fileFoto.size > MAX_FOTO_BYTES) {
      nextErr.foto = "Ukuran foto melebihi batas 2 MB";
    } else if (fileFoto && !fileFoto.type.startsWith("image/")) {
      nextErr.foto = "Berkas foto barang harus berupa gambar";
    }

    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const prosesSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validasiFormulir()) return;

    const fd = new FormData();
    fd.append("tanggalDiterima", tanggalDiterima.trim());
    fd.append("namaBarang", namaBarang.trim());
    fd.append("kategori", kategori);
    if (kategori === "dan lainnya") {
      fd.append("kategoriLainnya", kategoriLainnya.trim());
    }
    fd.append("jumlah", jumlah.trim());
    fd.append("satuan", satuan);
    if (satuan === "dan lainnya") {
      fd.append("satuanLainnya", satuanLainnya.trim());
    }
    fd.append("pemasok", pemasok.trim());
    fd.append("catatan", catatan.trim());
    if (fileFoto) {
      fd.append("foto", fileFoto);
    }

    await onSimpan(fd);
  };

  const urlFotoLama =
    dataAwal?.foto && !gambarLamaGagal
      ? apiClient.resolveFotoUrl(dataAwal.foto)
      : "";
  const urlPratinjau = pratinjauLokal || urlFotoLama;
  const inisialPratinjau = (namaBarang || dataAwal?.namaBarang || "")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <>
      <form
        onSubmit={prosesSimpan}
        noValidate
        className={
          inModal
            ? "grid grid-cols-1 md:grid-cols-2 gap-x-6"
            : "mx-auto grid max-w-[780px] grid-cols-1 md:grid-cols-2 gap-x-6 rounded-2xl border border-homey-soft-border bg-white p-6 md:p-8 shadow-[0_1px_2px_rgba(24,36,29,0.04)]"
        }
      >
        {!inModal && (
          <h1 className="md:col-span-2 mb-6 font-sans text-[22px] font-bold leading-tight tracking-[-0.02em] text-homey-dark">
            {judul}
          </h1>
        )}

        {errorServer && (
          <div
            role="alert"
            className="md:col-span-2 mb-5 rounded-xl border border-homey-danger-border bg-homey-danger-tint px-4 py-3 text-[13.5px] font-medium text-homey-danger"
          >
            {errorServer}
          </div>
        )}

        {/* Tanggal diterima */}
        <div className="mb-4">
          <Label htmlFor="fm-tanggal" requiredMark className="mb-1">
            Tanggal diterima
          </Label>
          <DatePicker
            id="fm-tanggal"
            value={tanggalDiterima}
            onChange={(tgl) => {
              setTanggalDiterima(tgl);
              if (errors.tanggalDiterima) {
                setErrors((p) => ({ ...p, tanggalDiterima: undefined }));
              }
            }}
            hasError={!!errors.tanggalDiterima}
            aria-describedby={
              errors.tanggalDiterima ? "err-fm-tanggal" : undefined
            }
          />
          {errors.tanggalDiterima && (
            <p
              id="err-fm-tanggal"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.tanggalDiterima}
            </p>
          )}
        </div>

        {/* Nama barang */}
        <div className="mb-4">
          <Label htmlFor="fm-nama" requiredMark className="mb-1">
            Nama barang
          </Label>
          <Input
            id="fm-nama"
            value={namaBarang}
            onChange={(e) => {
              setNamaBarang(e.target.value);
              if (errors.namaBarang) {
                setErrors((p) => ({ ...p, namaBarang: undefined }));
              }
            }}
            hasError={!!errors.namaBarang}
            aria-describedby={errors.namaBarang ? "err-fm-nama" : undefined}
          />
          {errors.namaBarang && (
            <p
              id="err-fm-nama"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.namaBarang}
            </p>
          )}
        </div>

        {/* Kategori */}
        <div className="mb-4">
          <Label htmlFor="fm-kategori" requiredMark className="mb-1">
            Kategori
          </Label>
          <Select
            value={kategori}
            onValueChange={(v) => {
              setKategori(v);
              if (v !== "dan lainnya") setKategoriLainnya("");
              if (errors.kategori) {
                setErrors((p) => ({ ...p, kategori: undefined }));
              }
            }}
          >
            <SelectTrigger
              id="fm-kategori"
              hasError={!!errors.kategori}
              aria-describedby={errors.kategori ? "err-fm-kategori" : undefined}
            >
              <SelectValue placeholder="Pilih kategori" />
            </SelectTrigger>
            <SelectContent>
              {KATEGORI_BAKU.map((kat) => (
                <SelectItem key={kat} value={kat}>
                  {kat}
                </SelectItem>
              ))}
              <SelectItem value="dan lainnya">dan lainnya</SelectItem>
            </SelectContent>
          </Select>
          {kategori === "dan lainnya" && (
            <Input
              id="fm-kategori-lainnya"
              aria-label="Ketik kategori"
              placeholder="Ketik kategori"
              value={kategoriLainnya}
              onChange={(e) => {
                setKategoriLainnya(e.target.value);
                if (errors.kategori) {
                  setErrors((p) => ({ ...p, kategori: undefined }));
                }
              }}
              hasError={!!errors.kategori}
              className="mt-2"
            />
          )}
          {errors.kategori && (
            <p
              id="err-fm-kategori"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.kategori}
            </p>
          )}
        </div>

        {/* Jumlah */}
        <div className="mb-4">
          <Label htmlFor="fm-jumlah" requiredMark className="mb-1">
            Jumlah
          </Label>
          <Input
            id="fm-jumlah"
            inputMode="numeric"
            value={jumlah}
            onChange={(e) => {
              setJumlah(e.target.value);
              if (errors.jumlah) {
                setErrors((p) => ({ ...p, jumlah: undefined }));
              }
            }}
            hasError={!!errors.jumlah}
            aria-describedby={errors.jumlah ? "err-fm-jumlah" : undefined}
          />
          {errors.jumlah && (
            <p
              id="err-fm-jumlah"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.jumlah}
            </p>
          )}
        </div>

        {/* Satuan */}
        <div className="mb-4">
          <Label htmlFor="fm-satuan" requiredMark className="mb-1">
            Satuan
          </Label>
          <Select
            value={satuan}
            onValueChange={(v) => {
              setSatuan(v);
              if (v !== "dan lainnya") setSatuanLainnya("");
              if (errors.satuan) {
                setErrors((p) => ({ ...p, satuan: undefined }));
              }
            }}
          >
            <SelectTrigger
              id="fm-satuan"
              hasError={!!errors.satuan}
              aria-describedby={errors.satuan ? "err-fm-satuan" : undefined}
            >
              <SelectValue placeholder="Pilih satuan" />
            </SelectTrigger>
            <SelectContent>
              {SATUAN_BAKU.map((sat) => (
                <SelectItem key={sat} value={sat}>
                  {sat}
                </SelectItem>
              ))}
              <SelectItem value="dan lainnya">dan lainnya</SelectItem>
            </SelectContent>
          </Select>
          {satuan === "dan lainnya" && (
            <Input
              id="fm-satuan-lainnya"
              aria-label="Ketik satuan"
              placeholder="Ketik satuan"
              value={satuanLainnya}
              onChange={(e) => {
                setSatuanLainnya(e.target.value);
                if (errors.satuan) {
                  setErrors((p) => ({ ...p, satuan: undefined }));
                }
              }}
              hasError={!!errors.satuan}
              className="mt-2"
            />
          )}
          {errors.satuan && (
            <p
              id="err-fm-satuan"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.satuan}
            </p>
          )}
        </div>

        {/* Pemasok atau pengirim */}
        <div className="mb-4">
          <Label htmlFor="fm-pemasok" requiredMark className="mb-1">
            Pemasok atau pengirim
          </Label>
          <Input
            id="fm-pemasok"
            value={pemasok}
            onChange={(e) => {
              setPemasok(e.target.value);
              if (errors.pemasok) {
                setErrors((p) => ({ ...p, pemasok: undefined }));
              }
            }}
            hasError={!!errors.pemasok}
            aria-describedby={errors.pemasok ? "err-fm-pemasok" : undefined}
          />
          {errors.pemasok && (
            <p
              id="err-fm-pemasok"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.pemasok}
            </p>
          )}
        </div>

        {/* Catatan (opsional) */}
        <div className="md:col-span-2 mb-4">
          <Label
            htmlFor="fm-catatan"
            optionalText="(opsional)"
            className="mb-1"
          >
            Catatan
          </Label>
          <Input
            id="fm-catatan"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </div>

        {/* Foto barang */}
        <div className="md:col-span-2 mb-4">
          <Label requiredMark className="mb-1">
            Foto barang
          </Label>
          <div className="my-2 flex items-center gap-4">
            <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-homey-soft-border bg-homey-soft-tint/70 font-sans text-[34px] font-bold text-homey-forest/45">
              {urlPratinjau ? (
                <img
                  src={urlPratinjau}
                  alt="Pratinjau foto barang"
                  onError={() => {
                    if (!pratinjauLokal) setGambarLamaGagal(true);
                  }}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span aria-hidden="true">{inisialPratinjau}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <input
                ref={inputPilihFotoRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  terapkanFileFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <input
                ref={inputKameraFallbackRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  terapkanFileFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              <Button
                type="button"
                variant="outline"
                disabled={sedangMenyimpan}
                onClick={() => {
                  onPilihFoto?.();
                  inputPilihFotoRef.current?.click();
                }}
              >
                Pilih foto
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={sedangMenyimpan}
                onClick={() => {
                  onPilihAmbilFoto?.();
                  setDialogKameraTerbuka(true);
                }}
              >
                Ambil foto
              </Button>
            </div>
          </div>

          <small className="block text-[13px] text-homey-muted">
            Hanya bisa mengunggah maksimal 1 foto dengan ukuran maksimal 2 MB.
          </small>
          {errors.foto && (
            <p
              id="err-fm-foto"
              role="alert"
              className="mt-1 text-[13px] text-homey-danger"
            >
              {errors.foto}
            </p>
          )}
        </div>

        {/* Tombol Batal & Simpan */}
        <div className="md:col-span-2 mt-2 flex items-center justify-end gap-3 border-t border-homey-soft-border pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={sedangMenyimpan}
            onClick={onBatal}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="default"
            isLoading={sedangMenyimpan}
          >
            Simpan
          </Button>
        </div>
      </form>

      <DialogKamera
        open={dialogKameraTerbuka}
        kamera={kamera}
        onClose={() => setDialogKameraTerbuka(false)}
        onCapture={(file) => terapkanFileFoto(file)}
        onFallbackFilePicker={() => inputKameraFallbackRef.current?.click()}
      />
    </>
  );
}
