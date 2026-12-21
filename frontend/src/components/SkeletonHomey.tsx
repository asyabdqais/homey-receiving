import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/**
 * Menunda kemunculan skeleton (±150ms default) agar respons cepat dari server
 * tidak memicu kedipan layar (anti-flicker).
 */
export function useDelayedLoading(isLoading: boolean, delayMs = 150): boolean {
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowSkeleton(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSkeleton(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [isLoading, delayMs]);

  return isLoading && showSkeleton;
}

export function SkeletonBar({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("homey-skeleton rounded-[6px]", className)}
    />
  );
}

/**
 * Grid 8 kartu skeleton (4 kolom desktop) dengan proporsi identik KartuBarang.tsx:
 * area foto 168px, badge kategori, judul, jumlah, pemasok, metadata waktu,
 * serta slot tombol aksi opsional khusus HalamanDataBarang.tsx.
 */
export function SkeletonGridBarang({
  tampilkanAksi = false,
  jumlahKartu = 8,
}: {
  tampilkanAksi?: boolean;
  jumlahKartu?: number;
}) {
  const items = Array.from({ length: jumlahKartu }, (_, i) => i);

  return (
    <div role="status" aria-label="Memuat data barang masuk" className="mb-8">
      <div className="mb-4 inline-flex items-center rounded-full bg-homey-soft-tint/70 px-3.5 py-1.5">
        <SkeletonBar className="h-4 w-36 rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
        {items.map((idx) => (
          <div
            key={idx}
            className="flex flex-col overflow-hidden rounded-2xl border border-homey-soft-border bg-white shadow-[0_1px_2px_rgba(24,36,29,0.04)]"
          >
            {/* Area foto 168px + slot badge kategori */}
            <div className="relative h-[168px] w-full homey-skeleton">
              <div className="absolute left-3 top-3 h-[22px] w-20 rounded-full border border-white/70 bg-white/85" />
            </div>

            {/* Konten kartu */}
            <div className="flex flex-1 flex-col gap-1.5 p-4">
              <SkeletonBar
                className={cn("h-5 rounded-md", idx % 2 === 0 ? "w-3/4" : "w-4/5")}
              />
              <SkeletonBar className="h-4 w-24 rounded-md" />
              <SkeletonBar
                className={cn("h-4 rounded-md", idx % 3 === 0 ? "w-3/5" : "w-1/2")}
              />

              <div className="mt-2 flex flex-col gap-1 border-t border-homey-soft-border/70 pt-2.5">
                <SkeletonBar className="h-3.5 w-4/5 rounded-md" />
              </div>

              {tampilkanAksi && (
                <div className="mt-auto flex items-center gap-2 pt-3">
                  <SkeletonBar className="h-8 w-16 rounded-full" />
                  <SkeletonBar className="h-8 w-16 rounded-full" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Memuat data barang masuk...</span>
    </div>
  );
}

/**
 * Tabel skeleton 6 kolom dengan header tabel asli untuk HalamanRiwayat.tsx.
 */
export function SkeletonTabelRiwayat({ jumlahBaris = 7 }: { jumlahBaris?: number }) {
  const rows = Array.from({ length: jumlahBaris }, (_, i) => i);

  return (
    <div role="status" aria-label="Memuat riwayat barang masuk">
      <Table>
        <TableHeader>
          <TableRow className="border-t-0 hover:bg-transparent">
            <TableHead>Tanggal</TableHead>
            <TableHead>Nama barang</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead>Jumlah</TableHead>
            <TableHead>Pemasok/Pengirim</TableHead>
            <TableHead>Diinput oleh</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((idx) => (
            <TableRow key={idx} className="hover:bg-transparent">
              <TableCell>
                <SkeletonBar className="h-4 w-28" />
              </TableCell>
              <TableCell>
                <SkeletonBar
                  className={cn("h-4", idx % 2 === 0 ? "w-40" : "w-32")}
                />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <SkeletonBar
                  className={cn("h-4", idx % 3 === 0 ? "w-36" : "w-28")}
                />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-28" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <span className="sr-only">Memuat riwayat aktivitas...</span>
    </div>
  );
}

/**
 * Tabel skeleton 5 kolom dengan header tabel asli untuk HalamanKelolaAkun.tsx.
 */
export function SkeletonTabelAkun({ jumlahBaris = 6 }: { jumlahBaris?: number }) {
  const rows = Array.from({ length: jumlahBaris }, (_, i) => i);

  return (
    <div role="status" aria-label="Memuat daftar akun">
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
          {rows.map((idx) => (
            <TableRow key={idx} className="hover:bg-transparent">
              <TableCell>
                <SkeletonBar
                  className={cn("h-4", idx % 2 === 0 ? "w-36" : "w-44")}
                />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-28" />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <SkeletonBar className="h-4 w-28" />
              </TableCell>
              <TableCell className="text-right">
                {idx > 0 && (
                  <div className="inline-flex items-center justify-end gap-2">
                    <SkeletonBar className="h-8 w-14 rounded-full" />
                    <SkeletonBar className="h-8 w-28 rounded-full" />
                    <SkeletonBar className="h-8 w-16 rounded-full" />
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <span className="sr-only">Memuat daftar akun...</span>
    </div>
  );
}

/**
 * Skeleton formulir 2 kolom untuk FormUbahBarang.tsx saat mengambil detail barang.
 */
export function SkeletonFormulirBarang({
  inModal = false,
}: {
  inModal?: boolean;
}) {
  const fields = Array.from({ length: 6 }, (_, i) => i);

  return (
    <div
      role="status"
      aria-label="Memuat formulir ubah barang"
      className={
        inModal
          ? "grid grid-cols-1 gap-x-6 md:grid-cols-2"
          : "mx-auto grid max-w-[780px] grid-cols-1 gap-x-6 rounded-2xl border border-homey-soft-border bg-white p-6 md:grid-cols-2 md:p-8 shadow-[0_1px_2px_rgba(24,36,29,0.04)]"
      }
    >
      {!inModal && (
        <div className="mb-6 md:col-span-2">
          <SkeletonBar className="h-7 w-64" />
        </div>
      )}

      {fields.map((idx) => (
        <div key={idx} className="mb-4">
          <SkeletonBar className="mb-1.5 h-4 w-28" />
          <SkeletonBar className="h-10 w-full rounded-xl" />
        </div>
      ))}

      <div className="mb-4 md:col-span-2">
        <SkeletonBar className="mb-1.5 h-4 w-24" />
        <SkeletonBar className="h-10 w-full rounded-xl" />
      </div>

      <div className="mb-4 md:col-span-2">
        <SkeletonBar className="mb-1.5 h-4 w-24" />
        <div className="my-2 flex items-center gap-4">
          <SkeletonBar className="h-28 w-28 shrink-0 rounded-xl" />
          <div className="flex flex-col gap-2">
            <SkeletonBar className="h-10 w-28 rounded-full" />
            <SkeletonBar className="h-10 w-28 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-end gap-3 border-t border-homey-soft-border pt-5 md:col-span-2">
        <SkeletonBar className="h-10 w-20 rounded-full" />
        <SkeletonBar className="h-10 w-28 rounded-full" />
      </div>
      <span className="sr-only">Memuat formulir ubah barang...</span>
    </div>
  );
}
