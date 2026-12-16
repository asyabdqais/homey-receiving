import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatJamMenit } from "@/lib/utils";
import { apiClient, type BarangMasuk } from "@/services/ApiClient";

const PALET_PLACEHOLDER = ["#C9D3BA", "#DCE3CD", "#9FB291"];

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
    <article className="flex flex-col overflow-hidden rounded-[10px] border border-homey-soft-tint bg-homey-surface transition-colors">
      <div
        className="relative grid h-[168px] place-items-center overflow-hidden font-heading text-[44px] font-bold text-[#2D3E30]/50"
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
        <span className="absolute left-2 top-2 max-w-[calc(100%-16px)] truncate rounded-[4px] bg-homey-surface px-2.5 py-0.5 text-[12px] font-semibold text-homey-dark shadow-sm">
          {barang.kategori}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-0.5 px-3.5 py-3">
        <h4 className="font-sans text-[17px] font-bold leading-snug text-homey-dark">
          {barang.nama_barang}
        </h4>
        <span className="text-[14px] text-homey-muted">
          {barang.jumlah} {barang.satuan}
        </span>
        <span className="text-[14px] text-homey-muted">{barang.pemasok}</span>
        {barang.catatan && (
          <span className="mt-0.5 line-clamp-2 text-[13px] italic text-homey-muted">
            Catatan: {barang.catatan}
          </span>
        )}

        <small className="mt-1.5 text-[12.5px] text-homey-muted">
          Ditambahkan oleh {barang.nama_penambah}
          {jamTambah ? `, ${jamTambah}` : ""}
        </small>

        {barang.nama_pengubah && (
          <small className="text-[12.5px] text-homey-muted">
            Diubah oleh {barang.nama_pengubah}
            {jamUbah ? `, ${jamUbah}` : ""}
          </small>
        )}

        {tampilkanAksi && (barang.boleh_ubah || barang.boleh_hapus) && (
          <div className="mt-auto flex items-center gap-2 pt-2.5">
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
