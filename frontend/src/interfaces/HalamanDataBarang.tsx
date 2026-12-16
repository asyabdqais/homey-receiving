import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { KartuBarang } from "@/components/KartuBarang";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { useToast } from "@/context/ToastContext";
import { formatTanggalIndo, kelompokkanPerTanggal } from "@/lib/utils";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

export function HalamanDataBarang() {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();

  const [kataKunci, setKataKunci] = useState("");
  const [kataKunciDebounced, setKataKunciDebounced] = useState("");
  const [kategori, setKategori] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [page, setPage] = useState(1);

  const [daftarBarang, setDaftarBarang] = useState<BarangMasuk[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [memuat, setMemuat] = useState(true);

  const [targetHapus, setTargetHapus] = useState<BarangMasuk | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKataKunciDebounced(kataKunci);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [kataKunci]);

  const muatDaftarBarang = useCallback(
    async (
      targetPage: number,
      q: string,
      kat: string,
      tgl: string,
      tampilkanLoading = true
    ) => {
      if (tampilkanLoading) setMemuat(true);
      try {
        const res = await apiClient.ambilDaftarBarang({
          q: q || undefined,
          kategori: kat || undefined,
          tanggal: tgl || undefined,
          page: targetPage,
          limit: 20,
        });
        setDaftarBarang(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
        if (res.total_pages > 0 && targetPage > res.total_pages) {
          setPage(res.total_pages);
        }
      } catch (err) {
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Gagal memuat daftar data barang masuk.";
        tampilkanToast(pesan, "error");
      } finally {
        if (tampilkanLoading) setMemuat(false);
      }
    },
    [tampilkanToast]
  );

  useEffect(() => {
    void muatDaftarBarang(page, kataKunciDebounced, kategori, tanggal);
  }, [muatDaftarBarang, page, kataKunciDebounced, kategori, tanggal]);

  // Segarkan status tombol Edit karyawan (batas 15 menit) secara berkala tanpa kedipan
  useEffect(() => {
    const interval = window.setInterval(() => {
      void muatDaftarBarang(
        page,
        kataKunciDebounced,
        kategori,
        tanggal,
        false
      );
    }, 30000);
    return () => window.clearInterval(interval);
  }, [muatDaftarBarang, page, kataKunciDebounced, kategori, tanggal]);

  const handleKonfirmasiHapus = async () => {
    if (!targetHapus) return;
    setSedangMenghapus(true);
    try {
      await apiClient.hapusBarang(targetHapus.id_barang);
      tampilkanToast("Data barang masuk berhasil dihapus", "success");
      setTargetHapus(null);
      await muatDaftarBarang(page, kataKunciDebounced, kategori, tanggal);
    } catch (err) {
      const pesan =
        err instanceof ApiError
          ? err.message
          : "Terjadi gangguan sistem. Data tetap tersimpan.";
      setTargetHapus(null);
      tampilkanToast(pesan, "error");
    } finally {
      setSedangMenghapus(false);
    }
  };

  const grupPerTanggal = kelompokkanPerTanggal(daftarBarang);

  return (
    <section aria-labelledby="judul-data-barang">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-data-barang"
          className="font-heading text-[28px] md:text-[32px] font-medium leading-[1.15] tracking-[-0.015em] text-homey-dark"
        >
          Data Barang Masuk
        </h1>
        <Button
          type="button"
          onClick={() =>
            navigate("/barang/tambah", { state: { from: "/data-barang" } })
          }
        >
          Tambah Barang Masuk
        </Button>
      </div>

      {/* Bar Pencarian dan Filter */}
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="min-w-[220px] flex-[2]">
          <Label htmlFor="filter-cari-barang" className="mb-1.5">
            Cari barang
          </Label>
          <Input
            id="filter-cari-barang"
            placeholder="Nama barang atau pemasok"
            value={kataKunci}
            onChange={(e) => {
              setKataKunci(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="min-w-[170px] flex-1">
          <Label htmlFor="filter-kategori" className="mb-1.5">
            Kategori
          </Label>
          <select
            id="filter-kategori"
            value={kategori}
            onChange={(e) => {
              setKategori(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-[8px] border border-homey-soft-border bg-homey-surface px-3 text-[15px] text-homey-dark transition-colors duration-150 focus-visible:border-homey-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-homey-sage"
          >
            <option value="">Semua</option>
            <option value="Belanjaan">Belanjaan</option>
            <option value="Paket">Paket</option>
            <option value="dan lainnya">dan lainnya</option>
          </select>
        </div>

        <div className="min-w-[170px] flex-1">
          <Label htmlFor="filter-tanggal" className="mb-1.5">
            Tanggal
          </Label>
          <Input
            id="filter-tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {!memuat && total > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarBarang.length} dari {total} data
        </p>
      )}

      {memuat ? (
        <div className="rounded-[12px] border border-dashed border-homey-soft-border bg-homey-surface p-12 text-center text-[14px] text-homey-muted">
          Memuat data barang masuk...
        </div>
      ) : daftarBarang.length === 0 ? (
        <p className="rounded-[12px] border border-dashed border-homey-soft-border bg-homey-surface p-12 text-center text-[14px] text-homey-muted">
          Data tidak ditemukan
        </p>
      ) : (
        <>
          {grupPerTanggal.map((grup) => (
            <div key={grup.tanggal} className="mb-8">
              <h2 className="mb-4 border-l-4 border-homey-sage pl-3 font-heading text-[18px] font-medium leading-snug text-homey-dark">
                {formatTanggalIndo(grup.tanggal)}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
                {grup.items.map((barang) => (
                  <KartuBarang
                    key={barang.id_barang}
                    barang={barang}
                    tampilkanAksi={true}
                    onEdit={(b) => navigate(`/barang/${b.id_barang}/ubah`)}
                    onHapus={(b) => setTargetHapus(b)}
                  />
                ))}
              </div>
            </div>
          ))}

          <PaginationBar
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}

      {/* Dialog Konfirmasi Hapus Barang (UC-07) */}
      <Dialog
        open={!!targetHapus}
        onOpenChange={(terbuka) => !terbuka && !sedangMenghapus && setTargetHapus(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus data ini?</DialogTitle>
            <DialogDescription asChild>
              <div className="mt-2 text-[14px] text-homey-dark">
                {targetHapus && (
                  <p className="leading-relaxed tabular-nums">
                    <strong className="font-semibold">
                      {targetHapus.nama_barang}
                    </strong>
                    <br />
                    {formatTanggalIndo(targetHapus.tanggal_diterima)}
                    <br />
                    {targetHapus.jumlah} {targetHapus.satuan}
                  </p>
                )}
                <p className="mt-3 rounded-[8px] border border-homey-soft-border bg-homey-soft-tint px-3.5 py-2.5 text-[14px] font-medium text-homey-dark">
                  Data tidak bisa dikembalikan.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={sedangMenghapus}
              onClick={() => setTargetHapus(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={sedangMenghapus}
              onClick={handleKonfirmasiHapus}
            >
              {sedangMenghapus ? "Menghapus..." : "Ya, hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
