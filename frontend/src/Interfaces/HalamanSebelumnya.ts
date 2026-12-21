import type { NavigateFunction } from "react-router-dom";

const STORAGE_KEY_RUTE_SEBELUMNYA = "homey_halaman_sebelumnya";
const RUTE_DIABAIKAN = new Set([
  "/barang/tambah",
  "/login",
  "/reset-password",
  "/email/reset-password",
]);

/**
 * <<boundary>> HalamanSebelumnya (paket Interfaces) sesuai Class Diagram & Sequence Diagram UC-03 A2.
 * Antarmuka publik tunggal: `tampil()`.
 */
export class HalamanSebelumnya {
  private ambilRute(fallbackFromState?: string): string {
    if (fallbackFromState && !RUTE_DIABAIKAN.has(fallbackFromState)) {
      return fallbackFromState;
    }
    try {
      const tersimpan = window.sessionStorage.getItem(
        STORAGE_KEY_RUTE_SEBELUMNYA
      );
      if (tersimpan && !RUTE_DIABAIKAN.has(tersimpan)) {
        return tersimpan;
      }
    } catch {
      // Abaikan bila sessionStorage tidak tersedia
    }
    return "/";
  }

  /**
   * UC-03 A2: Menampilkan kembali halaman sebelumnya saat pengguna membatalkan FormTambahBarang.
   */
  public tampil(navigate: NavigateFunction, fallbackFromState?: string): void {
    navigate(this.ambilRute(fallbackFromState));
  }
}

export const halamanSebelumnya = new HalamanSebelumnya();
