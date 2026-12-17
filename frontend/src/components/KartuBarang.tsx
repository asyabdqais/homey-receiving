import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatJamMenit } from "@/lib/utils";
import { apiClient, type BarangMasuk } from "@/services/ApiClient";

const PALET_PLACEHOLDER = ["#DCE6D5", "#E7EEE2", "#CFE0C6"];

function warnaPlaceholder(idBarang: string): string {
  let hash = 0;
  for (let i = 0; i < idBarang.length; i++) {
    hash = (hash + idBarang.charCodeAt(i)) % PALET_PLACEHOLDER.length;
  }
  return PALET_PLACEHOLDER[hash];
}

interface KartuBarangProps {
  barang: BarangMasuk;
  tampilkanAksi?: boolean;
  onEdit?: (barang: BarangMasuk) => void;
  onHapus?: (barang: BarangMasuk) => void;
}

export function KartuBarang({
  barang,
  tampilkanAksi = false,
  onEdit,
  onHapus,
}: KartuBarangProps) {
  const [gambarGagal, setGambarGagal] = useState(false);
  const urlFoto = apiClient.resolveFotoUrl(barang.foto);
  const jamTambah = formatJamMenit(barang.waktu_ditambahkan);
  const jamUbah = formatJamMenit(barang.waktu_diubah);
  const inisial = (barang.nama_barang || "?").trim().charAt(0).toUpperCase();

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-homey-soft-border bg-white shadow-[0_1px_2px_rgba(24,36,29,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-homey-sage hover:shadow-[0_6px_18px_rgba(24,36,29,0.06)]">
      <div
        className="relative grid h-[168px] place-items-center overflow-hidden font-sans text-[38px] font-bold text-homey-forest/40"
        style={{ backgroundColor: warnaPlaceholder(barang.id_barang) }}
      >
        {urlFoto && !gambarGagal ? (
          <img
            src={urlFoto}
            alt={`Foto ${barang.nama_barang}`}
            loading="lazy"
            onError={() => setGambarGagal(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{inisial}</span>
        )}
        <span className="absolute left-3 top-3 max-w-[calc(100%-24px)] truncate rounded-full border border-white/70 bg-homey-soft-tint/95 px-2.5 py-0.5 text-[11.5px] font-semibold text-homey-forest backdrop-blur-sm">
          {barang.kategori}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <h4 className="font-sans text-[15.5px] font-semibold leading-snug tracking-[-0.01em] text-homey-dark">
          {barang.nama_barang}
        </h4>
        <span className="text-[14px] font-semibold tabular-nums text-homey-forest">
          {barang.jumlah} {barang.satuan}
        </span>
        <span className="text-[13.5px] text-homey-muted">{barang.pemasok}</span>
        {barang.catatan && (
          <span className="mt-1 line-clamp-2 text-[13px] text-homey-muted">
            Catatan: {barang.catatan}
          </span>
        )}

        <div className="mt-2 flex flex-col gap-0.5 border-t border-homey-soft-border/75 pt-2.5">
          <small className="text-[12px] tabular-nums text-homey-muted">
            Ditambahkan oleh {barang.nama_penambah}
            {jamTambah ? `, ${jamTambah}` : ""}
          </small>

          {barang.nama_pengubah && (
            <small className="text-[12px] tabular-nums text-homey-muted">
              Diubah oleh {barang.nama_pengubah}
              {jamUbah ? `, ${jamUbah}` : ""}
            </small>
          )}
        </div>

        {tampilkanAksi && (barang.boleh_ubah || barang.boleh_hapus) && (
          <div className="mt-auto flex items-center gap-2 pt-3">
            {barang.boleh_ubah && onEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEdit(barang)}
              >
                Edit
              </Button>
            )}
            {barang.boleh_hapus && onHapus && (
              <Button
                type="button"
                variant="dangerOutline"
                size="sm"
                onClick={() => onHapus(barang)}
              >
                Hapus
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
