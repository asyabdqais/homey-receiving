import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const BULAN_INDONESIA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Format string tanggal ISO (YYYY-MM-DD atau ISO timestamp) menjadi "24 Oktober 2026".
 */
export function formatTanggalIndo(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || month < 1 || month > 12 || !day) return isoDate;
  return `${day} ${BULAN_INDONESIA[month - 1]} ${year}`;
}

/**
 * Format string timestamp ISO menjadi jam.menit (contoh "08.15", "23.56").
 */
export function formatJamMenit(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return "";
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(isoTimestamp)) {
    const d = new Date(isoTimestamp);
    if (!Number.isNaN(d.getTime())) {
      return `${String(d.getHours()).padStart(2, "0")}.${String(
        d.getMinutes()
      ).padStart(2, "0")}`;
    }
  }
  const match = isoTimestamp.match(/T(\d{2}):(\d{2})/);
  if (match) {
    return `${match[1]}.${match[2]}`;
  }
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}.${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

/**
 * Kelompokkan daftar barang berdasarkan `tanggalDiterima` sambil menjaga urutan aslinya.
 */
export function kelompokkanPerTanggal<T extends { tanggalDiterima: string }>(
  daftarBarang: T[]
): Array<{ tanggal: string; daftarBarang: T[] }> {
  const grup: Array<{ tanggal: string; daftarBarang: T[] }> = [];
  for (const dataBarang of daftarBarang) {
    const tgl = (dataBarang.tanggalDiterima || "").slice(0, 10);
    const terakhir = grup[grup.length - 1];
    if (!terakhir || terakhir.tanggal !== tgl) {
      grup.push({ tanggal: tgl, daftarBarang: [dataBarang] });
    } else {
      terakhir.daftarBarang.push(dataBarang);
    }
  }
  return grup;
}

/**
 * Format peran database ('administrator' | 'karyawan') ke label tampilan kapitalisasi rapi.
 */
export function formatLabelPeran(peran: string): string {
  if (peran === "administrator") return "Administrator";
  if (peran === "karyawan") return "Karyawan";
  return peran;
}
