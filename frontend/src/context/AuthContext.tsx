import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  type Akun,
  apiClient,
  type LoginPayload,
} from "@/services/ApiClient";

interface AuthContextValue {
  akun: Akun | null;
  memuatSesi: boolean;
  isAdministrator: boolean;
  masuk: (payload: LoginPayload) => Promise<Akun>;
  keluar: () => Promise<void>;
  muatUlangProfil: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [akun, setAkun] = useState<Akun | null>(null);
  const [memuatSesi, setMemuatSesi] = useState<boolean>(true);

  const muatUlangProfil = useCallback(async () => {
    const token = apiClient.getToken();
    if (!token) {
      setAkun(null);
      setMemuatSesi(false);
      return;
    }
    try {
      const profil = await apiClient.ambilProfilAktif();
      setAkun(profil);
    } catch {
      apiClient.setToken(null);
      setAkun(null);
    } finally {
      setMemuatSesi(false);
    }
  }, []);

  useEffect(() => {
    void muatUlangProfil();
  }, [muatUlangProfil]);

  const masuk = useCallback(async (payload: LoginPayload): Promise<Akun> => {
    const hasil = await apiClient.validasi(payload);
    setAkun(hasil.akun);
    return hasil.akun;
  }, []);

  const keluar = useCallback(async () => {
    await apiClient.keluar();
    setAkun(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        akun,
        memuatSesi,
        isAdministrator: akun?.peran === "administrator",
        masuk,
        keluar,
        muatUlangProfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
