import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import { LoadingScreen } from "@/components/LoadingScreen";
import { NavbarHomey } from "@/components/NavbarHomey";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { Beranda } from "@/Interfaces/Beranda";
import { Email } from "@/Interfaces/Email";
import { HalamanDataBarang } from "@/Interfaces/HalamanDataBarang";
import { HalamanKelolaAkun } from "@/Interfaces/HalamanKelolaAkun";
import { HalamanLogin } from "@/Interfaces/HalamanLogin";
import { HalamanResetPassword } from "@/Interfaces/HalamanResetPassword";
import { HalamanRiwayat } from "@/Interfaces/HalamanRiwayat";

function RedirectUbahBarang() {
  const { idBarang } = useParams<{ idBarang: string }>();
  return (
    <Navigate
      to="/data-barang"
      state={idBarang ? { ubahIdBarang: idBarang } : null}
      replace
    />
  );
}

/**
 * Indikator progress tipis di bagian paling atas saat perpindahan rute.
 * Menggunakan palet #DCE6D5 (track) dan #224E34 / #8BA682 (fill).
 */
function TopProgressBar() {
  const location = useLocation();
  const [aktif, setAktif] = useState(false);

  useEffect(() => {
    setAktif(true);
    const timer = window.setTimeout(() => {
      setAktif(false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  if (!aktif) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] overflow-hidden bg-homey-soft-tint"
    >
      <div className="homey-progress-bar h-full w-1/2 rounded-full bg-homey-forest" />
    </div>
  );
}

function RuteTerproteksi() {
  const { akun, memuatSesi } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (
      location.pathname &&
      location.pathname !== "/barang/tambah" &&
      location.pathname !== "/login" &&
      location.pathname !== "/reset-password" &&
      location.pathname !== "/email/reset-password"
    ) {
      try {
        window.sessionStorage.setItem(
          "homey_halaman_sebelumnya",
          location.pathname
        );
      } catch {
        // Abaikan bila sessionStorage dibatasi browser
      }
    }
  }, [location.pathname]);

  if (memuatSesi) {
    return <div className="min-h-screen bg-homey-cream" aria-hidden="true" />;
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
    return <div className="min-h-screen bg-homey-cream" aria-hidden="true" />;
  }

  if (akun) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function KontenAplikasi() {
  const { memuatSesi } = useAuth();

  return (
    <>
      <TopProgressBar />
      <LoadingScreen active={memuatSesi} />
      <Routes>
        {/* Rute publik / tanpa login (UC-01 & UC-04) */}
        <Route element={<RuteTamu />}>
          <Route path="/login" element={<HalamanLogin />} />
        </Route>
        <Route path="/reset-password" element={<HalamanResetPassword />} />
        <Route path="/email/reset-password" element={<Email />} />

        {/* Rute terproteksi sesi login */}
        <Route element={<RuteTerproteksi />}>
          <Route path="/" element={<Beranda />} />
          <Route path="/data-barang" element={<HalamanDataBarang />} />
          <Route
            path="/barang/tambah"
            element={
              <Navigate
                to="/data-barang"
                state={{ bukaTambah: true }}
                replace
              />
            }
          />
          <Route
            path="/barang/:idBarang/ubah"
            element={<RedirectUbahBarang />}
          />
          <Route path="/riwayat" element={<HalamanRiwayat />} />
          <Route path="/kelola-akun" element={<HalamanKelolaAkun />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <KontenAplikasi />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
