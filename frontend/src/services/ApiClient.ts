/**
 * Kelas ApiClient berbasis OOP (<<boundary>> helper) untuk komunikasi HTTP
 * dengan backend FastAPI HOMEY.
 */

export type PeranPengguna = "administrator" | "karyawan";

export interface Akun {
  id_akun: string;
  nama_lengkap: string;
  nama_pengguna: string;
  email: string | null;
  peran: PeranPengguna;
  is_active: boolean;
  tanggal_dibuat: string | null;
}

export interface LoginPayload {
  nama_pengguna: string;
  kata_sandi: string;
}

export interface LoginResponse {
  message: string;
  access_token: string;
  token_type: string;
  akun: Akun;
}

export interface ResetPasswordResponse {
  message: string;
  email: string;
  simulasi_tautan: string;
}

export interface MessageResponse {
  message: string;
}

export interface TambahAkunPayload {
  nama_lengkap: string;
  nama_pengguna: string;
  kata_sandi: string;
  konfirmasi_kata_sandi: string;
}

export interface UbahAkunPayload {
  nama_lengkap: string;
  nama_pengguna: string;
}

export interface GantiKataSandiPayload {
  kata_sandi: string;
  konfirmasi_kata_sandi: string;
}

export interface BarangMasuk {
  id_barang: string;
  tanggal_diterima: string;
  nama_barang: string;
  kategori: string;
  jumlah: number;
  satuan: string;
  pemasok: string;
  catatan: string | null;
  foto: string;
  penambah: string | null;
  nama_penambah: string;
  waktu_ditambahkan: string | null;
  pengubah: string | null;
  nama_pengubah: string | null;
  waktu_diubah: string | null;
  boleh_ubah: boolean;
  boleh_hapus: boolean;
}

export interface DaftarBarangResponse {
  items: BarangMasuk[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  message: string;
}

export interface RiwayatBarangItem {
  id_barang: string;
  tanggal_diterima: string;
  nama_barang: string;
  kategori: string;
  jumlah: number;
  satuan: string;
  jumlah_satuan: string;
  pemasok: string;
  catatan: string | null;
  foto: string;
  nama_penambah: string;
  waktu_ditambahkan: string | null;
  nama_pengubah: string | null;
  waktu_diubah: string | null;
}

export interface DaftarRiwayatResponse {
  items: RiwayatBarangItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  message: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly tokenStorageKey = "homey_access_token";

  constructor(baseUrl?: string) {
    const rawUrl =
      baseUrl || import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
    this.baseUrl = rawUrl.replace(/\/+$/, "");
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getToken(): string | null {
    try {
      return window.localStorage.getItem(this.tokenStorageKey);
    } catch {
      return null;
    }
  }

  public setToken(token: string | null): void {
    try {
      if (token) {
        window.localStorage.setItem(this.tokenStorageKey, token);
      } else {
        window.localStorage.removeItem(this.tokenStorageKey);
      }
    } catch {
      // Abaikan bila storage dibatasi browser
    }
  }

  public resolveFotoUrl(foto: string | null | undefined): string {
    if (!foto) return "";
    const trimmed = foto.trim();
    if (!trimmed) return "";
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("data:")
    ) {
      return trimmed;
    }
    return `${this.baseUrl}/${trimmed.replace(/^\/+/, "")}`;
  }

  private buildHeaders(isJson = true): HeadersInit {
    const headers: Record<string, string> = {};
    if (isJson) {
      headers["Content-Type"] = "application/json";
    }
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  private async parseResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      let pesan = "Terjadi gangguan sistem.";
      let kode = "API_ERROR";

      if (typeof body === "object" && body !== null) {
        if (typeof body.detail === "string") {
          pesan = body.detail;
        } else if (typeof body.message === "string") {
          pesan = body.message;
        } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
          pesan = String(body.detail[0].msg);
        }
        if (typeof body.code === "string") {
          kode = body.code;
        }
      } else if (typeof body === "string" && body.trim()) {
        pesan = body.trim();
      }

      throw new ApiError(pesan, response.status, kode);
    }

