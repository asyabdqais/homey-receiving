/**
 * Kelas ApiClient berbasis OOP (<<boundary>> helper) untuk komunikasi HTTP
 * dengan backend FastAPI HOMEY menggunakan penamaan method & kontrak JSON exact camelCase sesuai UML.
 */

export type PeranPengguna = "administrator" | "karyawan";

export interface Akun {
  idAkun: string;
  namaLengkap: string;
  namaPengguna: string;
  email: string | null;
  peran: PeranPengguna;
  isActive: boolean;
  tanggalDibuat: string | null;
}

export interface LoginPayload {
  namaPengguna: string;
  kataSandi: string;
}

export interface LoginResponse {
  pesan: string;
  accessToken: string;
  tokenType: string;
  akun: Akun;
}

export interface ResetPasswordResponse {
  pesan: string;
  email: string;
  simulasiTautan: string;
}

export interface SimpanKataSandiResetPayload {
  token: string;
  kataSandi: string;
  konfirmasiKataSandi: string;
}

export interface MessageResponse {
  pesan: string;
}

export interface TambahAkunPayload {
  namaLengkap: string;
  namaPengguna: string;
  kataSandi: string;
  konfirmasiKataSandi: string;
}

export interface UbahAkunPayload {
  namaLengkap: string;
  namaPengguna: string;
}

export interface GantiKataSandiPayload {
  kataSandi: string;
  konfirmasiKataSandi: string;
}

export interface BarangMasuk {
  idBarang: string;
  tanggalDiterima: string;
  namaBarang: string;
  kategori: string;
  jumlah: number;
  satuan: string;
  pemasok: string;
  catatan: string | null;
  foto: string;
  penambah: string | null;
  namaPenambah: string;
  waktuDitambahkan: string | null;
  pengubah: string | null;
  namaPengubah: string | null;
  waktuDiubah: string | null;
  bolehUbah: boolean;
  bolehHapus: boolean;
}

export interface DaftarBarangResponse {
  daftarBarang: BarangMasuk[];
  jumlahData: number;
  nomorHalaman: number;
  batasPerHalaman: number;
  jumlahHalaman: number;
  pesan: string;
}

export interface RiwayatBarangItem {
  idBarang: string;
  tanggalDiterima: string;
  namaBarang: string;
  kategori: string;
  jumlah: number;
  satuan: string;
  jumlahSatuan: string;
  pemasok: string;
  catatan: string | null;
  foto: string;
  namaPenambah: string;
  waktuDitambahkan: string | null;
  namaPengubah: string | null;
  waktuDiubah: string | null;
}

