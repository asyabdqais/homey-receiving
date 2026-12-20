import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  History,
  Home,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import logoHomey from "@/assets/logo-homey.svg";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { klikKeluar, klikMenuBeranda } from "@/Interfaces/Beranda";
import { klikMenuDataBarang } from "@/Interfaces/HalamanDataBarang";
import { klikMenuKelolaAkun } from "@/Interfaces/HalamanKelolaAkun";
import { klikMenuRiwayat } from "@/Interfaces/HalamanRiwayat";
import { cn, formatLabelPeran } from "@/lib/utils";

export function NavbarHomey() {
  const { akun, isAdministrator, keluar } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerTerbuka, setDrawerTerbuka] = useState(false);
  const [ciutkanDesktop, setCiutkanDesktop] = useState(false);
  const [sedangKeluar, setSedangKeluar] = useState(false);

  useEffect(() => {
    setDrawerTerbuka(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerTerbuka) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerTerbuka(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerTerbuka]);

  if (!akun) return null;

  const isUbahBarang = /^\/barang\/[^/]+\/ubah$/.test(location.pathname);

  const menuItems: Array<{
    key: string;
    label: string;
    path: string;
    aktif: boolean;
    Icon: LucideIcon;
  }> = [
    {
      key: "home",
      label: "Beranda",
      path: "/",
      aktif: location.pathname === "/",
      Icon: Home,
    },
    {
      key: "data",
      label: "Data Barang Masuk",
      path: "/data-barang",
      aktif: location.pathname === "/data-barang" || isUbahBarang,
      Icon: Package,
    },
    {
      key: "rw",
      label: "Riwayat",
      path: "/riwayat",
      aktif: location.pathname === "/riwayat",
      Icon: History,
    },
  ];

  if (isAdministrator) {
    menuItems.push({
      key: "acc",
      label: "Kelola Akun",
      path: "/kelola-akun",
      aktif: location.pathname === "/kelola-akun",
      Icon: Users,
    });
  }

  const handleNavigasi = (targetPath: string) => {
    setDrawerTerbuka(false);
    if (targetPath === "/") {
      klikMenuBeranda(navigate);
      return;
    }
    if (targetPath === "/data-barang") {
      klikMenuDataBarang(navigate);
      return;
    }
    if (targetPath === "/riwayat") {
      klikMenuRiwayat(navigate);
      return;
    }
    if (targetPath === "/kelola-akun") {
      klikMenuKelolaAkun(navigate);
      return;
    }
    navigate(targetPath);
  };

  const handleKeluar = async () => {
    if (sedangKeluar) return;
    setSedangKeluar(true);
    setDrawerTerbuka(false);
    try {
      await klikKeluar(keluar, navigate);
    } finally {
      setSedangKeluar(false);
    }
  };

  const renderIsiSidebar = (modeCiut: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-white text-homey-dark">
      {/* Header Logo & Toggle */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-homey-soft-border",
          modeCiut ? "justify-center px-3" : "justify-between px-5"
        )}
      >
        {!modeCiut && (
          <button
            type="button"
            onClick={() => handleNavigasi("/")}
            aria-label="Ke Beranda HOMEY"
            className="cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <img
              src={logoHomey}
              alt="HOMEY"
              className="block h-8 w-auto select-none"
            />
          </button>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setDrawerTerbuka(false)}
            aria-label="Tutup menu navigasi"
            className="grid h-8 w-8 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCiutkanDesktop((prev) => !prev)}
            aria-label={modeCiut ? "Perluas sidebar" : "Ciutkan sidebar"}
            title={modeCiut ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="grid h-8 w-8 place-items-center rounded-full text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/60 hover:text-homey-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20 cursor-pointer"
          >
            {modeCiut ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Daftar Menu Vertikal */}
      <nav
        aria-label="Navigasi utama"
        className={cn(
          "flex flex-1 flex-col gap-1 overflow-y-auto py-4",
          modeCiut ? "px-2.5" : "px-3"
        )}
      >
        {menuItems.map(({ key, label, path, aktif, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleNavigasi(path)}
            aria-current={aktif ? "page" : undefined}
            title={modeCiut ? label : undefined}
            className={cn(
              "flex h-10 w-full items-center rounded-full text-[13.5px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20",
              modeCiut ? "justify-center px-0" : "gap-3 px-3.5 text-left",
              aktif
                ? "bg-homey-forest text-white font-semibold shadow-[0_1px_2px_rgba(34,78,52,0.16)]"
                : "text-homey-muted hover:bg-homey-soft-tint/55 hover:text-homey-dark"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                aktif ? "text-white" : "text-homey-muted"
              )}
              strokeWidth={1.65}
              aria-hidden="true"
            />
            {!modeCiut && <span className="truncate">{label}</span>}
          </button>
        ))}
      </nav>

      {/* Info Pengguna & Tombol Keluar */}
      <div
        className={cn(
          "shrink-0 border-t border-homey-soft-border",
          modeCiut ? "p-2.5" : "p-4"
        )}
      >
        {!modeCiut && (
          <div className="mb-3 flex flex-col px-1.5 leading-tight">
            <strong className="truncate text-[13.5px] font-semibold text-homey-dark">
              {akun.namaLengkap}
            </strong>
            <small className="mt-0.5 text-[12px] font-medium text-homey-muted">
              {formatLabelPeran(akun.peran)}
            </small>
          </div>
        )}

        <Button
          type="button"
          variant="headerLogout"
          size="sm"
          isLoading={sedangKeluar}
          title={modeCiut ? "Keluar" : undefined}
          aria-label="Keluar"
          className={cn(
            "h-9 w-full",
            modeCiut ? "justify-center px-0" : "justify-start px-3.5"
          )}
          onClick={handleKeluar}
        >
          {!sedangKeluar && (
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.65} aria-hidden="true" />
          )}
          {!modeCiut && <span>Keluar</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Header Mobile (< lg) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-homey-soft-border bg-white/95 px-4 text-homey-dark backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerTerbuka(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={drawerTerbuka}
            className="grid h-9 w-9 place-items-center rounded-full border border-homey-secondary-border bg-white text-homey-dark transition-colors duration-150 hover:bg-homey-soft-tint/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigasi("/")}
            aria-label="Ke Beranda HOMEY"
            className="cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
          >
            <img
              src={logoHomey}
              alt="HOMEY"
              className="block h-8 w-auto select-none"
            />
          </button>
        </div>

        <span className="truncate max-w-[150px] text-right text-[13px] font-medium text-homey-muted">
          {akun.namaLengkap}
        </span>
      </header>

      {/* Slide-over Sidebar Mobile (< lg) */}
      <div
        aria-hidden={!drawerTerbuka}
        className={cn(
          "fixed inset-0 z-50 transition-opacity duration-200 ease-homey lg:hidden",
          drawerTerbuka
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
      >
        <div
          onClick={() => setDrawerTerbuka(false)}
          className="fixed inset-0 bg-[#18241D]/35 backdrop-blur-[2px]"
        />
        <aside
          aria-label="Sidebar navigasi"
          className={cn(
            "fixed inset-y-0 left-0 z-10 w-64 border-r border-homey-soft-border bg-white shadow-[0_16px_40px_rgba(24,36,29,0.16)] transition-transform duration-240 ease-homey",
            drawerTerbuka ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {renderIsiSidebar(false, true)}
        </aside>
      </div>

      {/* Sidebar Desktop (>= lg) */}
      <aside
        aria-label="Sidebar navigasi"
        className={cn(
          "hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0 lg:border-r lg:border-homey-soft-border lg:bg-white",
          ciutkanDesktop ? "lg:w-[72px]" : "lg:w-64"
        )}
      >
        {renderIsiSidebar(ciutkanDesktop, false)}
      </aside>
    </>
  );
}