    return body as T;
  }

  private async requestJson<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        credentials: "include",
        headers: {
          ...this.buildHeaders(true),
          ...(options.headers || {}),
        },
      });
    } catch {
      throw new ApiError(
        "Tidak dapat terhubung ke server HOMEY. Pastikan backend FastAPI aktif.",
        0,
        "NETWORK_ERROR"
      );
    }
    return this.parseResponse<T>(response);
  }

  private async requestForm<T>(
    path: string,
    method: "POST" | "PUT",
    formData: FormData
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        body: formData,
        credentials: "include",
        headers: this.buildHeaders(false),
      });
    } catch {
      throw new ApiError(
        "Tidak dapat terhubung ke server HOMEY. Pastikan backend FastAPI aktif.",
        0,
        "NETWORK_ERROR"
      );
    }
    return this.parseResponse<T>(response);
  }

  // ==================================================================
  // Auth & Reset Password (UC-01 & UC-04)
  // ==================================================================
  public async login(payload: LoginPayload): Promise<LoginResponse> {
    const res = await this.requestJson<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setToken(res.access_token);
    return res;
  }

  public async logout(): Promise<MessageResponse> {
    try {
      return await this.requestJson<MessageResponse>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      this.setToken(null);
    }
  }

  public async getMe(): Promise<Akun> {
    return this.requestJson<Akun>("/api/auth/me", {
      method: "GET",
    });
  }

  public async resetPassword(email: string): Promise<ResetPasswordResponse> {
    return this.requestJson<ResetPasswordResponse>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  // ==================================================================
  // Kelola Akun (UC-02 — Khusus Administrator)
  // ==================================================================
  public async ambilDaftarAkun(): Promise<Akun[]> {
    return this.requestJson<Akun[]>("/api/akun", { method: "GET" });
  }

  public async ambilDetailAkun(idAkun: string): Promise<Akun> {
    return this.requestJson<Akun>(
      `/api/akun/${encodeURIComponent(idAkun)}`,
      { method: "GET" }
    );
  }

  public async tambahAkun(payload: TambahAkunPayload): Promise<Akun> {
    return this.requestJson<Akun>("/api/akun", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  public async ubahAkun(
    idAkun: string,
    payload: UbahAkunPayload
  ): Promise<Akun> {
    return this.requestJson<Akun>(
      `/api/akun/${encodeURIComponent(idAkun)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  public async gantiKataSandiAkun(
    idAkun: string,
    payload: GantiKataSandiPayload
  ): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/akun/${encodeURIComponent(idAkun)}/password`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  public async hapusAkun(idAkun: string): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/akun/${encodeURIComponent(idAkun)}`,
      { method: "DELETE" }
    );
  }

  // ==================================================================
  // Barang Masuk (UC-03, UC-05, UC-06, UC-07)
  // ==================================================================
  public async ambilDaftarBarang(params?: {
    q?: string;
    kategori?: string;
    tanggal?: string;
    page?: number;
    limit?: number;
  }): Promise<DaftarBarangResponse> {
    const qs = new URLSearchParams();
    if (params?.q && params.q.trim()) qs.set("q", params.q.trim());
    if (params?.kategori && params.kategori.trim()) {
      qs.set("kategori", params.kategori.trim());
    }
    if (params?.tanggal && params.tanggal.trim()) {
      qs.set("tanggal", params.tanggal.trim());
    }
    qs.set("page", String(params?.page ?? 1));
    qs.set("limit", String(params?.limit ?? 20));

    return this.requestJson<DaftarBarangResponse>(
      `/api/barang?${qs.toString()}`,
      { method: "GET" }
    );
  }

  public async ambilDetailBarang(idBarang: string): Promise<BarangMasuk> {
    return this.requestJson<BarangMasuk>(
      `/api/barang/${encodeURIComponent(idBarang)}`,
      { method: "GET" }
    );
  }

  public async tambahBarang(formData: FormData): Promise<BarangMasuk> {
    return this.requestForm<BarangMasuk>("/api/barang", "POST", formData);
  }

  public async ubahBarang(
    idBarang: string,
    formData: FormData
  ): Promise<BarangMasuk> {
    return this.requestForm<BarangMasuk>(
      `/api/barang/${encodeURIComponent(idBarang)}`,
      "PUT",
      formData
    );
  }

  public async hapusBarang(idBarang: string): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/barang/${encodeURIComponent(idBarang)}`,
      { method: "DELETE" }
    );
  }

  // ==================================================================
  // Riwayat & Laporan Excel (UC-08 & UC-09)
  // ==================================================================
  public async ambilRiwayat(params?: {
    tanggal_awal?: string;
    tanggal_akhir?: string;
    page?: number;
    limit?: number;
  }): Promise<DaftarRiwayatResponse> {
    const qs = new URLSearchParams();
    if (params?.tanggal_awal && params.tanggal_awal.trim()) {
      qs.set("tanggal_awal", params.tanggal_awal.trim());
    }
    if (params?.tanggal_akhir && params.tanggal_akhir.trim()) {
      qs.set("tanggal_akhir", params.tanggal_akhir.trim());
    }
    qs.set("page", String(params?.page ?? 1));
    qs.set("limit", String(params?.limit ?? 20));

    return this.requestJson<DaftarRiwayatResponse>(
      `/api/riwayat?${qs.toString()}`,
      { method: "GET" }
    );
  }

  public async eksporLaporanExcel(): Promise<Blob> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/laporan/excel`, {
        method: "GET",
        credentials: "include",
        headers: this.buildHeaders(false),
      });
    } catch {
      throw new ApiError(
        "Terjadi kesalahan saat menyusun berkas",
        0,
        "NETWORK_ERROR"
      );
    }

    if (!response.ok) {
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = await response.json();
        throw new ApiError(
          body.detail || body.message || "Terjadi kesalahan saat menyusun berkas",
          response.status,
          body.code || "EXPORT_ERROR"
        );
      }
      throw new ApiError(
        "Terjadi kesalahan saat menyusun berkas",
        response.status,
        "EXPORT_ERROR"
      );
    }

    return response.blob();
  }
}

export const apiClient = new ApiClient();