export interface DaftarRiwayatResponse {
  daftarRiwayat: RiwayatBarangItem[];
  jumlahData: number;
  nomorHalaman: number;
  batasPerHalaman: number;
  jumlahHalaman: number;
  pesan: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(pesan: string, status: number, code = "API_ERROR") {
    super(pesan);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly tokenStorageKey = "homey_access_token";

  constructor(baseUrl?: string) {
    const envBaseUrl =
      import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "";
    const rawUrl = (baseUrl ?? envBaseUrl).trim();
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
        } else if (typeof body.pesan === "string") {
          pesan = body.pesan;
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
  // Auth & Reset Password (UC-01 & UC-04 — <<control>> Sistem)
  // ==================================================================
  public async validasi(payload: LoginPayload): Promise<LoginResponse> {
    const hasil = await this.requestJson<LoginResponse>("/api/Sistem/validasi", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.setToken(hasil.accessToken);
    return hasil;
  }

  public async keluar(): Promise<MessageResponse> {
    try {
      return await this.requestJson<MessageResponse>("/api/Sistem/keluar", {
        method: "POST",
      });
    } finally {
      this.setToken(null);
    }
  }

  public async ambilProfilAktif(): Promise<Akun> {
    return this.requestJson<Akun>("/api/Sistem/akunAktif", {
      method: "GET",
    });
  }

  public async kirimTautanReset(email: string): Promise<ResetPasswordResponse> {
    return this.requestJson<ResetPasswordResponse>(
      "/api/Sistem/kirimTautanReset",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  }

  public async simpanKataSandiReset(
    payload: SimpanKataSandiResetPayload
  ): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      "/api/Sistem/simpanKataSandiReset",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  // ==================================================================
  // Kelola Akun (UC-02 — <<entity>> Akun, Khusus Administrator)
  // ==================================================================
  public async ambilDaftarAkun(): Promise<Akun[]> {
    return this.requestJson<Akun[]>("/api/Akun", { method: "GET" });
  }

  public async ambilDataAkun(idAkun: string): Promise<Akun> {
    return this.requestJson<Akun>(
      `/api/Akun/${encodeURIComponent(idAkun)}`,
      { method: "GET" }
    );
  }

  public async simpanAkunBaru(payload: TambahAkunPayload): Promise<Akun> {
    return this.requestJson<Akun>("/api/Akun", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  public async simpanPerubahan(
    idAkun: string,
    payload: UbahAkunPayload
  ): Promise<Akun>;
  public async simpanPerubahan(
    idBarang: string,
    formData: FormData
  ): Promise<BarangMasuk>;
  public async simpanPerubahan(
    idEntitas: string,
    payloadOrFormData: UbahAkunPayload | FormData
  ): Promise<Akun | BarangMasuk> {
    if (payloadOrFormData instanceof FormData) {
      return this.requestForm<BarangMasuk>(
        `/api/BarangMasuk/${encodeURIComponent(idEntitas)}`,
        "PUT",
        payloadOrFormData
      );
    }
    return this.requestJson<Akun>(
      `/api/Akun/${encodeURIComponent(idEntitas)}`,
      {
        method: "PUT",
        body: JSON.stringify(payloadOrFormData),
      }
    );
  }

  public async simpanKataSandi(
    idAkun: string,
    payload: GantiKataSandiPayload
  ): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/Akun/${encodeURIComponent(idAkun)}/kataSandi`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  public async hapusAkun(idAkun: string): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/Akun/${encodeURIComponent(idAkun)}`,
      { method: "DELETE" }
    );
  }

  // ==================================================================
  // Barang Masuk (UC-03, UC-05, UC-06, UC-07)
  // ==================================================================
  public async ambilDaftarBarang(params?: {
    nomorHalaman?: number;
    batasPerHalaman?: number;
  }): Promise<DaftarBarangResponse> {
    return this.cariBarang({
      nomorHalaman: params?.nomorHalaman ?? 1,
      batasPerHalaman: params?.batasPerHalaman ?? 20,
    });
  }

  public async ambilRiwayatBarang(params?: {
    nomorHalaman?: number;
    batasPerHalaman?: number;
  }): Promise<DaftarBarangResponse> {
    return this.cariBarang({
      sumber: "beranda",
      nomorHalaman: params?.nomorHalaman ?? 1,
      batasPerHalaman: params?.batasPerHalaman ?? 20,
    });
  }

  public async cariBarang(params?: {
    kataKunci?: string;
    kategori?: string;
    tanggal?: string;
    sumber?: "beranda" | "data";
    nomorHalaman?: number;
    batasPerHalaman?: number;
  }): Promise<DaftarBarangResponse> {
    const qs = new URLSearchParams();
    if (params?.kataKunci && params.kataKunci.trim()) {
      qs.set("kataKunci", params.kataKunci.trim());
    }
    if (params?.kategori && params.kategori.trim()) {
      qs.set("kategori", params.kategori.trim());
    }
    if (params?.tanggal && params.tanggal.trim()) {
      qs.set("tanggal", params.tanggal.trim());
    }
    if (params?.sumber) {
      qs.set("sumber", params.sumber);
    }
    qs.set("nomorHalaman", String(params?.nomorHalaman ?? 1));
    qs.set("batasPerHalaman", String(params?.batasPerHalaman ?? 20));

    return this.requestJson<DaftarBarangResponse>(
      `/api/BarangMasuk?${qs.toString()}`,
      { method: "GET" }
    );
  }

  public async ambilDataBarang(idBarang: string): Promise<BarangMasuk> {
    return this.requestJson<BarangMasuk>(
      `/api/BarangMasuk/${encodeURIComponent(idBarang)}`,
      { method: "GET" }
    );
  }

  public async simpanBarang(formData: FormData): Promise<BarangMasuk> {
    return this.requestForm<BarangMasuk>("/api/BarangMasuk", "POST", formData);
  }

  public async hapusDataBarang(idBarang: string): Promise<MessageResponse> {
    return this.requestJson<MessageResponse>(
      `/api/BarangMasuk/${encodeURIComponent(idBarang)}`,
      { method: "DELETE" }
    );
  }

  // ==================================================================
  // Riwayat & Laporan Excel (UC-08 & UC-09 — <<control>> Sistem)
  // ==================================================================
  public async ambilRiwayat(params?: {
    semua?: boolean;
    nomorHalaman?: number;
    batasPerHalaman?: number;
  }): Promise<DaftarRiwayatResponse> {
    return this.cariRiwayat({
      semua: params?.semua,
      nomorHalaman: params?.nomorHalaman ?? 1,
      batasPerHalaman: params?.batasPerHalaman ?? 20,
    });
  }

  public async cariRiwayat(params?: {
    tanggalAwal?: string;
    tanggalAkhir?: string;
    semua?: boolean;
    nomorHalaman?: number;
    batasPerHalaman?: number;
  }): Promise<DaftarRiwayatResponse> {
    const qs = new URLSearchParams();
    if (params?.tanggalAwal && params.tanggalAwal.trim()) {
      qs.set("tanggalAwal", params.tanggalAwal.trim());
    }
    if (params?.tanggalAkhir && params.tanggalAkhir.trim()) {
      qs.set("tanggalAkhir", params.tanggalAkhir.trim());
    }
    if (params?.semua) {
      qs.set("semua", "true");
    }
    qs.set("nomorHalaman", String(params?.nomorHalaman ?? 1));
    qs.set("batasPerHalaman", String(params?.batasPerHalaman ?? 20));

    return this.requestJson<DaftarRiwayatResponse>(
      `/api/Sistem/ambilRiwayat?${qs.toString()}`,
      { method: "GET" }
    );
  }

  public async eksporLaporan(): Promise<Blob> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/Sistem/eksporLaporan`, {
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
          body.detail ||
            body.pesan ||
            "Terjadi kesalahan saat menyusun berkas",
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
