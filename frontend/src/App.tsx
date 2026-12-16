import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { NavbarHomey } from "@/components/NavbarHomey";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { Beranda } from "@/interfaces/Beranda";
import { FormTambahBarang } from "@/interfaces/FormTambahBarang";
import { FormUbahBarang } from "@/interfaces/FormUbahBarang";
import { HalamanDataBarang } from "@/interfaces/HalamanDataBarang";
import { HalamanKelolaAkun } from "@/interfaces/HalamanKelolaAkun";
import { HalamanLogin } from "@/interfaces/HalamanLogin";
import { HalamanResetPassword } from "@/interfaces/HalamanResetPassword";
import { HalamanRiwayat } from "@/interfaces/HalamanRiwayat";

function RuteTerproteksi() {
  const { akun, memuatSesi } = useAuth();

  if (memuatSesi) {
    return (
      <div className="grid min-h-screen place-items-center bg-homey-cream text-homey-muted">
        Memeriksa sesi pengguna...
      </div>
    );
  }

  if (!akun) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-homey-cream lg:flex">
      <NavbarHomey />
      <main className="min-w-0 flex-1 px-4 md:px-8 lg:px-10 pt-6 md:pt-8 pb-16">
        <div className="mx-auto max-w-[1440px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function RuteTamu() {
  const { akun, memuatSesi } = useAuth();

  if (memuatSesi) {
    return (
      <div className="grid min-h-screen place-items-center bg-homey-cream text-homey-muted">
        Memuat HOMEY...
      </div>
    );
  }

  if (akun) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Rute publik / tanpa login (UC-01 & UC-04) */}
            <Route element={<RuteTamu />}>
              <Route path="/login" element={<HalamanLogin />} />
            </Route>
            <Route path="/reset-password" element={<HalamanResetPassword />} />

            {/* Rute terproteksi sesi login */}
            <Route element={<RuteTerproteksi />}>
              <Route path="/" element={<Beranda />} />
              <Route path="/data-barang" element={<HalamanDataBarang />} />
              <Route path="/barang/tambah" element={<FormTambahBarang />} />
              <Route
                path="/barang/:idBarang/ubah"
                element={<FormUbahBarang />}
              />
              <Route path="/riwayat" element={<HalamanRiwayat />} />
              <Route path="/kelola-akun" element={<HalamanKelolaAkun />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
