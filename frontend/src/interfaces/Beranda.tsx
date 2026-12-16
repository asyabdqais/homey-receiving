import { useCallback, useEffect, useRef, useState } from "react";
import { KartuBarang } from "@/components/KartuBarang";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { useToast } from "@/context/ToastContext";
import { formatTanggalIndo, kelompokkanPerTanggal } from "@/lib/utils";
import { apiClient, ApiError, type BarangMasuk } from "@/services/ApiClient";

export function Beranda() {
  const { tampilkanToast } = useToast();

  const [daftarBarang, setDaftarBarang] = useState<BarangMasuk[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [memuat, setMemuat] = useState(true);

  const [bukaTelusuriTanggal, setBukaTelusuriTanggal] = useState(false);
  const [tanggalFilter, setTanggalFilter] = useState("");
  const inputTanggalRef = useRef<HTMLInputElement | null>(null);

  const muatData = useCallback(
    async (targetPage: number, tgl: string) => {
      setMemuat(true);
      try {
        const res = await apiClient.ambilDaftarBarang({
          tanggal: tgl || undefined,
          page: targetPage,
          limit: 20,
        });
        setDaftarBarang(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      } catch (err) {
        const pesan =
          err instanceof ApiError
            ? err.message
            : "Gagal memuat riwayat barang di Beranda.";
        tampilkanToast(pesan, "error");
      } finally {
        setMemuat(false);
      }
    },
    [tampilkanToast]
  );

  useEffect(() => {
    void muatData(page, tanggalFilter);
  }, [muatData, page, tanggalFilter]);

  const toggleTelusuriTanggal = () => {
    setBukaTelusuriTanggal((prev) => {
      const selanjutnya = !prev;
      if (!selanjutnya) {
        setTanggalFilter("");
        setPage(1);
      } else {
        window.setTimeout(() => inputTanggalRef.current?.focus(), 0);
      }
      return selanjutnya;
    });
  };

  const handleGantiHalaman = (nomorHalaman: number) => {
    setPage(nomorHalaman);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const grupPerTanggal = kelompokkanPerTanggal(daftarBarang);

  return (
    <section aria-labelledby="judul-beranda">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-homey-soft-border pb-4">
        <h1
          id="judul-beranda"
          className="font-heading text-[28px] md:text-[32px] font-medium leading-[1.15] tracking-[-0.015em] text-homey-dark"
        >
          Beranda
        </h1>
        <button
          type="button"
          onClick={toggleTelusuriTanggal}
          className="text-[14px] font-medium text-homey-dark underline underline-offset-4 cursor-pointer transition-colors duration-150 hover:text-homey-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage rounded-sm"
        >
          {bukaTelusuriTanggal
            ? "Tutup telusuri tanggal"
            : "Telusuri per tanggal"}
        </button>
      </div>

      {bukaTelusuriTanggal && (
        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div className="min-w-[200px] max-w-[280px] flex-1">
            <Label htmlFor="beranda-pilih-tanggal" className="mb-1.5">
              Pilih tanggal
            </Label>
            <Input
              ref={inputTanggalRef}
              id="beranda-pilih-tanggal"
              type="date"
              value={tanggalFilter}
              onChange={(e) => {
                setTanggalFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {tanggalFilter && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTanggalFilter("");
                setPage(1);
              }}
            >
              Tampilkan Semua
            </Button>
          )}
        </div>
      )}

      {tanggalFilter && !memuat && total > 0 && (
        <p className="mb-4 text-[14px] tabular-nums text-homey-muted">
          {daftarBarang.length} dari {total} data pada{" "}
          {formatTanggalIndo(tanggalFilter)}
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
                    tampilkanAksi={false}
                  />
                ))}
              </div>
            </div>
          ))}

          <PaginationBar
            currentPage={page}
            totalPages={totalPages}
            onPageChange={handleGantiHalaman}
          />
        </>
      )}
    </section>
  );
}
